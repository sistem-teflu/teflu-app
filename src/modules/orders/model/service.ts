import 'server-only';
import { AppError } from '@/lib/action';
import { diffObjects, writeAudit } from '@/lib/audit';
import { zonedLocalToDate } from '@/lib/datetime';
import { db, type Queryable } from '@/lib/db';
import { AUDITED_FIELDS } from './labels';
import * as repo from './repository';
import type { RequestInput } from './schema';
import type { OrderPart, OrderPatch, OrderSignatures, WorkOrder } from './types';
import { canDo, canView, NEXT_STATUS, type Actor, type OrderAction } from './workflow';

// =====================================================================
// MODELO — servicio: la lógica de negocio del módulo.
// Cada operación corre en UNA transacción que incluye el cambio Y su registro de auditoría:
// o se guardan los dos o no se guarda ninguno.
// =====================================================================

/** Persona que ejecuta la operación (viene de la sesión, nunca del formulario). */
export interface ServiceActor extends Actor {
  name: string;
}

/** Lo que devuelve un "constructor de cambios" (ver `mutate`). */
interface Mutation {
  patch: OrderPatch;
  /** Acción que se anota en la bitácora (ver AUDIT_ACTION_LABELS). */
  auditAction: string;
  /** Datos extra para la bitácora (ej. el motivo). */
  meta?: Record<string, unknown>;
}

/**
 * Motor genérico para modificar una orden. Hace, en una transacción:
 *   1. Bloquea la fila (FOR UPDATE).  2. Verifica la versión (bloqueo optimista).
 *   3. Verifica que el actor pueda hacer la acción en el estado actual.
 *   4. Aplica el cambio.  5. Calcula el diff y lo guarda en la bitácora.
 * Para agregar una acción nueva solo escribes su función `build` (ver más abajo).
 */
async function mutate(
  actor: ServiceActor,
  folio: number,
  expectedVersion: number,
  action: OrderAction,
  build: (current: WorkOrder, tx: Queryable) => Promise<Mutation> | Mutation,
): Promise<WorkOrder> {
  return db.transaction(async (tx) => {
    const current = await repo.getOrder(tx, folio, { lock: true });
    if (!current) throw new AppError('not_found', 'La orden no existe.');
    if (current.version !== expectedVersion) {
      throw new AppError('conflict', 'Otra persona modificó esta orden mientras la editabas. Recarga la página e inténtalo de nuevo.');
    }
    if (!canDo(actor, current, action)) {
      throw new AppError('forbidden', 'No puedes realizar esta acción con la orden en su estado actual.');
    }

    const { patch, auditAction, meta } = await build(current, tx);
    const nextStatus = NEXT_STATUS[action];
    if (nextStatus) patch.status = nextStatus;

    const updated = await repo.updateOrder(tx, folio, expectedVersion, patch);
    if (!updated) throw new AppError('conflict', 'La orden cambió mientras se guardaba. Recarga la página.');

    await writeAudit(tx, {
      entity: 'work_order',
      entityId: folio,
      action: auditAction,
      actor: { id: actor.id, name: actor.name },
      changes: diffObjects({ ...current }, { ...updated }, AUDITED_FIELDS),
      meta,
    });
    return updated;
  });
}

/** Crea una orden nueva (estado "abierta") y registra la creación en la bitácora. */
export async function createOrder(actor: ServiceActor, input: RequestInput): Promise<WorkOrder> {
  return db.transaction(async (tx) => {
    const order = await repo.insertOrder(tx, { ...input, requestedBy: actor.id });
    await writeAudit(tx, {
      entity: 'work_order',
      entityId: order.folio,
      action: 'create',
      actor: { id: actor.id, name: actor.name },
      changes: diffObjects(null, { ...order }, AUDITED_FIELDS),
    });
    return order;
  });
}

/**
 * Obtiene una orden verificando que el actor tenga derecho a verla.
 * Si no existe O no puede verla responde igual ("no existe") para no revelar folios ajenos.
 */
export async function getOrderForActor(actor: Actor, folio: number): Promise<WorkOrder> {
  const order = await repo.getOrder(db, folio);
  if (!order || !canView(actor, order)) throw new AppError('not_found', 'La orden no existe.');
  return order;
}

