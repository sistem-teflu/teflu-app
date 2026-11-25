import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';

/** Se muestra cuando el usuario intenta entrar a un módulo para el que su rol no tiene permiso. */
export default function SinAcceso() {
  return (
    <div className="mx-auto mt-16 max-w-md text-center">
      <ShieldAlert className="mx-auto h-12 w-12 text-muted-foreground" aria-hidden />
      <h1 className="mt-4 text-xl font-bold">Sin acceso</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Tu rol no tiene permiso para ver esta sección. Si crees que es un error, pide al administrador que revise tus permisos.
      </p>
      <Button asChild className="mt-6">
        <Link href="/dashboard">Volver al inicio</Link>
      </Button>
    </div>
  );
}
