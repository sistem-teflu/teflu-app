import { z } from 'zod';

// =====================================================================
// MODELO — validación de los datos que llegan de los formularios (zod).
// Nunca confíes en el navegador: toda acción valida con estos esquemas en el servidor.
// =====================================================================

const text = (label: string, min: number, max: number) =>
  z
    .string({ required_error: `${label} es obligatorio.` })
    .trim()
    .min(min, `${label} es obligatorio${min > 1 ? ` (mínimo ${min} caracteres)` : ''}.`)
    .max(max, `${label}: máximo ${max} caracteres.`);

/** Texto de <input type="datetime-local">: "2026-10-29T11:05". Vacío = sin valor. */
const localDateTime = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v : undefined))
  .refine((v) => v === undefined || /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v), 'Fecha/hora inválida.');

/** Campo oculto "version" para el bloqueo optimista (evita pisar cambios de otra persona). */
const version = z.coerce.number().int().positive();
const folio = z.coerce.number().int().positive();

/** Una fila de "Refacciones utilizadas". */
export const partSchema = z.object({
  qty: z.coerce.number({ invalid_type_error: 'Cantidad inválida.' }).positive('La cantidad debe ser mayor a 0.').max(99999),
  description: text('La descripción de la refacción', 1, 200),
});

/** Solicitud (parte superior de la hoja). Se usa al crear y al editar. */
export const requestSchema = z.object({
  requesterName: text('El nombre del solicitante', 2, 120),
  machineCode: text('El código de la máquina', 1, 40),
  proceso: text('El proceso', 1, 60),
  turno: text('El turno', 1, 20),
  // La hoja física usa casillas SÍ / NO.
  stopCause: z.enum(['si', 'no'], { required_error: 'Indica si causa paro.' }).transform((v) => v === 'si'),
  description: text('La descripción', 5, 1000),
});
export type RequestInput = z.infer<typeof requestSchema>;

export const editRequestSchema = requestSchema.extend({ folio, version });

/** Acciones que solo necesitan folio + versión. */
export const basicActionSchema = z.object({ folio, version });

export const assignSchema = z.object({ folio, version, responsibleId: z.string().uuid('Selecciona un responsable.') });

export const startSchema = z.object({ folio, version, startedAt: localDateTime });

/** Motivo obligatorio (cancelar / reabrir): queda en el historial. */
export const reasonSchema = z.object({ folio, version, reason: text('El motivo', 5, 500) });

/** Avance de la ejecución: todo opcional (borrador). */
const executionBase = z.object({
  folio,
  version,
  activities: z.string().trim().max(4000, 'Máximo 4000 caracteres.').optional(),
  startedAt: localDateTime,
  finishedAt: localDateTime,
  parts: z.array(partSchema).max(30, 'Máximo 30 refacciones.'),
});

/** Verifica que el término no sea anterior al inicio (formato "YYYY-MM-DDTHH:mm" se ordena como texto). */
const orderedTimes = (v: { startedAt?: string; finishedAt?: string }) =>
  !v.startedAt || !v.finishedAt || v.finishedAt >= v.startedAt;

export const saveExecutionSchema = executionBase.refine(orderedTimes, {
  path: ['finishedAt'],
  message: 'La hora de término no puede ser anterior a la de inicio.',
});

/** Para terminar y firmar sí se exige todo lo que lleva la hoja física. */
export const finishSchema = executionBase
  .extend({
    activities: text('Las actividades', 5, 4000),
    startedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, 'La hora de inicio es obligatoria.'),
    finishedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, 'La hora de término es obligatoria.'),
  })
  .refine(orderedTimes, {
    path: ['finishedAt'],
    message: 'La hora de término no puede ser anterior a la de inicio.',
  });

/** Filtros del listado (vienen de la URL). */
export const listFiltersSchema = z.object({
  q: z.string().trim().max(80).optional().catch(undefined),
  status: z.enum(['abierta', 'en_proceso', 'terminada', 'cerrada', 'cancelada']).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(10000).catch(1),
});
