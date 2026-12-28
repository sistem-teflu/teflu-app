'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { AppError, parseInput } from '@/lib/action';
import { requirePermission } from '@/lib/auth/dal';
import { PERMISSIONS, ROLES } from '@/lib/auth/permissions';
import { setRolePermission, setUserPermission } from '../model/repository';

const roleToggleSchema = z.object({
  role: z.enum(ROLES),
  permission: z.enum(PERMISSIONS),
  enabled: z.boolean(),
});

const userOverrideSchema = z.object({
  userId: z.string().uuid(),
  permission: z.enum(PERMISSIONS),
  effect: z.enum(['inherit', 'allow', 'deny']),
});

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