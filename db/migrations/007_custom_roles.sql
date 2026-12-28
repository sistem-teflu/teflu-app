-- =====================================================================
-- 007_custom_roles.sql — Tabla de roles dinámicos.
-- =====================================================================

create table if not exists roles (
  code        text primary key,
  label       text not null,
  description text,
  is_system   boolean not null default false,
  created_at  timestamptz not null default now()
);

-- Semilla con los roles base (is_system = true para que no se puedan borrar)
insert into roles (code, label, description, is_system) values
  ('admin', 'Administrador', 'Acceso total permanente al sistema.', true),
  ('supervisor', 'Supervisor / Jefe inmediato', 'Gestiona órdenes, aprobaciones y reportes.', true),
  ('tecnico', 'Ajustador / Técnico', 'Ejecuta ajustes y registra piezas.', true),
  ('solicitante', 'Operador / Solicitante', 'Crea y consulta sus propias órdenes.', true),
  ('consulta', 'Solo consulta', 'Lectura e impresión de información.', true)
on conflict (code) do nothing;

-- Quitar check constraint antiguo en users.role si existe
alter table users drop constraint if exists users_role_check;

-- Vincular users.role y role_permissions.role con la nueva tabla
alter table users
  drop constraint if exists users_role_fkey,
  add constraint users_role_fkey
    foreign key (role) references roles(code) on update cascade;

alter table role_permissions
  drop constraint if exists role_permissions_role_fkey,
  add constraint role_permissions_role_fkey
    foreign key (role) references roles(code) on delete cascade on update cascade;