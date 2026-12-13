-- =====================================================================
-- 06_rpc_login_publico.sql
-- Funciones RPC públicas y seguras para la pantalla /login (anon / authenticated):
--   1) public.localizar_reserva(p_codigo, p_apellido):
--      Consulta rápida por Código de Reserva + Apellido del titular sin
--      exponer filas privadas de public.reservas ni public.perfiles.
--   2) public.verificar_correo_registrado(p_email):
--      Verifica si un correo corresponde a un perfil activo antes de
--      emitir el código OTP de recuperación de contraseña.
-- Ejecutar UNA sola vez en el SQL Editor de Supabase.
-- =====================================================================

-- 1. Consulta rápida de reserva por Código + Apellido
create or replace function public.localizar_reserva(
  p_codigo text,
  p_apellido text
)
returns table (
  codigo text,
  estado public.estado_reserva,
  fecha_ingreso date,
  fecha_egreso date,
  noches integer,
  cant_huespedes integer,
  total numeric,
  total_abonado numeric,
  huesped_nombre text,
  habitacion_numero text,
  habitacion_piso integer,
  habitacion_nombre text,
  habitacion_tipo text
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_codigo text := upper(trim(coalesce(p_codigo, '')));
  v_apellido text := translate(
    lower(trim(coalesce(p_apellido, ''))),
    'áéíóúüñÁÉÍÓÚÜÑ',
    'aeiouunaeiouun'
  );
begin
  if v_codigo = '' or v_apellido = '' then
    return;
  end if;

  return query
  select
    r.codigo,
    r.estado,
    r.fecha_ingreso,
    r.fecha_egreso,
    (r.fecha_egreso - r.fecha_ingreso)::integer as noches,
    r.cant_huespedes::integer,
    r.total,
    coalesce(
      (
        select sum(pg.monto)
        from public.pagos pg
        where pg.reserva_id = r.id
          and pg.estado = 'aprobado'
      ),
      0
    ) as total_abonado,
    trim(concat_ws(' ', nullif(trim(p.nombre), ''), nullif(trim(p.apellido), ''))) as huesped_nombre,
    h.numero as habitacion_numero,
    h.piso::integer as habitacion_piso,
    h.nombre as habitacion_nombre,
    h.tipo as habitacion_tipo
  from public.reservas r
  join public.perfiles p on p.id = r.usuario_id
  join public.habitaciones h on h.id = r.habitacion_id
  where upper(trim(r.codigo)) = v_codigo
    and translate(
      lower(trim(coalesce(p.apellido, ''))),
      'áéíóúüñÁÉÍÓÚÜÑ',
      'aeiouunaeiouun'
    ) = v_apellido
  limit 1;
end;
$$;

grant execute on function public.localizar_reserva(text, text)
  to anon, authenticated;

-- 2. Verificación de correo activo para recuperación de contraseña (OTP)
create or replace function public.verificar_correo_registrado(
  p_email text
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.perfiles p
    where lower(trim(p.email)) = lower(trim(coalesce(p_email, '')))
      and p.activo = true
  );
$$;

grant execute on function public.verificar_correo_registrado(text)
  to anon, authenticated;
