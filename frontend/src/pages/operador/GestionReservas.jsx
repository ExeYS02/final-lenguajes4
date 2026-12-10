import { useMemo, useState } from 'react';
import {
  Banknote,
  CheckCircle2,
  CreditCard,
  Landmark,
  Search,
  Wallet,
  X,
} from 'lucide-react';

const INITIAL_RESERVATIONS = [
  {
    code: 'HM-9041',
    guest: 'Valentina Mendoza',
    guestsInfo: '2 huéspedes · VIP',
    room: '102 · Deluxe',
    dates: '12 May — 15 May',
    nights: 3,
    status: 'En Estadía',
    stayAmount: 1350,
    extras: [
      { label: 'Servicio a la habitación (Cena Privada)', amount: 145 },
      { label: 'Spa & Bienestar (Masaje Relajante)', amount: 180 },
    ],
  },
  {
    code: 'HM-9042',
    guest: 'Sebastián Alarcón',
    guestsInfo: '1 huésped',
    room: '205 · Junior Suite',
    dates: '14 May — 18 May',
    nights: 4,
    status: 'Check-in Pendiente',
    stayAmount: 1960,
    extras: [{ label: 'Transfer privado aeropuerto', amount: 90 }],
  },
  {
    code: 'HM-9045',
    guest: 'Camila Echeverría',
    guestsInfo: '2 huéspedes · Terraza privada',
    room: '308 · Grand Suite',
    dates: '14 May — 17 May',
    nights: 3,
    status: 'Confirmada',
    stayAmount: 2100,
    extras: [{ label: 'Cata de vinos privada', amount: 160 }],
  },
  {
    code: 'HM-9048',
    guest: 'Mateo Villalobos',
    guestsInfo: '2 huéspedes',
    room: '114 · Deluxe',
    dates: '11 May — 14 May',
    nights: 3,
    status: 'En Estadía',
    stayAmount: 1290,
    extras: [],
  },
  {
    code: 'HM-9051',
    guest: 'Isidora Pellegrini',
    guestsInfo: '1 huésped · Late check-in',
    room: '401 · Penthouse',
    dates: '14 May — 19 May',
    nights: 5,
    status: 'Confirmada',
    stayAmount: 3600,
    extras: [{ label: 'Servicio de mayordomía VIP', amount: 250 }],
  },
];

const PAYMENT_METHODS = [
  { id: 'tarjeta', label: 'Tarjeta de Crédito/Débito', Icon: CreditCard },
  { id: 'transferencia', label: 'Transferencia Bancaria', Icon: Landmark },
  { id: 'efectivo', label: 'Efectivo', Icon: Banknote },
  { id: 'mercadopago', label: 'Mercado Pago', Icon: Wallet },
];

const STATUS_BADGES = {
  'En Estadía': 'bg-secondary-fixed text-on-secondary-fixed',
  'Check-in Pendiente': 'bg-surface-container-high text-on-surface',
  Confirmada: 'bg-primary text-on-primary',
};

function formatCurrency(value) {
  return value.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  });
}

