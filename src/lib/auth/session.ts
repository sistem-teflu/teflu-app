import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { db } from '@/lib/db';
import { SESSION_ABSOLUTE_MS, SESSION_COOKIE, SESSION_IDLE_MS } from '@/lib/auth/constants';

/** Usuario autenticado tal como lo ve el resto de la app. */
export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: string;
  mustChangePassword: boolean;
}

/** SHA-256 del token: en la BD solo se guarda el hash, nunca el token real. */
function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/** Obtiene la IP del cliente desde las cabeceras del proxy (primer valor de x-forwarded-for). */
export async function getClientIp(): Promise<string | null> {
  const h = await headers();
  return h.get('x-forwarded-for')?.split(',')[0]?.trim() ?? h.get('x-real-ip') ?? null;
}

/**
 * Crea una sesión nueva para el usuario: genera un token aleatorio de 256 bits,
 * guarda su hash en la BD y entrega el token en una cookie httpOnly.
 */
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

  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true, //   JavaScript del navegador no puede leerla (mitiga XSS)
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax', //  mitiga CSRF
    path: '/',
    maxAge: Math.floor(SESSION_ABSOLUTE_MS / 1000),
  });
}

/**
 * Lee la cookie y devuelve el usuario de la sesión vigente, o null si no hay sesión válida.
 * Valida: sesión existente, no caducada (inactividad y duración absoluta) y usuario activo.
 * Extiende la caducidad por inactividad (solo escribe en BD si ya pasó más de 10 min).
 */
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

  // Sesión deslizante: renueva la caducidad sin escribir en cada petición.
  if (now - row.lastSeenAt.getTime() > 10 * 60 * 1000) {
    await db.query('update sessions set last_seen_at = now(), expires_at = $2 where id = $1', [
      hashToken(token),
      new Date(Math.min(now + SESSION_IDLE_MS, absoluteLimit)),
    ]);
  }

  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    mustChangePassword: row.mustChangePassword,
  };
}

/** Cierra la sesión actual: borra el registro en BD y la cookie. */
export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.query('delete from sessions where id = $1', [hashToken(token)]);
  jar.delete(SESSION_COOKIE);
}

/**
 * Cierra TODAS las sesiones de un usuario (opcionalmente excepto la actual).
 * Se usa al cambiar contraseña, desactivar o cambiar de rol a un usuario.
 */
export async function destroyUserSessions(userId: string, exceptCurrent = false): Promise<void> {
  if (!exceptCurrent) {
    await db.query('delete from sessions where user_id = $1', [userId]);
    return;
  }
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  await db.query('delete from sessions where user_id = $1 and id <> $2', [userId, token ? hashToken(token) : '']);
}
