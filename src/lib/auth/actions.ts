'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { AppError, formToObject, parseInput, runAction, type ActionState } from '@/lib/action';
import { LOCKOUT_MS, MAX_FAILED_ATTEMPTS } from '@/lib/auth/constants';
import { getCurrentUser } from '@/lib/auth/dal';
import { DUMMY_HASH, hashPassword, passwordSchema, verifyPassword } from '@/lib/auth/password';
import { safeRedirectPath } from '@/lib/auth/redirect';
import { createSession, destroySession, destroyUserSessions } from '@/lib/auth/session';
import { db } from '@/lib/db';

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

interface LoginRow {
  id: string;
  passwordHash: string;
  active: boolean;
  lockedUntil: Date | null;
}

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const result = await runAction(async () => {
    const input = parseInput(loginSchema, formToObject(formData));
    const genericError = new AppError('auth', 'Correo o contraseña incorrectos.');

    const [user] = await db.query<LoginRow>(
      `select id, password_hash as "passwordHash", active, locked_until as "lockedUntil"
         from users where email = $1`,
      [input.email],
    );

    if (!user) {
      await verifyPassword(input.password, DUMMY_HASH);
      throw genericError;
    }

    if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
      throw new AppError('auth', 'Cuenta bloqueada temporalmente por demasiados intentos. Intenta más tarde.');
    }

    const passwordOk = await verifyPassword(input.password, user.passwordHash);
    if (!passwordOk || !user.active) {
      await db.query(
        `update users set
            locked_until    = case when failed_attempts + 1 >= $2
                                   then now() + make_interval(secs => $3::double precision)
                                   else locked_until end,
            failed_attempts = case when failed_attempts + 1 >= $2 then 0 else failed_attempts + 1 end
          where id = $1`,
        [user.id, MAX_FAILED_ATTEMPTS, LOCKOUT_MS / 1000],
      );
      throw genericError;
    }

    await db.query(
      'update users set failed_attempts = 0, locked_until = null, last_login_at = now() where id = $1',
      [user.id],
    );
    await createSession(user.id);

    return { ok: true, redirectTo: safeRedirectPath(input.next) };
  });

  if (result?.redirectTo) redirect(result.redirectTo);
  return result;
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect('/login');
}

export async function changePasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const result = await runAction(async () => {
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

    await db.query(
      'update users set password_hash = $2, must_change_password = false, updated_at = now() where id = $1',
      [user.id, await hashPassword(input.newPassword)],
    );
    await destroyUserSessions(user.id, true);

    return user.mustChangePassword
      ? { ok: true, redirectTo: '/dashboard' }
      : { ok: true, message: 'Contraseña actualizada correctamente.' };
  });

  if (result?.redirectTo) redirect(result.redirectTo);
  return result;
}