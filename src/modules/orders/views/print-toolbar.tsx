'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowLeft, Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { registerPrintAction } from '../controller/actions';

type Copies = 'ambas' | 'original' | 'copia';

const OPTIONS: Array<{ value: Copies; label: string }> = [
  { value: 'ambas', label: 'Original y copia' },
  { value: 'original', label: 'Solo original' },
  { value: 'copia', label: 'Solo copia' },
];

/**
 * Barra superior de la vista de impresión (no sale en el papel).
 * Al imprimir primero deja constancia en la bitácora (quién y cuántas copias) y luego abre el diálogo del navegador.
 */
export function PrintToolbar({ folio, copies }: { folio: number; copies: Copies }) {
  const [busy, setBusy] = React.useState(false);

  /** Registra la impresión en la bitácora y abre el diálogo de impresión. */
  async function onPrint() {
    setBusy(true);
    try {
      await registerPrintAction(folio, copies);
    } finally {
      setBusy(false);
      window.print();
    }
  }

  return (
    <div className="ps-toolbar sticky top-0 z-10 flex flex-wrap items-center gap-2 border-b bg-white px-4 py-3 shadow-sm">
      <Button asChild variant="outline" size="sm">
        <Link href={`/ordenes/${folio}`}>
          <ArrowLeft className="h-4 w-4" aria-hidden /> Volver
        </Link>
      </Button>
      <div className="flex gap-1" role="group" aria-label="Copias a imprimir">
        {OPTIONS.map((o) => (
          <Button key={o.value} asChild size="sm" variant={copies === o.value ? 'default' : 'outline'}>
            <Link href={`/ordenes/${folio}/imprimir?copias=${o.value}`} replace>
              {o.label}
            </Link>
          </Button>
        ))}
      </div>
      <Button size="sm" className="ml-auto" onClick={onPrint} disabled={busy}>
        <Printer className="h-4 w-4" aria-hidden /> Imprimir
      </Button>
      <p className="w-full text-xs text-muted-foreground">
        Papel: media carta horizontal (8.5 × 5.5 in), márgenes en “Ninguno” y sin encabezados/pies del navegador.
      </p>
    </div>
  );
}
