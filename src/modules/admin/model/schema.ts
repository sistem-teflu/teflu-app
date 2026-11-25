import { z } from 'zod';
import { passwordSchema } from '@/lib/auth/password';
import { ROLES } from '@/lib/auth/permissions';

// =====================================================================
// MODELO (Administración) — validación de formularios de usuarios y catálogos.
// =====================================================================

/** Tipos de catálogo disponibles. Para agregar uno nuevo basta con añadirlo aquí (no requiere migración). */
export const CATALOG_TYPES = ['maquina', 'proceso', 'turno'] as const;
export type CatalogType = (typeof CATALOG_TYPES)[number];

export const CATALOG_TYPE_LABELS: Record<CatalogType, string> = {
  maquina: 'Máquinas',
  proceso: 'Procesos',
  turno: 'Turnos',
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

export const createCatalogSchema = z.object({
  type: z.enum(CATALOG_TYPES),
  code: z.string().trim().min(1, 'El código es obligatorio.').max(40, 'Máximo 40 caracteres.'),
  label: z.string().trim().min(1, 'La descripción es obligatoria.').max(120, 'Máximo 120 caracteres.'),
  sort: z.coerce.number().int().min(0).max(9999).catch(0),
});

/** El código NO se puede cambiar (las órdenes históricas lo guardan como texto); solo descripción, orden y estado. */
export const updateCatalogSchema = z.object({
  id: z.coerce.number().int().positive(),
  label: z.string().trim().min(1, 'La descripción es obligatoria.').max(120),
  sort: z.coerce.number().int().min(0).max(9999).catch(0),
  active: status,
});

/** Filtros de la bitácora global (vienen de la URL). */
export const auditFiltersSchema = z.object({
  entity: z.enum(['work_order', 'user', 'catalog', 'auth']).optional().catch(undefined),
  q: z.string().trim().max(80).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(100000).catch(1),
  verify: z.string().optional(),
});
