import type { Permission } from '@/lib/auth/permissions';
import { canAny } from '@/lib/auth/permissions';

export type IconName = 'dashboard' | 'orders' | 'production' | 'reports' | 'partNumbers' | 'users' | 'catalogs' | 'permissions';

export interface AppSubModule {
  key: string;
  label: string;
  href: string;
  anyOf: readonly Permission[];
}

export interface AppModule {
  key: string;
  label: string;
  href: string;
  icon: IconName;
  anyOf: readonly Permission[];
  group: 'Operación' | 'Administración';
  children?: readonly AppSubModule[];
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
  {
    key: 'reports',
    label: 'Reportes',
    href: '/reportes',
    icon: 'reports',
    anyOf: ['reports:read'],
    group: 'Operación',
    children: [
      {
        key: 'reports-adjusters',
        label: 'Ajustadores',
        href: '/reportes/ajustadores',
        anyOf: ['reports:read'],
      },
      {
        key: 'reports-toolings',
        label: 'Herramentales',
        href: '/reportes/herramentales',
        anyOf: ['reports:read'],
      },
    ],
  },
  {
    key: 'part-numbers',
    label: 'Números de parte',
    href: '/admin/numeros-de-parte',
    icon: 'partNumbers',
    anyOf: ['catalogs:manage'],
    group: 'Administración',
  },
  { key: 'users', label: 'Usuarios', href: '/admin/usuarios', icon: 'users', anyOf: ['users:manage'], group: 'Administración' },
  {
    key: 'permissions',
    label: 'Permisos',
    href: '/admin/permisos',
    icon: 'permissions',
    anyOf: ['permissions:manage'],
    group: 'Administración',
  },
  { key: 'catalogs', label: 'Catálogos', href: '/admin/catalogos', icon: 'catalogs', anyOf: ['catalogs:manage'], group: 'Administración' },
  {
    key: 'toolings',
    label: 'Herramentales',
    href: '/admin/herramentales',
    icon: 'catalogs',
    anyOf: ['catalogs:manage'],
    group: 'Administración',
  },
];

export function visibleModules(role: string, permissions?: readonly Permission[]): AppModule[] {
  return MODULES.filter((m) => m.anyOf.length === 0 || canAny(role, m.anyOf, permissions)).map((m) =>
    m.children
      ? { ...m, children: m.children.filter((c) => c.anyOf.length === 0 || canAny(role, c.anyOf, permissions)) }
      : m,
  );
}