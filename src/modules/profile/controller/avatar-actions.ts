'use server';

import { revalidatePath } from 'next/cache';
import type { ActionState } from '@/lib/action';
import { requireUser } from '@/lib/auth/dal';
import { deleteImage, replaceImage } from '@/lib/cloudinary';
import { db } from '@/lib/db';

export async function updateAvatarAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const user = await requireUser();
    const file = formData.get('image') as File | null;

    if (!file || file.size === 0) {
      return { ok: false, message: 'Selecciona una imagen primero.' };
    }

    const [current] = await db.query<{ avatarPublicId: string | null }>(
      'select avatar_public_id as "avatarPublicId" from users where id = $1',
      [user.id],
    );

    const { url, publicId } = await replaceImage(file, 'usuarios', current?.avatarPublicId);

    await db.query(
      'update users set avatar_url = $2, avatar_public_id = $3 where id = $1',
      [user.id, url, publicId],
    );

    revalidatePath('/perfil');
    revalidatePath('/', 'layout'); // actualiza el avatar en el sidebar
    return { ok: true, message: 'Foto de perfil actualizada.' };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : 'No se pudo actualizar la foto.',
    };
  }
}

export async function removeAvatarAction(): Promise<ActionState> {
  try {
    const user = await requireUser();
    const [current] = await db.query<{ avatarPublicId: string | null }>(
      'select avatar_public_id as "avatarPublicId" from users where id = $1',
      [user.id],
    );

    await deleteImage(current?.avatarPublicId);
    await db.query(
      'update users set avatar_url = null, avatar_public_id = null where id = $1',
      [user.id],
    );

    revalidatePath('/perfil');
    revalidatePath('/', 'layout');
    return { ok: true, message: 'Foto de perfil eliminada.' };
  } catch {
    return { ok: false, message: 'No se pudo eliminar la foto.' };
  }
}