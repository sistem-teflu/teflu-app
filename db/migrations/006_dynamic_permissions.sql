-- =====================================================================
-- 006_dynamic_permissions.sql — Permisos dinámicos por rol y por usuario.
-- =====================================================================

create table if not exists role_permissions (
  role       text not null,
  permission text not null,
  primary key (role, permission)
);

create table if not exists user_permissions (
  user_id    uuid not null references users(id) on delete cascade,
  permission text not null,
  effect     text not null check (effect in ('allow', 'deny')),
  primary key (user_id, permission)
);

create index if not exists user_permissions_user_idx on user_permissions (user_id);

-- Semilla inicial con los permisos actuales para no alterar accesos al migrar
insert into role_permissions (role, permission) values
  -- supervisor
  ('supervisor', 'orders:read'),
  ('supervisor', 'orders:create'),
  ('supervisor', 'orders:edit_request'),
  ('supervisor', 'orders:assign'),
  ('supervisor', 'orders:approve'),
  ('supervisor', 'orders:cancel'),
  ('supervisor', 'orders:print'),
  ('supervisor', 'production:read'),
  ('supervisor', 'production:create'),
  ('supervisor', 'production:delete'),
  ('supervisor', 'reports:read'),
  -- tecnico (ajustador)
  ('tecnico', 'orders:read'),
  ('tecnico', 'orders:create'),
  ('tecnico', 'orders:execute'),
  ('tecnico', 'orders:print'),
  ('tecnico', 'production:read'),
  ('tecnico', 'production:create'),
  -- solicitante
  ('solicitante', 'orders:read_own'),
  ('solicitante', 'orders:create'),
  ('solicitante', 'orders:edit_request'),
  ('solicitante', 'orders:print'),
  -- consulta
  ('consulta', 'orders:read'),
  ('consulta', 'orders:print'),
  ('consulta', 'reports:read')
on conflict do nothing;