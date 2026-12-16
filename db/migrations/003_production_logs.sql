-- =====================================================================
-- 003_production_logs.sql — Catálogo de componentes y registro de
--                           piezas trabajadas al finalizar el turno.
-- =====================================================================

-- 1. Permitir 'componente' en la tabla de catálogos
alter table catalogs drop constraint if exists catalogs_type_check;
alter table catalogs
  add constraint catalogs_type_check
  check (type in ('maquina', 'proceso', 'turno', 'componente'));

-- 2. Tabla de registro de piezas por componente y turno
create table if not exists production_logs (
  id             bigserial primary key,
  componente     text not null,
  machine_code   text not null,
  pieces         integer not null check (pieces >= 0),
  had_change     boolean not null default false,
  comments       text,
  turno          text not null,
  adjuster_id    uuid not null references users(id),
  adjuster_name  text not null,
  created_at     timestamptz not null default now()
);

create index if not exists production_logs_created_at_idx on production_logs (created_at desc);
create index if not exists production_logs_adjuster_idx on production_logs (adjuster_id);