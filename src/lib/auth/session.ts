import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { db } from '@/lib/db';
import { SESSION_ABSOLUTE_MS, SESSION_COOKIE, SESSION_IDLE_MS } from '@/lib/auth/constants';
import type { Permission } from './permissions';
import { getEffectivePermissions } from './permissions-server';

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: string;
  mustChangePassword: boolean;
  permissions: Permission[];
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export async function getClientIp(): Promise<string | null> {
  const h = await headers();
  return h.get('x-forwarded-for')?.split(',')[0]?.trim() ?? h.get('x-real-ip') ?? null;
}

export async function createSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString('base64url');
  const h = await headers();
  const now = Date.now();

  await db.query(
    `insert into sessions (id, user_id, expires_at, ip, user_agent) values ($1, $2, $3, $4, $5)`,
    [
      hashToken(token),
      userId,
      new Date(now + SESSION_IDLE_MS),
      await getClientIp(),
      h.get('user-agent')?.slice(0, 255) ?? null,
    ],
  );

  // Limpieza ocasional (~5% de los logins) de sesiones expiradas
  if (Math.random() < 0.05) {
    await db.query('delete from sessions where expires_at < now()').catch(() => undefined);
  }

  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: Math.floor(SESSION_ABSOLUTE_MS / 1000),
  });
}

export async function readSession(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const rows = await db.query<{
    id: string;
    email: string;
    name: string;
    role: string;
    mustChangePassword: boolean;
    expiresAt: Date;
    createdAt: Date;
    lastSeenAt: Date;
  }>(
    `select u.id, u.email, u.name, u.role, u.must_change_password as "mustChangePassword",
            s.expires_at as "expiresAt", s.created_at as "createdAt", s.last_seen_at as "lastSeenAt"
       from sessions s
       join users u on u.id = s.user_id
      where s.id = $1 and u.active = true`,
    [hashToken(token)],
  );
  const row = rows[0];
  if (!row) return null;

  const now = Date.now();
  const absoluteLimit = row.createdAt.getTime() + SESSION_ABSOLUTE_MS;
  if (row.expiresAt.getTime() <= now || absoluteLimit <= now) {
    await db.query('delete from sessions where id = $1', [hashToken(token)]);
    return null;
  }

  if (now - row.lastSeenAt.getTime() > 10 * 60 * 1000) {
    await db.query('update sessions set last_seen_at = now(), expires_at = $2 where id = $1', [
      hashToken(token),
      new Date(Math.min(now + SESSION_IDLE_MS, absoluteLimit)),
    ]);
  }
  const permissions = await getEffectivePermissions(row.id, row.role);
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    mustChangePassword: row.mustChangePassword,
    permissions,
  };
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.query('delete from sessions where id = $1', [hashToken(token)]);
  jar.delete(SESSION_COOKIE);
}

export async function destroyUserSessions(userId: string, exceptCurrent = false): Promise<void> {
  if (!exceptCurrent) {
    await db.query('delete from sessions where user_id = $1', [userId]);
    return;
  }
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  await db.query('delete from sessions where user_id = $1 and id <> $2', [userId, token ? hashToken(token) : '']);
}