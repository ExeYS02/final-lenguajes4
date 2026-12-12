import { supabase } from './supabaseClient';

export const RESERVATION_STATUS_META = {
  pendiente: {
    label: 'Pendiente',
    badge: 'bg-surface-container-high text-on-surface',
  },
  confirmada: {
    label: 'Confirmada',
    badge: 'bg-primary text-on-primary',
  },
  finalizada: {
    label: 'Finalizada',
    badge: 'bg-secondary-container text-on-secondary-container',
  },
  cancelada: {
    label: 'Cancelada',
    badge: 'bg-error-container text-on-error-container',
  },
  liberada: {
    label: 'Liberada',
    badge: 'bg-secondary-fixed text-on-secondary-fixed',
  },
};

export const RESERVATION_STATUS_OPTIONS = Object.entries(
  RESERVATION_STATUS_META
).map(([value, meta]) => ({
  value,
  label: meta.label,
}));

const RESERVA_SELECT =
  'id, codigo, usuario_id, habitacion_id, fecha_ingreso, fecha_egreso, cant_huespedes, total, estado, created_at, habitaciones(id, numero, nombre, tipo, piso, precio_noche, estado), perfiles!usuario_id(id, nombre, apellido, email, telefono), pagos(id, monto, metodo, estado, fecha_pago)';

function toLocalISODate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getDateRangeBounds(range) {
  const now = new Date();
  const today = toLocalISODate(now);

  if (range === 'today') {
    return { from: today, to: today };
  }

  if (range === 'week') {
    const nextWeek = new Date(now);
    nextWeek.setDate(nextWeek.getDate() + 7);
    return { from: today, to: toLocalISODate(nextWeek) };
  }

  if (range === 'month') {
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return {
      from: toLocalISODate(startOfMonth),
      to: toLocalISODate(endOfMonth),
    };
  }

  return null;
}

/**
 * Consulta reservas en Supabase aplicando búsqueda por texto, estado y rango de fechas.
 */
export async function fetchReservas({
  busqueda = '',
  estado = 'all',
  rangoFechas = 'all',
} = {}) {
  let query = supabase
    .from('reservas')
    .select(RESERVA_SELECT)
    .order('fecha_ingreso', { ascending: true })
    .order('created_at', { ascending: false });

  if (estado !== 'all') {
    query = query.eq('estado', estado);
  }

  const bounds = getDateRangeBounds(rangoFechas);
  if (bounds) {
    query = query
      .lte('fecha_ingreso', bounds.to)
      .gte('fecha_egreso', bounds.from);
  }

  const sanitizedSearch = busqueda.trim().replace(/[,%()]/g, '');
  if (sanitizedSearch) {
    const [roomsRes, profilesRes] = await Promise.all([
      supabase
        .from('habitaciones')
        .select('id')
        .or(
          `numero.ilike.%${sanitizedSearch}%,nombre.ilike.%${sanitizedSearch}%,tipo.ilike.%${sanitizedSearch}%`
        ),
      supabase
        .from('perfiles')
        .select('id')
        .or(
          `nombre.ilike.%${sanitizedSearch}%,apellido.ilike.%${sanitizedSearch}%,email.ilike.%${sanitizedSearch}%`
        ),
    ]);

    const roomIds = (roomsRes.data ?? []).map((r) => r.id);
    const userIds = (profilesRes.data ?? []).map((p) => p.id);

    const orClauses = [`codigo.ilike.%${sanitizedSearch}%`];
    if (roomIds.length > 0) {
      orClauses.push(`habitacion_id.in.(${roomIds.join(',')})`);
    }
    if (userIds.length > 0) {
      orClauses.push(`usuario_id.in.(${userIds.join(',')})`);
    }

    query = query.or(orClauses.join(','));
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(error.message || 'No se pudieron consultar las reservas.');
  }

  return data ?? [];
}

/**
 * Calcula métricas globales de reservas y ocupación directamente desde la base de datos.
 */
export async function fetchMetricasReservas() {
  const today = toLocalISODate(new Date());

  const [reservasRes, habitacionesRes] = await Promise.all([
    supabase
      .from('reservas')
      .select('id, estado, fecha_ingreso, fecha_egreso'),
    supabase
      .from('habitaciones')
      .select('id, estado')
      .eq('activa', true),
  ]);

  if (reservasRes.error) {
    throw new Error(
      reservasRes.error.message || 'No se pudieron calcular las métricas.'
    );
  }

  const reservas = reservasRes.data ?? [];
  const habitaciones = habitacionesRes.data ?? [];

  const activas = reservas.filter(
    (r) => r.estado === 'pendiente' || r.estado === 'confirmada'
  );
  const checkinsHoy = reservas.filter(
    (r) =>
      r.fecha_ingreso === today &&
      (r.estado === 'pendiente' || r.estado === 'confirmada')
  );
  const checkinsPendientes = checkinsHoy.filter(
    (r) => r.estado === 'pendiente'
  ).length;
  const porLiberar = reservas.filter(
    (r) =>
      r.fecha_egreso <= today &&
      (r.estado === 'confirmada' || r.estado === 'pendiente')
  ).length;

  const ocupadas = habitaciones.filter((h) => h.estado === 'ocupada').length;
  const ocupacionPct =
    habitaciones.length > 0
      ? Math.round((ocupadas / habitaciones.length) * 100)
      : 0;

  return {
    activasCount: activas.length,
    ocupacionPct,
    checkinsHoyCount: checkinsHoy.length,
    checkinsPendientes,
    porLiberarCount: porLiberar,
  };
}

/**
 * Registra un pago aprobado en public.pagos y confirma la reserva si estaba pendiente.
 */
export async function registrarPagoReserva({ reservaId, monto, metodo }) {
  const { data: pago, error: pagoError } = await supabase
    .from('pagos')
    .insert({
      reserva_id: reservaId,
      monto,
      metodo,
      estado: 'aprobado',
    })
    .select('id, reserva_id, monto, metodo, estado, fecha_pago')
    .maybeSingle();

  if (pagoError) {
    throw new Error(pagoError.message || 'No se pudo registrar el pago.');
  }

  if (!pago) {
    throw new Error(
      'No tienes permisos o una sesión activa de operador para registrar pagos.'
    );
  }

  // Respaldo explícito por si el trigger de confirmación automática no está activo
  await supabase
    .from('reservas')
    .update({ estado: 'confirmada' })
    .eq('id', reservaId)
    .eq('estado', 'pendiente');

  return pago;
}

/**
 * Libera una reserva en public.reservas y deja la habitación disponible si corresponde.
 */
export async function liberarReserva({ reservaId, habitacionId }) {
  const { data: updated, error: reservaError } = await supabase
    .from('reservas')
    .update({ estado: 'liberada' })
    .eq('id', reservaId)
    .select('id, estado')
    .maybeSingle();

  if (reservaError) {
    throw new Error(
      reservaError.message || 'No se pudo liberar la reserva en la base de datos.'
    );
  }

  if (!updated) {
    throw new Error(
      'No tienes permisos o una sesión activa de operador para liberar reservas.'
    );
  }

  if (habitacionId) {
    await supabase
      .from('habitaciones')
      .update({ estado: 'abierta' })
      .eq('id', habitacionId)
      .eq('estado', 'ocupada');
  }

  return updated;
}
