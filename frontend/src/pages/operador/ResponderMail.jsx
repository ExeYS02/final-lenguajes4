import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  MailCheck,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Ticket,
  User,
} from 'lucide-react';
import {
  CONSULTA_FILTER_CHIPS,
  CONSULTA_STATUS_META,
  fetchConsultas,
  responderConsulta,
} from '../../services/consultasService';

const QUICK_TEMPLATES = {
  confirmacion:
    'Estimado/a huésped,\n\nEs un placer saludarle desde Hotel Mortadela. Confirmamos que su solicitud ha sido registrada y atendida por nuestro equipo de recepción.\n\nQuedamos a su entera disposición para cualquier detalle adicional.\n\nAtentamente,\nEquipo de Recepción — Hotel Mortadela',
  horarios:
    'Estimado/a huésped,\n\nLe informamos que nuestro horario habitual de check-in es a partir de las 15:00 h y el check-out hasta las 12:00 h. No obstante, haremos todo lo posible por priorizar la preparación de su suite.\n\nAtentamente,\nEquipo de Recepción — Hotel Mortadela',
  vip:
    'Estimado/a huésped,\n\nSerá un honor recibirle en Hotel Mortadela. Hemos coordinado personalmente sus preferencias con nuestro equipo de Concierge para garantizar una estancia inolvidable.\n\nAtentamente,\nEquipo de Recepción — Hotel Mortadela',
};

function getStatusMeta(estado) {
  return (
    CONSULTA_STATUS_META[estado] ?? {
      label: estado ?? 'Pendiente',
      badge: 'bg-surface-container text-on-surface-variant',
    }
  );
}

