import { useState } from 'react';
import { CheckCircle2, Lock, Send } from 'lucide-react';

function ConsultaEmail() {
  const [asunto, setAsunto] = useState('');
  const [email, setEmail] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!asunto.trim() || !email.trim() || !mensaje.trim()) return;
    setSubmitted(true);
    setAsunto('');
    setEmail('');
    setMensaje('');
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
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Fila 1: Nombre y Apellido (Solo lectura) */}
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
                  value="Carlos"
                  readOnly
                  disabled
                  className="w-full bg-surface-container-low/80 text-on-surface-variant text-sm px-4 py-3 rounded-t-lg border-b border-outline-variant/60 cursor-not-allowed select-none"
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
                  value="Mendoza"
                  readOnly
                  disabled
                  className="w-full bg-surface-container-low/80 text-on-surface-variant text-sm px-4 py-3 rounded-t-lg border-b border-outline-variant/60 cursor-not-allowed select-none"
                />
                <Lock
                  className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-outline"
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>

          {/* Fila 2: Asunto */}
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
              required
              value={asunto}
              onChange={(e) => setAsunto(e.target.value)}
              placeholder="Ej. Solicitud de traslado privado o preferencias de suite"
              className="w-full bg-surface-container-low/40 focus:bg-surface-container-low/70 text-on-surface placeholder:text-outline/70 text-sm px-4 py-3 rounded-t-lg border-0 border-b border-outline-variant focus:border-secondary focus:outline-none transition-colors"
            />
          </div>

          {/* Fila 3: Correo Electrónico */}
          <div>
            <label
              htmlFor="user-inquiry-email"
              className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-2"
            >
              Correo Electrónico
            </label>
            <input
              id="user-inquiry-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="carlos.mendoza@correo.com"
              className="w-full bg-surface-container-low/40 focus:bg-surface-container-low/70 text-on-surface placeholder:text-outline/70 text-sm px-4 py-3 rounded-t-lg border-0 border-b border-outline-variant focus:border-secondary focus:outline-none transition-colors"
            />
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
              required
              value={mensaje}
              onChange={(e) => setMensaje(e.target.value)}
              placeholder="Escriba aquí los detalles de su consulta, requerimientos especiales o cualquier asistencia que necesite..."
              className="w-full bg-surface-container-low/40 focus:bg-surface-container-low/70 text-on-surface placeholder:text-outline/70 text-sm px-4 py-3 rounded-t-lg border-0 border-b border-outline-variant focus:border-secondary focus:outline-none transition-colors resize-y"
            />
          </div>

          {/* Feedback */}
          {submitted && (
            <div className="rounded-xl bg-surface-container-low border border-secondary/30 p-4 flex items-center gap-3 text-on-surface">
              <CheckCircle2 className="w-5 h-5 text-secondary shrink-0" />
              <p className="text-xs sm:text-sm">
                Su consulta ha sido enviada al equipo de Hotel Mortadela.
                Recibirá una respuesta en su correo a la brevedad.
              </p>
            </div>
          )}

          {/* Botón Enviar */}
          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2.5 bg-primary text-surface hover:bg-secondary transition-all duration-300 hover:-translate-y-0.5 rounded-full px-7 py-3 text-xs font-medium cursor-pointer shadow-sm"
            >
              <span>Enviar</span>
              <Send className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default ConsultaEmail;
