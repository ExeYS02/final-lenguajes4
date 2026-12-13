const arsFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0,
});

export function formatARS(amount) {
  const numeric = Number(amount);
  if (!Number.isFinite(numeric)) return '—';
  return `${arsFormatter.format(numeric)} ARS`;
}

export const ROOM_CATEGORIES = [
  {
    id: 'suite-presidencial',
    dbTipo: 'Suite presidencial',
    name: 'Suite Presidencial',
    area: '120 m²',
    capacityLabel: 'Hasta 4 huéspedes',
    bedLabel: 'Cama King',
    highlight: 'Terraza privada · Jacuzzi',
    description:
      'Residencia insignia con salón privado, comedor formal y terraza panorámica con jacuzzi exterior para una experiencia insuperable.',
    amenities: [
      'Hasta 4 huéspedes',
      'Cama King',
      'Wi-Fi de alta velocidad',
      'Aire Acondicionado',
      'Terraza privada',
      'Jacuzzi',
    ],
    defaultPriceARS: 240000,
    priceLabel: '$240.000 ARS',
    priceShort: 'Desde $240.000 ARS / noche',
    perk: 'VIP Concierge',
    image: '/images/room-presidencial.jpg',
    alt: 'Suite Presidencial con salón privado y terraza panorámica',
  },
  {
    id: 'suite-deluxe',
    dbTipo: 'Suite deluxe',
    name: 'Suite Deluxe',
    area: '65 m²',
    capacityLabel: 'Hasta 2 huéspedes',
    bedLabel: 'Cama King',
    highlight: 'Sala de estar · Balcón',
    description:
      'Amplitud y serenidad con sala de estar independiente, vestidor amplio y balcón privado ideal para disfrutar el atardecer.',
    amenities: [
      'Hasta 2 huéspedes',
      'Cama King',
      'Wi-Fi de alta velocidad',
      'Aire Acondicionado',
      'Sala de estar',
      'Balcón',
    ],
    defaultPriceARS: 120000,
    priceLabel: '$120.000 ARS',
    priceShort: 'Desde $120.000 ARS / noche',
    perk: 'Bar de cortesía',
    image: '/images/room-deluxe.jpg',
    alt: 'Suite Deluxe con sala de estar independiente y balcón privado',
  },
  {
    id: 'habitacion-superior',
    dbTipo: 'Habitación superior',
    name: 'Habitación Superior',
    area: '42 m²',
    capacityLabel: 'Hasta 2 huéspedes',
    bedLabel: 'Cama Queen o Twin',
    highlight: 'Vista al jardín',
    description:
      'Equilibrio perfecto entre descanso y productividad, con escritorio ejecutivo y vistas serenas hacia nuestros jardines interiores.',
    amenities: [
      'Hasta 2 huéspedes',
      'Cama Queen o Twin',
      'Wi-Fi de alta velocidad',
      'Aire Acondicionado',
      'Escritorio ejecutivo',
      'Vista al jardín',
    ],
    defaultPriceARS: 85000,
    priceLabel: '$85.000 ARS',
    priceShort: 'Desde $85.000 ARS / noche',
    perk: 'WiFi 6 • Desayuno',
    image: '/images/room-superior.jpg',
    alt: 'Habitación Superior con escritorio ejecutivo y vista al jardín',
  },
  {
    id: 'habitacion-estandar',
    dbTipo: 'Habitación estándar',
    name: 'Habitación Estándar',
    area: '30 m²',
    capacityLabel: 'Hasta 2 huéspedes',
    bedLabel: 'Cama Queen',
    highlight: 'Diseño clásico',
    description:
      'Diseño clásico y funcional con acabados nobles, lencería de algodón egipcio y baño en mármol con amenidades artesanales.',
    amenities: [
      'Hasta 2 huéspedes',
      'Cama Queen',
      'Wi-Fi de alta velocidad',
      'Aire Acondicionado',
      'Diseño clásico',
    ],
    defaultPriceARS: 50000,
    priceLabel: '$50.000 ARS',
    priceShort: 'Desde $50.000 ARS / noche',
    perk: 'WiFi 6 • Desayuno',
    image: '/images/room-estandar.jpg',
    alt: 'Habitación Estándar con diseño clásico y cama Queen',
  },
];

export function getRoomCategoryByDbTipo(dbTipo) {
  const norm = String(dbTipo || '').trim().toLowerCase();
  return (
    ROOM_CATEGORIES.find(
      (cat) =>
        cat.dbTipo.toLowerCase() === norm || cat.name.toLowerCase() === norm
    ) || null
  );
}

// Los 4 servicios oficiales unificados con la Home y public.servicios (cobro diario en ARS)
export const HOTEL_SERVICES = [
  {
    id: 'spa',
    icon: 'sparkles',
    name: 'Spa Holístico & Sauna',
    description:
      'Terapias relajantes con aceites esenciales botánicos, circuito de aguas termales y sauna finlandés seco.',
    schedule: '08:00 – 21:00 HRS',
    note: 'Cobro diario por noche',
    defaultPriceARS: 25000,
  },
  {
    id: 'restaurante',
    icon: 'utensils',
    name: 'Restaurante De Autor',
    description:
      'Menú degustación estacional con ingredientes orgánicos y maridaje curado por nuestro sommelier en jefe.',
    schedule: '07:00 – 23:30 HRS',
    note: 'Cobro diario por noche',
    defaultPriceARS: 30000,
  },
  {
    id: 'piscina',
    icon: 'waves',
    name: 'Piscina Climatizada',
    description:
      'Espacio semicubierto abierto todo el año con tumbonas reclinables, bar acuático y vista al cielo nocturno.',
    schedule: '07:00 – 22:00 HRS',
    note: 'Cobro diario por noche',
    defaultPriceARS: 12000,
  },
  {
    id: 'transfer',
    icon: 'car',
    name: 'Transfer Privado',
    description:
      'Recepción y traslados privados desde y hacia el aeropuerto en vehículos ejecutivos con comodidades de lujo.',
    schedule: 'BAJO SOLICITUD',
    note: 'Cobro diario por noche',
    defaultPriceARS: 20000,
  },
];
