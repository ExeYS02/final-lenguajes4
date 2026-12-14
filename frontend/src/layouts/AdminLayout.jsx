import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BedDouble,
  CalendarCheck,
  CalendarDays,
  DoorOpen,
  IdCard,
  LayoutDashboard,
  LogOut,
  Mail,
  Map,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  UserCircle,
  X,
} from 'lucide-react';
import { useAuth } from '../context/useAuth';
import { getRoleLabel } from '../services/authService';

const ADMIN_NAV_SECTIONS = [
  {
    id: 'admin',
    title: null,
    ariaLabel: 'Menú de administrador',
    items: [
      {
        to: '/admin/dashboard',
        label: 'Dashboard',
        Icon: LayoutDashboard,
      },
      {
        to: '/admin/habitaciones',
        label: 'Gestión de Habitaciones',
        Icon: BedDouble,
      },
      {
        to: '/admin/operadores',
        label: 'Gestión de Operadores',
        Icon: IdCard,
      },
    ],
  },
  {
    id: 'usuario',
    title: 'Menú Usuario',
    ariaLabel: 'Menú Usuario',
    items: [
      {
        to: '/admin/usuario/informacion',
        label: 'Información',
        Icon: IdCard,
      },
      {
        to: '/admin/usuario/habitaciones',
        label: 'Tipos de Habitaciones y servicios',
        Icon: BedDouble,
      },
      {
        to: '/admin/usuario/reservar',
        label: 'Reserva de Habitación',
        Icon: CalendarDays,
      },
      {
        to: '/admin/usuario/consulta',
        label: 'Consulta por email',
        Icon: Mail,
      },
    ],
  },
  {
    id: 'operador',
    title: 'Menú Operador',
    ariaLabel: 'Menú Operador',
    items: [
      {
        to: '/admin/operador/habitaciones',
        label: 'Consultar habitaciones (Mapa)',
        Icon: Map,
      },
      {
        to: '/admin/operador/reservas',
        label: 'Consultar y liberar reservas',
        Icon: CalendarCheck,
      },
      {
        to: '/admin/operador/control-habitaciones',
        label: 'Abrir / cerrar habitación',
        Icon: DoorOpen,
      },
      {
        to: '/admin/operador/consultas',
        label: 'Responder mail',
        Icon: Mail,
      },
    ],
  },
];

function AdminLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const { perfil, signOut } = useAuth();

  const displayName =
    `${perfil?.nombre || ''} ${perfil?.apellido || ''}`.trim() ||
    perfil?.email ||
    'Administrador';
  const roleLabel = getRoleLabel(perfil?.rol);
  const initials =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('') || 'AD';

  const handleLogout = async () => {
    setMobileMenuOpen(false);
    try {
      await signOut();
    } finally {
      navigate('/login', { replace: true });
    }
  };

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col">
      {/* TopNavBar del Portal de Administrador */}
      <header className="fixed top-0 left-0 w-full z-50 flex justify-between items-center px-5 md:px-8 lg:px-10 h-[72px] bg-surface/95 backdrop-blur-md border-b border-outline-variant/40 shadow-sm">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
            className="lg:hidden p-2 -ml-2 rounded-full text-primary hover:text-secondary hover:bg-surface-container-low transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>

          <Link
            to="/"
            className="flex items-center gap-3 group"
            title="Volver al sitio público"
          >
            <div className="w-9 h-9 rounded-full bg-brand-charcoal text-brand-gold flex items-center justify-center shadow-sm transition-transform duration-300 group-hover:scale-105 shrink-0">
              <svg
                className="w-4 h-4 fill-current"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d="M12 2C8.69 2 6 4.69 6 8H18C18 4.69 15.31 2 12 2M11 9H13V15H11V9M8 16H16V18H8V16M7 19H17V21H7V19M11 21H13V22H11V21Z" />
              </svg>
            </div>
            <div className="flex flex-col">
              <span className="font-serif text-xl sm:text-2xl font-semibold text-primary tracking-wide leading-none">
                Hotel Mortadela
              </span>
              <span className="text-[9px] uppercase tracking-[0.24em] text-secondary font-semibold mt-0.5">
                Portal de Administrador
              </span>
            </div>
          </Link>
        </div>

        <div className="flex items-center gap-4 md:gap-6">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-surface-container-low border border-outline-variant/40 flex items-center justify-center text-secondary shrink-0">
              <UserCircle className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="hidden sm:flex flex-col text-left">
              <span className="text-sm font-semibold text-on-surface leading-tight">
                {displayName}
              </span>
              <span className="text-[10px] uppercase tracking-[0.14em] font-semibold text-secondary">
                {roleLabel}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 bg-primary text-on-primary hover:bg-secondary transition-all duration-300 rounded-full px-4 sm:px-6 py-2.5 text-xs font-medium tracking-wide hover:-translate-y-0.5 cursor-pointer shadow-sm"
          >
            <span className="hidden sm:inline">Cerrar Sesión</span>
            <LogOut className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Shell Principal */}
      <div className="pt-[72px] flex flex-1 min-h-screen">
        {/* Mobile Backdrop */}
        {mobileMenuOpen && (
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 top-[72px] bg-primary/25 backdrop-blur-xs z-30 lg:hidden"
            aria-hidden="true"
          />
        )}

        {/* SideNavBar colapsable con 3 secciones: Admin, Usuario y Operador */}
        <aside
          className={`fixed lg:sticky top-[72px] left-0 z-40 h-[calc(100vh-72px)] bg-surface-container-low border-r border-outline-variant/40 flex flex-col py-6 px-3.5 transition-all duration-300 shrink-0 ${
            mobileMenuOpen
              ? 'translate-x-0 w-72'
              : '-translate-x-full lg:translate-x-0'
          } ${sidebarCollapsed ? 'lg:w-20' : 'lg:w-72'}`}
        >
          {/* Cabecera fija del Sidebar */}
          <div
            className={`flex items-center px-2 mb-4 shrink-0 ${
              sidebarCollapsed ? 'lg:justify-center' : 'justify-between'
            }`}
          >
            <span
              className={`text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant ${
                sidebarCollapsed ? 'lg:hidden' : ''
              }`}
            >
              Menú de Administrador
            </span>
            <button
              type="button"
              onClick={() => setSidebarCollapsed((prev) => !prev)}
              aria-label={
                sidebarCollapsed ? 'Expandir menú' : 'Colapsar menú'
              }
              title={sidebarCollapsed ? 'Expandir menú' : 'Colapsar menú'}
              className="hidden lg:inline-flex items-center justify-center w-8 h-8 rounded-full hover:bg-surface-container-high text-on-surface-variant hover:text-secondary transition-colors cursor-pointer"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* Lista de secciones con scroll interno independiente */}
          <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-5">
            {ADMIN_NAV_SECTIONS.map((section) => (
              <div
                key={section.id}
                className={
                  section.title
                    ? 'pt-4 border-t border-outline-variant/40 space-y-2'
                    : 'space-y-1.5'
                }
              >
                {section.title && (
                  <p
                    className={`px-2 text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary ${
                      sidebarCollapsed ? 'lg:hidden' : ''
                    }`}
                  >
                    {section.title}
                  </p>
                )}

                <nav
                  aria-label={section.ariaLabel}
                  className="flex flex-col gap-1"
                >
                  {section.items.map(({ to, label, Icon }) => (
                    <NavLink
                      key={to}
                      to={to}
                      onClick={() => setMobileMenuOpen(false)}
                      title={sidebarCollapsed ? label : undefined}
                      className={({ isActive }) =>
                        `flex items-center gap-3 py-2.5 rounded-r-xl transition-all duration-200 text-[13px] ${
                          sidebarCollapsed
                            ? 'lg:justify-center lg:px-0 px-3'
                            : 'px-3'
                        } ${
                          isActive
                            ? 'text-primary font-semibold border-l-2 border-secondary bg-surface-container-lowest/80 shadow-xs'
                            : 'text-on-surface-variant border-l-2 border-transparent hover:text-secondary hover:bg-surface-container/60'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <Icon
                            className={`w-[18px] h-[18px] shrink-0 ${
                              isActive ? 'text-secondary' : ''
                            }`}
                            aria-hidden="true"
                          />
                          <span
                            className={`leading-snug ${
                              sidebarCollapsed ? 'lg:hidden' : ''
                            }`}
                          >
                            {label}
                          </span>
                        </>
                      )}
                    </NavLink>
                  ))}
                </nav>
              </div>
            ))}
          </div>

          {/* Pie fijo del Sidebar */}
          <div className="pt-4 mt-4 border-t border-outline-variant/40 space-y-3 shrink-0">
            <div
              className={`flex items-center gap-3 px-2 ${
                sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''
              }`}
            >
              <div className="w-9 h-9 rounded-full bg-secondary-container text-on-secondary-fixed flex items-center justify-center text-xs font-semibold shrink-0">
                {initials}
              </div>
              <div
                className={`overflow-hidden ${
                  sidebarCollapsed ? 'lg:hidden' : ''
                }`}
              >
                <p className="text-xs font-semibold text-on-surface leading-tight truncate">
                  {displayName}
                </p>
                <p className="text-[11px] text-on-surface-variant truncate">
                  {roleLabel}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              title={sidebarCollapsed ? 'Cerrar Sesión' : undefined}
              className={`w-full flex items-center gap-3 py-2.5 rounded-xl text-[13px] font-medium text-on-surface-variant hover:text-secondary hover:bg-surface-container/60 transition-colors cursor-pointer ${
                sidebarCollapsed ? 'lg:justify-center lg:px-0 px-3' : 'px-3'
              }`}
            >
              <LogOut
                className="w-[18px] h-[18px] shrink-0"
                aria-hidden="true"
              />
              <span className={sidebarCollapsed ? 'lg:hidden' : ''}>
                Cerrar Sesión
              </span>
            </button>
          </div>
        </aside>

        {/* Contenido Principal */}
        <main className="flex-1 min-w-0 px-5 md:px-8 lg:px-12 py-8 lg:py-10">
          <div className="max-w-[1380px] mx-auto w-full">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;
