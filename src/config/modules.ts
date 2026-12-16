import type { Permission } from '@/lib/auth/permissions';
import { canAny } from '@/lib/auth/permissions';

export type IconName = 'dashboard' | 'orders' | 'production' | 'users' | 'catalogs';

export interface AppModule {
  key: string;
  label: string;
  href: string;
  icon: IconName;
  anyOf: readonly Permission[];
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
  {
    key: 'production',
    label: 'Piezas por componente',
    href: '/produccion',
    icon: 'production',
    anyOf: ['production:read'],
    group: 'Operación',
  },
  { key: 'users', label: 'Usuarios', href: '/admin/usuarios', icon: 'users', anyOf: ['users:manage'], group: 'Administración' },
  { key: 'catalogs', label: 'Catálogos', href: '/admin/catalogos', icon: 'catalogs', anyOf: ['catalogs:manage'], group: 'Administración' },
];

export function visibleModules(role: string): AppModule[] {
  return MODULES.filter((m) => m.anyOf.length === 0 || canAny(role, m.anyOf));
}