import { z } from 'zod';
import { passwordSchema } from '@/lib/auth/password';
import { ROLES } from '@/lib/auth/permissions';

export const CATALOG_TYPES = ['maquina', 'proceso', 'turno', 'componente'] as const;
export type CatalogType = (typeof CATALOG_TYPES)[number];

export const CATALOG_TYPE_LABELS: Record<CatalogType, string> = {
  maquina: 'Máquinas',
  proceso: 'Procesos',
  turno: 'Turnos',
  componente: 'Componentes',
};

const name = z.string().trim().min(2, 'Mínimo 2 caracteres.').max(120, 'Máximo 120 caracteres.');
const status = z.enum(['activo', 'inactivo']).transform((v) => v === 'activo');

export const createUserSchema = z.object({
  name,
  email: z.string().trim().toLowerCase().email('Correo inválido.').max(254),
  role: z.enum(ROLES, { errorMap: () => ({ message: 'Selecciona un rol.' }) }),
  password: passwordSchema,
});

export const updateUserSchema = z.object({
  id: z.string().uuid(),
  name,
  role: z.enum(ROLES),
  active: status,
});

export const resetPasswordSchema = z.object({
  id: z.string().uuid(),
  password: passwordSchema,
});

const processCode = z
  .string()
  .trim()
  .max(40, 'Máximo 40 caracteres.')
  .optional()
  .transform((v) => (v ? v : null));

export const createCatalogSchema = z.object({
  type: z.enum(CATALOG_TYPES),
  code: z.string().trim().min(1, 'El código es obligatorio.').max(40, 'Máximo 40 caracteres.'),
  label: z.string().trim().min(1, 'La descripción es obligatoria.').max(120, 'Máximo 120 caracteres.'),
  processCode,
  sort: z.coerce.number().int().min(0).max(9999).catch(0),
});

export const updateCatalogSchema = z.object({
  id: z.coerce.number().int().positive(),
  label: z.string().trim().min(1, 'La descripción es obligatoria.').max(120),
  processCode,
  sort: z.coerce.number().int().min(0).max(9999).catch(0),
  active: status,
});