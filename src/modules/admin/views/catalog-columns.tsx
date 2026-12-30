'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { Pencil } from 'lucide-react';
import { ToneBadge } from '@/components/common/tone-badge';
import { DataTable } from '@/components/data-table/data-table';
import { Field } from '@/components/forms/action-form';
import { FormDialog } from '@/components/forms/form-dialog';
import { NativeSelect } from '@/components/forms/native-select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { updateCatalogAction } from '../controller/actions';
import type { CatalogType } from '../model/schema';

/** Fila de la tabla de catálogos. */
export interface CatalogTableRow {
  id: number;
  code: string;
  label: string;
  sort: number;
  active: boolean;
  processCode?: string | null;
}

export interface ProcessOption {
  code: string;
  label: string;
}

/** Botón de la fila: editar descripción, proceso (si es máquina), orden y estado. */
function CatalogActions({
  item,
  type,
  procesos,
}: {
  item: CatalogTableRow;
  type: CatalogType;
  procesos: ProcessOption[];
}) {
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
        {type === 'maquina' && (
          <Field label="Proceso" name="processCode" hint="Define en qué módulos aparece esta máquina.">
            <NativeSelect id="processCode" name="processCode" defaultValue={item.processCode ?? ''}>
              <option value="">Sin proceso</option>
              {procesos.map((p) => (
                <option key={p.code} value={p.code}>
                  {p.label}
                </option>
              ))}
            </NativeSelect>
          </Field>
        )}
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

/** Tabla cliente de catálogos: muestra la columna Proceso y el selector solo en máquinas. */
export function CatalogTable({
  data,
  type,
  procesos,
}: {
  data: CatalogTableRow[];
  type: CatalogType;
  procesos: ProcessOption[];
}) {
  const processMap = new Map(procesos.map((p) => [p.code, p.label]));

  const columns: ColumnDef<CatalogTableRow>[] = [
    {
      accessorKey: 'code',
      header: 'Código',
      meta: { label: 'Código' },
      cell: ({ row }) => <span className="font-semibold">{row.original.code}</span>,
    },
    { accessorKey: 'label', header: 'Descripción', meta: { label: 'Descripción' } },
    ...(type === 'maquina'
      ? [
          {
            id: 'processCode',
            header: 'Proceso',
            meta: { label: 'Proceso' },
            accessorFn: (item: CatalogTableRow) =>
              item.processCode ? (processMap.get(item.processCode) ?? item.processCode) : 'Sin proceso',
            cell: ({ row }: { row: { original: CatalogTableRow } }) => {
              const code = row.original.processCode;
              return code ? (
                <ToneBadge tone="blue">{processMap.get(code) ?? code}</ToneBadge>
              ) : (
                <span className="text-xs text-muted-foreground">Sin proceso</span>
              );
            },
          } satisfies ColumnDef<CatalogTableRow>,
        ]
      : []),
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
      cell: ({ row }) => <CatalogActions item={row.original} type={type} procesos={procesos} />,
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={data}
      searchPlaceholder="Buscar código o descripción…"
      emptyMessage="Todavía no hay elementos."
    />
  );
}