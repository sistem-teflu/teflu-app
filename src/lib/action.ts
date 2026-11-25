import type { ZodTypeAny, z } from 'zod';

/**
 * Resultado estándar de cualquier Server Action (el "controlador").
 * Los formularios lo reciben con useActionState y lo muestran con <ActionForm>.
 */
export type ActionState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string[]>;
  /** Si viene, la action hace redirect() a esta ruta después de terminar. */
  redirectTo?: string;
} | null;

export type AppErrorCode = 'forbidden' | 'not_found' | 'conflict' | 'invalid' | 'state' | 'auth';

/**
 * Error "esperado" de negocio. Su mensaje SÍ se muestra al usuario.
 * Cualquier otro error se registra en el servidor y se muestra un mensaje genérico.
 */
export class AppError extends Error {
  constructor(
    public readonly code: AppErrorCode,
    message: string,
    public readonly fieldErrors?: Record<string, string[]>,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

/**
 * Ejecuta el cuerpo de una Server Action y lo convierte en un ActionState.
 * - AppError  → mensaje claro para el usuario.
 * - Otro error → se registra y se devuelve un mensaje genérico (no se filtran detalles internos).
 *
 * NOTA: llama a redirect() FUERA de esta función (usa `redirectTo`), porque redirect() lanza una
 * excepción especial de Next.js que no debe capturarse.
 */
export async function runAction(body: () => Promise<ActionState>): Promise<ActionState> {
  try {
    return await body();
  } catch (error) {
    if (error instanceof AppError) {
      return { ok: false, message: error.message, fieldErrors: error.fieldErrors };
    }
    console.error('[action] error inesperado:', error);
    // Solo en desarrollo se muestra el detalle técnico en pantalla (en producción nunca se filtra).
    const detail =
      process.env.NODE_ENV !== 'production' && error instanceof Error ? ` [DEV] ${error.name}: ${error.message}` : '';
    return { ok: false, message: `Ocurrió un error inesperado. Intenta de nuevo.${detail}` };
  }
}

/**
 * Valida un objeto contra un esquema zod. Si falla lanza AppError('invalid') con los errores por campo.
 */
export function parseInput<S extends ZodTypeAny>(schema: S, input: unknown): z.infer<S> {
  const result = schema.safeParse(input);
  if (!result.success) {
    const fieldErrors = result.error.flatten().fieldErrors as Record<string, string[]>;
    const formErrors = result.error.flatten().formErrors;
    throw new AppError('invalid', formErrors[0] ?? 'Revisa los campos marcados.', fieldErrors);
  }
  return result.data;
}

/**
 * Convierte un FormData en un objeto plano (solo el primer valor de cada campo).
 * Los campos repetidos (como las refacciones) se leen aparte con formData.getAll().
 */
export function formToObject(formData: FormData): Record<string, FormDataEntryValue> {
  const result: Record<string, FormDataEntryValue> = {};
  for (const [key, value] of formData.entries()) {
    if (!(key in result)) result[key] = value;
  }
  return result;
}
