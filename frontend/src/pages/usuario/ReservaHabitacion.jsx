import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Calendar, CheckCircle2, Plus, X } from 'lucide-react';
import { ROOM_CATEGORIES } from '../../constants/roomsCatalog';

const EXCLUSIVE_SERVICES = [
  'Spa & Wellness',
  'Restaurante Gourmet',
  'Traslado Privado',
  'Servicio de Mayordomo',
  'Cata de Vinos Privada',
];

function ReservaHabitacion() {
  const location = useLocation();
  const initialRoomType =
    location.state?.selectedRoomType || ROOM_CATEGORIES[0].name;

  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [selectedRoomType, setSelectedRoomType] = useState(initialRoomType);
  const [roomQty, setRoomQty] = useState(1);
  const [addedRooms, setAddedRooms] = useState([]);

  const [selectedService, setSelectedService] = useState(EXCLUSIVE_SERVICES[0]);
  const [addedServices, setAddedServices] = useState([]);
  const [showFeedback, setShowFeedback] = useState(false);

  const handleAddRoom = () => {
    const qty = Math.max(1, Number(roomQty) || 1);
    setAddedRooms((prev) => [
      ...prev,
      { id: `${Date.now()}-${Math.random()}`, type: selectedRoomType, qty },
    ]);
  };

  const handleRemoveRoom = (id) => {
    setAddedRooms((prev) => prev.filter((item) => item.id !== id));
  };

  const handleAddService = () => {
    setAddedServices((prev) => {
      if (prev.includes(selectedService)) return prev;
      return [...prev, selectedService];
    });
  };

  const handleRemoveService = (serviceName) => {
    setAddedServices((prev) => prev.filter((item) => item !== serviceName));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setShowFeedback(true);
  };

  return (
    <div className="space-y-8">
      {/* Cabecera */}
      <section className="space-y-2">
        <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary">
          PORTAL DE HUÉSPEDES · HAUTE HOSPITALITY
        </p>
        <h1 className="font-serif text-3xl md:text-4xl font-normal text-on-surface tracking-tight">
          Reserva de Habitación
        </h1>
        <p className="text-sm text-on-surface-variant max-w-2xl leading-relaxed">
          Diseñe su próxima estancia en Hotel Mortadela seleccionando sus fechas
          de viaje, la configuración de suites deseada y los servicios
          exclusivos de nuestra casa.
        </p>
      </section>

      {/* Tarjeta Principal de Reserva */}
      <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-6 md:p-10 ambient-shadow">
        <form onSubmit={handleSubmit} className="flex flex-col gap-10">
          {/* a) Fechas de ingreso y egreso */}
          <div className="flex flex-col gap-5">
            <div className="border-b border-outline-variant/30 pb-2.5">
              <h2 className="font-serif text-2xl font-semibold text-on-surface">
                Seleccionar fechas de ingreso y egreso
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="user-checkin-date"
                  className="text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant"
                >
                  Fecha de ingreso
                </label>
                <div className="relative flex items-center border-b border-outline-variant focus-within:border-secondary transition-colors py-2.5 bg-surface-container-low/40 px-3 rounded-t-lg">
                  <input
                    id="user-checkin-date"
                    type="date"
                    value={checkIn}
                    onChange={(e) => setCheckIn(e.target.value)}
                    className="w-full bg-transparent border-0 p-0 text-sm text-on-surface focus:outline-none cursor-pointer"
                  />
                  <Calendar
                    className="w-4 h-4 text-secondary pointer-events-none ml-2 shrink-0"
                    aria-hidden="true"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="user-checkout-date"
                  className="text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant"
                >
                  Fecha de egreso
                </label>
                <div className="relative flex items-center border-b border-outline-variant focus-within:border-secondary transition-colors py-2.5 bg-surface-container-low/40 px-3 rounded-t-lg">
                  <input
                    id="user-checkout-date"
                    type="date"
                    value={checkOut}
                    onChange={(e) => setCheckOut(e.target.value)}
                    className="w-full bg-transparent border-0 p-0 text-sm text-on-surface focus:outline-none cursor-pointer"
                  />
                  <Calendar
                    className="w-4 h-4 text-secondary pointer-events-none ml-2 shrink-0"
                    aria-hidden="true"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* b) Seleccionar habitación */}
          <div className="flex flex-col gap-5">
            <div className="border-b border-outline-variant/30 pb-2.5">
              <h2 className="font-serif text-2xl font-semibold text-on-surface">
                Seleccionar habitación
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-end">
              <div className="md:col-span-8 flex flex-col gap-1.5">
                <label
                  htmlFor="user-room-type"
                  className="text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant"
                >
                  Tipo de habitación
                </label>
                <select
                  id="user-room-type"
                  value={selectedRoomType}
                  onChange={(e) => setSelectedRoomType(e.target.value)}
                  className="w-full bg-surface-container-low/40 border-0 border-b border-outline-variant focus:border-secondary focus:outline-none py-2.5 px-3 rounded-t-lg text-sm text-on-surface cursor-pointer"
                >
                  {ROOM_CATEGORIES.map((room) => (
                    <option key={room.id} value={room.name}>
                      {room.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-4 flex flex-col gap-1.5">
                <label
                  htmlFor="user-room-qty"
                  className="text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant"
                >
                  Cantidad
                </label>
                <input
                  id="user-room-qty"
                  type="number"
                  min={1}
                  max={10}
                  value={roomQty}
                  onChange={(e) => setRoomQty(e.target.value)}
                  className="w-full bg-surface-container-low/40 border-0 border-b border-outline-variant focus:border-secondary focus:outline-none py-2.5 px-3 rounded-t-lg text-sm text-on-surface"
                />
              </div>
            </div>

            {addedRooms.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {addedRooms.map((item) => (
                  <div
                    key={item.id}
                    className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-surface-container-low border border-outline-variant/50 text-xs text-on-surface"
                  >
                    <span>
                      {item.qty} × {item.type}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveRoom(item.id)}
                      aria-label={`Quitar ${item.type}`}
                      className="text-on-surface-variant hover:text-error flex items-center cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div>
              <button
                type="button"
                onClick={handleAddRoom}
                className="inline-flex items-center gap-2 rounded-full border border-secondary px-5 py-2.5 text-xs font-medium text-on-surface hover:bg-surface-container-low transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4 text-secondary" aria-hidden="true" />
                <span>Agregar Tipo de Habitación</span>
              </button>
            </div>
          </div>

          {/* c) Seleccionar servicios */}
          <div className="flex flex-col gap-5">
            <div className="border-b border-outline-variant/30 pb-2.5">
              <h2 className="font-serif text-2xl font-semibold text-on-surface">
                Seleccionar servicios
              </h2>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="user-hotel-service"
                className="text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant"
              >
                Servicios exclusivos
              </label>
              <select
                id="user-hotel-service"
                value={selectedService}
                onChange={(e) => setSelectedService(e.target.value)}
                className="w-full bg-surface-container-low/40 border-0 border-b border-outline-variant focus:border-secondary focus:outline-none py-2.5 px-3 rounded-t-lg text-sm text-on-surface cursor-pointer"
              >
                {EXCLUSIVE_SERVICES.map((srv) => (
                  <option key={srv} value={srv}>
                    {srv}
                  </option>
                ))}
              </select>
            </div>

            {addedServices.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {addedServices.map((srv) => (
                  <div
                    key={srv}
                    className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-surface-container-low border border-outline-variant/50 text-xs text-on-surface"
                  >
                    <span>{srv}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveService(srv)}
                      aria-label={`Quitar ${srv}`}
                      className="text-on-surface-variant hover:text-error flex items-center cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div>
              <button
                type="button"
                onClick={handleAddService}
                className="inline-flex items-center gap-2 rounded-full border border-secondary px-5 py-2.5 text-xs font-medium text-on-surface hover:bg-surface-container-low transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4 text-secondary" aria-hidden="true" />
                <span>Agregar servicio</span>
              </button>
            </div>
          </div>

          {/* Acción Principal */}
          <div className="pt-5 border-t border-outline-variant/30 flex items-center justify-end">
            <button
              type="submit"
              className="rounded-full bg-primary text-on-primary px-8 py-3 text-xs font-medium tracking-wide hover:bg-secondary transition-colors shadow-sm cursor-pointer"
            >
              Consultar
            </button>
          </div>
        </form>
      </section>

      {/* Feedback visual */}
      {showFeedback && (
        <div className="p-4 rounded-2xl bg-surface-container-low border border-secondary/40 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-sm text-on-surface">
            <CheckCircle2 className="w-5 h-5 text-secondary shrink-0" />
            <span>
              Consulta de disponibilidad preparada. Nuestro equipo de concierge
              está verificando su selección.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowFeedback(false)}
            aria-label="Cerrar notificación"
            className="text-on-surface-variant hover:text-on-surface cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}

export default ReservaHabitacion;
