-- ReportaCampus — tabla `reportes` (Parcial 3, Desarrollo de Software para Plataformas Móviles)
-- Cómo aplicarlo: Supabase -> SQL Editor -> pegar todo este archivo -> Run.
-- Es idempotente: se puede correr más de una vez sin romper nada.

create table if not exists public.reportes (
  -- Identificación
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- Reporte
  categoria     text not null check (categoria in ('Obstáculo', 'Infraestructura', 'Otro')),
  descripcion   text not null check (char_length(trim(descripcion)) between 5 and 280),
  -- Ubicación
  latitud       double precision not null check (latitud between -90 and 90),
  longitud      double precision not null check (longitud between -180 and 180),
  -- Acelerómetro (m/s²)
  accel_x       double precision not null,
  accel_y       double precision not null,
  accel_z       double precision not null,
  -- Elevación (m s.n.m., Open-Meteo /v1/elevation)
  elevation     double precision not null,
  -- Clima (Open-Meteo /v1/forecast)
  temperatura_c double precision not null,
  humedad_pct   double precision not null check (humedad_pct between 0 and 100)
);

create index if not exists reportes_created_at_idx on public.reportes (created_at desc);

-- Seguridad a nivel de fila
alter table public.reportes enable row level security;

-- Cualquier usuario autenticado puede LEER todos los reportes (para verlos en el mapa)
drop policy if exists "reportes_leer_todos" on public.reportes;
create policy "reportes_leer_todos"
  on public.reportes for select
  to authenticated
  using (true);

-- Cada usuario solo puede INSERTAR reportes a su propio nombre (user_id = auth.uid())
drop policy if exists "reportes_insertar_propios" on public.reportes;
create policy "reportes_insertar_propios"
  on public.reportes for insert
  to authenticated
  with check (auth.uid() = user_id);

-- No creo políticas de update/delete: con RLS activo quedan prohibidos por defecto.

grant select, insert on public.reportes to authenticated;
