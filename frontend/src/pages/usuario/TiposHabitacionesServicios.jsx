import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Car,
  ChevronLeft,
  ChevronRight,
  Snowflake,
  Sparkles,
  Utensils,
  Waves,
  Wifi,
  X,
} from 'lucide-react';
import SafeImage from '../../components/SafeImage';
import {
  formatARS,
  HOTEL_SERVICES,
  ROOM_CATEGORIES,
} from '../../constants/roomsCatalog';
import { fetchTarifasBasePorTipo } from '../../services/disponibilidadService';
import { fetchServiciosDisponibles } from '../../services/usuarioService';

const SERVICE_ICONS = {
  sparkles: Sparkles,
  utensils: Utensils,
  waves: Waves,
  car: Car,
};

function TiposHabitacionesServicios() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [tarifasDB, setTarifasDB] = useState({});
  const [serviciosDB, setServiciosDB] = useState({});
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;

    fetchTarifasBasePorTipo()
      .then((data) => {
        if (!cancelled) setTarifasDB(data);
      })
      .catch(() => {
        // Mantiene tarifas base en ARS del catálogo si falla la consulta
      });

    fetchServiciosDisponibles()
      .then((rows) => {
        if (cancelled) return;
        const byName = {};
        for (const row of rows) {
          byName[row.nombre.toLowerCase()] = row;
        }
        setServiciosDB(byName);
      })
      .catch(() => {
        // Mantiene catálogo oficial de servicios como respaldo
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setSelectedRoom(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handlePrevRoom = () => {
    setCurrentSlide(
      (prev) => (prev - 1 + ROOM_CATEGORIES.length) % ROOM_CATEGORIES.length
    );
  };

  const handleNextRoom = () => {
    setCurrentSlide((prev) => (prev + 1) % ROOM_CATEGORIES.length);
  };

  const handleGoToReserve = (room) => {
    setSelectedRoom(null);
    navigate('../reservar', {
      relative: 'path',
      state: { selectedRoomDbTipo: room.dbTipo },
    });
  };

  const getRoomPriceARS = (room) => {
    const dbInfo = tarifasDB[room.dbTipo.toLowerCase()];
    return dbInfo?.precioMinimo ?? room.defaultPriceARS;
  };

  return (
    <div className="space-y-12">
      {/* Cabecera Editorial */}
      <section className="space-y-2 border-b border-outline-variant/30 pb-6">
        <span className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary block">
          PORTAL DE HUÉSPEDES · HAUTE HOSPITALITY
        </span>
        <h1 className="font-serif text-3xl md:text-4xl font-normal text-primary tracking-tight">
          Tipos de Habitaciones y servicios
        </h1>
        <p className="text-sm md:text-base text-on-surface-variant max-w-2xl leading-relaxed">
          Descubra nuestras categorías de alojamiento diseñadas con arquitectura
          atemporal y acceda a experiencias exclusivas pensadas para el confort
          absoluto durante su estancia.
        </p>
      </section>

      {/* Sección 1: Carrusel de Tipos de Habitaciones */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <span className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary">
              ALOJAMIENTO
            </span>
            <h2 className="font-serif text-2xl md:text-3xl font-normal text-primary mt-1">
              Tipos de Habitaciones
            </h2>
          </div>
          <span className="text-xs text-on-surface-variant">
            {ROOM_CATEGORIES.length} categorías disponibles · Click en una
            tarjeta para ver detalle
          </span>
        </div>

        {/* Nota aclaratoria: Wi-Fi y Aire Acondicionado incluidos en todas las habitaciones */}
        <div className="rounded-2xl bg-surface-container-low/80 border border-outline-variant/40 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="w-9 h-9 rounded-full bg-surface-container-lowest border border-outline-variant/40 flex items-center justify-center text-secondary">
                <Wifi className="w-4 h-4" aria-hidden="true" />
              </span>
              <span className="w-9 h-9 rounded-full bg-surface-container-lowest border border-outline-variant/40 flex items-center justify-center text-secondary">
                <Snowflake className="w-4 h-4" aria-hidden="true" />
              </span>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.14em] font-semibold text-secondary">
                Comodidades estándar incluidas
              </p>
              <p className="text-xs sm:text-sm text-on-surface mt-0.5 leading-relaxed">
                Todas nuestras habitaciones cuentan con acceso a{' '}
                <strong>Wi-Fi de alta velocidad</strong> y{' '}
                <strong>Aire Acondicionado</strong> (frío/calor) sin costo
                adicional durante toda su estadía.
              </p>
            </div>
          </div>
          <span className="text-[10px] uppercase tracking-[0.14em] font-semibold px-3 py-1 rounded-full bg-secondary-fixed/60 text-on-secondary-fixed shrink-0 self-start sm:self-center">
            Incluido en todas
          </span>
        </div>

        {/* Carrusel de 4 diapositivas */}
        <div className="relative max-w-4xl mx-auto">
          <div className="overflow-hidden rounded-2xl">
            <div
              className="flex transition-transform duration-500 ease-out"
              style={{ transform: `translateX(-${currentSlide * 100}%)` }}
            >
              {ROOM_CATEGORIES.map((room) => {
                const priceARS = getRoomPriceARS(room);
                return (
                  <div key={room.id} className="w-full shrink-0 px-1 py-1">
                    <article
                      onClick={() => setSelectedRoom(room)}
                      className="bg-surface-container-lowest rounded-2xl border border-primary/10 overflow-hidden ambient-shadow transition-all duration-300 hover:-translate-y-0.5 hover:border-secondary/60 cursor-pointer flex flex-col"
                    >
                      <div className="w-full overflow-hidden bg-surface-container-low aspect-[16/8.5] max-h-[360px]">
                        <SafeImage
                          src={room.image}
                          alt={room.alt}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-6 flex flex-col gap-3">
                        <div className="flex items-center justify-between gap-3">
                          <h3 className="font-serif text-2xl md:text-3xl font-normal text-primary">
                            {room.name}
                          </h3>
                          <span className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary bg-secondary-fixed/50 px-3 py-1 rounded-full shrink-0">
                            {room.area}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
                          {room.description}
                        </p>
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                          <div className="flex flex-wrap gap-2">
                            <span className="text-xs font-medium bg-surface-container-low text-on-surface px-3 py-1 rounded-full">
                              {room.capacityLabel}
                            </span>
                            <span className="text-xs font-medium bg-surface-container-low text-on-surface px-3 py-1 rounded-full">
                              {room.bedLabel}
                            </span>
                          </div>
                          <span className="text-xs sm:text-sm font-semibold text-secondary">
                            Desde {formatARS(priceARS)} / noche
                          </span>
                        </div>
                      </div>
                    </article>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Flechas de navegación */}
          <button
            type="button"
            onClick={handlePrevRoom}
            aria-label="Habitación anterior"
            className="absolute left-3 top-[38%] -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-surface-container-lowest/90 backdrop-blur-sm border border-outline-variant/40 text-primary hover:bg-secondary hover:text-on-secondary hover:border-secondary flex items-center justify-center ambient-shadow transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={handleNextRoom}
            aria-label="Siguiente habitación"
            className="absolute right-3 top-[38%] -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-surface-container-lowest/90 backdrop-blur-sm border border-outline-variant/40 text-primary hover:bg-secondary hover:text-on-secondary hover:border-secondary flex items-center justify-center ambient-shadow transition-colors cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          {/* Indicadores */}
          <div
            aria-label="Indicadores de habitaciones"
            className="flex items-center justify-center gap-2.5 mt-4"
          >
            {ROOM_CATEGORIES.map((room, index) => (
              <button
                key={room.id}
                type="button"
                onClick={() => setCurrentSlide(index)}
                aria-label={room.name}
                className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
                  index === currentSlide
                    ? 'w-8 bg-secondary'
                    : 'w-2.5 bg-outline-variant/60 hover:bg-secondary/60'
                }`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Sección 2: Los 4 Servicios Oficiales del Hotel (mismos nombres que en la Home) */}
      <section className="space-y-6 pt-2">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary">
              EXPERIENCIAS &amp; BIENESTAR
            </span>
            <h2 className="font-serif text-2xl md:text-3xl font-normal text-primary mt-1">
              Servicios Exclusivos
            </h2>
          </div>

          <span className="text-xs text-on-surface-variant">
            Opcionales por día al momento de reservar · Tarifas en ARS
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {HOTEL_SERVICES.map((service) => {
            const dbService = serviciosDB[service.name.toLowerCase()];
            const priceARS = dbService?.precio ?? service.defaultPriceARS;
            const Icon = SERVICE_ICONS[service.icon] || Sparkles;

            return (
              <div
                key={service.id}
                className="bg-surface-container-lowest rounded-2xl p-6 border border-primary/10 ambient-shadow flex flex-col justify-between gap-5 hover:-translate-y-0.5 transition-transform duration-300"
              >
                <div className="space-y-3">
                  <div className="w-11 h-11 rounded-full bg-surface-container-low flex items-center justify-center text-secondary">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="font-serif text-2xl font-normal text-primary leading-snug">
                    {service.name}
                  </h3>
                  <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
                    {dbService?.descripcion || service.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-outline-variant/30 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant">
                      Tarifa diaria
                    </span>
                    <span className="text-xs font-semibold text-secondary">
                      {formatARS(priceARS)} / día
                    </span>
                  </div>
                  <p className="text-[10px] uppercase tracking-[0.12em] text-outline">
                    {service.schedule}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Modal de Detalle de Habitación */}
      {selectedRoom && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-room-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedRoom(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-primary/50 backdrop-blur-sm"
        >
          <div className="relative bg-surface-container-lowest rounded-2xl border border-primary/10 overflow-hidden ambient-shadow max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setSelectedRoom(null)}
              aria-label="Cerrar modal"
              className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-surface-container-lowest/90 backdrop-blur-sm border border-outline-variant/40 text-primary hover:bg-primary hover:text-on-primary flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="aspect-[16/9] w-full overflow-hidden bg-surface-container-low">
              <SafeImage
                src={selectedRoom.image}
                alt={selectedRoom.alt}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="p-6 md:p-8 space-y-5">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <h3
                    id="modal-room-title"
                    className="font-serif text-3xl text-primary"
                  >
                    {selectedRoom.name}
                  </h3>
                  <span className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary bg-secondary-fixed/50 px-3 py-1 rounded-full shrink-0">
                    {selectedRoom.area}
                  </span>
                </div>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  {selectedRoom.description}
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {selectedRoom.amenities.map((item) => (
                    <span
                      key={item}
                      className="text-xs font-medium bg-surface-container-low text-on-surface px-3 py-1 rounded-full"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-5 border-t border-outline-variant/30 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="font-serif text-2xl font-semibold text-primary">
                    {formatARS(getRoomPriceARS(selectedRoom))}
                  </span>
                  <span className="text-xs text-on-surface-variant">
                    {' '}
                    / noche
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleGoToReserve(selectedRoom)}
                  className="text-xs font-medium text-on-primary bg-primary hover:bg-secondary rounded-full px-6 py-2.5 transition-colors cursor-pointer"
                >
                  Consultar disponibilidad
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default TiposHabitacionesServicios;
