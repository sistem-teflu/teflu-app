'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { AppError, parseInput } from '@/lib/action';
import { requirePermission } from '@/lib/auth/dal';
import { PERMISSIONS } from '@/lib/auth/permissions';
import {
  createRole,
  deleteRole,
  setRolePermission,
  setUserPermission,
} from '../model/repository';

const roleCodeSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2, 'Mínimo 2 caracteres.')
  .max(40, 'Máximo 40 caracteres.')
  .regex(/^[a-z0-9_]+$/, 'Solo minúsculas, números y guión bajo (_).');

const roleToggleSchema = z.object({
  role: roleCodeSchema,
  permission: z.enum(PERMISSIONS),
  enabled: z.boolean(),
});

const createRoleSchema = z.object({
  label: z.string().trim().min(2, 'El nombre es obligatorio.').max(60),
  code: roleCodeSchema,
  description: z.string().trim().max(160).optional(),
});

const userOverrideSchema = z.object({
  userId: z.string().uuid(),
  permission: z.enum(PERMISSIONS),
  effect: z.enum(['inherit', 'allow', 'deny']),
});

export async function createRoleAction(input: z.infer<typeof createRoleSchema>) {
  await requirePermission(['permissions:manage']);
  const data = parseInput(createRoleSchema, input);
  try {
    await createRole({
      code: data.code,
      label: data.label,
      description: data.description || null,
    });
  } catch (err) {
    const msg = (err as { code?: string })?.code === '23505'
      ? `Ya existe un rol con el código "${data.code}".`
      : 'No se pudo crear el rol.';
    throw new AppError('conflict', msg);
  }
  revalidatePath('/admin/permisos');
  revalidatePath('/admin/usuarios');
}

export async function deleteRoleAction(code: string) {
  await requirePermission(['permissions:manage']);
  const parsed = roleCodeSchema.parse(code);
  try {
    await deleteRole(parsed);
  } catch (err) {
    throw new AppError('conflict', (err as Error).message);
  }
  revalidatePath('/admin/permisos');
  revalidatePath('/admin/usuarios');
}

export async function toggleRolePermissionAction(input: z.infer<typeof roleToggleSchema>) {
  await requirePermission(['permissions:manage']);
  const data = parseInput(roleToggleSchema, input);
  if (data.role === 'admin') {
    throw new AppError('forbidden', 'El rol administrador siempre conserva todos los permisos.');
  }
  await setRolePermission(data.role, data.permission, data.enabled);
  revalidatePath('/admin/permisos');
  revalidatePath('/', 'layout');
}

export async function setUserPermissionAction(input: z.infer<typeof userOverrideSchema>) {
  await requirePermission(['permissions:manage']);
  const data = parseInput(userOverrideSchema, input);
  await setUserPermission(data.userId, data.permission, data.effect);
  revalidatePath('/admin/permisos');
  revalidatePath('/', 'layout');
}