import 'server-only';
import { v2 as cloudinary } from 'cloudinary';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

const BASE_FOLDER = process.env.CLOUDINARY_BASE_FOLDER?.trim() || 'app';

export interface UploadedImage {
  url: string;
  publicId: string;
}

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

/** Valida tipo y peso antes de subir a Cloudinary. */
function validateImage(file: File) {
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error('Formato no permitido. Usa JPG, PNG o WebP.');
  }
  if (file.size > MAX_SIZE_BYTES) {
    throw new Error('La imagen supera el límite de 5 MB.');
  }
}

/**
 * Sube una imagen a Cloudinary ordenada por módulo.
 * Ejemplo: uploadImage(file, 'ordenes') -> carpeta "teflu-app/ordenes"
 */
export async function uploadImage(file: File, moduleFolder: string): Promise<UploadedImage> {
  validateImage(file);

  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);
  const folder = `${BASE_FOLDER}/${moduleFolder.replace(/^\/+|\/+$/g, '')}`;

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        transformation: [{ quality: 'auto', fetch_format: 'auto' }],
      },
      (error, result) => {
        if (error || !result) {
          return reject(error ?? new Error('No se pudo subir la imagen a Cloudinary.'));
        }
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      },
    );
    stream.end(buffer);
  });
}

/** Elimina una imagen de Cloudinary usando su publicId. */
export async function deleteImage(publicId: string | null | undefined): Promise<void> {
  if (!publicId) return;
  await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
}

/**
 * Reemplaza una imagen existente: sube la nueva y luego borra la anterior.
 * (Así, si falla la subida, no pierdes la imagen que ya tenías.)
 */
export async function replaceImage(
  file: File,
  moduleFolder: string,
  previousPublicId?: string | null,
): Promise<UploadedImage> {
  const uploaded = await uploadImage(file, moduleFolder);
  if (previousPublicId) {
    await deleteImage(previousPublicId).catch(() => {
      // No rompemos el flujo si la imagen vieja ya no existía en Cloudinary
    });
  }
  return uploaded;
}