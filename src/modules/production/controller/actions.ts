'use server';

import { revalidatePath } from 'next/cache';
import { AppError, parseInput, type ActionState } from '@/lib/action';
import { handle } from '@/lib/controller';
import { detectShiftCode, detectShiftKind } from '@/lib/datetime';
import { listCatalog } from '@/modules/orders/model/repository';
import { insertProductionLog, deleteProductionLog } from '../model/repository';
import { createProductionLogSchema, deleteProductionLogSchema } from '../model/schema';

const FALLBACK_SHIFT_LABELS = {
  dia: 'Día',
  tarde: 'Tarde',
  noche: 'Noche',
} as const;

export async function createProductionLogAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return handle('production:create', formData, async (actor, values) => {
    const input = parseInput(createProductionLogSchema, values);

    const turnos = await listCatalog('turno');
    const shiftCode = detectShiftCode(turnos);
    const matched = shiftCode ? turnos.find((t) => t.code === shiftCode) : undefined;
    const kind = detectShiftKind();
    const turno = matched?.label ?? (kind ? FALLBACK_SHIFT_LABELS[kind] : 'Sin turno');

    await insertProductionLog({
      componente: input.componente,
      machineCode: input.machineCode,
      pieces: input.pieces,
      hadChange: input.hadChange,
      comments: input.comments,
      turno,
      adjusterId: actor.id,
      adjusterName: actor.name,
    });

    revalidatePath('/produccion');
    return { ok: true, message: 'Registro guardado correctamente.' };
  });
}

export async function deleteProductionLogAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return handle('production:delete', formData, async (_actor, values) => {
    const { id } = parseInput(deleteProductionLogSchema, values);
    const deleted = await deleteProductionLog(id);
    if (!deleted) throw new AppError('not_found', 'El registro no existe.');
    revalidatePath('/produccion');
    return { ok: true, message: 'Registro eliminado.' };
  });
}