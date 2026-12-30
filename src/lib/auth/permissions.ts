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
  // --- Órdenes de ajuste ---
  'orders:read',
  'orders:read_own',
  'orders:create',
  'orders:edit_request',
  'orders:assign',
  'orders:execute',
  'orders:approve',
  'orders:cancel',
  'orders:print',
  // --- Piezas por componente ---
  'production:read',
  'production:create',
  'production:delete',
  // --- Vacaciones ---
  'vacations:read',
  'vacations:read_own',
  'vacations:create',
  'vacations:edit',
  'vacations:approve_boss',
  'vacations:approve_manager',
  'vacations:approve_hr',
  'vacations:print',
  'vacations:manage_holidays',
  // --- Reportes ---
  'reports:read',
  // --- Administración ---
  'users:manage',
  'catalogs:manage',
  'permissions:manage',
] as const;
export type Permission = (typeof PERMISSIONS)[number];

export interface PermissionItem {
  key: Permission;
  label: string;
  description: string;
}

export interface PermissionGroup {
  module: string;
  description: string;
  items: readonly PermissionItem[];
}

export const PERMISSION_GROUPS: readonly PermissionGroup[] = [
  {
    module: 'Órdenes de ajuste',
    description: 'Controla quién puede ver, crear, editar, ejecutar o cancelar órdenes.',
    items: [
      { key: 'orders:read', label: 'Ver todas', description: 'Ver las órdenes de toda la planta' },
      { key: 'orders:read_own', label: 'Ver propias', description: 'Ver solo las órdenes creadas por el usuario' },
      { key: 'orders:create', label: 'Crear', description: 'Levantar nuevas órdenes de ajuste' },
      { key: 'orders:edit_request', label: 'Editar solicitud', description: 'Modificar datos de la solicitud abierta' },
      { key: 'orders:assign', label: 'Asignar ajustador', description: 'Asignar responsable de ajuste' },
      { key: 'orders:execute', label: 'Ejecutar ajuste', description: 'Iniciar, capturar scrap/defecto y terminar' },
      { key: 'orders:approve', label: 'Aprobar / Firmar', description: 'Firma de jefe inmediato y reapertura' },
      { key: 'orders:cancel', label: 'Cancelar / Borrar', description: 'Cancelar órdenes abiertas o en proceso' },
      { key: 'orders:print', label: 'Imprimir', description: 'Abrir formato de impresión' },
    ],
  },
  {
    module: 'Piezas por componente',
    description: 'Registro de piezas trabajadas al finalizar el turno.',
    items: [
      { key: 'production:read', label: 'Ver', description: 'Entrar al módulo y consultar registros' },
      { key: 'production:create', label: 'Crear', description: 'Registrar piezas por componente' },
      { key: 'production:delete', label: 'Borrar', description: 'Eliminar registros existentes' },
    ],
  },
  {
    module: 'Vacaciones',
    description: 'Solicitudes de vacaciones, aprobaciones de 4 niveles y días festivos.',
    items: [
      { key: 'vacations:read', label: 'Ver todas', description: 'Ver las solicitudes de todos los empleados' },
      { key: 'vacations:read_own', label: 'Ver propias', description: 'Ver solo sus propias solicitudes y saldo' },
      { key: 'vacations:create', label: 'Solicitar', description: 'Crear nuevas solicitudes de vacaciones' },
      { key: 'vacations:edit', label: 'Editar cualquier solicitud', description: 'Modificar fechas, periodo, estado o comentarios de una solicitud' },
      { key: 'vacations:approve_boss', label: 'Firmar Jefe de Depto.', description: 'Aprobar o rechazar en el paso de Jefe de Departamento' },
      { key: 'vacations:approve_manager', label: 'Firmar Gerente de Área', description: 'Aprobar o rechazar en el paso de Gerente de Área' },
      { key: 'vacations:approve_hr', label: 'Firmar Recursos Humanos', description: 'Aprobar o rechazar en el paso de Gerencia de RH' },
      { key: 'vacations:print', label: 'Imprimir', description: 'Abrir formato de impresión Grupo ABX' },
      { key: 'vacations:manage_holidays', label: 'Administrar festivos', description: 'Agregar o eliminar días festivos del calendario' },
    ],
  },
  {
    module: 'Reportes',
    description: 'Acceso a los submódulos dentro de Reportes.',
    items: [
      { key: 'reports:read', label: 'Ver', description: 'Consultar reportes (ej. Ajustadores)' },
    ],
  },
  {
    module: 'Administración',
    description: 'Configuración general del sistema.',
    items: [
      { key: 'users:manage', label: 'Usuarios', description: 'Ver, crear y editar usuarios' },
      { key: 'catalogs:manage', label: 'Catálogos y Números de parte', description: 'Administrar máquinas, procesos, turnos y N/P' },
      { key: 'permissions:manage', label: 'Permisos', description: 'Configurar permisos de roles y usuarios' },
    ],
  },
];

const DEFAULT_ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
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
    'vacations:read',
    'vacations:create',
    'vacations:approve_boss',
    'vacations:print',
    'reports:read',
  ],
  tecnico: [
    'orders:read',
    'orders:create',
    'orders:execute',
    'orders:print',
    'production:read',
    'production:create',
    'vacations:read_own',
    'vacations:create',
    'vacations:print',
  ],
  solicitante: [
    'orders:read_own',
    'orders:create',
    'orders:edit_request',
    'orders:print',
    'vacations:read_own',
    'vacations:create',
    'vacations:print',
  ],
  consulta: ['orders:read', 'orders:print', 'vacations:read', 'vacations:print', 'reports:read'],
};

export function isRole(value: string): value is Role {
  return (ROLES as readonly string[]).includes(value);
}

export function isPermission(value: string): value is Permission {
  return (PERMISSIONS as readonly string[]).includes(value);
}

/** Fallback estático por rol (se usa si no se pasan permisos resueltos). */
export function can(role: string, permission: Permission, resolved?: readonly Permission[]): boolean {
  if (role === 'admin') return true;
  if (resolved) return resolved.includes(permission);
  if (!isRole(role)) return false;
  return DEFAULT_ROLE_PERMISSIONS[role].includes(permission);
}

export function canAny(role: string, permissions: readonly Permission[], resolved?: readonly Permission[]): boolean {
  return permissions.some((p) => can(role, p, resolved));
}