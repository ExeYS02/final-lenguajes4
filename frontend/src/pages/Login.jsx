import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Compass,
  Eye,
  EyeOff,
  Headphones,
  KeyRound,
  LockOpen,
  Mail,
  Phone,
  ShieldCheck,
  Ticket,
  User,
  UserCheck,
  UserCog,
} from 'lucide-react';
import SafeImage from '../components/SafeImage';

function Login() {
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [activeTab, setActiveTab] = useState('credentials');
  const [showPassword, setShowPassword] = useState(false);
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);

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
                Portal Integral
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
              <span>Atención Personalizada</span>
            </Link>
          </div>

          <div className="max-w-md w-full mx-auto">
            {isRegisterMode ? (
              <>
                <div className="mb-8">
                  <span className="text-[11px] uppercase text-secondary font-semibold tracking-[0.2em] block mb-2">
                    Nuevo Registro
                  </span>
                  <h1 className="font-serif text-4xl text-on-surface tracking-tight mb-2">
                    Crear cuenta
                  </h1>
                  <p className="text-sm text-on-surface-variant leading-relaxed">
                    Complete los siguientes campos con sus datos personales para
                    registrarse en el sistema.
                  </p>
                </div>

                <form
                  className="space-y-5"
                  onSubmit={(e) => e.preventDefault()}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="register-nombre"
                        className="block text-[11px] uppercase tracking-wider text-on-surface-variant font-semibold mb-1.5"
                      >
                        Nombre
                      </label>
                      <div className="relative group">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-outline group-focus-within:text-secondary transition-colors">
                          <User className="w-4 h-4" aria-hidden="true" />
                        </div>
                        <input
                          id="register-nombre"
                          name="nombre"
                          type="text"
                          placeholder="Su nombre"
                          required
                          className="w-full pl-10 pr-4 py-3 bg-surface-container-low rounded-xl border border-brand-sand/60 text-on-surface text-sm placeholder:text-outline/70 focus:outline-none focus:bg-surface-container-lowest focus:border-brand-gold focus:shadow-md transition-all duration-300"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="register-apellido"
                        className="block text-[11px] uppercase tracking-wider text-on-surface-variant font-semibold mb-1.5"
                      >
                        Apellido
                      </label>
                      <div className="relative group">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-outline group-focus-within:text-secondary transition-colors">
                          <User className="w-4 h-4" aria-hidden="true" />
                        </div>
                        <input
                          id="register-apellido"
                          name="apellido"
                          type="text"
                          placeholder="Su apellido"
                          required
                          className="w-full pl-10 pr-4 py-3 bg-surface-container-low rounded-xl border border-brand-sand/60 text-on-surface text-sm placeholder:text-outline/70 focus:outline-none focus:bg-surface-container-lowest focus:border-brand-gold focus:shadow-md transition-all duration-300"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="register-email"
                      className="block text-[11px] uppercase tracking-wider text-on-surface-variant font-semibold mb-1.5"
                    >
                      Email
                    </label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-outline group-focus-within:text-secondary transition-colors">
                        <Mail className="w-4 h-4" aria-hidden="true" />
                      </div>
                      <input
                        id="register-email"
                        name="email"
                        type="email"
                        placeholder="su-cuenta@correo.com"
                        required
                        className="w-full pl-10 pr-4 py-3 bg-surface-container-low rounded-xl border border-brand-sand/60 text-on-surface text-sm placeholder:text-outline/70 focus:outline-none focus:bg-surface-container-lowest focus:border-brand-gold focus:shadow-md transition-all duration-300"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="register-telefono"
                      className="block text-[11px] uppercase tracking-wider text-on-surface-variant font-semibold mb-1.5"
                    >
                      Teléfono
                    </label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-outline group-focus-within:text-secondary transition-colors">
                        <Phone className="w-4 h-4" aria-hidden="true" />
                      </div>
                      <input
                        id="register-telefono"
                        name="telefono"
                        type="tel"
                        placeholder="Ej. +54 11 1234-5678"
                        required
                        className="w-full pl-10 pr-4 py-3 bg-surface-container-low rounded-xl border border-brand-sand/60 text-on-surface text-sm placeholder:text-outline/70 focus:outline-none focus:bg-surface-container-lowest focus:border-brand-gold focus:shadow-md transition-all duration-300"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="register-password"
                      className="block text-[11px] uppercase tracking-wider text-on-surface-variant font-semibold mb-1.5"
                    >
                      Contraseña
                    </label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-outline group-focus-within:text-secondary transition-colors">
                        <LockOpen className="w-4 h-4" aria-hidden="true" />
                      </div>
                      <input
                        id="register-password"
                        name="password"
                        type={showRegisterPassword ? 'text' : 'password'}
                        placeholder="••••••••••••"
                        minLength={6}
                        required
                        className="w-full pl-10 pr-12 py-3 bg-surface-container-low rounded-xl border border-brand-sand/60 text-on-surface text-sm placeholder:text-outline/70 focus:outline-none focus:bg-surface-container-lowest focus:border-brand-gold focus:shadow-md transition-all duration-300"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegisterPassword((prev) => !prev)}
                        aria-label="Alternar visibilidad de contraseña"
                        className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-outline hover:text-on-surface transition-colors cursor-pointer"
                      >
                        {showRegisterPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      className="w-full group py-3.5 px-8 rounded-full bg-primary text-on-primary text-xs uppercase tracking-[0.2em] font-semibold transition-all duration-300 hover:bg-secondary shadow-lg hover:shadow-xl active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>Confirmar registración</span>
                      <ArrowRight
                        className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </button>
                  </div>

                  <p className="text-center text-xs text-on-surface-variant pt-1">
                    ¿Ya eres cliente habitual?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setIsRegisterMode(false);
                        setActiveTab('credentials');
                      }}
                      className="text-secondary font-semibold hover:text-on-surface transition-colors underline underline-offset-4 decoration-secondary-fixed cursor-pointer"
                    >
                      Inicia Sesión
                    </button>
                  </p>
                </form>
              </>
            ) : (
              <>
                <div className="mb-8">
                  <span className="text-[11px] uppercase text-secondary font-semibold tracking-[0.2em] block mb-2">
                    Bienvenido
                  </span>
                  <h1 className="font-serif text-4xl text-on-surface tracking-tight mb-2">
                    Acceso al sistema
                  </h1>
                  <p className="text-sm text-on-surface-variant leading-relaxed">
                    Ingrese sus credenciales para ingresar a su portal
                    personalizado y poder realizar las acciones que necesite.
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
                    Ingreso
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

                {/* Formulario 1: Ingreso */}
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
                          Correo Electrónico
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

                    <p className="text-center text-xs text-on-surface-variant pt-1">
                      ¿Todavía no tienes cuenta?{' '}
                      <button
                        type="button"
                        onClick={() => setIsRegisterMode(true)}
                        className="text-secondary font-semibold hover:text-on-surface transition-colors underline underline-offset-4 decoration-secondary-fixed cursor-pointer"
                      >
                        Registrate
                      </button>
                    </p>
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
              </>
            )}

            {/* Acceso provisional a Portales (eliminar al configurar Auth) */}
            <div className="mt-6 pt-5 border-t border-dashed border-brand-gold/60">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-[10px] uppercase tracking-[0.16em] font-semibold text-brand-bronze">
                  Acceso provisional de desarrollo
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-secondary-fixed/70 text-on-secondary-fixed font-semibold">
                  Temporal
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <Link
                  to="/usuario/informacion"
                  className="py-2.5 px-3 rounded-full border border-brand-gold bg-surface-container-low hover:bg-secondary-fixed/40 text-on-surface text-[11px] uppercase tracking-[0.1em] font-semibold transition-all duration-300 flex items-center justify-center gap-1.5"
                >
                  <User className="w-3.5 h-3.5 text-secondary shrink-0" aria-hidden="true" />
                  <span>Usuario</span>
                </Link>
                <Link
                  to="/operador/habitaciones"
                  className="py-2.5 px-3 rounded-full border border-brand-gold bg-surface-container-low hover:bg-secondary-fixed/40 text-on-surface text-[11px] uppercase tracking-[0.1em] font-semibold transition-all duration-300 flex items-center justify-center gap-1.5"
                >
                  <UserCog className="w-3.5 h-3.5 text-secondary shrink-0" aria-hidden="true" />
                  <span>Operador</span>
                </Link>
                <Link
                  to="/admin/dashboard"
                  className="py-2.5 px-3 rounded-full border border-brand-gold bg-surface-container-low hover:bg-secondary-fixed/40 text-on-surface text-[11px] uppercase tracking-[0.1em] font-semibold transition-all duration-300 flex items-center justify-center gap-1.5"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-secondary shrink-0" aria-hidden="true" />
                  <span>Admin</span>
                </Link>
              </div>
            </div>

            {/* Insignia Portal Seguro */}
            <div className="mt-8 flex justify-center">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-surface-container-low border border-brand-sand/60 text-[11px] text-on-surface-variant uppercase tracking-[0.14em] font-semibold">
                <ShieldCheck
                  className="w-4 h-4 text-secondary shrink-0"
                  aria-hidden="true"
                />
                <span>Portal Seguro</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
