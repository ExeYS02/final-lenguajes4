import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Paperclip,
  Search,
  Send,
  Ticket,
  User,
} from 'lucide-react';

const INITIAL_EMAILS = [
  {
    id: 1,
    sender: 'Sofía Mendoza',
    email: 'sofia.mendoza@atelier.es',
    res: 'RES-8942',
    shortTime: '10:24',
    date: 'Hoy, 10:24 h',
    subject: 'Solicitud de check-in anticipado y traslado',
    preview:
      'Buenos días, llegamos en el vuelo de las 09:30 y nos gustaría saber si la Suite 402 podría estar disponible...',
    status: 'urgent',
    badge: 'Urgente',
    paragraphs: [
      'Buenos días,',
      'Llegamos a la ciudad en el vuelo de las 09:30 y nos gustaría saber si la Suite 402 podría estar disponible para un check-in anticipado alrededor de las 11:00 h.',
      'Adicionalmente, ¿sería posible coordinar un traslado privado desde el aeropuerto? Agradecemos de antemano su amable gestión.',
    ],
    signOff: 'Cordialmente, Sofía Mendoza',
  },
  {
    id: 2,
    sender: 'Alejandro Valdés',
    email: 'a.valdes@grupoarte.com',
    res: 'RES-8910',
    shortTime: '09:15',
    date: 'Hoy, 09:15 h',
    subject: 'Reserva de mesa en restaurante privado',
    preview:
      'Estimado equipo, celebramos nuestro aniversario este viernes y deseamos reservar el salón privado para cenar...',
    status: 'unanswered',
    badge: 'Sin responder',
    paragraphs: [
      'Estimado equipo,',
      'Celebramos nuestro aniversario este viernes y deseamos reservar el salón privado para cenar a las 21:00 h (2 personas). ¿Cuentan con menú degustación y maridaje?',
    ],
    signOff: 'Un saludo, Alejandro Valdés',
  },
  {
    id: 3,
    sender: 'Claire Beaumont',
    email: 'c.beaumont@maisonparis.fr',
    res: 'RES-8874',
    shortTime: 'Ayer',
    date: 'Ayer, 18:40 h',
    subject: 'Factura fiscal de estancia corporativa',
    preview:
      'Muchas gracias por la atención recibida durante nuestra estancia. Adjunto los datos fiscales para el folio...',
    status: 'answered',
    badge: 'Respondido',
    paragraphs: [
      'Muchas gracias por la atención recibida durante nuestra estancia. Adjunto los datos fiscales para el folio correspondiente a la Suite 208.',
    ],
    signOff: 'Atentamente, Claire Beaumont',
  },
  {
    id: 4,
    sender: 'Mateo Domínguez',
    email: 'mateo.dominguez@correo.es',
    res: 'RES-8955',
    shortTime: 'Ayer',
    date: 'Ayer, 15:10 h',
    subject: 'Alergia alimentaria y amenidades',
    preview:
      'Hola, quisiera confirmar que han registrado la nota sobre alergia severa a los frutos secos para nuestra llegada...',
    status: 'unanswered',
    badge: 'Sin responder',
    paragraphs: [
      'Hola,',
      'Quisiera confirmar que han registrado la nota sobre alergia severa a los frutos secos para nuestra llegada el próximo lunes, especialmente respecto a las amenidades de bienvenida en la habitación.',
    ],
    signOff: 'Gracias, Mateo Domínguez',
  },
];

const QUICK_TEMPLATES = {
  confirmacion:
    'Estimado/a huésped,\n\nEs un placer saludarle desde Hotel Mortadela. Confirmamos que su solicitud ha sido registrada y atendida por nuestro equipo de recepción.\n\nQuedamos a su entera disposición para cualquier detalle adicional.\n\nAtentamente,\nLucía Fernández — Recepción',
  horarios:
    'Estimado/a huésped,\n\nLe informamos que nuestro horario habitual de check-in es a partir de las 15:00 h y el check-out hasta las 12:00 h. No obstante, haremos todo lo posible por priorizar la preparación de su suite.\n\nAtentamente,\nLucía Fernández — Recepción',
  vip:
    'Estimado/a huésped,\n\nSerá un honor recibirle en Hotel Mortadela. Hemos coordinado personalmente sus preferencias con nuestro equipo de Concierge para garantizar una estancia inolvidable.\n\nAtentamente,\nLucía Fernández — Recepción',
};

