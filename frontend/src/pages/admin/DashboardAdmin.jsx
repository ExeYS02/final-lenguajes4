import { useState } from 'react';
import {
  Banknote,
  Building2,
  Gem,
  Hotel,
  TrendingUp,
} from 'lucide-react';

const DATE_RANGES = [
  { id: '30d', label: 'Últimos 30 días', compare: 'vs. mes anterior' },
  { id: 'quarter', label: 'Este Trimestre', compare: 'vs. trimestre anterior' },
  { id: 'year', label: 'Año Actual', compare: 'vs. año anterior' },
];

const KPI_BY_RANGE = {
  '30d': [
    {
      label: 'TASA DE OCUPACIÓN',
      value: '86.4%',
      delta: '+4.2%',
      Icon: Hotel,
    },
    {
      label: 'REVPAR · INGRESO POR HAB.',
      value: '$342 USD',
      delta: '+8.1%',
      Icon: Banknote,
    },
    {
      label: 'ADR · TARIFA DIARIA PROMEDIO',
      value: '$396 USD',
      delta: '+3.5%',
      Icon: Gem,
    },
    {
      label: 'INGRESOS TOTALES DEL MES',
      value: '$418,500 USD',
      delta: '+11.4%',
      Icon: Building2,
    },
  ],
  quarter: [
    {
      label: 'TASA DE OCUPACIÓN',
      value: '84.1%',
      delta: '+3.1%',
      Icon: Hotel,
    },
    {
      label: 'REVPAR · INGRESO POR HAB.',
      value: '$329 USD',
      delta: '+6.4%',
      Icon: Banknote,
    },
    {
      label: 'ADR · TARIFA DIARIA PROMEDIO',
      value: '$391 USD',
      delta: '+2.9%',
      Icon: Gem,
    },
    {
      label: 'INGRESOS DEL TRIMESTRE',
      value: '$1,214,800 USD',
      delta: '+9.8%',
      Icon: Building2,
    },
  ],
  year: [
    {
      label: 'TASA DE OCUPACIÓN',
      value: '81.8%',
      delta: '+5.0%',
      Icon: Hotel,
    },
    {
      label: 'REVPAR · INGRESO POR HAB.',
      value: '$315 USD',
      delta: '+7.2%',
      Icon: Banknote,
    },
    {
      label: 'ADR · TARIFA DIARIA PROMEDIO',
      value: '$385 USD',
      delta: '+4.1%',
      Icon: Gem,
    },
    {
      label: 'INGRESOS ACUMULADOS',
      value: '$4,892,000 USD',
      delta: '+13.2%',
      Icon: Building2,
    },
  ],
};

const MONTHLY_SERIES = [
  { month: 'Ene', x: 75, y: 118, h: 122, lineY: 112, fill: '#1c1b1b' },
  { month: 'Feb', x: 130, y: 106, h: 134, lineY: 102, fill: '#1c1b1b' },
  { month: 'Mar', x: 185, y: 96, h: 144, lineY: 92, fill: '#1c1b1b' },
  { month: 'Abr', x: 240, y: 110, h: 130, lineY: 104, fill: '#1c1b1b' },
  { month: 'May', x: 295, y: 88, h: 152, lineY: 82, fill: '#1c1b1b' },
  { month: 'Jun', x: 350, y: 74, h: 166, lineY: 68, fill: '#725b38' },
  { month: 'Jul', x: 405, y: 68, h: 172, lineY: 62, fill: '#725b38' },
  { month: 'Ago', x: 460, y: 78, h: 162, lineY: 72, fill: '#1c1b1b' },
  { month: 'Sep', x: 515, y: 62, h: 178, lineY: 56, fill: '#725b38' },
  { month: 'Oct', x: 570, y: 54, h: 186, lineY: 48, fill: '#725b38' },
  {
    month: 'Nov',
    x: 625,
    y: 42,
    h: 198,
    lineY: 36,
    fill: '#1A1817',
    highlight: true,
  },
];

