import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  UserX,
  Users,
  X,
} from 'lucide-react';
import {
  actualizarOperador,
  crearOperador,
  eliminarOperador,
  fetchOperadores,
  fetchResumenOperadores,
} from '../../services/operadoresService';

const PAGE_SIZE = 10;

const EMPTY_FORM = {
  nombre: '',
  apellido: '',
  email: '',
  telefono: '',
  password: '',
  activo: true,
};

function getFullName(op) {
  const full = `${op.nombre ?? ''} ${op.apellido ?? ''}`.trim();
  return full || op.email || 'Operador';
}

function getInitials(fullName) {
  return fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}

function formatDate(iso) {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('es-AR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function GestionOperadoresAdmin() {
  const [operators, setOperators] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [stats, setStats] = useState({ total: 0, active: 0, inactive: 0 });

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [orderFilter, setOrderFilter] = useState('recientes');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingOperator, setEditingOperator] = useState(null);
  const [formState, setFormState] = useState(EMPTY_FORM);
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState('');

  const requestIdRef = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Resumen global de operadores
  useEffect(() => {
    let cancelled = false;

    fetchResumenOperadores()
      .then((resumen) => {
        if (!cancelled) setStats(resumen);
      })
      .catch(() => {
        // El error principal del listado informará al usuario
      });

    return () => {
      cancelled = true;
    };
  }, [refreshTick]);

  // Listado paginado y filtrado desde Supabase
  useEffect(() => {
    let cancelled = false;
    const currentRequestId = ++requestIdRef.current;

    async function run() {
      await Promise.resolve();
      if (cancelled) return;

      setLoading(true);
      setError('');

      try {
        const { data, total } = await fetchOperadores({
          busqueda: debouncedSearch,
          estado: statusFilter,
          orden: orderFilter,
          page,
          pageSize: PAGE_SIZE,
        });

        if (cancelled || currentRequestId !== requestIdRef.current) return;
        setOperators(data);
        setTotalCount(total);
      } catch (err) {
        if (cancelled || currentRequestId !== requestIdRef.current) return;
        setError(
          err instanceof Error
            ? err.message
            : 'No se pudieron consultar los operadores en la base de datos.'
        );
      } finally {
        if (!cancelled && currentRequestId === requestIdRef.current) {
          setLoading(false);
        }
      }
    }

    run();
    return () => {
      cancelled = true;
    };
  }, [debouncedSearch, statusFilter, orderFilter, page, refreshTick]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  const openCreateModal = () => {
    setEditingOperator(null);
    setFormState(EMPTY_FORM);
    setShowPassword(false);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (op) => {
    setEditingOperator(op);
    setFormState({
      nombre: op.nombre ?? '',
      apellido: op.apellido ?? '',
      email: op.email ?? '',
      telefono: op.telefono ?? '',
      password: '',
      activo: op.activo !== false,
    });
    setShowPassword(false);
    setFormError('');
    setModalOpen(true);
  };

  const closeModal = () => {
    if (submitting) return;
    setModalOpen(false);
    setEditingOperator(null);
    setFormState(EMPTY_FORM);
    setFormError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError('');

    try {
      if (editingOperator) {
        await actualizarOperador(editingOperator.id, formState);
      } else {
        if (formState.password.length < 6) {
          throw new Error('La contraseña debe tener al menos 6 caracteres.');
        }
        await crearOperador(formState);
      }

      setModalOpen(false);
      setEditingOperator(null);
      setFormState(EMPTY_FORM);
      setRefreshTick((prev) => prev + 1);
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'No se pudo guardar el operador.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);
    setDeleteError('');

    try {
      await eliminarOperador(deleteTarget.id);
      setDeleteTarget(null);
      setRefreshTick((prev) => prev + 1);
    } catch (err) {
      setDeleteError(
        err instanceof Error
          ? err.message
          : 'No se pudo eliminar el operador.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    statusFilter !== 'all' ||
    orderFilter !== 'recientes';

  const handleResetFilters = () => {
    setSearchQuery('');
    setDebouncedSearch('');
    setStatusFilter('all');
    setOrderFilter('recientes');
    setPage(1);
  };

  return (
    <div className="space-y-8">
      {/* Cabecera */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-5">
        <div className="max-w-2xl">
          <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary mb-1.5">
            PORTAL DE ADMINISTRADOR · HAUTE HOSPITALITY
          </p>
          <h1 className="font-serif text-3xl md:text-4xl font-normal text-on-surface tracking-tight mb-2">
            Gestión de Operadores
          </h1>
          <p className="text-sm text-on-surface-variant">
            Administración de cuentas, datos de contacto y estado operativo del
            equipo de recepción desde la base de datos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setRefreshTick((prev) => prev + 1)}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-full bg-surface-container-lowest border border-outline-variant/60 text-xs font-medium text-primary hover:border-secondary hover:text-secondary transition-colors cursor-pointer disabled:opacity-60"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Actualizar</span>
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 bg-primary text-on-primary rounded-full px-6 py-3 text-xs font-medium hover:bg-secondary hover:-translate-y-0.5 transition-all duration-300 ambient-shadow cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Nuevo Operador</span>
          </button>
        </div>
      </section>

      {/* 3 Tarjetas Resumen */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="bg-surface-container-low rounded-2xl p-6 border border-primary/5 flex items-center justify-between gap-4 hover:bg-surface-container transition-colors">
          <div>
            <p className="text-[10px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1">
              Total Operadores
            </p>
            <p className="font-serif text-4xl text-on-surface">{stats.total}</p>
          </div>
          <div className="w-12 h-12 rounded-full bg-surface-container-lowest flex items-center justify-center text-secondary border border-primary/5 shrink-0">
            <Users className="w-5 h-5" aria-hidden="true" />
          </div>
        </div>

        <div className="bg-surface-container-low rounded-2xl p-6 border border-primary/5 flex items-center justify-between gap-4 hover:bg-surface-container transition-colors">
          <div>
            <p className="text-[10px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1">
              Activos / En Turno
            </p>
            <p className="font-serif text-4xl text-on-surface">
              {stats.active}
            </p>
          </div>
          <div className="w-12 h-12 rounded-full bg-secondary-container/70 flex items-center justify-center text-on-secondary-fixed border border-secondary/20 shrink-0">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
          </div>
        </div>

        <div className="bg-surface-container-low rounded-2xl p-6 border border-primary/5 flex items-center justify-between gap-4 hover:bg-surface-container transition-colors">
          <div>
            <p className="text-[10px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1">
              Inactivos / Licencia
            </p>
            <p className="font-serif text-4xl text-on-surface">
              {stats.inactive}
            </p>
          </div>
          <div className="w-12 h-12 rounded-full bg-surface-container-lowest flex items-center justify-center text-on-surface-variant border border-primary/5 shrink-0">
            <UserX className="w-5 h-5" aria-hidden="true" />
          </div>
        </div>
      </section>

      {/* Barra de Búsqueda y Filtros */}
      <section className="bg-surface-container-lowest rounded-2xl p-5 border border-primary/5 ambient-shadow space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-end">
          <div className="md:col-span-6">
            <label
              htmlFor="admin-op-search"
              className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1.5"
            >
              Búsqueda
            </label>
            <div className="relative flex items-center">
              <Search
                className="w-4 h-4 absolute left-0 text-on-surface-variant pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="admin-op-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por nombre, apellido, email o teléfono..."
                className="w-full bg-transparent border-0 border-b border-primary/20 focus:border-secondary focus:outline-none pl-7 pr-3 py-2 text-sm text-on-surface placeholder:text-on-surface-variant/60 transition-colors"
              />
            </div>
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="admin-op-status"
              className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1.5"
            >
              Estado
            </label>
            <select
              id="admin-op-status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="w-full bg-transparent border-0 border-b border-primary/20 focus:border-secondary focus:outline-none py-2 text-sm text-on-surface cursor-pointer"
            >
              <option value="all">Todos</option>
              <option value="activo">Activo</option>
              <option value="inactivo">Inactivo</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="admin-op-order"
              className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1.5"
            >
              Ordenar por
            </label>
            <select
              id="admin-op-order"
              value={orderFilter}
              onChange={(e) => {
                setOrderFilter(e.target.value);
                setPage(1);
              }}
              className="w-full bg-transparent border-0 border-b border-primary/20 focus:border-secondary focus:outline-none py-2 text-sm text-on-surface cursor-pointer"
            >
              <option value="recientes">Más recientes</option>
              <option value="nombre">Nombre (A-Z)</option>
            </select>
          </div>
        </div>

        {hasActiveFilters && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-secondary hover:text-primary transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Limpiar filtros</span>
            </button>
          </div>
        )}
      </section>

      {/* Error */}
      {error && (
        <section
          role="alert"
          className="bg-error-container/60 border border-error/30 rounded-2xl p-5 flex items-center gap-3 text-on-error-container"
        >
          <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
          <p className="text-xs font-medium">{error}</p>
        </section>
      )}

      {/* Tabla CRUD de Operadores */}
      <section className="bg-surface-container-lowest rounded-2xl border border-primary/5 ambient-shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-low border-b border-primary/10">
                <th className="py-4 px-6 text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant">
                  Operador
                </th>
                <th className="py-4 px-6 text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant">
                  Email
                </th>
                <th className="py-4 px-6 text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant">
                  Teléfono
                </th>
                <th className="py-4 px-6 text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant">
                  Fecha de alta
                </th>
                <th className="py-4 px-6 text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant">
                  Estado
                </th>
                <th className="py-4 px-6 text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant text-right">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-primary/5">
              {loading && operators.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-12 px-6 text-center text-sm text-on-surface-variant"
                  >
                    Consultando operadores en la base de datos...
                  </td>
                </tr>
              ) : operators.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 px-6 text-center text-sm text-on-surface-variant"
                  >
                    {hasActiveFilters
                      ? 'No se encontraron operadores en la base de datos con los criterios seleccionados.'
                      : 'No hay operadores registrados todavía.'}
                  </td>
                </tr>
              ) : (
                operators.map((op, index) => {
                  const fullName = getFullName(op);
                  const isActive = op.activo !== false;
                  return (
                    <tr
                      key={op.id}
                      className="hover:bg-surface-container-low/60 transition-colors"
                    >
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3.5">
                          <div
                            className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 ${
                              index % 2 === 0
                                ? 'bg-secondary-container text-on-secondary-fixed'
                                : 'bg-surface-container-high text-on-surface'
                            }`}
                          >
                            {getInitials(fullName)}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-on-surface whitespace-nowrap">
                              {fullName}
                            </p>
                            <p className="text-xs text-on-surface-variant whitespace-nowrap">
                              ID #{op.id.slice(0, 8).toUpperCase()}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-sm text-on-surface-variant">
                        {op.email || '—'}
                      </td>
                      <td className="py-4 px-6 text-sm text-on-surface-variant whitespace-nowrap">
                        {op.telefono || '—'}
                      </td>
                      <td className="py-4 px-6 text-sm text-on-surface-variant whitespace-nowrap">
                        {formatDate(op.created_at)}
                      </td>
                      <td className="py-4 px-6 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${
                            isActive
                              ? 'bg-secondary-container/70 text-on-secondary-fixed'
                              : 'bg-surface-container-high text-on-surface-variant'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isActive ? 'bg-secondary' : 'bg-outline'
                            }`}
                          />
                          {isActive ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(op)}
                            aria-label={`Editar operador ${fullName}`}
                            title="Editar operador"
                            className="p-2 rounded-full text-on-surface-variant hover:text-secondary hover:bg-surface-container transition-colors cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteError('');
                              setDeleteTarget(op);
                            }}
                            aria-label={`Eliminar operador ${fullName}`}
                            title="Eliminar operador"
                            className="p-2 rounded-full text-on-surface-variant hover:text-error hover:bg-error-container/40 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Paginación real */}
        <div className="px-6 py-4 bg-surface-container-low border-t border-primary/10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-on-surface-variant">
            Mostrando{' '}
            <strong className="text-on-surface">{operators.length}</strong> de{' '}
            <strong className="text-on-surface">{totalCount}</strong> operadores
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3.5 py-1.5 rounded-full text-xs font-medium text-on-surface-variant hover:bg-surface-container-high transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Anterior
            </button>
            <span className="px-3 py-1 rounded-full bg-primary text-on-primary text-xs font-medium">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3.5 py-1.5 rounded-full text-xs font-medium text-on-surface-variant hover:bg-surface-container-high transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Siguiente
            </button>
          </div>
        </div>
      </section>

      {/* Modal: Nuevo / Editar Operador */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-op-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-primary/40 backdrop-blur-sm p-4"
        >
          <div className="bg-surface-container-lowest rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 md:p-8 ambient-shadow border border-primary/10">
            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary mb-1">
                  {editingOperator ? 'EDICIÓN DE PERSONAL' : 'ALTA DE PERSONAL'}
                </p>
                <h2
                  id="admin-op-modal-title"
                  className="font-serif text-2xl font-semibold text-on-surface"
                >
                  {editingOperator ? 'Editar Operador' : 'Nuevo Operador'}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Cerrar modal"
                className="p-2 rounded-full text-on-surface-variant hover:bg-surface-container transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="modal-op-nombre"
                    className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1"
                  >
                    Nombre
                  </label>
                  <input
                    id="modal-op-nombre"
                    type="text"
                    required
                    placeholder="Ej. Lucía"
                    value={formState.nombre}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        nombre: e.target.value,
                      }))
                    }
                    className="w-full bg-transparent border-0 border-b border-primary/20 focus:border-secondary focus:outline-none py-2 text-sm text-on-surface"
                  />
                </div>
                <div>
                  <label
                    htmlFor="modal-op-apellido"
                    className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1"
                  >
                    Apellido
                  </label>
                  <input
                    id="modal-op-apellido"
                    type="text"
                    required
                    placeholder="Ej. Fernández"
                    value={formState.apellido}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        apellido: e.target.value,
                      }))
                    }
                    className="w-full bg-transparent border-0 border-b border-primary/20 focus:border-secondary focus:outline-none py-2 text-sm text-on-surface"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="modal-op-email"
                    className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1"
                  >
                    Email
                  </label>
                  <input
                    id="modal-op-email"
                    type="email"
                    required
                    disabled={Boolean(editingOperator)}
                    placeholder="operador@hotelmortadela.com"
                    value={formState.email}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        email: e.target.value,
                      }))
                    }
                    className="w-full bg-transparent border-0 border-b border-primary/20 focus:border-secondary focus:outline-none py-2 text-sm text-on-surface disabled:opacity-60"
                  />
                </div>
                <div>
                  <label
                    htmlFor="modal-op-phone"
                    className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1"
                  >
                    Teléfono
                  </label>
                  <input
                    id="modal-op-phone"
                    type="tel"
                    placeholder="+54 11 4321-0000"
                    value={formState.telefono}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        telefono: e.target.value,
                      }))
                    }
                    className="w-full bg-transparent border-0 border-b border-primary/20 focus:border-secondary focus:outline-none py-2 text-sm text-on-surface"
                  />
                </div>
              </div>

              {!editingOperator ? (
                <div>
                  <label
                    htmlFor="modal-op-password"
                    className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1"
                  >
                    Contraseña inicial (mín. 6 caracteres)
                  </label>
                  <div className="relative">
                    <input
                      id="modal-op-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      placeholder="••••••••"
                      value={formState.password}
                      onChange={(e) =>
                        setFormState((prev) => ({
                          ...prev,
                          password: e.target.value,
                        }))
                      }
                      className="w-full bg-transparent border-0 border-b border-primary/20 focus:border-secondary focus:outline-none py-2 pr-9 text-sm text-on-surface"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label="Alternar visibilidad de contraseña"
                      className="absolute right-0 top-1/2 -translate-y-1/2 p-1.5 text-on-surface-variant hover:text-primary cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <label
                    htmlFor="modal-op-status"
                    className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1"
                  >
                    Estado
                  </label>
                  <select
                    id="modal-op-status"
                    value={formState.activo ? 'activo' : 'inactivo'}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        activo: e.target.value === 'activo',
                      }))
                    }
                    className="w-full bg-transparent border-0 border-b border-primary/20 focus:border-secondary focus:outline-none py-2 text-sm text-on-surface cursor-pointer"
                  >
                    <option value="activo">Activo</option>
                    <option value="inactivo">Inactivo</option>
                  </select>
                </div>
              )}

              {formError && (
                <p className="text-xs text-on-error-container bg-error-container/60 rounded-xl p-3">
                  {formError}
                </p>
              )}

              <div className="flex items-center justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={submitting}
                  className="px-6 py-2.5 rounded-full border border-secondary text-on-surface text-xs font-medium hover:bg-surface-container-low transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-7 py-2.5 rounded-full bg-primary text-on-primary text-xs font-medium hover:bg-secondary transition-colors cursor-pointer disabled:opacity-60"
                >
                  {submitting ? 'Guardando...' : 'Guardar Operador'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Confirmar eliminación */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-op-delete-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-primary/40 backdrop-blur-sm p-4"
        >
          <div className="bg-surface-container-lowest rounded-2xl w-full max-w-md p-6 ambient-shadow border border-primary/10 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary">
                  CONFIRMAR ELIMINACIÓN
                </p>
                <h2
                  id="admin-op-delete-title"
                  className="font-serif text-2xl font-semibold text-on-surface mt-0.5"
                >
                  ¿Eliminar a {getFullName(deleteTarget)}?
                </h2>
              </div>
              <button
                type="button"
                onClick={() => !submitting && setDeleteTarget(null)}
                aria-label="Cerrar modal"
                className="p-2 rounded-full text-on-surface-variant hover:bg-surface-container transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-on-surface-variant">
              Se eliminará la cuenta de acceso de{' '}
              <strong className="text-on-surface">{deleteTarget.email}</strong>.
              Si preferís conservar el historial, podés editarlo y marcarlo como{' '}
              <strong className="text-on-surface">Inactivo</strong>.
            </p>

            {deleteError && (
              <p className="text-xs text-on-error-container bg-error-container/60 rounded-xl p-3">
                {deleteError}
              </p>
            )}

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={submitting}
                className="px-5 py-2.5 rounded-full border border-outline-variant text-on-surface text-xs font-medium hover:bg-surface-container-low transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={submitting}
                className="px-6 py-2.5 rounded-full bg-error text-on-error text-xs font-medium hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'Eliminando...' : 'Confirmar eliminación'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default GestionOperadoresAdmin;
