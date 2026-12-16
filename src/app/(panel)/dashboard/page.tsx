import type { Metadata } from 'next';
import Link from 'next/link';
import { DataTable } from '@/components/data-table/data-table';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { requireUser } from '@/lib/auth/dal';
import { can } from '@/lib/auth/permissions';
import { countByStatus, listOrders } from '@/modules/orders/model/repository';
import { listFiltersSchema } from '@/modules/orders/model/schema';
import { STATUS_LABELS, type OrderStatus } from '@/modules/orders/model/types';
import { orderColumns, type OrderRow } from '@/modules/orders/views/orders-columns';

export const metadata: Metadata = { title: 'Inicio' };

const PAGE_SIZE = 20;
const SUMMARY: OrderStatus[] = ['abierta', 'en_proceso', 'terminada', 'cerrada'];
const PENDING_STATUSES: OrderStatus[] = ['abierta', 'terminada'];

export default async function DashboardPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireUser();
  const seesAll = can(user.role, 'orders:read');
  const seesOrders = seesAll || can(user.role, 'orders:read_own');
  const ownerId = seesAll ? undefined : user.id;

  const filters = listFiltersSchema.parse(await searchParams);

  const [counts, ordersResult] = seesOrders
    ? await Promise.all([
        countByStatus(ownerId),
        listOrders({
          q: filters.q || undefined,
          statuses: PENDING_STATUSES,
          ownerId,
          page: filters.page,
          pageSize: PAGE_SIZE,
        }),
      ])
    : [null, { rows: [], total: 0 }];

  const pageCount = Math.max(1, Math.ceil(ordersResult.total / PAGE_SIZE));

  const tableRows: OrderRow[] = ordersResult.rows.map((o) => ({
    folio: o.folio,
    requestedAt: o.requestedAt.toISOString(),
    machineCode: o.machineCode,
    requesterName: o.requesterName,
    responsibleName: o.responsibleName,
    description: o.description,
    status: o.status,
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
        <>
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

          <h2 className="mb-3 mt-8 text-lg font-semibold">Órdenes abiertas y por firmar</h2>

          <DataTable
            columns={orderColumns}
            data={tableRows}
            emptyMessage="No hay órdenes pendientes."
            initialColumnVisibility={{ description: false }}
            serverPagination={{ page: filters.page, pageCount, total: ordersResult.total, params: { q: filters.q } }}
          />
        </>
      ) : (
        <p className="text-sm text-muted-foreground">Tu rol no tiene módulos operativos asignados.</p>
      )}
    </>
  );
}