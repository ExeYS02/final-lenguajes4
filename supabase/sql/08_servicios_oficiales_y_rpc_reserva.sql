-- =====================================================================
-- 08_servicios_oficiales_y_rpc_reserva.sql
-- Ejecutar DESPUÉS de 04_reserva_servicios.sql y 05_precio_servicios.sql.
-- 1) Sincroniza los 4 servicios oficiales de Hotel Mortadela con sus
--    precios diarios en ARS y limpia los 5 servicios viejos de prueba
--    (solo si no están referenciados en ninguna reserva).
-- 2) Crea la RPC segura public.buscar_opciones_reserva(...) para que el
--    huésped consulte disponibilidad principal y recomendaciones de otros
--    tipos compatibles sin exponer reservas ajenas (RLS).
-- Ejecutar UNA sola vez en el SQL Editor de Supabase.
-- =====================================================================

-- 1. Cargar / actualizar los 4 servicios oficiales (cobro diario en ARS)
insert into public.servicios (nombre, descripcion, icono, precio)
values
  (
    'Spa Holístico & Sauna',
    'Terapias relajantes con aceites esenciales botánicos, circuito de aguas termales y sauna finlandés seco.',
    'sparkles',
    25000
  ),
  (
    'Restaurante De Autor',
    'Menú degustación estacional con ingredientes orgánicos y maridaje curado por nuestro sommelier en jefe.',
    'utensils',
    30000
  ),
  (
    'Piscina Climatizada',
    'Espacio semicubierto abierto todo el año con tumbonas reclinables, bar acuático y vista al cielo nocturno.',
    'waves',
    12000
  ),
  (
    'Transfer Privado',
    'Recepción y traslados privados desde y hacia el aeropuerto en vehículos ejecutivos con comodidades de lujo.',
    'car',
    20000
  )
on conflict (nombre) do update
set
  descripcion = excluded.descripcion,
  icono       = excluded.icono,
  precio      = excluded.precio;

-- 2. Limpiar servicios de prueba anteriores si no están en uso en ninguna reserva
delete from public.servicios s
where s.nombre in ('Wi-Fi', 'Desayuno', 'Pileta', 'Aire acondicionado', 'Estacionamiento')
  and not exists (
    select 1
    from public.reserva_servicios rs
    where rs.servicio_id = s.id
  );

-- 3. RPC segura para consultar disponibilidad principal + tipos alternativos compatibles
create or replace function public.buscar_opciones_reserva(
  p_tipo text,
  p_ingreso date,
  p_egreso date,
  p_huespedes integer
)
returns table (
  tipo text,
  es_principal boolean,
  cantidad_disponible integer,
  habitacion_sugerida_id uuid,
  habitacion_numero text,
  habitacion_piso integer,
  habitacion_nombre text,
  capacidad_maxima integer,
  precio_noche numeric,
  noches integer,
  total_habitacion numeric
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_noches integer;
  v_tipo_norm text := lower(trim(coalesce(p_tipo, '')));
begin
  if p_ingreso is null or p_egreso is null or p_egreso <= p_ingreso then
    raise exception 'La fecha de egreso debe ser posterior a la fecha de ingreso.';
  end if;

  if p_ingreso < (now() at time zone 'America/Argentina/Buenos_Aires')::date then
    raise exception 'La fecha de ingreso no puede ser anterior a hoy.';
  end if;

  if p_huespedes is null or p_huespedes < 1 then
    raise exception 'La cantidad de personas debe ser al menos 1.';
  end if;

  v_noches := (p_egreso - p_ingreso)::integer;

  return query
  with libres as (
    select
      h.id,
      h.tipo,
      h.numero,
      h.piso::integer as piso,
      h.nombre,
      h.capacidad::integer as capacidad,
      h.precio_noche,
      row_number() over (
        partition by h.tipo
        order by h.precio_noche asc, h.piso asc, h.numero asc
      ) as rn,
      count(*) over (partition by h.tipo)::integer as cant_tipo,
      max(h.capacidad) over (partition by h.tipo)::integer as max_cap_tipo
    from public.habitaciones h
    where h.activa = true
      and h.estado not in ('cerrada', 'limpieza', 'mantenimiento')
      and h.capacidad >= p_huespedes
      and not exists (
        select 1
        from public.reservas r
        where r.habitacion_id = h.id
          and r.estado in ('pendiente', 'confirmada')
          and daterange(r.fecha_ingreso, r.fecha_egreso, '[)')
              && daterange(p_ingreso, p_egreso, '[)')
      )
  )
  select
    l.tipo,
    (lower(trim(l.tipo)) = v_tipo_norm) as es_principal,
    l.cant_tipo as cantidad_disponible,
    l.id as habitacion_sugerida_id,
    l.numero as habitacion_numero,
    l.piso as habitacion_piso,
    l.nombre as habitacion_nombre,
    l.max_cap_tipo as capacidad_maxima,
    l.precio_noche,
    v_noches as noches,
    (l.precio_noche * v_noches) as total_habitacion
  from libres l
  where l.rn = 1
  order by
    (lower(trim(l.tipo)) = v_tipo_norm) desc,
    l.precio_noche asc;
end;
$$;

grant execute on function public.buscar_opciones_reserva(text, date, date, integer)
  to authenticated;

-- Verificación opcional:
-- select id, nombre, precio, icono from public.servicios order by nombre;
