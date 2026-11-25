import 'server-only';
import { AppError } from '@/lib/action';
import { diffObjects, writeAudit, type AuditActor } from '@/lib/audit';
import { hashPassword } from '@/lib/auth/password';
import { db } from '@/lib/db';

// =====================================================================
// MODELO (Administración) — usuarios: consultas y reglas de negocio.
// =====================================================================

export interface UserRow {
  id: string;
  email: string;
  name: string;
  role: string;
  active: boolean;
  mustChangePassword: boolean;
  lockedUntil: Date | null;
  lastLoginAt: Date | null;
  createdAt: Date;
}

/** Campos de usuario que se registran en la bitácora al cambiar. */
const AUDITED = ['name', 'role', 'active'] as const;

/** ¿El error de Postgres es "valor duplicado" (violación de UNIQUE)? */
export function isUniqueViolation(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: string }).code === '23505';
}

/** Lista todos los usuarios (activos primero, luego por nombre). */
export async function listUsers(): Promise<UserRow[]> {
  return db.query<UserRow>(
    `select id, email, name, role, active, must_change_password as "mustChangePassword",
            locked_until as "lockedUntil", last_login_at as "lastLoginAt", created_at as "createdAt"
       from users order by active desc, name`,
  );
}

/**
 * Crea un usuario con una contraseña temporal: en su primer acceso deberá cambiarla.
 * Devuelve el id del usuario creado.
 */
export async function createUser(
  actor: AuditActor,
  input: { name: string; email: string; role: string; password: string },
): Promise<string> {
  const passwordHash = await hashPassword(input.password);
  try {
    return await db.transaction(async (tx) => {
      const [row] = await tx.query<{ id: string }>(
        `insert into users (email, name, password_hash, role, must_change_password)
         values ($1, $2, $3, $4, true) returning id`,
        [input.email, input.name, passwordHash, input.role],
      );
      await writeAudit(tx, {
        entity: 'user',
        entityId: row!.id,
        action: 'user_create',
        actor,
        changes: diffObjects(null, { name: input.name, role: input.role, active: true }, AUDITED),
        meta: { email: input.email },
      });
      return row!.id;
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new AppError('conflict', 'Ya existe un usuario con ese correo.', { email: ['Correo ya registrado.'] });
    }
    throw error;
  }
}

/**
 * Cambia nombre, rol o estado de un usuario.
 * Regla anti-bloqueo: nadie puede cambiarse el rol ni desactivarse a sí mismo, así siempre
 * queda al menos un administrador activo (el que hace el cambio).
 * Devuelve `true` si cambió algo que exige cerrar las sesiones abiertas del usuario (rol o estado).
 */
export async function updateUser(
  actor: AuditActor,
  input: { id: string; name: string; role: string; active: boolean },
): Promise<{ sessionsInvalidated: boolean }> {
  return db.transaction(async (tx) => {
    const [before] = await tx.query<{ name: string; role: string; active: boolean }>(
      'select name, role, active from users where id = $1 for update',
      [input.id],
    );
    if (!before) throw new AppError('not_found', 'El usuario no existe.');

    if (input.id === actor.id && (input.role !== before.role || input.active !== before.active)) {
      throw new AppError('forbidden', 'No puedes cambiar tu propio rol ni desactivarte. Pídelo a otro administrador.');
    }

    const after = { name: input.name, role: input.role, active: input.active };
    const changes = diffObjects(before, after, AUDITED);
    if (Object.keys(changes).length === 0) return { sessionsInvalidated: false };

    await tx.query('update users set name = $2, role = $3, active = $4, updated_at = now() where id = $1', [
      input.id,
      input.name,
      input.role,
      input.active,
    ]);
    await writeAudit(tx, { entity: 'user', entityId: input.id, action: 'user_update', actor, changes });
    return { sessionsInvalidated: 'role' in changes || 'active' in changes };
  });
}

/**
 * Restablece la contraseña de un usuario a una temporal: debe cambiarla al entrar.
 * También quita cualquier bloqueo por intentos fallidos.
 */
export async function resetPassword(actor: AuditActor, input: { id: string; password: string }): Promise<void> {
  const passwordHash = await hashPassword(input.password);
  await db.transaction(async (tx) => {
    const rows = await tx.query<{ id: string }>(
      `update users set password_hash = $2, must_change_password = true,
              failed_attempts = 0, locked_until = null, updated_at = now()
        where id = $1 returning id`,
      [input.id, passwordHash],
    );
    if (rows.length === 0) throw new AppError('not_found', 'El usuario no existe.');
    await writeAudit(tx, { entity: 'user', entityId: input.id, action: 'password_reset', actor });
  });
}
