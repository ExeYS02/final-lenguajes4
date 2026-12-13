import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Lock,
  Send,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/useAuth';
import {
  enviarConsultaUsuario,
  fetchMisReservasResumen,
} from '../../services/usuarioService';

function formatShortDate(iso) {
  if (!iso) return '';
  const [y, m, d] = String(iso).split('-').map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString('es-AR', {
    day: '2-digit',
    month: 'short',
  });
}

function ConsultaEmail() {
  const { user, perfil } = useAuth();
  const [reservas, setReservas] = useState([]);
  const [reservaId, setReservaId] = useState('');
  const [asunto, setAsunto] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState(null);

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
      setFeedback({
        type: 'success',
        message:
          'Su consulta ha sido registrada y enviada al equipo de Hotel Mortadela. Recibirá una respuesta a la brevedad.',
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
    <div className="max-w-[920px] mx-auto space-y-8">
      {/* Cabecera */}
      <section className="space-y-2">
        <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary">
          PORTAL DE HUÉSPEDES · HAUTE HOSPITALITY
        </p>
        <h1 className="font-serif text-3xl md:text-4xl font-normal text-primary tracking-tight">
          Consulta por email
        </h1>
        <p className="text-sm md:text-base text-on-surface-variant max-w-2xl leading-relaxed">
          Comuníquese directamente con nuestro equipo de conserjería y atención
          personalizada. Responderemos a su solicitud con la discreción y
          prontitud que distinguen su estancia.
        </p>
      </section>

      {/* Formulario de Consulta */}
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

          {/* Reserva asociada (opcional, solo si el huésped tiene reservas registradas) */}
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
                <option value="">Sin reserva asociada (consulta general)</option>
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
              className={`rounded-xl p-4 flex items-center justify-between gap-3 border ${
                feedback.type === 'success'
                  ? 'bg-secondary-fixed/50 text-on-secondary-fixed border-brand-gold/40'
                  : 'bg-error-container/70 text-on-error-container border-error/30'
              }`}
            >
              <div className="flex items-center gap-3">
                {feedback.type === 'success' ? (
                  <CheckCircle2 className="w-5 h-5 text-secondary shrink-0" />
                ) : (
                  <AlertCircle className="w-5 h-5 shrink-0" />
                )}
                <p className="text-xs sm:text-sm">{feedback.message}</p>
              </div>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                aria-label="Cerrar aviso"
                className="opacity-70 hover:opacity-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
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
    </div>
  );
}

export default ConsultaEmail;
