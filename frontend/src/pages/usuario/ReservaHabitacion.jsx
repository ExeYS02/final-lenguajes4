import { useEffect, useMemo, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Banknote,
  BedDouble,
  Building2,
  CalendarCheck2,
  CalendarDays,
  CheckCircle2,
  DoorClosed,
  ExternalLink,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import DatePickerInput from '../../components/DatePickerInput';
import {
  formatARS,
  getRoomCategoryByDbTipo,
  HOTEL_SERVICES,
  ROOM_CATEGORIES,
} from '../../constants/roomsCatalog';
import { useAuth } from '../../context/useAuth';
import {
  buscarOpcionesReserva,
  cancelarReservaPropia,
  crearReservaConServicios,
  fetchMisReservasDetalladas,
  fetchServiciosDisponibles,
  iniciarPagoMercadoPago,
} from '../../services/usuarioService';

const RESERVA_ESTADO_META = {
  confirmada: {
    label: 'Confirmada',
    className: 'bg-primary text-on-primary',
  },
  pendiente: {
    label: 'Pendiente de pago',
    className: 'bg-amber-100 text-amber-900 border border-amber-300/70',
  },
  finalizada: {
    label: 'Finalizada',
    className: 'bg-secondary-container text-on-secondary-container',
  },
  cancelada: {
    label: 'Cancelada',
    className: 'bg-error-container text-on-error-container',
  },
  liberada: {
    label: 'Liberada',
    className: 'bg-secondary-fixed text-on-secondary-fixed',
  },
};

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

function formatDateTime(iso) {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('es-AR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function ReservaHabitacion() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();

  const mpReturnPath = location.pathname.startsWith('/admin/')
    ? '/admin/usuario/reservar'
    : '/usuario/reservar';

  // Retorno desde Mercado Pago (?mp_status=approved|pending|failure&codigo=HM-XXXX&tab=mis-reservas)
  const mpReturnStatus = searchParams.get('mp_status');
  const mpReturnCodigo = searchParams.get('codigo');

  // Switch de modo: 'nueva' | 'mis-reservas'
  const [activeView, setActiveView] = useState(() =>
    searchParams.get('tab') === 'mis-reservas' ||
    Boolean(searchParams.get('mp_status'))
      ? 'mis-reservas'
      : 'nueva'
  );

  const initialDbTipo = useMemo(() => {
    const incoming =
      location.state?.selectedRoomDbTipo || location.state?.selectedRoomType;
    const matched = getRoomCategoryByDbTipo(incoming);
    return matched ? matched.dbTipo : ROOM_CATEGORIES[0].dbTipo;
  }, [location.state]);

  const todayISO = useMemo(() => getISODateOffset(0), []);
  const [checkIn, setCheckIn] = useState(() => getISODateOffset(0));
  const [checkOut, setCheckOut] = useState(() => getISODateOffset(2));
  const [selectedRoomDbTipo, setSelectedRoomDbTipo] = useState(initialDbTipo);
  const [guestCount, setGuestCount] = useState('2');

  // Servicios cargados desde public.servicios (con precio diario en ARS)
  const [servicesCatalog, setServicesCatalog] = useState([]);
  const [loadingServices, setLoadingServices] = useState(true);
  const [servicesWarning, setServicesWarning] = useState('');
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [addedServices, setAddedServices] = useState([]);

  // Errores del formulario y carga de consulta
  const [formErrors, setFormErrors] = useState({});
  const [pageError, setPageError] = useState('');
  const [consulting, setConsulting] = useState(false);

  // Estado del modal de reserva:
  // null | { step: 'results' | 'payment' | 'confirmed' | 'mp-redirect', ... }
  const [modalState, setModalState] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('efectivo');
  const [processingBooking, setProcessingBooking] = useState(false);
  const [modalError, setModalError] = useState('');

  // Estado de la vista "Ver mis reservas"
  const [misReservas, setMisReservas] = useState([]);
  const [loadingReservas, setLoadingReservas] = useState(true);
  const [reservasError, setReservasError] = useState('');
  const [reservasRefreshTick, setReservasRefreshTick] = useState(0);
  const [confirmCancelId, setConfirmCancelId] = useState(null);
  const [actionReservaId, setActionReservaId] = useState(null);
  const [actionFeedback, setActionFeedback] = useState(null);

  // Cargar servicios disponibles desde Supabase
  useEffect(() => {
    let cancelled = false;

    fetchServiciosDisponibles()
      .then((rows) => {
        if (cancelled) return;
        const officialNames = new Set(
          HOTEL_SERVICES.map((s) => s.name.toLowerCase())
        );
        const officialRows = rows.filter((r) =>
          officialNames.has(r.nombre.toLowerCase())
        );

        if (officialRows.length > 0) {
          setServicesCatalog(officialRows);
          setServicesWarning('');
        } else {
          setServicesCatalog(rows);
          setServicesWarning(
            'Ejecutá supabase/sql/08_servicios_oficiales_y_rpc_reserva.sql para cargar los 4 servicios oficiales con sus precios diarios en ARS.'
          );
        }
      })
      .catch(() => {
        if (!cancelled) {
          setServicesCatalog([]);
          setServicesWarning(
            'No pudimos cargar los servicios desde Supabase. Aún podés consultar disponibilidad de habitaciones.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingServices(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Cargar reservas propias del usuario autenticado
  useEffect(() => {
    if (!user?.id) return undefined;
    let cancelled = false;

    async function loadMyReservations() {
      await Promise.resolve();
      if (cancelled) return;
      setLoadingReservas(true);
      setReservasError('');
      try {
        const rows = await fetchMisReservasDetalladas(user.id);
        if (!cancelled) setMisReservas(rows);
      } catch (err) {
        if (!cancelled) {
          setReservasError(
            err instanceof Error
              ? err.message
              : 'No pudimos cargar sus reservas.'
          );
        }
      } finally {
        if (!cancelled) setLoadingReservas(false);
      }
    }

    loadMyReservations();
    return () => {
      cancelled = true;
    };
  }, [user?.id, reservasRefreshTick]);

  useEffect(() => {
    if (!modalState) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !processingBooking) {
        setModalState(null);
        setModalError('');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [modalState, processingBooking]);

  const minCheckOutISO = useMemo(
    () => (checkIn ? addDaysToISO(checkIn, 1) : getISODateOffset(1)),
    [checkIn]
  );

  const selectedNights = useMemo(
    () => calculateNights(checkIn, checkOut),
    [checkIn, checkOut]
  );

  // Servicios que aún NO fueron seleccionados (desaparecen al agregarlos)
  const availableServices = useMemo(
    () =>
      servicesCatalog.filter(
        (srv) => !addedServices.some((added) => added.id === srv.id)
      ),
    [servicesCatalog, addedServices]
  );

  const effectiveSelectedServiceId = useMemo(() => {
    if (availableServices.some((s) => s.id === selectedServiceId)) {
      return selectedServiceId;
    }
    return availableServices[0]?.id || '';
  }, [availableServices, selectedServiceId]);

  const dailyServicesTotal = useMemo(
    () =>
      addedServices.reduce((acc, srv) => acc + Number(srv.precio || 0), 0),
    [addedServices]
  );

  const handleCheckInChange = (newCheckIn) => {
    setCheckIn(newCheckIn);
    if (!checkOut || checkOut <= newCheckIn) {
      setCheckOut(addDaysToISO(newCheckIn, 1));
    }
    setFormErrors((prev) => ({ ...prev, dates: undefined }));
  };

  const handleCheckOutChange = (newCheckOut) => {
    setCheckOut(newCheckOut);
    setFormErrors((prev) => ({ ...prev, dates: undefined }));
  };

  const handleAddService = () => {
    const chosen = availableServices.find(
      (srv) => srv.id === effectiveSelectedServiceId
    );
    if (!chosen) return;
    setAddedServices((prev) => [...prev, chosen]);
  };

  const handleRemoveService = (serviceId) => {
    setAddedServices((prev) => prev.filter((item) => item.id !== serviceId));
  };

  const handleDismissMpBanner = () => {
    setSearchParams({}, { replace: true });
  };

  // Paso 1: Consultar disponibilidad principal + tipos alternativos compatibles
  const handleConsultAvailability = async (e) => {
    e.preventDefault();
    const errors = {};
    const parsedGuests = Number(guestCount);

    if (!checkIn || !checkOut || checkOut <= checkIn) {
      errors.dates =
        'La fecha de egreso debe ser posterior a la fecha de ingreso.';
    }

    if (
      !Number.isInteger(parsedGuests) ||
      parsedGuests < 1 ||
      parsedGuests > 10
    ) {
      errors.guestCount =
        'Ingrese una cantidad válida de personas (entre 1 y 10).';
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setFormErrors({});
    setPageError('');
    setConsulting(true);

    try {
      const result = await buscarOpcionesReserva({
        tipo: selectedRoomDbTipo,
        fechaIngreso: checkIn,
        fechaEgreso: checkOut,
        cantHuespedes: parsedGuests,
      });

      setModalError('');
      setPaymentMethod('efectivo');
      setModalState({
        step: 'results',
        requestedTipo: selectedRoomDbTipo,
        checkIn,
        checkOut,
        nights: result.noches,
        guestCount: parsedGuests,
        services: [...addedServices],
        dailyServicesTotal,
        principal: result.principal,
        recomendaciones: result.recomendaciones,
        chosenOption: null,
        createdReservation: null,
        checkoutUrl: '',
      });
    } catch (err) {
      setPageError(
        err instanceof Error
          ? err.message
          : 'No pudimos consultar la disponibilidad en este momento.'
      );
    } finally {
      setConsulting(false);
    }
  };

  const handleChooseOption = (option) => {
    setModalError('');
    setPaymentMethod('efectivo');
    setModalState((prev) =>
      prev
        ? {
            ...prev,
            step: 'payment',
            chosenOption: option,
          }
        : null
    );
  };

  const handleConfirmPaymentMethod = async () => {
    if (!modalState?.chosenOption || !user?.id) return;

    setProcessingBooking(true);
    setModalError('');

    try {
      // 1. Crear reserva 'pendiente' + insertar servicios en reserva_servicios (cantidad = noches)
      const created = await crearReservaConServicios({
        userId: user.id,
        habitacionId: modalState.chosenOption.habitacionSugeridaId,
        fechaIngreso: modalState.checkIn,
        fechaEgreso: modalState.checkOut,
        cantHuespedes: modalState.guestCount,
        serviciosSeleccionados: modalState.services,
      });

      setReservasRefreshTick((prev) => prev + 1);

      if (paymentMethod === 'efectivo') {
        setModalState((prev) =>
          prev
            ? {
                ...prev,
                step: 'confirmed',
                createdReservation: created,
              }
            : null
        );
        return;
      }

      // 2. Método Mercado Pago (Checkout Pro): generar preferencia en Edge Function
      try {
        const mpResult = await iniciarPagoMercadoPago({
          reservaId: created.id,
          returnPath: mpReturnPath,
        });

        setModalState((prev) =>
          prev
            ? {
                ...prev,
                step: 'mp-redirect',
                createdReservation: created,
                checkoutUrl: mpResult.checkoutUrl,
              }
            : null
        );

        window.setTimeout(() => {
          window.location.assign(mpResult.checkoutUrl);
        }, 1400);
      } catch (mpErr) {
        setModalState((prev) =>
          prev
            ? {
                ...prev,
                step: 'confirmed',
                createdReservation: created,
                mpFallbackError:
                  mpErr instanceof Error
                    ? mpErr.message
                    : 'No se pudo redirigir a Mercado Pago.',
              }
            : null
        );
      }
    } catch (err) {
      setModalError(
        err instanceof Error
          ? err.message
          : 'No pudimos completar su reserva. Intente nuevamente.'
      );
    } finally {
      setProcessingBooking(false);
    }
  };

  const handleCloseModal = ({ goToMyReservations = false } = {}) => {
    if (processingBooking) return;
    if (modalState?.step === 'confirmed') {
      setAddedServices([]);
    }
    setModalState(null);
    setModalError('');
    if (goToMyReservations) {
      setActiveView('mis-reservas');
      setReservasRefreshTick((prev) => prev + 1);
    }
  };

  // Acciones en "Ver mis reservas": cancelar pendiente o pagar pendiente con MP
  const handleCancelPendingReservation = async (reserva) => {
    if (!user?.id) return;
    setActionReservaId(reserva.id);
    setActionFeedback(null);

    try {
      await cancelarReservaPropia({ reservaId: reserva.id, userId: user.id });
      setConfirmCancelId(null);
      setActionFeedback({
        type: 'success',
        message: `La reserva ${reserva.codigo} fue cancelada correctamente.`,
      });
      setReservasRefreshTick((prev) => prev + 1);
    } catch (err) {
      setActionFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'No pudimos cancelar la reserva.',
      });
    } finally {
      setActionReservaId(null);
    }
  };

  const handlePayPendingWithMP = async (reserva) => {
    setActionReservaId(reserva.id);
    setActionFeedback(null);

    try {
      const mpResult = await iniciarPagoMercadoPago({
        reservaId: reserva.id,
        returnPath: mpReturnPath,
      });
      window.location.assign(mpResult.checkoutUrl);
    } catch (err) {
      setActionFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'No se pudo iniciar el pago en Mercado Pago.',
      });
      setActionReservaId(null);
    }
  };

  const computeCombinedTotals = (option, nights, dailySrvSum) => {
    const dailyCombined = Number(option.precioNoche || 0) + dailySrvSum;
    const servicesTotal = dailySrvSum * nights;
    const grandTotal = dailyCombined * nights;
    return { dailyCombined, servicesTotal, grandTotal };
  };

  return (
    <div className="space-y-8">
      {/* Cabecera + Switch Nueva Reserva / Ver mis reservas */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div className="space-y-2">
          <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary">
            PORTAL DE HUÉSPEDES · HAUTE HOSPITALITY
          </p>
          <h1 className="font-serif text-3xl md:text-4xl font-normal text-on-surface tracking-tight">
            {activeView === 'nueva' ? 'Reserva de Habitación' : 'Mis Reservas'}
          </h1>
          <p className="text-sm text-on-surface-variant max-w-2xl leading-relaxed">
            {activeView === 'nueva'
              ? 'Seleccione las fechas de su viaje, el tipo de habitación, la cantidad de personas y los servicios exclusivos que desee incluir por día. Todas las tarifas están expresadas en pesos argentinos (ARS).'
              : 'Consulte el estado actualizado de sus estadías, el piso y número de habitación asignados, los servicios contratados y su resumen de pagos en ARS.'}
          </p>
        </div>

        {/* Switch estilizado */}
        <div
          role="tablist"
          aria-label="Modo de sección de reservas"
          className="inline-flex rounded-full p-1 bg-surface-container-low border border-outline-variant/40 self-start lg:self-auto shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeView === 'nueva'}
            onClick={() => setActiveView('nueva')}
            className={`px-5 py-2.5 rounded-full text-xs font-semibold transition-all duration-200 cursor-pointer flex items-center gap-2 ${
              activeView === 'nueva'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Nueva Reserva</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeView === 'mis-reservas'}
            onClick={() => {
              setActiveView('mis-reservas');
              setReservasRefreshTick((prev) => prev + 1);
            }}
            className={`px-5 py-2.5 rounded-full text-xs font-semibold transition-all duration-200 cursor-pointer flex items-center gap-2 ${
              activeView === 'mis-reservas'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <CalendarCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Ver mis reservas</span>
            {misReservas.length > 0 && (
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  activeView === 'mis-reservas'
                    ? 'bg-white/20 text-white'
                    : 'bg-secondary-fixed text-on-secondary-fixed'
                }`}
              >
                {misReservas.length}
              </span>
            )}
          </button>
        </div>
      </section>

      {/* Banner de retorno desde Mercado Pago */}
      {mpReturnStatus && (
        <div
          role="status"
          className={`p-4 rounded-2xl border flex items-start justify-between gap-4 text-xs sm:text-sm ${
            mpReturnStatus === 'approved'
              ? 'bg-secondary-fixed/60 text-on-secondary-fixed border-brand-gold/50'
              : mpReturnStatus === 'pending'
                ? 'bg-amber-50 text-amber-900 border-amber-200'
                : 'bg-error-container/70 text-on-error-container border-error/30'
          }`}
        >
          <div className="flex items-start gap-3">
            {mpReturnStatus === 'approved' ? (
              <CheckCircle2 className="w-5 h-5 text-secondary shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            )}
            <div className="space-y-0.5">
              <p className="font-semibold">
                {mpReturnStatus === 'approved' &&
                  `¡Pago aprobado con Mercado Pago${mpReturnCodigo ? ` · Reserva ${mpReturnCodigo}` : ''}!`}
                {mpReturnStatus === 'pending' &&
                  `Pago en proceso en Mercado Pago${mpReturnCodigo ? ` · Reserva ${mpReturnCodigo}` : ''}`}
                {mpReturnStatus === 'failure' &&
                  `No se completó el pago en Mercado Pago${mpReturnCodigo ? ` · Reserva ${mpReturnCodigo}` : ''}`}
              </p>
              <p className="opacity-90 leading-relaxed">
                {mpReturnStatus === 'approved' &&
                  'Su pago fue recibido y su reserva quedó confirmada en nuestro sistema. Puede verificar el detalle debajo.'}
                {mpReturnStatus === 'pending' &&
                  'Su reserva permanece registrada en estado pendiente hasta que Mercado Pago acredite el cobro.'}
                {mpReturnStatus === 'failure' &&
                  'Su reserva quedó registrada en estado pendiente. Puede abonarla en recepción o reintentar desde "Ver mis reservas".'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleDismissMpBanner}
            aria-label="Cerrar notificación de pago"
            className="opacity-70 hover:opacity-100 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ================================================================= */}
      {/* VISTA 1: NUEVA RESERVA                                            */}
      {/* ================================================================= */}
      {activeView === 'nueva' ? (
        <>
          {pageError && (
            <div
              role="alert"
              className="p-4 rounded-2xl bg-error-container/70 text-on-error-container border border-error/30 flex items-center justify-between gap-3 text-xs sm:text-sm"
            >
              <div className="flex items-center gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{pageError}</span>
              </div>
              <button
                type="button"
                onClick={() => setPageError('')}
                aria-label="Cerrar error"
                className="opacity-70 hover:opacity-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Tarjeta Principal de Reserva */}
          <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-6 md:p-10 ambient-shadow">
            <form
              noValidate
              onSubmit={handleConsultAvailability}
              className="flex flex-col gap-10"
            >
              {/* a) Fechas de ingreso y egreso */}
              <div className="flex flex-col gap-5">
                <div className="border-b border-outline-variant/30 pb-2.5 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-serif text-2xl font-semibold text-on-surface">
                    Seleccionar fechas de ingreso y egreso
                  </h2>
                  {selectedNights > 0 && (
                    <span className="text-xs font-semibold text-secondary bg-secondary-fixed/50 px-3 py-1 rounded-full">
                      {selectedNights}{' '}
                      {selectedNights === 1 ? 'noche' : 'noches'}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <DatePickerInput
                    id="user-checkin-date"
                    label="Fecha de ingreso"
                    value={checkIn}
                    onChange={handleCheckInChange}
                    minDate={todayISO}
                    iconType="calendar"
                    popoverDirection="down"
                    variant="boxed"
                  />

                  <DatePickerInput
                    id="user-checkout-date"
                    label="Fecha de egreso"
                    value={checkOut}
                    onChange={handleCheckOutChange}
                    minDate={minCheckOutISO}
                    iconType="checkout"
                    popoverDirection="down"
                    variant="boxed"
                  />
                </div>

                {formErrors.dates && (
                  <p className="text-xs text-error font-medium">
                    {formErrors.dates}
                  </p>
                )}
              </div>

              {/* b) Seleccionar habitación (1 habitación por reserva) */}
              <div className="flex flex-col gap-5">
                <div className="border-b border-outline-variant/30 pb-2.5">
                  <h2 className="font-serif text-2xl font-semibold text-on-surface">
                    Seleccionar habitación
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                  <div className="md:col-span-8 flex flex-col gap-1.5">
                    <label
                      htmlFor="user-room-type"
                      className="text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant"
                    >
                      Tipo de habitación
                    </label>
                    <select
                      id="user-room-type"
                      value={selectedRoomDbTipo}
                      onChange={(e) => setSelectedRoomDbTipo(e.target.value)}
                      className="w-full bg-surface-container-low/40 border-0 border-b border-outline-variant focus:border-secondary focus:outline-none py-2.5 px-3 rounded-t-lg text-sm text-on-surface cursor-pointer"
                    >
                      {ROOM_CATEGORIES.map((room) => (
                        <option key={room.id} value={room.dbTipo}>
                          {room.name} ({room.capacityLabel})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-4 flex flex-col gap-1.5">
                    <label
                      htmlFor="user-guest-count"
                      className="text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant"
                    >
                      Cantidad de Personas
                    </label>
                    <input
                      id="user-guest-count"
                      type="number"
                      min={1}
                      max={10}
                      value={guestCount}
                      onChange={(e) => {
                        setGuestCount(e.target.value);
                        setFormErrors((prev) => ({
                          ...prev,
                          guestCount: undefined,
                        }));
                      }}
                      className={`w-full bg-surface-container-low/40 border-0 border-b focus:outline-none py-2.5 px-3 rounded-t-lg text-sm text-on-surface ${
                        formErrors.guestCount
                          ? 'border-error'
                          : 'border-outline-variant focus:border-secondary'
                      }`}
                    />
                    {formErrors.guestCount && (
                      <p className="text-xs text-error font-medium">
                        {formErrors.guestCount}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* c) Seleccionar servicios */}
              <div className="flex flex-col gap-5">
                <div className="border-b border-outline-variant/30 pb-2.5 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-serif text-2xl font-semibold text-on-surface">
                    Seleccionar servicios
                  </h2>
                  <span className="text-xs text-on-surface-variant">
                    Opcionales · Se abonan por día de estadía
                  </span>
                </div>

                {servicesWarning && (
                  <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5">
                    {servicesWarning}
                  </p>
                )}

                {loadingServices ? (
                  <div className="flex items-center gap-2 text-xs text-on-surface-variant py-2">
                    <Loader2 className="w-4 h-4 animate-spin text-secondary" />
                    <span>Cargando servicios disponibles...</span>
                  </div>
                ) : availableServices.length > 0 ? (
                  <div className="space-y-4">
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="user-hotel-service"
                        className="text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant"
                      >
                        Servicios exclusivos disponibles
                      </label>
                      <select
                        id="user-hotel-service"
                        value={effectiveSelectedServiceId}
                        onChange={(e) => setSelectedServiceId(e.target.value)}
                        className="w-full bg-surface-container-low/40 border-0 border-b border-outline-variant focus:border-secondary focus:outline-none py-2.5 px-3 rounded-t-lg text-sm text-on-surface cursor-pointer"
                      >
                        {availableServices.map((srv) => (
                          <option key={srv.id} value={srv.id}>
                            {srv.nombre} — {formatARS(srv.precio)} / día
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <button
                        type="button"
                        onClick={handleAddService}
                        className="inline-flex items-center gap-2 rounded-full border border-secondary px-5 py-2.5 text-xs font-medium text-on-surface hover:bg-surface-container-low transition-colors cursor-pointer"
                      >
                        <Plus
                          className="w-4 h-4 text-secondary"
                          aria-hidden="true"
                        />
                        <span>Agregar servicio</span>
                      </button>
                    </div>
                  </div>
                ) : servicesCatalog.length > 0 ? (
                  <p className="text-xs font-medium text-secondary bg-secondary-fixed/40 border border-brand-gold/30 rounded-xl px-4 py-3 inline-flex items-center gap-2 self-start">
                    <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Ya seleccionaste todos los servicios disponibles.</span>
                  </p>
                ) : null}

                {addedServices.length > 0 && (
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap gap-2">
                      {addedServices.map((srv) => (
                        <div
                          key={srv.id}
                          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-surface-container-low border border-outline-variant/50 text-xs text-on-surface"
                        >
                          <span className="font-medium">{srv.nombre}</span>
                          <span className="text-secondary font-semibold">
                            +{formatARS(srv.precio)}/día
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveService(srv.id)}
                            aria-label={`Quitar ${srv.nombre}`}
                            className="text-on-surface-variant hover:text-error flex items-center cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                    {selectedNights > 0 && (
                      <p className="text-xs text-on-surface-variant">
                        Adicional por servicios:{' '}
                        <strong className="text-on-surface">
                          {formatARS(dailyServicesTotal)} / día
                        </strong>{' '}
                        ({formatARS(dailyServicesTotal * selectedNights)} por{' '}
                        {selectedNights}{' '}
                        {selectedNights === 1 ? 'noche' : 'noches'}).
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Acción Principal */}
              <div className="pt-5 border-t border-outline-variant/30 flex items-center justify-end">
                <button
                  type="submit"
                  disabled={consulting}
                  className="inline-flex items-center gap-2 rounded-full bg-primary text-on-primary px-8 py-3 text-xs uppercase tracking-[0.16em] font-semibold hover:bg-secondary transition-colors shadow-sm cursor-pointer disabled:opacity-60"
                >
                  {consulting ? (
                    <>
                      <Loader2
                        className="w-4 h-4 animate-spin"
                        aria-hidden="true"
                      />
                      <span>Consultando...</span>
                    </>
                  ) : (
                    <>
                      <Search className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Consultar</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </section>
        </>
      ) : (
        /* ================================================================= */
        /* VISTA 2: VER MIS RESERVAS                                         */
        /* ================================================================= */
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-on-surface-variant">
              {loadingReservas
                ? 'Sincronizando sus reservas...'
                : `${misReservas.length} ${misReservas.length === 1 ? 'reserva registrada' : 'reservas registradas'}`}
            </p>
            <button
              type="button"
              disabled={loadingReservas}
              onClick={() => setReservasRefreshTick((prev) => prev + 1)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-surface-container-lowest border border-outline-variant/60 text-xs font-medium text-primary hover:border-secondary hover:text-secondary transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loadingReservas ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Actualizar</span>
            </button>
          </div>

          {actionFeedback && (
            <div
              role="status"
              className={`p-4 rounded-2xl border text-xs sm:text-sm flex items-center justify-between gap-3 ${
                actionFeedback.type === 'success'
                  ? 'bg-secondary-fixed/50 text-on-secondary-fixed border-brand-gold/40'
                  : 'bg-error-container/70 text-on-error-container border-error/30'
              }`}
            >
              <div className="flex items-center gap-2.5">
                {actionFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-secondary shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{actionFeedback.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setActionFeedback(null)}
                aria-label="Cerrar aviso"
                className="opacity-70 hover:opacity-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {reservasError && (
            <div
              role="alert"
              className="p-4 rounded-2xl bg-error-container/70 text-on-error-container border border-error/30 flex items-center gap-2.5 text-xs sm:text-sm"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{reservasError}</span>
            </div>
          )}

          {loadingReservas && misReservas.length === 0 ? (
            <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-12 text-center space-y-3">
              <Loader2 className="w-6 h-6 animate-spin text-secondary mx-auto" />
              <p className="text-xs text-on-surface-variant">
                Cargando historial de reservas...
              </p>
            </div>
          ) : misReservas.length === 0 ? (
            <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-10 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-surface-container-low text-secondary flex items-center justify-center mx-auto">
                <CalendarDays className="w-6 h-6" />
              </div>
              <div className="space-y-1 max-w-md mx-auto">
                <h2 className="font-serif text-2xl text-primary">
                  Aún no tiene reservas registradas
                </h2>
                <p className="text-xs sm:text-sm text-on-surface-variant">
                  Cuando realice una reserva, podrá consultar aquí su código,
                  ubicación de habitación, servicios y estado del pago.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveView('nueva')}
                className="inline-flex items-center gap-2 rounded-full bg-primary text-on-primary hover:bg-secondary px-6 py-2.5 text-xs uppercase tracking-[0.14em] font-semibold transition-colors cursor-pointer"
              >
                <span>Hacer mi primera reserva</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {misReservas.map((res) => {
                const statusMeta = RESERVA_ESTADO_META[res.estado] || {
                  label: res.estado,
                  className: 'bg-surface-container text-on-surface',
                };
                const isHighlighted =
                  Boolean(mpReturnCodigo) &&
                  res.codigo.toUpperCase() === mpReturnCodigo.toUpperCase();
                const isBusy = actionReservaId === res.id;

                return (
                  <article
                    key={res.id}
                    className={`bg-surface-container-lowest rounded-2xl border p-6 ambient-shadow space-y-5 transition-all ${
                      isHighlighted
                        ? 'border-secondary ring-2 ring-secondary/30'
                        : 'border-outline-variant/40'
                    }`}
                  >
                    {/* Cabecera de la reserva */}
                    <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-outline-variant/30">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="text-xs uppercase tracking-[0.18em] font-bold text-secondary">
                            {res.codigo}
                          </span>
                          <span
                            className={`px-3 py-0.5 rounded-full text-[10px] uppercase tracking-[0.14em] font-semibold ${statusMeta.className}`}
                          >
                            {statusMeta.label}
                          </span>
                        </div>
                        <h3 className="font-serif text-2xl text-primary">
                          {res.habitacionTipo}
                          {res.habitacionNombre
                            ? ` · ${res.habitacionNombre}`
                            : ''}
                        </h3>
                        <p className="text-xs text-on-surface-variant">
                          Registrada el {formatDateTime(res.createdAt)}
                        </p>
                      </div>

                      {/* Destaque de Piso y Número de Habitación */}
                      <div className="flex items-center gap-2.5 bg-brand-charcoal text-white px-4 py-2.5 rounded-xl border border-brand-gold/40">
                        <div className="text-center pr-3 border-r border-white/15">
                          <span className="block text-[9px] uppercase tracking-wider text-stone-300">
                            Piso
                          </span>
                          <span className="font-serif text-xl font-semibold leading-none">
                            {res.habitacionPiso}
                          </span>
                        </div>
                        <div className="text-center pl-1">
                          <span className="block text-[9px] uppercase tracking-wider text-stone-300">
                            Habitación
                          </span>
                          <span className="font-serif text-xl font-semibold text-brand-gold leading-none">
                            N° {res.habitacionNumero}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Datos de fechas, huéspedes y montos */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs sm:text-sm">
                      <div className="bg-surface-container-low/60 rounded-xl p-3.5 space-y-1">
                        <span className="text-[10px] uppercase tracking-wider font-semibold text-on-surface-variant flex items-center gap-1.5">
                          <CalendarDays className="w-3.5 h-3.5 text-secondary" />
                          Estadía
                        </span>
                        <p className="font-semibold text-on-surface">
                          {formatReadableDate(res.fechaIngreso)} →{' '}
                          {formatReadableDate(res.fechaEgreso)}
                        </p>
                        <p className="text-xs text-on-surface-variant">
                          {res.noches} {res.noches === 1 ? 'noche' : 'noches'} ·{' '}
                          {res.cantHuespedes}{' '}
                          {res.cantHuespedes === 1 ? 'persona' : 'personas'}
                        </p>
                      </div>

                      <div className="bg-surface-container-low/60 rounded-xl p-3.5 space-y-1">
                        <span className="text-[10px] uppercase tracking-wider font-semibold text-on-surface-variant">
                          Total de Reserva
                        </span>
                        <p className="font-serif text-xl font-semibold text-primary">
                          {formatARS(res.total)}
                        </p>
                        <p className="text-xs text-on-surface-variant">
                          Alojamiento: {formatARS(res.totalHabitacion)}
                        </p>
                      </div>

                      <div className="bg-surface-container-low/60 rounded-xl p-3.5 space-y-1">
                        <span className="text-[10px] uppercase tracking-wider font-semibold text-on-surface-variant">
                          Estado de Pago
                        </span>
                        <p className="font-semibold text-secondary">
                          Abonado: {formatARS(res.totalAbonado)}
                        </p>
                        <p className="text-xs text-on-surface-variant">
                          {res.saldoPendiente > 0
                            ? `Saldo pendiente: ${formatARS(res.saldoPendiente)}`
                            : 'Totalmente abonada'}
                        </p>
                      </div>
                    </div>

                    {/* Servicios contratados */}
                    {res.servicios.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-[10px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant">
                          Servicios incluidos
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {res.servicios.map((srv) => (
                            <span
                              key={srv.id}
                              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-low border border-outline-variant/40 text-xs text-on-surface"
                            >
                              <Sparkles className="w-3 h-3 text-secondary" />
                              <span>{srv.nombre}</span>
                              <span className="text-on-surface-variant">
                                ({srv.cantidad}{' '}
                                {srv.cantidad === 1 ? 'día' : 'días'} ·{' '}
                                {formatARS(srv.subtotal)})
                              </span>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Acciones solo para reservas en estado pendiente */}
                    {res.estado === 'pendiente' && (
                      <div className="pt-4 border-t border-outline-variant/30 flex flex-wrap items-center justify-between gap-3">
                        <p className="text-xs text-on-surface-variant">
                          Puede abonarla en efectivo en recepción o completarla
                          ahora online con Mercado Pago.
                        </p>

                        <div className="flex flex-wrap items-center gap-2.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handlePayPendingWithMP(res)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary text-on-primary hover:bg-secondary text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
                          >
                            {isBusy && confirmCancelId !== res.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Wallet className="w-3.5 h-3.5" />
                            )}
                            <span>Pagar con Mercado Pago</span>
                          </button>

                          {confirmCancelId === res.id ? (
                            <div className="inline-flex items-center gap-2 bg-error-container/50 border border-error/30 rounded-full px-3 py-1.5 text-xs">
                              <span className="font-medium text-on-error-container">
                                ¿Cancelar?
                              </span>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  handleCancelPendingReservation(res)
                                }
                                className="font-bold text-error hover:underline cursor-pointer disabled:opacity-50"
                              >
                                {isBusy ? 'Cancelando...' : 'Sí'}
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setConfirmCancelId(null)}
                                className="font-medium text-on-surface-variant hover:text-on-surface cursor-pointer"
                              >
                                No
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmCancelId(res.id)}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-error/40 text-error hover:bg-error-container/40 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Cancelar reserva</span>
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* ================================================================= */}
      {/* MODAL DE RESERVA (3 PASOS: RESULTADOS -> PAGO -> COMPROBANTE/MP)  */}
      {/* ================================================================= */}
      {modalState && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-charcoal/65 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) handleCloseModal();
          }}
        >
          <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-surface-container-lowest rounded-2xl border border-brand-sand shadow-2xl ambient-shadow">
            {/* Cabecera del Modal */}
            <div className="sticky top-0 z-10 bg-surface-container-lowest/95 backdrop-blur-md px-6 pt-6 pb-4 border-b border-brand-sand/50 flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] font-semibold text-secondary mb-1">
                  {modalState.step === 'results' &&
                    'Disponibilidad en Tiempo Real'}
                  {modalState.step === 'payment' && 'Confirmación y Pago'}
                  {modalState.step === 'confirmed' && 'Reserva Registrada'}
                  {modalState.step === 'mp-redirect' &&
                    'Mercado Pago · Checkout Pro'}
                </p>
                <h2
                  id="booking-modal-title"
                  className="font-serif text-2xl sm:text-3xl text-on-surface"
                >
                  {modalState.step === 'results' && 'Opciones para su Estadía'}
                  {modalState.step === 'payment' &&
                    'Seleccione el Método de Pago'}
                  {modalState.step === 'confirmed' && 'Comprobante de Reserva'}
                  {modalState.step === 'mp-redirect' &&
                    'Redirigiendo a Mercado Pago'}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => handleCloseModal()}
                disabled={processingBooking}
                aria-label="Cerrar modal de reserva"
                className="w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors cursor-pointer disabled:opacity-40 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Paso 1: Resultados y Recomendaciones */}
              {modalState.step === 'results' && (
                <>
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3 rounded-xl bg-surface-container-low/80 border border-brand-sand/50 text-xs text-on-surface-variant">
                    <span className="inline-flex items-center gap-1.5 font-medium text-on-surface">
                      <CalendarDays className="w-3.5 h-3.5 text-secondary" />
                      {formatReadableDate(modalState.checkIn)} →{' '}
                      {formatReadableDate(modalState.checkOut)} (
                      {modalState.nights}{' '}
                      {modalState.nights === 1 ? 'noche' : 'noches'})
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-medium text-on-surface">
                      <Users className="w-3.5 h-3.5 text-secondary" />
                      {modalState.guestCount}{' '}
                      {modalState.guestCount === 1 ? 'persona' : 'personas'}
                    </span>
                    {modalState.services.length > 0 && (
                      <span className="inline-flex items-center gap-1.5 font-medium text-secondary">
                        <Sparkles className="w-3.5 h-3.5" />
                        {modalState.services.length}{' '}
                        {modalState.services.length === 1
                          ? 'servicio incluido'
                          : 'servicios incluidos'}
                      </span>
                    )}
                  </div>

                  {/* Parte 1: Consulta Principal */}
                  <div className="space-y-3">
                    <p className="text-[11px] uppercase tracking-[0.16em] font-semibold text-secondary">
                      Resultado de su consulta principal
                    </p>

                    {modalState.principal ? (
                      (() => {
                        const opt = modalState.principal;
                        const cat = getRoomCategoryByDbTipo(opt.tipo);
                        const { dailyCombined, grandTotal } =
                          computeCombinedTotals(
                            opt,
                            modalState.nights,
                            modalState.dailyServicesTotal
                          );

                        return (
                          <div className="rounded-2xl bg-brand-charcoal text-white p-5 border border-brand-gold/40 shadow-md space-y-4">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div className="space-y-1">
                                <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.18em] font-semibold text-brand-gold">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Habitación disponible
                                </span>
                                <h3 className="font-serif text-2xl sm:text-3xl text-white">
                                  {cat?.name || opt.tipo}
                                </h3>
                                <p className="text-xs text-stone-300">
                                  Piso {opt.habitacionPiso} · Habitación{' '}
                                  {opt.habitacionNumero} · Hasta{' '}
                                  {opt.capacidadMaxima} personas (
                                  {opt.cantidadDisponible}{' '}
                                  {opt.cantidadDisponible === 1
                                    ? 'unidad libre'
                                    : 'unidades libres'}
                                  )
                                </p>
                              </div>
                              <div className="text-left sm:text-right">
                                <p className="text-[11px] text-stone-300">
                                  {formatARS(dailyCombined)} / noche
                                </p>
                                <p className="font-serif text-2xl font-semibold text-brand-gold">
                                  {formatARS(grandTotal)}
                                </p>
                                <p className="text-[10px] text-stone-400">
                                  Total por {modalState.nights}{' '}
                                  {modalState.nights === 1 ? 'noche' : 'noches'}
                                </p>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleChooseOption(opt)}
                              className="w-full py-3 px-6 rounded-full bg-brand-gold hover:bg-white text-brand-charcoal text-xs uppercase tracking-[0.18em] font-semibold transition-colors cursor-pointer flex items-center justify-center gap-2"
                            >
                              <span>Continuar con la reserva</span>
                              <ArrowRight
                                className="w-4 h-4"
                                aria-hidden="true"
                              />
                            </button>
                          </div>
                        );
                      })()
                    ) : (
                      <div className="rounded-2xl bg-error-container/50 border border-error/25 p-5 text-on-error-container space-y-1.5">
                        <p className="text-sm font-semibold flex items-center gap-2">
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          Sin disponibilidad en{' '}
                          {getRoomCategoryByDbTipo(modalState.requestedTipo)
                            ?.name || modalState.requestedTipo}
                        </p>
                        <p className="text-xs leading-relaxed opacity-90">
                          No hallamos habitaciones libres de esa categoría que
                          admitan {modalState.guestCount}{' '}
                          {modalState.guestCount === 1
                            ? 'persona'
                            : 'personas'}{' '}
                          entre el {formatReadableDate(modalState.checkIn)} y el{' '}
                          {formatReadableDate(modalState.checkOut)}.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Parte 2: Recomendaciones de otros tipos compatibles */}
                  <div className="space-y-3 pt-2 border-t border-brand-sand/50">
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.16em] font-semibold text-secondary">
                        Recomendaciones alternativas
                      </p>
                      <p className="text-xs text-on-surface-variant mt-0.5">
                        {modalState.recomendaciones.length > 0
                          ? 'También contamos con estos otros tipos de habitaciones libres que cumplen con sus fechas y cantidad de personas:'
                          : 'No hay otros tipos de habitaciones disponibles para estas fechas y capacidad.'}
                      </p>
                    </div>

                    {modalState.recomendaciones.length > 0 && (
                      <div className="space-y-3">
                        {modalState.recomendaciones.map((opt) => {
                          const cat = getRoomCategoryByDbTipo(opt.tipo);
                          const displayName = cat?.name || opt.tipo;
                          const { dailyCombined, grandTotal } =
                            computeCombinedTotals(
                              opt,
                              modalState.nights,
                              modalState.dailyServicesTotal
                            );

                          return (
                            <div
                              key={opt.tipo}
                              className="rounded-xl bg-surface-container-low/70 border border-brand-sand/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                            >
                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <BedDouble className="w-4 h-4 text-secondary shrink-0" />
                                  <h4 className="font-serif text-xl font-semibold text-on-surface">
                                    {displayName}
                                  </h4>
                                  <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-surface-container-lowest border border-brand-sand/60 text-on-surface-variant font-semibold">
                                    Hasta {opt.capacidadMaxima} pers.
                                  </span>
                                </div>
                                <p className="text-xs text-on-surface-variant">
                                  Piso {opt.habitacionPiso} · Hab.{' '}
                                  {opt.habitacionNumero} ·{' '}
                                  {formatARS(dailyCombined)} / noche · Total:{' '}
                                  <strong className="text-on-surface">
                                    {formatARS(grandTotal)}
                                  </strong>
                                </p>
                              </div>

                              <button
                                type="button"
                                onClick={() => handleChooseOption(opt)}
                                className="shrink-0 py-2.5 px-4 rounded-full border border-primary text-primary hover:bg-primary hover:text-on-primary text-[11px] uppercase tracking-[0.12em] font-semibold transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
                              >
                                <span>Continuar con {displayName}</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* Paso 2: Selección de Método de Pago */}
              {modalState.step === 'payment' && modalState.chosenOption && (
                (() => {
                  const opt = modalState.chosenOption;
                  const cat = getRoomCategoryByDbTipo(opt.tipo);
                  const { grandTotal } = computeCombinedTotals(
                    opt,
                    modalState.nights,
                    modalState.dailyServicesTotal
                  );

                  return (
                    <div className="space-y-6">
                      <button
                        type="button"
                        disabled={processingBooking}
                        onClick={() => {
                          setModalError('');
                          setModalState((prev) =>
                            prev ? { ...prev, step: 'results' } : null
                          );
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-secondary hover:text-on-surface transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Cambiar tipo de habitación</span>
                      </button>

                      {/* Desglose de costos */}
                      <div className="rounded-2xl bg-surface-container-low/75 border border-brand-sand/60 p-5 space-y-3 text-xs sm:text-sm">
                        <div className="flex items-start justify-between gap-3 pb-3 border-b border-brand-sand/50">
                          <div>
                            <p className="font-serif text-xl font-semibold text-on-surface">
                              {cat?.name || opt.tipo}
                            </p>
                            <p className="text-xs text-on-surface-variant mt-0.5">
                              Piso {opt.habitacionPiso} · Habitación{' '}
                              {opt.habitacionNumero} ·{' '}
                              {formatReadableDate(modalState.checkIn)} →{' '}
                              {formatReadableDate(modalState.checkOut)} (
                              {modalState.nights}{' '}
                              {modalState.nights === 1 ? 'noche' : 'noches'})
                            </p>
                          </div>
                          <span className="text-xs font-semibold text-secondary shrink-0">
                            {modalState.guestCount}{' '}
                            {modalState.guestCount === 1
                              ? 'persona'
                              : 'personas'}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-on-surface-variant">
                            Alojamiento ({formatARS(opt.precioNoche)} ×{' '}
                            {modalState.nights}{' '}
                            {modalState.nights === 1 ? 'noche' : 'noches'})
                          </span>
                          <span className="font-semibold text-on-surface">
                            {formatARS(opt.totalHabitacion)}
                          </span>
                        </div>

                        {modalState.services.map((srv) => (
                          <div
                            key={srv.id}
                            className="flex items-center justify-between gap-2"
                          >
                            <span className="text-on-surface-variant">
                              {srv.nombre} ({formatARS(srv.precio)} ×{' '}
                              {modalState.nights}{' '}
                              {modalState.nights === 1 ? 'día' : 'días'})
                            </span>
                            <span className="font-semibold text-on-surface">
                              {formatARS(srv.precio * modalState.nights)}
                            </span>
                          </div>
                        ))}

                        <div className="pt-3 border-t border-brand-sand/60 flex items-center justify-between gap-2">
                          <span className="text-xs uppercase tracking-[0.14em] font-bold text-on-surface">
                            Total de la reserva
                          </span>
                          <span className="font-serif text-2xl font-semibold text-primary">
                            {formatARS(grandTotal)}
                          </span>
                        </div>
                      </div>

                      {/* Selector Efectivo o Mercado Pago */}
                      <div className="space-y-3">
                        <p className="text-[11px] uppercase tracking-[0.16em] font-semibold text-on-surface-variant">
                          ¿Cómo desea abonar su reserva?
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <button
                            type="button"
                            disabled={processingBooking}
                            onClick={() => setPaymentMethod('efectivo')}
                            className={`text-left p-4 rounded-2xl border-2 transition-all cursor-pointer space-y-2 ${
                              paymentMethod === 'efectivo'
                                ? 'border-secondary bg-secondary-fixed/30 shadow-sm'
                                : 'border-brand-sand/60 bg-surface-container-lowest hover:border-secondary/50'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center text-secondary">
                                <Banknote className="w-5 h-5" />
                              </span>
                              <span
                                className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                                  paymentMethod === 'efectivo'
                                    ? 'border-secondary bg-secondary'
                                    : 'border-outline'
                                }`}
                              />
                            </div>
                            <p className="font-serif text-xl font-semibold text-on-surface">
                              Efectivo
                            </p>
                            <p className="text-xs text-on-surface-variant leading-relaxed">
                              La reserva queda en estado{' '}
                              <strong>Pendiente</strong> para abonar en
                              recepción. El operador confirmará el pago al
                              recibirlo.
                            </p>
                          </button>

                          <button
                            type="button"
                            disabled={processingBooking}
                            onClick={() => setPaymentMethod('mercadopago')}
                            className={`text-left p-4 rounded-2xl border-2 transition-all cursor-pointer space-y-2 ${
                              paymentMethod === 'mercadopago'
                                ? 'border-secondary bg-secondary-fixed/30 shadow-sm'
                                : 'border-brand-sand/60 bg-surface-container-lowest hover:border-secondary/50'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center text-secondary">
                                <Wallet className="w-5 h-5" />
                              </span>
                              <span
                                className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                                  paymentMethod === 'mercadopago'
                                    ? 'border-secondary bg-secondary'
                                    : 'border-outline'
                                }`}
                              />
                            </div>
                            <p className="font-serif text-xl font-semibold text-on-surface">
                              Mercado Pago
                            </p>
                            <p className="text-xs text-on-surface-variant leading-relaxed">
                              Será redirigido al portal seguro de{' '}
                              <strong>Mercado Pago (Checkout Pro)</strong>. Al
                              finalizar, podrá regresar con el botón{' '}
                              <em>&ldquo;Volver al sitio&rdquo;</em>.
                            </p>
                          </button>
                        </div>
                      </div>

                      {modalError && (
                        <div
                          role="alert"
                          className="p-3.5 rounded-xl bg-error-container/70 text-on-error-container border border-error/30 text-xs flex items-start gap-2.5"
                        >
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>{modalError}</span>
                        </div>
                      )}

                      <div className="pt-2 flex flex-col sm:flex-row gap-3">
                        <button
                          type="button"
                          disabled={processingBooking}
                          onClick={() => handleCloseModal()}
                          className="sm:w-1/3 py-3 px-5 rounded-full border border-brand-sand text-xs uppercase tracking-[0.14em] font-semibold text-on-surface hover:bg-surface-container-low transition-colors cursor-pointer disabled:opacity-50"
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          disabled={processingBooking}
                          onClick={handleConfirmPaymentMethod}
                          className="sm:flex-1 py-3 px-6 rounded-full bg-primary text-on-primary hover:bg-secondary text-xs uppercase tracking-[0.16em] font-semibold transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
                        >
                          {processingBooking ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              <span>
                                {paymentMethod === 'mercadopago'
                                  ? 'Preparando Mercado Pago...'
                                  : 'Registrando reserva...'}
                              </span>
                            </>
                          ) : (
                            <>
                              <span>
                                {paymentMethod === 'mercadopago'
                                  ? 'Ir a pagar en Mercado Pago'
                                  : 'Confirmar reserva en Efectivo'}
                              </span>
                              <ArrowRight className="w-4 h-4" />
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })()
              )}

              {/* Paso 3A: Comprobante Efectivo */}
              {modalState.step === 'confirmed' &&
                modalState.createdReservation && (
                  <div className="space-y-5">
                    <div className="rounded-2xl bg-brand-charcoal text-white p-5 border border-brand-gold/40 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] uppercase tracking-[0.2em] font-semibold text-brand-gold">
                          Código de Reserva:{' '}
                          {modalState.createdReservation.codigo}
                        </span>
                        <span className="text-[10px] uppercase tracking-wider font-semibold px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-200 border border-amber-300/30">
                          Pendiente de pago
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="bg-white/10 rounded-xl p-3 border border-white/10">
                          <span className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-stone-300 mb-1">
                            <Building2 className="w-3.5 h-3.5 text-brand-gold" />
                            Piso
                          </span>
                          <p className="font-serif text-2xl font-semibold text-white">
                            Piso {modalState.createdReservation.habitacionPiso}
                          </p>
                        </div>

                        <div className="bg-white/10 rounded-xl p-3 border border-white/10">
                          <span className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-stone-300 mb-1">
                            <DoorClosed className="w-3.5 h-3.5 text-brand-gold" />
                            Habitación N°
                          </span>
                          <p className="font-serif text-2xl font-semibold text-brand-gold">
                            {modalState.createdReservation.habitacionNumero}
                          </p>
                        </div>
                      </div>
                    </div>

                    {modalState.mpFallbackError ? (
                      <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs leading-relaxed space-y-1">
                        <p className="font-semibold">
                          Reserva registrada como Pendiente · Aviso sobre
                          Mercado Pago
                        </p>
                        <p>{modalState.mpFallbackError}</p>
                      </div>
                    ) : (
                      <div className="p-4 rounded-xl bg-secondary-fixed/40 border border-brand-gold/40 text-on-secondary-fixed text-xs sm:text-sm leading-relaxed">
                        Su reserva quedó registrada en estado{' '}
                        <strong>Pendiente</strong>. Presente el código{' '}
                        <strong>{modalState.createdReservation.codigo}</strong>{' '}
                        en recepción para abonar en efectivo; el operador
                        confirmará el pago en el sistema.
                      </div>
                    )}

                    <div className="rounded-xl bg-surface-container-low/70 border border-brand-sand/50 p-4 space-y-2.5 text-xs sm:text-sm">
                      <div className="flex justify-between gap-2">
                        <span className="text-on-surface-variant">
                          Categoría
                        </span>
                        <span className="font-semibold text-on-surface">
                          {modalState.createdReservation.habitacionTipo}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-on-surface-variant">Fechas</span>
                        <span className="font-semibold text-on-surface">
                          {formatReadableDate(
                            modalState.createdReservation.fechaIngreso
                          )}{' '}
                          →{' '}
                          {formatReadableDate(
                            modalState.createdReservation.fechaEgreso
                          )}{' '}
                          ({modalState.createdReservation.noches}{' '}
                          {modalState.createdReservation.noches === 1
                            ? 'noche'
                            : 'noches'}
                          )
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-on-surface-variant">
                          Alojamiento
                        </span>
                        <span className="font-semibold text-on-surface">
                          {formatARS(
                            modalState.createdReservation.totalHabitacion
                          )}
                        </span>
                      </div>
                      {modalState.createdReservation.servicios.map((srv) => (
                        <div
                          key={srv.id || srv.nombre}
                          className="flex justify-between gap-2"
                        >
                          <span className="text-on-surface-variant">
                            {srv.nombre} ({srv.cantidad}{' '}
                            {srv.cantidad === 1 ? 'día' : 'días'})
                          </span>
                          <span className="font-semibold text-on-surface">
                            {formatARS(srv.subtotal)}
                          </span>
                        </div>
                      ))}
                      <div className="pt-2.5 border-t border-brand-sand/50 flex justify-between gap-2">
                        <span className="font-bold text-on-surface">
                          Total a abonar
                        </span>
                        <span className="font-serif text-xl font-semibold text-primary">
                          {formatARS(modalState.createdReservation.total)}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3">
                      <button
                        type="button"
                        onClick={() => handleCloseModal()}
                        className="flex-1 py-3 px-6 rounded-full border border-brand-sand text-xs uppercase tracking-[0.16em] font-semibold text-on-surface hover:bg-surface-container-low transition-colors cursor-pointer"
                      >
                        Finalizar
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleCloseModal({ goToMyReservations: true })
                        }
                        className="flex-1 py-3 px-6 rounded-full bg-primary text-on-primary hover:bg-secondary text-xs uppercase tracking-[0.16em] font-semibold transition-colors cursor-pointer"
                      >
                        Ver mis reservas
                      </button>
                    </div>
                  </div>
                )}

              {/* Paso 3B: Aviso de Redirección a Mercado Pago */}
              {modalState.step === 'mp-redirect' &&
                modalState.createdReservation && (
                  <div className="py-6 text-center space-y-5">
                    <div className="w-14 h-14 rounded-full bg-secondary-fixed/60 text-secondary flex items-center justify-center mx-auto">
                      <Loader2 className="w-7 h-7 animate-spin" />
                    </div>
                    <div className="space-y-2 max-w-md mx-auto">
                      <h3 className="font-serif text-2xl text-on-surface">
                        Dirigiéndolo a Mercado Pago...
                      </h3>
                      <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
                        Su reserva{' '}
                        <strong>{modalState.createdReservation.codigo}</strong>{' '}
                        por{' '}
                        <strong>
                          {formatARS(modalState.createdReservation.total)}
                        </strong>{' '}
                        ya fue registrada. En instantes abrirá el portal seguro
                        de <strong>Mercado Pago</strong> para completar el pago.
                      </p>
                    </div>
                    {modalState.checkoutUrl && (
                      <a
                        href={modalState.checkoutUrl}
                        className="inline-flex items-center gap-2 py-3 px-6 rounded-full bg-primary text-on-primary hover:bg-secondary text-xs uppercase tracking-[0.16em] font-semibold transition-colors"
                      >
                        <span>Ir a Mercado Pago ahora</span>
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ReservaHabitacion;
