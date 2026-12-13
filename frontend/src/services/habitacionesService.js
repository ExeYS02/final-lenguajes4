import { supabase } from './supabaseClient';

export const ROOM_STATUS_META = {
  abierta: {
    label: 'Disponible',
    controlLabel: 'Abierta',
    dot: 'bg-secondary-container border border-secondary/50',
    badge: 'bg-secondary-container text-on-secondary-container',
    controlBadge: 'bg-surface-container-low text-primary border border-primary/15',
  },
  ocupada: {
    label: 'Ocupada',
    controlLabel: 'Ocupada',
    dot: 'bg-primary',
    badge: 'bg-primary text-on-primary',
    controlBadge: 'bg-primary text-on-primary',
  },
  limpieza: {
    label: 'Limpieza',
    controlLabel: 'Cerrada / Limpieza',
    dot: 'bg-tertiary-fixed border border-on-tertiary-fixed-variant/50',
    badge: 'bg-tertiary-fixed text-on-tertiary-fixed-variant',
    controlBadge: 'bg-secondary-container text-on-secondary-fixed',
  },
  mantenimiento: {
    label: 'Mantenimiento',
    controlLabel: 'Cerrada / Mantenimiento',
    dot: 'bg-error-container border border-error/50',
    badge: 'bg-error-container text-on-error-container',
    controlBadge: 'bg-error-container text-on-error-container',
  },
  cerrada: {
    label: 'Cerrada',
    controlLabel: 'Cerrada',
    dot: 'bg-outline border border-on-surface-variant/40',
    badge: 'bg-surface-container-high text-on-surface-variant',
    controlBadge: 'bg-primary text-on-primary',
  },
};

export const ROOM_STATUS_OPTIONS = Object.entries(ROOM_STATUS_META).map(
  ([value, meta]) => ({
    value,
    label: meta.label,
    controlLabel: meta.controlLabel,
  })
);

const HABITACION_COLUMNS =
  'id, numero, nombre, tipo, descripcion, capacidad, precio_noche, piso, estado, activa, created_at';

/**
 * Consulta habitaciones activas en Supabase aplicando los filtros seleccionados.
 */
export async function fetchHabitaciones({
  piso = 'all',
  estado = 'all',
  tipo = 'all',
  busqueda = '',
} = {}) {
  let query = supabase
    .from('habitaciones')
    .select(HABITACION_COLUMNS)
    .eq('activa', true)
    .order('piso', { ascending: true })
    .order('numero', { ascending: true });

  if (piso !== 'all') {
    query = query.eq('piso', Number(piso));
  }

  if (estado !== 'all') {
    query = query.eq('estado', estado);
  }

  if (tipo !== 'all') {
    query = query.eq('tipo', tipo);
  }

  const sanitizedSearch = busqueda.trim().replace(/[,%()]/g, '');
  if (sanitizedSearch) {
    query = query.or(
      `numero.ilike.%${sanitizedSearch}%,nombre.ilike.%${sanitizedSearch}%,tipo.ilike.%${sanitizedSearch}%,descripcion.ilike.%${sanitizedSearch}%`
    );
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(error.message || 'No se pudieron consultar las habitaciones.');
  }

  return data ?? [];
}

/**
 * Obtiene los valores únicos de pisos y tipos disponibles en la base de datos.
 */
export async function fetchFiltrosHabitaciones() {
  const { data, error } = await supabase
    .from('habitaciones')
    .select('piso, tipo')
    .eq('activa', true)
    .order('piso', { ascending: true });

  if (error) {
    throw new Error(
      error.message || 'No se pudieron cargar las opciones de filtro.'
    );
  }

  const rows = data ?? [];
  const pisos = [...new Set(rows.map((r) => r.piso).filter((p) => p != null))].sort(
    (a, b) => a - b
  );
  const tipos = [
    ...new Set(rows.map((r) => r.tipo).filter((t) => Boolean(t))),
  ].sort((a, b) => a.localeCompare(b, 'es'));

  return { pisos, tipos };
}

/**
 * Consulta paginada de habitaciones activas para el panel de administrador.
 */
export async function fetchHabitacionesAdmin({
  busqueda = '',
  tipo = 'all',
  estado = 'all',
  page = 1,
  pageSize = 10,
} = {}) {
  const from = Math.max(0, (page - 1) * pageSize);
  const to = from + pageSize - 1;

  let query = supabase
    .from('habitaciones')
    .select(HABITACION_COLUMNS, { count: 'exact' })
    .eq('activa', true)
    .order('piso', { ascending: true })
    .order('numero', { ascending: true })
    .range(from, to);

  if (tipo !== 'all') {
    query = query.ilike('tipo', tipo);
  }

  if (estado !== 'all') {
    query = query.eq('estado', estado);
  }

  const sanitizedSearch = busqueda.trim().replace(/[,%()]/g, '');
  if (sanitizedSearch) {
    query = query.or(
      `numero.ilike.%${sanitizedSearch}%,nombre.ilike.%${sanitizedSearch}%,tipo.ilike.%${sanitizedSearch}%,descripcion.ilike.%${sanitizedSearch}%`
    );
  }

  const { data, count, error } = await query;

  if (error) {
    throw new Error(
      error.message || 'No se pudieron consultar las habitaciones.'
    );
  }

  return {
    data: data ?? [],
    total: count ?? 0,
  };
}

/**
 * Crea una nueva habitación en public.habitaciones.
 */
