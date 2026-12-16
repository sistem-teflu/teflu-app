import { z } from 'zod';
import { DOBLADO_MACHINES } from './types';

export const createProductionLogSchema = z.object({
  componente: z
    .string({ required_error: 'Selecciona un componente.' })
    .trim()
    .min(1, 'Selecciona un componente.')
    .max(120),
  machineCode: z.enum(DOBLADO_MACHINES, {
    errorMap: () => ({ message: 'Selecciona una máquina de doblado válida.' }),
  }),
  pieces: z
    .string({ required_error: 'Ingresa la cantidad de piezas.' })
    .trim()
    .min(1, 'Ingresa la cantidad de piezas.')
    .regex(/^\d+$/, 'Ingresa solo números enteros.')
    .transform(Number)
    .pipe(z.number().int().min(0, 'No puede ser negativo.').max(9999999, 'Cantidad demasiado grande.')),
  hadChange: z
    .string()
    .optional()
    .transform((v) => v === 'on' || v === 'true' || v === 'si'),
  comments: z
    .string()
    .trim()
    .max(1000, 'Máximo 1000 caracteres.')
    .optional()
    .transform((v) => (v ? v : null)),
});

export const deleteProductionLogSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const productionFiltersSchema = z.object({
  q: z.string().trim().max(80).optional().catch(undefined),
  turno: z.string().trim().max(40).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(10000).catch(1),
});