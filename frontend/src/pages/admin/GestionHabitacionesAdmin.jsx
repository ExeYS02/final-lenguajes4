import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { ROOM_CATEGORIES } from '../../constants/roomsCatalog';

const INITIAL_ROOMS = [
  {
    id: 1,
    number: '101',
    type: 'Habitación Estándar',
    floor: 1,
    capacity: 2,
    rate: 280,
    status: 'Disponible',
  },
  {
    id: 2,
    number: '204',
    type: 'Habitación Superior',
    floor: 2,
    capacity: 2,
    rate: 420,
    status: 'Ocupada',
  },
  {
    id: 3,
    number: '305',
    type: 'Suite Deluxe',
    floor: 3,
    capacity: 3,
    rate: 690,
    status: 'Disponible',
  },
  {
    id: 4,
    number: '401',
    type: 'Suite Deluxe',
    floor: 4,
    capacity: 4,
    rate: 750,
    status: 'Mantenimiento',
  },
  {
    id: 5,
    number: '502',
    type: 'Suite Presidencial',
    floor: 5,
    capacity: 4,
    rate: 1450,
    status: 'Ocupada',
  },
];

const EMPTY_FORM = {
  number: '',
  floor: '1',
  type: ROOM_CATEGORIES[0].name,
  capacity: '2',
  rate: '350',
  status: 'Disponible',
};

function getStatusBadge(status) {
  if (status === 'Disponible') {
    return 'bg-secondary-fixed text-on-secondary-fixed';
  }
  if (status === 'Ocupada') {
    return 'bg-surface-container-high text-on-surface';
  }
  return 'bg-error-container text-on-error-container';
}

