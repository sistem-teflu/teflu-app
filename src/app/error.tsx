'use client';

import { Button } from '@/components/ui/button';

/** Pantalla de error genérica. No muestra detalles técnicos al usuario (solo un código para soporte). */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto mt-24 max-w-md p-4 text-center">
      <h1 className="text-xl font-bold">Algo salió mal</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Ocurrió un error inesperado. Intenta de nuevo; si persiste, avisa a soporte
        {error.digest ? ` indicando el código ${error.digest}` : ''}.
      </p>
      <Button className="mt-6" onClick={reset}>
        Reintentar
      </Button>
    </div>
  );
}
