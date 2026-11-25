-- =====================================================================
-- 001_init.sql — Esquema inicial
--
-- Tablas ESTÁTICAS (cambian poco, las administra el admin):
--   catalogs   -> procesos, turnos y máquinas en UNA sola tabla (columna "type")
--
-- Tablas DINÁMICAS (cambian con el uso diario):
--   users        -> usuarios y su rol
--   sessions     -> sesiones activas (el token se guarda hasheado)
--   work_orders  -> órdenes de ajuste (refacciones y firmas van en columnas JSONB)
--   audit_log    -> bitácora de auditoría, APPEND-ONLY y encadenada con hash
--
-- Para agregar un módulo nuevo: crea otro archivo 002_xxx.sql. Nunca edites uno ya aplicado.
-- =====================================================================

-- ---------------------------------------------------------------------
-- USUARIOS
-- El rol es texto libre validado en la app (src/lib/auth/permissions.ts).
-- Un rol desconocido simplemente no tiene permisos (deny-by-default).
-- ---------------------------------------------------------------------
create table users (
  id                   uuid primary key default gen_random_uuid(),
  email                text not null unique check (email = lower(email)),
  name                 text not null,
  password_hash        text not null,
  role                 text not null,
  active               boolean not null default true,
  must_change_password boolean not null default false,
  failed_attempts      integer not null default 0,
  locked_until         timestamptz,
  last_login_at        timestamptz,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- SESIONES
-- "id" es el SHA-256 del token que vive en la cookie: si alguien lee la BD no puede
-- reutilizar las sesiones.
-- ---------------------------------------------------------------------
create table sessions (
  id           text primary key,
  user_id      uuid not null references users(id) on delete cascade,
  created_at   timestamptz not null default now(),
  expires_at   timestamptz not null,
  last_seen_at timestamptz not null default now(),
  ip           text,
  user_agent   text
);
create index sessions_user_idx    on sessions (user_id);
create index sessions_expires_idx on sessions (expires_at);

-- ---------------------------------------------------------------------
-- CATÁLOGOS (tabla estática única)
-- type: 'proceso' | 'turno' | 'maquina'  (puedes agregar más tipos sin migrar)
-- code: el valor que se guarda en la orden (ej. 'D-228', 'Doblado', '3')
-- label: descripción para mostrar (ej. 'Dobladora línea 2')
-- ---------------------------------------------------------------------
create table catalogs (
  id     serial primary key,
  type   text not null,
  code   text not null,
  label  text not null,
  active boolean not null default true,
  sort   integer not null default 0,
  unique (type, code)
);

-- ---------------------------------------------------------------------
-- ÓRDENES DE AJUSTE
-- Una fila = una hoja física "Orden de trabajo ajuste".
-- Los valores de catálogo (máquina, proceso, turno) se guardan como TEXTO (snapshot):
-- si mañana renombras una máquina, las órdenes históricas siguen diciendo lo que decían.
-- ---------------------------------------------------------------------
-- El folio continúa la numeración de tu libreta física (último folio físico conocido: 3757).
-- Ajusta con:  select setval('work_order_folio_seq', <último folio usado>);
create sequence work_order_folio_seq start with 3758;

create table work_orders (
  folio          integer primary key default nextval('work_order_folio_seq'),
  status         text not null default 'abierta',
  -- Solicitud
  requester_name text not null,
  requested_by   uuid references users(id),
  requested_at   timestamptz not null default now(),
  machine_code   text not null,
  proceso        text not null,
  turno          text not null,
  stop_cause     boolean not null default false,
  description    text not null,
  -- Ejecución
  responsible_id   uuid references users(id),
  responsible_name text,
  started_at     timestamptz,
  finished_at    timestamptz,
  activities     text,
  parts          jsonb not null default '[]'::jsonb,   -- [{ "qty": 2, "description": "Lainas" }]
  -- Firmas electrónicas: { "tech": {userId,name,at}, "boss": {userId,name,at} }
  signatures     jsonb not null default '{}'::jsonb,
  cancel_reason  text,
  -- Control
  version        integer not null default 1,           -- bloqueo optimista
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  check (finished_at is null or started_at is null or finished_at >= started_at)
);
alter sequence work_order_folio_seq owned by work_orders.folio;

create index work_orders_status_idx    on work_orders (status);
create index work_orders_machine_idx   on work_orders (machine_code);
create index work_orders_requested_idx on work_orders (requested_at desc);
create index work_orders_owner_idx     on work_orders (requested_by);

-- Las órdenes NUNCA se borran y una orden cerrada NO se puede modificar (defensa en profundidad:
-- aunque haya un bug en la app, la base de datos lo impide).
create function work_orders_guard() returns trigger language plpgsql as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'Las órdenes de ajuste no se pueden eliminar (folio %).', old.folio;
  end if;
  if old.status in ('cerrada', 'cancelada') then
    raise exception 'La orden % está % y ya no se puede modificar.', old.folio, old.status;
  end if;
  return new;
end $$;

create trigger work_orders_guard_trg
  before update or delete on work_orders
  for each row execute function work_orders_guard();

-- ---------------------------------------------------------------------
-- BITÁCORA DE AUDITORÍA (append-only + cadena de hashes)
-- Cada registro incluye el hash del anterior; si alguien altera o borra una fila
-- directamente en la BD, verify_audit_chain() lo detecta.
-- ---------------------------------------------------------------------
create table audit_log (
  id         bigint generated always as identity primary key,
  seq        bigint unique,                 -- lo asigna el trigger, en orden estricto de inserción
  entity     text not null,                 -- 'work_order' | 'user' | 'catalog' | 'auth'
  entity_id  text not null,
  action     text not null,                 -- 'create' | 'update' | 'finish' | 'login' ...
  actor_id   uuid,
  actor_name text not null,                 -- snapshot: si el usuario se renombra, la bitácora no cambia
  changes    jsonb not null default '{}'::jsonb,   -- { campo: { "from": x, "to": y } }
  meta       jsonb not null default '{}'::jsonb,   -- ip, motivo, etc.
  created_at timestamptz not null default now(),
  prev_hash  text,
  hash       text
);
create index audit_log_entity_idx  on audit_log (entity, entity_id, seq desc);
create index audit_log_created_idx on audit_log (created_at desc);

-- Calcula el hash de una fila de bitácora (se usa al insertar y al verificar).
create function audit_log_hash(r audit_log) returns text language sql as $$
  select encode(
    sha256(convert_to(
      concat_ws('|',
        r.prev_hash, r.seq, r.entity, r.entity_id, r.action,
        coalesce(r.actor_id::text, ''), r.actor_name,
        r.changes::text, r.meta::text,
        extract(epoch from r.created_at)::text
      ), 'UTF8')),
    'hex')
$$;

-- Antes de insertar: serializa las inserciones (lock), asigna seq y encadena el hash.
create function audit_log_chain() returns trigger language plpgsql as $$
declare
  last_row audit_log;
begin
  perform pg_advisory_xact_lock(727001);
  select * into last_row from audit_log order by seq desc limit 1;
  new.seq       := coalesce(last_row.seq, 0) + 1;
  new.prev_hash := coalesce(last_row.hash, 'GENESIS');
  new.hash      := audit_log_hash(new);
  return new;
end $$;

create trigger audit_log_chain_trg
  before insert on audit_log
  for each row execute function audit_log_chain();

-- La bitácora no admite UPDATE, DELETE ni TRUNCATE.
create function audit_log_immutable() returns trigger language plpgsql as $$
begin
  raise exception 'La bitácora de auditoría es de solo lectura (% no permitido).', tg_op;
end $$;

create trigger audit_log_immutable_row_trg
  before update or delete on audit_log
  for each row execute function audit_log_immutable();

create trigger audit_log_immutable_truncate_trg
  before truncate on audit_log
  for each statement execute function audit_log_immutable();

-- Devuelve NULL si la cadena está íntegra, o el seq del primer registro alterado.
create function verify_audit_chain() returns bigint language plpgsql stable as $$
declare
  r audit_log;
  expected_prev text := 'GENESIS';
  expected_seq  bigint := 1;
begin
  for r in select * from audit_log order by seq loop
    if r.seq <> expected_seq or r.prev_hash is distinct from expected_prev or r.hash is distinct from audit_log_hash(r) then
      return r.seq;
    end if;
    expected_prev := r.hash;
    expected_seq  := expected_seq + 1;
  end loop;
  return null;
end $$;
