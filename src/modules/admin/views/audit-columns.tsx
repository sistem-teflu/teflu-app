'use client';

import Link from 'next/link';
import type { ColumnDef } from '@tanstack/react-table';
import { Badge } from '@/components/ui/badge';
import { formatDateTime } from '@/lib/datetime';
import { AUDIT_ACTION_LABELS } from '@/modules/orders/model/labels';
import { AUDIT_ENTITY_LABELS } from '../model/audit-labels';

/** Fila de la tabla de auditoría (las fechas llegan como texto ISO). */
export interface AuditTableRow {
  id: number;
  seq: number;
  createdAt: string;
  actorName: string;
  action: string;
  entity: string;
  entityId: string;
}

/** Columnas de la bitácora de auditoría (VISTA). */
export const auditColumns: ColumnDef<AuditTableRow>[] = [
  { accessorKey: 'seq', header: '#', meta: { label: '#', className: 'text-muted-foreground' } },
  {
    accessorKey: 'createdAt',
    header: 'Fecha',
    meta: { label: 'Fecha', className: 'whitespace-nowrap' },
    cell: ({ row }) => formatDateTime(row.original.createdAt),
  },
  { accessorKey: 'actorName', header: 'Usuario', meta: { label: 'Usuario' } },
  {
    accessorKey: 'action',
    header: 'Acción',
    meta: { label: 'Acción' },
    cell: ({ row }) => AUDIT_ACTION_LABELS[row.original.action] ?? row.original.action,
  },
  {
    id: 'record',
    header: 'Registro',
    meta: { label: 'Registro' },
    cell: ({ row }) => (
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge variant="secondary">{AUDIT_ENTITY_LABELS[row.original.entity] ?? row.original.entity}</Badge>
        {row.original.entity === 'work_order' ? (
          <Link href={`/ordenes/${row.original.entityId}`} className="font-medium text-primary hover:underline">
            № {row.original.entityId}
          </Link>
        ) : (
          <span className="break-all text-xs text-muted-foreground">{row.original.entityId}</span>
        )}
      </div>
    ),
  },
];
