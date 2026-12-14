import { HOTEL_SERVICES } from '../constants/roomsCatalog';
import { supabase } from './supabaseClient';

const OFFICIAL_SERVICE_ORDER = HOTEL_SERVICES.map((s) => s.name.toLowerCase());

function calculateNights(fechaIngreso, fechaEgreso) {
  const start = new Date(`${fechaIngreso}T00:00:00`);
  const end = new Date(`${fechaEgreso}T00:00:00`);
  const diff = Math.round((end - start) / 86400000);
  return diff > 0 ? diff : 1;
}

/**
 * Actualiza los datos editables del huésped autenticado en public.perfiles.
 */
export async function actualizarPerfilUsuario({
  userId,
  nombre,
  apellido,
  telefono,
  nacionalidad,
}) {
  if (!userId) {
    throw new Error('No se encontró una sesión activa.');
  }

  const payload = {
    nombre: String(nombre || '').trim(),
    apellido: String(apellido || '').trim(),
    telefono: String(telefono || '').trim() || null,
    nacionalidad: String(nacionalidad || '').trim() || null,
  };

  const { data, error } = await supabase
    .from('perfiles')
    .update(payload)
    .eq('id', userId)
    .select(
      'id, nombre, apellido, email, telefono, nacionalidad, rol, activo, created_at'
    )
    .maybeSingle();

  if (error?.code === '42703') {
    const fallback = await supabase
      .from('perfiles')
      .update({
        nombre: payload.nombre,
        apellido: payload.apellido,
        telefono: payload.telefono,
      })
      .eq('id', userId)
      .select('id, nombre, apellido, email, telefono, rol, activo, created_at')
      .maybeSingle();

    if (fallback.error) {
      throw new Error(
        'No se pudieron guardar los cambios en su ficha personal.'
      );
    }
    return fallback.data;
  }

  if (error || !data) {
    throw new Error(
      error?.message ||
        'No se pudieron guardar los cambios en su ficha personal.'
    );
  }

  return data;
}

/**
 * Obtiene el catálogo de servicios desde public.servicios con su precio diario en ARS.
 * Ordena priorizando los 4 servicios oficiales de Hotel Mortadela.
 */
export async function fetchServiciosDisponibles() {
  const { data, error } = await supabase
    .from('servicios')
    .select('id, nombre, descripcion, icono, precio')
    .order('nombre', { ascending: true });

  if (error) {
    throw new Error(
      error.message || 'No se pudieron consultar los servicios del hotel.'
    );
  }

  const rows = (data ?? []).map((row) => ({
    id: row.id,
    nombre: row.nombre,
    descripcion: row.descripcion || '',
    icono: row.icono || 'sparkles',
    precio: Number(row.precio ?? 0),
  }));

  rows.sort((a, b) => {
    const idxA = OFFICIAL_SERVICE_ORDER.indexOf(a.nombre.toLowerCase());
    const idxB = OFFICIAL_SERVICE_ORDER.indexOf(b.nombre.toLowerCase());
    const rankA = idxA === -1 ? 999 : idxA;
    const rankB = idxB === -1 ? 999 : idxB;
    if (rankA !== rankB) return rankA - rankB;
    return a.nombre.localeCompare(b.nombre, 'es');
  });

  return rows;
}

/**
 * Consulta disponibilidad del tipo elegido + otros tipos alternativos que cumplen
 * fechas y cantidad de personas, mediante la RPC public.buscar_opciones_reserva.
 */
