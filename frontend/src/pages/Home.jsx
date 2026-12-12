import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CalendarCheck,
  Car,
  ChevronLeft,
  ChevronRight,
  Gem,
  Hotel,
  Landmark,
  Map,
  MapPin,
  PlaneTakeoff,
  Search,
  Send,
  Sparkles,
  Users,
  Utensils,
  Waves,
  Wifi,
  Wine,
} from 'lucide-react';
import SafeImage from '../components/SafeImage';

const HERO_SLIDES = [
  {
    id: 'slide-1',
    eyebrow: 'Refugio de Calma & Sofisticación',
    title: 'Un oasis de exclusividad atemporal',
    description:
      'Descubra una experiencia de descanso absoluto, arquitectura serena y hospitalidad de distinción internacional.',
    ctaLabel: 'EXPLORAR SUITES',
    ctaHref: '#habitaciones',
    image: '/images/hero-1.jpg',
    alt: 'Fachada y Piscina Hotel Mortadela',
  },
  {
    id: 'slide-2',
    eyebrow: 'Confort Sin Precedentes',
    title: 'Suite Penthouse & Balcones Privados',
    description:
      'Espacios diseñados al mínimo detalle con materiales nobles, lencería de algodón egipcio y vistas memorables.',
    ctaLabel: 'VER DETALLES',
    ctaHref: '#habitaciones',
    image: '/images/hero-2.jpg',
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
    image: '/images/hero-3.jpg',
    alt: 'Restaurante Gourmet y Coctelería de Autor',
  },
];

