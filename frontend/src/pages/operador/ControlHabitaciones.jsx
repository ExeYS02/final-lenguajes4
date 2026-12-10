import { useMemo, useState } from 'react';
import {
  DoorClosed,
  DoorOpen,
  Lock,
  LockOpen,
  Search,
  Sparkles,
} from 'lucide-react';

const INITIAL_ROOMS = [
  {
    number: '101',
    floor: 1,
    category: 'Deluxe',
    status: 'Abierta',
    badgeLabel: 'Abierta',
    detailTitle: 'Detalle / Huésped Actual',
    reason: 'Estadía activa — Sr. Alejandro Vance',
  },
  {
    number: '102',
    floor: 1,
    category: 'Deluxe',
    status: 'Cerrada',
    badgeLabel: 'Cerrada / Limpieza',
    detailTitle: 'Motivo de Bloqueo',
    reason: 'Limpieza profunda post check-out',
  },
  {
    number: '205',
    floor: 2,
    category: 'Grand Suite',
    status: 'Abierta',
    badgeLabel: 'Abierta',
    detailTitle: 'Detalle / Huésped Actual',
    reason: 'Disponible para check-in inmediato',
  },
  {
    number: '303',
    floor: 3,
    category: 'Suite Jr.',
    status: 'Mantenimiento',
    badgeLabel: 'Cerrada / Mantenimiento',
    detailTitle: 'Motivo de Bloqueo',
    reason: 'Revisión de climatización y domótica',
  },
  {
    number: '401',
    floor: 4,
    category: 'Penthouse',
    status: 'Abierta',
    badgeLabel: 'Abierta',
    detailTitle: 'Detalle / Huésped Actual',
    reason: 'Estadía VIP — Sra. Elena Rostova',
  },
  {
    number: '402',
    floor: 4,
    category: 'Penthouse',
    status: 'Cerrada',
    badgeLabel: 'Cerrada',
    detailTitle: 'Motivo de Bloqueo',
    reason: 'Bloqueo administrativo temporal',
  },
];

const INITIAL_MOVEMENTS = [
  {
    id: 1,
    time: '14:20',
    room: '102 Deluxe',
    action: 'Cerrada',
    reason: 'Limpieza profunda post check-out',
    operator: 'Lucía Fernández',
    tone: 'secondary',
  },
  {
    id: 2,
    time: '12:05',
    room: '205 Grand Suite',
    action: 'Abierta',
    reason: 'Habilitación tras inspección de gobernanta',
    operator: 'Lucía Fernández',
    tone: 'primary',
  },
  {
    id: 3,
    time: '09:45',
    room: '303 Suite Jr.',
    action: 'Cerrada',
    reason: 'Revisión de climatización y domótica',
    operator: 'Carlos Méndez',
    tone: 'error',
  },
  {
    id: 4,
    time: '08:15',
    room: '401 Penthouse',
    action: 'Abierta',
    reason: 'Check-in anticipado VIP',
    operator: 'Lucía Fernández',
    tone: 'primary',
  },
];

function getBadgeClasses(badgeLabel) {
  if (badgeLabel === 'Abierta') {
    return 'bg-surface-container-low text-primary border border-primary/15';
  }
  if (badgeLabel.includes('Limpieza')) {
    return 'bg-secondary-container text-on-secondary-fixed';
  }
  if (badgeLabel.includes('Mantenimiento')) {
    return 'bg-error-container text-on-error-container';
  }
  return 'bg-primary text-on-primary';
}

