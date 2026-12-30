-- 1. Datos laborales en users
alter table users
  add column if not exists employee_number text,
  add column if not exists branch text,
  add column if not exists division text,
  add column if not exists position text,
  add column if not exists hire_date date,
  -- 0 = domingo, 1 = lunes, ..., 6 = sábado (por defecto solo domingo)
  add column if not exists rest_days smallint[] not null default '{0}';

-- 2. Catálogo de días festivos (editable por RH/Admin)
create table if not exists holidays (
  holiday_date date primary key,
  name text not null,
  created_at timestamptz not null default now()
);

insert into holidays (holiday_date, name) values
  -- 2026
  ('2026-01-01', 'Año Nuevo'),
  ('2026-02-02', 'Día de la Constitución'),
  ('2026-03-16', 'Natalicio de Benito Juárez'),
  ('2026-05-01', 'Día del Trabajo'),
  ('2026-09-16', 'Día de la Independencia'),
  ('2026-11-16', 'Revolución Mexicana'),
  ('2026-12-25', 'Navidad'),
  -- 2027
  ('2027-01-01', 'Año Nuevo'),
  ('2027-02-01', 'Día de la Constitución'),
  ('2027-03-15', 'Natalicio de Benito Juárez'),
  ('2027-05-01', 'Día del Trabajo'),
  ('2027-09-16', 'Día de la Independencia'),
  ('2027-11-15', 'Revolución Mexicana'),
  ('2027-12-25', 'Navidad')
on conflict (holiday_date) do nothing;

-- 3. Contador consecutivo de folios por año (ej. VAC-2026-0001)
create table if not exists vacation_folio_counters (
  year int primary key,
  last_number int not null default 0
);

-- 4. Solicitudes de vacaciones
create table if not exists vacation_requests (
  id uuid primary key default gen_random_uuid(),
  folio text not null unique,
  user_id uuid not null references users(id),

  -- Periodo solicitado (permite adelantar al año siguiente)
  service_year int not null check (service_year >= 1),
  is_advance boolean not null default false,

  -- Snapshot de cálculo al crear/editar (sin Semana Santa)
  entitled_days int not null check (entitled_days >= 0),      -- a) Correspondientes
  taken_days_before int not null default 0 check (taken_days_before >= 0), -- b) Disfrutados previos
  balance_before int not null,                                -- c) Saldo disponible (a - b)
  requested_days int not null check (requested_days >= 1),    -- d) Días de esta solicitud
  remaining_days int not null,                                -- e) Pendientes (c - d)

  -- Rango de fechas
  start_date date not null,
  end_date date not null,
  return_date date not null,
  comments text,

  -- Flujo de estados
  status text not null default 'pendiente_jefe' check (
    status in ('pendiente_jefe', 'pendiente_gerente', 'pendiente_rh', 'aprobada', 'rechazada')
  ),
  rejection_reason text,

  -- 4 firmas del formato Grupo ABX
  employee_signed_at timestamptz not null default now(),
  boss_id uuid references users(id),
  boss_signed_at timestamptz,
  manager_id uuid references users(id),
  manager_signed_at timestamptz,
  hr_id uuid references users(id),
  hr_signed_at timestamptz,

  -- Auditoría de edición (para quien tenga permiso vacations:edit)
  updated_by uuid references users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint vacation_dates_valid check (end_date >= start_date and return_date >= end_date)
);

create index if not exists idx_vacation_requests_user_year
  on vacation_requests (user_id, service_year);

create index if not exists idx_vacation_requests_status
  on vacation_requests (status);

create index if not exists idx_vacation_requests_created_at
  on vacation_requests (created_at desc);