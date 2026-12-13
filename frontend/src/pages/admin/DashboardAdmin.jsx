import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Banknote,
  Building2,
  Gem,
  Hotel,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import { formatARS } from '../../constants/roomsCatalog';
import { fetchDashboardAdminData } from '../../services/dashboardService';

const DATE_RANGES = [
  { id: '30d', label: 'Últimos 30 días' },
  { id: 'quarter', label: 'Este Trimestre' },
  { id: 'year', label: 'Año Actual' },
];

const KPI_ICONS = {
  occupancy: Hotel,
  revpar: Banknote,
  adr: Gem,
  revenue: Building2,
};

function DashboardAdmin() {
  const [dateRange, setDateRange] = useState('30d');
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  const requestIdRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    const currentRequestId = ++requestIdRef.current;

    async function run() {
      await Promise.resolve();
      if (cancelled) return;

      setLoading(true);
      setError('');

      try {
        const data = await fetchDashboardAdminData(dateRange);
        if (cancelled || currentRequestId !== requestIdRef.current) return;
        setDashboard(data);
      } catch (err) {
        if (cancelled || currentRequestId !== requestIdRef.current) return;
        setError(
          err instanceof Error
            ? err.message
            : 'No se pudieron consultar las métricas del dashboard.'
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
  }, [dateRange, refreshTick]);

  const polylinePoints = (dashboard?.monthlySeries ?? [])
    .map((item) => `${item.x + 14},${item.lineY}`)
    .join(' ');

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

        <div className="flex flex-wrap items-center gap-3 self-start md:self-auto">
          <button
            type="button"
            onClick={() => setRefreshTick((prev) => prev + 1)}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-surface-container-lowest border border-outline-variant/60 text-xs font-medium text-primary hover:border-secondary hover:text-secondary transition-colors cursor-pointer disabled:opacity-60"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Actualizar</span>
          </button>

          <div
            aria-label="Selector de rango de fechas"
            role="group"
            className="inline-flex flex-wrap items-center bg-surface-container-low p-1 rounded-full border border-outline-variant/40"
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
        </div>
      </section>

      {/* Error */}
      {error && (
        <section
          role="alert"
          className="bg-error-container/60 border border-error/30 rounded-2xl p-5 flex items-center gap-3 text-on-error-container"
        >
          <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
          <p className="text-xs font-medium">{error}</p>
        </section>
      )}

      {/* Loading inicial */}
      {loading && !dashboard ? (
        <div className="space-y-6">
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="bg-surface-container-lowest rounded-2xl p-5 border border-outline-variant/30 h-32 animate-pulse"
              />
            ))}
          </section>
          <section className="bg-surface-container-lowest rounded-2xl p-8 border border-outline-variant/30 h-72 animate-pulse" />
        </div>
      ) : (
        dashboard && (
          <>
            {/* Fila Superior: 4 KPIs Estratégicos */}
            <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
              {dashboard.kpis.map(({ key, label, value, delta }) => {
                const Icon = KPI_ICONS[key] || Hotel;
                return (
                  <article
                    key={key}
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
                      {dashboard.compareLabel}
                    </p>
                  </article>
                );
              })}
            </section>

            {/* Gráfico Principal: Evolución Mensual */}
            <section className="bg-surface-container-lowest rounded-2xl p-6 md:p-8 border border-outline-variant/30 ambient-shadow">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-secondary mb-1">
                    DESEMPEÑO HISTÓRICO (BASE DE DATOS)
                  </p>
                  <h2 className="font-serif text-2xl font-semibold text-primary">
                    Evolución de Ingresos y Ocupación Mensual
                  </h2>
                </div>

                <div className="flex items-center gap-5 text-xs text-on-surface-variant">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-xs bg-primary inline-block" />
                    <span>Ingresos (ARS)</span>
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
                  <line
                    stroke="#e4e2df"
                    strokeDasharray="3 3"
                    x1="58"
                    x2="690"
                    y1="30"
                    y2="30"
                  />
                  <line
                    stroke="#e4e2df"
                    strokeDasharray="3 3"
                    x1="58"
                    x2="690"
                    y1="85"
                    y2="85"
                  />
                  <line
                    stroke="#e4e2df"
                    strokeDasharray="3 3"
                    x1="58"
                    x2="690"
                    y1="140"
                    y2="140"
                  />
                  <line
                    stroke="#e4e2df"
                    strokeDasharray="3 3"
                    x1="58"
                    x2="690"
                    y1="195"
                    y2="195"
                  />
                  <line stroke="#c4c7c7" x1="58" x2="690" y1="240" y2="240" />

                  {/* Etiquetas Eje Y dinámicas */}
                  {dashboard.yTicks.map((tick) => (
                    <text
                      key={tick.y}
                      className="fill-on-surface-variant text-[11px]"
                      textAnchor="end"
                      x="50"
                      y={tick.y}
                    >
                      {tick.label}
                    </text>
                  ))}

                  {/* Barras */}
                  {dashboard.monthlySeries.map((item) => (
                    <rect
                      key={`${item.month}-${item.year}`}
                      fill={item.fill}
                      height={item.h}
                      rx="4"
                      width="28"
                      x={item.x}
                      y={item.y}
                    >
                      <title>
                        {`${item.month} ${item.year}: ${formatARS(
                          item.revenue
                        )} · Ocupación ${item.occupancyPct.toFixed(1)}%`}
                      </title>
                    </rect>
                  ))}

                  {/* Línea de tendencia */}
                  {polylinePoints && (
                    <polyline
                      fill="none"
                      points={polylinePoints}
                      stroke="#c5a880"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2.5"
                    />
                  )}

                  {/* Puntos y etiquetas X */}
                  {dashboard.monthlySeries.map((item) => (
                    <g key={`${item.month}-${item.year}-dot`}>
                      <circle
                        cx={item.x + 14}
                        cy={item.lineY}
                        fill={item.highlight ? '#725b38' : '#fbf9f6'}
                        r={item.highlight ? '4' : '3.5'}
                        stroke={item.highlight ? '#fbf9f6' : '#725b38'}
                        strokeWidth="2"
                      >
                        <title>
                          {`${item.month} ${item.year}: Ocupación ${item.occupancyPct.toFixed(
                            1
                          )}%`}
                        </title>
                      </circle>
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
                      <circle
                        cx="100"
                        cy="100"
                        r="70"
                        fill="none"
                        stroke="#e4e2df"
                        strokeWidth="24"
                      />
                      {dashboard.reservationStatusStats.map((seg) => (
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
                        {dashboard.totalReservationsInPeriod}
                      </span>
                      <span className="text-[10px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant">
                        TOTALES
                      </span>
                    </div>
                  </div>

                  <div className="flex-1 w-full space-y-3 text-sm">
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-outline-variant/30">
                      <span className="text-xs font-medium text-on-surface-variant">
                        Reservas en el período
                      </span>
                      <span className="text-xs font-semibold text-primary whitespace-nowrap">
                        {dashboard.totalReservationsInPeriod} (100%)
                      </span>
                    </div>
                    {dashboard.reservationStatusStats.length === 0 ? (
                      <p className="text-xs text-on-surface-variant py-2">
                        Sin reservas registradas en este rango de fechas.
                      </p>
                    ) : (
                      dashboard.reservationStatusStats.map((item) => (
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
                            {item.count} ({item.pct}%)
                          </span>
                        </div>
                      ))
                    )}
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
                      <circle
                        cx="100"
                        cy="100"
                        r="70"
                        fill="none"
                        stroke="#e4e2df"
                        strokeWidth="24"
                      />
                      {dashboard.operatorMailStats.map((seg) => (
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
                        {dashboard.totalMailActivity}
                      </span>
                      <span className="text-[10px] uppercase tracking-[0.14em] font-semibold text-on-surface-variant">
                        MAILS
                      </span>
                    </div>
                  </div>

                  <div className="flex-1 w-full space-y-3 text-sm">
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-outline-variant/30">
                      <span className="text-xs font-medium text-on-surface-variant">
                        Respuestas y urgentes
                      </span>
                      <span className="text-xs font-semibold text-primary whitespace-nowrap">
                        {dashboard.totalMailActivity} (100%)
                      </span>
                    </div>
                    {dashboard.operatorMailStats.length === 0 ? (
                      <p className="text-xs text-on-surface-variant py-2">
                        Sin respuestas ni consultas urgentes en este período.
                      </p>
                    ) : (
                      dashboard.operatorMailStats.map((item) => (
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
                            {item.count} ({item.pct}%)
                          </span>
                        </div>
                      ))
                    )}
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
                    Ingresos por Método de Pago
                  </h2>
                </div>

                {dashboard.paymentBreakdown.length === 0 ? (
                  <p className="text-sm text-on-surface-variant py-6">
                    No hay pagos aprobados registrados en el período
                    seleccionado.
                  </p>
                ) : (
                  <div className="space-y-5">
                    {dashboard.paymentBreakdown.map((unit) => (
                      <div key={unit.name}>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="text-sm font-semibold text-on-surface">
                            {unit.name}
                          </span>
                          <span className="text-xs font-medium text-primary whitespace-nowrap">
                            {formatARS(unit.amount)} ({unit.pct}%)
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
                )}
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
                          Ingresos
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant/25">
                      {dashboard.roomPerformance.length === 0 ? (
                        <tr>
                          <td
                            colSpan={4}
                            className="py-8 text-center text-sm text-on-surface-variant"
                          >
                            Sin categorías activas registradas en la base de
                            datos.
                          </td>
                        </tr>
                      ) : (
                        dashboard.roomPerformance.map((row) => (
                          <tr
                            key={row.category}
                            className="hover:bg-surface-container-low/60 transition-colors"
                          >
                            <td className="py-4 pr-3 text-sm font-semibold text-primary">
                              {row.category}{' '}
                              <span className="text-xs font-normal text-on-surface-variant">
                                ({row.roomsCount})
                              </span>
                            </td>
                            <td className="py-4 px-2 text-sm text-on-surface text-right whitespace-nowrap">
                              {row.occupancy}
                            </td>
                            <td className="py-4 px-2 text-sm text-on-surface text-right whitespace-nowrap">
                              {row.avgRate}
                            </td>
                            <td className="py-4 pl-2 text-xs font-semibold text-secondary text-right whitespace-nowrap">
                              {row.revenue} ({row.share})
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </article>
            </section>
          </>
        )
      )}
    </div>
  );
}

export default DashboardAdmin;
