// Servicios de APIs Web públicas para el Header Secundario:
// 1. Open-Meteo (Clima y temperatura actual de Ciudad Autónoma de Buenos Aires)
// 2. DolarApi (Tipos de cambio informativos USD, EUR y BRL expresados en ARS)

const WEATHER_CACHE_KEY = 'hm_weather_caba_v1';
const FX_CACHE_KEY = 'hm_fx_ars_v1';
const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutos

function readCache(key) {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Date.now() - parsed.timestamp > CACHE_TTL_MS) {
      sessionStorage.removeItem(key);
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
}

function writeCache(key, data) {
  try {
    sessionStorage.setItem(
      key,
      JSON.stringify({ timestamp: Date.now(), data })
    );
  } catch {
    // Ignorar errores de cuota de almacenamiento
  }
}

function mapWmoWeatherCode(code) {
  if (code === 0) return { label: 'Despejado', icon: 'sun' };
  if (code >= 1 && code <= 2) {
    return { label: 'Algo nublado', icon: 'partly-cloudy' };
  }
  if (code === 3) return { label: 'Nublado', icon: 'cloudy' };
  if (code === 45 || code === 48) return { label: 'Neblina', icon: 'fog' };
  if (
    (code >= 51 && code <= 67) ||
    (code >= 80 && code <= 82)
  ) {
    return { label: 'Lluvias', icon: 'rain' };
  }
  if (code >= 95 && code <= 99) return { label: 'Tormenta', icon: 'storm' };
  return { label: 'Templado', icon: 'sun' };
}

/**
 * Obtiene el clima actual de Ciudad Autónoma de Buenos Aires (Capital Federal)
 * desde Open-Meteo (sin API key requerida).
 */
export async function fetchClimaBuenosAires() {
  const cached = readCache(WEATHER_CACHE_KEY);
  if (cached) return cached;

  const url =
    'https://api.open-meteo.com/v1/forecast?latitude=-34.6037&longitude=-58.3816&current=temperature_2m,apparent_temperature,weather_code&timezone=America/Argentina/Buenos_Aires';

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error('No se pudo obtener el clima de Buenos Aires.');
  }

  const json = await res.json();
  const current = json?.current;
  if (!current) {
    throw new Error('Respuesta inesperada de la API de clima.');
  }

  const meta = mapWmoWeatherCode(Number(current.weather_code));
  const result = {
    ciudad: 'Buenos Aires (CABA)',
    descripcion: meta.label,
    icon: meta.icon,
    temperatura: Math.round(Number(current.temperature_2m)),
    sensacion: Math.round(Number(current.apparent_temperature)),
  };

  writeCache(WEATHER_CACHE_KEY, result);
  return result;
}

/**
 * Obtiene cotizaciones informativas de USD, EUR y BRL expresadas en ARS
 * desde DolarApi (sin API key requerida). Solo informativo; no se usa en cálculos.
 */
export async function fetchCotizacionesARS() {
  const cached = readCache(FX_CACHE_KEY);
  if (cached) return cached;

  const res = await fetch('https://dolarapi.com/v1/cotizaciones');
  if (!res.ok) {
    throw new Error('No se pudieron obtener las cotizaciones de moneda.');
  }

  const list = await res.json();
  if (!Array.isArray(list)) {
    throw new Error('Formato de cotizaciones inesperado.');
  }

  const findRate = (monedaCode) => {
    const match = list.find(
      (item) => String(item.moneda || '').toUpperCase() === monedaCode
    );
    const value = Number(match?.venta ?? match?.compra);
    return Number.isFinite(value) && value > 0 ? Math.round(value) : null;
  };

  const result = {
    USD: findRate('USD'),
    EUR: findRate('EUR'),
    BRL: findRate('BRL'),
  };

  writeCache(FX_CACHE_KEY, result);
  return result;
}