const FEATURED_ROOMS = [
  {
    id: 'deluxe-king',
    name: 'Deluxe King Garden',
    price: 'Desde $210 / noche',
    specs: ['35 m²', 'Cama King', 'Vista al Jardín'],
    description:
      'Amplio balcón terraza privado hacia los jardines interiores, baño revestido en mármol con ducha escocesa.',
    perk: 'WiFi 6 • Desayuno',
    PerkIcon: Wifi,
    image: '/images/room-deluxe.jpg',
    alt: 'Habitación Deluxe King',
  },
  {
    id: 'master-suite',
    name: 'Master Suite & Jacuzzi',
    price: 'Desde $340 / noche',
    specs: ['55 m²', 'Cama King Super', 'Jacuzzi'],
    description:
      'Sala de estar integrada, tina de hidromasaje panorámica y carta exclusiva de almohadas artesanales.',
    perk: 'Bar de cortesía',
    PerkIcon: Wine,
    image: '/images/room-suite.jpg',
    alt: 'Master Suite con Terraza Privada',
  },
  {
    id: 'penthouse',
    name: 'Mortadela Penthouse',
    price: 'Desde $580 / noche',
    specs: ['90 m²', 'Piso Exclusivo', 'Mayordomo'],
    description:
      'La cúspide del confort: terraza privada de 360°, chimenea de leña, servicio de conserjería personalizada 24/7.',
    perk: 'VIP Concierge',
    PerkIcon: Gem,
    image: '/images/room-penthouse.jpg',
    alt: 'Penthouse Mortadela Signature',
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

function Home() {
  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6000);
    return () => clearInterval(interval);
  }, []);

  const handlePrevSlide = () => {
    setCurrentSlide(
      (prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length
    );
  };

  const handleNextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length);
  };

  return (
    <>
      {/* Hero Carousel + Motor de Reservas */}
      <section
        id="inicio"
        className="relative w-full h-[82vh] min-h-[580px] max-h-[820px] bg-stone-900 overflow-hidden scroll-mt-28"
      >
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

        {/* Barra flotante de consulta de reservas (solo diseño) */}
        <div
          id="reservar"
          className="absolute bottom-4 left-1/2 -translate-x-1/2 w-11/12 max-w-5xl z-30 scroll-mt-32"
        >
          <div className="bg-white/95 backdrop-blur-md p-4 md:p-5 rounded-2xl shadow-2xl border border-stone-200">
            <form
              onSubmit={(e) => e.preventDefault()}
              className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center"
            >
              <div className="border-b md:border-b-0 md:border-r border-stone-200 pb-2 md:pb-0 md:pr-4">
                <label
                  htmlFor="booking-checkin"
                  className="block text-[10px] uppercase font-bold tracking-wider text-brand-muted"
                >
                  Llegada (Check-in)
                </label>
                <div className="flex items-center gap-2 mt-1">
                  <Calendar
                    className="w-4 h-4 text-brand-gold shrink-0"
                    aria-hidden="true"
                  />
                  <input
                    id="booking-checkin"
                    type="date"
                    defaultValue="2026-04-10"
                    className="w-full text-xs font-semibold text-brand-charcoal border-none p-0 focus:outline-none bg-transparent cursor-pointer"
                  />
                </div>
              </div>

              <div className="border-b md:border-b-0 md:border-r border-stone-200 pb-2 md:pb-0 md:pr-4">
                <label
                  htmlFor="booking-checkout"
                  className="block text-[10px] uppercase font-bold tracking-wider text-brand-muted"
                >
                  Salida (Check-out)
                </label>
                <div className="flex items-center gap-2 mt-1">
                  <CalendarCheck
                    className="w-4 h-4 text-brand-gold shrink-0"
                    aria-hidden="true"
                  />
                  <input
                    id="booking-checkout"
                    type="date"
                    defaultValue="2026-04-14"
                    className="w-full text-xs font-semibold text-brand-charcoal border-none p-0 focus:outline-none bg-transparent cursor-pointer"
                  />
                </div>
              </div>

              <div className="border-b md:border-b-0 md:border-r border-stone-200 pb-2 md:pb-0 md:pr-4">
                <label
                  htmlFor="booking-guests"
                  className="block text-[10px] uppercase font-bold tracking-wider text-brand-muted"
                >
                  Huéspedes
                </label>
                <div className="flex items-center gap-2 mt-1">
                  <Users
                    className="w-4 h-4 text-brand-gold shrink-0"
                    aria-hidden="true"
                  />
                  <select
                    id="booking-guests"
                    className="w-full text-xs font-semibold text-brand-charcoal border-none p-0 focus:outline-none bg-transparent cursor-pointer"
                  >
                    <option>2 Adultos • 1 Habitación</option>
                    <option>1 Adulto • 1 Habitación</option>
                    <option>2 Adultos + 1 Niño</option>
                    <option>Suite Familiar (4 Personas)</option>
                  </select>
                </div>
              </div>

              <div>
                <button
                  type="submit"
                  className="w-full py-3.5 px-6 rounded-xl bg-brand-charcoal hover:bg-brand-gold text-white font-semibold text-xs tracking-widest uppercase transition-all duration-300 shadow-md flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>CONSULTAR</span>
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
            sosiego, con materiales orgánicos y vistas exclusivas.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {FEATURED_ROOMS.map((room) => {
            const PerkIcon = room.PerkIcon;
            return (
              <article
                key={room.id}
                className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 border border-stone-100 flex flex-col group"
              >
                <div className="relative h-64 overflow-hidden">
                  <SafeImage
                    src={room.image}
                    alt={room.alt}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <span className="absolute top-4 right-4 bg-brand-charcoal/85 text-white text-[11px] tracking-wider uppercase px-3 py-1 rounded-full backdrop-blur-sm">
                    {room.price}
                  </span>
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-stone-400 text-xs mb-2">
                      {room.specs.map((spec, index) => (
                        <span key={spec} className="inline-flex items-center gap-2">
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

                  <div className="pt-6 mt-4 border-t border-stone-100 flex items-center justify-between">
                    <span className="text-xs text-brand-muted font-medium inline-flex items-center gap-1.5">
                      <PerkIcon
                        className="w-3.5 h-3.5 text-brand-bronze"
                        aria-hidden="true"
                      />
                      <span>{room.perk}</span>
                    </span>
                    <a
                      href="#reservar"
                      className="text-xs font-semibold tracking-wider text-brand-charcoal uppercase hover:text-brand-gold inline-flex items-center gap-1 transition-colors"
                    >
                      <span>Reservar</span>
                      <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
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

      {/* Sección Ubicación */}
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
              Situado en el corazón del distrito histórico y cultural más
              distinguido, Hotel Mortadela combina el acceso inmediato a las
              principales galerías de arte, alta costura y bodegas emblemáticas
              con el sosiego de un entorno residencial protegido.
            </p>
            <ul className="space-y-4 mb-8 text-xs text-stone-700">
              <li className="flex items-center gap-3">
                <MapPin className="w-4 h-4 text-brand-gold shrink-0" />
                <span>
                  <strong>Dirección:</strong> Av. de los Ciruelos 1450, Barrio
                  Residencial Antiguo
                </span>
              </li>
              <li className="flex items-center gap-3">
                <PlaneTakeoff className="w-4 h-4 text-brand-gold shrink-0" />
                <span>
                  <strong>Aeropuerto Internacional:</strong> A solo 25 minutos
                  en transfer directo
                </span>
              </li>
              <li className="flex items-center gap-3">
                <Landmark className="w-4 h-4 text-brand-gold shrink-0" />
                <span>
                  <strong>Puntos de Interés:</strong> A pasos de museos, teatros
                  y parques centenarios
                </span>
              </li>
            </ul>
            <a
              href="https://maps.google.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-stone-100 hover:bg-stone-200 text-brand-charcoal font-semibold text-xs uppercase tracking-wider transition"
            >
              <Map className="w-4 h-4" aria-hidden="true" />
              <span>Abrir en Google Maps</span>
            </a>
          </div>

          <div className="relative rounded-2xl overflow-hidden shadow-lg border border-stone-200 h-[380px]">
            <SafeImage
              src="/images/location-map.jpg"
              alt="Mapa de Ubicación Hotel Mortadela"
              className="w-full h-full object-cover"
            />
            <div className="absolute bottom-6 left-6 right-6 bg-white/95 backdrop-blur-sm p-4 rounded-xl shadow-md border border-stone-200 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-brand-charcoal text-brand-gold flex items-center justify-center shrink-0">
                  <Hotel className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-bold text-brand-charcoal">
                    Hotel Mortadela Central
                  </p>
                  <p className="text-[11px] text-stone-500">
                    Valet parking privado disponible 24 hs
                  </p>
                </div>
              </div>
              <span className="text-xs text-emerald-700 font-semibold bg-emerald-50 px-2.5 py-1 rounded shrink-0">
                Abierto Hoy
              </span>
            </div>
          </div>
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
            <form
              className="space-y-6"
              onSubmit={(e) => e.preventDefault()}
            >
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
                  placeholder="Escriba aquí los detalles de su consulta, fechas estimadas o solicitudes especiales..."
                  required
                  className="w-full px-4 py-3 rounded-xl border border-stone-200 text-sm text-brand-charcoal focus:outline-none focus:ring-1 focus:ring-brand-gold focus:border-brand-gold bg-stone-50 transition"
                />
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2.5 px-8 py-3.5 rounded-xl bg-brand-charcoal hover:bg-brand-gold text-white font-semibold text-xs tracking-widest uppercase transition-all duration-300 shadow-md hover:shadow-lg active:scale-95 cursor-pointer"
                >
                  <span>Enviar</span>
                  <Send className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>
    </>
  );
}

export default Home;
