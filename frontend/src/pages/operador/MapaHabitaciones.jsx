import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Clock,
  RefreshCw,
  RotateCcw,
  Search,
  Users,
  X,
} from 'lucide-react';
import {
  fetchFiltrosHabitaciones,
  fetchHabitaciones,
  ROOM_STATUS_META,
  ROOM_STATUS_OPTIONS,
} from '../../services/habitacionesService';

const priceFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0,
});

function getStatusMeta(estado) {
  return (
    ROOM_STATUS_META[estado] ?? {
      label: estado ?? 'Sin estado',
      dot: 'bg-outline border border-on-surface-variant/40',
      badge: 'bg-surface-container-high text-on-surface-variant',
    }
  );
}

function formatPrice(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return '—';
  return priceFormatter.format(numeric);
}

function formatTime(date) {
  if (!date) return 'Sin sincronizar';
  return date.toLocaleTimeString('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function MapaHabitaciones() {
  const [rooms, setRooms] = useState([]);
  const [floorOptions, setFloorOptions] = useState([]);
  const [typeOptions, setTypeOptions] = useState([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedFloor, setSelectedFloor] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedType, setSelectedType] = useState('all');

  const [selectedRoom, setSelectedRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const requestIdRef = useRef(0);

  // Debounce solo para la búsqueda textual
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Cargar opciones reales de pisos y tipos desde Supabase
  useEffect(() => {
    let cancelled = false;

    fetchFiltrosHabitaciones()
      .then(({ pisos, tipos }) => {
        if (cancelled) return;
        setFloorOptions(pisos);
        setTypeOptions(tipos);
      })
      .catch(() => {
        // Si falla, la consulta principal de habitaciones informará el error
      });

    return () => {
      cancelled = true;
    };
  }, [refreshTick]);

  // Consultar habitaciones filtradas en Supabase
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
          piso: selectedFloor,
          estado: selectedStatus,
          tipo: selectedType,
          busqueda: debouncedSearch,
        });

        if (cancelled || currentRequestId !== requestIdRef.current) return;

        setRooms(data);
        setLastUpdated(new Date());
        setSelectedRoom((prev) =>
          prev ? data.find((r) => r.id === prev.id) ?? null : null
        );
      } catch (err) {
        if (cancelled || currentRequestId !== requestIdRef.current) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Error al consultar habitaciones en la base de datos.'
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
  }, [selectedFloor, selectedStatus, selectedType, debouncedSearch, refreshTick]);

  const floors = useMemo(() => {
    const grouped = new Map();
    for (const room of rooms) {
      const floorNumber = room.piso ?? 0;
      if (!grouped.has(floorNumber)) {
        grouped.set(floorNumber, []);
      }
      grouped.get(floorNumber).push(room);
    }
    return [...grouped.entries()]
      .sort(([a], [b]) => a - b)
      .map(([floor, floorRooms]) => ({
        floor,
        title: `Piso ${floor}`,
        rooms: floorRooms,
      }));
  }, [rooms]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedFloor !== 'all' ||
    selectedStatus !== 'all' ||
    selectedType !== 'all';

  const handleResetFilters = () => {
    setSearchQuery('');
    setDebouncedSearch('');
    setSelectedFloor('all');
    setSelectedStatus('all');
    setSelectedType('all');
  };

  const handleRefresh = () => {
    setRefreshTick((prev) => prev + 1);
  };

  return (
    <div className="space-y-10">
      {/* Cabecera Editorial */}
      <section>
        <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary mb-1.5">
          PORTAL DE OPERADORES · HAUTE HOSPITALITY
        </p>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl md:text-4xl font-normal text-on-surface tracking-tight">
              Consultar Habitaciones (Mapa)
            </h1>
            <p className="text-sm text-on-surface-variant mt-1.5 max-w-2xl">
              Vista esquemática del estado de ocupación por planta consultada en
              tiempo real desde la base de datos.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
            <div className="inline-flex items-center gap-2 text-on-surface-variant text-xs font-medium bg-surface-container-low px-4 py-2 rounded-full border border-outline-variant/40 whitespace-nowrap">
              <Clock
                className="w-4 h-4 text-secondary shrink-0"
                aria-hidden="true"
              />
              <span>
                {loading
                  ? 'Consultando base de datos...'
                  : `Actualizado ${formatTime(lastUpdated)} · ${rooms.length} ${
                      rooms.length === 1 ? 'resultado' : 'resultados'
                    }`}
              </span>
            </div>
            <button
              type="button"
              onClick={handleRefresh}
              disabled={loading}
              aria-label="Actualizar habitaciones"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-surface-container-lowest border border-outline-variant/60 text-xs font-medium text-primary hover:border-secondary hover:text-secondary transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Actualizar</span>
            </button>
          </div>
        </div>
      </section>

      {/* Barra de Filtros y Leyenda */}
      <section className="bg-surface-container-low rounded-2xl p-5 md:p-6 border border-outline-variant/40 flex flex-col gap-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-end">
          {/* Buscador por número / nombre / descripción */}
          <div className="flex flex-col gap-1">
            <label
              htmlFor="map-search-room"
              className="text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant"
            >
              Buscar habitación
            </label>
            <div className="relative flex items-center">
              <Search
                className="w-4 h-4 absolute left-0 text-on-surface-variant"
                aria-hidden="true"
              />
              <input
                id="map-search-room"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ej. 101, Suite, jacuzzi..."
                className="w-full bg-transparent border-0 border-b border-outline-variant focus:border-secondary focus:outline-none pl-6 pr-2 py-1.5 text-sm font-medium text-on-surface placeholder:text-on-surface-variant/60 transition-colors"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="map-filter-floor"
              className="text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant"
            >
              Piso
            </label>
            <select
              id="map-filter-floor"
              value={selectedFloor}
              onChange={(e) => setSelectedFloor(e.target.value)}
              className="bg-transparent border-0 border-b border-outline-variant focus:border-secondary focus:outline-none px-0 py-1.5 text-sm font-medium text-on-surface cursor-pointer"
            >
              <option value="all">Todos los pisos</option>
              {floorOptions.map((floor) => (
                <option key={floor} value={String(floor)}>
                  Piso {floor}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="map-filter-status"
              className="text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant"
            >
              Estado
            </label>
            <select
              id="map-filter-status"
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="bg-transparent border-0 border-b border-outline-variant focus:border-secondary focus:outline-none px-0 py-1.5 text-sm font-medium text-on-surface cursor-pointer"
            >
              <option value="all">Todos los estados</option>
              {ROOM_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="map-filter-type"
              className="text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant"
            >
              Tipo de habitación
            </label>
            <select
              id="map-filter-type"
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="bg-transparent border-0 border-b border-outline-variant focus:border-secondary focus:outline-none px-0 py-1.5 text-sm font-medium text-on-surface cursor-pointer"
            >
              <option value="all">Todos los tipos</option>
              {typeOptions.map((tipo) => (
                <option key={tipo} value={tipo}>
                  {tipo}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Leyenda de Estados + Limpiar filtros */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-outline-variant/40">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            {Object.entries(ROOM_STATUS_META).map(([key, styles]) => (
              <div key={key} className="flex items-center gap-2">
                <span className={`w-2.5 h-2.5 rounded-full ${styles.dot}`} />
                <span className="text-xs font-medium text-on-surface-variant">
                  {styles.label}
                </span>
              </div>
            ))}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-secondary hover:text-primary transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Limpiar filtros</span>
            </button>
          )}
        </div>
      </section>

      {/* Mensaje de Error */}
      {error && (
        <section
          role="alert"
          className="bg-error-container/60 border border-error/30 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-on-error-container"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold">
                No se pudo cargar el mapa de habitaciones
              </p>
              <p className="text-xs opacity-90 mt-0.5">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            className="px-4 py-2 rounded-full bg-on-error-container text-surface text-xs font-medium hover:opacity-90 transition-opacity cursor-pointer self-start sm:self-auto"
          >
            Reintentar
          </button>
        </section>
      )}

      {/* Detalle rápido al seleccionar una habitación */}
      {selectedRoom && (
        <section className="bg-surface-container-lowest rounded-2xl p-5 md:p-6 border border-secondary/40 ambient-shadow flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] font-semibold text-secondary">
                  Habitación seleccionada · Piso {selectedRoom.piso} ·{' '}
                  {selectedRoom.tipo}
                </p>
                <h2 className="font-serif text-2xl text-on-surface">
                  Habitación {selectedRoom.numero} · {selectedRoom.nombre}
                </h2>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-xs font-medium ${
                  getStatusMeta(selectedRoom.estado).badge
                }`}
              >
                {getStatusMeta(selectedRoom.estado).label}
              </span>
            </div>

            {selectedRoom.descripcion && (
              <p className="text-sm text-on-surface-variant">
                {selectedRoom.descripcion}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-4 text-xs text-on-surface-variant pt-1">
              <span className="inline-flex items-center gap-1.5 font-medium text-on-surface">
                <Users className="w-3.5 h-3.5 text-secondary" aria-hidden="true" />
                Capacidad: {selectedRoom.capacidad}{' '}
                {selectedRoom.capacidad === 1 ? 'huésped' : 'huéspedes'}
              </span>
              <span>•</span>
              <span className="font-medium text-on-surface">
                Tarifa: {formatPrice(selectedRoom.precio_noche)} / noche
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="../control-habitaciones"
              relative="path"
              className="px-4 py-2 rounded-full border border-secondary text-xs font-medium text-primary hover:bg-surface-container-low transition-colors"
            >
              Abrir / Cerrar
            </Link>
            <Link
              to="../reservas"
              relative="path"
              className="px-4 py-2 rounded-full bg-primary text-on-primary text-xs font-medium hover:bg-secondary transition-colors"
            >
              Ver reservas
            </Link>
            <button
              type="button"
              onClick={() => setSelectedRoom(null)}
              aria-label="Cerrar selección"
              className="p-1.5 rounded-full text-on-surface-variant hover:text-primary hover:bg-surface-container-low transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {/* Mapa por Plantas */}
      {loading && rooms.length === 0 ? (
        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="bg-surface-container-lowest border border-outline-variant/40 rounded-2xl p-4 min-h-[146px] animate-pulse flex flex-col justify-between"
            >
              <div className="flex justify-between items-center">
                <div className="h-7 w-14 rounded bg-surface-container-high" />
                <div className="h-2.5 w-2.5 rounded-full bg-surface-container-high" />
              </div>
              <div className="space-y-2 mt-4">
                <div className="h-3 w-28 rounded bg-surface-container-high" />
                <div className="h-3 w-20 rounded bg-surface-container-high" />
                <div className="h-5 w-20 rounded-full bg-surface-container-high" />
              </div>
            </div>
          ))}
        </section>
      ) : floors.length === 0 ? (
        <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 py-14 px-6 text-center space-y-3">
          <p className="font-serif text-2xl text-on-surface">
            Sin habitaciones coincidentes
          </p>
          <p className="text-sm text-on-surface-variant">
            {hasActiveFilters
              ? 'No se encontraron habitaciones en la base de datos para los filtros seleccionados.'
              : 'Todavía no hay habitaciones activas registradas en la base de datos.'}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-full border border-secondary text-xs font-medium text-primary hover:bg-surface-container-low transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Mostrar todas las habitaciones</span>
            </button>
          )}
        </section>
      ) : (
        <div className="flex flex-col gap-10">
          {floors.map((floorObj) => (
            <section key={floorObj.floor}>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-2 border-b border-outline-variant/40">
                <div className="flex flex-wrap items-baseline gap-3">
                  <h2 className="font-serif text-2xl font-semibold text-on-surface">
                    {floorObj.title}
                  </h2>
                  <span className="text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant">
                    Planta {floorObj.floor}
                  </span>
                </div>
                <span className="text-xs font-medium text-secondary">
                  {floorObj.rooms.length}{' '}
                  {floorObj.rooms.length === 1 ? 'habitación' : 'habitaciones'}
                </span>
              </div>

              <div
                className={`grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 ${
                  floorObj.rooms.length <= 4
                    ? 'lg:grid-cols-4'
                    : 'lg:grid-cols-3 xl:grid-cols-5'
                }`}
              >
                {floorObj.rooms.map((room) => {
                  const style = getStatusMeta(room.estado);
                  const isSelected = selectedRoom?.id === room.id;
                  return (
                    <button
                      key={room.id}
                      type="button"
                      onClick={() => setSelectedRoom(room)}
                      className={`text-left bg-surface-container-lowest border rounded-2xl p-4 transition-all duration-300 hover:-translate-y-0.5 ambient-shadow flex flex-col justify-between min-h-[154px] cursor-pointer ${
                        isSelected
                          ? 'border-secondary ring-1 ring-secondary/40'
                          : 'border-outline-variant/40 hover:border-secondary'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 w-full">
                        <div>
                          <span className="font-serif text-2xl font-semibold text-on-surface leading-none whitespace-nowrap">
                            {room.numero}
                          </span>
                          <p className="text-xs font-medium text-on-surface mt-1 line-clamp-1">
                            {room.nombre}
                          </p>
                        </div>
                        <span
                          className={`w-2.5 h-2.5 rounded-full mt-1 shrink-0 ${style.dot}`}
                        />
                      </div>

                      <div className="mt-3 space-y-2">
                        <p className="text-[10px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant truncate">
                          {room.tipo}
                        </p>
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium whitespace-nowrap ${style.badge}`}
                          >
                            {style.label}
                          </span>
                          <span className="text-[11px] font-medium text-on-surface-variant whitespace-nowrap">
                            {room.capacidad}p · {formatPrice(room.precio_noche)}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

export default MapaHabitaciones;