const RESERVATION_STATUS_STATS = [
  {
    label: 'Confirmadas',
    value: '682 (55%)',
    colorClass: 'bg-primary',
    textClass: 'text-primary',
    stroke: '#1A1817',
    dash: '241.9 439.82',
    offset: '0',
  },
  {
    label: 'Finalizadas',
    value: '372 (30%)',
    colorClass: 'bg-secondary',
    textClass: 'text-primary',
    stroke: '#725b38',
    dash: '131.95 439.82',
    offset: '-241.9',
  },
  {
    label: 'Sin confirmar',
    value: '112 (9%)',
    colorClass: 'bg-secondary-fixed-dim',
    textClass: 'text-primary',
    stroke: '#e0c298',
    dash: '39.58 439.82',
    offset: '-373.85',
  },
  {
    label: 'Canceladas',
    value: '74 (6%)',
    colorClass: 'bg-error',
    textClass: 'text-error',
    stroke: '#ba1a1a',
    dash: '26.39 439.82',
    offset: '-413.43',
  },
];

const OPERATOR_MAIL_STATS = [
  {
    label: 'Operador 1 · Sofía M.',
    value: '168 (35%)',
    colorClass: 'bg-primary',
    textClass: 'text-primary',
    labelClass: 'text-on-surface',
    stroke: '#1A1817',
    dash: '153.94 439.82',
    offset: '0',
  },
  {
    label: 'Operador 2 · Carlos R.',
    value: '144 (30%)',
    colorClass: 'bg-secondary',
    textClass: 'text-primary',
    labelClass: 'text-on-surface',
    stroke: '#725b38',
    dash: '131.95 439.82',
    offset: '-153.94',
  },
  {
    label: 'Operador 3 · Lucía F.',
    value: '115 (24%)',
    colorClass: 'bg-secondary-fixed-dim',
    textClass: 'text-primary',
    labelClass: 'text-on-surface',
    stroke: '#e0c298',
    dash: '105.56 439.82',
    offset: '-285.89',
  },
  {
    label: 'Estado Urgente',
    value: '53 (11%)',
    colorClass: 'bg-error',
    textClass: 'text-error font-semibold',
    labelClass: 'text-error font-semibold',
    stroke: '#ba1a1a',
    dash: '48.38 439.82',
    offset: '-391.45',
  },
];

const BUSINESS_UNITS = [
  {
    name: 'Habitaciones',
    amount: '$268,400 USD (64%)',
    pct: 64,
    barClass: 'bg-primary',
  },
  {
    name: 'Restaurante Gourmet',
    amount: '$83,700 USD (20%)',
    pct: 20,
    barClass: 'bg-secondary',
  },
  {
    name: 'Spa & Wellness',
    amount: '$41,850 USD (10%)',
    pct: 10,
    barClass: 'bg-secondary-fixed-dim',
  },
  {
    name: 'Eventos & Business',
    amount: '$24,550 USD (6%)',
    pct: 6,
    barClass: 'bg-outline',
  },
];

const ROOM_PERFORMANCE = [
  {
    category: 'Suite Presidencial',
    occupancy: '91.2%',
    avgRate: '$980 USD',
    profitability: '+14.8%',
  },
  {
    category: 'Suite Deluxe',
    occupancy: '88.5%',
    avgRate: '$540 USD',
    profitability: '+9.4%',
  },
  {
    category: 'Habitación Superior',
    occupancy: '85.0%',
    avgRate: '$320 USD',
    profitability: '+6.2%',
  },
  {
    category: 'Habitación Estándar',
    occupancy: '82.4%',
    avgRate: '$245 USD',
    profitability: '+3.9%',
  },
];

