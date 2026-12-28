import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { AppError } from '@/lib/action';
import { can, type Permission } from '@/lib/auth/permissions';
import { readSession, type SessionUser } from '@/lib/auth/session';

// DAL = Data Access Layer. TODA verificación de seguridad pasa por aquí.
// El middleware solo es una barrera "optimista" (revisa que exista la cookie);
// la validación REAL siempre se hace contra la base de datos en estas funciones.

/** Usuario actual (o null). `cache` evita consultar la BD varias veces en la misma petición. */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => readSession());

/**
 * Para PÁGINAS (Server Components): exige sesión. Si no hay, redirige al login.
 * Si el usuario debe cambiar su contraseña, lo manda a /perfil.
 */
export async function requireUser(options: { allowPasswordChange?: boolean } = {}): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  if (user.mustChangePassword && !options.allowPasswordChange) redirect('/perfil?forzar=1');
  return user;
}

/** Para PÁGINAS: exige sesión + un permiso. Sin permiso redirige a /sin-acceso. */
export async function requirePermission(permission: Permission | readonly Permission[]): Promise<SessionUser> {
  const user = await requireUser();
  const list = Array.isArray(permission) ? permission : [permission];
  if (!list.some((p) => can(user.role, p as Permission, user.permissions))) redirect('/sin-acceso');
  return user;
}

/**
 * Para SERVER ACTIONS: exige sesión + un permiso, pero en vez de redirigir lanza AppError
 * (que `runAction` convierte en un mensaje para el usuario).
 * ¡Toda action DEBE llamar a esto al inicio! Las actions son endpoints públicos aunque no tengan URL.
 */
export async function requireActor(permission?: Permission | readonly Permission[]): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new AppError('auth', 'Tu sesión expiró. Inicia sesión de nuevo.');
  if (user.mustChangePassword) throw new AppError('forbidden', 'Debes cambiar tu contraseña antes de continuar.');
  if (permission) {
    const list = Array.isArray(permission) ? permission : [permission];
    if (!list.some((p) => can(user.role, p as Permission, user.permissions))) {
      throw new AppError('forbidden', 'No tienes permiso para realizar esta acción.');
    }
  }
  return user;
}
