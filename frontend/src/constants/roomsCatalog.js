export const ROOM_CATEGORIES = [
  {
    id: 'suite-presidencial',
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
      'Terraza privada',
      'Jacuzzi',
      'Vista panorámica',
    ],
    priceLabel: '$1,250 USD',
    priceShort: 'Desde $1,250 / noche',
    perk: 'VIP Concierge',
    image: '/images/room-presidencial.jpg',
    alt: 'Suite Presidencial con salón privado y terraza panorámica',
  },
  {
    id: 'suite-deluxe',
    name: 'Suite Deluxe',
    area: '65 m²',
    capacityLabel: 'Hasta 2 huéspedes',
    bedLabel: 'Cama King',
    highlight: 'Sala de estar · Balcón',
    description:
      'Amplitud y serenidad con sala de estar independiente, vestidor amplio y balcón privado ideal para disfrutar el atardecer.',
    amenities: ['Hasta 2 huéspedes', 'Cama King', 'Sala de estar', 'Balcón'],
    priceLabel: '$680 USD',
    priceShort: 'Desde $680 / noche',
    perk: 'Bar de cortesía',
    image: '/images/room-deluxe.jpg',
    alt: 'Suite Deluxe con sala de estar independiente y balcón privado',
  },
  {
    id: 'habitacion-superior',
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
      'Escritorio ejecutivo',
      'Vista al jardín',
    ],
    priceLabel: '$420 USD',
    priceShort: 'Desde $420 / noche',
    perk: 'WiFi 6 • Desayuno',
    image: '/images/room-superior.jpg',
    alt: 'Habitación Superior con escritorio ejecutivo y vista al jardín',
  },
  {
    id: 'habitacion-estandar',
    name: 'Habitación Estándar',
    area: '30 m²',
    capacityLabel: 'Hasta 2 huéspedes',
    bedLabel: 'Cama Queen',
    highlight: 'Diseño clásico',
    description:
      'Diseño clásico y funcional con acabados nobles, lencería de algodón egipcio y baño en mármol con amenidades artesanales.',
    amenities: ['Hasta 2 huéspedes', 'Cama Queen', 'Diseño clásico'],
    priceLabel: '$290 USD',
    priceShort: 'Desde $290 / noche',
    perk: 'WiFi 6 • Desayuno',
    image: '/images/room-estandar.jpg',
    alt: 'Habitación Estándar con diseño clásico y cama Queen',
  },
];

export const HOTEL_SERVICES = [
  {
    id: 'spa',
    name: 'Spa & Wellness',
    description:
      'Masajes terapéuticos, circuito hídrico de contraste y sauna finlandés en un santuario de silencio.',
    schedule: '08:00 – 21:00 HRS',
    note: 'Reserva previa',
  },
  {
    id: 'restaurante',
    name: 'Restaurante Gourmet',
    description:
      'Alta cocina internacional de temporada maridada con nuestra exclusiva cava de vinos de autor.',
    schedule: '07:00 – 23:30 HRS',
    note: 'Desayuno, almuerzo y cena',
  },
  {
    id: 'concierge',
    name: 'Concierge 24/7',
    description:
      'Asistencia personalizada, reservas en teatros, museos y diseño de experiencias privadas en la ciudad.',
    schedule: '24 HORAS',
    note: 'Atención continua',
  },
  {
    id: 'piscina',
    name: 'Piscina Climatizada & Solárium',
    description:
      'Piscina panorámica con temperatura regulada y tumbonas de lino en terraza privada.',
    schedule: '07:00 – 22:00 HRS',
    note: 'Acceso exclusivo huéspedes',
  },
  {
    id: 'traslado',
    name: 'Traslado Privado',
    description:
      'Servicio de chofer privado aeropuerto-hotel en flota de sedanes ejecutivos de alta gama.',
    schedule: 'BAJO SOLICITUD',
    note: 'Coordinar con Concierge',
  },
  {
    id: 'eventos',
    name: 'Salón de Eventos & Business Center',
    description:
      'Salas privadas equipadas con tecnología audiovisual de última generación y servicio de catering.',
    schedule: '06:00 – 22:00 HRS',
    note: 'Acceso con llave de habitación',
  },
];
