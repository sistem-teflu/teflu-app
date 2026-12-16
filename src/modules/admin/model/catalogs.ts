import 'server-only';
import { AppError } from '@/lib/action';
import { db } from '@/lib/db';
import { isUniqueViolation } from './users';

export interface CatalogRow {
  id: number;
  type: string;
  code: string;
  label: string;
  active: boolean;
  sort: number;
}

export async function listCatalogItems(type: string): Promise<CatalogRow[]> {
  return db.query<CatalogRow>(
    'select id, type, code, label, active, sort from catalogs where type = $1 order by active desc, sort, code',
    [type],
  );
}

export async function createCatalogItem(input: { type: string; code: string; label: string; sort: number }): Promise<void> {
  try {
    await db.query('insert into catalogs (type, code, label, sort) values ($1, $2, $3, $4)', [
      input.type,
      input.code,
      input.label,
      input.sort,
    ]);
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new AppError('conflict', 'Ya existe un elemento con ese código en este catálogo.', {
        code: ['Código ya registrado.'],
      });
    }
    throw error;
  }
}

export async function updateCatalogItem(input: { id: number; label: string; sort: number; active: boolean }): Promise<void> {
  const rows = await db.query<{ id: number }>(
    'update catalogs set label = $2, sort = $3, active = $4 where id = $1 returning id',
    [input.id, input.label, input.sort, input.active],
  );
  if (rows.length === 0) throw new AppError('not_found', 'El elemento no existe.');
}