function formatShortDate(iso) {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('es-AR', {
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

function formatOperatorName(perfiles) {
  if (!perfiles) return 'Equipo de Recepción';
  const full = `${perfiles.nombre ?? ''} ${perfiles.apellido ?? ''}`.trim();
  return full || 'Equipo de Recepción';
}

function ResponderMail() {
  const [emails, setEmails] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [templateKey, setTemplateKey] = useState('');
  const [replyText, setReplyText] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sentToast, setSentToast] = useState(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const requestIdRef = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Consultar mensajes desde Supabase con filtros
  useEffect(() => {
    let cancelled = false;
    const currentRequestId = ++requestIdRef.current;

    async function run() {
      await Promise.resolve();
      if (cancelled) return;

      setLoading(true);
      setError('');

      try {
        const data = await fetchConsultas({
          estado: activeFilter,
          busqueda: debouncedSearch,
        });

        if (cancelled || currentRequestId !== requestIdRef.current) return;

        setEmails(data);
        setSelectedId((prev) => {
          if (prev && data.some((m) => m.id === prev)) return prev;
          return data[0]?.id ?? null;
        });
      } catch (err) {
        if (cancelled || currentRequestId !== requestIdRef.current) return;
        setError(
          err instanceof Error
            ? err.message
            : 'No se pudieron consultar los mensajes en la base de datos.'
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
  }, [activeFilter, debouncedSearch, refreshTick]);

  const selectedEmail =
    emails.find((m) => m.id === selectedId) || emails[0] || null;

  const handleSelectEmail = (id) => {
    setSelectedId(id);
    setSentToast(null);
    setSubmitError('');
  };

  const handleTemplateChange = (e) => {
    const key = e.target.value;
    setTemplateKey(key);
    if (QUICK_TEMPLATES[key]) {
      setReplyText(QUICK_TEMPLATES[key]);
    }
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!selectedEmail || !replyText.trim()) return;

    setSubmitting(true);
    setSubmitError('');
    setSentToast(null);

    try {
      const result = await responderConsulta({
        consultaId: selectedEmail.id,
        mensaje: replyText,
      });
      setSentToast({
        emailEnviado: Boolean(result?.emailEnviado),
        message: result?.emailEnviado
          ? `Respuesta guardada en la base de datos y enviada al correo ${selectedEmail.email}.`
          : `Respuesta guardada en la base de datos.${result?.emailAviso ? ` (${result.emailAviso})` : ''}`,
      });
      setReplyText('');
      setTemplateKey('');
      setRefreshTick((prev) => prev + 1);
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'No se pudo enviar la respuesta a la base de datos.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const hasActiveFilters = searchQuery.trim() !== '' || activeFilter !== 'all';

  const handleResetFilters = () => {
    setSearchQuery('');
    setDebouncedSearch('');
    setActiveFilter('all');
  };

  return (
    <div className="space-y-6">
      {/* Cabecera */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary">
            PORTAL DE OPERADORES · HAUTE HOSPITALITY
          </p>
          <h1 className="font-serif text-3xl md:text-4xl font-normal text-primary tracking-tight">
            Responder mail
          </h1>
          <p className="text-sm text-on-surface-variant max-w-2xl">
            Gestión centralizada de consultas de huéspedes, solicitudes
            especiales de estancia y respuestas oficiales registradas en la base
            de datos.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setRefreshTick((prev) => prev + 1)}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-surface-container-lowest border border-outline-variant/60 text-xs font-medium text-primary hover:border-secondary hover:text-secondary transition-colors cursor-pointer disabled:opacity-60 self-start md:self-auto"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>Actualizar</span>
        </button>
      </section>

      {/* Barra de Búsqueda y Chips */}
      <section className="bg-surface-container-lowest border border-primary/10 rounded-2xl p-4 md:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por huésped, email, asunto o código de reserva..."
            className="w-full pl-9 pr-4 py-2 bg-transparent border-0 border-b border-outline-variant focus:border-secondary focus:outline-none text-xs text-primary placeholder:text-on-surface-variant/70 transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {CONSULTA_FILTER_CHIPS.map((chip) => {
            const isActive = activeFilter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setActiveFilter(chip.id)}
                className={`px-4 py-1.5 rounded-full text-xs font-medium transition-all duration-200 cursor-pointer ${
                  isActive
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
                }`}
              >
                {chip.label}
              </button>
            );
          })}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-secondary hover:text-primary transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Limpiar</span>
            </button>
          )}
        </div>
      </section>

      {/* Error de carga */}
      {error && (
        <section
          role="alert"
          className="bg-error-container/60 border border-error/30 rounded-2xl p-5 flex items-center gap-3 text-on-error-container"
        >
          <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
          <p className="text-xs font-medium">{error}</p>
        </section>
      )}

      {/* Bandeja de Entrada + Compositor */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Columna Izquierda: Lista */}
        <div className="lg:col-span-5 bg-surface-container-lowest border border-primary/10 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 bg-surface-container-low flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-primary">
              Bandeja de entrada
            </span>
            <span className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary whitespace-nowrap">
              {emails.length} {emails.length === 1 ? 'MENSAJE' : 'MENSAJES'}
            </span>
          </div>

          <div className="divide-y divide-outline-variant/40 max-h-[660px] overflow-y-auto">
            {loading && emails.length === 0 ? (
              <div className="p-8 text-center text-xs text-on-surface-variant">
                Consultando mensajes en la base de datos...
              </div>
            ) : emails.length === 0 ? (
              <div className="p-8 text-center text-xs text-on-surface-variant">
                {hasActiveFilters
                  ? 'No hay consultas que coincidan con el filtro seleccionado.'
                  : 'No hay consultas registradas en la base de datos.'}
              </div>
            ) : (
              emails.map((mail) => {
                const isSelected = selectedEmail?.id === mail.id;
                const statusMeta = getStatusMeta(mail.estado);
                return (
                  <button
                    key={mail.id}
                    type="button"
                    onClick={() => handleSelectEmail(mail.id)}
                    className={`w-full text-left p-4 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-surface-container-low/80 border-l-2 border-secondary'
                        : 'bg-surface-container-lowest border-l-2 border-transparent hover:bg-surface-container-low/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <span className="text-sm font-semibold text-primary">
                        {mail.nombre}
                      </span>
                      <span className="text-xs text-on-surface-variant shrink-0">
                        {formatShortDate(mail.created_at)}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-primary mb-1 truncate">
                      {mail.asunto}
                    </p>
                    <p className="text-xs text-on-surface-variant line-clamp-2 mb-2.5 leading-relaxed">
                      {mail.mensaje}
                    </p>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant">
                        {mail.reservas?.codigo || 'Consulta general'}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] uppercase tracking-[0.12em] font-semibold ${statusMeta.badge}`}
                      >
                        {statusMeta.label}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Columna Derecha: Detalle y Respuesta */}
        {selectedEmail ? (
          <div className="lg:col-span-7 bg-surface-container-lowest border border-primary/10 rounded-2xl p-5 md:p-7 ambient-shadow">
            <div className="pb-5 border-b border-outline-variant/50 mb-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <span
                  className={`px-3 py-1 rounded-full text-[10px] uppercase tracking-[0.14em] font-semibold ${
                    getStatusMeta(selectedEmail.estado).badge
                  }`}
                >
                  {getStatusMeta(selectedEmail.estado).label}
                </span>
                <span className="text-xs text-on-surface-variant">
                  {formatFullDateTime(selectedEmail.created_at)}
                </span>
              </div>

              <h2 className="font-serif text-2xl font-semibold text-primary mb-3">
                {selectedEmail.asunto}
              </h2>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-on-surface-variant">
                <div className="flex items-center gap-1.5">
                  <User className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="text-primary font-medium">
                    {selectedEmail.nombre}
                  </span>
                  <span>&lt;{selectedEmail.email}&gt;</span>
                </div>
                {selectedEmail.reservas?.codigo && (
                  <div className="flex items-center gap-1.5">
                    <Ticket className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>
                      Reserva:{' '}
                      <strong className="text-primary font-semibold">
                        {selectedEmail.reservas.codigo}
                      </strong>
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Cuerpo del mensaje recibido */}
            <div className="bg-surface-container-low/60 rounded-2xl p-5 mb-6 text-sm text-on-surface space-y-3 leading-relaxed">
              {String(selectedEmail.mensaje || '')
                .split('\n')
                .filter((line) => line.trim() !== '')
                .map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
            </div>

            {/* Historial de respuestas registradas en BD */}
            {selectedEmail.respuestas_consulta?.length > 0 && (
              <div className="mb-6 space-y-3">
                <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary">
                  Respuestas registradas ({selectedEmail.respuestas_consulta.length})
                </p>
                {selectedEmail.respuestas_consulta.map((resp) => (
                  <div
                    key={resp.id}
                    className="rounded-2xl border border-outline-variant/40 bg-surface-container-lowest p-4 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-on-surface-variant">
                      <span className="font-semibold text-primary">
                        {formatOperatorName(resp.perfiles)}
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        {resp.enviado_por_correo && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-secondary-fixed/60 text-on-secondary-fixed text-[10px] uppercase tracking-wider font-semibold">
                            <MailCheck className="w-3 h-3" aria-hidden="true" />
                            Enviada por correo
                          </span>
                        )}
                        <span>{formatFullDateTime(resp.fecha_envio)}</span>
                      </div>
                    </div>
                    <p className="text-sm text-on-surface whitespace-pre-line leading-relaxed">
                      {resp.mensaje}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Compositor de Respuesta */}
            <form onSubmit={handleSendReply} className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <label
                  htmlFor="mail-template-select"
                  className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary"
                >
                  Redactar respuesta oficial
                </label>
                <select
                  id="mail-template-select"
                  value={templateKey}
                  onChange={handleTemplateChange}
                  className="bg-surface-container-low border-0 border-b border-outline-variant rounded-t-lg px-3.5 py-2 text-xs text-primary focus:border-secondary focus:outline-none cursor-pointer min-w-[230px]"
                >
                  <option value="">Plantilla rápida (opcional)...</option>
                  <option value="confirmacion">
                    Confirmación de solicitud
                  </option>
                  <option value="horarios">Información de horarios</option>
                  <option value="vip">Atención VIP</option>
                </select>
              </div>

              <div>
                <textarea
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  rows={6}
                  required
                  placeholder="Escriba aquí la respuesta oficial para el huésped..."
                  className="w-full bg-surface-container-low/40 border-0 border-b border-outline-variant rounded-t-xl p-4 text-sm text-primary placeholder:text-on-surface-variant/60 focus:border-secondary focus:outline-none transition-colors resize-y"
                />
              </div>

              {submitError && (
                <div className="p-3.5 rounded-xl bg-error-container/60 text-on-error-container text-xs font-medium flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={submitting || !replyText.trim()}
                  className="inline-flex items-center justify-center gap-2 bg-primary text-on-primary hover:bg-secondary transition-colors px-7 py-3 rounded-full text-xs font-medium shadow-sm cursor-pointer disabled:opacity-60"
                >
                  <span>{submitting ? 'Enviando...' : 'Enviar respuesta'}</span>
                  <Send className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </form>

            {sentToast && (
              <div className="mt-5 p-3.5 rounded-xl bg-secondary-fixed text-on-secondary-fixed text-xs font-medium flex items-center gap-2">
                {sentToast.emailEnviado ? (
                  <MailCheck className="w-4 h-4 text-secondary shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-secondary shrink-0" />
                )}
                <span>{sentToast.message}</span>
              </div>
            )}
          </div>
        ) : (
          <div className="lg:col-span-7 bg-surface-container-lowest border border-primary/10 rounded-2xl p-10 text-center text-sm text-on-surface-variant">
            Selecciona una consulta de la bandeja de entrada para ver su detalle
            y responder.
          </div>
        )}
      </section>
    </div>
  );
}

export default ResponderMail;
