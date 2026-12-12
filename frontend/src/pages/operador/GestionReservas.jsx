import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Banknote,
  CheckCircle2,
  CreditCard,
  Landmark,
  RefreshCw,
  RotateCcw,
  Search,
  Wallet,
  X,
} from 'lucide-react';
import {
  fetchMetricasReservas,
  fetchReservas,
  liberarReserva,
  registrarPagoReserva,
  RESERVATION_STATUS_META,
  RESERVATION_STATUS_OPTIONS,
} from '../../services/reservasService';

const PAYMENT_METHODS = [
  { id: 'tarjeta', label: 'Tarjeta de Crédito/Débito', Icon: CreditCard },
  { id: 'transferencia', label: 'Transferencia Bancaria', Icon: Landmark },
  { id: 'efectivo', label: 'Efectivo', Icon: Banknote },
  { id: 'mercadopago', label: 'Mercado Pago', Icon: Wallet },
];

const currencyFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 2,
});

function formatCurrency(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return '—';
  return currencyFormatter.format(numeric);
}

function formatShortDate(isoDate) {
  if (!isoDate) return '—';
  const [year, month, day] = String(isoDate).split('-').map(Number);
  if (!year || !month || !day) return isoDate;
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('es-AR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function calculateNights(fechaIngreso, fechaEgreso) {
  if (!fechaIngreso || !fechaEgreso) return 0;
  const start = new Date(`${fechaIngreso}T00:00:00`);
  const end = new Date(`${fechaEgreso}T00:00:00`);
  const diff = Math.round((end - start) / 86400000);
  return diff > 0 ? diff : 1;
}

function formatGuestName(perfiles) {
  if (!perfiles) return 'Huésped';
  const full = `${perfiles.nombre ?? ''} ${perfiles.apellido ?? ''}`.trim();
  return full || perfiles.email || 'Huésped';
}

function formatRoomLabel(habitaciones) {
  if (!habitaciones) return 'Sin asignar';
  return `${habitaciones.numero} · ${habitaciones.nombre || habitaciones.tipo}`;
}

function getReservationCode(res) {
  return res.codigo || res.id.slice(0, 8).toUpperCase();
}

function getStatusMeta(estado) {
  return (
    RESERVATION_STATUS_META[estado] ?? {
      label: estado ?? 'Sin estado',
      badge: 'bg-surface-container text-on-surface',
    }
  );
}

function formatTime(date) {
  if (!date) return 'Sin sincronizar';
  return date.toLocaleTimeString('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function GestionReservas() {
  const [reservations, setReservations] = useState([]);
  const [metrics, setMetrics] = useState({
    activasCount: 0,
    ocupacionPct: 0,
    checkinsHoyCount: 0,
    checkinsPendientes: 0,
    porLiberarCount: 0,
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateRange, setDateRange] = useState('all');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);
  const [refreshTick, setRefreshTick] = useState(0);

  // Modal state: { type: 'detail' | 'release', reservation } | null
  const [activeModal, setActiveModal] = useState(null);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('tarjeta');
  const [paymentAmount, setPaymentAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');
  const [paymentSuccess, setPaymentSuccess] = useState(false);

  const requestIdRef = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Cargar métricas globales desde Supabase
  useEffect(() => {
    let cancelled = false;

    fetchMetricasReservas()
      .then((data) => {
        if (!cancelled) setMetrics(data);
      })
      .catch(() => {
        // El error principal de reservas informará al usuario si falla la conexión
      });

    return () => {
      cancelled = true;
    };
  }, [refreshTick]);

  // Cargar reservas filtradas desde Supabase
  useEffect(() => {
    let cancelled = false;
    const currentRequestId = ++requestIdRef.current;

    async function run() {
      await Promise.resolve();
      if (cancelled) return;

      setLoading(true);
      setError('');

      try {
        const data = await fetchReservas({
          busqueda: debouncedSearch,
          estado: statusFilter,
          rangoFechas: dateRange,
        });

        if (cancelled || currentRequestId !== requestIdRef.current) return;

        setReservations(data);
        setLastUpdated(new Date());
        setActiveModal((prev) => {
          if (!prev?.reservation) return prev;
          const updated = data.find((r) => r.id === prev.reservation.id);
          return updated ? { ...prev, reservation: updated } : prev;
        });
      } catch (err) {
        if (cancelled || currentRequestId !== requestIdRef.current) return;
        setError(
          err instanceof Error
            ? err.message
            : 'No se pudieron consultar las reservas en la base de datos.'
        );
      } finally {
        if (!cancelled && currentRequestId === requestIdRef.current) {
          setLoading(false);
        }
      }
    }

    run();
    return () => {
      cancelled = true;
    };
  }, [debouncedSearch, statusFilter, dateRange, refreshTick]);

  const openDetailModal = (reservation) => {
    const approvedSum = (reservation.pagos ?? [])
      .filter((p) => p.estado === 'aprobado')
      .reduce((acc, p) => acc + Number(p.monto || 0), 0);
    const pendingBalance = Math.max(
      0,
      Number(reservation.total || 0) - approvedSum
    );

    setSelectedPaymentMethod('tarjeta');
    setPaymentAmount(
      pendingBalance > 0
        ? String(pendingBalance)
        : String(Number(reservation.total || 0))
    );
    setModalError('');
    setPaymentSuccess(false);
    setActiveModal({ type: 'detail', reservation });
  };

  const openReleaseModal = (reservation) => {
    setModalError('');
    setActiveModal({ type: 'release', reservation });
  };

  const closeModal = () => {
    if (submitting) return;
    setActiveModal(null);
    setModalError('');
    setPaymentSuccess(false);
  };

  const handleConfirmRelease = async () => {
    if (!activeModal?.reservation) return;
    setSubmitting(true);
    setModalError('');

    try {
      await liberarReserva({
        reservaId: activeModal.reservation.id,
        habitacionId: activeModal.reservation.habitacion_id,
      });
      setActiveModal(null);
      setRefreshTick((prev) => prev + 1);
    } catch (err) {
      setModalError(
        err instanceof Error
          ? err.message
          : 'No se pudo liberar la reserva en la base de datos.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleProcessPayment = async (e) => {
    e.preventDefault();
    if (!activeModal?.reservation) return;

    const amount = Number(paymentAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setModalError('Ingrese un monto válido mayor a cero.');
      return;
    }

    setSubmitting(true);
    setModalError('');
    setPaymentSuccess(false);

    try {
      await registrarPagoReserva({
        reservaId: activeModal.reservation.id,
        monto: amount,
        metodo: selectedPaymentMethod,
      });
      setPaymentSuccess(true);
      setRefreshTick((prev) => prev + 1);
    } catch (err) {
      setModalError(
        err instanceof Error
          ? err.message
          : 'No se pudo registrar el pago en la base de datos.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const detailSummary = useMemo(() => {
    if (activeModal?.type !== 'detail') return null;
    const res = activeModal.reservation;
    const nights = calculateNights(res.fecha_ingreso, res.fecha_egreso);
    const total = Number(res.total || 0);
    const pagos = res.pagos ?? [];
    const paidAmount = pagos
      .filter((p) => p.estado === 'aprobado')
      .reduce((acc, p) => acc + Number(p.monto || 0), 0);
    const pendingBalance = Math.max(0, total - paidAmount);
    return { nights, total, pagos, paidAmount, pendingBalance };
  }, [activeModal]);

  const hasActiveFilters =
    searchQuery.trim() !== '' || statusFilter !== 'all' || dateRange !== 'all';

  const handleResetFilters = () => {
    setSearchQuery('');
    setDebouncedSearch('');
    setStatusFilter('all');
    setDateRange('all');
  };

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
            programadas, registre pagos y gestione la liberación inmediata de
            habitaciones desde la base de datos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start lg:self-auto">
          <span className="text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant whitespace-nowrap">
            {loading
              ? 'Sincronizando...'
              : `Actualizado · ${formatTime(lastUpdated)}`}
          </span>
          <button
            type="button"
            onClick={() => setRefreshTick((prev) => prev + 1)}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-surface-container-lowest border border-outline-variant/60 text-xs font-medium text-primary hover:border-secondary hover:text-secondary transition-colors cursor-pointer disabled:opacity-60"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Actualizar</span>
          </button>
        </div>
      </section>

      {/* Tarjetas de Métricas */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="bg-surface-container-low rounded-2xl p-6 border border-outline-variant/30">
          <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-2">
            Reservas activas
          </p>
          <div className="flex items-baseline justify-between gap-3">
            <span className="font-serif text-4xl text-on-surface whitespace-nowrap">
              {String(metrics.activasCount).padStart(2, '0')}
            </span>
            <span className="text-xs font-medium text-secondary whitespace-nowrap">
              {metrics.ocupacionPct}% ocupación
            </span>
          </div>
        </div>

        <div className="bg-surface-container-low rounded-2xl p-6 border border-outline-variant/30">
          <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-2">
            Check-ins hoy
          </p>
          <div className="flex items-baseline justify-between gap-3">
            <span className="font-serif text-4xl text-on-surface whitespace-nowrap">
              {String(metrics.checkinsHoyCount).padStart(2, '0')}
            </span>
            <span className="text-xs font-medium text-on-surface-variant whitespace-nowrap">
              {metrics.checkinsPendientes} pendientes
            </span>
          </div>
        </div>

        <div className="bg-surface-container-low rounded-2xl p-6 border border-outline-variant/30">
          <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-2">
            Habitaciones por liberar
          </p>
          <div className="flex items-baseline justify-between gap-3">
            <span className="font-serif text-4xl text-on-surface whitespace-nowrap">
              {String(metrics.porLiberarCount).padStart(2, '0')}
            </span>
            <span className="text-xs font-medium text-secondary whitespace-nowrap">
              Salida hoy o vencida
            </span>
          </div>
        </div>
      </section>

      {/* Barra de Búsqueda y Filtros */}
      <section className="bg-surface-container-lowest rounded-2xl p-6 border border-outline-variant/30 ambient-shadow space-y-4">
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
                placeholder="Código (ej. HM-0001), huésped o habitación..."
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
              {RESERVATION_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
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
              <option value="all">Todas las fechas</option>
              <option value="today">Hoy</option>
              <option value="week">Próximos 7 días</option>
              <option value="month">Este mes</option>
            </select>
          </div>
        </div>

        {hasActiveFilters && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-secondary hover:text-primary transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Limpiar filtros</span>
            </button>
          </div>
        )}
      </section>

      {/* Error al cargar */}
      {error && (
        <section
          role="alert"
          className="bg-error-container/60 border border-error/30 rounded-2xl p-5 flex items-center gap-3 text-on-error-container"
        >
          <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
          <p className="text-xs font-medium">{error}</p>
        </section>
      )}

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
              {loading && reservations.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-12 text-center text-sm text-on-surface-variant"
                  >
                    Consultando reservas en la base de datos...
                  </td>
                </tr>
              ) : (
                reservations.map((res) => {
                  const statusMeta = getStatusMeta(res.estado);
                  const nights = calculateNights(
                    res.fecha_ingreso,
                    res.fecha_egreso
                  );
                  const canRelease =
                    res.estado !== 'liberada' && res.estado !== 'cancelada';

                  return (
                    <tr
                      key={res.id}
                      className="hover:bg-surface-container-low/40 transition-colors"
                    >
                      <td className="py-5 px-6 text-sm font-semibold text-on-surface whitespace-nowrap">
                        <div>{getReservationCode(res)}</div>
                        <div className="text-[11px] font-normal text-on-surface-variant">
                          {formatCurrency(res.total)}
                        </div>
                      </td>
                      <td className="py-5 px-6">
                        <div className="text-sm font-medium text-on-surface">
                          {formatGuestName(res.perfiles)}
                        </div>
                        <div className="text-xs text-on-surface-variant">
                          {res.cant_huespedes}{' '}
                          {res.cant_huespedes === 1 ? 'huésped' : 'huéspedes'}
                          {res.perfiles?.email
                            ? ` · ${res.perfiles.email}`
                            : ''}
                        </div>
                      </td>
                      <td className="py-5 px-6 text-sm text-on-surface whitespace-nowrap">
                        {formatRoomLabel(res.habitaciones)}
                      </td>
                      <td className="py-5 px-6 text-xs text-on-surface-variant whitespace-nowrap">
                        <div>
                          {formatShortDate(res.fecha_ingreso)} —{' '}
                          {formatShortDate(res.fecha_egreso)}
                        </div>
                        <div className="text-[11px]">
                          {nights} {nights === 1 ? 'noche' : 'noches'}
                        </div>
                      </td>
                      <td className="py-5 px-6 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${statusMeta.badge}`}
                        >
                          {statusMeta.label}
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
                          {canRelease && (
                            <button
                              type="button"
                              onClick={() => openReleaseModal(res)}
                              className="px-4 py-1.5 rounded-full border border-secondary text-on-surface text-xs font-medium hover:bg-surface-container-low transition-colors cursor-pointer"
                            >
                              Liberar reserva
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {!loading && reservations.length === 0 && (
          <div className="py-14 text-center px-6">
            <p className="font-serif text-2xl text-on-surface mb-1">
              Sin coincidencias
            </p>
            <p className="text-sm text-on-surface-variant">
              {hasActiveFilters
                ? 'No se encontraron reservas en la base de datos con los criterios seleccionados.'
                : 'Todavía no hay reservas registradas en la base de datos.'}
            </p>
          </div>
        )}
      </section>

      {/* Modal: Detalle y Procesar Pago */}
      {activeModal?.type === 'detail' && detailSummary && (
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
                  {getReservationCode(activeModal.reservation)} ·{' '}
                  {formatGuestName(activeModal.reservation.perfiles)}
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
                {formatRoomLabel(activeModal.reservation.habitaciones)}
              </p>
              <p>
                <strong className="text-on-surface">Estadía:</strong>{' '}
                {formatShortDate(activeModal.reservation.fecha_ingreso)} —{' '}
                {formatShortDate(activeModal.reservation.fecha_egreso)} (
                {detailSummary.nights}{' '}
                {detailSummary.nights === 1 ? 'noche' : 'noches'})
              </p>
              <p>
                <strong className="text-on-surface">Estado actual:</strong>{' '}
                {getStatusMeta(activeModal.reservation.estado).label}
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
                      #{getReservationCode(activeModal.reservation)}
                    </span>
                  </div>

                  <div className="space-y-4 mb-6 text-sm">
                    <div className="flex justify-between items-start gap-3">
                      <div>
                        <p className="font-semibold text-primary">
                          Estadía ·{' '}
                          {formatRoomLabel(activeModal.reservation.habitaciones)}
                        </p>
                        <p className="text-xs text-on-surface-variant">
                          {detailSummary.nights}{' '}
                          {detailSummary.nights === 1 ? 'noche' : 'noches'} (
                          {activeModal.reservation.cant_huespedes} huéspedes)
                        </p>
                      </div>
                      <span className="font-medium text-primary whitespace-nowrap">
                        {formatCurrency(detailSummary.total)}
                      </span>
                    </div>

                    {detailSummary.pagos.length > 0 && (
                      <div className="pt-4 border-t border-outline-variant/30 space-y-2">
                        <p className="text-[10px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant">
                          PAGOS REGISTRADOS
                        </p>
                        {detailSummary.pagos.map((pago) => (
                          <div
                            key={pago.id}
                            className="flex justify-between items-center gap-3 text-xs"
                          >
                            <span className="text-on-surface-variant capitalize">
                              {pago.metodo} · {pago.estado}
                            </span>
                            <span className="text-primary font-medium whitespace-nowrap">
                              {formatCurrency(pago.monto)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="pt-4 border-t border-outline-variant/30 space-y-2 text-xs">
                      <div className="flex justify-between items-center">
                        <span className="text-on-surface-variant">
                          Total de reserva
                        </span>
                        <span className="text-primary font-medium">
                          {formatCurrency(detailSummary.total)}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-on-surface-variant">
                          Total abonado
                        </span>
                        <span className="text-primary font-medium">
                          {formatCurrency(detailSummary.paidAmount)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-5 border-t border-outline-variant/60 flex items-baseline justify-between gap-2">
                  <span className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary">
                    SALDO PENDIENTE
                  </span>
                  <span className="font-serif text-3xl text-primary whitespace-nowrap">
                    {formatCurrency(detailSummary.pendingBalance)}
                  </span>
                </div>
              </div>

              {/* Columna Derecha: Pasarela de Cobro */}
              <div className="lg:col-span-7 bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-6 ambient-shadow">
                <div className="pb-4 mb-5 border-b border-outline-variant/50">
                  <p className="text-[10px] uppercase tracking-[0.14em] font-semibold text-secondary">
                    REGISTRO DE COBRO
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
                    <div>
                      <label
                        htmlFor="modal-payment-amount"
                        className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1"
                      >
                        MONTO A REGISTRAR (ARS)
                      </label>
                      <input
                        id="modal-payment-amount"
                        type="number"
                        min="1"
                        step="0.01"
                        required
                        value={paymentAmount}
                        onChange={(e) => setPaymentAmount(e.target.value)}
                        className="w-full bg-transparent border-0 border-b border-outline-variant focus:border-secondary focus:outline-none py-2 text-sm text-primary"
                      />
                    </div>
                    <div>
                      <p className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1">
                        TITULAR DE LA RESERVA
                      </p>
                      <p className="py-2 text-sm text-primary border-b border-outline-variant/40">
                        {formatGuestName(activeModal.reservation.perfiles)}
                      </p>
                    </div>
                  </div>

                  {modalError && (
                    <div className="p-3.5 rounded-xl bg-error-container/60 text-on-error-container text-xs font-medium flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{modalError}</span>
                    </div>
                  )}

                  {paymentSuccess && (
                    <div className="p-3.5 rounded-xl bg-secondary-fixed/60 text-on-secondary-fixed text-xs font-medium flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-secondary shrink-0" />
                      <span>
                        Pago registrado correctamente en la base de datos.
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
                disabled={submitting}
                className="px-5 py-2.5 rounded-full border border-outline-variant text-on-surface text-xs font-medium hover:bg-surface-container-low transition-colors cursor-pointer"
              >
                Cerrar
              </button>
              <button
                type="submit"
                form="modal-payment-form"
                disabled={submitting}
                className="px-7 py-2.5 rounded-full bg-primary text-on-primary hover:bg-secondary transition-colors text-xs font-medium flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>
                  {submitting
                    ? 'Registrando pago...'
                    : 'Confirmar y Registrar Pago'}
                </span>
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
                  ¿Liberar {getReservationCode(activeModal.reservation)}?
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
                {formatRoomLabel(activeModal.reservation.habitaciones)}
              </strong>{' '}
              asignada a{' '}
              <strong className="text-on-surface">
                {formatGuestName(activeModal.reservation.perfiles)}
              </strong>{' '}
              quedará liberada en la base de datos y disponible si estaba
              ocupada.
            </p>

            {modalError && (
              <p className="text-xs text-on-error-container bg-error-container/60 rounded-xl p-3">
                {modalError}
              </p>
            )}

            <div className="pt-3 flex justify-end gap-3">
              <button
                type="button"
                onClick={closeModal}
                disabled={submitting}
                className="px-5 py-2.5 rounded-full border border-outline-variant text-on-surface text-xs font-medium hover:bg-surface-container-low transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmRelease}
                disabled={submitting}
                className="px-6 py-2.5 rounded-full bg-primary text-on-primary text-xs font-medium hover:bg-secondary transition-colors cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'Liberando...' : 'Confirmar liberación'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default GestionReservas;
