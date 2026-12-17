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
import { updatePartNumberAction } from '../controller/actions';
import { MACHINE_TYPE_LABELS, type PartNumberRow } from '../model/types';

interface PartNumbersTableProps {
  rows: PartNumberRow[];
  machines: Array<{ code: string; label: string }>;
}

export function PartNumbersTable({ rows, machines }: PartNumbersTableProps) {
  const columns: ColumnDef<PartNumberRow>[] = [
    {
      accessorKey: 'partNumber',
      header: 'Número de parte',
      meta: { label: 'Número de parte' },
      cell: ({ row }) => <span className="font-semibold">{row.original.partNumber}</span>,
    },
    {
      accessorKey: 'customer',
      header: 'Cliente',
      meta: { label: 'Cliente' },
    },
    {
      accessorKey: 'machineCode',
      header: 'Máquina',
      meta: { label: 'Máquina' },
    },
    {
      accessorKey: 'machineType',
      header: 'Tipo',
      meta: { label: 'Tipo' },
      cell: ({ row }) => (
        <ToneBadge tone={row.original.machineType === 'principal' ? 'blue' : 'amber'}>
          {MACHINE_TYPE_LABELS[row.original.machineType]}
        </ToneBadge>
      ),
    },
    {
      accessorKey: 'cycleTime',
      header: 'Tiempo ciclo (seg)',
      meta: { label: 'Tiempo ciclo' },
      cell: ({ row }) => <span className="tabular-nums">{row.original.cycleTime}</span>,
    },
    {
      accessorKey: 'ratePerHour',
      header: 'Meta x hora (RATE)',
      meta: { label: 'RATE' },
      cell: ({ row }) => <span className="tabular-nums">{row.original.ratePerHour}</span>,
    },
    {
      accessorKey: 'active',
      header: 'Estado',
      meta: { label: 'Estado' },
      cell: ({ row }) =>
        row.original.active ? <ToneBadge tone="green">Activo</ToneBadge> : <ToneBadge tone="gray">Inactivo</ToneBadge>,
    },
    {
      id: 'actions',
      header: () => <span className="sr-only">Acciones</span>,
      cell: ({ row }) => {
        const item = row.original;
        return (
          <div className="flex justify-end">
            <FormDialog
              trigger={
                <Button variant="outline" size="sm">
                  <Pencil /> Editar
                </Button>
              }
              title={`Editar ${item.partNumber}`}
              action={updatePartNumberAction}
              submitLabel="Guardar cambios"
            >
              <input type="hidden" name="id" value={item.id} />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Cliente" name="customer">
                  <Input id="customer" name="customer" defaultValue={item.customer} required maxLength={120} />
                </Field>
                <Field label="Número de parte" name="partNumber">
                  <Input id="partNumber" name="partNumber" defaultValue={item.partNumber} required maxLength={80} />
                </Field>
                <Field label="Máquina" name="machineCode">
                  <NativeSelect id="machineCode" name="machineCode" defaultValue={item.machineCode} required>
                    {machines.map((m) => (
                      <option key={m.code} value={m.code}>
                        {m.code === m.label ? m.code : `${m.code} — ${m.label}`}
                      </option>
                    ))}
                  </NativeSelect>
                </Field>
                <Field label="Tipo de máquina" name="machineType">
                  <NativeSelect id="machineType" name="machineType" defaultValue={item.machineType} required>
                    <option value="principal">Principal</option>
                    <option value="opcional">Opcional</option>
                  </NativeSelect>
                </Field>
                <Field label="Tiempo ciclo (seg)" name="cycleTime">
                  <Input
                    id="cycleTime"
                    name="cycleTime"
                    type="number"
                    step="0.01"
                    min="0.01"
                    defaultValue={item.cycleTime}
                    required
                  />
                </Field>
                <Field label="Meta x hora (RATE)" name="ratePerHour">
                  <Input
                    id="ratePerHour"
                    name="ratePerHour"
                    type="number"
                    step="0.01"
                    min="0.01"
                    defaultValue={item.ratePerHour}
                    required
                  />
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
      },
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={rows}
      emptyMessage="Aún no hay números de parte registrados."
    />
  );
}