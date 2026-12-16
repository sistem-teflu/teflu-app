'use client';

import Link from 'next/link';
import type { ColumnDef } from '@tanstack/react-table';
import { Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatDate } from '@/lib/datetime';
import type { OrderStatus } from '../model/types';
import { StatusBadge } from './status-badge';

export interface OrderRow {
  folio: number;
  requestedAt: string;
  machineCode: string;
  requesterName: string;
  responsibleName: string | null;
  description: string;
  status: OrderStatus;
}

export const orderColumns: ColumnDef<OrderRow>[] = [
  {
    accessorKey: 'folio',
    header: 'Folio',
    meta: { label: 'Folio' },
    cell: ({ row }) => (
      <Link href={`/ordenes/${row.original.folio}`} className="font-semibold text-primary hover:underline">
        {String(row.original.folio).padStart(4, '0')}
      </Link>
    ),
  },
  {
    accessorKey: 'requestedAt',
    header: 'Fecha',
    meta: { label: 'Fecha' },
    cell: ({ row }) => formatDate(row.original.requestedAt),
  },
  { accessorKey: 'machineCode', header: 'Máquina', meta: { label: 'Máquina' } },
  {
    accessorKey: 'requesterName',
    header: 'Solicitante',
    meta: { label: 'Solicitante', className: 'hidden md:table-cell' },
  },
  {
    accessorKey: 'responsibleName',
    header: 'Responsable',
    meta: { label: 'Responsable', className: 'hidden lg:table-cell' },
    cell: ({ row }) => row.original.responsibleName ?? '—',
  },
  {
    accessorKey: 'description',
    header: 'Descripción',
    meta: { label: 'Descripción' },
    cell: ({ row }) => <span className="line-clamp-2 max-w-xs whitespace-normal">{row.original.description}</span>,
  },
  {
    accessorKey: 'status',
    header: 'Estatus',
    meta: { label: 'Estatus' },
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
  },
  {
    id: 'actions',
    header: () => <span className="sr-only">Acciones</span>,
    cell: ({ row }) => (
      <Button asChild variant="ghost" size="sm">
        <Link href={`/ordenes/${row.original.folio}`} aria-label={`Ver orden ${row.original.folio}`}>
          <Eye /> Ver
        </Link>
      </Button>
    ),
  },
];