export const ROLES = ['admin', 'supervisor', 'tecnico', 'solicitante', 'consulta'] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  admin: 'Administrador',
  supervisor: 'Supervisor / Jefe inmediato',
  tecnico: 'Ajustador / Técnico',
  solicitante: 'Operador / Solicitante',
  consulta: 'Solo consulta',
};

export const PERMISSIONS = [
  // --- Módulo: Órdenes de ajuste ---
  'orders:read',
  'orders:read_own',
  'orders:create',
  'orders:edit_request',
  'orders:assign',
  'orders:execute',
  'orders:approve',
  'orders:cancel',
  'orders:print',
  // --- Módulo: Piezas por componente ---
  'production:read',
  'production:create',
  'production:delete',
  // --- Módulo: Reportes ---
  'reports:read',
  // --- Módulo: Administración ---
  'users:manage',
  'catalogs:manage',
] as const;
export type Permission = (typeof PERMISSIONS)[number];

const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  admin: PERMISSIONS,
  supervisor: [
    'orders:read',
    'orders:create',
    'orders:edit_request',
    'orders:assign',
    'orders:approve',
    'orders:cancel',
    'orders:print',
    'production:read',
    'production:create',
    'production:delete',
    'reports:read',
  ],
  tecnico: [
    'orders:read',
    'orders:create',
    'orders:execute',
    'orders:print',
    'production:read',
    'production:create',
    'reports:read',
  ],
  solicitante: ['orders:read_own', 'orders:create', 'orders:edit_request', 'orders:print'],
  consulta: ['orders:read', 'orders:print', 'reports:read'],
};

export function isRole(value: string): value is Role {
  return (ROLES as readonly string[]).includes(value);
}

export function can(role: string, permission: Permission): boolean {
  if (!isRole(role)) return false;
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function canAny(role: string, permissions: readonly Permission[]): boolean {
  return permissions.some((permission) => can(role, permission));
}