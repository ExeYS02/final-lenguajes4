import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowLeftRight,
  Clock,
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSun,
  Menu,
  Sun,
  User,
  X,
} from 'lucide-react';
import {
  fetchClimaBuenosAires,
  fetchCotizacionesARS,
} from '../services/externalApisService';
import { getDefaultRouteByRole } from '../services/authService';
import { useAuth } from '../context/useAuth';

const NAV_ITEMS = [
  { label: 'INICIO', hash: '#inicio' },
  { label: 'HABITACIONES', hash: '#habitaciones' },
  { label: 'SERVICIOS', hash: '#servicios' },
  { label: 'UBICACIÓN', hash: '#ubicacion' },
  { label: 'CONSULTAS', hash: '#consultas' },
];

const WEATHER_ICONS = {
  sun: Sun,
  'partly-cloudy': CloudSun,
  cloudy: Cloud,
  rain: CloudRain,
  storm: CloudLightning,
  fog: CloudFog,
};

const arsRateFormatter = new Intl.NumberFormat('es-AR', {
  maximumFractionDigits: 0,
});

function formatBuenosAiresTime() {
  try {
    return `${new Intl.DateTimeFormat('es-AR', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'America/Argentina/Buenos_Aires',
    }).format(new Date())} hs`;
  } catch {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes} hs`;
  }
}

function Header() {
  const location = useLocation();
  const { session, perfil, isRecoveryFlow } = useAuth();
  const [currentTime, setCurrentTime] = useState(formatBuenosAiresTime);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [weather, setWeather] = useState({
    ciudad: 'Buenos Aires (CABA)',
    descripcion: 'Cargando...',
    icon: 'sun',
    temperatura: null,
    sensacion: null,
  });

  const [rates, setRates] = useState({
    USD: null,
    EUR: null,
    BRL: null,
  });

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(formatBuenosAiresTime());
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let cancelled = false;

    fetchClimaBuenosAires()
      .then((data) => {
        if (!cancelled) setWeather(data);
      })
      .catch(() => {
        if (!cancelled) {
          setWeather({
            ciudad: 'Buenos Aires (CABA)',
            descripcion: 'Despejado',
            icon: 'sun',
            temperatura: 22,
            sensacion: 23,
          });
        }
      });

    fetchCotizacionesARS()
      .then((data) => {
        if (!cancelled) setRates(data);
      })
      .catch(() => {
        if (!cancelled) {
          setRates({ USD: 1150, EUR: 1220, BRL: 205 });
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const isHome = location.pathname === '/';
  const isLogin = location.pathname === '/login';
  const activeHash = isHome ? location.hash || '#inicio' : '';
  const hasActivePortalSession = Boolean(session && perfil && !isRecoveryFlow);
  const portalTarget = hasActivePortalSession
    ? getDefaultRouteByRole(perfil.rol)
    : '/login';

  const WeatherIcon = WEATHER_ICONS[weather.icon] || Sun;

  const handleSectionClick = (hash) => {
    setMobileMenuOpen(false);
    if (isHome) {
      const targetId = hash.replace('#', '');
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full shadow-sm bg-white/95 backdrop-blur-md transition-all duration-300">
      {/* Cabecera Principal */}
      <div className="max-w-7xl mx-auto px-6 lg:px-10 h-20 flex items-center justify-between border-b border-brand-sand/40">
        {/* Logo */}
        <Link
          to="/#inicio"
          onClick={() => handleSectionClick('#inicio')}
          className="flex items-center gap-3.5 group"
        >
          <div className="w-10 h-10 rounded-full bg-brand-charcoal text-brand-gold flex items-center justify-center transition-transform duration-300 group-hover:scale-105 shadow-sm shrink-0">
            <svg
              className="w-5 h-5 fill-current"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <path d="M12 2C8.69 2 6 4.69 6 8H18C18 4.69 15.31 2 12 2M11 9H13V15H11V9M8 16H16V18H8V16M7 19H17V21H7V19M11 21H13V22H11V21Z" />
            </svg>
          </div>
          <div className="flex flex-col">
            <span className="font-serif text-xl sm:text-2xl tracking-[0.18em] font-semibold text-brand-charcoal uppercase leading-none">
              HOTEL MORTADELA
            </span>
            <span className="text-[9px] uppercase tracking-[0.3em] text-brand-bronze font-medium mt-1">
              Boutique &amp; Heritage
            </span>
          </div>
        </Link>

        {/* Menú de Navegación Central (Desktop) */}
        <nav
          className="hidden md:flex items-center space-x-8 lg:space-x-10"
          aria-label="Navegación principal"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeHash === item.hash;
            return (
              <Link
                key={item.hash}
                to={`/${item.hash}`}
                onClick={() => handleSectionClick(item.hash)}
                className={`text-xs uppercase tracking-[0.2em] font-medium transition-colors duration-200 relative py-1 border-b-2 ${
                  isActive
                    ? 'text-brand-charcoal border-brand-gold'
                    : 'text-brand-muted border-transparent hover:text-brand-charcoal hover:border-brand-gold'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Acciones de Usuario + Menú Mobile */}
        <div className="flex items-center gap-3">
          <Link
            to={portalTarget}
            onClick={() => setMobileMenuOpen(false)}
            className={`inline-flex items-center justify-center gap-2 px-5 sm:px-7 py-2.5 rounded-full text-xs font-semibold uppercase tracking-[0.16em] transition-all duration-300 shadow-sm hover:shadow-md active:scale-95 ${
              isLogin
                ? 'bg-brand-gold text-white'
                : 'bg-brand-charcoal text-white hover:bg-brand-gold'
            }`}
          >
            <User className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{hasActivePortalSession ? 'MI PORTAL' : 'INGRESAR'}</span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-lg text-brand-charcoal hover:bg-brand-warmgray transition-colors cursor-pointer"
            aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>

      {/* Menú desplegable Mobile */}
      {mobileMenuOpen && (
        <nav
          className="md:hidden bg-white border-b border-brand-sand/60 px-6 py-4 flex flex-col gap-3"
          aria-label="Navegación móvil"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeHash === item.hash;
            return (
              <Link
                key={item.hash}
                to={`/${item.hash}`}
                onClick={() => handleSectionClick(item.hash)}
                className={`text-xs uppercase tracking-[0.2em] font-medium py-1.5 ${
                  isActive ? 'text-brand-gold font-semibold' : 'text-brand-charcoal'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      )}

      {/* Barra Secundaria de Utilidades (Clima CABA, Hora y Monedas informativas en ARS) */}
      <div className="w-full bg-brand-dark text-stone-300 text-xs py-2 px-6 lg:px-10 border-t border-stone-800">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-y-2 text-[12px] font-normal tracking-wide">
          {/* Bloque Clima y Hora (Capital, Buenos Aires) */}
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <span className="flex items-center gap-1.5 text-brand-gold font-medium">
              <WeatherIcon
                className="w-3.5 h-3.5 text-amber-400 shrink-0"
                aria-hidden="true"
              />
              <span className="text-stone-200">
                {weather.ciudad} · Clima: {weather.descripcion}
              </span>
            </span>
            <span className="text-stone-500">•</span>
            <span className="font-medium text-stone-200">
              Temp:{' '}
              <strong className="font-bold text-white">
                {weather.temperatura !== null ? `${weather.temperatura}°C` : '—'}
              </strong>
              {weather.sensacion !== null && (
                <span> (Sensación {weather.sensacion}°)</span>
              )}
            </span>
            <span className="hidden sm:inline-block text-stone-500">|</span>
            <span className="hidden sm:flex items-center gap-1.5 text-stone-400">
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Hora local: {currentTime}</span>
            </span>
          </div>

          {/* Bloque Cambio de Moneda (Informativo en ARS) */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-stone-300">
            <span className="text-stone-400 font-light flex items-center gap-1.5">
              <ArrowLeftRight
                className="w-3 h-3 text-brand-gold"
                aria-hidden="true"
              />
              Cambio informativo (ARS):
            </span>
            <div className="flex items-center gap-2 sm:gap-3 font-semibold text-stone-100">
              <span className="bg-stone-800/80 px-2 py-0.5 rounded border border-stone-700/60 text-[11px] whitespace-nowrap">
                <strong className="text-brand-gold">1 USD</strong> ={' '}
                {rates.USD ? `$${arsRateFormatter.format(rates.USD)}` : '...'}
              </span>
              <span className="bg-stone-800/80 px-2 py-0.5 rounded border border-stone-700/60 text-[11px] whitespace-nowrap">
                <strong className="text-brand-gold">1 EUR</strong> ={' '}
                {rates.EUR ? `$${arsRateFormatter.format(rates.EUR)}` : '...'}
              </span>
              <span className="bg-stone-800/80 px-2 py-0.5 rounded border border-stone-700/60 text-[11px] whitespace-nowrap hidden md:inline">
                <strong className="text-brand-gold">1 BRL</strong> ={' '}
                {rates.BRL ? `$${arsRateFormatter.format(rates.BRL)}` : '...'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

export default Header;
