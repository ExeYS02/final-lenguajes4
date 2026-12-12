import { useMemo, useState } from 'react';
import {
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserX,
  Users,
  X,
} from 'lucide-react';

const INITIAL_OPERATORS = [
  {
    id: 1,
    name: 'Sofía Martínez',
    legajo: 'OP-104',
    email: 'sofia.martinez@hotelmortadela.com',
    phone: '+34 612 345 678',
    shift: 'Mañana',
    status: 'Activo',
  },
  {
    id: 2,
    name: 'Carlos Rodríguez',
    legajo: 'OP-108',
    email: 'carlos.rodriguez@hotelmortadela.com',
    phone: '+34 623 456 789',
    shift: 'Tarde',
    status: 'Activo',
  },
  {
    id: 3,
    name: 'Lucía Fernández',
    legajo: 'OP-112',
    email: 'lucia.fernandez@hotelmortadela.com',
    phone: '+34 634 567 890',
    shift: 'Noche',
    status: 'Inactivo',
  },
  {
    id: 4,
    name: 'Mateo Gómez',
    legajo: 'OP-115',
    email: 'mateo.gomez@hotelmortadela.com',
    phone: '+34 645 678 901',
    shift: 'Mañana',
    status: 'Activo',
  },
  {
    id: 5,
    name: 'Valentina Ruiz',
    legajo: 'OP-119',
    email: 'valentina.ruiz@hotelmortadela.com',
    phone: '+34 656 789 012',
    shift: 'Tarde',
    status: 'Activo',
  },
];

const EMPTY_FORM = {
  name: '',
  email: '',
  phone: '',
  shift: 'Mañana',
  status: 'Activo',
};

function getInitials(fullName) {
  return fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}

