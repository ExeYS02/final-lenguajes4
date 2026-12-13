import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  BedDouble,
  Car,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Gem,
  Landmark,
  MapPin,
  PlaneTakeoff,
  Search,
  Send,
  Sparkles,
  Utensils,
  Waves,
  Wifi,
  Wine,
  X,
} from 'lucide-react';
import DatePickerInput from '../components/DatePickerInput';
import HotelLocationMap from '../components/HotelLocationMap';
import SafeImage from '../components/SafeImage';
import { formatARS, ROOM_CATEGORIES } from '../constants/roomsCatalog';
import { enviarConsultaPublica } from '../services/consultasService';
import {
  consultarDisponibilidadPorTipo,
  fetchTarifasBasePorTipo,
} from '../services/disponibilidadService';

const ROOM_PERK_ICONS = {
  'suite-presidencial': Gem,
  'suite-deluxe': Wine,
  'habitacion-superior': Wifi,
  'habitacion-estandar': Wifi,
};

const HERO_SLIDES = [
  {
    id: 'slide-1',
    eyebrow: 'Refugio de Calma & Sofisticación',
    title: 'Un oasis de exclusividad atemporal',
    description:
      'Descubra una experiencia de descanso absoluto, arquitectura serena y hospitalidad de distinción internacional.',
    ctaLabel: 'EXPLORAR SUITES',
    ctaHref: '#habitaciones',
    image: '/images/hero-1.jpeg',
    alt: 'Fachada y Piscina Hotel Mortadela',
  },
  {
    id: 'slide-2',
    eyebrow: 'Confort Sin Precedentes',
    title: 'Suite Presidencial & Balcones Privados',
    description:
      'Espacios diseñados al mínimo detalle con materiales nobles, lencería de algodón egipcio y vistas memorables.',
    ctaLabel: 'VER DETALLES',
    ctaHref: '#habitaciones',
    image: '/images/hero-2.jpeg',
    alt: 'Suite Presidencial con Vista Panorámica',
  },
  {
    id: 'slide-3',
    eyebrow: 'Sabores de Origen',
    title: 'Gastronomía de Autor & Cava Selecta',
    description:
      'Un viaje culinario que armoniza ingredientes locales selectos con técnicas culinarias de vanguardia.',
    ctaLabel: 'RESERVAR MESA',
    ctaHref: '#servicios',
    image: '/images/hero-3.jpeg',
    alt: 'Restaurante Gourmet y Coctelería de Autor',
  },
];

const SERVICES = [
  {
    title: 'Spa Holístico & Sauna',
    description:
      'Terapias relajantes con aceites esenciales botánicos, circuito de aguas termales y sauna finlandés seco.',
    Icon: Sparkles,
  },
  {
    title: 'Restaurante De Autor',
    description:
      'Menú degustación estacional con ingredientes orgánicos y maridaje curado por nuestro sommelier en jefe.',
    Icon: Utensils,
  },
  {
    title: 'Piscina Climatizada',
    description:
      'Espacio semicubierto abierto todo el año con tumbonas reclinables, bar acuático y vista al cielo nocturno.',
    Icon: Waves,
  },
  {
    title: 'Transfer Privado',
    description:
      'Recepción y traslados privados desde y hacia el aeropuerto en vehículos ejecutivos con comodidades de lujo.',
    Icon: Car,
  },
];

