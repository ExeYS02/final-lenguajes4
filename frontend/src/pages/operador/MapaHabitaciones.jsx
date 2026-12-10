import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, X } from 'lucide-react';

const FLOORS_DATA = [
  {
    floor: 1,
    title: 'Piso 1',
    subtitle: 'Ala Jardín · Nivel Principal',
    rooms: [
      { number: '101', type: 'Deluxe', status: 'Disponible' },
      { number: '102', type: 'Deluxe', status: 'Ocupada' },
      { number: '103', type: 'Suite Jr.', status: 'Limpieza' },
      { number: '104', type: 'Deluxe', status: 'Disponible' },
      { number: '105', type: 'Suite Jr.', status: 'Mantenimiento' },
      { number: '106', type: 'Grand Suite', status: 'Ocupada' },
    ],
  },
  {
    floor: 2,
    title: 'Piso 2',
    subtitle: 'Ala Clásica · Vista Patio',
    rooms: [
      { number: '201', type: 'Deluxe', status: 'Ocupada' },
      { number: '202', type: 'Suite Jr.', status: 'Disponible' },
      { number: '203', type: 'Deluxe', status: 'Disponible' },
      { number: '204', type: 'Suite Jr.', status: 'Limpieza' },
      { number: '205', type: 'Grand Suite', status: 'Ocupada' },
      { number: '206', type: 'Deluxe', status: 'Disponible' },
    ],
  },
  {
    floor: 3,
    title: 'Piso 3',
    subtitle: 'Ático · Terrazas Privadas',
    rooms: [
      { number: '301', type: 'Grand Suite', status: 'Disponible' },
      { number: '302', type: 'Grand Suite', status: 'Ocupada' },
      { number: '303', type: 'Suite Jr.', status: 'Mantenimiento' },
      { number: '304', type: 'Grand Suite', status: 'Limpieza' },
    ],
  },
];

const STATUS_STYLES = {
  Disponible: {
    dot: 'bg-secondary-container border border-secondary/50',
    badge: 'bg-secondary-container text-on-secondary-container',
  },
  Ocupada: {
    dot: 'bg-primary',
    badge: 'bg-primary text-on-primary',
  },
  Limpieza: {
    dot: 'bg-tertiary-fixed border border-on-tertiary-fixed-variant/50',
    badge: 'bg-tertiary-fixed text-on-tertiary-fixed-variant',
  },
  Mantenimiento: {
    dot: 'bg-error-container border border-error/50',
    badge: 'bg-error-container text-on-error-container',
  },
};

