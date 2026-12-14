import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Inbox,
  Loader2,
  Lock,
  MailCheck,
  MessageSquareReply,
  RefreshCw,
  Send,
  Ticket,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/useAuth';
import {
  enviarConsultaUsuario,
  fetchMisConsultas,
  fetchMisReservasResumen,
} from '../../services/usuarioService';

const CONSULTA_ESTADO_META = {
  pendiente: {
    label: 'Sin responder',
    badge: 'bg-secondary-fixed text-on-secondary-fixed',
  },
  respondida: {
    label: 'Respondida',
    badge: 'bg-primary text-on-primary',
  },
  urgente: {
    label: 'Urgente',
    badge: 'bg-error-container text-on-error-container',
  },
};

function formatShortDate(iso) {
  if (!iso) return '';
  const [y, m, d] = String(iso).split('-').map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString('es-AR', {
    day: '2-digit',
    month: 'short',
  });
}

function formatFullDateTime(iso) {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('es-AR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function ConsultaEmail() {
  const { user, perfil } = useAuth();

  // Switch de modo: 'nueva' | 'mis-consultas'
  const [activeView, setActiveView] = useState('nueva');

  // Formulario de nueva consulta
  const [reservas, setReservas] = useState([]);
  const [reservaId, setReservaId] = useState('');
  const [asunto, setAsunto] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // Historial "Ver mis consultas"
  const [misConsultas, setMisConsultas] = useState([]);
  const [loadingConsultas, setLoadingConsultas] = useState(true);
  const [consultasError, setConsultasError] = useState('');
  const [consultasRefreshTick, setConsultasRefreshTick] = useState(0);

  const nombre = perfil?.nombre || '';
  const apellido = perfil?.apellido || '';
  const email = perfil?.email || user?.email || '';
  const nombreCompleto = `${nombre} ${apellido}`.trim() || email;

  useEffect(() => {
    if (!user?.id) return undefined;
    let cancelled = false;

    fetchMisReservasResumen(user.id)
      .then((rows) => {
        if (!cancelled) setReservas(rows);
      })
      .catch(() => {
        // Si falla la lista opcional de reservas, el formulario igual funciona
      });

    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id) return undefined;
    let cancelled = false;

    async function loadMyInquiries() {
      await Promise.resolve();
      if (cancelled) return;
      setLoadingConsultas(true);
      setConsultasError('');
      try {
        const rows = await fetchMisConsultas(user.id);
        if (!cancelled) setMisConsultas(rows);
      } catch (err) {
        if (!cancelled) {
          setConsultasError(
            err instanceof Error
              ? err.message
              : 'No pudimos cargar el historial de sus consultas.'
          );
        }
      } finally {
        if (!cancelled) setLoadingConsultas(false);
      }
    }

    loadMyInquiries();
    return () => {
      cancelled = true;
    };
  }, [user?.id, consultasRefreshTick]);

  const clearFieldError = (field) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    if (feedback?.type === 'error') {
      setFeedback(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errors = {};

    if (!asunto.trim()) {
      errors.asunto = 'Ingrese un asunto para su consulta.';
    } else if (asunto.trim().length < 3) {
      errors.asunto = 'El asunto debe tener al menos 3 caracteres.';
    }

    if (!mensaje.trim()) {
      errors.mensaje = 'Escriba el detalle de su consulta.';
    } else if (mensaje.trim().length < 10) {
      errors.mensaje =
        'Por favor brinde un poco más de detalle (mínimo 10 caracteres).';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFeedback(null);
      return;
    }

    setSending(true);
    setFieldErrors({});
    setFeedback(null);

    try {
      await enviarConsultaUsuario({
        userId: user?.id,
        reservaId: reservaId || null,
        nombre: nombreCompleto,
        email,
        asunto,
        mensaje,
      });

      setAsunto('');
      setMensaje('');
      setReservaId('');
      setConsultasRefreshTick((prev) => prev + 1);
      setFeedback({
        type: 'success',
        message:
          'Su consulta ha sido registrada y enviada al equipo de Hotel Mortadela. Cuando le respondan, recibirá una notificación en su correo y podrá leerla en "Ver mis consultas".',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'No pudimos enviar su consulta. Intente nuevamente.',
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-[960px] mx-auto space-y-8">
      {/* Cabecera + Switch Nueva Consulta / Ver mis consultas */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div className="space-y-2">
          <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary">
            PORTAL DE HUÉSPEDES · HAUTE HOSPITALITY
          </p>
          <h1 className="font-serif text-3xl md:text-4xl font-normal text-primary tracking-tight">
            {activeView === 'nueva' ? 'Consulta por email' : 'Mis Consultas'}
          </h1>
          <p className="text-sm md:text-base text-on-surface-variant max-w-2xl leading-relaxed">
            {activeView === 'nueva'
              ? 'Comuníquese directamente con nuestro equipo de conserjería y atención personalizada. Responderemos a su solicitud con la discreción y prontitud que distinguen su estancia.'
              : 'Consulte el estado de cada mensaje enviado a Hotel Mortadela y lea las respuestas registradas por nuestro equipo de recepción.'}
          </p>
        </div>

        {/* Switch estilizado */}
        <div
          role="tablist"
          aria-label="Modo de sección de consultas"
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
            <Send className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Nueva Consulta</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeView === 'mis-consultas'}
            onClick={() => {
              setActiveView('mis-consultas');
              setConsultasRefreshTick((prev) => prev + 1);
            }}
            className={`px-5 py-2.5 rounded-full text-xs font-semibold transition-all duration-200 cursor-pointer flex items-center gap-2 ${
              activeView === 'mis-consultas'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <Inbox className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Ver mis consultas</span>
            {misConsultas.length > 0 && (
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  activeView === 'mis-consultas'
                    ? 'bg-white/20 text-white'
                    : 'bg-secondary-fixed text-on-secondary-fixed'
                }`}
              >
                {misConsultas.length}
              </span>
            )}
          </button>
        </div>
      </section>

      {/* ================================================================= */}
      {/* VISTA 1: NUEVA CONSULTA                                           */}
      {/* ================================================================= */}
      {activeView === 'nueva' ? (
        <section className="bg-surface-container-lowest rounded-2xl p-6 md:p-10 ambient-shadow border border-outline-variant/40">
          <form noValidate onSubmit={handleSubmit} className="space-y-6">
            {/* Fila 1: Nombre y Apellido (Bloqueados) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label
                  htmlFor="user-inquiry-nombre"
                  className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-2"
                >
                  Nombre
                </label>
                <div className="relative">
                  <input
                    id="user-inquiry-nombre"
                    type="text"
                    value={nombre}
                    readOnly
                    disabled
                    className="w-full bg-surface-container-low/80 text-on-surface-variant text-sm px-4 pr-10 py-3 rounded-t-lg border-b border-outline-variant/60 cursor-not-allowed select-none"
                  />
                  <Lock
                    className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-outline"
                    aria-hidden="true"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="user-inquiry-apellido"
                  className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-2"
                >
                  Apellido
                </label>
                <div className="relative">
                  <input
                    id="user-inquiry-apellido"
                    type="text"
                    value={apellido}
                    readOnly
                    disabled
                    className="w-full bg-surface-container-low/80 text-on-surface-variant text-sm px-4 pr-10 py-3 rounded-t-lg border-b border-outline-variant/60 cursor-not-allowed select-none"
                  />
                  <Lock
                    className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-outline"
                    aria-hidden="true"
                  />
                </div>
              </div>
            </div>

            {/* Fila 2: Correo Electrónico (Bloqueado) */}
            <div>
              <label
                htmlFor="user-inquiry-email"
                className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-2"
              >
                Correo Electrónico
              </label>
              <div className="relative">
                <input
                  id="user-inquiry-email"
                  type="email"
                  value={email}
                  readOnly
                  disabled
                  className="w-full bg-surface-container-low/80 text-on-surface-variant text-sm px-4 pr-10 py-3 rounded-t-lg border-b border-outline-variant/60 cursor-not-allowed select-none"
                />
                <Lock
                  className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-outline"
                  aria-hidden="true"
                />
              </div>
            </div>

            {/* Reserva asociada (opcional) */}
            {reservas.length > 0 && (
              <div>
                <label
                  htmlFor="user-inquiry-reserva"
                  className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-2"
                >
                  Reserva asociada{' '}
                  <span className="normal-case font-normal text-outline">
                    (opcional)
                  </span>
                </label>
                <select
                  id="user-inquiry-reserva"
                  value={reservaId}
                  onChange={(e) => setReservaId(e.target.value)}
                  className="w-full bg-surface-container-low/40 focus:bg-surface-container-low/70 text-on-surface text-sm px-4 py-3 rounded-t-lg border-0 border-b border-outline-variant focus:border-secondary focus:outline-none transition-colors cursor-pointer"
                >
                  <option value="">
                    Sin reserva asociada (consulta general)
                  </option>
                  {reservas.map((res) => (
                    <option key={res.id} value={res.id}>
                      {res.codigo} · Hab. {res.habitacionNumero} (
                      {formatShortDate(res.fechaIngreso)} →{' '}
                      {formatShortDate(res.fechaEgreso)})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Fila 3: Asunto */}
            <div>
              <label
                htmlFor="user-inquiry-asunto"
                className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-2"
              >
                Asunto
              </label>
              <input
                id="user-inquiry-asunto"
                type="text"
                value={asunto}
                onChange={(e) => {
                  setAsunto(e.target.value);
                  clearFieldError('asunto');
                }}
                placeholder="Ej. Solicitud de traslado privado o preferencias de suite"
                className={`w-full bg-surface-container-low/40 focus:bg-surface-container-low/70 text-on-surface placeholder:text-outline/70 text-sm px-4 py-3 rounded-t-lg border-0 border-b focus:outline-none transition-colors ${
                  fieldErrors.asunto
                    ? 'border-error'
                    : 'border-outline-variant focus:border-secondary'
                }`}
              />
              {fieldErrors.asunto && (
                <p className="mt-1.5 text-xs text-error font-medium">
                  {fieldErrors.asunto}
                </p>
              )}
            </div>

            {/* Fila 4: Mensaje */}
            <div>
              <label
                htmlFor="user-inquiry-mensaje"
                className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-2"
              >
                Mensaje
              </label>
              <textarea
                id="user-inquiry-mensaje"
                rows={6}
                value={mensaje}
                onChange={(e) => {
                  setMensaje(e.target.value);
                  clearFieldError('mensaje');
                }}
                placeholder="Escriba aquí los detalles de su consulta, requerimientos especiales o cualquier asistencia que necesite..."
                className={`w-full bg-surface-container-low/40 focus:bg-surface-container-low/70 text-on-surface placeholder:text-outline/70 text-sm px-4 py-3 rounded-t-lg border-0 border-b focus:outline-none transition-colors resize-y ${
                  fieldErrors.mensaje
                    ? 'border-error'
                    : 'border-outline-variant focus:border-secondary'
                }`}
              />
              {fieldErrors.mensaje && (
                <p className="mt-1.5 text-xs text-error font-medium">
                  {fieldErrors.mensaje}
                </p>
              )}
            </div>

            {/* Feedback */}
            {feedback && (
              <div
                role="status"
                className={`rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border ${
                  feedback.type === 'success'
                    ? 'bg-secondary-fixed/50 text-on-secondary-fixed border-brand-gold/40'
                    : 'bg-error-container/70 text-on-error-container border-error/30'
                }`}
              >
                <div className="flex items-start gap-3">
                  {feedback.type === 'success' ? (
                    <CheckCircle2 className="w-5 h-5 text-secondary shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  )}
                  <p className="text-xs sm:text-sm leading-relaxed">
                    {feedback.message}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                  {feedback.type === 'success' && (
                    <button
                      type="button"
                      onClick={() => setActiveView('mis-consultas')}
                      className="text-xs font-semibold text-primary underline underline-offset-4 hover:text-secondary transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Ver mis consultas
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setFeedback(null)}
                    aria-label="Cerrar aviso"
                    className="opacity-70 hover:opacity-100 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Botón Enviar */}
            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={sending}
                className="inline-flex items-center justify-center gap-2.5 bg-primary text-surface hover:bg-secondary transition-all duration-300 hover:-translate-y-0.5 rounded-full px-7 py-3 text-xs font-medium cursor-pointer shadow-sm disabled:opacity-60"
              >
                {sending ? (
                  <>
                    <Loader2
                      className="w-4 h-4 animate-spin"
                      aria-hidden="true"
                    />
                    <span>Enviando...</span>
                  </>
                ) : (
                  <>
                    <span>Enviar</span>
                    <Send className="w-4 h-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </form>
        </section>
      ) : (
        /* ================================================================= */
        /* VISTA 2: VER MIS CONSULTAS                                        */
        /* ================================================================= */
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-on-surface-variant">
              {loadingConsultas
                ? 'Sincronizando sus consultas...'
                : `${misConsultas.length} ${misConsultas.length === 1 ? 'consulta enviada' : 'consultas enviadas'}`}
            </p>
            <button
              type="button"
              disabled={loadingConsultas}
              onClick={() => setConsultasRefreshTick((prev) => prev + 1)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-surface-container-lowest border border-outline-variant/60 text-xs font-medium text-primary hover:border-secondary hover:text-secondary transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loadingConsultas ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Actualizar</span>
            </button>
          </div>

          {consultasError && (
            <div
              role="alert"
              className="p-4 rounded-2xl bg-error-container/70 text-on-error-container border border-error/30 flex items-center gap-2.5 text-xs sm:text-sm"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{consultasError}</span>
            </div>
          )}

          {loadingConsultas && misConsultas.length === 0 ? (
            <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-12 text-center space-y-3">
              <Loader2 className="w-6 h-6 animate-spin text-secondary mx-auto" />
              <p className="text-xs text-on-surface-variant">
                Cargando historial de consultas...
              </p>
            </div>
          ) : misConsultas.length === 0 ? (
            <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-10 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-surface-container-low text-secondary flex items-center justify-center mx-auto">
                <Inbox className="w-6 h-6" />
              </div>
              <div className="space-y-1 max-w-md mx-auto">
                <h2 className="font-serif text-2xl text-primary">
                  Todavía no envió ninguna consulta
                </h2>
                <p className="text-xs sm:text-sm text-on-surface-variant">
                  Desde aquí podrá seguir el estado de cada mensaje enviado a
                  conserjería y leer nuestras respuestas.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveView('nueva')}
                className="inline-flex items-center gap-2 rounded-full bg-primary text-on-primary hover:bg-secondary px-6 py-2.5 text-xs uppercase tracking-[0.14em] font-semibold transition-colors cursor-pointer"
              >
                <span>Escribir mi primera consulta</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {misConsultas.map((consulta) => {
                const statusMeta = CONSULTA_ESTADO_META[consulta.estado] || {
                  label: consulta.estado,
                  badge: 'bg-surface-container text-on-surface',
                };

                return (
                  <article
                    key={consulta.id}
                    className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-6 ambient-shadow space-y-5"
                  >
                    {/* Cabecera de la consulta */}
                    <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-outline-variant/30">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`px-3 py-0.5 rounded-full text-[10px] uppercase tracking-[0.14em] font-semibold ${statusMeta.badge}`}
                          >
                            {statusMeta.label}
                          </span>
                          {consulta.reservaCodigo && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-surface-container-low border border-outline-variant/40 text-[10px] uppercase tracking-wider font-semibold text-primary">
                              <Ticket className="w-3 h-3 text-secondary" />
                              Reserva {consulta.reservaCodigo}
                            </span>
                          )}
                        </div>
                        <h3 className="font-serif text-2xl text-primary">
                          {consulta.asunto}
                        </h3>
                      </div>

                      <span className="text-xs text-on-surface-variant shrink-0">
                        {formatFullDateTime(consulta.createdAt)}
                      </span>
                    </div>

                    {/* Mensaje original del huésped */}
                    <div className="space-y-1.5">
                      <p className="text-[10px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant">
                        Su mensaje
                      </p>
                      <div className="bg-surface-container-low/60 rounded-xl p-4 text-sm text-on-surface whitespace-pre-line leading-relaxed">
                        {consulta.mensaje}
                      </div>
                    </div>

                    {/* Respuesta(s) del hotel */}
                    {consulta.respuestas.length > 0 ? (
                      <div className="space-y-3">
                        <p className="text-[10px] uppercase tracking-[0.14em] font-semibold text-secondary flex items-center gap-1.5">
                          <MessageSquareReply className="w-3.5 h-3.5" />
                          <span>
                            {consulta.respuestas.length === 1
                              ? 'Respuesta de Hotel Mortadela'
                              : `Respuestas de Hotel Mortadela (${consulta.respuestas.length})`}
                          </span>
                        </p>

                        {consulta.respuestas.map((resp) => (
                          <div
                            key={resp.id}
                            className="rounded-xl bg-secondary-fixed/25 border border-brand-gold/40 border-l-4 border-l-secondary p-4 space-y-2.5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-on-surface-variant">
                              <span className="font-semibold text-primary">
                                Equipo de Recepción · Hotel Mortadela
                              </span>
                              <div className="flex flex-wrap items-center gap-2">
                                {resp.enviadoPorCorreo && (
                                  <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider font-semibold text-secondary bg-surface-container-lowest px-2.5 py-0.5 rounded-full border border-brand-gold/40">
                                    <MailCheck className="w-3 h-3" />
                                    Enviada a su correo
                                  </span>
                                )}
                                <span>{formatFullDateTime(resp.fechaEnvio)}</span>
                              </div>
                            </div>
                            <p className="text-sm text-on-surface whitespace-pre-line leading-relaxed">
                              {resp.mensaje}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-xl bg-surface-container-low/40 border border-dashed border-outline-variant/60 px-4 py-3 flex items-center gap-2.5 text-xs text-on-surface-variant">
                        <Clock className="w-4 h-4 text-secondary shrink-0" />
                        <span>
                          Su consulta está pendiente de respuesta. Cuando
                          nuestro equipo la responda, aparecerá aquí y también
                          recibirá una notificación en <strong>{email}</strong>.
                        </span>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default ConsultaEmail;
