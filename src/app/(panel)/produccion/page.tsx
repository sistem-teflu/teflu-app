import type { Metadata } from 'next';
import { Plus, Search } from 'lucide-react';
import { DataTable } from '@/components/data-table/data-table';
import { FormDialog } from '@/components/forms/form-dialog';
import { NativeSelect } from '@/components/forms/native-select';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { requirePermission } from '@/lib/auth/dal';
import { can } from '@/lib/auth/permissions';
import { detectShiftCode, detectShiftKind } from '@/lib/datetime';
import { listCatalog } from '@/modules/orders/model/repository';
import { createProductionLogAction } from '@/modules/production/controller/actions';
import { listProductionLogs } from '@/modules/production/model/repository';
import { productionFiltersSchema } from '@/modules/production/model/schema';
import { productionColumns, type ProductionTableRow } from '@/modules/production/views/production-columns';
import { ProductionFormFields } from '@/modules/production/views/production-form-fields';

export const metadata: Metadata = { title: 'Piezas por componente' };

const PAGE_SIZE = 20;

const FALLBACK_SHIFT_LABELS = {
  dia: 'Día',
  tarde: 'Tarde',
  noche: 'Noche',
} as const;

export default async function ProductionPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const user = await requirePermission(['production:read']);
  const query = await searchParams;
  const filters = productionFiltersSchema.parse(query);
  const canCreate = can(user.role, 'production:create');
  const canDelete = can(user.role, 'production:delete');

  const [{ rows, total }, components, turnos] = await Promise.all([
    listProductionLogs({
      q: filters.q || undefined,
      turno: filters.turno || undefined,
      page: filters.page,
      pageSize: PAGE_SIZE,
    }),
    canCreate ? listCatalog('componente') : [],
    listCatalog('turno'),
  ]);

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const shiftCode = detectShiftCode(turnos);
  const matchedTurno = shiftCode ? turnos.find((t) => t.code === shiftCode) : undefined;
  const kind = detectShiftKind();
  const detectedTurno = matchedTurno?.label ?? (kind ? FALLBACK_SHIFT_LABELS[kind] : 'Sin turno');

  const tableRows: ProductionTableRow[] = rows.map((r) => ({
    id: r.id,
    createdAt: r.createdAt.toISOString(),
    turno: r.turno,
    adjusterName: r.adjusterName,
    componente: r.componente,
    machineCode: r.machineCode,
    pieces: r.pieces,
    hadChange: r.hadChange,
    comments: r.comments,
    canDelete,
  }));

  return (
    <>
      <PageHeader
        title="Piezas por componente"
        description="Registro de piezas trabajadas por componente al finalizar el turno."
        actions={
          canCreate ? (
            <FormDialog
              trigger={
                <Button>
                  <Plus /> Registrar piezas
                </Button>
              }
              title="Registrar piezas trabajadas"
              description="El turno y el ajustador se asignan automáticamente al guardar."
              action={createProductionLogAction}
              submitLabel="Guardar registro"
              size="lg"
            >
              <ProductionFormFields
                components={components}
                adjusterName={user.name}
                detectedTurno={detectedTurno}
              />
            </FormDialog>
          ) : undefined
        }
      />

      <form className="mb-4 grid gap-2 sm:grid-cols-[1fr_200px_auto]" role="search">
        <Input
          name="q"
          defaultValue={filters.q}
          placeholder="Buscar componente, máquina, ajustador…"
          aria-label="Buscar"
        />
        <NativeSelect name="turno" defaultValue={filters.turno ?? ''} aria-label="Turno">
          <option value="">Todos los turnos</option>
          {turnos.map((t) => (
            <option key={t.code} value={t.label}>
              {t.label}
            </option>
          ))}
        </NativeSelect>
        <Button type="submit" variant="secondary">
          <Search /> Buscar
        </Button>
      </form>

      <DataTable
        columns={productionColumns}
        data={tableRows}
        emptyMessage="No hay registros de piezas aún."
        serverPagination={{
          page: filters.page,
          pageCount,
          total,
          params: { q: filters.q, turno: filters.turno },
        }}
      />
    </>
  );
}