function DashboardAdmin() {
  const [dateRange, setDateRange] = useState('30d');
  const currentRangeMeta =
    DATE_RANGES.find((r) => r.id === dateRange) || DATE_RANGES[0];
  const kpis = KPI_BY_RANGE[dateRange] || KPI_BY_RANGE['30d'];

  const polylinePoints = MONTHLY_SERIES.map(
    (item) => `${item.x + 14},${item.lineY}`
  ).join(' ');

  return (
    <div className="space-y-8">
      {/* Cabecera y Selector de Rango */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-5">
        <div>
          <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary mb-1.5">
            PORTAL DE ADMINISTRADOR · HAUTE HOSPITALITY
          </p>
          <h1 className="font-serif text-3xl md:text-4xl font-normal text-primary tracking-tight">
            Dashboard Ejecutivo
          </h1>
        </div>

        <div
          aria-label="Selector de rango de fechas"
          role="group"
          className="inline-flex flex-wrap items-center bg-surface-container-low p-1 rounded-full border border-outline-variant/40 self-start md:self-auto"
        >
          {DATE_RANGES.map((range) => {
            const isActive = dateRange === range.id;
            return (
              <button
                key={range.id}
                type="button"
                onClick={() => setDateRange(range.id)}
                className={`px-4 py-2 rounded-full text-xs font-medium transition-all duration-200 cursor-pointer ${
                  isActive
                    ? 'bg-primary text-on-primary shadow-xs'
                    : 'text-on-surface-variant hover:text-primary'
                }`}
              >
                {range.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Fila Superior: 4 KPIs Estratégicos */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {kpis.map(({ label, value, delta, Icon }) => (
          <article
            key={label}
            className="bg-surface-container-lowest rounded-2xl p-5 border border-outline-variant/30 ambient-shadow flex flex-col justify-between transition-transform duration-300 hover:-translate-y-0.5"
          >
            <div className="flex items-start justify-between gap-2 mb-4">
              <span className="text-[10px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant leading-snug">
                {label}
              </span>
              <Icon
                className="w-4 h-4 text-secondary shrink-0 mt-0.5"
                aria-hidden="true"
              />
            </div>

            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-serif text-2xl xl:text-[26px] font-medium text-primary whitespace-nowrap">
                {value}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-secondary-container/70 text-on-secondary-fixed-variant text-[11px] font-semibold whitespace-nowrap">
                <TrendingUp className="w-3 h-3" aria-hidden="true" />
                {delta}
              </span>
            </div>

            <p className="text-xs text-on-surface-variant mt-2.5">
              {currentRangeMeta.compare}
            </p>
          </article>
        ))}
      </section>

      {/* Gráfico Principal: Evolución Mensual */}
      <section className="bg-surface-container-lowest rounded-2xl p-6 md:p-8 border border-outline-variant/30 ambient-shadow">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary mb-1">
              DESEMPEÑO HISTÓRICO
            </p>
            <h2 className="font-serif text-2xl font-semibold text-primary">
              Evolución de Ingresos y Ocupación Mensual
            </h2>
          </div>

          <div className="flex items-center gap-5 text-xs text-on-surface-variant">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-xs bg-primary inline-block" />
              <span>Ingresos (USD)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-4 h-0.5 bg-secondary inline-block" />
              <span>Ocupación (%)</span>
            </div>
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <svg
            aria-label="Gráfico de evolución de ingresos y ocupación mensual"
            className="w-full h-auto min-w-[540px]"
            role="img"
            viewBox="0 0 720 280"
          >
            {/* Líneas horizontales */}
            <line stroke="#e4e2df" strokeDasharray="3 3" x1="50" x2="690" y1="30" y2="30" />
            <line stroke="#e4e2df" strokeDasharray="3 3" x1="50" x2="690" y1="85" y2="85" />
            <line stroke="#e4e2df" strokeDasharray="3 3" x1="50" x2="690" y1="140" y2="140" />
            <line stroke="#e4e2df" strokeDasharray="3 3" x1="50" x2="690" y1="195" y2="195" />
            <line stroke="#c4c7c7" x1="50" x2="690" y1="240" y2="240" />

            {/* Etiquetas Eje Y */}
            <text className="fill-on-surface-variant text-[11px]" textAnchor="end" x="40" y="34">
              $450k
            </text>
            <text className="fill-on-surface-variant text-[11px]" textAnchor="end" x="40" y="89">
              $350k
            </text>
            <text className="fill-on-surface-variant text-[11px]" textAnchor="end" x="40" y="144">
              $250k
            </text>
            <text className="fill-on-surface-variant text-[11px]" textAnchor="end" x="40" y="199">
              $150k
            </text>

            {/* Barras */}
            {MONTHLY_SERIES.map((item) => (
              <rect
                key={item.month}
                fill={item.fill}
                height={item.h}
                rx="4"
                width="28"
                x={item.x}
                y={item.y}
              />
            ))}

            {/* Línea de tendencia */}
            <polyline
              fill="none"
              points={polylinePoints}
              stroke="#c5a880"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2.5"
            />

            {/* Puntos y etiquetas X */}
            {MONTHLY_SERIES.map((item) => (
              <g key={`${item.month}-dot`}>
                <circle
                  cx={item.x + 14}
                  cy={item.lineY}
                  fill={item.highlight ? '#725b38' : '#fbf9f6'}
                  r={item.highlight ? '4' : '3.5'}
                  stroke={item.highlight ? '#fbf9f6' : '#725b38'}
                  strokeWidth="2"
                />
                <text
                  className={
                    item.highlight
                      ? 'fill-primary font-semibold text-[11px]'
                      : 'fill-on-surface-variant text-[11px]'
                  }
                  textAnchor="middle"
                  x={item.x + 14}
                  y="262"
                >
                  {item.month}
                </text>
              </g>
            ))}
          </svg>
        </div>
      </section>

      {/* Fila Intermedia: 2 Gráficos Donut */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Donut 1: Estado de reservas */}
        <article className="bg-surface-container-lowest rounded-2xl p-6 md:p-8 border border-outline-variant/30 ambient-shadow">
          <div className="mb-6">
            <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary mb-1">
              GESTIÓN DE RESERVAS
            </p>
            <h2 className="font-serif text-2xl font-semibold text-primary">
              Estado de reservas
            </h2>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-8">
            <div className="relative w-44 h-44 shrink-0">
              <svg
                className="w-full h-full -rotate-90"
                viewBox="0 0 200 200"
                role="img"
                aria-label="Gráfico de estado de reservas"
              >
                {RESERVATION_STATUS_STATS.map((seg) => (
                  <circle
                    key={seg.label}
                    cx="100"
                    cy="100"
                    r="70"
                    fill="none"
                    stroke={seg.stroke}
                    strokeWidth="24"
                    strokeDasharray={seg.dash}
                    strokeDashoffset={seg.offset}
                  />
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                <span className="font-serif text-3xl font-medium text-primary">
                  1,240
                </span>
                <span className="text-[10px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant">
                  TOTALES
                </span>
              </div>
            </div>

            <div className="flex-1 w-full space-y-3 text-sm">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-outline-variant/30">
                <span className="text-xs font-medium text-on-surface-variant">
                  Reservas totales hechas
                </span>
                <span className="text-xs font-semibold text-primary whitespace-nowrap">
                  1,240 (100%)
                </span>
              </div>
              {RESERVATION_STATUS_STATS.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`w-3 h-3 rounded-xs shrink-0 ${item.colorClass}`}
                    />
                    <span className="text-sm text-on-surface">
                      {item.label}
                    </span>
                  </div>
                  <span
                    className={`text-xs font-medium whitespace-nowrap ${item.textClass}`}
                  >
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </article>

        {/* Donut 2: Rendimiento por Operador: Mails */}
        <article className="bg-surface-container-lowest rounded-2xl p-6 md:p-8 border border-outline-variant/30 ambient-shadow">
          <div className="mb-6">
            <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary mb-1">
              ATENCIÓN AL HUÉSPED
            </p>
            <h2 className="font-serif text-2xl font-semibold text-primary">
              Rendimiento por Operador: Mails
            </h2>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-8">
            <div className="relative w-44 h-44 shrink-0">
              <svg
                className="w-full h-full -rotate-90"
                viewBox="0 0 200 200"
                role="img"
                aria-label="Gráfico de rendimiento por operador en mails"
              >
                {OPERATOR_MAIL_STATS.map((seg) => (
                  <circle
                    key={seg.label}
                    cx="100"
                    cy="100"
                    r="70"
                    fill="none"
                    stroke={seg.stroke}
                    strokeWidth="24"
                    strokeDasharray={seg.dash}
                    strokeDashoffset={seg.offset}
                  />
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                <span className="font-serif text-3xl font-medium text-primary">
                  480
                </span>
                <span className="text-[10px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant">
                  MAILS
                </span>
              </div>
            </div>

            <div className="flex-1 w-full space-y-3 text-sm">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-outline-variant/30">
                <span className="text-xs font-medium text-on-surface-variant">
                  Total gestionado
                </span>
                <span className="text-xs font-semibold text-primary whitespace-nowrap">
                  480 (100%)
                </span>
              </div>
              {OPERATOR_MAIL_STATS.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`w-3 h-3 rounded-xs shrink-0 ${item.colorClass}`}
                    />
                    <span className={`text-sm ${item.labelClass}`}>
                      {item.label}
                    </span>
                  </div>
                  <span
                    className={`text-xs font-medium whitespace-nowrap ${item.textClass}`}
                  >
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </article>
      </section>

      {/* Fila Inferior: Desglose de Ingresos y Rendimiento por Tipo de Habitación */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <article className="bg-surface-container-lowest rounded-2xl p-6 md:p-8 border border-outline-variant/30 ambient-shadow">
          <div className="mb-6">
            <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary mb-1">
              DESGLOSE OPERATIVO
            </p>
            <h2 className="font-serif text-2xl font-semibold text-primary">
              Ingresos por Unidad de Negocio
            </h2>
          </div>

          <div className="space-y-5">
            {BUSINESS_UNITS.map((unit) => (
              <div key={unit.name}>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-sm font-semibold text-on-surface">
                    {unit.name}
                  </span>
                  <span className="text-xs font-medium text-primary whitespace-nowrap">
                    {unit.amount}
                  </span>
                </div>
                <div className="w-full h-2.5 bg-surface-container rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${unit.barClass}`}
                    style={{ width: `${unit.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="bg-surface-container-lowest rounded-2xl p-6 md:p-8 border border-outline-variant/30 ambient-shadow">
          <div className="mb-6">
            <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary mb-1">
              PORTAFOLIO DE SUITES
            </p>
            <h2 className="font-serif text-2xl font-semibold text-primary">
              Rendimiento por Tipo de Habitación
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-outline-variant/40">
                  <th className="pb-3 pr-3 text-[10px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant">
                    Categoría
                  </th>
                  <th className="pb-3 px-2 text-[10px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant text-right">
                    Ocupación
                  </th>
                  <th className="pb-3 px-2 text-[10px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant text-right whitespace-nowrap">
                    Tarifa Prom.
                  </th>
                  <th className="pb-3 pl-2 text-[10px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant text-right">
                    Rentabilidad
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/25">
                {ROOM_PERFORMANCE.map((row) => (
                  <tr
                    key={row.category}
                    className="hover:bg-surface-container-low/60 transition-colors"
                  >
                    <td className="py-4 pr-3 text-sm font-semibold text-primary">
                      {row.category}
                    </td>
                    <td className="py-4 px-2 text-sm text-on-surface text-right whitespace-nowrap">
                      {row.occupancy}
                    </td>
                    <td className="py-4 px-2 text-sm text-on-surface text-right whitespace-nowrap">
                      {row.avgRate}
                    </td>
                    <td className="py-4 pl-2 text-xs font-semibold text-secondary text-right whitespace-nowrap">
                      {row.profitability}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
      </section>
    </div>
  );
}

export default DashboardAdmin;
