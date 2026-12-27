-- ============================================================
-- Entrenador IA: cuentas, validación manual y datos privados
-- Pega TODO este archivo en Supabase → SQL Editor → Run
-- ============================================================

-- 1) Perfil de cada cuenta. "approved" lo cambias tú a mano.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

-- 2) Datos de la app de cada persona (un registro por cuenta)
create table if not exists public.app_data (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.app_data enable row level security;

-- Cada persona SOLO ve su propia fila. Nadie puede cambiar "approved" desde la app
-- (no hay política de update en profiles: solo tú, desde el panel de Supabase).
drop policy if exists "ver mi perfil" on public.profiles;
create policy "ver mi perfil" on public.profiles for select using (auth.uid() = id);

drop policy if exists "ver mis datos" on public.app_data;
create policy "ver mis datos" on public.app_data for select using (auth.uid() = user_id);

drop policy if exists "crear mis datos" on public.app_data;
create policy "crear mis datos" on public.app_data for insert
  with check (auth.uid() = user_id and exists (select 1 from public.profiles p where p.id = auth.uid() and p.approved));

drop policy if exists "cambiar mis datos" on public.app_data;
create policy "cambiar mis datos" on public.app_data for update
  using (auth.uid() = user_id and exists (select 1 from public.profiles p where p.id = auth.uid() and p.approved))
  with check (auth.uid() = user_id);

-- 3) Al registrarse alguien: se crea su perfil (sin aprobar) y se te avisa por correo
create extension if not exists pg_net with schema extensions;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email);

  -- Aviso por correo a través de la función "nueva-alta" (ver supabase/LEEME.md).
  -- Cambia TU-PROYECTO por el identificador de tu proyecto y TU-ANON-KEY por tu anon key.
  -- Si falla, el registro NO se bloquea.
  begin
    perform net.http_post(
      url := 'https://TU-PROYECTO.supabase.co/functions/v1/nueva-alta',
      headers := '{"Content-Type": "application/json", "Authorization": "Bearer TU-ANON-KEY"}'::jsonb,
      body := jsonb_build_object('email', new.email, 'user_id', new.id, 'created_at', now())
    );
  exception when others then
    null;
  end;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================
-- Para dar de alta a alguien (también puedes hacerlo marcando la casilla
-- "approved" en Table Editor → profiles):
--   update public.profiles set approved = true where email = 'correo@ejemplo.com';
-- Para quitar el acceso:
--   update public.profiles set approved = false where email = 'correo@ejemplo.com';
-- ============================================================
