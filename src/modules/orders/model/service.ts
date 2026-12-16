import 'server-only';
import { AppError } from '@/lib/action';
import { zonedLocalToDate } from '@/lib/datetime';
import { db, type Queryable } from '@/lib/db';
import * as repo from './repository';
import type { RequestInput } from './schema';
import type { OrderPart, OrderPatch, OrderSignatures, WorkOrder } from './types';
import { canDo, canView, NEXT_STATUS, type Actor, type OrderAction } from './workflow';

export interface ServiceActor extends Actor {
  name: string;
}

async function mutate(
  actor: ServiceActor,
  folio: number,
  expectedVersion: number,
  action: OrderAction,
  build: (current: WorkOrder, tx: Queryable) => Promise<OrderPatch> | OrderPatch,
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

    const patch = await build(current, tx);
    const nextStatus = NEXT_STATUS[action];
    if (nextStatus) patch.status = nextStatus;

    const updated = await repo.updateOrder(tx, folio, expectedVersion, patch);
    if (!updated) throw new AppError('conflict', 'La orden cambió mientras se guardaba. Recarga la página.');

    return updated;
  });
}

export async function createOrder(actor: ServiceActor, input: RequestInput): Promise<WorkOrder> {
  return repo.insertOrder(db, { ...input, requestedBy: actor.id });
}

export async function getOrderForActor(actor: Actor, folio: number): Promise<WorkOrder> {
  const order = await repo.getOrder(db, folio);
  if (!order || !canView(actor, order)) throw new AppError('not_found', 'La orden no existe.');
  return order;
}

export function editRequest(actor: ServiceActor, folio: number, version: number, input: RequestInput) {
  return mutate(actor, folio, version, 'edit_request', () => ({ ...input }));
}

export function assignResponsible(actor: ServiceActor, folio: number, version: number, responsibleId: string) {
  return mutate(actor, folio, version, 'assign', async (_current, tx) => {
    const [user] = await tx.query<{ id: string; name: string }>(
      `select id, name from users where id = $1 and active = true and role in ('tecnico', 'admin')`,
      [responsibleId],
    );
    if (!user) throw new AppError('invalid', 'El responsable seleccionado no es válido.');
    return { responsibleId: user.id, responsibleName: user.name };
  });
}

export function startOrder(actor: ServiceActor, folio: number, version: number, startedAtLocal?: string) {
  return mutate(actor, folio, version, 'start', (current) => ({
    responsibleId: current.responsibleId ?? actor.id,
    responsibleName: current.responsibleName ?? actor.name,
    startedAt: startedAtLocal ? zonedLocalToDate(startedAtLocal) : new Date(),
  }));
}

export interface ExecutionInput {
  activities?: string;
  startedAt?: string;
  finishedAt?: string;
  parts: OrderPart[];
  scrapQty: number;
  defectReason?: string;
}

function executionPatch(input: ExecutionInput): OrderPatch {
  return {
    activities: input.activities || null,
    startedAt: input.startedAt ? zonedLocalToDate(input.startedAt) : null,
    finishedAt: input.finishedAt ? zonedLocalToDate(input.finishedAt) : null,
    parts: input.parts,
    scrapQty: input.scrapQty,
    defectReason: input.defectReason || null,
  };
}

export function saveExecution(actor: ServiceActor, folio: number, version: number, input: ExecutionInput) {
  return mutate(actor, folio, version, 'save_execution', () => executionPatch(input));
}

export function finishOrder(actor: ServiceActor, folio: number, version: number, input: ExecutionInput) {
  return mutate(actor, folio, version, 'finish', (current) => {
    const signatures: OrderSignatures = {
      ...current.signatures,
      tech: { userId: actor.id, name: actor.name, at: new Date().toISOString() },
    };
    return { ...executionPatch(input), signatures };
  });
}

export function approveOrder(actor: ServiceActor, folio: number, version: number) {
  return mutate(actor, folio, version, 'approve', (current) => {
    const signatures: OrderSignatures = {
      ...current.signatures,
      boss: { userId: actor.id, name: actor.name, at: new Date().toISOString() },
    };
    return { signatures };
  });
}

export function reopenOrder(actor: ServiceActor, folio: number, version: number, _reason: string) {
  return mutate(actor, folio, version, 'reopen', () => ({
    signatures: {},
    finishedAt: null,
  }));
}

export function cancelOrder(actor: ServiceActor, folio: number, version: number, reason: string) {
  return mutate(actor, folio, version, 'cancel', () => ({
    cancelReason: reason,
  }));
}