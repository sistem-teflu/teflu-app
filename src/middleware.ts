import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE } from '@/lib/auth/constants';

/**
 * Barrera OPTIMISTA de acceso: solo revisa que exista la cookie de sesión.
 * No consulta la BD (el middleware corre en Edge). La validación real de la sesión y de los
 * permisos ocurre en el DAL (src/lib/auth/dal.ts) en cada página y en cada Server Action.
 *
 * Nota: /login NO se redirige aquí a propósito. Si la cookie estuviera vencida, redirigir
 * /login → /dashboard → /login causaría un bucle. La página de login es la que decide
 * (consultando la BD) si el usuario ya tiene sesión válida.
 */
export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (pathname === '/login') return NextResponse.next();

  if (!request.cookies.has(SESSION_COOKIE)) {
    const url = new URL('/login', request.url);
    if (pathname !== '/') url.searchParams.set('next', pathname + search);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  // Todas las rutas excepto archivos estáticos de Next y recursos públicos.
  matcher: ['/((?!_next/static|_next/image|favicon.ico|logo.svg).*)'],
};
