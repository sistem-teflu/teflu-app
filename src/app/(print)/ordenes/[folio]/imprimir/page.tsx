import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AppError } from '@/lib/action';
import { requirePermission } from '@/lib/auth/dal';
import { getOrderForActor } from '@/modules/orders/model/service';
import type { WorkOrder } from '@/modules/orders/model/types';
import { PrintSheet, PrintStyles } from '@/modules/orders/views/print-sheet';
import { PrintToolbar } from '@/modules/orders/views/print-toolbar';

export const metadata: Metadata = { title: 'Imprimir orden' };

// La hoja muestra la hora de impresión: no debe cachearse.
export const dynamic = 'force-dynamic';

type Copies = 'ambas' | 'original' | 'copia';

/**
 * Vista de impresión de una orden: réplica de la hoja física.
 * Vive en un grupo de rutas aparte, (print), para NO heredar el menú lateral del panel.
 * Requiere sesión y permiso 'orders:print'; solo se puede imprimir lo que el usuario puede ver.
 */
export default async function PrintPage({
  params,
  searchParams,
}: {
  params: Promise<{ folio: string }>;
  searchParams: Promise<{ copias?: string }>;
}) {
  const user = await requirePermission('orders:print');
  const folio = Number((await params).folio);
  if (!Number.isInteger(folio) || folio <= 0 || folio > 2147483647) notFound();

  const { copias } = await searchParams;
  const copies: Copies = copias === 'original' || copias === 'copia' ? copias : 'ambas';

  let order: WorkOrder;
  try {
    order = await getOrderForActor(user, folio);
  } catch (error) {
    if (error instanceof AppError && error.code === 'not_found') notFound();
    throw error;
  }

  const printedAt = new Date();
  const kinds = copies === 'ambas' ? (['original', 'copia'] as const) : ([copies] as const);

  return (
    <>
      <PrintStyles />
      <PrintToolbar folio={folio} copies={copies} />
      <div className="ps-wrap">
        {kinds.map((kind) => (
          <PrintSheet key={kind} order={order} copy={kind} printedBy={user.name} printedAt={printedAt} />
        ))}
      </div>
    </>
  );
}
