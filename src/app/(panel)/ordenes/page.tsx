import type { Metadata } from 'next';
import { Plus, Search } from 'lucide-react';
import { DataTable } from '@/components/data-table/data-table';
import { FormDialog } from '@/components/forms/form-dialog';
import { NativeSelect } from '@/components/forms/native-select';
import { PageHeader } from '@/components/layout/page-header';
import { SubmitButton } from '@/components/forms/action-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { requirePermission } from '@/lib/auth/dal';
import { can } from '@/lib/auth/permissions';
import { createOrderAction } from '@/modules/orders/controller/actions';
import { listCatalog, listOrders } from '@/modules/orders/model/repository';
import { listFiltersSchema } from '@/modules/orders/model/schema';
import { ORDER_STATUSES, STATUS_LABELS } from '@/modules/orders/model/types';
import { orderColumns, type OrderRow } from '@/modules/orders/views/orders-columns';
import { RequestFields } from '@/modules/orders/views/request-fields';

export const metadata: Metadata = { title: 'Órdenes de ajuste' };

const PAGE_SIZE = 20;

/**
 * Listado de órdenes: búsqueda y filtro por estatus (por URL, así se puede compartir o guardar en
 * favoritos) y tabla con paginación del servidor. Los roles "solo propias" únicamente ven lo que crearon.
 * "Nueva orden" abre un modal; con ?nueva=1 el modal se abre solo (lo usa el botón del Inicio).
 */
export default async function OrdersPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requirePermission(['orders:read', 'orders:read_own']);
  const query = await searchParams;
  const filters = listFiltersSchema.parse(query);
  const seesAll = can(user.role, 'orders:read');
  const canCreate = can(user.role, 'orders:create');

  const [{ rows, total }, machines, procesos, turnos] = await Promise.all([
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

  // La tabla recibe solo datos simples (texto/números): las fechas viajan como ISO.
  const tableRows: OrderRow[] = rows.map((o) => ({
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
        title="Órdenes de ajuste"
        description="Consulta, filtra y da seguimiento a las órdenes."
        actions={
          canCreate ? (
            <FormDialog
              defaultOpen={query.nueva === '1'}
              trigger={
                <Button>
                  <Plus /> Nueva orden
                </Button>
              }
              title="Nueva orden de ajuste"
              description="El folio, la fecha y la hora se registran automáticamente."
              action={createOrderAction}
              submitLabel="Crear orden"
              size="lg"
            >
              <RequestFields options={{ machines, procesos, turnos }} defaults={{ requesterName: user.name }} />
            </FormDialog>
          ) : undefined
        }
      />

      {/* Filtros: formulario GET (funciona sin JavaScript y deja los filtros en la URL). */}
      <form className="mb-4 grid gap-2 sm:grid-cols-[1fr_200px_auto]" role="search">
        <Input name="q" defaultValue={filters.q} placeholder="Buscar folio, máquina, solicitante…" aria-label="Buscar" />
        <NativeSelect name="status" defaultValue={filters.status ?? ''} aria-label="Estatus">
          <option value="">Todos los estatus</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </NativeSelect>
        <Button type="submit" variant="secondary">
          <Search /> Buscar
        </Button>
      </form>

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