export async function buscarOpcionesReserva({
  tipo,
  fechaIngreso,
  fechaEgreso,
  cantHuespedes,
}) {
  if (!tipo || !fechaIngreso || !fechaEgreso) {
    throw new Error(
      'Complete las fechas de ingreso, egreso y el tipo de habitación.'
    );
  }

  if (fechaEgreso <= fechaIngreso) {
    throw new Error(
      'La fecha de egreso debe ser posterior a la fecha de ingreso.'
    );
  }

  const huespedes = Number(cantHuespedes);
  if (!Number.isInteger(huespedes) || huespedes < 1) {
    throw new Error('Ingrese una cantidad válida de personas (mínimo 1).');
  }

  const { data, error } = await supabase.rpc('buscar_opciones_reserva', {
    p_tipo: tipo,
    p_ingreso: fechaIngreso,
    p_egreso: fechaEgreso,
    p_huespedes: huespedes,
  });

  if (error) {
    if (
      error.code === 'PGRST202' ||
      error.message?.includes('buscar_opciones_reserva')
    ) {
      throw new Error(
        'Falta ejecutar el script supabase/sql/08_servicios_oficiales_y_rpc_reserva.sql en el SQL Editor de Supabase.'
      );
    }
    throw new Error(
      error.message || 'No se pudo consultar la disponibilidad en este momento.'
    );
  }

  const opciones = (data ?? []).map((row) => ({
    tipo: row.tipo,
    esPrincipal: Boolean(row.es_principal),
    cantidadDisponible: Number(row.cantidad_disponible ?? 0),
    habitacionSugeridaId: row.habitacion_sugerida_id,
    habitacionNumero: row.habitacion_numero,
    habitacionPiso: Number(row.habitacion_piso ?? 1),
    habitacionNombre: row.habitacion_nombre || row.tipo,
    capacidadMaxima: Number(row.capacidad_maxima ?? huespedes),
    precioNoche: Number(row.precio_noche ?? 0),
    noches: Number(row.noches ?? calculateNights(fechaIngreso, fechaEgreso)),
    totalHabitacion: Number(row.total_habitacion ?? 0),
  }));

  const principal = opciones.find((item) => item.esPrincipal) || null;
  const recomendaciones = opciones.filter((item) => !item.esPrincipal);

  return {
    principal,
    recomendaciones,
    noches: calculateNights(fechaIngreso, fechaEgreso),
  };
}

/**
 * Crea una reserva en estado 'pendiente' e inserta los servicios elegidos en
 * public.reserva_servicios con cantidad = noches para cumplir la fórmula:
 *   total = (precio_noche + suma_servicios) * noches
 * mediante los triggers de 05_precio_servicios.sql.
 */
