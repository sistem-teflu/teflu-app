-- =====================================================================
-- 005_nullable_part_numbers.sql — Permite campos vacíos en part_numbers
--                                 para carga progresiva de datos.
-- =====================================================================

alter table part_numbers
  alter column customer drop not null,
  alter column machine_type drop not null,
  alter column cycle_time drop not null,
  alter column rate_per_hour drop not null;

-- Ajustar checks para permitir null o valores positivos
alter table part_numbers drop constraint if exists part_numbers_machine_type_check;
alter table part_numbers
  add constraint part_numbers_machine_type_check
  check (machine_type is null or machine_type in ('principal', 'opcional'));

alter table part_numbers drop constraint if exists part_numbers_cycle_time_check;
alter table part_numbers
  add constraint part_numbers_cycle_time_check
  check (cycle_time is null or cycle_time > 0);

alter table part_numbers drop constraint if exists part_numbers_rate_per_hour_check;
alter table part_numbers
  add constraint part_numbers_rate_per_hour_check
  check (rate_per_hour is null or rate_per_hour > 0);