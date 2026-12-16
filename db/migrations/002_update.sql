-- =====================================================================
-- 002_update.sql — Elimina auditoría y agrega piezas de scrap y defecto
--                  en work_orders.
-- =====================================================================

-- 1. Eliminar triggers, funciones y tabla de auditoría
drop trigger if exists audit_log_chain_trg on audit_log;
drop trigger if exists audit_log_immutable_row_trg on audit_log;
drop trigger if exists audit_log_immutable_truncate_trg on audit_log;
drop function if exists verify_audit_chain();
drop function if exists audit_log_immutable();
drop function if exists audit_log_chain();
drop function if exists audit_log_hash(audit_log);
drop table if exists audit_log;

-- 2. Columnas para scrap y defecto en la captura del ajuste
alter table work_orders
  add column if not exists scrap_qty integer not null default 0 check (scrap_qty >= 0),
  add column if not exists defect_reason text;