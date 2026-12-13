import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Globe, Search, X } from 'lucide-react';
import {
  normalizeSearchText,
  OTHER_NATIONALITY,
  POPULAR_NATIONALITIES,
} from '../constants/nationalities';

function NationalitySelect({
  id = 'register-nacionalidad',
  label = 'Nacionalidad',
  value,
  customValue = '',
  onChange,
  onCustomChange,
  error,
  placeholder = 'Seleccione su país',
}) {
  const containerRef = useRef(null);
  const searchInputRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) return undefined;

    const timer = window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 10);

    const handleClickOutside = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setOpen(false);
        setQuery('');
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        setQuery('');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const filteredCountries = useMemo(() => {
    const normalized = normalizeSearchText(query);
    if (!normalized) return POPULAR_NATIONALITIES;
    return POPULAR_NATIONALITIES.filter((country) =>
      normalizeSearchText(country).includes(normalized)
    );
  }, [query]);

  const handleSelectOption = (option) => {
    onChange(option);
    if (option !== OTHER_NATIONALITY && onCustomChange) {
      onCustomChange('');
    }
    setOpen(false);
    setQuery('');
  };

  const handleToggle = () => {
    setOpen((prev) => {
      if (prev) setQuery('');
      return !prev;
    });
  };

  return (
    <div ref={containerRef} className="space-y-2.5">
      <div className="relative">
        {label && (
          <label
            htmlFor={id}
            className="block text-[11px] uppercase tracking-wider text-on-surface-variant font-semibold mb-1.5"
          >
            {label}
          </label>
        )}

        <button
          id={id}
          type="button"
          onClick={handleToggle}
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-invalid={Boolean(error)}
          className={`w-full pl-10 pr-10 py-3 rounded-xl border text-left text-sm transition-all duration-300 relative cursor-pointer focus:outline-none ${
            error
              ? 'bg-error-container/20 border-error/70 text-on-surface'
              : open
                ? 'bg-surface-container-lowest border-brand-gold shadow-md text-on-surface'
                : 'bg-surface-container-low border-brand-sand/60 text-on-surface hover:border-brand-gold/80'
          }`}
        >
          <span
            className={`absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none transition-colors ${
              open ? 'text-secondary' : 'text-outline'
            }`}
          >
            <Globe className="w-4 h-4" aria-hidden="true" />
          </span>

          <span
            className={`block truncate ${
              value ? 'text-on-surface' : 'text-outline/70'
            }`}
          >
            {value || placeholder}
          </span>

          <span className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-outline">
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ${
                open ? 'rotate-180 text-secondary' : ''
              }`}
              aria-hidden="true"
            />
          </span>
        </button>

        {open && (
          <div
            role="listbox"
            aria-label="Lista de nacionalidades"
            className="absolute left-0 right-0 top-full mt-2 z-40 bg-surface-container-lowest rounded-2xl border border-brand-sand shadow-2xl overflow-hidden ambient-shadow"
          >
            {/* Buscador interno */}
            <div className="p-2.5 border-b border-brand-sand/50 bg-surface-container-low/60">
              <div className="relative">
                <Search
                  className="w-3.5 h-3.5 text-outline absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Buscar país..."
                  className="w-full pl-8 pr-8 py-2 bg-surface-container-lowest rounded-lg border border-brand-sand/70 text-xs text-on-surface placeholder:text-outline/70 focus:outline-none focus:border-brand-gold transition-colors"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Limpiar búsqueda"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-outline hover:text-on-surface cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* 30 países frecuentes */}
            <div className="max-h-52 overflow-y-auto py-1.5">
              {filteredCountries.length > 0 ? (
                filteredCountries.map((country) => {
                  const isSelected = value === country;
                  return (
                    <button
                      key={country}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => handleSelectOption(country)}
                      className={`w-full px-3.5 py-2 text-left text-xs sm:text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-secondary-fixed/50 text-on-surface font-semibold'
                          : 'text-on-surface hover:bg-surface-container-low'
                      }`}
                    >
                      <span className="truncate">{country}</span>
                      {isSelected && (
                        <Check
                          className="w-4 h-4 text-secondary shrink-0"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })
              ) : (
                <p className="px-4 py-3 text-xs text-on-surface-variant text-center">
                  No encontramos países con &ldquo;{query}&rdquo;. Puede elegir{' '}
                  <strong>Otro</strong> debajo.
                </p>
              )}
            </div>

            {/* Opción separada "Otro" */}
            <div className="border-t border-brand-sand/60 bg-surface-container-low/50 p-1.5">
              <button
                type="button"
                role="option"
                aria-selected={value === OTHER_NATIONALITY}
                onClick={() => handleSelectOption(OTHER_NATIONALITY)}
                className={`w-full px-3 py-2 rounded-lg text-left text-xs sm:text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  value === OTHER_NATIONALITY
                    ? 'bg-secondary-fixed/60 text-on-surface font-semibold'
                    : 'text-secondary font-medium hover:bg-surface-container-lowest'
                }`}
              >
                <span>{OTHER_NATIONALITY} (especificar manualmente)</span>
                {value === OTHER_NATIONALITY && (
                  <Check
                    className="w-4 h-4 text-secondary shrink-0"
                    aria-hidden="true"
                  />
                )}
              </button>
            </div>
          </div>
        )}

        {error && (
          <p className="mt-1.5 text-xs text-error font-medium">{error}</p>
        )}
      </div>

      {/* Campo adicional opcional si elige "Otro" */}
      {value === OTHER_NATIONALITY && (
        <div>
          <label
            htmlFor={`${id}-otro`}
            className="block text-[11px] uppercase tracking-wider text-on-surface-variant font-semibold mb-1.5"
          >
            Especifique su nacionalidad{' '}
            <span className="normal-case font-normal text-outline">
              (opcional)
            </span>
          </label>
          <input
            id={`${id}-otro`}
            name="nacionalidadPersonalizada"
            type="text"
            value={customValue}
            onChange={(e) => onCustomChange?.(e.target.value)}
            placeholder='Ej. Nueva Zelanda (si queda vacío se guardará "Otro")'
            maxLength={60}
            className="w-full px-4 py-2.5 bg-surface-container-low rounded-xl border border-brand-sand/60 text-on-surface text-sm placeholder:text-outline/70 focus:outline-none focus:bg-surface-container-lowest focus:border-brand-gold focus:shadow-md transition-all duration-300"
          />
        </div>
      )}
    </div>
  );
}

export default NationalitySelect;