/** Corrige los datos de la solicitud (solo mientras la orden está abierta). */
export function editRequest(actor: ServiceActor, folio: number, version: number, input: RequestInput) {
  return mutate(actor, folio, version, 'edit_request', () => ({
    patch: { ...input },
    auditAction: 'update',
  }));
}

/** Asigna a un técnico como responsable de ajuste. */
export function assignResponsible(actor: ServiceActor, folio: number, version: number, responsibleId: string) {
  return mutate(actor, folio, version, 'assign', async (_current, tx) => {
    const [user] = await tx.query<{ id: string; name: string }>(
      `select id, name from users where id = $1 and active = true and role in ('tecnico', 'admin')`,
      [responsibleId],
    );
    if (!user) throw new AppError('invalid', 'El responsable seleccionado no es válido.');
    return { patch: { responsibleId: user.id, responsibleName: user.name }, auditAction: 'assign' };
  });
}

/** El técnico inicia el ajuste: se queda como responsable (si no había) y se marca la hora de inicio. */
export function startOrder(actor: ServiceActor, folio: number, version: number, startedAtLocal?: string) {
  return mutate(actor, folio, version, 'start', (current) => ({
    patch: {
      responsibleId: current.responsibleId ?? actor.id,
      responsibleName: current.responsibleName ?? actor.name,
      startedAt: startedAtLocal ? zonedLocalToDate(startedAtLocal) : new Date(),
    },
    auditAction: 'start',
  }));
}

/** Datos capturados por el personal de ajuste (texto de fecha en hora local de la planta). */
export interface ExecutionInput {
  activities?: string;
  startedAt?: string;
  finishedAt?: string;
  parts: OrderPart[];
}

/** Convierte lo capturado en el formulario a los campos de la orden. */
function executionPatch(input: ExecutionInput): OrderPatch {
  return {
    activities: input.activities || null,
    startedAt: input.startedAt ? zonedLocalToDate(input.startedAt) : null,
    finishedAt: input.finishedAt ? zonedLocalToDate(input.finishedAt) : null,
    parts: input.parts,
  };
}

/** Guarda el avance (borrador) sin cambiar el estatus. */
export function saveExecution(actor: ServiceActor, folio: number, version: number, input: ExecutionInput) {
  return mutate(actor, folio, version, 'save_execution', () => ({
    patch: executionPatch(input),
    auditAction: 'update',
  }));
}

/** El técnico termina: guarda lo capturado y firma electrónicamente como "personal de ajuste". */
export function finishOrder(actor: ServiceActor, folio: number, version: number, input: ExecutionInput) {
  return mutate(actor, folio, version, 'finish', (current) => {
    const signatures: OrderSignatures = {
      ...current.signatures,
      tech: { userId: actor.id, name: actor.name, at: new Date().toISOString() },
    };
    return { patch: { ...executionPatch(input), signatures }, auditAction: 'finish' };
  });
}

/** El jefe inmediato firma y cierra la orden (ya no podrá modificarse). */
export function approveOrder(actor: ServiceActor, folio: number, version: number) {
  return mutate(actor, folio, version, 'approve', (current) => {
    const signatures: OrderSignatures = {
      ...current.signatures,
      boss: { userId: actor.id, name: actor.name, at: new Date().toISOString() },
    };
    return { patch: { signatures }, auditAction: 'approve' };
  });
}

/** El jefe regresa la orden a "en proceso": se invalida la firma del técnico y se pide el motivo. */
export function reopenOrder(actor: ServiceActor, folio: number, version: number, reason: string) {
  return mutate(actor, folio, version, 'reopen', () => ({
    patch: { signatures: {}, finishedAt: null },
    auditAction: 'reopen',
    meta: { reason },
  }));
}

/** Cancela la orden (motivo obligatorio). */
export function cancelOrder(actor: ServiceActor, folio: number, version: number, reason: string) {
  return mutate(actor, folio, version, 'cancel', () => ({
    patch: { cancelReason: reason },
    auditAction: 'cancel',
    meta: { reason },
  }));
}

/** Registra en la bitácora que alguien imprimió la hoja (documento auditable). */
export async function registerPrint(actor: ServiceActor, folio: number, copies: string): Promise<void> {
  const order = await getOrderForActor(actor, folio);
  await writeAudit(db, {
    entity: 'work_order',
    entityId: order.folio,
    action: 'print',
    actor: { id: actor.id, name: actor.name },
    meta: { copies, status: order.status },
  });
}
