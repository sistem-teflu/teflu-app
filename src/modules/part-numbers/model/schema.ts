import { z } from 'zod';
import { MACHINE_TYPES } from './types';

const baseFields = {
  customer: z.string().trim().min(1, 'El cliente es obligatorio.').max(120),
  machineCode: z.string().trim().min(1, 'Selecciona una máquina.').max(40),
  partNumber: z.string().trim().min(1, 'El número de parte es obligatorio.').max(80),
  machineType: z.enum(MACHINE_TYPES, { errorMap: () => ({ message: 'Selecciona el tipo de máquina.' }) }),
  cycleTime: z.coerce
    .number({ invalid_type_error: 'Tiempo ciclo inválido.' })
    .positive('Debe ser mayor a 0.')
    .max(999999),
  ratePerHour: z.coerce
    .number({ invalid_type_error: 'Meta por hora inválida.' })
    .positive('Debe ser mayor a 0.')
    .max(999999),
};

export const createPartNumberSchema = z.object(baseFields);

export const updatePartNumberSchema = z.object({
  id: z.coerce.number().int().positive(),
  ...baseFields,
  active: z.enum(['activo', 'inactivo']).transform((v) => v === 'activo'),
});