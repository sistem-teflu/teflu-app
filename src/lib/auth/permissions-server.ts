import 'server-only';
import { db } from '@/lib/db';
import { PERMISSIONS, isPermission, type Permission } from './permissions';

export async function getEffectivePermissions(userId: string, role: string): Promise<Permission[]> {
  if (role === 'admin') return [...PERMISSIONS];

  const [roleRows, userRows] = await Promise.all([
    db.query<{ permission: string }>('select permission from role_permissions where role = $1', [role]),
    db.query<{ permission: string; effect: 'allow' | 'deny' }>(
      'select permission, effect from user_permissions where user_id = $1',
      [userId],
    ),
  ]);

  const set = new Set<Permission>();
  for (const r of roleRows) {
    if (isPermission(r.permission)) set.add(r.permission);
  }
  for (const u of userRows) {
    if (!isPermission(u.permission)) continue;
    if (u.effect === 'allow') set.add(u.permission);
    if (u.effect === 'deny') set.delete(u.permission);
  }
  return Array.from(set);
}