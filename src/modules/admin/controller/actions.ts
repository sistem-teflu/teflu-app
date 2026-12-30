'use server';

import { revalidatePath } from 'next/cache';
import { parseInput, type ActionState } from '@/lib/action';
import { destroyUserSessions } from '@/lib/auth/session';
import { handle } from '@/lib/controller';
import { createCatalogItem, updateCatalogItem } from '../model/catalogs';
import { createCatalogSchema, createUserSchema, resetPasswordSchema, updateCatalogSchema, updateUserSchema } from '../model/schema';
import { createUser, resetPassword, updateUser } from '../model/users';

export async function createUserAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return handle('users:manage', formData, async (_actor, values) => {
    const input = parseInput(createUserSchema, values);
    await createUser(input);
    revalidatePath('/admin/usuarios');
    return { ok: true, message: `Usuario creado. Entrégale la contraseña temporal a ${input.name}; deberá cambiarla al entrar.` };
  });
}

export async function updateUserAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return handle('users:manage', formData, async (actor, values) => {
    const input = parseInput(updateUserSchema, values);
    const { sessionsInvalidated } = await updateUser(actor.id, input);
    if (sessionsInvalidated) await destroyUserSessions(input.id);
    revalidatePath('/admin/usuarios');
    return { ok: true, message: 'Usuario actualizado.' };
  });
}

export async function resetPasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return handle('users:manage', formData, async (_actor, values) => {
    const input = parseInput(resetPasswordSchema, values);
    await resetPassword(input);
    await destroyUserSessions(input.id);
    revalidatePath('/admin/usuarios');
    return { ok: true, message: 'Contraseña restablecida. El usuario deberá cambiarla al entrar.' };
  });
}

export async function createCatalogAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return handle('catalogs:manage', formData, async (_actor, values) => {
    const input = parseInput(createCatalogSchema, values);
    await createCatalogItem(input);
    revalidatePath('/admin/catalogos');
    revalidatePath('/produccion');
    return { ok: true, message: 'Elemento agregado.' };
  });
}

export async function updateCatalogAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return handle('catalogs:manage', formData, async (_actor, values) => {
    const input = parseInput(updateCatalogSchema, values);
    await updateCatalogItem(input);
    revalidatePath('/admin/catalogos');
    revalidatePath('/produccion');
    return { ok: true, message: 'Guardado.' };
  });
}