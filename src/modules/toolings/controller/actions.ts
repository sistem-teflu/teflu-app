'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { parseInput, type ActionState } from '@/lib/action';
import { handle } from '@/lib/controller';
import { assignPartNumbersToTooling, createTooling } from '../model/repository';

const createSchema = z.object({
  code: z.string().trim().min(1, 'El código es obligatorio.').max(40),
  name: z.string().trim().min(1, 'El nombre es obligatorio.').max(120),
  description: z.string().trim().max(240).optional().transform((v) => v || null),
});

export async function createToolingAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return handle('catalogs:manage', formData, async (_actor, values) => {
    const input = parseInput(createSchema, values);
    await createTooling(input);
    revalidatePath('/admin/herramentales');
    revalidatePath('/reportes/herramentales');
    return { ok: true, message: 'Herramental creado.' };
  });
}

export async function assignPartNumbersAction(toolingId: number, partNumbers: string[]): Promise<void> {
  const { requirePermission } = await import('@/lib/auth/dal');
  await requirePermission(['catalogs:manage']);
  await assignPartNumbersToTooling(toolingId, partNumbers);
  revalidatePath('/admin/herramentales');
  revalidatePath('/reportes/herramentales');
}