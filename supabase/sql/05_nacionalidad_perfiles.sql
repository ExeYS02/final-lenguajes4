-- =====================================================================
-- 05_nacionalidad_perfiles.sql
-- Agrega el atributo "nacionalidad" (text) a public.perfiles y actualiza
-- public.handle_new_user() preservando "contrasena" (03_columna_contrasena.sql).
-- Ejecutar UNA sola vez en el SQL Editor de Supabase.
-- =====================================================================

-- 1. Nuevo atributo de texto en perfiles
alter table public.perfiles
  add column if not exists nacionalidad text;

-- 2. Actualizar el trigger de creación de perfil al registrarse
create or replace function public.handle_new_user() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.perfiles (
    id,
    email,
    nombre,
    apellido,
    telefono,
    nacionalidad,
    contrasena
  )
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'nombre', ''),
    coalesce(new.raw_user_meta_data->>'apellido', ''),
    new.raw_user_meta_data->>'telefono',
    new.raw_user_meta_data->>'nacionalidad',
    new.raw_user_meta_data->>'contrasena'
  );
  return new;
end;
$$;

-- Verificación opcional:
-- select email, nombre, apellido, nacionalidad, rol from public.perfiles;
