'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { Trash2 } from 'lucide-react';
import { ToneBadge } from '@/components/common/tone-badge';
import { ConfirmSubmitButton } from '@/components/forms/action-form';
import { formatDateTime } from '@/lib/datetime';
import { deleteProductionLogAction } from '../controller/actions';

export interface ProductionTableRow {
  id: number;
  createdAt: string;
  turno: string;
  adjusterName: string;
  componente: string;
  machineCode: string;
  pieces: number;
  hadChange: boolean;
  comments: string | null;
  canDelete: boolean;
}

function DeleteCell({ row }: { row: ProductionTableRow }) {
  if (!row.canDelete) return null;
  return (
    <form action={deleteProductionLogAction as unknown as (formData: FormData) => void}>
      <input type="hidden" name="id" value={row.id} />
      <ConfirmSubmitButton
        variant="ghost"
        size="sm"
        className="text-destructive hover:text-destructive"
        confirmText={`¿Eliminar el registro de ${row.componente} (${row.pieces} piezas)?`}
      >
        <Trash2 className="h-4 w-4" aria-hidden />
      </ConfirmSubmitButton>
    </form>
  );
}

export const productionColumns: ColumnDef<ProductionTableRow>[] = [
  {
    accessorKey: 'createdAt',
    header: 'Fecha y hora',
    meta: { label: 'Fecha y hora' },
    cell: ({ row }) => formatDateTime(row.original.createdAt),
  },
  {
    accessorKey: 'turno',
    header: 'Turno',
    meta: { label: 'Turno' },
  },
  {
    accessorKey: 'adjusterName',
    header: 'Ajustador',
    meta: { label: 'Ajustador' },
  },
  {
    accessorKey: 'componente',
    header: 'Componente',
    meta: { label: 'Componente' },
    cell: ({ row }) => <span className="font-medium">{row.original.componente}</span>,
  },
  {
    accessorKey: 'machineCode',
    header: 'Máquina',
    meta: { label: 'Máquina' },
  },
  {
    accessorKey: 'pieces',
    header: 'Piezas',
    meta: { label: 'Piezas' },
    cell: ({ row }) => (
      <span className="font-semibold tabular-nums">
        {row.original.pieces.toLocaleString('es-MX')}
      </span>
    ),
  },
  {
    accessorKey: 'hadChange',
    header: 'Hubo cambio',
    meta: { label: 'Hubo cambio' },
    cell: ({ row }) => (
      <ToneBadge tone={row.original.hadChange ? 'amber' : 'gray'}>
        {row.original.hadChange ? 'Sí' : 'No'}
      </ToneBadge>
    ),
  },
  {
    accessorKey: 'comments',
    header: 'Comentarios',
    meta: { label: 'Comentarios' },
    cell: ({ row }) => (
      <span className="line-clamp-2 max-w-xs whitespace-normal text-muted-foreground">
        {row.original.comments || '—'}
      </span>
    ),
  },
  {
    id: 'actions',
    header: () => <span className="sr-only">Acciones</span>,
    cell: ({ row }) => <DeleteCell row={row.original} />,
  },
];