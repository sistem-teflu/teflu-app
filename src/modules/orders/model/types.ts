export const ORDER_STATUSES = ['abierta', 'en_proceso', 'terminada', 'cerrada', 'cancelada'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const STATUS_LABELS: Record<OrderStatus, string> = {
  abierta: 'Abierta',
  en_proceso: 'En proceso',
  terminada: 'Terminada (por firmar)',
  cerrada: 'Cerrada',
  cancelada: 'Cancelada',
};

export interface OrderPart {
  qty: number;
  description: string;
}

export interface OrderSignature {
  userId: string;
  name: string;
  at: string;
}

export interface OrderSignatures {
  tech?: OrderSignature;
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
  partNumber: string | null;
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
  scrapQty: number;
  defectReason: string | null;
  // Cierre
  signatures: OrderSignatures;
  cancelReason: string | null;
  // Control
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

export type OrderPatch = Partial<
  Pick<
    WorkOrder,
    | 'status'
    | 'requesterName'
    | 'machineCode'
    | 'proceso'
    | 'partNumber'
    | 'turno'
    | 'stopCause'
    | 'description'
    | 'responsibleId'
    | 'responsibleName'
    | 'startedAt'
    | 'finishedAt'
    | 'activities'
    | 'parts'
    | 'scrapQty'
    | 'defectReason'
    | 'signatures'
    | 'cancelReason'
  >
>;