function ControlHabitaciones() {
  const [rooms, setRooms] = useState(INITIAL_ROOMS);
  const [movements, setMovements] = useState(INITIAL_MOVEMENTS);
  const [searchQuery, setSearchQuery] = useState('');
  const [floorFilter, setFloorFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const counts = useMemo(() => {
    const open = rooms.filter((r) => r.status === 'Abierta').length;
    const closed = rooms.filter((r) => r.status === 'Cerrada').length;
    const maintenance = rooms.filter((r) => r.status === 'Mantenimiento').length;
    return { open, closed, maintenance };
  }, [rooms]);

  const filteredRooms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rooms.filter((room) => {
      const searchable = `piso ${room.floor} habitacion ${room.number} ${room.category} ${room.reason}`.toLowerCase();
      const matchesQuery = !q || searchable.includes(q);
      const matchesFloor =
        floorFilter === 'all' || String(room.floor) === floorFilter;
      const matchesStatus =
        statusFilter === 'all' || room.status === statusFilter;
      return matchesQuery && matchesFloor && matchesStatus;
    });
  }, [rooms, searchQuery, floorFilter, statusFilter]);

  const handleToggleRoom = (targetRoom) => {
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;

    const isCurrentlyOpen = targetRoom.status === 'Abierta';
    const nextStatus = isCurrentlyOpen ? 'Cerrada' : 'Abierta';
    const nextReason = isCurrentlyOpen
      ? 'Bloqueo manual por operador'
      : 'Habilitada para operación';

    setRooms((prev) =>
      prev.map((room) =>
        room.number === targetRoom.number
          ? {
              ...room,
              status: nextStatus,
              badgeLabel: nextStatus,
              detailTitle: isCurrentlyOpen
                ? 'Motivo de Bloqueo'
                : 'Detalle / Huésped Actual',
              reason: nextReason,
            }
          : room
      )
    );

    setMovements((prev) => [
      {
        id: Date.now(),
        time: timeStr,
        room: `${targetRoom.number} ${targetRoom.category}`,
        action: nextStatus,
        reason: nextReason,
        operator: 'Lucía Fernández',
        tone: isCurrentlyOpen ? 'secondary' : 'primary',
      },
      ...prev,
    ]);
  };

  return (
    <div className="space-y-8">
      {/* Cabecera Editorial */}
      <section className="space-y-1.5">
        <span className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary block">
          PORTAL DE OPERADOR · HAUTE HOSPITALITY
        </span>
        <h1 className="font-serif text-3xl md:text-4xl font-normal text-primary tracking-tight">
          Abrir / Cerrar Habitación
        </h1>
        <p className="text-sm text-on-surface-variant max-w-2xl">
          Gestione la habilitación, apertura y bloqueo temporal de habitaciones
          por estadía, limpieza o mantenimiento.
        </p>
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
      <section className="bg-surface-container-low rounded-2xl p-5 md:p-6 flex flex-col md:flex-row gap-5 md:items-end justify-between border border-outline-variant/30">
        <div className="flex-1 min-w-[220px]">
          <label
            htmlFor="ctrl-search-room"
            className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1"
          >
            Buscar habitación o piso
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
              placeholder="Ej. 101, Penthouse, Piso 2..."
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
              <option value="1">Piso 1</option>
              <option value="2">Piso 2</option>
              <option value="3">Piso 3</option>
              <option value="4">Piso 4</option>
            </select>
          </div>

          <div className="min-w-[155px]">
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
              <option value="Abierta">Abierta</option>
              <option value="Cerrada">Cerrada</option>
              <option value="Mantenimiento">Mantenimiento</option>
            </select>
          </div>
        </div>
      </section>

      {/* Grid de Tarjetas de Habitaciones */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredRooms.map((room) => {
          const isOpen = room.status === 'Abierta';
          return (
            <article
              key={room.number}
              className="bg-surface-container-lowest rounded-2xl p-6 border border-primary/10 ambient-shadow flex flex-col justify-between gap-6 transition-all duration-300"
            >
              <div className="flex flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary">
                      Piso {room.floor} · {room.category}
                    </span>
                    <h2 className="font-serif text-2xl font-semibold text-primary mt-0.5">
                      Habitación {room.number}
                    </h2>
                  </div>
                  <span
                    className={`inline-flex items-center px-3 py-1 rounded-full text-[10px] uppercase tracking-[0.12em] font-semibold whitespace-nowrap ${getBadgeClasses(
                      room.badgeLabel
                    )}`}
                  >
                    {room.badgeLabel}
                  </span>
                </div>

                <div className="pt-3 border-t border-outline-variant/40 flex flex-col gap-1">
                  <span className="text-[10px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant">
                    {room.detailTitle}
                  </span>
                  <p className="text-xs text-on-surface">{room.reason}</p>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => handleToggleRoom(room)}
                  className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-medium transition-all duration-300 cursor-pointer ${
                    isOpen
                      ? 'bg-primary text-on-primary hover:bg-secondary'
                      : 'bg-transparent border border-secondary text-primary hover:bg-surface-container-low'
                  }`}
                >
                  {isOpen ? (
                    <>
                      <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Cerrar habitación</span>
                    </>
                  ) : (
                    <>
                      <LockOpen className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Abrir habitación</span>
                    </>
                  )}
                </button>
              </div>
            </article>
          );
        })}
      </section>

      {/* Tabla de Registro Reciente de Movimientos */}
      <section className="bg-surface-container-lowest rounded-2xl p-6 border border-primary/10 ambient-shadow flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-serif text-2xl font-semibold text-primary">
            Registro reciente de movimientos
          </h2>
          <span className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary">
            Últimas 24 horas
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-outline-variant/60">
                <th className="py-3 pr-4 text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant">
                  Hora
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
              {movements.map((mov) => (
                <tr key={mov.id}>
                  <td className="py-3.5 pr-4 text-on-surface-variant whitespace-nowrap">
                    {mov.time}
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-primary whitespace-nowrap">
                    {mov.room}
                  </td>
                  <td
                    className={`py-3.5 px-4 font-medium whitespace-nowrap ${
                      mov.tone === 'error'
                        ? 'text-error'
                        : mov.tone === 'secondary'
                          ? 'text-secondary'
                          : 'text-primary'
                    }`}
                  >
                    {mov.action}
                  </td>
                  <td className="py-3.5 px-4 text-on-surface">{mov.reason}</td>
                  <td className="py-3.5 pl-4 text-on-surface-variant whitespace-nowrap">
                    {mov.operator}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default ControlHabitaciones;
