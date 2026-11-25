'use server';

import { revalidatePath } from 'next/cache';
import { parseInput, runAction, type ActionState } from '@/lib/action';
import { requireActor } from '@/lib/auth/dal';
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

// =====================================================================
// CONTROLADOR — Server Actions del módulo de órdenes.
// Cada action hace SIEMPRE lo mismo, en este orden:
//   1. Verifica sesión y permiso (requireActor)   2. Valida la entrada (zod)
//   3. Llama al servicio (lógica de negocio)      4. Refresca las páginas afectadas
// Las actions son endpoints públicos aunque no tengan URL: nunca confíes en el formulario.
// =====================================================================

/**
 * Lee las filas de la tabla de refacciones del formulario (campos repetidos partQty / partDescription).
 * Las filas totalmente vacías se ignoran.
 */
function collectParts(formData: FormData): Array<{ qty: string; description: string }> {
  const qtys = formData.getAll('partQty').map(String);
  const descriptions = formData.getAll('partDescription').map(String);
  const rows = descriptions.map((description, i) => ({ qty: qtys[i] ?? '', description: description.trim() }));
  return rows.filter((row) => row.description !== '' || row.qty.trim() !== '');
}

/** Refresca el listado, el detalle y el dashboard después de un cambio. */
function refresh(folio: number): void {
  revalidatePath('/ordenes');
  revalidatePath(`/ordenes/${folio}`);
  revalidatePath('/dashboard');
}

/** Crea una orden nueva y lleva al usuario a su detalle. */
export async function createOrderAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return handle('orders:create', formData, async (actor, values) => {
    const input = parseInput(requestSchema, values);
    const order = await service.createOrder(actor, input);
    refresh(order.folio);
    return { ok: true, redirectTo: `/ordenes/${order.folio}` };
  });
}

/** Edita los datos de la solicitud (solo orden abierta). */
export async function editRequestAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return handle('orders:edit_request', formData, async (actor, values) => {
    const { folio, version, ...input } = parseInput(editRequestSchema, values);
    await service.editRequest(actor, folio, version, input);
    refresh(folio);
    return { ok: true, message: 'Solicitud actualizada.' };
  });
}

/** Asigna el responsable de ajuste. */
export async function assignAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return handle('orders:assign', formData, async (actor, values) => {
    const { folio, version, responsibleId } = parseInput(assignSchema, values);
    await service.assignResponsible(actor, folio, version, responsibleId);
    refresh(folio);
    return { ok: true, message: 'Responsable asignado.' };
  });
}

/** El técnico inicia el ajuste. */
export async function startAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return handle('orders:execute', formData, async (actor, values) => {
    const { folio, version, startedAt } = parseInput(startSchema, values);
    await service.startOrder(actor, folio, version, startedAt);
    refresh(folio);
    return { ok: true, message: 'Ajuste iniciado.' };
  });
}

/**
 * Guarda el avance o termina la orden, según el botón presionado (campo `intent`):
 *   intent=save   → borrador, sin firmar.
 *   intent=finish → exige actividades y horas completas y firma como personal de ajuste.
 */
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

/** El jefe inmediato firma y cierra la orden. */
export async function approveAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return handle('orders:approve', formData, async (actor, values) => {
    const { folio, version } = parseInput(basicActionSchema, values);
    await service.approveOrder(actor, folio, version);
    refresh(folio);
    return { ok: true, message: 'Orden firmada y cerrada.' };
  });
}

/** El jefe inmediato regresa la orden a "en proceso" (motivo obligatorio). */
export async function reopenAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return handle('orders:approve', formData, async (actor, values) => {
    const { folio, version, reason } = parseInput(reasonSchema, values);
    await service.reopenOrder(actor, folio, version, reason);
    refresh(folio);
    return { ok: true, message: 'Orden reabierta.' };
  });
}

/** Cancela la orden (motivo obligatorio). */
export async function cancelAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return handle('orders:cancel', formData, async (actor, values) => {
    const { folio, version, reason } = parseInput(reasonSchema, values);
    await service.cancelOrder(actor, folio, version, reason);
    refresh(folio);
    return { ok: true, message: 'Orden cancelada.' };
  });
}

/**
 * Deja constancia en la bitácora de que se imprimió la hoja.
 * Se llama desde el botón "Imprimir" (no desde la carga de la página, para que
 * prefetch o recargas no generen registros falsos).
 */
export async function registerPrintAction(folio: number, copies: string): Promise<void> {
  const result = await runAction(async () => {
    const actor = await requireActor('orders:print');
    await service.registerPrint(actor, Number(folio), String(copies).slice(0, 20));
    revalidatePath(`/ordenes/${Number(folio)}`);
    return { ok: true };
  });
  if (!result?.ok) console.warn('[print] no se pudo registrar la impresión:', result?.message);
}
