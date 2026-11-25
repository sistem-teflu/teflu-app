import type { Metadata } from 'next';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { DataTable } from '@/components/data-table/data-table';
import { Field } from '@/components/forms/action-form';
import { FormDialog } from '@/components/forms/form-dialog';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { requirePermission } from '@/lib/auth/dal';
import { createCatalogAction } from '@/modules/admin/controller/actions';
import { listCatalogItems } from '@/modules/admin/model/catalogs';
import { CATALOG_TYPES, CATALOG_TYPE_LABELS, type CatalogType } from '@/modules/admin/model/schema';
import { catalogColumns, type CatalogTableRow } from '@/modules/admin/views/catalog-columns';

export const metadata: Metadata = { title: 'Catálogos' };

/**
 * Catálogos (máquinas, procesos, turnos). Un solo tipo a la vez, elegido por ?tipo=.
 * Las opciones activas alimentan los formularios del módulo de órdenes.
 */
export default async function CatalogsPage({ searchParams }: { searchParams: Promise<{ tipo?: string }> }) {
  await requirePermission('catalogs:manage');
  const { tipo } = await searchParams;
  const type: CatalogType = (CATALOG_TYPES as readonly string[]).includes(tipo ?? '') ? (tipo as CatalogType) : 'maquina';
  const items = await listCatalogItems(type);

  const rows: CatalogTableRow[] = items.map((i) => ({
    id: i.id,
    code: i.code,
    label: i.label,
    sort: i.sort,
    active: i.active,
  }));

  return (
    <>
      <PageHeader
        title="Catálogos"
        description="Las opciones activas aparecen en los formularios. Desactivar no afecta a las órdenes ya creadas."
        actions={
          <FormDialog
            trigger={
              <Button>
                <Plus /> Agregar a {CATALOG_TYPE_LABELS[type].toLowerCase()}
              </Button>
            }
            title={`Agregar a ${CATALOG_TYPE_LABELS[type].toLowerCase()}`}
            action={createCatalogAction}
            submitLabel="Agregar"
          >
            <input type="hidden" name="type" value={type} />
            <Field label="Código" name="code" hint="Es lo que se guarda en la orden. No se puede cambiar después.">
              <Input id="code" name="code" required maxLength={40} />
            </Field>
            <Field label="Descripción" name="label">
              <Input id="label" name="label" required maxLength={120} />
            </Field>
            <Field label="Orden" name="sort" hint="Número menor aparece primero.">
              <Input id="sort" name="sort" type="number" min={0} max={9999} defaultValue={items.length + 1} />
            </Field>
          </FormDialog>
        }
      />

      <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Tipo de catálogo">
        {CATALOG_TYPES.map((t) => (
          <Button key={t} asChild size="sm" variant={t === type ? 'default' : 'outline'}>
            <Link href={`/admin/catalogos?tipo=${t}`} role="tab" aria-selected={t === type}>
              {CATALOG_TYPE_LABELS[t]}
            </Link>
          </Button>
        ))}
      </div>

      <DataTable
        columns={catalogColumns}
        data={rows}
        searchPlaceholder="Buscar código o descripción…"
        emptyMessage="Todavía no hay elementos."
      />
    </>
  );
}
