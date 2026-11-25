// =====================================================================
// MODELO — tipos del módulo "Órdenes de ajuste".
// Reflejan 1:1 la tabla work_orders (ver db/migrations/001_init.sql).
// =====================================================================

export const ORDER_STATUSES = ['abierta', 'en_proceso', 'terminada', 'cerrada', 'cancelada'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const STATUS_LABELS: Record<OrderStatus, string> = {
  abierta: 'Abierta',
  en_proceso: 'En proceso',
  terminada: 'Terminada (por firmar)',
  cerrada: 'Cerrada',
  cancelada: 'Cancelada',
};

/** Una fila de la tabla "Refacciones utilizadas" de la hoja. */
export interface OrderPart {
  qty: number;
  description: string;
}

/** Firma electrónica: quién firmó y cuándo (ISO string, porque viaja como JSON). */
export interface OrderSignature {
  userId: string;
  name: string;
  at: string;
}

export interface OrderSignatures {
  /** Personal de ajuste. */
  tech?: OrderSignature;
  /** Jefe inmediato. */
  boss?: OrderSignature;
}

export interface WorkOrder {
  folio: number;
  status: OrderStatus;
  // Solicitud
  requesterName: string;
  requestedBy: string | null;
  requestedAt: Date;
  machineCode: string;
  proceso: string;
  turno: string;
  stopCause: boolean;
  description: string;
  // Ejecución
  responsibleId: string | null;
  responsibleName: string | null;
  startedAt: Date | null;
  finishedAt: Date | null;
  activities: string | null;
  parts: OrderPart[];
  // Cierre
  signatures: OrderSignatures;
  cancelReason: string | null;
  // Control
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

/** Campos que se pueden modificar con un UPDATE (el repositorio solo acepta estos). */
export type OrderPatch = Partial<
  Pick<
    WorkOrder,
    | 'status'
    | 'requesterName'
    | 'machineCode'
    | 'proceso'
    | 'turno'
    | 'stopCause'
    | 'description'
    | 'responsibleId'
    | 'responsibleName'
    | 'startedAt'
    | 'finishedAt'
    | 'activities'
    | 'parts'
    | 'signatures'
    | 'cancelReason'
  >
>;

/** Una entrada del historial de cambios (viene de audit_log). */
export interface HistoryEntry {
  id: number;
  action: string;
  actorId: string | null;
  actorName: string;
  changes: Record<string, { from: unknown; to: unknown }>;
  meta: Record<string, unknown>;
  createdAt: Date;
}
