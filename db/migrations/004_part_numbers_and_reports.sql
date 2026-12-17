-- =====================================================================
-- 004_part_numbers_and_reports.sql — Catálogo de números de parte y
--                                    columna part_number en work_orders.
-- =====================================================================

create table if not exists part_numbers (
  id             bigserial primary key,
  customer       text not null,
  machine_code   text not null,
  part_number    text not null,
  machine_type   text not null check (machine_type in ('principal', 'opcional')),
  cycle_time     numeric(10, 2) not null check (cycle_time > 0),
  rate_per_hour  numeric(10, 2) not null check (rate_per_hour > 0),
  active         boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (part_number, machine_code)
);

create index if not exists part_numbers_part_number_idx on part_numbers (part_number);
create index if not exists part_numbers_active_idx on part_numbers (active);

-- Columna opcional en work_orders (no afecta órdenes existentes)
alter table work_orders
  add column if not exists part_number text;

create index if not exists work_orders_part_number_idx on work_orders (part_number);
create index if not exists work_orders_started_at_idx on work_orders (started_at);