function GestionReservas() {
  const [reservations, setReservations] = useState(INITIAL_RESERVATIONS);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateRange, setDateRange] = useState('today');

  // Modal state: { type: 'detail' | 'release', reservation } | null
  const [activeModal, setActiveModal] = useState(null);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('tarjeta');
  const [cardHolder, setCardHolder] = useState('');
  const [paymentDate, setPaymentDate] = useState('14 May 2026');
  const [paymentSuccess, setPaymentSuccess] = useState(false);

  const filteredReservations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reservations.filter((item) => {
      const matchesQuery =
        !q ||
        item.code.toLowerCase().includes(q) ||
        item.guest.toLowerCase().includes(q) ||
        item.room.toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === 'all' || item.status === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [reservations, searchQuery, statusFilter]);

  const openDetailModal = (reservation) => {
    setCardHolder(reservation.guest);
    setSelectedPaymentMethod('tarjeta');
    setPaymentSuccess(false);
    setActiveModal({ type: 'detail', reservation });
  };

  const openReleaseModal = (reservation) => {
    setActiveModal({ type: 'release', reservation });
  };

  const closeModal = () => {
    setActiveModal(null);
    setPaymentSuccess(false);
  };

  const handleConfirmRelease = () => {
    if (!activeModal?.reservation) return;
    setReservations((prev) =>
      prev.filter((r) => r.code !== activeModal.reservation.code)
    );
    closeModal();
  };

  const handleProcessPayment = (e) => {
    e.preventDefault();
    setPaymentSuccess(true);
  };

  const detailTotals = useMemo(() => {
    if (activeModal?.type !== 'detail') return null;
    const res = activeModal.reservation;
    const extrasSum = res.extras.reduce((acc, item) => acc + item.amount, 0);
    const subtotal = res.stayAmount + extrasSum;
    const taxes = subtotal * 0.21;
    const total = subtotal + taxes;
    return { subtotal, taxes, total };
  }, [activeModal]);

  return (
    <div className="space-y-8">
      {/* Cabecera Editorial */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary">
            PORTAL DE OPERADORES · HAUTE HOSPITALITY
          </p>
          <h1 className="font-serif text-3xl md:text-4xl font-normal text-on-surface tracking-tight">
            Consultar y liberar reservas
          </h1>
          <p className="text-sm text-on-surface-variant">
            Supervise el estado de las estadías activas, verifique llegadas
            programadas, procese pagos y gestione la liberación inmediata de
            habitaciones.
          </p>
        </div>
        <span className="text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant whitespace-nowrap">
          Actualizado hoy · 10:42
        </span>
      </section>

      {/* Tarjetas de Métricas */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="bg-surface-container-low rounded-2xl p-6 border border-outline-variant/30">
          <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-2">
            Reservas activas
          </p>
          <div className="flex items-baseline justify-between gap-3">
            <span className="font-serif text-4xl text-on-surface whitespace-nowrap">
              {String(23 + reservations.length).padStart(2, '0')}
            </span>
            <span className="text-xs font-medium text-secondary whitespace-nowrap">
              84% ocupación
            </span>
          </div>
        </div>

        <div className="bg-surface-container-low rounded-2xl p-6 border border-outline-variant/30">
          <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-2">
            Check-ins hoy
          </p>
          <div className="flex items-baseline justify-between gap-3">
            <span className="font-serif text-4xl text-on-surface whitespace-nowrap">
              07
            </span>
            <span className="text-xs font-medium text-on-surface-variant whitespace-nowrap">
              4 pendientes
            </span>
          </div>
        </div>

        <div className="bg-surface-container-low rounded-2xl p-6 border border-outline-variant/30">
          <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-2">
            Habitaciones por liberar
          </p>
          <div className="flex items-baseline justify-between gap-3">
            <span className="font-serif text-4xl text-on-surface whitespace-nowrap">
              {String(reservations.length).padStart(2, '0')}
            </span>
            <span className="text-xs font-medium text-secondary whitespace-nowrap">
              Salida antes 12:00
            </span>
          </div>
        </div>
      </section>

      {/* Barra de Búsqueda y Filtros */}
      <section className="bg-surface-container-lowest rounded-2xl p-6 border border-outline-variant/30 ambient-shadow">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-end">
          <div className="md:col-span-5">
            <label
              htmlFor="res-search"
              className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1.5"
            >
              Buscar reserva
            </label>
            <div className="relative flex items-center">
              <Search
                className="w-4 h-4 absolute left-0 text-on-surface-variant"
                aria-hidden="true"
              />
              <input
                id="res-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Código (ej. HM-9041), huésped o habitación..."
                className="w-full bg-transparent border-0 border-b border-outline-variant focus:border-secondary focus:outline-none pl-7 pr-2 py-2 text-sm text-on-surface placeholder:text-on-surface-variant/60 transition-colors"
              />
            </div>
          </div>

          <div className="md:col-span-4">
            <label
              htmlFor="res-status"
              className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1.5"
            >
              Estado
            </label>
            <select
              id="res-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full bg-transparent border-0 border-b border-outline-variant focus:border-secondary focus:outline-none py-2 text-sm text-on-surface cursor-pointer"
            >
              <option value="all">Todos los estados</option>
              <option value="Confirmada">Confirmada</option>
              <option value="Check-in Pendiente">Check-in Pendiente</option>
              <option value="En Estadía">En Estadía</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="res-range"
              className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1.5"
            >
              Rango de fechas
            </label>
            <select
              id="res-range"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="w-full bg-transparent border-0 border-b border-outline-variant focus:border-secondary focus:outline-none py-2 text-sm text-on-surface cursor-pointer"
            >
              <option value="today">Hoy · 14 May</option>
              <option value="week">Próximos 7 días</option>
              <option value="month">Este mes</option>
            </select>
          </div>
        </div>
      </section>

      {/* Tabla de Reservas */}
      <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant/30 overflow-hidden ambient-shadow">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-outline-variant/40 bg-surface-container-low/60">
                <th className="py-4 px-6 text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant whitespace-nowrap">
                  Código de Reserva
                </th>
                <th className="py-4 px-6 text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant">
                  Huésped
                </th>
                <th className="py-4 px-6 text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant whitespace-nowrap">
                  Habitación y Categoría
                </th>
                <th className="py-4 px-6 text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant whitespace-nowrap">
                  Check-in / Check-out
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
              {filteredReservations.map((res) => (
                <tr
                  key={res.code}
                  className="hover:bg-surface-container-low/40 transition-colors"
                >
                  <td className="py-5 px-6 text-sm font-semibold text-on-surface whitespace-nowrap">
                    {res.code}
                  </td>
                  <td className="py-5 px-6">
                    <div className="text-sm font-medium text-on-surface">
                      {res.guest}
                    </div>
                    <div className="text-xs text-on-surface-variant">
                      {res.guestsInfo}
                    </div>
                  </td>
                  <td className="py-5 px-6 text-sm text-on-surface whitespace-nowrap">
                    {res.room}
                  </td>
                  <td className="py-5 px-6 text-xs text-on-surface-variant whitespace-nowrap">
                    {res.dates}
                  </td>
                  <td className="py-5 px-6 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
                        STATUS_BADGES[res.status] ||
                        'bg-surface-container text-on-surface'
                      }`}
                    >
                      {res.status}
                    </span>
                  </td>
                  <td className="py-5 px-6 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => openDetailModal(res)}
                        className="text-[11px] uppercase tracking-[0.12em] font-semibold text-on-surface hover:text-secondary transition-colors cursor-pointer"
                      >
                        Detalle / Pago
                      </button>
                      <button
                        type="button"
                        onClick={() => openReleaseModal(res)}
                        className="px-4 py-1.5 rounded-full border border-secondary text-on-surface text-xs font-medium hover:bg-surface-container-low transition-colors cursor-pointer"
                      >
                        Liberar reserva
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredReservations.length === 0 && (
          <div className="py-14 text-center px-6">
            <p className="font-serif text-2xl text-on-surface mb-1">
              Sin coincidencias
            </p>
            <p className="text-sm text-on-surface-variant">
              No se encontraron reservas con los criterios seleccionados.
            </p>
          </div>
        )}
      </section>

      {/* Modal: Detalle y Procesar Pago */}
      {activeModal?.type === 'detail' && detailTotals && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-primary/35 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-detail-title"
        >
          <div className="bg-surface-container-lowest rounded-2xl w-full max-w-5xl max-h-[90vh] overflow-y-auto p-6 md:p-8 border border-outline-variant/40 ambient-shadow space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary">
                  DETALLE DE RESERVA Y PROCESO DE PAGO
                </p>
                <h2
                  id="modal-detail-title"
                  className="font-serif text-2xl sm:text-3xl text-on-surface mt-1"
                >
                  {activeModal.reservation.code} ·{' '}
                  {activeModal.reservation.guest}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Cerrar modal"
                className="p-2 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-wrap gap-x-8 gap-y-2 text-sm text-on-surface-variant">
              <p>
                <strong className="text-on-surface">Habitación:</strong>{' '}
                {activeModal.reservation.room}
              </p>
              <p>
                <strong className="text-on-surface">Estadía:</strong>{' '}
                {activeModal.reservation.dates} ({activeModal.reservation.nights}{' '}
                noches)
              </p>
              <p>
                <strong className="text-on-surface">Estado actual:</strong>{' '}
                {activeModal.reservation.status}
              </p>
            </div>

            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-5 border-t border-outline-variant/40">
              {/* Columna Izquierda: Folio */}
              <div className="lg:col-span-5 bg-surface-container-low border border-outline-variant/30 rounded-2xl p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between pb-4 mb-5 border-b border-outline-variant/50">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.14em] font-semibold text-secondary">
                        FOLIO DE ESTADÍA
                      </p>
                      <h3 className="font-serif text-2xl text-primary mt-0.5">
                        Resumen de Cargo
                      </h3>
                    </div>
                    <span className="text-xs font-semibold text-on-surface-variant">
                      #{activeModal.reservation.code}
                    </span>
                  </div>

                  <div className="space-y-4 mb-6 text-sm">
                    <div className="flex justify-between items-start gap-3">
                      <div>
                        <p className="font-semibold text-primary">
                          Estadía · Habitación {activeModal.reservation.room}
                        </p>
                        <p className="text-xs text-on-surface-variant">
                          {activeModal.reservation.nights} noches (
                          {activeModal.reservation.dates})
                        </p>
                      </div>
                      <span className="font-medium text-primary whitespace-nowrap">
                        {formatCurrency(activeModal.reservation.stayAmount)}
                      </span>
                    </div>

                    {activeModal.reservation.extras.length > 0 && (
                      <div className="pt-4 border-t border-outline-variant/30 space-y-2.5">
                        <p className="text-[10px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant">
                          CARGOS ADICIONALES
                        </p>
                        {activeModal.reservation.extras.map((extra) => (
                          <div
                            key={extra.label}
                            className="flex justify-between items-center gap-3 text-xs"
                          >
                            <span className="text-on-surface-variant">
                              {extra.label}
                            </span>
                            <span className="text-primary font-medium whitespace-nowrap">
                              {formatCurrency(extra.amount)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="pt-4 border-t border-outline-variant/30 space-y-2 text-xs">
                      <div className="flex justify-between items-center">
                        <span className="text-on-surface-variant">Subtotal</span>
                        <span className="text-primary font-medium">
                          {formatCurrency(detailTotals.subtotal)}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-on-surface-variant">
                          Impuestos y Tasas (IVA 21%)
                        </span>
                        <span className="text-primary font-medium">
                          {formatCurrency(detailTotals.taxes)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-5 border-t border-outline-variant/60 flex items-baseline justify-between gap-2">
                  <span className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary">
                    TOTAL A PAGAR
                  </span>
                  <span className="font-serif text-3xl text-primary whitespace-nowrap">
                    {formatCurrency(detailTotals.total)}
                  </span>
                </div>
              </div>

              {/* Columna Derecha: Pasarela de Cobro */}
              <div className="lg:col-span-7 bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-6 ambient-shadow">
                <div className="pb-4 mb-5 border-b border-outline-variant/50">
                  <p className="text-[10px] uppercase tracking-[0.14em] font-semibold text-secondary">
                    PASARELA DE COBRO
                  </p>
                  <h3 className="font-serif text-2xl text-primary mt-0.5">
                    Detalle de Pago
                  </h3>
                </div>

                <form
                  id="modal-payment-form"
                  onSubmit={handleProcessPayment}
                  className="space-y-6"
                >
                  <div>
                    <span className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-2.5">
                      Método seleccionado
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {PAYMENT_METHODS.map(({ id, label, Icon }) => {
                        const isSelected = selectedPaymentMethod === id;
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setSelectedPaymentMethod(id)}
                            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border text-left text-xs font-medium transition-all cursor-pointer ${
                              isSelected
                                ? 'border-secondary bg-secondary-fixed/30 text-primary'
                                : 'border-outline-variant/50 bg-surface-container-low/40 text-on-surface-variant hover:border-secondary/60'
                            }`}
                          >
                            <Icon
                              className={`w-4 h-4 shrink-0 ${
                                isSelected
                                  ? 'text-secondary'
                                  : 'text-on-surface-variant'
                              }`}
                              aria-hidden="true"
                            />
                            <span>{label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-1">
                    <div className="md:col-span-2">
                      <label
                        htmlFor="modal-card-holder"
                        className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1"
                      >
                        TITULAR
                      </label>
                      <input
                        id="modal-card-holder"
                        type="text"
                        required
                        value={cardHolder}
                        onChange={(e) => setCardHolder(e.target.value)}
                        className="w-full bg-transparent border-0 border-b border-outline-variant focus:border-secondary focus:outline-none py-2 text-sm text-primary"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label
                        htmlFor="modal-payment-date"
                        className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1"
                      >
                        FECHA DEL PAGO
                      </label>
                      <input
                        id="modal-payment-date"
                        type="text"
                        required
                        value={paymentDate}
                        onChange={(e) => setPaymentDate(e.target.value)}
                        className="w-full bg-transparent border-0 border-b border-outline-variant focus:border-secondary focus:outline-none py-2 text-sm text-primary"
                      />
                    </div>
                  </div>

                  {paymentSuccess && (
                    <div className="p-3.5 rounded-xl bg-secondary-fixed/60 text-on-secondary-fixed text-xs font-medium flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-secondary shrink-0" />
                      <span>
                        Vista previa: pago registrado como simulación visual (sin
                        conexión a Supabase todavía).
                      </span>
                    </div>
                  )}
                </form>
              </div>
            </section>

            <div className="pt-4 border-t border-outline-variant/30 flex flex-wrap justify-end gap-3">
              <button
                type="button"
                onClick={closeModal}
                className="px-5 py-2.5 rounded-full border border-outline-variant text-on-surface text-xs font-medium hover:bg-surface-container-low transition-colors cursor-pointer"
              >
                Cerrar
              </button>
              <button
                type="submit"
                form="modal-payment-form"
                className="px-7 py-2.5 rounded-full bg-primary text-on-primary hover:bg-secondary transition-colors text-xs font-medium flex items-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>Confirmar y Procesar Pago</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Confirmación de Liberar Reserva */}
      {activeModal?.type === 'release' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-primary/35 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-release-title"
        >
          <div className="bg-surface-container-lowest rounded-2xl w-full max-w-lg p-6 md:p-7 border border-outline-variant/40 ambient-shadow space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary">
                  LIBERAR RESERVA
                </p>
                <h2
                  id="modal-release-title"
                  className="font-serif text-2xl text-on-surface mt-1"
                >
                  ¿Liberar {activeModal.reservation.code}?
                </h2>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Cerrar modal"
                className="p-1.5 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-on-surface-variant leading-relaxed">
              La habitación{' '}
              <strong className="text-on-surface">
                {activeModal.reservation.room}
              </strong>{' '}
              asignada a{' '}
              <strong className="text-on-surface">
                {activeModal.reservation.guest}
              </strong>{' '}
              quedará disponible inmediatamente en el inventario del hotel.
            </p>

            <div className="pt-3 flex justify-end gap-3">
              <button
                type="button"
                onClick={closeModal}
                className="px-5 py-2.5 rounded-full border border-outline-variant text-on-surface text-xs font-medium hover:bg-surface-container-low transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmRelease}
                className="px-6 py-2.5 rounded-full bg-primary text-on-primary text-xs font-medium hover:bg-secondary transition-colors cursor-pointer"
              >
                Confirmar liberación
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default GestionReservas;