export async function crearHabitacion({
  numero,
  nombre,
  tipo,
  descripcion,
  capacidad,
  precio_noche,
  piso,
  estado = 'abierta',
}) {
  const { data, error } = await supabase
    .from('habitaciones')
    .insert({
      numero: String(numero).trim(),
      nombre: String(nombre || tipo).trim(),
      tipo: String(tipo).trim(),
      descripcion: String(descripcion || '').trim(),
      capacidad: Number(capacidad) || 1,
      precio_noche: Number(precio_noche) || 0,
      piso: Number(piso) || 1,
      estado,
      activa: true,
    })
    .select(HABITACION_COLUMNS)
    .maybeSingle();

  if (error) {
    throw new Error(
      error.message || 'No se pudo crear la habitación en la base de datos.'
    );
  }

  if (!data) {
    throw new Error(
      'No tienes permisos o una sesión activa de administrador para crear habitaciones.'
    );
  }

  return data;
}

/**
 * Actualiza los datos de una habitación existente en public.habitaciones.
 */
export async function actualizarHabitacion(
  id,
  { numero, nombre, tipo, descripcion, capacidad, precio_noche, piso, estado }
) {
  const { data, error } = await supabase
    .from('habitaciones')
    .update({
      numero: String(numero).trim(),
      nombre: String(nombre || tipo).trim(),
      tipo: String(tipo).trim(),
      descripcion: String(descripcion || '').trim(),
      capacidad: Number(capacidad) || 1,
      precio_noche: Number(precio_noche) || 0,
      piso: Number(piso) || 1,
      estado,
    })
    .eq('id', id)
    .select(HABITACION_COLUMNS)
    .maybeSingle();

  if (error) {
    throw new Error(
      error.message || 'No se pudo actualizar la habitación.'
    );
  }

  if (!data) {
    throw new Error(
      'No tienes permisos o una sesión activa de administrador para editar habitaciones.'
    );
  }

  return data;
}

/**
 * Da de baja lógica (activa = false) una habitación para preservar el historial de reservas.
 */
export async function eliminarHabitacion(id) {
  const { data, error } = await supabase
    .from('habitaciones')
    .update({ activa: false })
    .eq('id', id)
    .select('id')
    .maybeSingle();

  if (error) {
    throw new Error(
      error.message || 'No se pudo eliminar la habitación.'
    );
  }

  if (!data) {
    throw new Error(
      'No tienes permisos o una sesión activa de administrador para eliminar habitaciones.'
    );
  }

  return data;
}

/**
 * Obtiene el resumen de estados de todas las habitaciones activas.
 */
export async function fetchResumenEstadosHabitaciones() {
  const { data, error } = await supabase
    .from('habitaciones')
    .select('estado')
    .eq('activa', true);

  if (error) {
    throw new Error(
      error.message || 'No se pudo obtener el resumen de habitaciones.'
    );
  }

  const rows = data ?? [];
  return {
    total: rows.length,
    open: rows.filter((r) => r.estado === 'abierta').length,
    closed: rows.filter((r) => r.estado === 'cerrada').length,
    maintenance: rows.filter(
      (r) => r.estado === 'limpieza' || r.estado === 'mantenimiento'
    ).length,
    occupied: rows.filter((r) => r.estado === 'ocupada').length,
  };
}

/**
 * Consulta los últimos movimientos registrados en log_estado_habitacion.
 */
export async function fetchMovimientosHabitaciones(limit = 20) {
  const { data, error } = await supabase
    .from('log_estado_habitacion')
    .select(
      'id, habitacion_id, accion, motivo, operador_id, fecha, habitaciones(numero, nombre, tipo), perfiles(nombre, apellido)'
    )
    .order('fecha', { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error(
      error.message || 'No se pudo consultar el registro de movimientos.'
    );
  }

  return data ?? [];
}

/**
 * Obtiene el último motivo registrado por habitación.
 */
export async function fetchUltimosMotivosHabitaciones() {
  const { data, error } = await supabase
    .from('log_estado_habitacion')
    .select('habitacion_id, motivo, accion, fecha')
    .order('fecha', { ascending: false })
    .limit(100);

  if (error) {
    return {};
  }

  const latestByRoom = {};
  for (const row of data ?? []) {
    if (!latestByRoom[row.habitacion_id]) {
      latestByRoom[row.habitacion_id] = row;
    }
  }
  return latestByRoom;
}

/**
 * Actualiza el estado de una habitación y registra el movimiento en log_estado_habitacion.
 */
export async function actualizarEstadoHabitacion({
  habitacionId,
  nuevoEstado,
  motivo,
}) {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: updated, error: updateError } = await supabase
    .from('habitaciones')
    .update({ estado: nuevoEstado })
    .eq('id', habitacionId)
    .select('id, estado')
    .maybeSingle();

  if (updateError) {
    throw new Error(
      updateError.message || 'No se pudo actualizar el estado de la habitación.'
    );
  }

  if (!updated) {
    throw new Error(
      'No tienes permisos o una sesión activa de operador para modificar habitaciones.'
    );
  }

  const logPayload = {
    habitacion_id: habitacionId,
    accion: nuevoEstado === 'abierta' ? 'abrir' : 'cerrar',
    motivo: motivo.trim() || 'Cambio manual de estado',
    ...(user?.id ? { operador_id: user.id } : {}),
  };

  const { error: logError } = await supabase
    .from('log_estado_habitacion')
    .insert(logPayload);

  if (logError) {
    throw new Error(
      `Estado actualizado, pero no se pudo guardar el registro: ${logError.message}`
    );
  }

  return updated;
}
