import 'server-only';
import { AppError } from '@/lib/action';
import { hashPassword } from '@/lib/auth/password';
import { db } from '@/lib/db';

export interface UserRow {
  id: string;
  email: string;
  name: string;
  role: string;
  active: boolean;
  avatarUrl: string | null;
  mustChangePassword: boolean;
  lockedUntil: Date | null;
  lastLoginAt: Date | null;
  createdAt: Date;
}

export function isUniqueViolation(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: string }).code === '23505';
}

export async function listUsers(): Promise<UserRow[]> {
  return db.query<UserRow>(
    `select id, email, name, role, active, avatar_url as "avatarUrl",
            must_change_password as "mustChangePassword",
            locked_until as "lockedUntil", last_login_at as "lastLoginAt", created_at as "createdAt"
       from users order by active desc, name`,
  );
}

export async function createUser(input: { name: string; email: string; role: string; password: string }): Promise<string> {
  const passwordHash = await hashPassword(input.password);
  try {
    const [row] = await db.query<{ id: string }>(
      `insert into users (email, name, password_hash, role, must_change_password)
       values ($1, $2, $3, $4, true) returning id`,
      [input.email, input.name, passwordHash, input.role],
    );
    return row!.id;
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new AppError('conflict', 'Ya existe un usuario con ese correo.', { email: ['Correo ya registrado.'] });
    }
    throw error;
  }
}

export async function updateUser(
  actorId: string,
  input: { id: string; name: string; role: string; active: boolean },
): Promise<{ sessionsInvalidated: boolean }> {
  return db.transaction(async (tx) => {
    const [before] = await tx.query<{ name: string; role: string; active: boolean }>(
      'select name, role, active from users where id = $1 for update',
      [input.id],
    );
    if (!before) throw new AppError('not_found', 'El usuario no existe.');

    if (input.id === actorId && (input.role !== before.role || input.active !== before.active)) {
      throw new AppError('forbidden', 'No puedes cambiar tu propio rol ni desactivarte. Pídelo a otro administrador.');
    }

    await tx.query('update users set name = $2, role = $3, active = $4, updated_at = now() where id = $1', [
      input.id,
      input.name,
      input.role,
      input.active,
    ]);
    return { sessionsInvalidated: input.role !== before.role || input.active !== before.active };
  });
}

export async function resetPassword(input: { id: string; password: string }): Promise<void> {
  const passwordHash = await hashPassword(input.password);
  const rows = await db.query<{ id: string }>(
    `update users set password_hash = $2, must_change_password = true,
            failed_attempts = 0, locked_until = null, updated_at = now()
      where id = $1 returning id`,
    [input.id, passwordHash],
  );
  if (rows.length === 0) throw new AppError('not_found', 'El usuario no existe.');
}