import 'server-only';
import { redirect } from 'next/navigation';
import { formToObject, runAction, type ActionState } from '@/lib/action';
import { requireActor } from '@/lib/auth/dal';
import type { Permission } from '@/lib/auth/permissions';
import type { SessionUser } from '@/lib/auth/session';

/** Valores planos de un formulario (primer valor de cada campo). */
export type FormValues = Record<string, FormDataEntryValue>;

/**
 * Envoltorio común de TODAS las Server Actions de los módulos (el "controlador"):
 *   1. Verifica sesión y permiso (requireActor).
 *   2. Ejecuta `body` con el usuario y los valores del formulario.
 *   3. Convierte errores en mensajes para el usuario (runAction).
 *   4. Hace el redirect (si el resultado lo pide) FUERA del try/catch.
 *
 * Uso:
 *   export async function miAction(_prev: ActionState, formData: FormData) {
 *     return handle('modulo:permiso', formData, async (actor, values) => {
 *       const input = parseInput(miSchema, values);
 *       await miServicio(actor, input);
 *       return { ok: true, message: 'Listo.' };
 *     });
 *   }
 */
export async function handle(
  permission: Permission,
  formData: FormData,
  body: (actor: SessionUser, values: FormValues) => Promise<ActionState>,
): Promise<ActionState> {
  const result = await runAction(async () => body(await requireActor(permission), formToObject(formData)));
  if (result?.redirectTo) redirect(result.redirectTo);
  return result;
}
