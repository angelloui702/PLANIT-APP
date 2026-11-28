-- PLANIT APP - Esquema PostgreSQL y Políticas RLS para Supabase
-- Ejecuta este script en el SQL Editor de tu proyecto Supabase (tmxocarhmphpkuvrdjih).

-- 1. Tabla de perfiles de usuario
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  alias text not null default '',
  avatar text not null default '🌱',
  biometric_enabled boolean not null default false,
  goal text not null check (goal in ('studies', 'work', 'wellness')),
  routine text not null check (routine in ('morning', 'afternoon', 'night')),
  focus_minutes_total integer not null default 0,
  focus_sessions_completed integer not null default 0,
  updated_at timestamptz not null default now()
);

-- 2. Tabla de tareas diarias
create table if not exists public.tasks (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  period text not null check (period in ('morning', 'afternoon', 'night')),
  priority text not null check (priority in ('alta', 'media', 'suave')),
  completed boolean not null default false,
  date_key text not null,
  duration_min integer not null default 25,
  category text not null default 'General',
  created_at timestamptz not null default now()
);

-- 3. Tabla de hábitos conscientes
create table if not exists public.habits (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  subtitle text not null default '',
  streak integer not null default 0,
  completed_dates text[] not null default '{}',
  target_days_per_week integer not null default 5,
  created_at timestamptz not null default now()
);

-- Índices para consultas rápidas por usuario y fecha
create index if not exists idx_tasks_user_date on public.tasks (user_id, date_key);
create index if not exists idx_habits_user on public.habits (user_id);

-- Habilitar Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.tasks enable row level security;
alter table public.habits enable row level security;

-- Políticas de seguridad: cada usuario solo accede a sus propios registros
drop policy if exists "Usuarios gestionan su propio perfil" on public.profiles;
create policy "Usuarios gestionan su propio perfil"
  on public.profiles
  for all
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "Usuarios gestionan sus propias tareas" on public.tasks;
create policy "Usuarios gestionan sus propias tareas"
  on public.tasks
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Usuarios gestionan sus propios habitos" on public.habits;
create policy "Usuarios gestionan sus propios habitos"
  on public.habits
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
