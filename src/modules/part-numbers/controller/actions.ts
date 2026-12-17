'use server';

import { revalidatePath } from 'next/cache';
import { parseInput, type ActionState } from '@/lib/action';
import { handle } from '@/lib/controller';
import { createPartNumber, updatePartNumber } from '../model/repository';
import { createPartNumberSchema, updatePartNumberSchema } from '../model/schema';

function refresh() {
  revalidatePath('/admin/numeros-de-parte');
  revalidatePath('/ordenes');
}

export async function createPartNumberAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return handle('catalogs:manage', formData, async (_actor, values) => {
    const input = parseInput(createPartNumberSchema, values);
    await createPartNumber(input);
    refresh();
    return { ok: true, message: 'Número de parte agregado.' };
  });
}

export async function updatePartNumberAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return handle('catalogs:manage', formData, async (_actor, values) => {
    const input = parseInput(updatePartNumberSchema, values);
    await updatePartNumber(input);
    refresh();
    return { ok: true, message: 'Número de parte actualizado.' };
  });
}