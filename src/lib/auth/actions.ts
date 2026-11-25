'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { AppError, formToObject, parseInput, runAction, type ActionState } from '@/lib/action';
import { writeAudit } from '@/lib/audit';
import { LOCKOUT_MS, MAX_FAILED_ATTEMPTS } from '@/lib/auth/constants';
import { getCurrentUser } from '@/lib/auth/dal';
import { DUMMY_HASH, hashPassword, passwordSchema, verifyPassword } from '@/lib/auth/password';
import { safeRedirectPath } from '@/lib/auth/redirect';
import { createSession, destroySession, destroyUserSessions, getClientIp } from '@/lib/auth/session';
import { db } from '@/lib/db';

// =====================================================================
// CONTROLADOR de autenticación (Server Actions): login, logout, cambio de contraseña.
// =====================================================================

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Correo inválido.').max(254),
  password: z.string().min(1, 'Ingresa tu contraseña.').max(128),
  next: z.string().optional(),
});

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Ingresa tu contraseña actual.').max(128),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Las contraseñas no coinciden.',
  })
  .refine((v) => v.newPassword !== v.currentPassword, {
    path: ['newPassword'],
    message: 'La nueva contraseña debe ser distinta a la actual.',
  });

/** Fila mínima de usuario necesaria para validar el login. */
interface LoginRow {
  id: string;
  name: string;
  passwordHash: string;
  active: boolean;
  lockedUntil: Date | null;
}

/**
 * Inicia sesión.
 * Seguridad: mensaje de error genérico (no revela si el correo existe), hash señuelo para igualar
 * tiempos, bloqueo temporal tras varios intentos fallidos y registro en la bitácora.
 */
export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const result = await runAction(async () => {
    const input = parseInput(loginSchema, formToObject(formData));
    const ip = await getClientIp();
    const genericError = new AppError('auth', 'Correo o contraseña incorrectos.');

    const [user] = await db.query<LoginRow>(
      `select id, name, password_hash as "passwordHash", active, locked_until as "lockedUntil"
         from users where email = $1`,
      [input.email],
    );

    if (!user) {
      await verifyPassword(input.password, DUMMY_HASH); // gasta el mismo tiempo que un login real
      await writeAudit(db, {
        entity: 'auth',
        entityId: input.email,
        action: 'login_failed',
        actor: { id: null, name: input.email },
        meta: { ip, reason: 'unknown_user' },
      });
      throw genericError;
    }

    if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
      throw new AppError('auth', 'Cuenta bloqueada temporalmente por demasiados intentos. Intenta más tarde.');
    }

    const passwordOk = await verifyPassword(input.password, user.passwordHash);
    if (!passwordOk || !user.active) {
      // Incremento atómico: dos intentos simultáneos no pueden saltarse el límite.
      const [updated] = await db.query<{ lockedUntil: Date | null }>(
        `update users set
            locked_until    = case when failed_attempts + 1 >= $2
                                   then now() + make_interval(secs => $3::double precision)
                                   else locked_until end,
            failed_attempts = case when failed_attempts + 1 >= $2 then 0 else failed_attempts + 1 end
          where id = $1
          returning locked_until as "lockedUntil"`,
        [user.id, MAX_FAILED_ATTEMPTS, LOCKOUT_MS / 1000],
      );
      await writeAudit(db, {
        entity: 'auth',
        entityId: user.id,
        action: 'login_failed',
        actor: { id: user.id, name: user.name },
        meta: { ip, reason: user.active ? 'bad_password' : 'inactive', locked: Boolean(updated?.lockedUntil) },
      });
      throw genericError;
    }

    await db.query(
      'update users set failed_attempts = 0, locked_until = null, last_login_at = now() where id = $1',
      [user.id],
    );
    await createSession(user.id);
    await writeAudit(db, {
      entity: 'auth',
      entityId: user.id,
      action: 'login',
      actor: { id: user.id, name: user.name },
      meta: { ip },
    });

    return { ok: true, redirectTo: safeRedirectPath(input.next) };
  });

  // redirect() lanza una excepción especial; por eso va fuera de runAction.
  if (result?.redirectTo) redirect(result.redirectTo);
  return result;
}

/** Cierra la sesión actual y manda al login. */
export async function logoutAction(): Promise<void> {
  const user = await getCurrentUser();
  await destroySession();
  if (user) {
    await writeAudit(db, {
      entity: 'auth',
      entityId: user.id,
      action: 'logout',
      actor: { id: user.id, name: user.name },
      meta: { ip: await getClientIp() },
    });
  }
  redirect('/login');
}

/**
 * Cambia la contraseña del usuario en sesión.
 * Exige la contraseña actual y cierra todas las demás sesiones del usuario.
 */
export async function changePasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const result = await runAction(async () => {
    // No usamos requireActor porque esta action debe funcionar aunque must_change_password esté activo.
    const user = await getCurrentUser();
    if (!user) throw new AppError('auth', 'Tu sesión expiró. Inicia sesión de nuevo.');

    const input = parseInput(changePasswordSchema, formToObject(formData));

    const [row] = await db.query<{ passwordHash: string }>(
      'select password_hash as "passwordHash" from users where id = $1',
      [user.id],
    );
    if (!row || !(await verifyPassword(input.currentPassword, row.passwordHash))) {
      throw new AppError('invalid', 'La contraseña actual no es correcta.', {
        currentPassword: ['La contraseña actual no es correcta.'],
      });
    }

    await db.transaction(async (tx) => {
      await tx.query(
        'update users set password_hash = $2, must_change_password = false, updated_at = now() where id = $1',
        [user.id, await hashPassword(input.newPassword)],
      );
      await writeAudit(tx, {
        entity: 'user',
        entityId: user.id,
        action: 'password_change',
        actor: { id: user.id, name: user.name },
      });
    });
    await destroyUserSessions(user.id, true);

    return user.mustChangePassword
      ? { ok: true, redirectTo: '/dashboard' }
      : { ok: true, message: 'Contraseña actualizada correctamente.' };
  });

  if (result?.redirectTo) redirect(result.redirectTo);
  return result;
}
