// =====================================================================
// ROLES Y PERMISOS — única fuente de verdad de "quién puede hacer qué".
//
// Para dar o quitar capacidades a un rol edita ROLE_PERMISSIONS.
// Para un módulo nuevo agrega sus permisos a PERMISSIONS (ej. 'mantenimiento:read').
// Regla de oro: DENY-BY-DEFAULT. Un rol desconocido no tiene ningún permiso.
// =====================================================================

export const ROLES = ['admin', 'supervisor', 'tecnico', 'solicitante', 'consulta'] as const;
export type Role = (typeof ROLES)[number];

/** Nombre legible de cada rol para la interfaz. */
export const ROLE_LABELS: Record<Role, string> = {
  admin: 'Administrador',
  supervisor: 'Supervisor / Jefe inmediato',
  tecnico: 'Ajustador / Técnico',
  solicitante: 'Operador / Solicitante',
  consulta: 'Solo consulta',
};

export const PERMISSIONS = [
  // --- Módulo: Órdenes de ajuste ---
  'orders:read', //         ver TODAS las órdenes
  'orders:read_own', //     ver solo las órdenes que yo creé
  'orders:create', //       crear órdenes
  'orders:edit_request', // editar la solicitud mientras está abierta
  'orders:assign', //       asignar responsable de ajuste
  'orders:execute', //      iniciar, capturar actividades/refacciones y firmar como personal de ajuste
  'orders:approve', //      firmar como jefe inmediato (cerrar) o reabrir
  'orders:cancel', //       cancelar órdenes
  'orders:print', //        imprimir
  'orders:history', //      ver el historial de cambios
  // --- Módulo: Administración ---
  'users:manage',
  'catalogs:manage',
  'audit:read',
] as const;
export type Permission = (typeof PERMISSIONS)[number];

/** Matriz rol → permisos. */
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
    'orders:history',
    'audit:read',
  ],
  tecnico: ['orders:read', 'orders:create', 'orders:execute', 'orders:print'],
  solicitante: ['orders:read_own', 'orders:create', 'orders:edit_request', 'orders:print'],
  consulta: ['orders:read', 'orders:print', 'orders:history'],
};

/** Indica si un texto cualquiera (ej. el rol guardado en la BD) es un rol válido. */
export function isRole(value: string): value is Role {
  return (ROLES as readonly string[]).includes(value);
}

/** ¿El rol tiene este permiso? Un rol desconocido siempre devuelve false. */
export function can(role: string, permission: Permission): boolean {
  if (!isRole(role)) return false;
  return ROLE_PERMISSIONS[role].includes(permission);
}

/** ¿El rol tiene AL MENOS UNO de estos permisos? */
export function canAny(role: string, permissions: readonly Permission[]): boolean {
  return permissions.some((permission) => can(role, permission));
}
