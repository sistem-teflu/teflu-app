-- =====================================================================
-- 009_tooling_part_numbers_many.sql — Permite que un N/P pertenezca a
--                                     varios herramentales (por máquina).
-- =====================================================================

alter table tooling_part_numbers drop constraint if exists tooling_part_numbers_pkey;

alter table tooling_part_numbers
  add constraint tooling_part_numbers_pkey primary key (part_number, tooling_id);