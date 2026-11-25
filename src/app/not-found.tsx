import Link from 'next/link';
import { Button } from '@/components/ui/button';

/** Página 404. */
export default function NotFound() {
  return (
    <div className="mx-auto mt-24 max-w-md p-4 text-center">
      <p className="text-5xl font-bold text-primary">404</p>
      <h1 className="mt-2 text-xl font-bold">No encontramos lo que buscas</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        La página o el registro no existe, o no tienes permiso para verlo.
      </p>
      <Button asChild className="mt-6">
        <Link href="/dashboard">Ir al inicio</Link>
      </Button>
    </div>
  );
}
