import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from 'node:crypto';
import { z } from 'zod';

// Parámetros de scrypt (OWASP recomienda N>=2^17 con r=8 como máximo costo; 2^15 es un buen
// balance para serverless). Se guardan dentro del hash, así que puedes subirlos en el futuro
// sin invalidar contraseñas existentes.
const N = 2 ** 15;
const R = 8;
const P = 1;
const KEY_LENGTH = 64;
const MAX_MEMORY = 64 * 1024 * 1024;

/** scrypt con promesas (la firma con `options` no funciona bien con util.promisify). */
function scryptAsync(password: string, salt: Buffer, keyLength: number, options: ScryptOptions): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, keyLength, options, (error, key) => (error ? reject(error) : resolve(key)));
  });
}

/** Largo permitido de las contraseñas (letras, números o ambos). Cámbialo aquí para endurecer la regla. */
export const PASSWORD_MIN = 4;

/** Reglas de contraseña (se reutilizan en crear usuario, restablecer, cambiar y seed). */
export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN, `Mínimo ${PASSWORD_MIN} caracteres.`)

/**
 * Genera el hash de una contraseña con sal aleatoria.
 * Formato guardado: scrypt$N$r$p$salt(base64)$hash(base64)
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, KEY_LENGTH, { N, r: R, p: P, maxmem: MAX_MEMORY });
  return ['scrypt', N, R, P, salt.toString('base64'), key.toString('base64')].join('$');
}

/**
 * Verifica una contraseña contra su hash en tiempo constante (evita ataques de temporización).
 * Devuelve false (nunca lanza) si el hash guardado tiene formato inválido.
 */
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, n, r, p, saltB64, hashB64] = stored.split('$');
  if (scheme !== 'scrypt' || !n || !r || !p || !saltB64 || !hashB64) return false;
  const expected = Buffer.from(hashB64, 'base64');
  const actual = await scryptAsync(password, Buffer.from(saltB64, 'base64'), expected.length, {
    N: Number(n),
    r: Number(r),
    p: Number(p),
    maxmem: MAX_MEMORY,
  });
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/** Hash "señuelo" para gastar el mismo tiempo cuando el correo no existe (evita enumerar usuarios). */
export const DUMMY_HASH =
  'scrypt$32768$8$1$AAAAAAAAAAAAAAAAAAAAAA==$' + Buffer.alloc(KEY_LENGTH).toString('base64');