export async function crearReservaConServicios({
  userId,
  habitacionId,
  fechaIngreso,
  fechaEgreso,
  cantHuespedes,
  serviciosSeleccionados = [],
}) {
  if (!userId || !habitacionId) {
    throw new Error('Faltan datos para registrar la reserva.');
  }

  const noches = calculateNights(fechaIngreso, fechaEgreso);

  // 1. Crear la reserva base (estado 'pendiente')
  const { data: reservaBase, error: insertReservaError } = await supabase
    .from('reservas')
    .insert({
      usuario_id: userId,
      habitacion_id: habitacionId,
      fecha_ingreso: fechaIngreso,
      fecha_egreso: fechaEgreso,
      cant_huespedes: Number(cantHuespedes),
      estado: 'pendiente',
    })
    .select('id, codigo')
    .single();

  if (insertReservaError) {
    if (insertReservaError.code === '23P01') {
      throw new Error(
        'La habitación acaba de ser reservada en esas fechas. Consulte nuevamente para ver otras opciones disponibles.'
      );
    }
    throw new Error(
      insertReservaError.message ||
        'No se pudo registrar su reserva en la base de datos.'
    );
  }

  // 2. Insertar servicios seleccionados con cantidad = noches (cobro diario)
  const validServices = serviciosSeleccionados.filter((srv) => srv?.id);
  if (validServices.length > 0) {
    const rowsToInsert = validServices.map((srv) => ({
      reserva_id: reservaBase.id,
      servicio_id: srv.id,
      cantidad: noches,
    }));

    const { error: insertServiciosError } = await supabase
      .from('reserva_servicios')
      .insert(rowsToInsert);

    if (insertServiciosError) {
      // Rollback seguro: cancelar la reserva pendiente para no dejarla incompleta
      await supabase
        .from('reservas')
        .update({ estado: 'cancelada' })
        .eq('id', reservaBase.id)
        .eq('estado', 'pendiente');

      throw new Error(
        'No se pudieron asociar los servicios seleccionados a la reserva. Verifique que los scripts 04_reserva_servicios.sql, 05_precio_servicios.sql y 08_servicios_oficiales_y_rpc_reserva.sql estén aplicados.'
      );
    }
  }

  // 3. Leer el detalle definitivo recalculado por los triggers (total = total_habitacion + servicios)
  const { data: reservaFinal, error: readFinalError } = await supabase
    .from('reservas')
    .select(
      'id, codigo, fecha_ingreso, fecha_egreso, cant_huespedes, total_habitacion, total, estado, habitaciones(numero, piso, tipo, nombre), reserva_servicios(cantidad, precio_unitario, servicios(id, nombre))'
    )
    .eq('id', reservaBase.id)
    .single();

  if (readFinalError || !reservaFinal) {
    throw new Error(
      'La reserva fue creada, pero no pudimos recuperar su resumen final.'
    );
  }

  const hab = Array.isArray(reservaFinal.habitaciones)
    ? reservaFinal.habitaciones[0]
    : reservaFinal.habitaciones;

  const serviciosDetalle = (reservaFinal.reserva_servicios ?? []).map((rs) => {
    const srv = Array.isArray(rs.servicios) ? rs.servicios[0] : rs.servicios;
    return {
      id: srv?.id,
      nombre: srv?.nombre || 'Servicio adicional',
      cantidad: Number(rs.cantidad ?? noches),
      precioUnitario: Number(rs.precio_unitario ?? 0),
      subtotal: Number(rs.cantidad ?? noches) * Number(rs.precio_unitario ?? 0),
    };
  });

  return {
    id: reservaFinal.id,
    codigo: reservaFinal.codigo,
    estado: reservaFinal.estado,
    fechaIngreso: reservaFinal.fecha_ingreso,
    fechaEgreso: reservaFinal.fecha_egreso,
    noches,
    cantHuespedes: Number(reservaFinal.cant_huespedes ?? cantHuespedes),
    totalHabitacion: Number(
      reservaFinal.total_habitacion ?? reservaFinal.total ?? 0
    ),
    total: Number(reservaFinal.total ?? 0),
    habitacionNumero: hab?.numero || '—',
    habitacionPiso: Number(hab?.piso ?? 1),
    habitacionTipo: hab?.tipo || 'Habitación',
    habitacionNombre: hab?.nombre || '',
    servicios: serviciosDetalle,
  };
}

/**
 * Invoca la Edge Function crear-preferencia-mp para obtener la URL oficial
 * de Checkout Pro de Mercado Pago.
 */
export async function iniciarPagoMercadoPago({
  reservaId,
  returnPath = '/usuario/reservar',
}) {
  const { data, error } = await supabase.functions.invoke(
    'crear-preferencia-mp',
    {
      body: { reservaId, returnPath },
    }
  );

  if (error) {
    let detailedMessage =
      'No se pudo conectar con la función de Mercado Pago. Verifique que crear-preferencia-mp esté desplegada y tenga configurado el secreto MP_ACCESS_TOKEN.';
    try {
      if (error.context && typeof error.context.json === 'function') {
        const errBody = await error.context.json();
        if (errBody?.error) {
          detailedMessage = errBody.error;
        }
      }
    } catch {
      // Mantener mensaje por defecto
    }
    throw new Error(detailedMessage);
  }

  if (data?.error) {
    throw new Error(data.error);
  }

  const checkoutUrl = data?.is_sandbox
    ? data?.sandbox_init_point || data?.init_point
    : data?.init_point || data?.sandbox_init_point;

  if (!checkoutUrl) {
    throw new Error(
      'Mercado Pago no devolvió un enlace de pago válido. Intente nuevamente.'
    );
  }

  return {
    checkoutUrl,
    preferenceId: data.preference_id,
    isSandbox: Boolean(data.is_sandbox),
  };
}

