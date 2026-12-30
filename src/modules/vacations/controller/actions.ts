'use server';

import { revalidatePath } from 'next/cache';
import { AppError, type ActionState } from '@/lib/action';
import { requirePermission } from '@/lib/auth/dal';
import {
  advanceVacationStep,
  createVacationRequest,
  deleteHoliday,
  rejectVacationRequest,
  updateVacationRequest,
  upsertHoliday,
  type VacationStatus,
} from '../model/repository';

const VALID_STATUSES: VacationStatus[] = [
  'pendiente_jefe',
  'pendiente_gerente',
  'pendiente_rh',
  'aprobada',
  'rechazada',
];

function toErrorState(error: unknown): ActionState {
  if (error instanceof AppError) {
    return { ok: false, message: error.message, fieldErrors: error.fieldErrors };
  }
  console.error('[vacations action error]', error);
  return { ok: false, message: 'Ocurrió un error inesperado al procesar la solicitud.' };
}

function revalidateVacationRoutes(id?: string) {
  revalidatePath('/perfil');
  revalidatePath('/vacaciones');
  if (id) revalidatePath(`/vacaciones/${id}`);
}

export async function createVacationAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const me = await requirePermission('vacations:create');
    const serviceYear = Number(formData.get('serviceYear'));
    const startDate = String(formData.get('startDate') ?? '').trim();
    const endDate = String(formData.get('endDate') ?? '').trim();
    const returnDate = String(formData.get('returnDate') ?? '').trim() || undefined;
    const comments = String(formData.get('comments') ?? '').trim() || undefined;

    if (!Number.isInteger(serviceYear) || serviceYear < 1) {
      return { ok: false, message: 'Selecciona un periodo válido.', fieldErrors: { serviceYear: ['Periodo inválido.'] } };
    }
    if (!startDate || !endDate) {
      return { ok: false, message: 'Selecciona las fechas de inicio y fin.' };
    }
    if (endDate < startDate) {
      return { ok: false, message: 'La fecha "Hasta" no puede ser anterior a "Desde".', fieldErrors: { endDate: ['Fecha inválida.'] } };
    }

    const created = await createVacationRequest({
      userId: me.id,
      serviceYear,
      startDate,
      endDate,
      returnDate,
      comments,
    });

    revalidateVacationRoutes(created.id);
    return { ok: true, message: `Solicitud ${created.folio} enviada correctamente.` };
  } catch (error) {
    return toErrorState(error);
  }
}

export async function editVacationAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const me = await requirePermission('vacations:edit');
    const id = String(formData.get('id') ?? '').trim();
    const serviceYear = Number(formData.get('serviceYear'));
    const startDate = String(formData.get('startDate') ?? '').trim();
    const endDate = String(formData.get('endDate') ?? '').trim();
    const returnDate = String(formData.get('returnDate') ?? '').trim();
    const comments = String(formData.get('comments') ?? '').trim() || undefined;
    const rawStatus = String(formData.get('status') ?? '').trim() as VacationStatus;
    const status = VALID_STATUSES.includes(rawStatus) ? rawStatus : undefined;

    if (!id || !startDate || !endDate || !returnDate) {
      return { ok: false, message: 'Faltan campos obligatorios.' };
    }

    await updateVacationRequest({
      id,
      actorId: me.id,
      serviceYear,
      startDate,
      endDate,
      returnDate,
      comments,
      status,
    });

    revalidateVacationRoutes(id);
    return { ok: true, message: 'Solicitud actualizada.' };
  } catch (error) {
    return toErrorState(error);
  }
}

export async function approveVacationAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const id = String(formData.get('id') ?? '').trim();
    const step = String(formData.get('step') ?? '').trim() as 'boss' | 'manager' | 'hr';

    const permMap = {
      boss: 'vacations:approve_boss',
      manager: 'vacations:approve_manager',
      hr: 'vacations:approve_hr',
    } as const;

    if (!id || !(step in permMap)) {
      return { ok: false, message: 'Datos de autorización inválidos.' };
    }

    const me = await requirePermission(permMap[step]);
    await advanceVacationStep({ id, actorId: me.id, step });

    revalidateVacationRoutes(id);
    return { ok: true, message: 'Firma registrada correctamente.' };
  } catch (error) {
    return toErrorState(error);
  }
}

export async function rejectVacationAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const id = String(formData.get('id') ?? '').trim();
    const reason = String(formData.get('reason') ?? '').trim();
    const step = String(formData.get('step') ?? '').trim() as 'boss' | 'manager' | 'hr';

    const permMap = {
      boss: 'vacations:approve_boss',
      manager: 'vacations:approve_manager',
      hr: 'vacations:approve_hr',
    } as const;

    const me = await requirePermission(permMap[step] ?? 'vacations:edit');
    if (!id || reason.length < 3) {
      return { ok: false, message: 'Indica el motivo del rechazo.', fieldErrors: { reason: ['Mínimo 3 caracteres.'] } };
    }

    await rejectVacationRequest({ id, actorId: me.id, reason });
    revalidateVacationRoutes(id);
    return { ok: true, message: 'Solicitud rechazada.' };
  } catch (error) {
    return toErrorState(error);
  }
}

export async function addHolidayAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    await requirePermission('vacations:manage_holidays');
    const holidayDate = String(formData.get('holidayDate') ?? '').trim();
    const name = String(formData.get('name') ?? '').trim();

    if (!holidayDate || !name) {
      return { ok: false, message: 'Indica fecha y nombre del día festivo.' };
    }

    await upsertHoliday(holidayDate, name);
    revalidateVacationRoutes();
    return { ok: true, message: 'Día festivo guardado.' };
  } catch (error) {
    return toErrorState(error);
  }
}

export async function deleteHolidayAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    await requirePermission('vacations:manage_holidays');
    const holidayDate = String(formData.get('holidayDate') ?? '').trim();
    if (!holidayDate) return { ok: false, message: 'Fecha inválida.' };

    await deleteHoliday(holidayDate);
    revalidateVacationRoutes();
    return { ok: true, message: 'Día festivo eliminado.' };
  } catch (error) {
    return toErrorState(error);
  }
}