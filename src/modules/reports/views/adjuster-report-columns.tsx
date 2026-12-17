'use client';

import Link from 'next/link';
import type { ColumnDef } from '@tanstack/react-table';
import { formatDate } from '@/lib/datetime';
import { formatDuration } from '../model/format';

export interface AdjusterReportTableRow {
  folio: number;
  date: string;
  turno: string;
  adjusterName: string | null;
  partNumber: string | null;
  scrapQty: number;
  adjustmentMinutes: number | null;
  defectReason: string | null;
  activities: string | null;
}



export const adjusterReportColumns: ColumnDef<AdjusterReportTableRow>[] = [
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
    accessorKey: 'date',
    header: 'Fecha',
    meta: { label: 'Fecha' },
    cell: ({ row }) => formatDate(row.original.date),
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
    cell: ({ row }) => row.original.adjusterName || '—',
  },
  {
    accessorKey: 'partNumber',
    header: 'Número de parte',
    meta: { label: 'Número de parte' },
    cell: ({ row }) => row.original.partNumber || '—',
  },
  {
    accessorKey: 'scrapQty',
    header: 'Scrap',
    meta: { label: 'Scrap' },
    cell: ({ row }) => <span className="font-semibold tabular-nums">{row.original.scrapQty}</span>,
  },
  {
    accessorKey: 'adjustmentMinutes',
    header: 'Tiempo de ajuste',
    meta: { label: 'Tiempo de ajuste' },
    cell: ({ row }) => <span className="tabular-nums">{formatDuration(row.original.adjustmentMinutes)}</span>,
  },
  {
    accessorKey: 'defectReason',
    header: 'Defecto',
    meta: { label: 'Defecto' },
    cell: ({ row }) => (
      <span className="line-clamp-2 max-w-[180px] whitespace-normal">{row.original.defectReason || '—'}</span>
    ),
  },
  {
    accessorKey: 'activities',
    header: 'Actividades realizadas',
    meta: { label: 'Actividades' },
    cell: ({ row }) => (
      <span className="line-clamp-3 max-w-xs whitespace-normal text-muted-foreground">
        {row.original.activities || '—'}
      </span>
    ),
  },
];