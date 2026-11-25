import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { DataTable } from '@/components/data-table/data-table';
import { requireUser } from '@/lib/auth/dal';
import { can } from '@/lib/auth/permissions';
import { countByStatus } from '@/modules/orders/model/repository';
import { STATUS_LABELS, type OrderStatus } from '@/modules/orders/model/types';
import { listCatalog, listOrders } from '@/modules/orders/model/repository';
import { listFiltersSchema } from '@/modules/orders/model/schema';
import { orderColumns, type OrderRow } from '@/modules/orders/views/orders-columns';

export const metadata: Metadata = { title: 'Inicio' };

const PAGE_SIZE = 20;

/** Estatus que se muestran como tarjetas de resumen (y a dónde lleva cada una). */
const SUMMARY: OrderStatus[] = ['abierta', 'en_proceso', 'terminada', 'cerrada'];

/**
 * Inicio: resumen de órdenes por estatus. Un rol "solicitante" solo ve el conteo de sus propias órdenes.
 * Cuando agregues módulos nuevos, añade aquí sus tarjetas de resumen (cada una con su propio permiso).
 */
export default async function DashboardPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireUser();
  const seesOrders = can(user.role, 'orders:read') || can(user.role, 'orders:read_own');
  const counts = seesOrders ? await countByStatus(can(user.role, 'orders:read') ? undefined : user.id) : null;
  const query = await searchParams;
  const filters = listFiltersSchema.parse(query);
  const seesAll = can(user.role, 'orders:read');
  const canCreate = can(user.role, 'orders:create');

  const [{ rows, total }] = await Promise.all([
    listOrders({
      q: filters.q || undefined,
      status: filters.status,
      ownerId: seesAll ? undefined : user.id,
      page: filters.page,
      pageSize: PAGE_SIZE,
    }),
    canCreate ? listCatalog('maquina') : [],
    canCreate ? listCatalog('proceso') : [],
    canCreate ? listCatalog('turno') : [],
  ]);
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const allowedStatuses = ["abierta", "terminada"];

const tableRows: OrderRow[] = rows
.filter((o) => {
  const currentStatus = (o.status || "abierta").toLowerCase();
  return allowedStatuses.includes(currentStatus);
})
.map((o) => ({
  folio: o.folio,
  requestedAt: o.requestedAt.toISOString(),
  machineCode: o.machineCode,
  requesterName: o.requesterName,
  responsibleName: o.responsibleName,
  description: o.description,
  status: o.status || "abierta",
}));


  return (
    <>
      <PageHeader
        title={`Hola, ${user.name.split(' ')[0]}`}
        description="Resumen de la operación."
        actions={
          can(user.role, 'orders:create') ? (
            <Button asChild>
              <Link href="/ordenes?nueva=1">Nueva orden</Link>
            </Button>
          ) : undefined
        }
      />

      {counts ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {SUMMARY.map((status) => (
            <Link key={status} href={`/ordenes?status=${status}`} className="group">
              <Card className="transition-shadow group-hover:shadow-md">
                <CardContent className="p-4 sm:p-5">
                  <p className="text-sm text-muted-foreground">{STATUS_LABELS[status]}</p>
                  <p className="mt-1 text-3xl font-bold tabular-nums">{counts[status]}</p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Tu rol no tiene módulos operativos asignados.</p>
      )}

      <h2 className="mt-8 text-lg font-semibold">Órdenes abiertas</h2>

      <DataTable
        columns={orderColumns}
        data={tableRows}
        emptyMessage="No hay órdenes que coincidan."
        initialColumnVisibility={{ description: false }}
        serverPagination={{ page: filters.page, pageCount, total, params: { q: filters.q, status: filters.status } }}
      />
    </>
  );
}
