'use server';

import { revalidatePath } from 'next/cache';
import { parseInput, type ActionState } from '@/lib/action';
import { destroyUserSessions } from '@/lib/auth/session';
import { handle } from '@/lib/controller';
import { createCatalogItem, updateCatalogItem } from '../model/catalogs';
import { createCatalogSchema, createUserSchema, resetPasswordSchema, updateCatalogSchema, updateUserSchema } from '../model/schema';
import { createUser, resetPassword, updateUser } from '../model/users';

// =====================================================================
// CONTROLADOR (Administración) — Server Actions de usuarios y catálogos.
// Misma receta que en órdenes: permiso → validar → servicio → refrescar.
// =====================================================================

/** Crea un usuario con contraseña temporal. */
export async function createUserAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return handle('users:manage', formData, async (actor, values) => {
    const input = parseInput(createUserSchema, values);
    await createUser(actor, input);
    revalidatePath('/admin/usuarios');
    return { ok: true, message: `Usuario creado. Entrégale la contraseña temporal a ${input.name}; deberá cambiarla al entrar.` };
  });
}

/** Cambia nombre, rol o estado. Si cambió el rol o el estado, cierra las sesiones abiertas de esa persona. */
export async function updateUserAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return handle('users:manage', formData, async (actor, values) => {
    const input = parseInput(updateUserSchema, values);
    const { sessionsInvalidated } = await updateUser(actor, input);
    if (sessionsInvalidated) await destroyUserSessions(input.id);
    revalidatePath('/admin/usuarios');
    return { ok: true, message: 'Usuario actualizado.' };
  });
}

/** Restablece la contraseña (temporal) y cierra las sesiones abiertas del usuario. */
export async function resetPasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return handle('users:manage', formData, async (actor, values) => {
    const input = parseInput(resetPasswordSchema, values);
    await resetPassword(actor, input);
    await destroyUserSessions(input.id);
    revalidatePath('/admin/usuarios');
    return { ok: true, message: 'Contraseña restablecida. El usuario deberá cambiarla al entrar.' };
  });
}

/** Agrega un elemento a un catálogo. */
export async function createCatalogAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return handle('catalogs:manage', formData, async (actor, values) => {
    const input = parseInput(createCatalogSchema, values);
    await createCatalogItem(actor, input);
    revalidatePath('/admin/catalogos');
    return { ok: true, message: 'Elemento agregado.' };
  });
}

/** Edita un elemento de catálogo. */
export async function updateCatalogAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return handle('catalogs:manage', formData, async (actor, values) => {
    const input = parseInput(updateCatalogSchema, values);
    await updateCatalogItem(actor, input);
    revalidatePath('/admin/catalogos');
    return { ok: true, message: 'Guardado.' };
  });
}
