import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

const MONTHS_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const WEEKDAYS_ES = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];

function parseISODate(iso) {
  if (!iso) return null;
  const [y, m, d] = String(iso).split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDisplayDate(iso) {
  const date = parseISODate(iso);
  if (!date) return '';
  const d = String(date.getDate()).padStart(2, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const y = date.getFullYear();
  return `${d}/${m}/${y}`;
}

function DatePickerInput({
  id,
  label,
  value,
  onChange,
  minDate,
  placeholder = 'dd/mm/aaaa',
  iconType = 'calendar',
  popoverDirection = 'down',
  variant = 'compact',
}) {
  const containerRef = useRef(null);
  const [open, setOpen] = useState(false);

  const selectedDate = useMemo(() => parseISODate(value), [value]);
  const todayISO = useMemo(() => toISODate(new Date()), []);

  const [viewMonth, setViewMonth] = useState(() => {
    const base = selectedDate || parseISODate(minDate) || new Date();
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });

  useEffect(() => {
    if (!open) return undefined;

    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleToggle = () => {
    setOpen((prev) => {
      const next = !prev;
      if (next) {
        const base = selectedDate || parseISODate(minDate) || new Date();
        setViewMonth(new Date(base.getFullYear(), base.getMonth(), 1));
      }
      return next;
    });
  };

  const daysGrid = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const totalDays = new Date(year, month + 1, 0).getDate();

    // Lunes = 0 ... Domingo = 6
    const startOffset = (firstDay.getDay() + 6) % 7;
    const cells = [];

    for (let i = 0; i < startOffset; i += 1) {
      cells.push(null);
    }
    for (let day = 1; day <= totalDays; day += 1) {
      const dateObj = new Date(year, month, day);
      const iso = toISODate(dateObj);
      const isDisabled = Boolean(minDate && iso < minDate);
      cells.push({
        day,
        iso,
        isToday: iso === todayISO,
        isSelected: iso === value,
        isDisabled,
      });
    }
    return cells;
  }, [viewMonth, minDate, todayISO, value]);

  const handleSelectDay = (iso) => {
    onChange(iso);
    setOpen(false);
  };

  const handlePrevMonth = () => {
    setViewMonth(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
    );
  };

  const handleNextMonth = () => {
    setViewMonth(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
    );
  };

  const IconComponent = iconType === 'checkout' ? CalendarCheck : Calendar;

  const triggerClasses =
    variant === 'boxed'
      ? 'w-full flex items-center justify-between gap-2 border-b border-outline-variant focus:border-secondary py-2.5 bg-surface-container-low/40 px-3 rounded-t-lg text-sm text-on-surface cursor-pointer transition-colors'
      : 'w-full flex items-center justify-between gap-2 mt-1 text-left text-xs font-semibold text-brand-charcoal cursor-pointer focus:outline-none group';

  const popoverPositionClass =
    popoverDirection === 'up'
      ? 'bottom-full mb-3 left-0 sm:left-auto sm:right-0 md:left-0'
      : 'top-full mt-2 left-0';

  return (
    <div ref={containerRef} className="relative">
      {label && (
        <label
          htmlFor={id}
          className={
            variant === 'boxed'
              ? 'block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant mb-1.5'
              : 'block text-[10px] uppercase font-bold tracking-wider text-brand-muted'
          }
        >
          {label}
        </label>
      )}

      <button
        id={id}
        type="button"
        onClick={handleToggle}
        aria-expanded={open}
        aria-haspopup="dialog"
        className={triggerClasses}
      >
        <span className="flex items-center gap-2 min-w-0">
          <IconComponent
            className="w-4 h-4 text-brand-gold shrink-0"
            aria-hidden="true"
          />
          <span
            className={
              value
                ? 'truncate text-brand-charcoal'
                : 'truncate text-brand-muted/70 font-normal'
            }
          >
            {value ? formatDisplayDate(value) : placeholder}
          </span>
        </span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={`Seleccionar ${label || 'fecha'}`}
          className={`absolute ${popoverPositionClass} z-50 w-[290px] bg-surface-container-lowest rounded-2xl border border-brand-sand shadow-2xl p-4 ambient-shadow`}
        >
          {/* Cabecera del Calendario */}
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-brand-sand/60">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="Mes anterior"
              className="w-8 h-8 rounded-full flex items-center justify-center text-brand-charcoal hover:bg-brand-warmgray hover:text-brand-bronze transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <span className="font-serif text-lg font-semibold text-brand-charcoal tracking-wide">
              {MONTHS_ES[viewMonth.getMonth()]} {viewMonth.getFullYear()}
            </span>

            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="Mes siguiente"
              className="w-8 h-8 rounded-full flex items-center justify-center text-brand-charcoal hover:bg-brand-warmgray hover:text-brand-bronze transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Días de la semana */}
          <div className="grid grid-cols-7 gap-1 mb-1.5 text-center">
            {WEEKDAYS_ES.map((dayName) => (
              <span
                key={dayName}
                className="text-[10px] uppercase tracking-wider font-semibold text-brand-bronze py-1"
              >
                {dayName}
              </span>
            ))}
          </div>

          {/* Grilla de días */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {daysGrid.map((cell, idx) => {
              if (!cell) {
                return <span key={`empty-${idx}`} className="h-8" />;
              }

              return (
                <button
                  key={cell.iso}
                  type="button"
                  disabled={cell.isDisabled}
                  onClick={() => handleSelectDay(cell.iso)}
                  className={`h-8 w-8 mx-auto rounded-full text-xs font-medium flex items-center justify-center transition-all duration-150 ${
                    cell.isDisabled
                      ? 'text-stone-300 cursor-not-allowed'
                      : cell.isSelected
                        ? 'bg-brand-charcoal text-white shadow-sm cursor-pointer'
                        : cell.isToday
                          ? 'border border-brand-gold text-brand-bronze font-semibold hover:bg-brand-warmgray cursor-pointer'
                          : 'text-brand-charcoal hover:bg-brand-warmgray hover:text-brand-bronze cursor-pointer'
                  }`}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default DatePickerInput;
