-- =====================================================================
-- 008_toolings_and_component_life.sql — Herramentales, vínculo con N/P
--                                       y captura de vida útil / espesor.
-- =====================================================================

create table if not exists toolings (
  id          bigserial primary key,
  code        text not null unique,
  name        text not null,
  description text,
  active      boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Cada número de parte pertenece a un solo herramental
-- (y un herramental puede tener 1 o varios números de parte).
create table if not exists tooling_part_numbers (
  part_number text primary key,
  tooling_id  bigint not null references toolings(id) on delete cascade,
  created_at  timestamptz not null default now()
);

create index if not exists tooling_part_numbers_tooling_idx
  on tooling_part_numbers (tooling_id);

-- Captura por turno (encabezado)
create table if not exists component_captures (
  id            bigserial primary key,
  turno         text not null,
  adjuster_id   uuid references users(id),
  adjuster_name text not null,
  machine_code  text not null,
  part_number   text not null,
  pieces        integer not null check (pieces >= 0),
  created_at    timestamptz not null default now()
);

create index if not exists component_captures_part_idx
  on component_captures (part_number);
create index if not exists component_captures_created_idx
  on component_captures (created_at desc);

-- Detalle por componente dentro de cada captura
create table if not exists component_capture_items (
  id           bigserial primary key,
  capture_id   bigint not null references component_captures(id) on delete cascade,
  component    text not null check (
    component in ('waiper', 'mandril', 'placa_bronce_mordaza', 'placa_bronce_guia')
  ),
  had_change   boolean not null default false,
  thickness_mm numeric(6, 2) check (thickness_mm is null or thickness_mm > 0),
  comments     text
);

create index if not exists component_capture_items_capture_idx
  on component_capture_items (capture_id);
create index if not exists component_capture_items_component_idx
  on component_capture_items (component);