/**
 * Lista las reservas propias del usuario autenticado (resumen ligero para selectores).
 */
export async function fetchMisReservasResumen(userId) {
  if (!userId) return [];

  const { data, error } = await supabase
    .from('reservas')
    .select(
      'id, codigo, fecha_ingreso, fecha_egreso, estado, total, habitaciones(numero, piso, tipo)'
    )
    .eq('usuario_id', userId)
    .order('created_at', { ascending: false })
    .limit(20);

  if (error) {
    throw new Error(
      error.message || 'No pudimos consultar sus reservas registradas.'
    );
  }

  return (data ?? []).map((row) => {
    const hab = Array.isArray(row.habitaciones)
      ? row.habitaciones[0]
      : row.habitaciones;
    return {
      id: row.id,
      codigo: row.codigo,
      fechaIngreso: row.fecha_ingreso,
      fechaEgreso: row.fecha_egreso,
      estado: row.estado,
      total: Number(row.total ?? 0),
      habitacionNumero: hab?.numero || '—',
      habitacionPiso: Number(hab?.piso ?? 1),
      habitacionTipo: hab?.tipo || 'Habitación',
    };
  });
}

/**
 * Lista las reservas propias del huésped con desglose completo de habitación,
 * servicios contratados (reserva_servicios) y pagos registrados (pagos).
 */
export async function fetchMisReservasDetalladas(userId) {
  if (!userId) return [];

  const { data, error } = await supabase
    .from('reservas')
    .select(
      'id, codigo, fecha_ingreso, fecha_egreso, cant_huespedes, total_habitacion, total, estado, created_at, habitaciones(numero, piso, tipo, nombre), reserva_servicios(cantidad, precio_unitario, servicios(id, nombre)), pagos(id, monto, metodo, estado, fecha_pago)'
    )
    .eq('usuario_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(
      error.message || 'No pudimos cargar el historial de sus reservas.'
    );
  }

  return (data ?? []).map((row) => {
    const hab = Array.isArray(row.habitaciones)
      ? row.habitaciones[0]
      : row.habitaciones;
    const noches = calculateNights(row.fecha_ingreso, row.fecha_egreso);
    const total = Number(row.total ?? 0);
    const totalHabitacion = Number(row.total_habitacion ?? total);

    const servicios = (row.reserva_servicios ?? []).map((rs) => {
      const srv = Array.isArray(rs.servicios) ? rs.servicios[0] : rs.servicios;
      const cantidad = Number(rs.cantidad ?? noches);
      const precioUnitario = Number(rs.precio_unitario ?? 0);
      return {
        id: srv?.id || `${row.id}-${srv?.nombre || 'srv'}`,
        nombre: srv?.nombre || 'Servicio adicional',
        cantidad,
        precioUnitario,
        subtotal: cantidad * precioUnitario,
      };
    });

    const pagos = [...(row.pagos ?? [])].sort(
      (a, b) => new Date(b.fecha_pago) - new Date(a.fecha_pago)
    );
    const totalAbonado = pagos
      .filter((p) => p.estado === 'aprobado')
      .reduce((acc, p) => acc + Number(p.monto || 0), 0);

    return {
      id: row.id,
      codigo: row.codigo,
      estado: row.estado,
      fechaIngreso: row.fecha_ingreso,
      fechaEgreso: row.fecha_egreso,
      noches,
      cantHuespedes: Number(row.cant_huespedes ?? 1),
      totalHabitacion,
      total,
      totalAbonado,
      saldoPendiente: Math.max(0, total - totalAbonado),
      createdAt: row.created_at,
      habitacionNumero: hab?.numero || '—',
      habitacionPiso: Number(hab?.piso ?? 1),
      habitacionTipo: hab?.tipo || 'Habitación',
      habitacionNombre: hab?.nombre || '',
      servicios,
      pagos,
    };
  });
}

