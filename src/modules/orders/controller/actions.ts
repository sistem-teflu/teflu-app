'use server';

import { revalidatePath } from 'next/cache';
import { parseInput, type ActionState } from '@/lib/action';
import { handle } from '@/lib/controller';
import {
  assignSchema,
  basicActionSchema,
  editRequestSchema,
  finishSchema,
  reasonSchema,
  requestSchema,
  saveExecutionSchema,
  startSchema,
} from '../model/schema';
import * as service from '../model/service';

function collectParts(formData: FormData): Array<{ qty: string; description: string }> {
  const qtys = formData.getAll('partQty').map(String);
  const descriptions = formData.getAll('partDescription').map(String);
  const rows = descriptions.map((description, i) => ({ qty: qtys[i] ?? '', description: description.trim() }));
  return rows.filter((row) => row.description !== '' || row.qty.trim() !== '');
}

function refresh(folio: number): void {
  revalidatePath('/ordenes');
  revalidatePath(`/ordenes/${folio}`);
  revalidatePath('/dashboard');
}

export async function createOrderAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return handle('orders:create', formData, async (actor, values) => {
    const input = parseInput(requestSchema, values);
    const order = await service.createOrder(actor, input);
    refresh(order.folio);
    return { ok: true, redirectTo: `/ordenes/${order.folio}` };
  });
}

export async function editRequestAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return handle('orders:edit_request', formData, async (actor, values) => {
    const { folio, version, ...input } = parseInput(editRequestSchema, values);
    await service.editRequest(actor, folio, version, input);
    refresh(folio);
    return { ok: true, message: 'Solicitud actualizada.' };
  });
}

export async function assignAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return handle('orders:assign', formData, async (actor, values) => {
    const { folio, version, responsibleId } = parseInput(assignSchema, values);
    await service.assignResponsible(actor, folio, version, responsibleId);
    refresh(folio);
    return { ok: true, message: 'Responsable asignado.' };
  });
}

export async function startAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return handle('orders:execute', formData, async (actor, values) => {
    const { folio, version, startedAt } = parseInput(startSchema, values);
    await service.startOrder(actor, folio, version, startedAt);
    refresh(folio);
    return { ok: true, message: 'Ajuste iniciado.' };
  });
}

export async function executionAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return handle('orders:execute', formData, async (actor, values) => {
    const raw = { ...values, parts: collectParts(formData) };

    if (values.intent === 'finish') {
      const { folio, version, ...input } = parseInput(finishSchema, raw);
      await service.finishOrder(actor, folio, version, input);
      refresh(folio);
      return { ok: true, message: 'Orden terminada y firmada. Queda pendiente la firma del jefe inmediato.' };
    }

    const { folio, version, ...input } = parseInput(saveExecutionSchema, raw);
    await service.saveExecution(actor, folio, version, input);
    refresh(folio);
    return { ok: true, message: 'Avance guardado.' };
  });
}

export async function approveAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return handle('orders:approve', formData, async (actor, values) => {
    const { folio, version } = parseInput(basicActionSchema, values);
    await service.approveOrder(actor, folio, version);
    refresh(folio);
    return { ok: true, message: 'Orden firmada y cerrada.' };
  });
}

export async function reopenAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return handle('orders:approve', formData, async (actor, values) => {
    const { folio, version, reason } = parseInput(reasonSchema, values);
    await service.reopenOrder(actor, folio, version, reason);
    refresh(folio);
    return { ok: true, message: 'Orden reabierta.' };
  });
}

export async function cancelAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return handle('orders:cancel', formData, async (actor, values) => {
    const { folio, version, reason } = parseInput(reasonSchema, values);
    await service.cancelOrder(actor, folio, version, reason);
    refresh(folio);
    return { ok: true, message: 'Orden cancelada.' };
  });
}