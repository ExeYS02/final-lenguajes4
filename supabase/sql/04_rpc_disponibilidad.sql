-- =====================================================================
-- 04_rpc_disponibilidad.sql
-- Función pública y segura para consultar disponibilidad por tipo de
-- habitación y rango de fechas desde la pantalla Home (rol anon o
-- authenticated) sin exponer registros privados de public.reservas.
-- Ejecutar UNA sola vez en el SQL Editor de Supabase.
-- =====================================================================

create or replace function public.consultar_disponibilidad(
  p_tipo text,
  p_ingreso date,
  p_egreso date
)
returns table (
  disponible boolean,
  cantidad_disponible integer,
  precio_minimo numeric,
  capacidad_maxima integer
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
  v_min_price numeric;
  v_max_cap integer;
begin
  if p_ingreso is null or p_egreso is null or p_egreso <= p_ingreso then
    raise exception 'El rango de fechas no es válido (el egreso debe ser posterior al ingreso).';
  end if;

  if p_ingreso < (now() at time zone 'America/Argentina/Buenos_Aires')::date then
    raise exception 'La fecha de ingreso no puede ser anterior a hoy.';
  end if;

  select
    count(*)::integer,
    min(h.precio_noche),
    max(h.capacidad)::integer
  into v_count, v_min_price, v_max_cap
  from public.habitaciones h
  where h.activa = true
    and lower(h.tipo) = lower(trim(p_tipo))
    and h.estado not in ('cerrada', 'limpieza', 'mantenimiento')
    and not exists (
      select 1
      from public.reservas r
      where r.habitacion_id = h.id
        and r.estado in ('pendiente', 'confirmada')
        and daterange(r.fecha_ingreso, r.fecha_egreso, '[)')
            && daterange(p_ingreso, p_egreso, '[)')
    );

  return query
  select
    coalesce(v_count, 0) > 0,
    coalesce(v_count, 0),
    v_min_price,
    v_max_cap;
end;
$$;

grant execute on function public.consultar_disponibilidad(text, date, date)
  to anon, authenticated;