/**
 * Cancela una reserva propia en estado 'pendiente' (habilitado por RLS res_cancelar_propia).
 */
export async function cancelarReservaPropia({ reservaId, userId }) {
  if (!reservaId || !userId) {
    throw new Error('Faltan datos para cancelar la reserva.');
  }

  const { data, error } = await supabase
    .from('reservas')
    .update({ estado: 'cancelada' })
    .eq('id', reservaId)
    .eq('usuario_id', userId)
    .eq('estado', 'pendiente')
    .select('id, estado')
    .maybeSingle();

  if (error) {
    throw new Error(
      error.message || 'No pudimos cancelar la reserva en este momento.'
    );
  }

  if (!data) {
    throw new Error(
      'Solo es posible cancelar reservas propias que aún se encuentren pendientes.'
    );
  }

  return data;
}

/**
 * Lista todas las consultas realizadas por el usuario autenticado junto con su
 * estado y las respuestas registradas por el equipo del hotel.
 */
export async function fetchMisConsultas(userId) {
  if (!userId) return [];

  const { data, error } = await supabase
    .from('consultas')
    .select(
      'id, reserva_id, asunto, mensaje, estado, created_at, reservas(codigo), respuestas_consulta(id, mensaje, fecha_envio, enviado_por_correo)'
    )
    .eq('usuario_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(
      error.message || 'No pudimos cargar el historial de sus consultas.'
    );
  }

  return (data ?? []).map((row) => {
    const resRel = Array.isArray(row.reservas) ? row.reservas[0] : row.reservas;
    const respuestas = [...(row.respuestas_consulta ?? [])]
      .sort((a, b) => new Date(a.fecha_envio) - new Date(b.fecha_envio))
      .map((resp) => ({
        id: resp.id,
        mensaje: resp.mensaje,
        fechaEnvio: resp.fecha_envio,
        enviadoPorCorreo: Boolean(resp.enviado_por_correo),
      }));

    return {
      id: row.id,
      reservaCodigo: resRel?.codigo || null,
      asunto: row.asunto,
      mensaje: row.mensaje,
      estado: row.estado,
      createdAt: row.created_at,
      respuestas,
    };
  });
}

/**
 * Envía una consulta autenticada desde /usuario/consulta guardándola en public.consultas
 * con usuario_id y reserva_id opcional, e intenta notificar vía Edge Function enviar-consulta.
 */
export async function enviarConsultaUsuario({
  userId,
  reservaId = null,
  nombre,
  email,
  asunto,
  mensaje,
}) {
  const cleanNombre = String(nombre || '').trim();
  const cleanEmail = String(email || '').trim();
  const cleanAsunto = String(asunto || '').trim();
  const cleanMensaje = String(mensaje || '').trim();

  if (!userId || !cleanNombre || !cleanEmail || !cleanAsunto || !cleanMensaje) {
    throw new Error('Complete todos los campos antes de enviar su consulta.');
  }

  const { error: insertError } = await supabase.from('consultas').insert({
    usuario_id: userId,
    reserva_id: reservaId || null,
    nombre: cleanNombre,
    email: cleanEmail,
    asunto: cleanAsunto,
    mensaje: cleanMensaje,
    estado: 'pendiente',
  });

  if (insertError) {
    throw new Error(
      insertError.message || 'No se pudo registrar su consulta en el sistema.'
    );
  }

  try {
    await supabase.functions.invoke('enviar-consulta', {
      body: {
        nombre: cleanNombre,
        email: cleanEmail,
        asunto: cleanAsunto,
        mensaje: cleanMensaje,
      },
    });
  } catch {
    // Si la Edge Function opcional no está desplegada, la consulta ya quedó en public.consultas
  }

  return { ok: true };
}
