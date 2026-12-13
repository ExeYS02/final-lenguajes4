import { supabase } from './supabaseClient';

/**
 * Obtiene la tarifa mínima en ARS por tipo de habitación desde public.habitaciones.
 */
export async function fetchTarifasBasePorTipo() {
  const { data, error } = await supabase
    .from('habitaciones')
    .select('tipo, precio_noche, capacidad')
    .eq('activa', true);

  if (error) {
    throw new Error(error.message || 'No se pudieron consultar las tarifas.');
  }

  const tarifasPorTipo = {};
  for (const row of data ?? []) {
    const key = String(row.tipo || '').trim().toLowerCase();
    const price = Number(row.precio_noche);
    if (!key || !Number.isFinite(price)) continue;

    if (
      tarifasPorTipo[key] === undefined ||
      price < tarifasPorTipo[key].precioMinimo
    ) {
      tarifasPorTipo[key] = {
        precioMinimo: price,
        capacidad: Number(row.capacidad) || null,
      };
    }
  }

  return tarifasPorTipo;
}

/**
 * Consulta disponibilidad pública por tipo de habitación y rango de fechas
 * usando la RPC segura public.consultar_disponibilidad (04_rpc_disponibilidad.sql).
 */
export async function consultarDisponibilidadPorTipo({
  tipo,
  fechaIngreso,
  fechaEgreso,
}) {
  if (!tipo || !fechaIngreso || !fechaEgreso) {
    throw new Error('Seleccione fecha de llegada, salida y tipo de habitación.');
  }

  if (fechaEgreso <= fechaIngreso) {
    throw new Error('La fecha de salida debe ser posterior a la fecha de llegada.');
  }

  const { data, error } = await supabase.rpc('consultar_disponibilidad', {
    p_tipo: tipo,
    p_ingreso: fechaIngreso,
    p_egreso: fechaEgreso,
  });

  if (error) {
    if (error.code === 'PGRST202' || error.message?.includes('consultar_disponibilidad')) {
      throw new Error(
        'Falta ejecutar el script supabase/sql/04_rpc_disponibilidad.sql en el SQL Editor de Supabase.'
      );
    }
    throw new Error(
      error.message || 'No se pudo consultar la disponibilidad en este momento.'
    );
  }

  const row = Array.isArray(data) ? data[0] : data;
  return {
    disponible: Boolean(row?.disponible),
    cantidadDisponible: Number(row?.cantidad_disponible ?? 0),
    precioMinimo:
      row?.precio_minimo != null ? Number(row.precio_minimo) : null,
    capacidadMaxima:
      row?.capacidad_maxima != null ? Number(row.capacidad_maxima) : null,
  };
}
