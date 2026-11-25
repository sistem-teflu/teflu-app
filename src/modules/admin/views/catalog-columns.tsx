'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { Pencil } from 'lucide-react';
import { ToneBadge } from '@/components/common/tone-badge';
import { Field } from '@/components/forms/action-form';
import { FormDialog } from '@/components/forms/form-dialog';
import { NativeSelect } from '@/components/forms/native-select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { updateCatalogAction } from '../controller/actions';

/** Fila de la tabla de catálogos. */
export interface CatalogTableRow {
  id: number;
  code: string;
  label: string;
  sort: number;
  active: boolean;
}

/** Botón de la fila: editar descripción, orden y estado (el código no se puede cambiar). */
function CatalogActions({ item }: { item: CatalogTableRow }) {
  return (
    <div className="flex justify-end">
      <FormDialog
        trigger={
          <Button variant="outline" size="sm">
            <Pencil /> Editar
          </Button>
        }
        title={`Editar ${item.code}`}
        description="El código no se puede cambiar porque las órdenes ya creadas lo guardan tal cual."
        action={updateCatalogAction}
        submitLabel="Guardar"
      >
        <input type="hidden" name="id" value={item.id} />
        <Field label="Descripción" name="label">
          <Input id="label" name="label" defaultValue={item.label} required maxLength={120} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Orden" name="sort" hint="Número menor aparece primero.">
            <Input id="sort" name="sort" type="number" min={0} max={9999} defaultValue={item.sort} />
          </Field>
          <Field label="Estado" name="active">
            <NativeSelect id="active" name="active" defaultValue={item.active ? 'activo' : 'inactivo'}>
              <option value="activo">Activo</option>
              <option value="inactivo">Inactivo</option>
            </NativeSelect>
          </Field>
        </div>
      </FormDialog>
    </div>
  );
}

/** Columnas de la tabla de catálogos (VISTA). */
export const catalogColumns: ColumnDef<CatalogTableRow>[] = [
  {
    accessorKey: 'code',
    header: 'Código',
    meta: { label: 'Código' },
    cell: ({ row }) => <span className="font-semibold">{row.original.code}</span>,
  },
  { accessorKey: 'label', header: 'Descripción', meta: { label: 'Descripción' } },
  { accessorKey: 'sort', header: 'Orden', meta: { label: 'Orden', className: 'hidden sm:table-cell' } },
  {
    id: 'status',
    header: 'Estado',
    meta: { label: 'Estado' },
    accessorFn: (item) => (item.active ? 'Activo' : 'Inactivo'),
    cell: ({ row }) =>
      row.original.active ? <ToneBadge tone="green">Activo</ToneBadge> : <ToneBadge tone="gray">Inactivo</ToneBadge>,
  },
  {
    id: 'actions',
    header: () => <span className="sr-only">Acciones</span>,
    cell: ({ row }) => <CatalogActions item={row.original} />,
  },
];
