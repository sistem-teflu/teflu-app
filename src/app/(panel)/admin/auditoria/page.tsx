import type { Metadata } from 'next';
import Link from 'next/link';
import { Search, ShieldAlert, ShieldCheck } from 'lucide-react';
import { DataTable } from '@/components/data-table/data-table';
import { NativeSelect } from '@/components/forms/native-select';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { requirePermission } from '@/lib/auth/dal';
import { listAudit, verifyAuditChain } from '@/modules/admin/model/audit';
import { AUDIT_ENTITY_LABELS } from '@/modules/admin/model/audit-labels';
import { auditFiltersSchema } from '@/modules/admin/model/schema';
import { auditColumns, type AuditTableRow } from '@/modules/admin/views/audit-columns';

export const metadata: Metadata = { title: 'Auditoría' };

const PAGE_SIZE = 50;

/**
 * Bitácora global de auditoría (solo lectura) + verificación de integridad de la cadena de hashes.
 * La verificación recorre toda la tabla, por eso solo se ejecuta al pulsar el botón (?verify=1).
 */
export default async function AuditPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requirePermission('audit:read');
  const filters = auditFiltersSchema.parse(await searchParams);

  const [{ rows, total }, broken] = await Promise.all([
    listAudit({ entity: filters.entity, q: filters.q || undefined, page: filters.page, pageSize: PAGE_SIZE }),
    filters.verify ? verifyAuditChain() : Promise.resolve(undefined),
  ]);
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const tableRows: AuditTableRow[] = rows.map((r) => ({
    id: r.id,
    seq: r.seq,
    createdAt: r.createdAt.toISOString(),
    actorName: r.actorName,
    action: r.action,
    entity: r.entity,
    entityId: r.entityId,
  }));

  /** URL de la verificación conservando los filtros. */
  const verifyHref = (() => {
    const p = new URLSearchParams();
    if (filters.entity) p.set('entity', filters.entity);
    if (filters.q) p.set('q', filters.q);
    p.set('verify', '1');
    return `/admin/auditoria?${p.toString()}`;
  })();

  return (
    <>
      <PageHeader
        title="Auditoría"
        description="La bitácora no se puede editar ni borrar."
        actions={
          <Button asChild variant="outline">
            <Link href={verifyHref}>
              <ShieldCheck /> Verificar integridad
            </Link>
          </Button>
        }
      />

      {broken !== undefined &&
        (broken === null ? (
          <p role="status" className="mb-4 flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            <ShieldCheck className="size-4" aria-hidden /> Cadena de auditoría íntegra: ningún registro fue alterado.
          </p>
        ) : (
          <p role="alert" className="mb-4 flex items-center gap-2 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
            <ShieldAlert className="size-4" aria-hidden /> ¡Atención! Se detectó una alteración a partir del registro #{broken}.
          </p>
        ))}

      <form className="mb-4 grid gap-2 sm:grid-cols-[1fr_200px_auto]" role="search">
        <Input name="q" defaultValue={filters.q} placeholder="Buscar usuario, folio, acción…" aria-label="Buscar" />
        <NativeSelect name="entity" defaultValue={filters.entity ?? ''} aria-label="Tipo de registro">
          <option value="">Todos los tipos</option>
          {Object.entries(AUDIT_ENTITY_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </NativeSelect>
        <Button type="submit" variant="secondary">
          <Search /> Filtrar
        </Button>
      </form>

      <DataTable
        columns={auditColumns}
        data={tableRows}
        emptyMessage="No hay registros que coincidan."
        serverPagination={{ page: filters.page, pageCount, total, params: { q: filters.q, entity: filters.entity } }}
      />
    </>
  );
}
