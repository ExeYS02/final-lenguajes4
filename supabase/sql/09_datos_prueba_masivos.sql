-- =====================================================================
-- 09_datos_prueba_masivos.sql
-- Script de carga de datos de prueba (idempotente):
--   1) 11 habitaciones nuevas (pisos 1 a 4, 4 categorías oficiales en ARS)
--   2) 5 usuarios normales (rol 'usuario', clave común: Cliente123!)
--      insertados en auth.users + auth.identities + public.perfiles
--   3) 12 reservas pasadas (10 finalizadas + 1 cancelada + 1 liberada)
--      distribuidas en los últimos 5 meses y últimos 30 días, con sus
--      servicios en public.reserva_servicios (cantidad = noches) y sus
--      pagos aprobados en public.pagos (efectivo, tarjeta, mercadopago).
--
-- NOTA: Todas las reservas son PASADAS (egreso <= hace 4 días), por lo
-- que no bloquean ninguna fecha actual ni futura para tus pruebas.
-- Ejecutar UNA sola vez, completo, en el SQL Editor de Supabase
-- (requiere haber ejecutado previamente los scripts 01 a 08).
-- =====================================================================

begin;

-- =====================================================================
-- 1. MÁS HABITACIONES (Pisos 1 a 4 · Tarifas en ARS)
-- =====================================================================
insert into public.habitaciones
  (numero, nombre, tipo, descripcion, capacidad, precio_noche, piso, estado, activa)
values
  ('103', 'Estándar Jardín',            'Habitación estándar', 'Vista al patio interno con luz natural, cama Queen y baño en mármol.',         2,  52000, 1, 'abierta',       true),
  ('104', 'Estándar Clásica',           'Habitación estándar', 'Diseño clásico y silencioso ideal para estadías ejecutivas.',                  2,  50000, 1, 'limpieza',      true),
  ('105', 'Superior Patio Interno',     'Habitación superior', 'Amplia habitación con escritorio ejecutivo y vista a jardines interiores.',     2,  85000, 1, 'abierta',       true),
  ('203', 'Superior Ejecutiva',         'Habitación superior', 'Equilibrio entre descanso y trabajo con camas Twin o Queen.',                  2,  88000, 2, 'abierta',       true),
  ('204', 'Superior Doble Balcón',      'Habitación superior', 'Balcón francés sobre galería interna, capacidad hasta 3 huéspedes.',           3,  95000, 2, 'mantenimiento', true),
  ('205', 'Suite Deluxe Corrientes',    'Suite deluxe',        'Sala de estar independiente, vestidor y vista a Av. Corrientes.',              2, 125000, 2, 'abierta',       true),
  ('301', 'Suite Deluxe Panorámica',    'Suite deluxe',        'Gran amplitud en piso alto con balcón privado y bar de cortesía.',             3, 135000, 3, 'abierta',       true),
  ('302', 'Suite Deluxe Terraza',       'Suite deluxe',        'Suite de esquina con terraza privada y bañera exenta.',                        2, 130000, 3, 'abierta',       true),
  ('303', 'Suite Presidencial Obelisco','Suite presidencial',  'Residencia insignia con salón formal, jacuzzi y vista directa al Obelisco.',   4, 240000, 3, 'abierta',       true),
  ('401', 'Suite Presidencial Penthouse','Suite presidencial', 'Penthouse en último piso con terraza panorámica privada y comedor.',           4, 260000, 4, 'abierta',       true),
  ('402', 'Suite Presidencial Heritage','Suite presidencial',  'Suite de colección con biblioteca privada y doble dormitorio.',                4, 250000, 4, 'cerrada',       true)
on conflict (numero) do nothing;

-- =====================================================================
-- 2. USUARIOS NORMALES DE PRUEBA (Clave para todos: Cliente123!)
--    Inserta en auth.users + auth.identities con tokens en '' (requerido
--    por GoTrue en Postgres 17) y deja que handle_new_user() cree el perfil.
-- =====================================================================
do $$
declare
  v_user record;
  v_uid uuid;
  v_pass_hash text := extensions.crypt('Cliente123!', extensions.gen_salt('bf'));
