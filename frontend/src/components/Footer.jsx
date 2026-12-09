import { Link } from 'react-router-dom';
import {
  ChevronRight,
  Compass,
  Globe,
  Mail,
  MapPin,
  Phone,
  Share2,
} from 'lucide-react';

function Footer() {
  return (
    <footer className="bg-brand-charcoal text-stone-300 pt-16 pb-12 border-t border-stone-800">
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 pb-12 border-b border-stone-800">
          {/* Identidad */}
          <div className="md:col-span-1">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-full bg-stone-800 text-brand-gold flex items-center justify-center shrink-0">
                <svg
                  className="w-4 h-4 fill-current"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d="M12 2C8.69 2 6 4.69 6 8H18C18 4.69 15.31 2 12 2M11 9H13V15H11V9M8 16H16V18H8V16M7 19H17V21H7V19M11 21H13V22H11V21Z" />
                </svg>
              </div>
              <span className="font-serif text-xl tracking-[0.16em] font-semibold text-white uppercase">
                HOTEL MORTADELA
              </span>
            </div>
            <p className="text-xs text-stone-400 leading-relaxed mb-4">
              Hospitalidad de primer nivel en una residencia boutique creada para
              trascender lo ordinario.
            </p>
            <div className="flex items-center gap-3 text-brand-gold">
              <a
                className="w-8 h-8 rounded-full bg-stone-800 hover:bg-brand-gold hover:text-stone-900 flex items-center justify-center transition"
                href="#inicio"
                onClick={(e) => e.preventDefault()}
                aria-label="Instagram"
              >
                <Share2 className="w-3.5 h-3.5" />
              </a>
              <a
                className="w-8 h-8 rounded-full bg-stone-800 hover:bg-brand-gold hover:text-stone-900 flex items-center justify-center transition"
                href="#inicio"
                onClick={(e) => e.preventDefault()}
                aria-label="Sitio social"
              >
                <Globe className="w-3.5 h-3.5" />
              </a>
              <a
                className="w-8 h-8 rounded-full bg-stone-800 hover:bg-brand-gold hover:text-stone-900 flex items-center justify-center transition"
                href="#inicio"
                onClick={(e) => e.preventDefault()}
                aria-label="Guía de viajes"
              >
                <Compass className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {/* Navegación */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-white mb-4">
              Navegación
            </h4>
            <ul className="space-y-2 text-xs text-stone-400">
              <li>
                <Link className="hover:text-brand-gold transition" to="/#inicio">
                  Inicio
                </Link>
              </li>
              <li>
                <Link
                  className="hover:text-brand-gold transition"
                  to="/#habitaciones"
                >
                  Habitaciones &amp; Suites
                </Link>
              </li>
              <li>
                <Link
                  className="hover:text-brand-gold transition"
                  to="/#servicios"
                >
                  Restaurante &amp; Spa
                </Link>
              </li>
              <li>
                <Link
                  className="hover:text-brand-gold transition"
                  to="/#ubicacion"
                >
                  Ubicación y Entorno
                </Link>
              </li>
              <li>
                <Link
                  className="hover:text-brand-gold transition"
                  to="/#consultas"
                >
                  Consultas &amp; Asistencia
                </Link>
              </li>
            </ul>
          </div>

          {/* Contacto Directo */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-white mb-4">
              Contacto &amp; Concierge
            </h4>
            <ul className="space-y-3 text-xs text-stone-400">
              <li className="flex items-start gap-2">
                <Phone className="w-3.5 h-3.5 text-brand-gold mt-0.5 shrink-0" />
                <span>+54 (11) 4899-2300</span>
              </li>
              <li className="flex items-start gap-2">
                <Mail className="w-3.5 h-3.5 text-brand-gold mt-0.5 shrink-0" />
                <span>reservas@hotelmortadela.com</span>
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 text-brand-gold mt-0.5 shrink-0" />
                <span>Av. de los Ciruelos 1450, CP 1425</span>
              </li>
            </ul>
          </div>

          {/* Club Privilegio */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-white mb-4">
              Club Privilegio
            </h4>
            <p className="text-xs text-stone-400 mb-3">
              Suscríbase para recibir invitaciones a catas privadas y tarifas
              preferenciales de temporada.
            </p>
            <form
              className="flex"
              onSubmit={(e) => e.preventDefault()}
            >
              <input
                className="bg-stone-800 text-stone-200 text-xs px-3 py-2 rounded-l-lg border-none focus:outline-none focus:ring-1 focus:ring-brand-gold w-full placeholder:text-stone-500"
                placeholder="Su correo electrónico"
                type="email"
                aria-label="Correo electrónico para Club Privilegio"
              />
              <button
                type="submit"
                className="bg-brand-gold text-brand-charcoal px-3 py-2 rounded-r-lg font-bold hover:bg-brand-goldhover transition cursor-pointer flex items-center justify-center"
                aria-label="Suscribirse"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>

        {/* Copyright */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-stone-500 text-xs gap-4">
          <p>© 2026 HOTEL MORTADELA. Todos los derechos reservados.</p>
          <p className="text-[11px]">
            Diseño inspirado en la arquitectura patrimonial y hospitalidad
            boutique.
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
