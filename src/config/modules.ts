import type { Permission } from '@/lib/auth/permissions';
import { canAny } from '@/lib/auth/permissions';

// =====================================================================
// REGISTRO DE MÓDULOS — el menú lateral se construye a partir de esta lista.
//
// CÓMO AGREGAR UN MÓDULO NUEVO (ej. "Mantenimiento preventivo"):
//   1. Agrega sus permisos en src/lib/auth/permissions.ts y asígnalos a los roles.
//   2. Crea la carpeta src/modules/mantenimiento/{model,controller,views} (copia la de "orders").
//   3. Crea sus páginas en src/app/(panel)/mantenimiento/...
//   4. Agrega UNA entrada aquí abajo. Listo: aparece en el menú solo para los roles con permiso.
// =====================================================================

/** Nombres de íconos disponibles (se resuelven en src/components/layout/icons.tsx). */
export type IconName = 'dashboard' | 'orders' | 'users' | 'catalogs' | 'audit';

export interface AppModule {
  key: string;
  label: string;
  href: string;
  icon: IconName;
  /** Se muestra si el rol tiene AL MENOS UNO de estos permisos. Vacío = cualquier usuario con sesión. */
  anyOf: readonly Permission[];
  /** Agrupa los módulos en el menú. */
  group: 'Operación' | 'Administración';
}

export const MODULES: readonly AppModule[] = [
  { key: 'dashboard', label: 'Inicio', href: '/dashboard', icon: 'dashboard', anyOf: [], group: 'Operación' },
  {
    key: 'orders',
    label: 'Órdenes de ajuste',
    href: '/ordenes',
    icon: 'orders',
    anyOf: ['orders:read', 'orders:read_own'],
    group: 'Operación',
  },
  { key: 'users', label: 'Usuarios', href: '/admin/usuarios', icon: 'users', anyOf: ['users:manage'], group: 'Administración' },
  { key: 'catalogs', label: 'Catálogos', href: '/admin/catalogos', icon: 'catalogs', anyOf: ['catalogs:manage'], group: 'Administración' },
  { key: 'audit', label: 'Auditoría', href: '/admin/auditoria', icon: 'audit', anyOf: ['audit:read'], group: 'Administración' },
];

/** Módulos que un rol puede ver en el menú. */
export function visibleModules(role: string): AppModule[] {
  return MODULES.filter((m) => m.anyOf.length === 0 || canAny(role, m.anyOf));
}