const FILTER_CHIPS = [
  { id: 'all', label: 'Todos' },
  { id: 'unanswered', label: 'Sin responder' },
  { id: 'answered', label: 'Respondidos' },
  { id: 'urgent', label: 'Urgentes' },
];

function getStatusBadgeClasses(status) {
  if (status === 'urgent') {
    return 'bg-error-container text-on-error-container';
  }
  if (status === 'unanswered') {
    return 'bg-secondary-fixed text-on-secondary-fixed';
  }
  return 'bg-surface-container text-on-surface-variant';
}

function ResponderMail() {
  const [emails, setEmails] = useState(INITIAL_EMAILS);
  const [selectedId, setSelectedId] = useState(INITIAL_EMAILS[0].id);
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [templateKey, setTemplateKey] = useState('');
  const [replyText, setReplyText] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [sentToast, setSentToast] = useState(false);

  const filteredEmails = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return emails.filter((mail) => {
      const matchesFilter =
        activeFilter === 'all' || mail.status === activeFilter;
      const matchesSearch =
        !q ||
        mail.sender.toLowerCase().includes(q) ||
        mail.subject.toLowerCase().includes(q) ||
        mail.res.toLowerCase().includes(q);
      return matchesFilter && matchesSearch;
    });
  }, [emails, activeFilter, searchQuery]);

  const selectedEmail =
    emails.find((m) => m.id === selectedId) || filteredEmails[0] || emails[0];

  const handleSelectEmail = (id) => {
    setSelectedId(id);
    setSentToast(false);
  };

  const handleTemplateChange = (e) => {
    const key = e.target.value;
    setTemplateKey(key);
    if (QUICK_TEMPLATES[key]) {
      setReplyText(QUICK_TEMPLATES[key]);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    setAttachmentName(file ? file.name : '');
  };

  const handleSendReply = (e) => {
    e.preventDefault();
    if (!replyText.trim()) return;

    setEmails((prev) =>
      prev.map((mail) =>
        mail.id === selectedEmail.id
          ? { ...mail, status: 'answered', badge: 'Respondido' }
          : mail
      )
    );
    setSentToast(true);
    setReplyText('');
    setTemplateKey('');
    setAttachmentName('');
  };

  return (
    <div className="space-y-6">
      {/* Cabecera */}
      <section className="space-y-1.5">
        <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary">
          PORTAL DE OPERADORES · HAUTE HOSPITALITY
        </p>
        <h1 className="font-serif text-3xl md:text-4xl font-normal text-primary tracking-tight">
          Responder mail
        </h1>
        <p className="text-sm text-on-surface-variant max-w-2xl">
          Gestión centralizada de consultas de huéspedes, solicitudes especiales
          de estancia y respuestas oficiales del equipo de recepción.
        </p>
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
            placeholder="Buscar por huésped, asunto o código de reserva..."
            className="w-full pl-9 pr-4 py-2 bg-transparent border-0 border-b border-outline-variant focus:border-secondary focus:outline-none text-xs text-primary placeholder:text-on-surface-variant/70 transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {FILTER_CHIPS.map((chip) => {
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
        </div>
      </section>

      {/* Bandeja de Entrada + Compositor */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Columna Izquierda: Lista */}
        <div className="lg:col-span-5 bg-surface-container-lowest border border-primary/10 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 bg-surface-container-low flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-primary">
              Bandeja de entrada
            </span>
            <span className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary whitespace-nowrap">
              {filteredEmails.length}{' '}
              {filteredEmails.length === 1 ? 'MENSAJE' : 'MENSAJES'}
            </span>
          </div>

          <div className="divide-y divide-outline-variant/40 max-h-[660px] overflow-y-auto">
            {filteredEmails.length === 0 ? (
              <div className="p-8 text-center text-xs text-on-surface-variant">
                No hay consultas que coincidan con el filtro seleccionado.
              </div>
            ) : (
              filteredEmails.map((mail) => {
                const isSelected = selectedEmail?.id === mail.id;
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
                        {mail.sender}
                      </span>
                      <span className="text-xs text-on-surface-variant shrink-0">
                        {mail.shortTime}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-primary mb-1 truncate">
                      {mail.subject}
                    </p>
                    <p className="text-xs text-on-surface-variant line-clamp-2 mb-2.5 leading-relaxed">
                      {mail.preview}
                    </p>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant">
                        {mail.res}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] uppercase tracking-[0.12em] font-semibold ${getStatusBadgeClasses(
                          mail.status
                        )}`}
                      >
                        {mail.badge}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Columna Derecha: Detalle y Respuesta */}
        {selectedEmail && (
          <div className="lg:col-span-7 bg-surface-container-lowest border border-primary/10 rounded-2xl p-5 md:p-7 ambient-shadow">
            <div className="pb-5 border-b border-outline-variant/50 mb-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <span
                  className={`px-3 py-1 rounded-full text-[10px] uppercase tracking-[0.14em] font-semibold ${getStatusBadgeClasses(
                    selectedEmail.status
                  )}`}
                >
                  {selectedEmail.badge}
                </span>
                <span className="text-xs text-on-surface-variant">
                  {selectedEmail.date}
                </span>
              </div>

              <h2 className="font-serif text-2xl font-semibold text-primary mb-3">
                {selectedEmail.subject}
              </h2>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-on-surface-variant">
                <div className="flex items-center gap-1.5">
                  <User className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="text-primary font-medium">
                    {selectedEmail.sender}
                  </span>
                  <span>&lt;{selectedEmail.email}&gt;</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Ticket className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    Reserva:{' '}
                    <strong className="text-primary font-semibold">
                      {selectedEmail.res}
                    </strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Cuerpo del mensaje recibido */}
            <div className="bg-surface-container-low/60 rounded-2xl p-5 mb-6 text-sm text-on-surface space-y-3 leading-relaxed">
              {selectedEmail.paragraphs.map((text, index) => (
                <p key={index}>{text}</p>
              ))}
              <p className="pt-1 font-medium">{selectedEmail.signOff}</p>
            </div>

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
                  <option value="confirmacion">Confirmación de solicitud</option>
                  <option value="horarios">Información de horarios</option>
                  <option value="vip">Atención VIP</option>
                </select>
              </div>

              <div>
                <textarea
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  rows={6}
                  placeholder="Escriba aquí la respuesta oficial para el huésped..."
                  className="w-full bg-surface-container-low/40 border-0 border-b border-outline-variant rounded-t-xl p-4 text-sm text-primary placeholder:text-on-surface-variant/60 focus:border-secondary focus:outline-none transition-colors resize-y"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
                <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-medium text-on-surface-variant hover:text-secondary transition-colors">
                  <Paperclip className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate max-w-[240px]">
                    {attachmentName || 'Adjuntar archivo o folio'}
                  </span>
                  <input
                    type="file"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>

                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 bg-primary text-on-primary hover:bg-secondary transition-colors px-7 py-3 rounded-full text-xs font-medium shadow-sm cursor-pointer"
                >
                  <span>Enviar respuesta</span>
                  <Send className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </form>

            {sentToast && (
              <div className="mt-5 p-3.5 rounded-xl bg-secondary-fixed text-on-secondary-fixed text-xs font-medium flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-secondary shrink-0" />
                <span>
                  Respuesta oficial enviada correctamente al huésped (vista
                  previa).
                </span>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

export default ResponderMail;