function MapaHabitaciones() {
  const [selectedFloor, setSelectedFloor] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedType, setSelectedType] = useState('all');
  const [selectedRoom, setSelectedRoom] = useState(null);

  const filteredFloors = useMemo(() => {
    return FLOORS_DATA.filter(
      (floorObj) =>
        selectedFloor === 'all' || String(floorObj.floor) === selectedFloor
    )
      .map((floorObj) => ({
        ...floorObj,
        rooms: floorObj.rooms.filter((room) => {
          const matchesStatus =
            selectedStatus === 'all' || room.status === selectedStatus;
          const matchesType =
            selectedType === 'all' || room.type === selectedType;
          return matchesStatus && matchesType;
        }),
      }))
      .filter((floorObj) => floorObj.rooms.length > 0);
  }, [selectedFloor, selectedStatus, selectedType]);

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
              Vista esquemática del estado de ocupación por planta para
              supervisión operativa en tiempo real.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 text-on-surface-variant text-xs font-medium bg-surface-container-low px-4 py-2 rounded-full border border-outline-variant/40 self-start md:self-auto whitespace-nowrap">
            <Clock className="w-4 h-4 text-secondary shrink-0" aria-hidden="true" />
            <span>Actualizado hace un momento</span>
          </div>
        </div>
      </section>

      {/* Barra de Filtros y Leyenda */}
      <section className="bg-surface-container-low rounded-2xl p-5 md:p-6 border border-outline-variant/40 flex flex-col xl:flex-row xl:items-center justify-between gap-6">
        <div className="flex flex-wrap items-center gap-6">
          <div className="flex flex-col gap-1 min-w-[140px]">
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
              <option value="1">Piso 1</option>
              <option value="2">Piso 2</option>
              <option value="3">Piso 3</option>
            </select>
          </div>

          <div className="flex flex-col gap-1 min-w-[160px]">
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
              <option value="Disponible">Disponible</option>
              <option value="Ocupada">Ocupada</option>
              <option value="Limpieza">Limpieza</option>
              <option value="Mantenimiento">Mantenimiento</option>
            </select>
          </div>

          <div className="flex flex-col gap-1 min-w-[165px]">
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
              <option value="Deluxe">Deluxe</option>
              <option value="Suite Jr.">Suite Jr.</option>
              <option value="Grand Suite">Grand Suite</option>
            </select>
          </div>
        </div>

        {/* Leyenda de Estados */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-4 xl:pt-0 border-t xl:border-t-0 border-outline-variant/40">
          {Object.entries(STATUS_STYLES).map(([status, styles]) => (
            <div key={status} className="flex items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-full ${styles.dot}`} />
              <span className="text-xs font-medium text-on-surface-variant">
                {status}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Detalle rápido al seleccionar una habitación */}
      {selectedRoom && (
        <section className="bg-surface-container-lowest rounded-2xl p-5 border border-secondary/40 ambient-shadow flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <div>
              <p className="text-[10px] uppercase tracking-[0.16em] font-semibold text-secondary">
                Habitación seleccionada · Piso {selectedRoom.floor}
              </p>
              <h2 className="font-serif text-2xl text-on-surface">
                Habitación {selectedRoom.number} · {selectedRoom.type}
              </h2>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-medium ${
                STATUS_STYLES[selectedRoom.status].badge
              }`}
            >
              {selectedRoom.status}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/operador/control-habitaciones"
              className="px-4 py-2 rounded-full border border-secondary text-xs font-medium text-primary hover:bg-surface-container-low transition-colors"
            >
              Abrir / Cerrar
            </Link>
            <Link
              to="/operador/reservas"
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
      {filteredFloors.length === 0 ? (
        <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 py-14 text-center">
          <p className="font-serif text-2xl text-on-surface mb-1">
            Sin habitaciones coincidentes
          </p>
          <p className="text-sm text-on-surface-variant">
            Ajustá los filtros de piso, estado o tipo para volver a ver el mapa.
          </p>
        </section>
      ) : (
        <div className="flex flex-col gap-10">
          {filteredFloors.map((floorObj) => (
            <section key={floorObj.floor}>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-2 border-b border-outline-variant/40">
                <div className="flex flex-wrap items-baseline gap-3">
                  <h2 className="font-serif text-2xl font-semibold text-on-surface">
                    {floorObj.title}
                  </h2>
                  <span className="text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant">
                    {floorObj.subtitle}
                  </span>
                </div>
                <span className="text-xs font-medium text-secondary">
                  {floorObj.rooms.length}{' '}
                  {floorObj.rooms.length === 1 ? 'habitación' : 'habitaciones'}
                </span>
              </div>

              <div
                className={`grid grid-cols-2 sm:grid-cols-3 gap-4 ${
                  floorObj.rooms.length <= 4
                    ? 'lg:grid-cols-4'
                    : 'lg:grid-cols-3 xl:grid-cols-6'
                }`}
              >
                {floorObj.rooms.map((room) => {
                  const style = STATUS_STYLES[room.status];
                  const isSelected = selectedRoom?.number === room.number;
                  return (
                    <button
                      key={room.number}
                      type="button"
                      onClick={() =>
                        setSelectedRoom({ ...room, floor: floorObj.floor })
                      }
                      className={`text-left bg-surface-container-lowest border rounded-2xl p-4 transition-all duration-300 hover:-translate-y-0.5 ambient-shadow flex flex-col justify-between min-h-[126px] cursor-pointer ${
                        isSelected
                          ? 'border-secondary ring-1 ring-secondary/40'
                          : 'border-outline-variant/40 hover:border-secondary'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 w-full">
                        <span className="font-serif text-2xl font-semibold text-on-surface leading-none whitespace-nowrap">
                          {room.number}
                        </span>
                        <span
                          className={`w-2.5 h-2.5 rounded-full mt-1 shrink-0 ${style.dot}`}
                        />
                      </div>

                      <div className="mt-4">
                        <p className="text-[10px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant truncate">
                          {room.type}
                        </p>
                        <span
                          className={`inline-block mt-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium whitespace-nowrap ${style.badge}`}
                        >
                          {room.status}
                        </span>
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