function GestionOperadoresAdmin() {
  const [operators, setOperators] = useState(INITIAL_OPERATORS);
  const [searchQuery, setSearchQuery] = useState('');
  const [shiftFilter, setShiftFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formState, setFormState] = useState(EMPTY_FORM);

  const stats = useMemo(() => {
    const total = operators.length;
    const active = operators.filter((op) => op.status === 'Activo').length;
    const inactive = operators.filter((op) => op.status === 'Inactivo').length;
    return { total, active, inactive };
  }, [operators]);

  const filteredOperators = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return operators.filter((op) => {
      const matchesQuery =
        !q ||
        op.name.toLowerCase().includes(q) ||
        op.email.toLowerCase().includes(q) ||
        op.legajo.toLowerCase().includes(q);
      const matchesShift = shiftFilter === 'all' || op.shift === shiftFilter;
      const matchesStatus =
        statusFilter === 'all' || op.status === statusFilter;
      return matchesQuery && matchesShift && matchesStatus;
    });
  }, [operators, searchQuery, shiftFilter, statusFilter]);

  const openCreateModal = () => {
    setEditingId(null);
    setFormState(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (op) => {
    setEditingId(op.id);
    setFormState({
      name: op.name,
      email: op.email,
      phone: op.phone,
      shift: op.shift,
      status: op.status,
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
      name: formState.name.trim(),
      email: formState.email.trim(),
      phone: formState.phone.trim(),
      shift: formState.shift,
      status: formState.status,
    };

    if (editingId !== null) {
      setOperators((prev) =>
        prev.map((op) => (op.id === editingId ? { ...op, ...payload } : op))
      );
    } else {
      const nextCode = `OP-${120 + operators.length}`;
      setOperators((prev) => [
        { id: Date.now(), legajo: nextCode, ...payload },
        ...prev,
      ]);
    }

    closeModal();
  };

  const handleDelete = (id) => {
    setOperators((prev) => prev.filter((op) => op.id !== id));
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
            Administración de cuentas, turnos, permisos y estado operativo del
            equipo de recepción.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 bg-primary text-on-primary rounded-full px-6 py-3 text-xs font-medium hover:bg-secondary hover:-translate-y-0.5 transition-all duration-300 ambient-shadow shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Nuevo Operador</span>
        </button>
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
      <section className="bg-surface-container-lowest rounded-2xl p-5 border border-primary/5 ambient-shadow">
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
                placeholder="Buscar por nombre, email o legajo..."
                className="w-full bg-transparent border-0 border-b border-primary/20 focus:border-secondary focus:outline-none pl-7 pr-3 py-2 text-sm text-on-surface placeholder:text-on-surface-variant/60 transition-colors"
              />
            </div>
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="admin-op-shift"
              className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1.5"
            >
              Turno
            </label>
            <select
              id="admin-op-shift"
              value={shiftFilter}
              onChange={(e) => setShiftFilter(e.target.value)}
              className="w-full bg-transparent border-0 border-b border-primary/20 focus:border-secondary focus:outline-none py-2 text-sm text-on-surface cursor-pointer"
            >
              <option value="all">Todos los turnos</option>
              <option value="Mañana">Mañana</option>
              <option value="Tarde">Tarde</option>
              <option value="Noche">Noche</option>
            </select>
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
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full bg-transparent border-0 border-b border-primary/20 focus:border-secondary focus:outline-none py-2 text-sm text-on-surface cursor-pointer"
            >
              <option value="all">Todos</option>
              <option value="Activo">Activo</option>
              <option value="Inactivo">Inactivo</option>
            </select>
          </div>
        </div>
      </section>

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
                  Turno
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
              {filteredOperators.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 px-6 text-center text-sm text-on-surface-variant"
                  >
                    No se encontraron operadores con los criterios
                    seleccionados.
                  </td>
                </tr>
              ) : (
                filteredOperators.map((op, index) => {
                  const isActive = op.status === 'Activo';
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
                            {getInitials(op.name)}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-on-surface whitespace-nowrap">
                              {op.name}
                            </p>
                            <p className="text-xs text-on-surface-variant whitespace-nowrap">
                              Legajo #{op.legajo}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-sm text-on-surface-variant">
                        {op.email}
                      </td>
                      <td className="py-4 px-6 text-sm text-on-surface-variant whitespace-nowrap">
                        {op.phone}
                      </td>
                      <td className="py-4 px-6 text-sm text-on-surface whitespace-nowrap">
                        {op.shift}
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
                          {op.status}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(op)}
                            aria-label={`Editar operador ${op.name}`}
                            title="Editar operador"
                            className="p-2 rounded-full text-on-surface-variant hover:text-secondary hover:bg-surface-container transition-colors cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(op.id)}
                            aria-label={`Eliminar operador ${op.name}`}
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

        {/* Paginación visual */}
        <div className="px-6 py-4 bg-surface-container-low border-t border-primary/10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-on-surface-variant">
            Mostrando{' '}
            <strong className="text-on-surface">
              {filteredOperators.length}
            </strong>{' '}
            de <strong className="text-on-surface">{operators.length}</strong>{' '}
            operadores
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              className="px-3.5 py-1.5 rounded-full text-xs font-medium text-on-surface-variant hover:bg-surface-container-high transition-colors cursor-pointer"
            >
              Anterior
            </button>
            <button
              type="button"
              className="w-8 h-8 rounded-full bg-primary text-on-primary text-xs font-medium flex items-center justify-center cursor-pointer"
            >
              1
            </button>
            <button
              type="button"
              className="px-3.5 py-1.5 rounded-full text-xs font-medium text-on-surface-variant hover:bg-surface-container-high transition-colors cursor-pointer"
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
          <div className="bg-surface-container-lowest rounded-2xl w-full max-w-lg p-6 md:p-8 ambient-shadow border border-primary/10">
            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary mb-1">
                  ALTA DE PERSONAL
                </p>
                <h2
                  id="admin-op-modal-title"
                  className="font-serif text-2xl font-semibold text-on-surface"
                >
                  {editingId !== null ? 'Editar Operador' : 'Nuevo Operador'}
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
              <div>
                <label
                  htmlFor="modal-op-name"
                  className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1"
                >
                  Nombre Completo
                </label>
                <input
                  id="modal-op-name"
                  type="text"
                  required
                  placeholder="Ej. Alejandro Morales"
                  value={formState.name}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, name: e.target.value }))
                  }
                  className="w-full bg-transparent border-0 border-b border-primary/20 focus:border-secondary focus:outline-none py-2 text-sm text-on-surface"
                />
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
                    placeholder="alejandro@hotelmortadela.com"
                    value={formState.email}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        email: e.target.value,
                      }))
                    }
                    className="w-full bg-transparent border-0 border-b border-primary/20 focus:border-secondary focus:outline-none py-2 text-sm text-on-surface"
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
                    required
                    placeholder="+34 600 000 000"
                    value={formState.phone}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        phone: e.target.value,
                      }))
                    }
                    className="w-full bg-transparent border-0 border-b border-primary/20 focus:border-secondary focus:outline-none py-2 text-sm text-on-surface"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="modal-op-shift"
                    className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1"
                  >
                    Turno
                  </label>
                  <select
                    id="modal-op-shift"
                    value={formState.shift}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        shift: e.target.value,
                      }))
                    }
                    className="w-full bg-transparent border-0 border-b border-primary/20 focus:border-secondary focus:outline-none py-2 text-sm text-on-surface cursor-pointer"
                  >
                    <option value="Mañana">Mañana</option>
                    <option value="Tarde">Tarde</option>
                    <option value="Noche">Noche</option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="modal-op-status"
                    className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1"
                  >
                    Estado
                  </label>
                  <select
                    id="modal-op-status"
                    value={formState.status}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        status: e.target.value,
                      }))
                    }
                    className="w-full bg-transparent border-0 border-b border-primary/20 focus:border-secondary focus:outline-none py-2 text-sm text-on-surface cursor-pointer"
                  >
                    <option value="Activo">Activo</option>
                    <option value="Inactivo">Inactivo</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-6 py-2.5 rounded-full border border-secondary text-on-surface text-xs font-medium hover:bg-surface-container-low transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-7 py-2.5 rounded-full bg-primary text-on-primary text-xs font-medium hover:bg-secondary transition-colors cursor-pointer"
                >
                  Guardar Operador
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default GestionOperadoresAdmin;
