import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Printer } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { AppError } from '@/lib/action';
import { requirePermission } from '@/lib/auth/dal';
import { can } from '@/lib/auth/permissions';
import { listAssignableUsers, listCatalog, listHistory } from '@/modules/orders/model/repository';
import { getOrderForActor } from '@/modules/orders/model/service';
import type { WorkOrder } from '@/modules/orders/model/types';
import { allowedActions } from '@/modules/orders/model/workflow';
import { HistoryTimeline } from '@/modules/orders/views/history-timeline';
import { OrderActionBar } from '@/modules/orders/views/order-action-bar';
import { OrderSheet } from '@/modules/orders/views/order-sheet';

type Params = Promise<{ folio: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { folio } = await params;
  return { title: `Orden ${folio}` };
}

/**
 * Detalle de una orden: botones de acción (cada uno abre un modal), ficha e historial.
 * La visibilidad se decide en el servidor (getOrderForActor); una orden ajena responde 404.
 */
export default async function OrderDetailPage({ params }: { params: Params }) {
  const user = await requirePermission(['orders:read', 'orders:read_own']);
  const folio = Number((await params).folio);
  if (!Number.isInteger(folio) || folio <= 0 || folio > 2147483647) notFound();

  let order: WorkOrder;
  try {
    order = await getOrderForActor(user, folio);
  } catch (error) {
    if (error instanceof AppError && error.code === 'not_found') notFound();
    throw error;
  }

  const allowed = allowedActions(user, order);
  const showHistory = can(user.role, 'orders:history');

  // Solo se consultan los catálogos/usuarios si hay formularios que los usan.
  const needsCatalogs = allowed.includes('edit_request');
  const [machines, procesos, turnos, assignable, history] = await Promise.all([
    needsCatalogs ? listCatalog('maquina') : [],
    needsCatalogs ? listCatalog('proceso') : [],
    needsCatalogs ? listCatalog('turno') : [],
    allowed.includes('assign') ? listAssignableUsers() : [],
    showHistory ? listHistory(folio) : [],
  ]);

  return (
    <>
      <PageHeader
        title={`Orden № ${order.folio}`}
        actions={
          <>
            <Button asChild variant="outline">
              <Link href="/ordenes">
                <ArrowLeft /> Volver
              </Link>
            </Button>
            {can(user.role, 'orders:print') && (
              <Button asChild variant="outline">
                <Link href={`/ordenes/${order.folio}/imprimir`} target="_blank">
                  <Printer /> Imprimir
                </Link>
              </Button>
            )}
          </>
        }
      />

      <div className="mb-6">
        <OrderActionBar
          order={order}
          allowed={allowed}
          catalogs={{ machines, procesos, turnos }}
          assignable={assignable}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_420px]">
        <div className="min-w-0">
          <OrderSheet order={order} />
        </div>
        {showHistory && (
          <div className="min-w-0">
            <HistoryTimeline entries={history} />
          </div>
        )}
      </div>
    </>
  );
}
