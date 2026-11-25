// Constantes de autenticación. Archivo SIN dependencias de Node para poder usarse en el middleware (Edge).

const isProd = process.env.NODE_ENV === 'production';

/** Nombre de la cookie de sesión. En producción usa el prefijo __Host- (solo HTTPS, sin dominio, path=/). */
export const SESSION_COOKIE = isProd ? '__Host-sid' : 'sid';

/** Inactividad máxima: la sesión caduca si no se usa en este tiempo. */
export const SESSION_IDLE_MS = 12 * 60 * 60 * 1000; // 12 horas

/** Duración máxima absoluta de una sesión, aunque se use continuamente. */
export const SESSION_ABSOLUTE_MS = 7 * 24 * 60 * 60 * 1000; // 7 días

/** Intentos fallidos de login antes de bloquear la cuenta. */
export const MAX_FAILED_ATTEMPTS = 5;

/** Tiempo de bloqueo tras exceder los intentos. */
export const LOCKOUT_MS = 15 * 60 * 1000; // 15 minutos