function GestionHabitacionesAdmin() {
  const [rooms, setRooms] = useState(INITIAL_ROOMS);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('Todas');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formState, setFormState] = useState(EMPTY_FORM);

  const stats = useMemo(() => {
    const total = rooms.length;
    const available = rooms.filter((r) => r.status === 'Disponible').length;
    const occupied = rooms.filter((r) => r.status === 'Ocupada').length;
    const maintenance = rooms.filter((r) => r.status === 'Mantenimiento').length;
    return { total, available, occupied, maintenance };
  }, [rooms]);

  const filteredRooms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rooms.filter((room) => {
      const matchesQuery =
        !q ||
        room.number.toLowerCase().includes(q) ||
        room.type.toLowerCase().includes(q);
      const matchesType = typeFilter === 'all' || room.type === typeFilter;
      const matchesStatus =
        statusFilter === 'Todas' || room.status === statusFilter;
      return matchesQuery && matchesType && matchesStatus;
    });
  }, [rooms, searchQuery, typeFilter, statusFilter]);

  const openCreateModal = () => {
    setEditingId(null);
    setFormState(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (room) => {
    setEditingId(room.id);
    setFormState({
      number: room.number,
      floor: String(room.floor),
      type: room.type,
      capacity: String(room.capacity),
      rate: String(room.rate),
      status: room.status,
    });
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingId(null);
    setFormState(EMPTY_FORM);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      number: formState.number.trim(),
      floor: Number(formState.floor) || 1,
      type: formState.type,
      capacity: Number(formState.capacity) || 1,
      rate: Number(formState.rate) || 0,
      status: formState.status,
    };

    if (editingId !== null) {
      setRooms((prev) =>
        prev.map((room) =>
          room.id === editingId ? { ...room, ...payload } : room
        )
      );
    } else {
      setRooms((prev) => [{ id: Date.now(), ...payload }, ...prev]);
    }

    closeModal();
  };

  const handleDelete = (id) => {
    setRooms((prev) => prev.filter((room) => room.id !== id));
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
              disponibilidad operativa de suites y habitaciones.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 bg-primary text-on-primary hover:bg-secondary transition-all duration-300 rounded-full px-6 py-3 text-xs font-medium shrink-0 hover:-translate-y-0.5 cursor-pointer shadow-sm"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Nueva Habitación</span>
          </button>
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
            {stats.available}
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
            En Mantenimiento
          </p>
          <p className="font-serif text-3xl text-error mt-1">
            {stats.maintenance}
          </p>
        </div>
      </section>

      {/* Barra de Búsqueda y Filtros */}
      <section className="bg-surface-container-lowest rounded-2xl p-5 ambient-shadow border border-outline-variant/30">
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
                placeholder="Número o tipo de habitación..."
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
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full bg-transparent border-0 border-b border-outline-variant focus:border-secondary focus:outline-none py-2 text-sm text-on-surface cursor-pointer"
            >
              <option value="all">Todos los tipos</option>
              {ROOM_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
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
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full bg-transparent border-0 border-b border-outline-variant focus:border-secondary focus:outline-none py-2 text-sm text-on-surface cursor-pointer"
            >
              <option value="Todas">Todas</option>
              <option value="Disponible">Disponible</option>
              <option value="Ocupada">Ocupada</option>
              <option value="Mantenimiento">Mantenimiento</option>
            </select>
          </div>
        </div>
      </section>

      {/* Tabla CRUD */}
      <section className="bg-surface-container-lowest rounded-2xl ambient-shadow border border-outline-variant/30 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-low border-b border-outline-variant/40">
                <th className="py-4 px-6 text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant whitespace-nowrap">
                  N° Habitación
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
              {filteredRooms.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-10 px-6 text-center text-sm text-on-surface-variant"
                  >
                    No se encontraron habitaciones con los criterios
                    seleccionados.
                  </td>
                </tr>
              ) : (
                filteredRooms.map((room) => (
                  <tr
                    key={room.id}
                    className="hover:bg-surface-container-low/50 transition-colors"
                  >
                    <td className="py-4 px-6 text-sm font-semibold text-primary whitespace-nowrap">
                      {room.number}
                    </td>
                    <td className="py-4 px-6 text-sm text-on-surface">
                      {room.type}
                    </td>
                    <td className="py-4 px-6 text-sm text-on-surface-variant whitespace-nowrap">
                      Piso {room.floor}
                    </td>
                    <td className="py-4 px-6 text-sm text-on-surface-variant whitespace-nowrap">
                      {room.capacity}{' '}
                      {room.capacity === 1 ? 'huésped' : 'huéspedes'}
                    </td>
                    <td className="py-4 px-6 whitespace-nowrap">
                      <span className="font-serif text-xl font-semibold text-primary">
                        ${room.rate.toLocaleString('en-US')}
                      </span>{' '}
                      <span className="text-xs text-on-surface-variant">
                        USD
                      </span>
                    </td>
                    <td className="py-4 px-6 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${getStatusBadge(
                          room.status
                        )}`}
                      >
                        {room.status}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(room)}
                          aria-label={`Editar habitación ${room.number}`}
                          title="Editar habitación"
                          className="p-2 rounded-full text-on-surface-variant hover:text-secondary hover:bg-surface-container-high transition-colors cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(room.id)}
                          aria-label={`Eliminar habitación ${room.number}`}
                          title="Eliminar habitación"
                          className="p-2 rounded-full text-on-surface-variant hover:text-error hover:bg-error-container/40 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pie de paginación visual */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-6 py-4 bg-surface-container-low/60 border-t border-outline-variant/30">
          <p className="text-xs text-on-surface-variant">
            Mostrando <strong className="text-on-surface">{filteredRooms.length}</strong> de{' '}
            <strong className="text-on-surface">{rooms.length}</strong> habitaciones
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              className="px-3 py-1.5 rounded-full text-xs font-medium text-on-surface-variant hover:text-primary hover:bg-surface-container-high transition-colors cursor-pointer"
            >
              Anterior
            </button>
            <button
              type="button"
              className="w-8 h-8 rounded-full text-xs font-medium bg-primary text-on-primary cursor-pointer"
            >
              1
            </button>
            <button
              type="button"
              className="px-3 py-1.5 rounded-full text-xs font-medium text-on-surface-variant hover:text-primary hover:bg-surface-container-high transition-colors cursor-pointer"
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
          <div className="bg-surface-container-lowest rounded-2xl w-full max-w-lg p-6 md:p-8 ambient-shadow border border-outline-variant/30">
            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary">
                  INVENTARIO
                </p>
                <h2
                  id="admin-room-modal-title"
                  className="font-serif text-2xl font-semibold text-primary mt-0.5"
                >
                  {editingId !== null
                    ? `Editar Habitación ${formState.number}`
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
                    placeholder="Ej. 601"
                    value={formState.number}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        number: e.target.value,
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
                    value={formState.floor}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        floor: e.target.value,
                      }))
                    }
                    className="w-full bg-transparent border-0 border-b border-outline-variant focus:border-secondary focus:outline-none py-2 text-sm text-on-surface"
                  />
                </div>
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
                  value={formState.type}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, type: e.target.value }))
                  }
                  className="w-full bg-transparent border-0 border-b border-outline-variant focus:border-secondary focus:outline-none py-2 text-sm text-on-surface cursor-pointer"
                >
                  {ROOM_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                </select>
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
                    max={8}
                    required
                    value={formState.capacity}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        capacity: e.target.value,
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
                    Tarifa / Noche (USD)
                  </label>
                  <input
                    id="modal-room-rate"
                    type="number"
                    min={50}
                    step={10}
                    required
                    value={formState.rate}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        rate: e.target.value,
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
                  value={formState.status}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      status: e.target.value,
                    }))
                  }
                  className="w-full bg-transparent border-0 border-b border-outline-variant focus:border-secondary focus:outline-none py-2 text-sm text-on-surface cursor-pointer"
                >
                  <option value="Disponible">Disponible</option>
                  <option value="Ocupada">Ocupada</option>
                  <option value="Mantenimiento">Mantenimiento</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-5 py-2.5 rounded-full border border-secondary text-primary text-xs font-medium hover:bg-surface-container-low transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-full bg-primary text-on-primary hover:bg-secondary text-xs font-medium transition-colors cursor-pointer"
                >
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default GestionHabitacionesAdmin;
