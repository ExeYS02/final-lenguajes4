import { useState } from 'react';
import { Award, BadgeCheck, Check, Pencil, User, X } from 'lucide-react';

const INITIAL_PROFILE = {
  nombreCompleto: 'Carlos Mendoza',
  email: 'carlos.mendoza@correo.es',
  telefono: '+34 612 345 678',
  nacionalidad: 'Española',
  fechaRegistro: '14 de marzo de 2023',
};

function InformacionUsuario() {
  const [profile, setProfile] = useState(INITIAL_PROFILE);
  const [draft, setDraft] = useState(INITIAL_PROFILE);
  const [isEditing, setIsEditing] = useState(false);

  const handleStartEdit = () => {
    setDraft(profile);
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setDraft(profile);
    setIsEditing(false);
  };

  const handleSaveEdit = (e) => {
    e.preventDefault();
    setProfile(draft);
    setIsEditing(false);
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
            Bienvenido, {profile.nombreCompleto}
          </h1>
          <p className="text-sm md:text-base text-on-surface-variant mt-2 max-w-2xl leading-relaxed">
            Es un privilegio recibirle en su espacio personal de Hotel
            Mortadela. Aquí podrá consultar su ficha de huésped, su estatus en
            el club y sus preferencias de estancia.
          </p>
        </div>

        <div className="shrink-0">
          <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-surface-container-low border border-outline-variant/40 text-xs font-medium text-secondary">
            <BadgeCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Huésped Verificado</span>
          </span>
        </div>
      </section>

      {/* Tarjetas de Información */}
      <div className="grid grid-cols-1 gap-6">
        {/* Card 1: Datos Personales */}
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
            <form onSubmit={handleSaveEdit} className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label
                    htmlFor="profile-name"
                    className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1.5"
                  >
                    Nombre Completo
                  </label>
                  <input
                    id="profile-name"
                    type="text"
                    required
                    value={draft.nombreCompleto}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        nombreCompleto: e.target.value,
                      }))
                    }
                    className="w-full bg-surface-container-low/50 border-0 border-b border-outline-variant focus:border-secondary focus:outline-none px-3 py-2.5 rounded-t-lg text-sm text-primary"
                  />
                </div>

                <div>
                  <label
                    htmlFor="profile-nationality"
                    className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1.5"
                  >
                    Nacionalidad
                  </label>
                  <input
                    id="profile-nationality"
                    type="text"
                    value={draft.nacionalidad}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        nacionalidad: e.target.value,
                      }))
                    }
                    className="w-full bg-surface-container-low/50 border-0 border-b border-outline-variant focus:border-secondary focus:outline-none px-3 py-2.5 rounded-t-lg text-sm text-primary"
                  />
                </div>

                <div>
                  <label
                    htmlFor="profile-email"
                    className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1.5"
                  >
                    Correo Electrónico
                  </label>
                  <input
                    id="profile-email"
                    type="email"
                    required
                    value={draft.email}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, email: e.target.value }))
                    }
                    className="w-full bg-surface-container-low/50 border-0 border-b border-outline-variant focus:border-secondary focus:outline-none px-3 py-2.5 rounded-t-lg text-sm text-primary"
                  />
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
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        telefono: e.target.value,
                      }))
                    }
                    className="w-full bg-surface-container-low/50 border-0 border-b border-outline-variant focus:border-secondary focus:outline-none px-3 py-2.5 rounded-t-lg text-sm text-primary"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full border border-outline-variant text-xs font-medium text-on-surface hover:bg-surface-container-low transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Cancelar</span>
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-primary text-on-primary hover:bg-secondary text-xs font-medium transition-colors cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Guardar cambios</span>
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
                    {profile.nombreCompleto}
                  </p>
                </div>

                <div>
                  <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1">
                    CORREO ELECTRÓNICO
                  </p>
                  <p className="text-sm text-primary">{profile.email}</p>
                </div>

                <div>
                  <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1">
                    TELÉFONO DE CONTACTO
                  </p>
                  <p className="text-sm text-primary">{profile.telefono}</p>
                </div>

                <div className="sm:col-span-2">
                  <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1">
                    NACIONALIDAD
                  </p>
                  <p className="text-sm text-primary">{profile.nacionalidad}</p>
                </div>
              </div>

              <div className="flex justify-end mt-6">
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

        {/* Card 2: Socio */}
        <section className="bg-surface-container-low rounded-2xl p-6 md:p-8 border border-outline-variant/40 flex flex-col justify-between gap-6">
          <div>
            <div className="flex items-center justify-between gap-4 mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-surface-container-lowest flex items-center justify-center text-secondary shrink-0">
                  <Award className="w-5 h-5" aria-hidden="true" />
                </div>
                <h2 className="font-serif text-2xl font-semibold text-primary">
                  Socio
                </h2>
              </div>
              <span className="px-3 py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed text-[11px] uppercase tracking-[0.14em] font-semibold">
                ACTIVO
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 py-2 border-y border-outline-variant/30">
              <span className="text-xs font-medium text-on-surface-variant">
                Fecha de registro
              </span>
              <span className="text-sm font-semibold text-primary">
                {profile.fechaRegistro}
              </span>
            </div>
          </div>

          <p className="text-xs text-on-surface-variant italic leading-relaxed">
            “Nuestro equipo está siempre a su entera disposición para brindarle
            una atención cálida, personalizada y prioritaria en cada una de sus
            visitas.”
          </p>
        </section>
      </div>
    </div>
  );
}

export default InformacionUsuario;
