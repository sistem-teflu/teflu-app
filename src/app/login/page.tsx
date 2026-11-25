import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { COMPANY } from '@/config/company';
import { getCurrentUser } from '@/lib/auth/dal';
import { LoginForm } from './login-form';

export const metadata: Metadata = { title: 'Iniciar sesión' };

/**
 * Pantalla de inicio de sesión. Si el usuario ya tiene una sesión válida lo manda al panel
 * (esa comprobación se hace aquí, contra la BD, y no en el middleware).
 */
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await getCurrentUser()) redirect('/dashboard');
  const { next } = await searchParams;

  return (
    <main className="flex min-h-svh items-center justify-center bg-muted p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="items-center text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/abx-teflu.png" alt={COMPANY.name} className="mb-1 h-9 w-auto" />
          <CardTitle className="pt-3 text-xl">BIENVENIDO</CardTitle>
          <CardDescription>Inicia sesión para continuar</CardDescription>
        </CardHeader>
        <CardContent>
          <LoginForm next={next} />
        </CardContent>
      </Card>
    </main>
  );
}
