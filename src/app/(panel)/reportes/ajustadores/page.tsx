import type { Metadata } from 'next';
import Link from 'next/link';
import { Search, X } from 'lucide-react';
import { z } from 'zod';
import { DataTable } from '@/components/data-table/data-table';
import { NativeSelect } from '@/components/forms/native-select';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { requirePermission } from '@/lib/auth/dal';
import { listAssignableUsers, listCatalog } from '@/modules/orders/model/repository';
import { listActivePartNumberOptions } from '@/modules/part-numbers/model/repository';
import { getAdjusterReport } from '@/modules/reports/model/repository';
import { formatDuration } from '@/modules/reports/model/format';
import {
  adjusterReportColumns,
  type AdjusterReportTableRow,
} from '@/modules/reports/views/adjuster-report-columns';

export const metadata: Metadata = { title: 'Reporte de ajustadores' };

const filterSchema = z.object({
  turno: z.string().trim().max(40).optional().catch(undefined),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().catch(undefined),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().catch(undefined),
  adjusterId: z.string().uuid().optional().catch(undefined),
  partNumber: z.string().trim().max(80).optional().catch(undefined),
});

export default async function AdjustersReportPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  await requirePermission(['reports:read']);
  const filters = filterSchema.parse(await searchParams);

  const [rows, turnos, adjusters, partNumbers] = await Promise.all([
    getAdjusterReport(filters),
    listCatalog('turno'),
    listAssignableUsers(),
    listActivePartNumberOptions(),
  ]);

  const tableRows: AdjusterReportTableRow[] = rows.map((r) => ({
    folio: r.folio,
    date: r.date.toISOString(),
    turno: r.turno,
    adjusterName: r.adjusterName,
    partNumber: r.partNumber,
    scrapQty: r.scrapQty,
    adjustmentMinutes: r.adjustmentMinutes,
    defectReason: r.defectReason,
    activities: r.activities,
  }));

  const totalScrap = rows.reduce((sum, r) => sum + r.scrapQty, 0);
  const timedRows = rows.filter((r) => r.adjustmentMinutes !== null);
  const totalMinutes = timedRows.reduce((sum, r) => sum + (r.adjustmentMinutes ?? 0), 0);
  const avgMinutes = timedRows.length > 0 ? Math.round(totalMinutes / timedRows.length) : null;

  return (
    <>
      <PageHeader
        title="Reporte de ajustadores"
        description="Seguimiento de scrap, defectos, actividades y tiempo de ajuste (desde inicio hasta término)."
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Ajustes mostrados</p>
            <p className="mt-1 text-2xl font-bold tabular-nums">{rows.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Total de scrap</p>
            <p className="mt-1 text-2xl font-bold tabular-nums">{totalScrap.toLocaleString('es-MX')}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Tiempo promedio de ajuste</p>
            <p className="mt-1 text-2xl font-bold tabular-nums">{formatDuration(avgMinutes)}</p>
          </CardContent>
        </Card>
      </div>

      <form className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1fr_1fr_auto]" role="search">
        <Input type="date" name="from" defaultValue={filters.from} aria-label="Fecha desde" />
        <Input type="date" name="to" defaultValue={filters.to} aria-label="Fecha hasta" />

        <NativeSelect name="turno" defaultValue={filters.turno ?? ''} aria-label="Turno">
          <option value="">Todos los turnos</option>
          {turnos.map((t) => (
            <option key={t.code} value={t.code}>
              {t.label}
            </option>
          ))}
        </NativeSelect>

        <NativeSelect name="adjusterId" defaultValue={filters.adjusterId ?? ''} aria-label="Ajustador">
          <option value="">Todos los ajustadores</option>
          {adjusters.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </NativeSelect>

        <Input
          name="partNumber"
          list="report-part-numbers"
          defaultValue={filters.partNumber}
          placeholder="Número de parte…"
          aria-label="Número de parte"
        />
        <datalist id="report-part-numbers">
          {partNumbers.map((p) => (
            <option key={p.partNumber} value={p.partNumber}>
              {p.customer}
            </option>
          ))}
        </datalist>

        <div className="flex gap-1">
          <Button type="submit" variant="secondary">
            <Search /> Filtrar
          </Button>
          <Button asChild variant="ghost" title="Limpiar filtros">
            <Link href="/reportes/ajustadores">
              <X />
            </Link>
          </Button>
        </div>
      </form>

      <DataTable
        columns={adjusterReportColumns}
        data={tableRows}
        emptyMessage="No hay ajustes que coincidan con los filtros seleccionados."
      />
    </>
  );
}