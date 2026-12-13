import { useState } from 'react';
import {
  AlertCircle,
  BadgeCheck,
  CalendarDays,
  Check,
  CheckCircle2,
  Loader2,
  Lock,
  Pencil,
  User,
  X,
} from 'lucide-react';
import NationalitySelect from '../../components/NationalitySelect';
import {
  OTHER_NATIONALITY,
  POPULAR_NATIONALITIES,
} from '../../constants/nationalities';
import { useAuth } from '../../context/useAuth';
import { actualizarPerfilUsuario } from '../../services/usuarioService';

function formatRegistrationDate(isoTimestamp) {
  if (!isoTimestamp) return '—';
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('es-AR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function splitNationalityForSelect(rawNationality) {
  const clean = String(rawNationality || '').trim();
  if (!clean) {
    return { selected: '', custom: '' };
  }
  const exactMatch = POPULAR_NATIONALITIES.find(
    (country) => country.toLowerCase() === clean.toLowerCase()
  );
  if (exactMatch) {
    return { selected: exactMatch, custom: '' };
  }
  if (clean.toLowerCase() === OTHER_NATIONALITY.toLowerCase()) {
    return { selected: OTHER_NATIONALITY, custom: '' };
  }
  return { selected: OTHER_NATIONALITY, custom: clean };
}

function InformacionUsuario() {
  const { user, perfil, refreshPerfil } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [feedback, setFeedback] = useState(null);

  const [draft, setDraft] = useState({
    nombre: '',
    apellido: '',
    telefono: '',
    nacionalidad: '',
    nacionalidadPersonalizada: '',
  });

  const nombreCompleto =
    `${perfil?.nombre || ''} ${perfil?.apellido || ''}`.trim() ||
    perfil?.email ||
    'Huésped';

  const fechaRegistro = formatRegistrationDate(
    perfil?.created_at || user?.created_at
  );

  const handleStartEdit = () => {
    const nat = splitNationalityForSelect(perfil?.nacionalidad);
    setDraft({
      nombre: perfil?.nombre || '',
      apellido: perfil?.apellido || '',
      telefono: perfil?.telefono || '',
      nacionalidad: nat.selected,
      nacionalidadPersonalizada: nat.custom,
    });
    setFieldErrors({});
    setFeedback(null);
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setFieldErrors({});
  };

  const clearFieldError = (field) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const validateDraft = () => {
    const errors = {};
    if (!draft.nombre.trim() || draft.nombre.trim().length < 2) {
      errors.nombre = 'Ingrese su nombre (mínimo 2 caracteres).';
    }
    if (!draft.apellido.trim() || draft.apellido.trim().length < 2) {
      errors.apellido = 'Ingrese su apellido (mínimo 2 caracteres).';
    }
    if (draft.telefono.trim()) {
      const digits = draft.telefono.replace(/\D/g, '');
      if (digits.length < 7) {
        errors.telefono = 'Ingrese un teléfono válido (al menos 7 dígitos).';
      }
    }
    return errors;
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    const errors = validateDraft();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    const resolvedNationality =
      draft.nacionalidad === OTHER_NATIONALITY
        ? draft.nacionalidadPersonalizada.trim() || OTHER_NATIONALITY
        : draft.nacionalidad;

    setSaving(true);
    setFeedback(null);

    try {
      await actualizarPerfilUsuario({
        userId: user?.id,
        nombre: draft.nombre,
        apellido: draft.apellido,
        telefono: draft.telefono,
        nacionalidad: resolvedNationality,
      });
      await refreshPerfil();
      setIsEditing(false);
      setFeedback({
        type: 'success',
        message: 'Sus datos personales fueron actualizados correctamente.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'No pudimos guardar los cambios. Intente nuevamente.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Cabecera de Bienvenida */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary mb-1.5">
            PORTAL DE HUÉSPEDES · HAUTE HOSPITALITY
          </p>
          <h1 className="font-serif text-3xl md:text-4xl font-normal text-primary tracking-tight">
            Bienvenido, {nombreCompleto}
          </h1>
          <p className="text-sm md:text-base text-on-surface-variant mt-2 max-w-2xl leading-relaxed">
            Es un privilegio recibirle en su espacio personal de Hotel
            Mortadela. Aquí podrá consultar su ficha de huésped.
          </p>
        </div>

        <div className="shrink-0">
          <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-surface-container-low border border-outline-variant/40 text-xs font-medium text-secondary">
            <BadgeCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Huésped Verificado</span>
          </span>
        </div>
      </section>

      {feedback && (
        <div
          role="status"
          className={`p-4 rounded-2xl text-xs sm:text-sm flex items-center justify-between gap-3 border ${
            feedback.type === 'success'
              ? 'bg-secondary-fixed/50 text-on-secondary-fixed border-brand-gold/40'
              : 'bg-error-container/70 text-on-error-container border-error/30'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedback.type === 'success' ? (
              <CheckCircle2
                className="w-4 h-4 text-secondary shrink-0"
                aria-hidden="true"
              />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Cerrar mensaje"
            className="opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Ficha Única: Datos Personales (con Fecha de registro integrada) */}
      <section className="bg-surface-container-lowest rounded-2xl p-6 md:p-8 border border-primary/10 ambient-shadow">
        <div className="flex items-center justify-between gap-4 mb-6 pb-4 border-b border-outline-variant/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-surface-container-low flex items-center justify-center text-secondary shrink-0">
              <User className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2 className="font-serif text-2xl font-semibold text-primary">
              Datos Personales
            </h2>
          </div>
          <span className="text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant">
            IDENTIDAD
          </span>
        </div>

        {isEditing ? (
          <form noValidate onSubmit={handleSaveEdit} className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <label
                  htmlFor="profile-nombre"
                  className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1.5"
                >
                  Nombre
                </label>
                <input
                  id="profile-nombre"
                  type="text"
                  value={draft.nombre}
                  onChange={(e) => {
                    setDraft((prev) => ({ ...prev, nombre: e.target.value }));
                    clearFieldError('nombre');
                  }}
                  className={`w-full bg-surface-container-low/50 border-0 border-b px-3 py-2.5 rounded-t-lg text-sm text-primary focus:outline-none ${
                    fieldErrors.nombre
                      ? 'border-error'
                      : 'border-outline-variant focus:border-secondary'
                  }`}
                />
                {fieldErrors.nombre && (
                  <p className="mt-1.5 text-xs text-error font-medium">
                    {fieldErrors.nombre}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="profile-apellido"
                  className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1.5"
                >
                  Apellido
                </label>
                <input
                  id="profile-apellido"
                  type="text"
                  value={draft.apellido}
                  onChange={(e) => {
                    setDraft((prev) => ({
                      ...prev,
                      apellido: e.target.value,
                    }));
                    clearFieldError('apellido');
                  }}
                  className={`w-full bg-surface-container-low/50 border-0 border-b px-3 py-2.5 rounded-t-lg text-sm text-primary focus:outline-none ${
                    fieldErrors.apellido
                      ? 'border-error'
                      : 'border-outline-variant focus:border-secondary'
                  }`}
                />
                {fieldErrors.apellido && (
                  <p className="mt-1.5 text-xs text-error font-medium">
                    {fieldErrors.apellido}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="profile-email-readonly"
                  className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1.5"
                >
                  Correo Electrónico
                </label>
                <div className="relative">
                  <input
                    id="profile-email-readonly"
                    type="email"
                    value={perfil?.email || ''}
                    readOnly
                    disabled
                    className="w-full bg-surface-container-low/80 text-on-surface-variant border-0 border-b border-outline-variant/60 px-3 pr-9 py-2.5 rounded-t-lg text-sm cursor-not-allowed"
                  />
                  <Lock
                    className="w-3.5 h-3.5 text-outline absolute right-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="profile-phone"
                  className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1.5"
                >
                  Teléfono de Contacto
                </label>
                <input
                  id="profile-phone"
                  type="tel"
                  value={draft.telefono}
                  onChange={(e) => {
                    setDraft((prev) => ({
                      ...prev,
                      telefono: e.target.value,
                    }));
                    clearFieldError('telefono');
                  }}
                  placeholder="Ej. +54 11 1234-5678"
                  className={`w-full bg-surface-container-low/50 border-0 border-b px-3 py-2.5 rounded-t-lg text-sm text-primary focus:outline-none ${
                    fieldErrors.telefono
                      ? 'border-error'
                      : 'border-outline-variant focus:border-secondary'
                  }`}
                />
                {fieldErrors.telefono && (
                  <p className="mt-1.5 text-xs text-error font-medium">
                    {fieldErrors.telefono}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <NationalitySelect
                  id="profile-nationality"
                  label="Nacionalidad"
                  value={draft.nacionalidad}
                  customValue={draft.nacionalidadPersonalizada}
                  onChange={(nextCountry) =>
                    setDraft((prev) => ({ ...prev, nacionalidad: nextCountry }))
                  }
                  onCustomChange={(nextCustom) =>
                    setDraft((prev) => ({
                      ...prev,
                      nacionalidadPersonalizada: nextCustom,
                    }))
                  }
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={handleCancelEdit}
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full border border-outline-variant text-xs font-medium text-on-surface hover:bg-surface-container-low transition-colors cursor-pointer disabled:opacity-60"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Cancelar</span>
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-primary text-on-primary hover:bg-secondary text-xs font-medium transition-colors cursor-pointer disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <Loader2
                      className="w-3.5 h-3.5 animate-spin"
                      aria-hidden="true"
                    />
                    <span>Guardando...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Guardar cambios</span>
                  </>
                )}
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-6 gap-x-10">
              <div className="sm:col-span-2">
                <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1">
                  NOMBRE COMPLETO
                </p>
                <p className="text-lg font-semibold text-primary">
                  {nombreCompleto}
                </p>
              </div>

              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1">
                  CORREO ELECTRÓNICO
                </p>
                <p className="text-sm text-primary">{perfil?.email || '—'}</p>
              </div>

              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1">
                  TELÉFONO DE CONTACTO
                </p>
                <p className="text-sm text-primary">
                  {perfil?.telefono || 'No especificado'}
                </p>
              </div>

              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1">
                  NACIONALIDAD
                </p>
                <p className="text-sm text-primary">
                  {perfil?.nacionalidad || 'No especificada'}
                </p>
              </div>

              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1 flex items-center gap-1.5">
                  <CalendarDays
                    className="w-3.5 h-3.5 text-secondary"
                    aria-hidden="true"
                  />
                  <span>FECHA DE REGISTRO</span>
                </p>
                <p className="text-sm font-medium text-primary">
                  {fechaRegistro}
                </p>
              </div>
            </div>

            <div className="flex justify-end mt-6 pt-5 border-t border-outline-variant/25">
              <button
                type="button"
                onClick={handleStartEdit}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-surface-container-low border border-outline-variant/50 text-xs font-semibold text-secondary hover:bg-surface-container-high hover:text-primary transition-colors cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Editar</span>
              </button>
            </div>
          </>
        )}
      </section>

      {/* Leyenda de hospitalidad debajo de la ficha (tipografía agrandada) */}
      <section className="rounded-2xl bg-surface-container-low/70 border border-outline-variant/40 px-6 py-8 md:px-10 md:py-10 text-center">
        <div className="w-10 h-0.5 bg-secondary mx-auto mb-5" />
        <p className="font-serif text-xl sm:text-2xl md:text-[26px] text-primary/90 italic leading-relaxed max-w-3xl mx-auto">
          “Nuestro equipo está siempre a su entera disposición para brindarle
          una atención cálida, personalizada y prioritaria en cada una de sus
          visitas.”
        </p>
      </section>
    </div>
  );
}

export default InformacionUsuario;
