-- Tabla del Parcial 3 (Plataformas Moviles 14780)
create table if not exists public.reportes (
  id           uuid primary key default gen_random_uuid(),
  created_at   timestamptz not null default now(),
  user_id      uuid references auth.users (id),
  categoria    text not null check (categoria in ('Obstaculo','Infraestructura','Otro')),
  descripcion  text not null,
  latitud      double precision not null,
  longitud     double precision not null,
  accel_x      double precision,
  accel_y      double precision,
  accel_z      double precision,
  temperatura_c double precision,
  humedad_pct   double precision,
  elevacion_m   double precision
);

alter table public.reportes enable row level security;

-- Lectura abierta a cualquiera (el mapa es publico) y escritura para usuarios autenticados.
create policy "leer reportes" on public.reportes for select using (true);
create policy "crear reporte propio" on public.reportes for insert
  with check (auth.uid() is null or auth.uid() = user_id);
