import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Printer } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { AppError } from '@/lib/action';
import { requirePermission } from '@/lib/auth/dal';
import { can } from '@/lib/auth/permissions';
import { listAssignableUsers, listCatalog } from '@/modules/orders/model/repository';
import { getOrderForActor } from '@/modules/orders/model/service';
import type { WorkOrder } from '@/modules/orders/model/types';
import { allowedActions } from '@/modules/orders/model/workflow';
import { OrderActionBar } from '@/modules/orders/views/order-action-bar';
import { OrderSheet } from '@/modules/orders/views/order-sheet';
import { listActivePartNumberOptions } from '@/modules/part-numbers/model/repository';

type Params = Promise<{ folio: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { folio } = await params;
  return { title: `Orden ${folio}` };
}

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
  const needsCatalogs = allowed.includes('edit_request');
  const [machines, procesos, turnos, partNumbers, assignable] = await Promise.all([
    needsCatalogs ? listCatalog('maquina') : [],
    needsCatalogs ? listCatalog('proceso') : [],
    needsCatalogs ? listCatalog('turno') : [],
    needsCatalogs ? listActivePartNumberOptions() : [],
    allowed.includes('assign') ? listAssignableUsers() : [],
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
          catalogs={{ machines, procesos, turnos, partNumbers }}
          assignable={assignable}
        />
      </div>

      <OrderSheet order={order} />
    </>
  );
}