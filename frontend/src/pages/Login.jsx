import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  Compass,
  Eye,
  EyeOff,
  Headphones,
  KeyRound,
  Lock,
  LockOpen,
  Mail,
  ShieldCheck,
  Ticket,
  UserCheck,
  UserCog,
} from 'lucide-react';
import SafeImage from '../components/SafeImage';

function Login() {
  const [activeTab, setActiveTab] = useState('credentials');
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="relative w-full min-h-[calc(100vh-8.5rem)] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-12 bg-surface overflow-hidden">
      {/* Halos decorativos suaves */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-secondary-fixed/30 blur-3xl" />
        <div className="absolute -bottom-24 -right-24 w-[30rem] h-[30rem] rounded-full bg-surface-container-high/60 blur-3xl" />
        <div className="absolute top-1/2 left-1/4 -translate-y-1/2 w-64 h-64 rounded-full bg-secondary-container/20 blur-2xl" />
      </div>

      {/* Tarjeta Split Editorial */}
      <div className="relative z-10 w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 rounded-2xl overflow-hidden shadow-2xl bg-surface-container-lowest border border-brand-sand/40">
        {/* Columna Izquierda: Fotografía y cita */}
        <div className="lg:col-span-5 relative hidden lg:flex flex-col justify-between p-12 bg-brand-charcoal text-surface-container-lowest overflow-hidden">
          <div className="absolute inset-0 transition-transform duration-1000 ease-out hover:scale-105">
            <SafeImage
              src="/images/login-suite.jpg"
              alt="Suite principal de Hotel Mortadela al atardecer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-primary/90 via-primary/45 to-primary/25" />

          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-surface-container-lowest/90 backdrop-blur-md text-on-surface">
              <span className="w-1.5 h-1.5 rounded-full bg-secondary" />
              <span className="uppercase tracking-widest text-[10px] font-semibold">
                Portal Huésped &amp; Membresías
              </span>
            </div>
            <span className="text-surface-container-lowest/90 uppercase tracking-widest text-[10px] font-semibold">
              Privé Salon
            </span>
          </div>

          <div className="relative z-10 mt-auto pt-24 text-surface-container-lowest">
            <div className="w-10 h-0.5 bg-secondary-fixed mb-6" />
            <blockquote className="font-serif text-2xl italic leading-snug mb-3 text-white">
              “Un refugio de serenidad atemporal concebido para quienes aprecian
              el arte de la discreción.”
            </blockquote>
            <p className="text-surface-container-high uppercase tracking-widest text-[11px] font-semibold">
              Concierge Mortadela • Buenos Aires
            </p>
            <div className="mt-8 pt-6 border-t border-white/15 flex items-center justify-between gap-4 text-surface-container-lowest/85 text-xs">
              <div className="flex items-center gap-2">
                <Award
                  className="w-4 h-4 text-secondary-fixed shrink-0"
                  aria-hidden="true"
                />
                <span>Heritage Collection 2026</span>
              </div>
              <div className="flex items-center gap-2">
                <Lock
                  className="w-4 h-4 text-secondary-fixed shrink-0"
                  aria-hidden="true"
                />
                <span>Encriptación 256-Bit SSL</span>
              </div>
            </div>
          </div>
        </div>

        {/* Columna Derecha: Formulario */}
        <div className="lg:col-span-7 flex flex-col justify-center px-6 py-10 sm:px-12 sm:py-14 md:px-16 bg-surface-container-lowest">
          {/* Sub-barra superior */}
          <div className="flex items-center justify-between pb-6 mb-8 border-b border-brand-sand/40">
            <div className="flex items-center gap-2 text-secondary">
              <KeyRound className="w-4 h-4" aria-hidden="true" />
              <span className="text-[11px] font-semibold tracking-[0.16em] uppercase">
                Portal Privado
              </span>
            </div>
            <Link
              to="/#consultas"
              className="flex items-center gap-1.5 text-on-surface-variant hover:text-secondary transition-colors duration-300 text-xs font-medium"
            >
              <Headphones className="w-4 h-4" aria-hidden="true" />
              <span>Atención Concierge</span>
            </Link>
          </div>

          <div className="max-w-md w-full mx-auto">
            <div className="mb-8">
              <span className="text-[11px] uppercase text-secondary font-semibold tracking-[0.2em] block mb-2">
                Bienvenido a Casa
              </span>
              <h1 className="font-serif text-4xl text-on-surface tracking-tight mb-2">
                Acceso a Huéspedes
              </h1>
              <p className="text-sm text-on-surface-variant leading-relaxed">
                Ingrese sus credenciales para gestionar sus reservas activas,
                solicitudes de mayordomía y amenidades personalizadas.
              </p>
            </div>

            {/* Selector de pestañas (solo estado visual) */}
            <div
              className="flex rounded-full p-1 bg-surface-container-low mb-8"
              role="tablist"
              aria-label="Modo de acceso"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'credentials'}
                onClick={() => setActiveTab('credentials')}
                className={`flex-1 py-2.5 px-4 rounded-full text-xs font-medium text-center transition-all duration-300 cursor-pointer ${
                  activeTab === 'credentials'
                    ? 'bg-surface-container-lowest text-on-surface shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                Membresía / Email
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'reservation'}
                onClick={() => setActiveTab('reservation')}
                className={`flex-1 py-2.5 px-4 rounded-full text-xs font-medium text-center transition-all duration-300 cursor-pointer ${
                  activeTab === 'reservation'
                    ? 'bg-surface-container-lowest text-on-surface shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                Código de Reserva
              </button>
            </div>

            {/* Formulario 1: Membresía / Email */}
            {activeTab === 'credentials' ? (
              <form
                className="space-y-6"
                onSubmit={(e) => e.preventDefault()}
              >
                <div>
                  <div className="flex justify-between items-center mb-1.5 gap-2">
                    <label
                      htmlFor="login-email"
                      className="text-[11px] uppercase tracking-wider text-on-surface-variant font-semibold"
                    >
                      Correo Electrónico o N° Club
                    </label>
                    <span className="text-xs text-outline hidden sm:inline">
                      Ej. d.salinas@dominio.com
                    </span>
                  </div>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-outline group-focus-within:text-secondary transition-colors">
                      <Mail className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <input
                      id="login-email"
                      name="email"
                      type="email"
                      placeholder="su-cuenta@hotelmortadela.com"
                      required
                      className="w-full pl-10 pr-4 py-3 bg-surface-container-low rounded-xl border border-brand-sand/60 text-on-surface text-sm placeholder:text-outline/70 focus:outline-none focus:bg-surface-container-lowest focus:border-brand-gold focus:shadow-md transition-all duration-300"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1.5 gap-2">
                    <label
                      htmlFor="login-password"
                      className="text-[11px] uppercase tracking-wider text-on-surface-variant font-semibold"
                    >
                      Contraseña Privada
                    </label>
                    <a
                      href="#recuperar"
                      onClick={(e) => e.preventDefault()}
                      className="text-xs text-secondary hover:text-on-surface transition-colors underline underline-offset-4 decoration-secondary-fixed"
                    >
                      ¿Olvidó su contraseña?
                    </a>
                  </div>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-outline group-focus-within:text-secondary transition-colors">
                      <LockOpen className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <input
                      id="login-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="••••••••••••"
                      required
                      className="w-full pl-10 pr-12 py-3 bg-surface-container-low rounded-xl border border-brand-sand/60 text-on-surface text-sm placeholder:text-outline/70 focus:outline-none focus:bg-surface-container-lowest focus:border-brand-gold focus:shadow-md transition-all duration-300"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label="Alternar visibilidad de contraseña"
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-outline hover:text-on-surface transition-colors cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1 gap-2">
                  <label className="flex items-center gap-2.5 cursor-pointer select-none">
                    <input
                      id="remember-me"
                      name="remember"
                      type="checkbox"
                      className="w-4 h-4 rounded accent-secondary cursor-pointer"
                    />
                    <span className="text-xs text-on-surface-variant">
                      Mantener mi sesión activa en este dispositivo
                    </span>
                  </label>
                  <div className="hidden sm:flex items-center gap-1 text-[10px] text-outline uppercase tracking-wider font-semibold shrink-0">
                    <ShieldCheck
                      className="w-3.5 h-3.5 text-secondary"
                      aria-hidden="true"
                    />
                    <span>Portal Seguro</span>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full group py-3.5 px-8 rounded-full bg-primary text-on-primary text-xs uppercase tracking-[0.2em] font-semibold transition-all duration-300 hover:bg-secondary shadow-lg hover:shadow-xl active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>Ingresar al Santuario</span>
                    <ArrowRight
                      className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </form>
            ) : (
              /* Formulario 2: Código de Reserva */
              <form
                className="space-y-6"
                onSubmit={(e) => e.preventDefault()}
              >
                <div>
                  <label
                    htmlFor="reservation-code"
                    className="block text-[11px] uppercase tracking-wider text-on-surface-variant font-semibold mb-1.5"
                  >
                    Código de Confirmación (Locator)
                  </label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-outline group-focus-within:text-secondary transition-colors">
                      <Ticket className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <input
                      id="reservation-code"
                      type="text"
                      placeholder="Ej. MOR-8849-BA"
                      className="uppercase w-full pl-10 pr-4 py-3 bg-surface-container-low rounded-xl border border-brand-sand/60 text-on-surface text-sm placeholder:text-outline/70 focus:outline-none focus:bg-surface-container-lowest focus:border-brand-gold focus:shadow-md transition-all duration-300"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="guest-lastname"
                    className="block text-[11px] uppercase tracking-wider text-on-surface-variant font-semibold mb-1.5"
                  >
                    Apellido Principal del Huésped
                  </label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-outline group-focus-within:text-secondary transition-colors">
                      <UserCheck className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <input
                      id="guest-lastname"
                      type="text"
                      placeholder="Ej. Salinas Pellegrini"
                      className="w-full pl-10 pr-4 py-3 bg-surface-container-low rounded-xl border border-brand-sand/60 text-on-surface text-sm placeholder:text-outline/70 focus:outline-none focus:bg-surface-container-lowest focus:border-brand-gold focus:shadow-md transition-all duration-300"
                    />
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full group py-3.5 px-8 rounded-full bg-secondary text-on-secondary text-xs uppercase tracking-[0.2em] font-semibold transition-all duration-300 hover:bg-primary shadow-lg hover:shadow-xl active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>Localizar Mi Estadía</span>
                    <Compass
                      className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </form>
            )}

            {/* Acceso provisional al Portal Operador (eliminar al configurar Auth) */}
            <div className="mt-6 pt-5 border-t border-dashed border-brand-gold/60">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] uppercase tracking-[0.16em] font-semibold text-brand-bronze">
                  Acceso provisional de desarrollo
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-secondary-fixed/70 text-on-secondary-fixed font-semibold">
                  Temporal
                </span>
              </div>
              <Link
                to="/operador/habitaciones"
                className="w-full py-3 px-6 rounded-full border border-brand-gold bg-surface-container-low hover:bg-secondary-fixed/40 text-on-surface text-xs uppercase tracking-[0.16em] font-semibold transition-all duration-300 flex items-center justify-center gap-2"
              >
                <UserCog className="w-4 h-4 text-secondary" aria-hidden="true" />
                <span>Entrar como operador</span>
                <ArrowRight className="w-4 h-4 text-secondary" aria-hidden="true" />
              </Link>
            </div>

            {/* Banda Membresía */}
            <div className="mt-10 pt-6 pb-6 px-5 rounded-xl bg-surface-container-low/70 border border-brand-sand/40 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-center sm:text-left">
                <span className="text-xs text-on-surface-variant block">
                  ¿Aún no forma parte de nuestro círculo?
                </span>
                <span className="text-[11px] uppercase tracking-wider text-secondary font-semibold">
                  Club Mortadela Privilege
                </span>
              </div>
              <a
                href="#registro"
                onClick={(e) => e.preventDefault()}
                className="inline-flex items-center gap-1.5 py-2 px-4 rounded-full bg-surface-container-lowest text-on-surface text-[11px] uppercase tracking-wider font-semibold border border-brand-sand/60 shadow-sm hover:shadow-md hover:bg-secondary-fixed/30 transition-all duration-300 shrink-0"
              >
                <span>Solicitar Membresía</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>

            {/* Enlaces legales / concierge */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-outline text-xs">
              <a
                href="#privacidad"
                onClick={(e) => e.preventDefault()}
                className="hover:text-on-surface transition-colors"
              >
                Protocolo de Privacidad
              </a>
              <span className="text-brand-sand">•</span>
              <Link
                to="/#consultas"
                className="hover:text-on-surface transition-colors"
              >
                Recepción 24 Horas
              </Link>
              <span className="text-brand-sand">•</span>
              <a
                href="#terminos"
                onClick={(e) => e.preventDefault()}
                className="hover:text-on-surface transition-colors"
              >
                Términos de Hospedaje
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
