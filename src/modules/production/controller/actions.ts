'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requirePermission } from '@/lib/auth/dal';
import { detectShiftCode, detectShiftKind } from '@/lib/datetime';
import { db } from '@/lib/db';
import { listCatalog } from '@/modules/orders/model/repository';
import { COMPONENT_CODES } from '../model/components';

const captureSchema = z.object({
  machineCode: z.string().trim().min(1).max(40),
  partNumber: z.string().trim().min(1).max(80),
  pieces: z.coerce.number().int().min(0).max(1000000),
  items: z.array(
    z.object({
      component: z.enum(COMPONENT_CODES),
      hadChange: z.boolean(),
      thicknessMm: z.number().positive().max(200).nullable(),
      comments: z.string().trim().max(300).nullable(),
    }),
  ).length(COMPONENT_CODES.length),
});

const FALLBACK_LABELS = { dia: 'Día', tarde: 'Tarde', noche: 'Noche' } as const;

export async function createComponentCaptureAction(
  input: z.infer<typeof captureSchema>,
): Promise<{ ok: boolean; message: string }> {
  const user = await requirePermission(['production:create']);
  const parsed = captureSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: 'Revisa los datos capturados.' };
  }

  const turnos = await listCatalog('turno');
  const shiftCode = detectShiftCode(turnos);
  const matched = shiftCode ? turnos.find((t) => t.code === shiftCode) : undefined;
  const kind = detectShiftKind();
  const turno = matched?.label ?? (kind ? FALLBACK_LABELS[kind] : 'Sin turno');

  try {
    await db.transaction(async (client) => {
      const res = await client.query<{ id: number }>(
        `insert into component_captures (turno, adjuster_id, adjuster_name, machine_code, part_number, pieces)
          values ($1, $2, $3, $4, $5, $6)
          returning id`,
        [turno, user.id, user.name, parsed.data.machineCode, parsed.data.partNumber, parsed.data.pieces],
      );
      const captureId = res[0]!.id;

      for (const item of parsed.data.items) {
        await client.query(
          `insert into component_capture_items (capture_id, component, had_change, thickness_mm, comments)
            values ($1, $2, $3, $4, $5)`,
          [captureId, item.component, item.hadChange, item.thicknessMm, item.comments],
        );
      }
    });
  } catch {
    return { ok: false, message: 'Ocurrió un error al guardar la captura.' };
  }

  revalidatePath('/produccion');
  revalidatePath('/reportes/herramentales');
  return { ok: true, message: 'Registro guardado correctamente.' };
}