import 'server-only';
import { db } from '@/lib/db';
import { isPermission, type Permission } from '@/lib/auth/permissions';

export async function getAllRolePermissions(): Promise<Record<string, Permission[]>> {
  const rows = await db.query<{ role: string; permission: string }>(
    'select role, permission from role_permissions',
  );
  const map: Record<string, Permission[]> = {};
  for (const r of rows) {
    if (!isPermission(r.permission)) continue;
    (map[r.role] ??= []).push(r.permission);
  }
  return map;
}

export async function setRolePermission(role: string, permission: Permission, enabled: boolean): Promise<void> {
  if (role === 'admin') return;
  if (enabled) {
    await db.query(
      'insert into role_permissions (role, permission) values ($1, $2) on conflict do nothing',
      [role, permission],
    );
  } else {
    await db.query('delete from role_permissions where role = $1 and permission = $2', [role, permission]);
  }
}

export type UserPermissionEffect = 'inherit' | 'allow' | 'deny';

export async function getAllUserOverrides(): Promise<Record<string, Record<string, 'allow' | 'deny'>>> {
  const rows = await db.query<{ userId: string; permission: string; effect: 'allow' | 'deny' }>(
    'select user_id as "userId", permission, effect from user_permissions',
  );
  const map: Record<string, Record<string, 'allow' | 'deny'>> = {};
  for (const r of rows) {
    (map[r.userId] ??= {})[r.permission] = r.effect;
  }
  return map;
}

export async function setUserPermission(
  userId: string,
  permission: Permission,
  effect: UserPermissionEffect,
): Promise<void> {
  if (effect === 'inherit') {
    await db.query('delete from user_permissions where user_id = $1 and permission = $2', [userId, permission]);
  } else {
    await db.query(
      `insert into user_permissions (user_id, permission, effect)
        values ($1, $2, $3)
        on conflict (user_id, permission) do update set effect = excluded.effect`,
      [userId, permission, effect],
    );
  }
}
export interface RoleRecord {
  code: string;
  label: string;
  description: string | null;
  isSystem: boolean;
  userCount: number;
}

export async function listRoles(): Promise<RoleRecord[]> {
  return db.query<RoleRecord>(
    `select r.code,
            r.label,
            r.description,
            r.is_system as "isSystem",
            count(u.id)::int as "userCount"
        from roles r
        left join users u on u.role = r.code
      group by r.code, r.label, r.description, r.is_system, r.created_at
      order by r.is_system desc, r.created_at asc, r.label asc`,
  );
}

export async function createRole(input: {
  code: string;
  label: string;
  description?: string | null;
}): Promise<void> {
  await db.query(
    `insert into roles (code, label, description, is_system)
      values ($1, $2, $3, false)`,
    [input.code, input.label, input.description ?? null],
  );
}

export async function deleteRole(code: string): Promise<void> {
  const rows = await db.query<{ isSystem: boolean; userCount: number }>(
    `select r.is_system as "isSystem", count(u.id)::int as "userCount"
        from roles r
        left join users u on u.role = r.code
      where r.code = $1
      group by r.code, r.is_system`,
    [code],
  );
  const role = rows[0];
  if (!role) return;
  if (role.isSystem) {
    throw new Error('No se pueden eliminar los roles base del sistema.');
  }
  if (role.userCount > 0) {
    throw new Error(`No se puede eliminar: hay ${role.userCount} usuario(s) asignado(s) a este rol.`);
  }
  await db.query('delete from roles where code = $1', [code]);
}