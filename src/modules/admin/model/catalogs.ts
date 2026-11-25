import 'server-only';
import { AppError } from '@/lib/action';
import { diffObjects, writeAudit, type AuditActor } from '@/lib/audit';
import { db } from '@/lib/db';
import { isUniqueViolation } from './users';

// =====================================================================
// MODELO (Administración) — catálogos (máquinas, procesos, turnos) en una sola tabla.
// =====================================================================

export interface CatalogRow {
  id: number;
  type: string;
  code: string;
  label: string;
  active: boolean;
  sort: number;
}

const AUDITED = ['label', 'sort', 'active'] as const;

/** Lista todos los elementos de un tipo de catálogo (incluye inactivos). */
export async function listCatalogItems(type: string): Promise<CatalogRow[]> {
  return db.query<CatalogRow>(
    'select id, type, code, label, active, sort from catalogs where type = $1 order by active desc, sort, code',
    [type],
  );
}

/** Agrega un elemento al catálogo. El par (tipo, código) no puede repetirse. */
export async function createCatalogItem(
  actor: AuditActor,
  input: { type: string; code: string; label: string; sort: number },
): Promise<void> {
  try {
    await db.transaction(async (tx) => {
      const [row] = await tx.query<{ id: number }>(
        'insert into catalogs (type, code, label, sort) values ($1, $2, $3, $4) returning id',
        [input.type, input.code, input.label, input.sort],
      );
      await writeAudit(tx, {
        entity: 'catalog',
        entityId: row!.id,
        action: 'catalog_create',
        actor,
        meta: { type: input.type, code: input.code, label: input.label },
      });
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new AppError('conflict', 'Ya existe un elemento con ese código en este catálogo.', {
        code: ['Código ya registrado.'],
      });
    }
    throw error;
  }
}

/**
 * Edita descripción, orden o estado. Desactivar un elemento NO afecta a las órdenes existentes
 * (guardan el texto), solo deja de ofrecerse en los formularios nuevos.
 */
export async function updateCatalogItem(
  actor: AuditActor,
  input: { id: number; label: string; sort: number; active: boolean },
): Promise<void> {
  await db.transaction(async (tx) => {
    const [before] = await tx.query<CatalogRow>(
      'select id, type, code, label, active, sort from catalogs where id = $1 for update',
      [input.id],
    );
    if (!before) throw new AppError('not_found', 'El elemento no existe.');

    const changes = diffObjects(before as unknown as Record<string, unknown>, input, AUDITED);
    if (Object.keys(changes).length === 0) return;

    await tx.query('update catalogs set label = $2, sort = $3, active = $4 where id = $1', [
      input.id,
      input.label,
      input.sort,
      input.active,
    ]);
    await writeAudit(tx, {
      entity: 'catalog',
      entityId: input.id,
      action: 'catalog_update',
      actor,
      changes,
      meta: { type: before.type, code: before.code },
    });
  });
}
