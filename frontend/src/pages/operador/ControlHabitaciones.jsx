import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  DoorClosed,
  DoorOpen,
  Lock,
  LockOpen,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  actualizarEstadoHabitacion,
  fetchFiltrosHabitaciones,
  fetchHabitaciones,
  fetchMovimientosHabitaciones,
  fetchResumenEstadosHabitaciones,
  fetchUltimosMotivosHabitaciones,
  ROOM_STATUS_META,
  ROOM_STATUS_OPTIONS,
} from '../../services/habitacionesService';

function getControlStatusMeta(estado) {
  return (
    ROOM_STATUS_META[estado] ?? {
      controlLabel: estado ?? 'Sin estado',
      controlBadge: 'bg-surface-container-high text-on-surface-variant',
    }
  );
}

function formatDateTime(iso) {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatOperatorName(perfiles) {
  if (!perfiles) return 'Operador';
  const full = `${perfiles.nombre ?? ''} ${perfiles.apellido ?? ''}`.trim();
  return full || 'Operador';
}

function ControlHabitaciones() {
  const [rooms, setRooms] = useState([]);
  const [floorOptions, setFloorOptions] = useState([]);
  const [counts, setCounts] = useState({ open: 0, closed: 0, maintenance: 0 });
  const [movements, setMovements] = useState([]);
  const [latestLogsByRoom, setLatestLogsByRoom] = useState({});

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [floorFilter, setFloorFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  // Modal de cambio de estado: { room, targetStatus, motivo } | null
  const [stateModal, setStateModal] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const requestIdRef = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Cargar filtros, resumen de estados y registro de movimientos desde Supabase
  useEffect(() => {
    let cancelled = false;

    Promise.all([
      fetchFiltrosHabitaciones(),
      fetchResumenEstadosHabitaciones(),
      fetchMovimientosHabitaciones(20),
      fetchUltimosMotivosHabitaciones(),
    ])
      .then(([filtros, resumen, movs, latestLogs]) => {
        if (cancelled) return;
        setFloorOptions(filtros.pisos);
        setCounts(resumen);
        setMovements(movs);
        setLatestLogsByRoom(latestLogs);
      })
      .catch(() => {
        // El error principal se reporta si falla la carga de habitaciones
      });

    return () => {
      cancelled = true;
    };
  }, [refreshTick]);

  // Cargar habitaciones filtradas desde Supabase
  useEffect(() => {
    let cancelled = false;
    const currentRequestId = ++requestIdRef.current;

    async function run() {
      await Promise.resolve();
      if (cancelled) return;

      setLoading(true);
      setError('');

      try {
        const data = await fetchHabitaciones({
          piso: floorFilter,
          estado: statusFilter,
          busqueda: debouncedSearch,
        });

        if (cancelled || currentRequestId !== requestIdRef.current) return;
        setRooms(data);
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
  }, [floorFilter, statusFilter, debouncedSearch, refreshTick]);

  const openStateModal = (room) => {
    const isCurrentlyOpen = room.estado === 'abierta';
    setActionError('');
    setStateModal({
      room,
      targetStatus: isCurrentlyOpen ? 'cerrada' : 'abierta',
      motivo: isCurrentlyOpen
        ? 'Bloqueo manual por operador'
        : 'Habilitada para operación',
    });
  };

  const closeStateModal = () => {
    if (submitting) return;
    setStateModal(null);
    setActionError('');
  };

  const handleConfirmStateChange = async (e) => {
    e.preventDefault();
    if (!stateModal) return;

    setSubmitting(true);
    setActionError('');

    try {
      await actualizarEstadoHabitacion({
        habitacionId: stateModal.room.id,
        nuevoEstado: stateModal.targetStatus,
        motivo: stateModal.motivo,
      });
      setStateModal(null);
      setRefreshTick((prev) => prev + 1);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'No se pudo actualizar el estado de la habitación.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    floorFilter !== 'all' ||
    statusFilter !== 'all';

  const handleResetFilters = () => {
    setSearchQuery('');
    setDebouncedSearch('');
    setFloorFilter('all');
    setStatusFilter('all');
  };

  return (
    <div className="space-y-8">
      {/* Cabecera Editorial */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <span className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary block">
            PORTAL DE OPERADOR · HAUTE HOSPITALITY
          </span>
          <h1 className="font-serif text-3xl md:text-4xl font-normal text-primary tracking-tight">
            Abrir / Cerrar Habitación
          </h1>
          <p className="text-sm text-on-surface-variant max-w-2xl">
            Gestione la habilitación, apertura y bloqueo temporal de
            habitaciones por estadía, limpieza o mantenimiento directamente en
            la base de datos.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setRefreshTick((prev) => prev + 1)}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-surface-container-lowest border border-outline-variant/60 text-xs font-medium text-primary hover:border-secondary hover:text-secondary transition-colors cursor-pointer disabled:opacity-60 self-start md:self-auto"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>Actualizar</span>
        </button>
      </section>

      {/* Tarjetas Resumen (3 columnas) */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-surface-container-lowest rounded-2xl p-6 border border-primary/10 ambient-shadow flex items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <span className="text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant">
              Habitaciones Abiertas
            </span>
            <span className="font-serif text-4xl text-primary">
              {String(counts.open).padStart(2, '0')}
            </span>
          </div>
          <div className="w-12 h-12 rounded-full bg-surface-container-low flex items-center justify-center text-secondary shrink-0">
            <DoorOpen className="w-5 h-5" aria-hidden="true" />
          </div>
        </div>

        <div className="bg-surface-container-lowest rounded-2xl p-6 border border-primary/10 ambient-shadow flex items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <span className="text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant">
              Habitaciones Cerradas / Bloqueadas
            </span>
            <span className="font-serif text-4xl text-primary">
              {String(counts.closed).padStart(2, '0')}
            </span>
          </div>
          <div className="w-12 h-12 rounded-full bg-surface-container-low flex items-center justify-center text-primary shrink-0">
            <DoorClosed className="w-5 h-5" aria-hidden="true" />
          </div>
        </div>

        <div className="bg-surface-container-lowest rounded-2xl p-6 border border-primary/10 ambient-shadow flex items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <span className="text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant">
              En Limpieza o Mantenimiento
            </span>
            <span className="font-serif text-4xl text-secondary">
              {String(counts.maintenance).padStart(2, '0')}
            </span>
          </div>
          <div className="w-12 h-12 rounded-full bg-secondary-container/60 flex items-center justify-center text-on-secondary-container shrink-0">
            <Sparkles className="w-5 h-5" aria-hidden="true" />
          </div>
        </div>
      </section>

      {/* Barra de Filtros */}
      <section className="bg-surface-container-low rounded-2xl p-5 md:p-6 flex flex-col gap-4 border border-outline-variant/30">
        <div className="flex flex-col md:flex-row gap-5 md:items-end justify-between">
          <div className="flex-1 min-w-[220px]">
            <label
              htmlFor="ctrl-search-room"
              className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1"
            >
              Buscar habitación o tipo
            </label>
            <div className="relative flex items-center">
              <Search
                className="w-4 h-4 absolute left-0 text-on-surface-variant"
                aria-hidden="true"
              />
              <input
                id="ctrl-search-room"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ej. 101, Standard, Suite..."
                className="w-full bg-transparent border-0 border-b border-primary/20 focus:border-secondary focus:outline-none pl-7 py-2 text-sm text-primary placeholder:text-on-surface-variant/60 transition-colors"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-5">
            <div className="min-w-[155px]">
              <label
                htmlFor="ctrl-filter-floor"
                className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1"
              >
                Piso
              </label>
              <select
                id="ctrl-filter-floor"
                value={floorFilter}
                onChange={(e) => setFloorFilter(e.target.value)}
                className="w-full bg-transparent border-0 border-b border-primary/20 focus:border-secondary focus:outline-none py-2 text-sm text-primary cursor-pointer"
              >
                <option value="all">Todos los pisos</option>
                {floorOptions.map((floor) => (
                  <option key={floor} value={String(floor)}>
                    Piso {floor}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-[170px]">
              <label
                htmlFor="ctrl-filter-status"
                className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1"
              >
                Estado
              </label>
              <select
                id="ctrl-filter-status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full bg-transparent border-0 border-b border-primary/20 focus:border-secondary focus:outline-none py-2 text-sm text-primary cursor-pointer"
              >
                <option value="all">Todos</option>
                {ROOM_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.controlLabel}
                  </option>
                ))}
              </select>
            </div>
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

      {/* Error al cargar */}
      {error && (
        <section
          role="alert"
          className="bg-error-container/60 border border-error/30 rounded-2xl p-5 flex items-center gap-3 text-on-error-container"
        >
          <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
          <p className="text-xs font-medium">{error}</p>
        </section>
      )}

      {/* Grid de Tarjetas de Habitaciones */}
      {loading && rooms.length === 0 ? (
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="bg-surface-container-lowest rounded-2xl p-6 border border-primary/10 h-52 animate-pulse"
            />
          ))}
        </section>
      ) : rooms.length === 0 ? (
        <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 py-14 px-6 text-center space-y-2">
          <p className="font-serif text-2xl text-primary">
            Sin habitaciones coincidentes
          </p>
          <p className="text-sm text-on-surface-variant">
            No se encontraron habitaciones en la base de datos para los filtros
            seleccionados.
          </p>
        </section>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {rooms.map((room) => {
            const isOpen = room.estado === 'abierta';
            const meta = getControlStatusMeta(room.estado);
            const lastLog = latestLogsByRoom[room.id];
            const detailTitle = isOpen
              ? 'Detalle de Habitación'
              : 'Motivo / Estado Actual';
            const detailText =
              lastLog?.motivo ||
              room.descripcion ||
              (isOpen
                ? 'Disponible para operación y reservas'
                : 'Sin motivo registrado');

            return (
              <article
                key={room.id}
                className="bg-surface-container-lowest rounded-2xl p-6 border border-primary/10 ambient-shadow flex flex-col justify-between gap-6 transition-all duration-300"
              >
                <div className="flex flex-col gap-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary">
                        Piso {room.piso} · {room.tipo}
                      </span>
                      <h2 className="font-serif text-2xl font-semibold text-primary mt-0.5">
                        Habitación {room.numero}
                      </h2>
                      <p className="text-xs text-on-surface-variant mt-0.5">
                        {room.nombre}
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center px-3 py-1 rounded-full text-[10px] uppercase tracking-[0.12em] font-semibold whitespace-nowrap ${meta.controlBadge}`}
                    >
                      {meta.controlLabel}
                    </span>
                  </div>

                  <div className="pt-3 border-t border-outline-variant/40 flex flex-col gap-1">
                    <span className="text-[10px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant">
                      {detailTitle}
                    </span>
                    <p className="text-xs text-on-surface">{detailText}</p>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => openStateModal(room)}
                    className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-medium transition-all duration-300 cursor-pointer ${
                      isOpen
                        ? 'bg-primary text-on-primary hover:bg-secondary'
                        : 'bg-transparent border border-secondary text-primary hover:bg-surface-container-low'
                    }`}
                  >
                    {isOpen ? (
                      <>
                        <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Cerrar / Bloquear</span>
                      </>
                    ) : (
                      <>
                        <LockOpen className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Abrir / Cambiar estado</span>
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Tabla de Registro Reciente de Movimientos */}
      <section className="bg-surface-container-lowest rounded-2xl p-6 border border-primary/10 ambient-shadow flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-serif text-2xl font-semibold text-primary">
            Registro reciente de movimientos
          </h2>
          <span className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary">
            Últimos {movements.length} movimientos
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-outline-variant/60">
                <th className="py-3 pr-4 text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant">
                  Fecha / Hora
                </th>
                <th className="py-3 px-4 text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant">
                  Habitación
                </th>
                <th className="py-3 px-4 text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant">
                  Acción realizada
                </th>
                <th className="py-3 px-4 text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant">
                  Motivo
                </th>
                <th className="py-3 pl-4 text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant">
                  Operador
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/40 text-xs">
              {movements.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-8 text-center text-on-surface-variant"
                  >
                    No hay movimientos registrados todavía en la base de datos.
                  </td>
                </tr>
              ) : (
                movements.map((mov) => {
                  const isAbrir = mov.accion === 'abrir';
                  return (
                    <tr key={mov.id}>
                      <td className="py-3.5 pr-4 text-on-surface-variant whitespace-nowrap">
                        {formatDateTime(mov.fecha)}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-primary whitespace-nowrap">
                        {mov.habitaciones
                          ? `${mov.habitaciones.numero} · ${
                              mov.habitaciones.nombre || mov.habitaciones.tipo
                            }`
                          : 'Habitación'}
                      </td>
                      <td
                        className={`py-3.5 px-4 font-medium whitespace-nowrap ${
                          isAbrir ? 'text-primary' : 'text-secondary'
                        }`}
                      >
                        {isAbrir ? 'Abierta' : 'Cerrada'}
                      </td>
                      <td className="py-3.5 px-4 text-on-surface">
                        {mov.motivo || '—'}
                      </td>
                      <td className="py-3.5 pl-4 text-on-surface-variant whitespace-nowrap">
                        {formatOperatorName(mov.perfiles)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modal: Cambiar Estado de Habitación */}
      {stateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-primary/35 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ctrl-modal-title"
        >
          <form
            onSubmit={handleConfirmStateChange}
            className="bg-surface-container-lowest rounded-2xl w-full max-w-md p-6 border border-outline-variant/40 ambient-shadow space-y-5"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary">
                  ACTUALIZAR ESTADO EN BASE DE DATOS
                </p>
                <h2
                  id="ctrl-modal-title"
                  className="font-serif text-2xl text-primary mt-1"
                >
                  Habitación {stateModal.room.numero} · {stateModal.room.nombre}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeStateModal}
                aria-label="Cerrar modal"
                className="p-1.5 rounded-full text-on-surface-variant hover:text-primary hover:bg-surface-container-low transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="ctrl-modal-status"
                  className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1"
                >
                  Nuevo estado
                </label>
                <select
                  id="ctrl-modal-status"
                  value={stateModal.targetStatus}
                  onChange={(e) =>
                    setStateModal((prev) => ({
                      ...prev,
                      targetStatus: e.target.value,
                    }))
                  }
                  className="w-full bg-surface-container-low border-0 border-b border-outline-variant rounded-t-lg px-3 py-2 text-sm text-primary focus:border-secondary focus:outline-none cursor-pointer"
                >
                  {ROOM_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.controlLabel}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="ctrl-modal-reason"
                  className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1"
                >
                  Motivo del cambio
                </label>
                <input
                  id="ctrl-modal-reason"
                  type="text"
                  required
                  value={stateModal.motivo}
                  onChange={(e) =>
                    setStateModal((prev) => ({
                      ...prev,
                      motivo: e.target.value,
                    }))
                  }
                  placeholder="Ej. Limpieza profunda, revisión técnica..."
                  className="w-full bg-surface-container-low border-0 border-b border-outline-variant rounded-t-lg px-3 py-2 text-sm text-primary focus:border-secondary focus:outline-none"
                />
              </div>

              {actionError && (
                <p className="text-xs text-error bg-error-container/50 rounded-xl p-3">
                  {actionError}
                </p>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={closeStateModal}
                disabled={submitting}
                className="px-5 py-2.5 rounded-full border border-outline-variant text-on-surface text-xs font-medium hover:bg-surface-container-low transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 rounded-full bg-primary text-on-primary text-xs font-medium hover:bg-secondary transition-colors cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'Guardando...' : 'Guardar cambio'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default ControlHabitaciones;
