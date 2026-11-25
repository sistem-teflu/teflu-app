import { can } from '@/lib/auth/permissions';
import type { OrderStatus } from './types';

// =====================================================================
// MODELO — reglas del flujo de una orden (máquina de estados) y de quién puede hacer qué.
// Todo aquí es PURO (sin BD ni red), por eso es fácil de probar y de modificar.
//
//   abierta ──start──▶ en_proceso ──finish──▶ terminada ──approve──▶ cerrada
//      │                   │  ▲                    │
//      └──cancel──▶ cancelada ◀┘                   └──reopen──▶ en_proceso
//
// Para agregar un paso al flujo: añade la acción a OrderAction, su regla en `canDo`
// y su estado destino en NEXT_STATUS.
// =====================================================================

export type OrderAction =
  | 'edit_request' // corregir los datos de la solicitud
  | 'assign' //       asignar responsable de ajuste
  | 'start' //        el técnico inicia el ajuste
  | 'save_execution' // guardar avance (actividades, refacciones, horas)
  | 'finish' //       el técnico termina y firma
  | 'approve' //      el jefe firma y cierra
  | 'reopen' //       el jefe regresa la orden a proceso
  | 'cancel'; //      cancelar

/** Lo mínimo que necesitamos saber de la persona que actúa. */
export interface Actor {
  id: string;
  role: string;
}

/** Lo mínimo que necesitamos saber de la orden para decidir permisos. */
export interface OrderState {
  status: OrderStatus;
  requestedBy: string | null;
  responsibleId: string | null;
}

/** Estado en el que queda la orden después de cada acción (si la acción lo cambia). */
export const NEXT_STATUS: Partial<Record<OrderAction, OrderStatus>> = {
  start: 'en_proceso',
  finish: 'terminada',
  approve: 'cerrada',
  reopen: 'en_proceso',
  cancel: 'cancelada',
};

/** Nombre de cada acción para mostrar en botones e historial. */
export const ACTION_LABELS: Record<OrderAction, string> = {
  edit_request: 'Editar solicitud',
  assign: 'Asignar responsable',
  start: 'Iniciar ajuste',
  save_execution: 'Guardar avance',
  finish: 'Terminar y firmar',
  approve: 'Firmar y cerrar',
  reopen: 'Reabrir',
  cancel: 'Cancelar orden',
};

/** ¿El actor puede ver esta orden? (todas, o solo las propias según su rol). */
export function canView(actor: Actor, order: Pick<OrderState, 'requestedBy'>): boolean {
  if (can(actor.role, 'orders:read')) return true;
  return can(actor.role, 'orders:read_own') && order.requestedBy === actor.id;
}

/**
 * ¿El actor puede ejecutar `action` sobre esta orden EN SU ESTADO ACTUAL?
 * Combina tres cosas: permiso del rol + estado de la orden + pertenencia (dueño / responsable).
 */
export function canDo(actor: Actor, order: OrderState, action: OrderAction): boolean {
  if (!canView(actor, order)) return false;
  const isAdmin = can(actor.role, 'users:manage');
  const isResponsible = order.responsibleId === actor.id;

  switch (action) {
    case 'edit_request':
      // Solo mientras está abierta. Un solicitante únicamente edita las suyas.
      return (
        order.status === 'abierta' &&
        can(actor.role, 'orders:edit_request') &&
        (can(actor.role, 'orders:read') || order.requestedBy === actor.id)
      );

    case 'assign':
      return (order.status === 'abierta' || order.status === 'en_proceso') && can(actor.role, 'orders:assign');

    case 'start':
      // Puede iniciar quien ejecuta, si la orden no tiene responsable o es él mismo.
      return (
        order.status === 'abierta' &&
        can(actor.role, 'orders:execute') &&
        (order.responsibleId === null || isResponsible || isAdmin)
      );

    case 'save_execution':
    case 'finish':
      return order.status === 'en_proceso' && can(actor.role, 'orders:execute') && (isResponsible || isAdmin);

    case 'approve':
    case 'reopen':
      return order.status === 'terminada' && can(actor.role, 'orders:approve');

    case 'cancel':
      return (order.status === 'abierta' || order.status === 'en_proceso') && can(actor.role, 'orders:cancel');

    default:
      return false;
  }
}

/** Todas las acciones disponibles para el actor sobre esta orden (para pintar los botones). */
export function allowedActions(actor: Actor, order: OrderState): OrderAction[] {
  const all: OrderAction[] = ['edit_request', 'assign', 'start', 'save_execution', 'finish', 'approve', 'reopen', 'cancel'];
  return all.filter((action) => canDo(actor, order, action));
}

/** ¿La orden ya no admite cambios? (estados finales). */
export function isFinal(status: OrderStatus): boolean {
  return status === 'cerrada' || status === 'cancelada';
}
