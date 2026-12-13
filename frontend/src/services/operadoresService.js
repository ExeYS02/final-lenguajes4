import { supabase } from './supabaseClient';

const OPERADOR_COLUMNS =
  'id, nombre, apellido, email, telefono, rol, activo, created_at';

function extractEdgeFunctionError(error, data, fallbackMessage) {
  if (data?.error) return data.error;

  const msg = String(error?.message || '');
  if (
    msg.includes('Failed to send a request to the Edge Function') ||
    msg.includes('404') ||
    msg.includes('NOT_FOUND')
  ) {
    return 'La Edge Function "gestionar-operadores" aún no está desplegada en Supabase. Despliégala con: supabase functions deploy gestionar-operadores';
  }

  return msg || fallbackMessage;
}

/**
 * Consulta paginada de operadores en public.perfiles con búsqueda y filtro por estado.
 */
export async function fetchOperadores({
  busqueda = '',
  estado = 'all',
  orden = 'recientes',
  page = 1,
  pageSize = 10,
} = {}) {
  const from = Math.max(0, (page - 1) * pageSize);
  const to = from + pageSize - 1;

  let query = supabase
    .from('perfiles')
    .select(OPERADOR_COLUMNS, { count: 'exact' })
    .eq('rol', 'operador')
    .range(from, to);

  if (orden === 'nombre') {
    query = query
      .order('nombre', { ascending: true })
      .order('apellido', { ascending: true });
  } else {
    query = query.order('created_at', { ascending: false });
  }

  if (estado === 'activo') {
    query = query.eq('activo', true);
  } else if (estado === 'inactivo') {
    query = query.eq('activo', false);
  }

  const sanitizedSearch = busqueda.trim().replace(/[,%()]/g, '');
  if (sanitizedSearch) {
    query = query.or(
      `nombre.ilike.%${sanitizedSearch}%,apellido.ilike.%${sanitizedSearch}%,email.ilike.%${sanitizedSearch}%,telefono.ilike.%${sanitizedSearch}%`
    );
  }

  const { data, count, error } = await query;

  if (error) {
    throw new Error(
      error.message || 'No se pudieron consultar los operadores.'
    );
  }

  return {
    data: data ?? [],
    total: count ?? 0,
  };
}

/**
 * Calcula totales globales (total, activos, inactivos) de operadores desde Supabase.
 */
export async function fetchResumenOperadores() {
  const { data, error } = await supabase
    .from('perfiles')
    .select('activo')
    .eq('rol', 'operador');

  if (error) {
    throw new Error(
      error.message || 'No se pudo obtener el resumen de operadores.'
    );
  }

  const rows = data ?? [];
  const active = rows.filter((op) => op.activo !== false).length;
  const inactive = rows.length - active;

  return {
    total: rows.length,
    active,
    inactive,
  };
}

/**
 * Crea un nuevo operador invocando la Edge Function gestionar-operadores.
 */
export async function crearOperador({
  nombre,
  apellido,
  email,
  telefono,
  password,
}) {
  const { data, error } = await supabase.functions.invoke(
    'gestionar-operadores',
    {
      body: {
        accion: 'crear',
        nombre: String(nombre || '').trim(),
        apellido: String(apellido || '').trim(),
        email: String(email || '').trim().toLowerCase(),
        telefono: String(telefono || '').trim(),
        password,
      },
    }
  );

  if (error || data?.error) {
    throw new Error(
      extractEdgeFunctionError(
        error,
        data,
        'No se pudo crear el operador en Supabase.'
      )
    );
  }

  return data;
}

/**
 * Actualiza un operador en public.perfiles (con respaldo en la Edge Function).
 */
export async function actualizarOperador(
  id,
  { nombre, apellido, telefono, activo }
) {
  const payload = {
    nombre: String(nombre || '').trim(),
    apellido: String(apellido || '').trim(),
    telefono: String(telefono || '').trim(),
    activo: Boolean(activo),
  };

  const { data: updated, error: updateError } = await supabase
    .from('perfiles')
    .update(payload)
    .eq('id', id)
    .eq('rol', 'operador')
    .select(OPERADOR_COLUMNS)
    .maybeSingle();

  if (!updateError && updated) {
    return updated;
  }

  const { data, error } = await supabase.functions.invoke(
    'gestionar-operadores',
    {
      body: {
        accion: 'actualizar',
        id,
        ...payload,
      },
    }
  );

  if (error || data?.error) {
    throw new Error(
      extractEdgeFunctionError(
        error,
        data,
        updateError?.message || 'No se pudo actualizar el operador.'
      )
    );
  }

  return data;
}

/**
 * Elimina un operador vía Edge Function gestionar-operadores (Auth + perfil).
 */
export async function eliminarOperador(id) {
  const { data, error } = await supabase.functions.invoke(
    'gestionar-operadores',
    {
      body: {
        accion: 'eliminar',
        id,
      },
    }
  );

  if (error || data?.error) {
    throw new Error(
      extractEdgeFunctionError(
        error,
        data,
        'No se pudo eliminar el operador.'
      )
    );
  }

  return data;
}
