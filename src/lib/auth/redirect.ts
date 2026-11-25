/**
 * Evita "open redirect": solo acepta rutas internas ("/algo"), nunca URLs externas
 * ("//evil.com", "https://evil.com", "/\evil.com"). Si el valor no es seguro, regresa "/dashboard".
 */
export function safeRedirectPath(next: string | undefined | null): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return '/dashboard';
  return next;
}