begin
  for v_user in
    select * from (values
      ('sofia.martinez@correo.com',  'Sofía',     'Martínez',  '+54 11 5510-2001', 'Argentina', 170),
      ('mateo.rodriguez@correo.com', 'Mateo',     'Rodríguez', '+598 99 412-330',  'Uruguay',   140),
      ('camila.silva@correo.com',    'Camila',    'Silva',     '+55 11 98412-5501','Brasil',    115),
      ('diego.salinas@correo.com',   'Diego',     'Salinas',   '+56 9 7420-8812',  'Chile',      85),
      ('valentina.lopez@correo.com', 'Valentina', 'López',     '+34 612 889-410',  'España',     55)
    ) as t(email, nombre, apellido, telefono, nacionalidad, dias_antiguedad)
  loop
    select id into v_uid
    from auth.users
    where lower(email) = lower(v_user.email)
    limit 1;

    if v_uid is null then
      v_uid := gen_random_uuid();

      insert into auth.users (
        instance_id,
        id,
        aud,
        role,
        email,
        encrypted_password,
        email_confirmed_at,
        last_sign_in_at,
        raw_app_meta_data,
        raw_user_meta_data,
        created_at,
        updated_at,
        confirmation_token,
        recovery_token,
        email_change_token_new,
        email_change,
        email_change_token_current,
        reauthentication_token,
        phone_change,
        phone_change_token
      )
      values (
        '00000000-0000-0000-0000-000000000000',
        v_uid,
        'authenticated',
        'authenticated',
        v_user.email,
        v_pass_hash,
        now() - make_interval(days => v_user.dias_antiguedad),
        now() - make_interval(days => greatest(1, v_user.dias_antiguedad - 5)),
        '{"provider":"email","providers":["email"]}'::jsonb,
        jsonb_build_object(
          'nombre', v_user.nombre,
          'apellido', v_user.apellido,
          'telefono', v_user.telefono,
          'nacionalidad', v_user.nacionalidad,
          'contrasena', 'Cliente123!'
        ),
        now() - make_interval(days => v_user.dias_antiguedad),
        now() - make_interval(days => v_user.dias_antiguedad),
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        ''
      );

      insert into auth.identities (
        id,
        user_id,
        identity_data,
        provider,
        provider_id,
        last_sign_in_at,
        created_at,
        updated_at
      )
      values (
        v_uid,
        v_uid,
        jsonb_build_object(
          'sub', v_uid::text,
          'email', v_user.email,
          'email_verified', true,
          'phone_verified', false
        ),
        'email',
        v_uid::text,
        now() - make_interval(days => v_user.dias_antiguedad),
        now() - make_interval(days => v_user.dias_antiguedad),
        now() - make_interval(days => v_user.dias_antiguedad)
      );

      -- Asegurar fecha de registro histórica y datos completos en public.perfiles
      update public.perfiles
      set
        nombre       = v_user.nombre,
        apellido     = v_user.apellido,
        telefono     = v_user.telefono,
        nacionalidad = v_user.nacionalidad,
        contrasena   = 'Cliente123!',
        rol          = 'usuario',
        activo       = true,
        created_at   = now() - make_interval(days => v_user.dias_antiguedad)
      where id = v_uid;
    end if;
  end loop;
end $$;

-- =====================================================================
-- 3. RESERVAS PASADAS + SERVICIOS + PAGOS APROBADOS
--    Deshabilitamos temporalmente SOLO el trigger reservas_preparar
--    (que bloquea fechas pasadas) dentro de esta transacción, manteniendo
--    activos reservas_asignar_codigo (HM-XXXX) y los triggers de servicios.
-- =====================================================================
alter table public.reservas disable trigger reservas_preparar;

do $$
declare
  v_item record;
  v_user_id uuid;
  v_hab_id uuid;
  v_precio_noche numeric(10,2);
  v_ingreso date;
  v_egreso date;
  v_noches int;
  v_reserva_id uuid;
  v_srv_name text;
  v_srv_id uuid;
  v_total_final numeric(10,2);
  v_operador_id uuid;
