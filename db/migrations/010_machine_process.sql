-- =====================================================================
-- 010_machine_process.sql — Vincula máquinas con su proceso
-- =====================================================================

alter table catalogs
  add column if not exists process_code text;

create index if not exists idx_catalogs_process_code
  on catalogs (type, process_code)
  where type = 'maquina';