function getISODateOffset(daysOffset = 0) {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysToISO(isoDate, days) {
  const [y, m, d] = String(isoDate).split('-').map(Number);
  if (!y || !m || !d) return getISODateOffset(days);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(date.getDate()).padStart(2, '0')}`;
}

function calculateNights(startISO, endISO) {
  if (!startISO || !endISO) return 0;
  const start = new Date(`${startISO}T00:00:00`);
  const end = new Date(`${endISO}T00:00:00`);
  const diff = Math.round((end - start) / 86400000);
  return diff > 0 ? diff : 0;
}

function formatReadableDate(iso) {
  if (!iso) return '—';
  const [y, m, d] = String(iso).split('-').map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString('es-AR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function Home() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [tarifasDB, setTarifasDB] = useState({});

  // Estado del mini formulario de disponibilidad
  const todayISO = useMemo(() => getISODateOffset(0), []);
  const [checkIn, setCheckIn] = useState(() => getISODateOffset(0));
  const [checkOut, setCheckOut] = useState(() => getISODateOffset(2));
  const [selectedRoomTipo, setSelectedRoomTipo] = useState(
    ROOM_CATEGORIES[0].dbTipo
  );
  const [checkingAvailability, setCheckingAvailability] = useState(false);
  const [availabilityModal, setAvailabilityModal] = useState(null);

  // Estado del formulario de Consultas & Asistencia
  const [consultaForm, setConsultaForm] = useState({
    nombre: '',
    apellido: '',
    email: '',
    asunto: '',
    mensaje: '',
  });
  const [sendingConsulta, setSendingConsulta] = useState(false);
  const [consultaFeedback, setConsultaFeedback] = useState(null);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchTarifasBasePorTipo()
      .then((data) => {
        if (!cancelled) setTarifasDB(data);
      })
      .catch(() => {
        // Si falla la consulta inicial, se muestran las tarifas base en ARS del catálogo
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!availabilityModal) return undefined;
    const handleEsc = (e) => {
      if (e.key === 'Escape') setAvailabilityModal(null);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [availabilityModal]);

  const handleCheckInChange = (newCheckIn) => {
    setCheckIn(newCheckIn);
    if (!checkOut || checkOut <= newCheckIn) {
      setCheckOut(addDaysToISO(newCheckIn, 1));
    }
  };

  const handlePrevSlide = () => {
    setCurrentSlide(
      (prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length
    );
  };

  const handleNextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length);
  };

  const handleCheckAvailability = async (e) => {
    e.preventDefault();
    const roomMeta =
      ROOM_CATEGORIES.find((r) => r.dbTipo === selectedRoomTipo) ||
      ROOM_CATEGORIES[0];

    if (!checkIn || !checkOut || checkOut <= checkIn) {
      setAvailabilityModal({
        status: 'error',
        roomName: roomMeta.name,
        message: 'La fecha de salida debe ser posterior a la fecha de llegada.',
      });
      return;
    }

    setCheckingAvailability(true);
    try {
      const result = await consultarDisponibilidadPorTipo({
        tipo: roomMeta.dbTipo,
        fechaIngreso: checkIn,
        fechaEgreso: checkOut,
      });

      const nights = calculateNights(checkIn, checkOut);
      setAvailabilityModal({
        status: result.disponible ? 'available' : 'unavailable',
        roomName: roomMeta.name,
        checkIn,
        checkOut,
        nights,
        cantidadDisponible: result.cantidadDisponible,
        precioNoche: result.precioMinimo ?? roomMeta.defaultPriceARS,
      });
    } catch (err) {
      setAvailabilityModal({
        status: 'error',
        roomName: roomMeta.name,
        message:
          err instanceof Error
            ? err.message
            : 'No se pudo consultar la disponibilidad en este momento.',
      });
    } finally {
      setCheckingAvailability(false);
    }
  };

  const handleSelectRoomToConsult = (dbTipo) => {
    setSelectedRoomTipo(dbTipo);
    const el = document.getElementById('reservar');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handleConsultaChange = (field, value) => {
    setConsultaForm((prev) => ({ ...prev, [field]: value }));
    if (consultaFeedback) setConsultaFeedback(null);
  };

  const handleSubmitConsulta = async (e) => {
    e.preventDefault();
    setSendingConsulta(true);
    setConsultaFeedback(null);

    try {
      await enviarConsultaPublica(consultaForm);
      setConsultaFeedback({
        type: 'success',
        message:
          '¡Gracias por escribirnos! Su consulta fue registrada correctamente y nuestro equipo le responderá a la brevedad.',
      });
      setConsultaForm({
        nombre: '',
        apellido: '',
        email: '',
        asunto: '',
        mensaje: '',
      });
    } catch (err) {
      setConsultaFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'No se pudo enviar su consulta. Intente nuevamente.',
      });
    } finally {
      setSendingConsulta(false);
    }
  };

  const minCheckOutISO = useMemo(
    () => (checkIn ? addDaysToISO(checkIn, 1) : getISODateOffset(1)),
    [checkIn]
  );

  return (
    <>
      {/* Hero Carousel + Motor de Consulta de Disponibilidad */}
      <section
        id="inicio"
        className="relative w-full h-[82vh] min-h-[600px] max-h-[820px] bg-stone-900 scroll-mt-28"
      >
        {/* Contenedor de diapositivas con overflow-hidden para no recortar el popover del calendario */}
        <div className="absolute inset-0 overflow-hidden">
          {HERO_SLIDES.map((slide, idx) => {
            const isActive = idx === currentSlide;
            const HeadingTag = idx === 0 ? 'h1' : 'h2';
            return (
              <div
                key={slide.id}
                className={`carousel-slide absolute inset-0 w-full h-full ${
                  isActive ? 'active' : 'inactive'
                }`}
                aria-hidden={!isActive}
              >
                <SafeImage
                  src={slide.image}
                  alt={slide.alt}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-brand-charcoal via-brand-charcoal/45 to-black/20" />
                <div className="absolute inset-0 flex items-center justify-center text-center p-6">
                  <div className="max-w-3xl -translate-y-8">
                    <p className="text-brand-gold tracking-[0.35em] text-xs uppercase font-semibold mb-3">
                      {slide.eyebrow}
                    </p>
                    <HeadingTag className="font-serif text-4xl sm:text-5xl md:text-7xl font-normal text-white leading-tight mb-4">
                      {slide.title}
                    </HeadingTag>
                    <p className="text-stone-200 font-light text-sm sm:text-base md:text-lg max-w-xl mx-auto mb-8">
                      {slide.description}
                    </p>
                    <a
                      href={slide.ctaHref}
                      className="inline-flex items-center gap-2 text-xs tracking-[0.2em] uppercase font-semibold text-white border-b-2 border-brand-gold pb-1 hover:text-brand-gold transition"
                    >
                      <span>{slide.ctaLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Controles Prev / Next */}
        <button
          type="button"
          onClick={handlePrevSlide}
          aria-label="Diapositiva anterior"
          className="absolute left-4 sm:left-6 top-1/2 -translate-y-1/2 z-20 w-11 h-11 sm:w-12 sm:h-12 rounded-full border border-white/30 bg-black/30 text-white hover:bg-white hover:text-brand-charcoal flex items-center justify-center transition backdrop-blur-sm cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={handleNextSlide}
          aria-label="Siguiente diapositiva"
          className="absolute right-4 sm:right-6 top-1/2 -translate-y-1/2 z-20 w-11 h-11 sm:w-12 sm:h-12 rounded-full border border-white/30 bg-black/30 text-white hover:bg-white hover:text-brand-charcoal flex items-center justify-center transition backdrop-blur-sm cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        {/* Indicadores */}
        <div className="absolute bottom-32 md:bottom-28 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3">
          {HERO_SLIDES.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              onClick={() => setCurrentSlide(idx)}
              aria-label={`Ir a diapositiva ${idx + 1}`}
              className={`h-1 rounded-full transition-all duration-300 cursor-pointer ${
                idx === currentSlide
                  ? 'bg-brand-gold w-9'
                  : 'bg-white/40 hover:bg-white w-5'
              }`}
            />
          ))}
        </div>

        {/* Barra flotante de consulta de disponibilidad */}
        <div
          id="reservar"
          className="absolute bottom-4 left-1/2 -translate-x-1/2 w-11/12 max-w-5xl z-30 scroll-mt-32"
        >
          <div className="bg-white/95 backdrop-blur-md p-4 md:p-5 rounded-2xl shadow-2xl border border-stone-200">
            <form
              onSubmit={handleCheckAvailability}
              className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center"
            >
              <div className="border-b md:border-b-0 md:border-r border-stone-200 pb-2 md:pb-0 md:pr-4">
                <DatePickerInput
                  id="booking-checkin"
                  label="Llegada (Check-in)"
                  value={checkIn}
                  onChange={handleCheckInChange}
                  minDate={todayISO}
                  iconType="calendar"
                  popoverDirection="up"
                />
              </div>

              <div className="border-b md:border-b-0 md:border-r border-stone-200 pb-2 md:pb-0 md:pr-4">
                <DatePickerInput
                  id="booking-checkout"
                  label="Salida (Check-out)"
                  value={checkOut}
                  onChange={setCheckOut}
                  minDate={minCheckOutISO}
                  iconType="checkout"
                  popoverDirection="up"
                />
              </div>

              <div className="border-b md:border-b-0 md:border-r border-stone-200 pb-2 md:pb-0 md:pr-4">
                <label
                  htmlFor="booking-room-type"
                  className="block text-[10px] uppercase font-bold tracking-wider text-brand-muted"
                >
                  Tipo de habitación
                </label>
                <div className="flex items-center gap-2 mt-1">
                  <BedDouble
                    className="w-4 h-4 text-brand-gold shrink-0"
                    aria-hidden="true"
                  />
                  <select
                    id="booking-room-type"
                    value={selectedRoomTipo}
                    onChange={(e) => setSelectedRoomTipo(e.target.value)}
                    className="w-full text-xs font-semibold text-brand-charcoal border-none p-0 focus:outline-none bg-transparent cursor-pointer"
                  >
                    {ROOM_CATEGORIES.map((room) => (
                      <option key={room.id} value={room.dbTipo}>
                        {room.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <button
                  type="submit"
                  disabled={checkingAvailability}
                  className="w-full py-3.5 px-6 rounded-xl bg-brand-charcoal hover:bg-brand-gold text-white font-semibold text-xs tracking-widest uppercase transition-all duration-300 shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <Search className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {checkingAvailability ? 'CONSULTANDO...' : 'CONSULTAR'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* Sección Habitaciones */}
      <section
        id="habitaciones"
        className="py-24 max-w-7xl mx-auto px-6 lg:px-10 scroll-mt-28"
      >
        <div className="text-center max-w-2xl mx-auto mb-16">
          <p className="text-xs font-bold tracking-[0.25em] uppercase text-brand-gold mb-2">
            Alojamiento de Distinción
          </p>
          <h2 className="font-serif text-4xl md:text-5xl text-brand-charcoal font-normal">
            Nuestras Habitaciones
          </h2>
          <div className="w-12 h-0.5 bg-brand-gold mx-auto mt-4 mb-4" />
          <p className="text-brand-muted text-sm leading-relaxed">
            Cada espacio ha sido concebido para propiciar una atmósfera de
            sosiego, con materiales orgánicos y vistas exclusivas. Tarifas
            expresadas en pesos argentinos (ARS).
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {ROOM_CATEGORIES.map((room) => {
            const PerkIcon = ROOM_PERK_ICONS[room.id] || Wifi;
            const dbInfo = tarifasDB[room.dbTipo.toLowerCase()];
            const priceARS = dbInfo?.precioMinimo ?? room.defaultPriceARS;
            const specs = [room.area, room.bedLabel, room.capacityLabel];
            return (
              <article
                key={room.id}
                className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 border border-stone-100 flex flex-col group"
              >
                <div className="relative aspect-[16/9] overflow-hidden bg-stone-100">
                  <SafeImage
                    src={room.image}
                    alt={room.alt}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <span className="absolute top-3 right-3 bg-brand-charcoal/85 text-white text-[10px] tracking-wider uppercase px-2.5 py-1 rounded-full backdrop-blur-sm">
                    Desde {formatARS(priceARS)} / noche
                  </span>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 text-stone-400 text-[11px] mb-2">
                      {specs.map((spec, index) => (
                        <span
                          key={spec}
                          className="inline-flex items-center gap-1.5"
                        >
                          {index > 0 && <span>•</span>}
                          <span>{spec}</span>
                        </span>
                      ))}
                    </div>
                    <h3 className="font-serif text-2xl font-normal text-brand-charcoal group-hover:text-brand-gold transition-colors">
                      {room.name}
                    </h3>
                    <p className="text-stone-500 text-xs mt-2 leading-relaxed">
                      {room.description}
                    </p>
                  </div>

                  <div className="pt-5 mt-4 border-t border-stone-100 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-brand-muted font-medium inline-flex items-center gap-1.5">
                      <PerkIcon
                        className="w-3.5 h-3.5 text-brand-bronze shrink-0"
                        aria-hidden="true"
                      />
                      <span>{room.perk}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSelectRoomToConsult(room.dbTipo)}
                      className="text-xs font-semibold tracking-wider text-brand-charcoal uppercase hover:text-brand-gold inline-flex items-center gap-1 transition-colors shrink-0 cursor-pointer"
                    >
                      <span>Consultar</span>
                      <ChevronRight
                        className="w-3.5 h-3.5"
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Sección Servicios */}
      <section
        id="servicios"
        className="py-20 bg-brand-warmgray border-y border-brand-sand/50 scroll-mt-28"
      >
        <div className="max-w-7xl mx-auto px-6 lg:px-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between mb-16 gap-6">
            <div>
              <p className="text-xs font-bold tracking-[0.25em] uppercase text-brand-gold mb-2">
                Experiencias Integrales
              </p>
              <h2 className="font-serif text-4xl md:text-5xl text-brand-charcoal font-normal">
                Servicios Exclusivos
              </h2>
            </div>
            <p className="text-brand-muted text-sm max-w-md">
              Diseñamos cada momento de su estancia para brindar equilibrio,
              desconexión y deleite sensorial.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {SERVICES.map(({ title, description, Icon }) => (
              <div
                key={title}
                className="p-8 bg-white rounded-2xl border border-stone-200/70 hover:-translate-y-1 transition duration-300"
              >
                <div className="w-12 h-12 rounded-full bg-brand-sand/40 flex items-center justify-center text-brand-bronze mb-6">
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="font-serif text-2xl text-brand-charcoal mb-2">
                  {title}
                </h3>
                <p className="text-xs text-stone-500 leading-relaxed">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Sección Ubicación (Mapa Interactivo Leaflet) */}
      <section
        id="ubicacion"
        className="py-24 max-w-7xl mx-auto px-6 lg:px-10 scroll-mt-28"
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div>
            <p className="text-xs font-bold tracking-[0.25em] uppercase text-brand-gold mb-2">
              Punto de Encuentro
            </p>
            <h2 className="font-serif text-4xl md:text-5xl text-brand-charcoal font-normal mb-6">
              Una Ubicación Inmejorable
            </h2>
            <p className="text-stone-600 text-sm leading-relaxed mb-6">
              Situado sobre la emblemática Avenida Corrientes, en el corazón
              cultural y financiero de Buenos Aires, Hotel Mortadela ofrece
              acceso inmediato a los principales teatros, galerías históricas y
              restaurantes icónicos de la ciudad.
            </p>
            <ul className="space-y-4 text-xs text-stone-700">
              <li className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-brand-gold shrink-0 mt-0.5" />
                <span>
                  <strong>Dirección:</strong> Av. Corrientes entre Maipú y
                  Esmeralda, Ciudad Autónoma de Buenos Aires
                </span>
              </li>
              <li className="flex items-start gap-3">
                <Landmark className="w-4 h-4 text-brand-gold shrink-0 mt-0.5" />
                <span>
                  <strong>Puntos de Interés:</strong> Alta proximidad al{' '}
                  <strong>Obelisco</strong> (a solo 4 cuadras), una de las
                  edificaciones más importantes y populares de Argentina, junto
                  al Teatro Colón y la peatonal Florida.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <PlaneTakeoff className="w-4 h-4 text-brand-gold shrink-0 mt-0.5" />
                <span>
                  <strong>Aeropuertos:</strong> A 15 minutos de Aeroparque Jorge
                  Newbery y 35 minutos de Ezeiza en transfer directo
                </span>
              </li>
            </ul>
          </div>

          <HotelLocationMap />
        </div>
      </section>

      {/* Sección Consultas */}
      <section
        id="consultas"
        className="py-24 bg-brand-warmgray border-t border-brand-sand/50 scroll-mt-28"
      >
        <div className="max-w-4xl mx-auto px-6 lg:px-10">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-bold tracking-[0.25em] uppercase text-brand-gold mb-2">
              Atención Personalizada
            </p>
            <h2 className="font-serif text-4xl md:text-5xl text-brand-charcoal font-normal">
              Consultas &amp; Asistencia
            </h2>
            <div className="w-12 h-0.5 bg-brand-gold mx-auto mt-4 mb-4" />
            <p className="text-brand-muted text-sm leading-relaxed">
              Nuestro equipo de conserjería le responderá a la brevedad para
              coordinar su estancia o resolver cualquier inquietud.
            </p>
          </div>

          <div className="bg-white rounded-2xl p-8 md:p-10 shadow-lg border border-stone-200/80">
            <form className="space-y-6" onSubmit={handleSubmitConsulta}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label
                    htmlFor="consulta-nombre"
                    className="block text-xs uppercase font-bold tracking-wider text-brand-muted mb-2"
                  >
                    Nombre
                  </label>
                  <input
                    id="consulta-nombre"
                    name="nombre"
                    type="text"
                    value={consultaForm.nombre}
                    onChange={(e) =>
                      handleConsultaChange('nombre', e.target.value)
                    }
                    placeholder="Ingrese su nombre"
                    required
                    className="w-full px-4 py-3 rounded-xl border border-stone-200 text-sm text-brand-charcoal focus:outline-none focus:ring-1 focus:ring-brand-gold focus:border-brand-gold bg-stone-50 transition"
                  />
                </div>

                <div>
                  <label
                    htmlFor="consulta-apellido"
                    className="block text-xs uppercase font-bold tracking-wider text-brand-muted mb-2"
                  >
                    Apellido
                  </label>
                  <input
                    id="consulta-apellido"
                    name="apellido"
                    type="text"
                    value={consultaForm.apellido}
                    onChange={(e) =>
                      handleConsultaChange('apellido', e.target.value)
                    }
                    placeholder="Ingrese su apellido"
                    required
                    className="w-full px-4 py-3 rounded-xl border border-stone-200 text-sm text-brand-charcoal focus:outline-none focus:ring-1 focus:ring-brand-gold focus:border-brand-gold bg-stone-50 transition"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="consulta-email"
                  className="block text-xs uppercase font-bold tracking-wider text-brand-muted mb-2"
                >
                  Correo Electrónico
                </label>
                <input
                  id="consulta-email"
                  name="email"
                  type="email"
                  value={consultaForm.email}
                  onChange={(e) =>
                    handleConsultaChange('email', e.target.value)
                  }
                  placeholder="ejemplo@correo.com"
                  required
                  className="w-full px-4 py-3 rounded-xl border border-stone-200 text-sm text-brand-charcoal focus:outline-none focus:ring-1 focus:ring-brand-gold focus:border-brand-gold bg-stone-50 transition"
                />
              </div>

              <div>
                <label
                  htmlFor="consulta-asunto"
                  className="block text-xs uppercase font-bold tracking-wider text-brand-muted mb-2"
                >
                  Asunto
                </label>
                <input
                  id="consulta-asunto"
                  name="asunto"
                  type="text"
                  value={consultaForm.asunto}
                  onChange={(e) =>
                    handleConsultaChange('asunto', e.target.value)
                  }
                  placeholder="Ej. Consulta de disponibilidad, traslado o solicitud especial"
                  required
                  className="w-full px-4 py-3 rounded-xl border border-stone-200 text-sm text-brand-charcoal focus:outline-none focus:ring-1 focus:ring-brand-gold focus:border-brand-gold bg-stone-50 transition"
                />
              </div>

              <div>
                <label
                  htmlFor="consulta-mensaje"
                  className="block text-xs uppercase font-bold tracking-wider text-brand-muted mb-2"
                >
                  Detalle de la Consulta
                </label>
                <textarea
                  id="consulta-mensaje"
                  name="mensaje"
                  rows={5}
                  value={consultaForm.mensaje}
                  onChange={(e) =>
                    handleConsultaChange('mensaje', e.target.value)
                  }
                  placeholder="Escriba aquí los detalles de su consulta, fechas estimadas o solicitudes especiales..."
                  required
                  className="w-full px-4 py-3 rounded-xl border border-stone-200 text-sm text-brand-charcoal focus:outline-none focus:ring-1 focus:ring-brand-gold focus:border-brand-gold bg-stone-50 transition"
                />
              </div>

              {consultaFeedback && (
                <div
                  role="status"
                  className={`p-4 rounded-xl text-xs sm:text-sm flex items-center gap-3 ${
                    consultaFeedback.type === 'success'
                      ? 'bg-secondary-fixed/60 text-on-secondary-fixed border border-brand-gold/40'
                      : 'bg-error-container/70 text-on-error-container border border-error/30'
                  }`}
                >
                  {consultaFeedback.type === 'success' ? (
                    <CheckCircle2 className="w-5 h-5 text-secondary shrink-0" />
                  ) : (
                    <AlertCircle className="w-5 h-5 shrink-0" />
                  )}
                  <span>{consultaFeedback.message}</span>
                </div>
              )}

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={sendingConsulta}
                  className="inline-flex items-center justify-center gap-2.5 px-8 py-3.5 rounded-xl bg-brand-charcoal hover:bg-brand-gold text-white font-semibold text-xs tracking-widest uppercase transition-all duration-300 shadow-md hover:shadow-lg active:scale-95 cursor-pointer disabled:opacity-60"
                >
                  <span>{sendingConsulta ? 'Enviando...' : 'Enviar'}</span>
                  <Send className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* Modal de Resultado de Disponibilidad */}
      {availabilityModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="availability-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAvailabilityModal(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-brand-charcoal/55 backdrop-blur-sm p-4"
        >
          <div className="bg-surface-container-lowest rounded-2xl w-full max-w-lg p-6 md:p-8 border border-brand-sand shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.18em] font-semibold text-secondary">
                  {availabilityModal.status === 'available'
                    ? '¡ENHORABUENA!'
                    : availabilityModal.status === 'unavailable'
                      ? 'SIN DISPONIBILIDAD'
                      : 'CONSULTA DE DISPONIBILIDAD'}
                </p>
                <h2
                  id="availability-modal-title"
                  className="font-serif text-3xl text-brand-charcoal mt-1"
                >
                  {availabilityModal.status === 'available'
                    ? `${availabilityModal.roomName} disponible`
                    : availabilityModal.status === 'unavailable'
                      ? 'Sin unidades libres en esas fechas'
                      : 'No se pudo completar la consulta'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setAvailabilityModal(null)}
                aria-label="Cerrar modal"
                className="p-2 rounded-full text-on-surface-variant hover:bg-surface-container-low transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {availabilityModal.status === 'available' && (
              <>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  ¡Enhorabuena! Contamos con disponibilidad en{' '}
                  <strong className="text-brand-charcoal">
                    {availabilityModal.roomName}
                  </strong>{' '}
                  para el período seleccionado. Inicie sesión o regístrese para
                  continuar con su reserva formal.
                </p>

                <div className="rounded-xl bg-surface-container-low border border-brand-sand/60 p-4 space-y-2 text-xs">
                  <div className="flex justify-between gap-2">
                    <span className="text-on-surface-variant">Estadía</span>
                    <span className="font-semibold text-brand-charcoal">
                      {formatReadableDate(availabilityModal.checkIn)} —{' '}
                      {formatReadableDate(availabilityModal.checkOut)} (
                      {availabilityModal.nights}{' '}
                      {availabilityModal.nights === 1 ? 'noche' : 'noches'})
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-on-surface-variant">
                      Tarifa desde
                    </span>
                    <span className="font-semibold text-secondary">
                      {formatARS(availabilityModal.precioNoche)} / noche
                    </span>
                  </div>
                  <div className="flex justify-between gap-2 pt-2 border-t border-brand-sand/50">
                    <span className="text-on-surface-variant">
                      Total estimado ({availabilityModal.nights}{' '}
                      {availabilityModal.nights === 1 ? 'noche' : 'noches'})
                    </span>
                    <span className="font-semibold text-brand-charcoal">
                      {formatARS(
                        availabilityModal.precioNoche *
                          availabilityModal.nights
                      )}
                    </span>
                  </div>
                </div>

                <div className="pt-2 flex flex-wrap justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setAvailabilityModal(null)}
                    className="px-5 py-2.5 rounded-full border border-outline-variant text-xs font-medium text-on-surface hover:bg-surface-container-low transition-colors cursor-pointer"
                  >
                    Seguir explorando
                  </button>
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-brand-charcoal hover:bg-brand-gold text-white text-xs uppercase tracking-[0.14em] font-semibold transition-colors"
                  >
                    <span>Ingresar para reservar</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>
              </>
            )}

            {availabilityModal.status === 'unavailable' && (
              <>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  Actualmente no tenemos habitaciones disponibles en la
                  categoría{' '}
                  <strong className="text-brand-charcoal">
                    {availabilityModal.roomName}
                  </strong>{' '}
                  del{' '}
                  <strong className="text-brand-charcoal">
                    {formatReadableDate(availabilityModal.checkIn)}
                  </strong>{' '}
                  al{' '}
                  <strong className="text-brand-charcoal">
                    {formatReadableDate(availabilityModal.checkOut)}
                  </strong>
                  . Le invitamos a probar otro rango de fechas o consultar otra
                  categoría.
                </p>
                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setAvailabilityModal(null)}
                    className="px-6 py-2.5 rounded-full bg-brand-charcoal hover:bg-brand-gold text-white text-xs uppercase tracking-[0.14em] font-semibold transition-colors cursor-pointer"
                  >
                    Probar otras fechas
                  </button>
                </div>
              </>
            )}

            {availabilityModal.status === 'error' && (
              <>
                <div className="p-4 rounded-xl bg-error-container/60 text-on-error-container text-xs flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{availabilityModal.message}</span>
                </div>
                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setAvailabilityModal(null)}
                    className="px-6 py-2.5 rounded-full bg-brand-charcoal text-white text-xs font-medium cursor-pointer"
                  >
                    Cerrar
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export default Home;
