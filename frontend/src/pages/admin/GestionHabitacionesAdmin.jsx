import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { formatARS, ROOM_CATEGORIES } from '../../constants/roomsCatalog';
import {
  actualizarHabitacion,
  crearHabitacion,
  eliminarHabitacion,
  fetchFiltrosHabitaciones,
  fetchHabitacionesAdmin,
  fetchResumenEstadosHabitaciones,
  ROOM_STATUS_META,
  ROOM_STATUS_OPTIONS,
} from '../../services/habitacionesService';

const PAGE_SIZE = 10;

const EMPTY_FORM = {
  numero: '',
  nombre: '',
  piso: '1',
  tipo: ROOM_CATEGORIES[0].dbTipo,
  capacidad: '2',
  precio_noche: String(ROOM_CATEGORIES[0].defaultPriceARS),
  estado: 'abierta',
  descripcion: '',
};

function getStatusMeta(estado) {
  return (
    ROOM_STATUS_META[estado] ?? {
      label: estado ?? 'Sin estado',
      badge: 'bg-surface-container-high text-on-surface-variant',
    }
  );
}

function GestionHabitacionesAdmin() {
  const [rooms, setRooms] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [stats, setStats] = useState({
    total: 0,
    open: 0,
    occupied: 0,
    maintenance: 0,
  });
  const [dbTipos, setDbTipos] = useState([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);
  const [formState, setFormState] = useState(EMPTY_FORM);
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

  // Resumen global y opciones de tipo desde Supabase
  useEffect(() => {
    let cancelled = false;

    Promise.all([
      fetchResumenEstadosHabitaciones(),
      fetchFiltrosHabitaciones(),
    ])
      .then(([resumen, filtros]) => {
        if (cancelled) return;
        setStats({
          total: resumen.total,
          open: resumen.open,
          occupied: resumen.occupied,
          maintenance: resumen.maintenance + resumen.closed,
        });
        setDbTipos(filtros.tipos);
      })
      .catch(() => {
        // El error principal de listado informará si falla la consulta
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
        const { data, total } = await fetchHabitacionesAdmin({
          busqueda: debouncedSearch,
          tipo: typeFilter,
          estado: statusFilter,
          page,
          pageSize: PAGE_SIZE,
        });

        if (cancelled || currentRequestId !== requestIdRef.current) return;
        setRooms(data);
        setTotalCount(total);
      } catch (err) {
        if (cancelled || currentRequestId !== requestIdRef.current) return;
        setError(
          err instanceof Error
            ? err.message
            : 'No se pudieron consultar las habitaciones en la base de datos.'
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
  }, [debouncedSearch, typeFilter, statusFilter, page, refreshTick]);

  const mergedTypeOptions = useMemo(() => {
    const set = new Set(ROOM_CATEGORIES.map((c) => c.dbTipo));
    for (const t of dbTipos) {
      if (t) set.add(t);
    }
    return [...set];
  }, [dbTipos]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  const openCreateModal = () => {
    setEditingRoom(null);
    setFormState(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (room) => {
    setEditingRoom(room);
    setFormState({
      numero: room.numero ?? '',
      nombre: room.nombre ?? '',
      piso: String(room.piso ?? 1),
      tipo: room.tipo ?? ROOM_CATEGORIES[0].dbTipo,
      capacidad: String(room.capacidad ?? 2),
      precio_noche: String(room.precio_noche ?? 0),
      estado: room.estado ?? 'abierta',
      descripcion: room.descripcion ?? '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const closeModal = () => {
    if (submitting) return;
    setModalOpen(false);
    setEditingRoom(null);
    setFormState(EMPTY_FORM);
    setFormError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError('');

    try {
      if (editingRoom) {
        await actualizarHabitacion(editingRoom.id, formState);
      } else {
        await crearHabitacion(formState);
      }
      setModalOpen(false);
      setEditingRoom(null);
      setFormState(EMPTY_FORM);
      setRefreshTick((prev) => prev + 1);
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'No se pudo guardar la habitación en la base de datos.'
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
      await eliminarHabitacion(deleteTarget.id);
      setDeleteTarget(null);
      setRefreshTick((prev) => prev + 1);
    } catch (err) {
      setDeleteError(
        err instanceof Error
          ? err.message
          : 'No se pudo eliminar la habitación.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' || typeFilter !== 'all' || statusFilter !== 'all';

  const handleResetFilters = () => {
    setSearchQuery('');
    setDebouncedSearch('');
    setTypeFilter('all');
    setStatusFilter('all');
    setPage(1);
  };

  return (
    <div className="space-y-8">
      {/* Cabecera */}
      <section className="space-y-1.5">
        <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary">
          PORTAL DE ADMINISTRADOR · HAUTE HOSPITALITY
        </p>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl md:text-4xl font-normal text-primary tracking-tight">
              Gestión de Habitaciones
            </h1>
            <p className="text-sm text-on-surface-variant mt-1.5 max-w-2xl">
              Administración centralizada del inventario, tarifas por noche y
              disponibilidad operativa conectada a la base de datos.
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
              className="inline-flex items-center justify-center gap-2 bg-primary text-on-primary hover:bg-secondary transition-all duration-300 rounded-full px-6 py-3 text-xs font-medium hover:-translate-y-0.5 cursor-pointer shadow-sm"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Nueva Habitación</span>
            </button>
          </div>
        </div>
      </section>

      {/* Tarjetas Resumen */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
        <div className="bg-surface-container-low rounded-2xl p-5 border border-outline-variant/30">
          <p className="text-[10px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant">
            Total de Habitaciones
          </p>
          <p className="font-serif text-3xl text-primary mt-1">{stats.total}</p>
        </div>
        <div className="bg-surface-container-low rounded-2xl p-5 border border-outline-variant/30">
          <p className="text-[10px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant">
            Disponibles
          </p>
          <p className="font-serif text-3xl text-secondary mt-1">
            {stats.open}
          </p>
        </div>
        <div className="bg-surface-container-low rounded-2xl p-5 border border-outline-variant/30">
          <p className="text-[10px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant">
            Ocupadas
          </p>
          <p className="font-serif text-3xl text-primary mt-1">
            {stats.occupied}
          </p>
        </div>
        <div className="bg-surface-container-low rounded-2xl p-5 border border-outline-variant/30">
          <p className="text-[10px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant">
            Mantenimiento / Cerradas
          </p>
          <p className="font-serif text-3xl text-error mt-1">
            {stats.maintenance}
          </p>
        </div>
      </section>

      {/* Barra de Búsqueda y Filtros */}
      <section className="bg-surface-container-lowest rounded-2xl p-5 ambient-shadow border border-outline-variant/30 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-end">
          <div className="md:col-span-5">
            <label
              htmlFor="admin-room-search"
              className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1.5"
            >
              Buscar Habitación
            </label>
            <div className="relative flex items-center">
              <Search
                className="w-4 h-4 absolute left-0 text-on-surface-variant pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="admin-room-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Número, nombre o tipo de habitación..."
                className="w-full bg-transparent border-0 border-b border-outline-variant focus:border-secondary focus:outline-none pl-7 pr-3 py-2 text-sm text-on-surface placeholder:text-on-surface-variant/60 transition-colors"
              />
            </div>
          </div>

          <div className="md:col-span-4">
            <label
              htmlFor="admin-room-type"
              className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1.5"
            >
              Tipo de Habitación
            </label>
            <select
              id="admin-room-type"
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setPage(1);
              }}
              className="w-full bg-transparent border-0 border-b border-outline-variant focus:border-secondary focus:outline-none py-2 text-sm text-on-surface cursor-pointer"
            >
              <option value="all">Todos los tipos</option>
              {mergedTypeOptions.map((tipo) => (
                <option key={tipo} value={tipo}>
                  {tipo}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="admin-room-status"
              className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1.5"
            >
              Estado
            </label>
            <select
              id="admin-room-status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="w-full bg-transparent border-0 border-b border-outline-variant focus:border-secondary focus:outline-none py-2 text-sm text-on-surface cursor-pointer"
            >
              <option value="all">Todos</option>
              {ROOM_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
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

      {/* Tabla CRUD */}
      <section className="bg-surface-container-lowest rounded-2xl ambient-shadow border border-outline-variant/30 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-low border-b border-outline-variant/40">
                <th className="py-4 px-6 text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant whitespace-nowrap">
                  N° / Nombre
                </th>
                <th className="py-4 px-6 text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant whitespace-nowrap">
                  Tipo de Habitación
                </th>
                <th className="py-4 px-6 text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant">
                  Piso
                </th>
                <th className="py-4 px-6 text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant">
                  Capacidad
                </th>
                <th className="py-4 px-6 text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant whitespace-nowrap">
                  Tarifa / Noche
                </th>
                <th className="py-4 px-6 text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant">
                  Estado
                </th>
                <th className="py-4 px-6 text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant text-right">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30">
              {loading && rooms.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-12 px-6 text-center text-sm text-on-surface-variant"
                  >
                    Consultando habitaciones en la base de datos...
                  </td>
                </tr>
              ) : rooms.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-10 px-6 text-center text-sm text-on-surface-variant"
                  >
                    {hasActiveFilters
                      ? 'No se encontraron habitaciones en la base de datos con los criterios seleccionados.'
                      : 'No hay habitaciones activas registradas.'}
                  </td>
                </tr>
              ) : (
                rooms.map((room) => {
                  const statusMeta = getStatusMeta(room.estado);
                  return (
                    <tr
                      key={room.id}
                      className="hover:bg-surface-container-low/50 transition-colors"
                    >
                      <td className="py-4 px-6 whitespace-nowrap">
                        <div className="text-sm font-semibold text-primary">
                          {room.numero} · {room.nombre}
                        </div>
                        {room.descripcion && (
                          <div className="text-xs text-on-surface-variant max-w-[260px] truncate">
                            {room.descripcion}
                          </div>
                        )}
                      </td>
                      <td className="py-4 px-6 text-sm text-on-surface whitespace-nowrap">
                        {room.tipo}
                      </td>
                      <td className="py-4 px-6 text-sm text-on-surface-variant whitespace-nowrap">
                        Piso {room.piso}
                      </td>
                      <td className="py-4 px-6 text-sm text-on-surface-variant whitespace-nowrap">
                        {room.capacidad}{' '}
                        {room.capacidad === 1 ? 'huésped' : 'huéspedes'}
                      </td>
                      <td className="py-4 px-6 whitespace-nowrap">
                        <span className="font-serif text-xl font-semibold text-primary">
                          {formatARS(room.precio_noche)}
                        </span>
                      </td>
                      <td className="py-4 px-6 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${statusMeta.badge}`}
                        >
                          {statusMeta.label}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(room)}
                            aria-label={`Editar habitación ${room.numero}`}
                            title="Editar habitación"
                            className="p-2 rounded-full text-on-surface-variant hover:text-secondary hover:bg-surface-container-high transition-colors cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteError('');
                              setDeleteTarget(room);
                            }}
                            aria-label={`Eliminar habitación ${room.numero}`}
                            title="Eliminar habitación"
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
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-6 py-4 bg-surface-container-low/60 border-t border-outline-variant/30">
          <p className="text-xs text-on-surface-variant">
            Mostrando <strong className="text-on-surface">{rooms.length}</strong> de{' '}
            <strong className="text-on-surface">{totalCount}</strong> habitaciones
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 rounded-full text-xs font-medium text-on-surface-variant hover:text-primary hover:bg-surface-container-high transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Anterior
            </button>
            <span className="px-3 py-1 rounded-full text-xs font-medium bg-primary text-on-primary">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1.5 rounded-full text-xs font-medium text-on-surface-variant hover:text-primary hover:bg-surface-container-high transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Siguiente
            </button>
          </div>
        </div>
      </section>

      {/* Modal Crear / Editar Habitación */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-room-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-primary/40 backdrop-blur-sm p-4"
        >
          <div className="bg-surface-container-lowest rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 md:p-8 ambient-shadow border border-outline-variant/30">
            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary">
                  INVENTARIO
                </p>
                <h2
                  id="admin-room-modal-title"
                  className="font-serif text-2xl font-semibold text-primary mt-0.5"
                >
                  {editingRoom
                    ? `Editar Habitación ${formState.numero}`
                    : 'Nueva Habitación'}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Cerrar modal"
                className="p-2 rounded-full hover:bg-surface-container-low text-on-surface-variant transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="modal-room-number"
                    className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1"
                  >
                    N° Habitación
                  </label>
                  <input
                    id="modal-room-number"
                    type="text"
                    required
                    placeholder="Ej. 301"
                    value={formState.numero}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        numero: e.target.value,
                      }))
                    }
                    className="w-full bg-transparent border-0 border-b border-outline-variant focus:border-secondary focus:outline-none py-2 text-sm text-on-surface"
                  />
                </div>
                <div>
                  <label
                    htmlFor="modal-room-floor"
                    className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1"
                  >
                    Piso
                  </label>
                  <input
                    id="modal-room-floor"
                    type="number"
                    min={1}
                    max={20}
                    required
                    value={formState.piso}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        piso: e.target.value,
                      }))
                    }
                    className="w-full bg-transparent border-0 border-b border-outline-variant focus:border-secondary focus:outline-none py-2 text-sm text-on-surface"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="modal-room-name"
                    className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1"
                  >
                    Nombre Comercial
                  </label>
                  <input
                    id="modal-room-name"
                    type="text"
                    required
                    placeholder="Ej. Suite Panorámica"
                    value={formState.nombre}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        nombre: e.target.value,
                      }))
                    }
                    className="w-full bg-transparent border-0 border-b border-outline-variant focus:border-secondary focus:outline-none py-2 text-sm text-on-surface"
                  />
                </div>

                <div>
                  <label
                    htmlFor="modal-room-type"
                    className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1"
                  >
                    Tipo de Habitación
                  </label>
                  <select
                    id="modal-room-type"
                    value={formState.tipo}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        tipo: e.target.value,
                      }))
                    }
                    className="w-full bg-transparent border-0 border-b border-outline-variant focus:border-secondary focus:outline-none py-2 text-sm text-on-surface cursor-pointer"
                  >
                    {mergedTypeOptions.map((tipo) => (
                      <option key={tipo} value={tipo}>
                        {tipo}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="modal-room-capacity"
                    className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1"
                  >
                    Capacidad (Huéspedes)
                  </label>
                  <input
                    id="modal-room-capacity"
                    type="number"
                    min={1}
                    max={10}
                    required
                    value={formState.capacidad}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        capacidad: e.target.value,
                      }))
                    }
                    className="w-full bg-transparent border-0 border-b border-outline-variant focus:border-secondary focus:outline-none py-2 text-sm text-on-surface"
                  />
                </div>
                <div>
                  <label
                    htmlFor="modal-room-rate"
                    className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1"
                  >
                    Tarifa / Noche (ARS)
                  </label>
                  <input
                    id="modal-room-rate"
                    type="number"
                    min={1}
                    step={500}
                    required
                    value={formState.precio_noche}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        precio_noche: e.target.value,
                      }))
                    }
                    className="w-full bg-transparent border-0 border-b border-outline-variant focus:border-secondary focus:outline-none py-2 text-sm text-on-surface"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="modal-room-status"
                  className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1"
                >
                  Estado
                </label>
                <select
                  id="modal-room-status"
                  value={formState.estado}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      estado: e.target.value,
                    }))
                  }
                  className="w-full bg-transparent border-0 border-b border-outline-variant focus:border-secondary focus:outline-none py-2 text-sm text-on-surface cursor-pointer"
                >
                  {ROOM_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="modal-room-desc"
                  className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1"
                >
                  Descripción
                </label>
                <textarea
                  id="modal-room-desc"
                  rows={2}
                  placeholder="Detalles de la habitación, camas o vista..."
                  value={formState.descripcion}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      descripcion: e.target.value,
                    }))
                  }
                  className="w-full bg-transparent border-0 border-b border-outline-variant focus:border-secondary focus:outline-none py-2 text-sm text-on-surface resize-y"
                />
              </div>

              {formError && (
                <p className="text-xs text-on-error-container bg-error-container/60 rounded-xl p-3">
                  {formError}
                </p>
              )}

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-full border border-secondary text-primary text-xs font-medium hover:bg-surface-container-low transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 rounded-full bg-primary text-on-primary hover:bg-secondary text-xs font-medium transition-colors cursor-pointer disabled:opacity-60"
                >
                  {submitting ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Confirmar Baja Lógica */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-room-delete-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-primary/40 backdrop-blur-sm p-4"
        >
          <div className="bg-surface-container-lowest rounded-2xl w-full max-w-md p-6 ambient-shadow border border-outline-variant/30 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary">
                  CONFIRMAR BAJA
                </p>
                <h2
                  id="admin-room-delete-title"
                  className="font-serif text-2xl font-semibold text-primary mt-0.5"
                >
                  ¿Eliminar habitación {deleteTarget.numero}?
                </h2>
              </div>
              <button
                type="button"
                onClick={() => !submitting && setDeleteTarget(null)}
                aria-label="Cerrar modal"
                className="p-2 rounded-full hover:bg-surface-container-low text-on-surface-variant transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-on-surface-variant">
              La habitación{' '}
              <strong className="text-on-surface">
                {deleteTarget.numero} · {deleteTarget.nombre}
              </strong>{' '}
              se desactivará del inventario activo preservando su historial de
              reservas.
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

export default GestionHabitacionesAdmin;