begin
  -- Operador de referencia para pagos presenciales (opcional si existe)
  select id into v_operador_id
  from public.perfiles
  where rol in ('operador', 'administrador')
  order by case when rol = 'operador' then 0 else 1 end
  limit 1;

  for v_item in
    select * from (values
      -- email, hab_num, dias_atras_ingreso, noches, huespedes, estado, metodo_pago, servicios[]
      ('sofia.martinez@correo.com',  '401', 150, 4, 3, 'finalizada', 'tarjeta',     array['Spa Holístico & Sauna', 'Transfer Privado']),
      ('mateo.rodriguez@correo.com', '301', 122, 3, 2, 'finalizada', 'mercadopago', array['Restaurante De Autor']),
      ('camila.silva@correo.com',    '203',  95, 4, 2, 'finalizada', 'efectivo',    array['Piscina Climatizada']),
      ('diego.salinas@correo.com',   '303',  64, 4, 4, 'finalizada', 'mercadopago', array['Spa Holístico & Sauna', 'Restaurante De Autor']),
      ('valentina.lopez@correo.com', '103',  52, 3, 2, 'finalizada', 'efectivo',    array[]::text[]),
      ('sofia.martinez@correo.com',  '205',  38, 3, 2, 'finalizada', 'tarjeta',     array['Transfer Privado']),
      -- Últimos 30 días (alimentan KPIs y gráficos del Dashboard en todos los períodos)
      ('diego.salinas@correo.com',   '401',  24, 4, 4, 'finalizada', 'mercadopago', array['Spa Holístico & Sauna', 'Piscina Climatizada']),
      ('camila.silva@correo.com',    '105',  18, 3, 2, 'finalizada', 'tarjeta',     array['Restaurante De Autor']),
      ('mateo.rodriguez@correo.com', '103',  16, 2, 2, 'cancelada',  null,          array[]::text[]),
      ('valentina.lopez@correo.com', '302',  12, 3, 2, 'finalizada', 'mercadopago', array['Spa Holístico & Sauna']),
      ('sofia.martinez@correo.com',  '203',  10, 2, 2, 'liberada',   null,          array[]::text[]),
      ('mateo.rodriguez@correo.com', '103',   7, 3, 2, 'finalizada', 'efectivo',    array['Piscina Climatizada'])
    ) as r(email, hab_num, dias_atras_ingreso, noches, huespedes, estado, metodo_pago, servicios)
  loop
    select id into v_user_id
    from public.perfiles
    where lower(email) = lower(v_item.email)
    limit 1;

    select id, precio_noche into v_hab_id, v_precio_noche
    from public.habitaciones
    where numero = v_item.hab_num
    limit 1;

    if v_user_id is null or v_hab_id is null then
      continue;
    end if;

    v_ingreso := current_date - v_item.dias_atras_ingreso;
    v_egreso  := v_ingreso + v_item.noches;
    v_noches  := v_item.noches;

    -- Evitar duplicados si el script se ejecuta más de una vez
    if exists (
      select 1
      from public.reservas
      where usuario_id = v_user_id
        and habitacion_id = v_hab_id
        and fecha_ingreso = v_ingreso
        and fecha_egreso = v_egreso
    ) then
      continue;
    end if;

    insert into public.reservas (
      usuario_id,
      habitacion_id,
      fecha_ingreso,
      fecha_egreso,
      cant_huespedes,
      estado,
      total_habitacion,
      total,
      liberada_por,
      fecha_liberacion,
      created_at
    )
    values (
      v_user_id,
      v_hab_id,
      v_ingreso,
      v_egreso,
      v_item.huespedes,
      v_item.estado::public.estado_reserva,
      v_precio_noche * v_noches,
      v_precio_noche * v_noches,
      case when v_item.estado = 'liberada' then v_operador_id else null end,
      case when v_item.estado = 'liberada' then (v_ingreso::timestamptz + interval '18 hours') else null end,
      (v_ingreso::timestamptz - interval '5 days')
    )
    returning id into v_reserva_id;

    -- Insertar servicios contratados (cantidad = noches => (precio_noche + servicios) * noches)
    foreach v_srv_name in array v_item.servicios loop
      select id into v_srv_id
      from public.servicios
      where lower(nombre) = lower(v_srv_name)
      limit 1;

      if v_srv_id is not null then
        insert into public.reserva_servicios (reserva_id, servicio_id, cantidad)
        values (v_reserva_id, v_srv_id, v_noches)
        on conflict (reserva_id, servicio_id) do nothing;
      end if;
    end loop;

    -- Leer el total definitivo ya recalculado por el trigger de reserva_servicios
    select total into v_total_final
    from public.reservas
    where id = v_reserva_id;

    -- Registrar el pago aprobado para las reservas finalizadas
    if v_item.metodo_pago is not null and v_total_final > 0 then
      insert into public.pagos (
        reserva_id,
        procesado_por,
        monto,
        moneda,
        metodo,
        estado,
        fecha_pago
      )
      values (
        v_reserva_id,
        case when v_item.metodo_pago in ('efectivo', 'tarjeta') then v_operador_id else null end,
        v_total_final,
        'ARS',
        v_item.metodo_pago,
        'aprobado',
        (v_ingreso::timestamptz + interval '14 hours')
      );
    end if;
  end loop;
end $$;

-- Re-habilitar inmediatamente la validación de fechas futuras
alter table public.reservas enable trigger reservas_preparar;

commit;

-- =====================================================================
-- VERIFICACIÓN RÁPIDA (se muestra al finalizar en el SQL Editor)
-- =====================================================================
select
  (select count(*) from public.habitaciones where activa = true) as habitaciones_activas,
  (select count(*) from public.perfiles where rol = 'usuario')   as usuarios_normales,
  (select count(*) from public.reservas)                         as reservas_totales,
  (select count(*) from public.pagos where estado = 'aprobado')  as pagos_aprobados;
