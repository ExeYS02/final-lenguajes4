import { supabase } from './supabaseClient';
import { formatARS } from '../constants/roomsCatalog';

const DONUT_CIRCUMFERENCE = 2 * Math.PI * 70; // 439.82297

const MONTH_SHORT_NAMES = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
];

const PAYMENT_METHOD_META = {
  tarjeta: { label: 'Tarjeta Crédito / Débito', barClass: 'bg-primary' },
  credito: { label: 'Tarjeta de Crédito', barClass: 'bg-primary' },
  debito: { label: 'Tarjeta de Débito', barClass: 'bg-primary' },
  transferencia: { label: 'Transferencia Bancaria', barClass: 'bg-secondary' },
  mercadopago: { label: 'Mercado Pago', barClass: 'bg-secondary-fixed-dim' },
  mercado_pago: { label: 'Mercado Pago', barClass: 'bg-secondary-fixed-dim' },
  efectivo: { label: 'Efectivo', barClass: 'bg-outline' },
};

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function parseISODate(iso) {
  if (!iso) return null;
  const str = String(iso).slice(0, 10);
  const [y, m, d] = str.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

function getPeriodBounds(rangeId) {
  const now = new Date();
  const today = startOfDay(now);
  const end = addDays(today, 1); // exclusivo

  if (rangeId === 'quarter') {
    const quarterStartMonth = Math.floor(today.getMonth() / 3) * 3;
    const start = new Date(today.getFullYear(), quarterStartMonth, 1);
    const days = Math.max(1, Math.round((end - start) / 86400000));
    const prevEnd = start;
    const prevStart = new Date(
      start.getFullYear(),
      start.getMonth() - 3,
      1
    );
    const prevDays = Math.max(1, Math.round((prevEnd - prevStart) / 86400000));
    return {
      start,
      end,
      days,
      prevStart,
      prevEnd,
      prevDays,
      revenueTitle: 'INGRESOS DEL TRIMESTRE',
      compareLabel: 'vs. trimestre anterior',
    };
  }

  if (rangeId === 'year') {
    const start = new Date(today.getFullYear(), 0, 1);
    const days = Math.max(1, Math.round((end - start) / 86400000));
    const prevStart = new Date(today.getFullYear() - 1, 0, 1);
    const prevEnd = new Date(today.getFullYear(), 0, 1);
    const prevDays = Math.max(1, Math.round((prevEnd - prevStart) / 86400000));
    return {
      start,
      end,
      days,
      prevStart,
      prevEnd,
      prevDays,
      revenueTitle: 'INGRESOS ACUMULADOS',
      compareLabel: 'vs. año anterior',
    };
  }

  // Default: últimos 30 días
  const start = addDays(end, -30);
  const prevEnd = start;
  const prevStart = addDays(prevEnd, -30);
  return {
    start,
    end,
    days: 30,
    prevStart,
    prevEnd,
    prevDays: 30,
    revenueTitle: 'INGRESOS ÚLTIMOS 30 DÍAS',
    compareLabel: 'vs. 30 días anteriores',
  };
}

function countOverlapNights(fechaIngreso, fechaEgreso, rangeStart, rangeEnd) {
  const ing = parseISODate(fechaIngreso);
  const egr = parseISODate(fechaEgreso);
  if (!ing || !egr || egr <= ing) return 0;
  const overlapStart = ing > rangeStart ? ing : rangeStart;
  const overlapEnd = egr < rangeEnd ? egr : rangeEnd;
  const diff = Math.round((overlapEnd - overlapStart) / 86400000);
  return diff > 0 ? diff : 0;
}

function formatDelta(current, previous) {
  if (previous <= 0 && current <= 0) return '0.0%';
  if (previous <= 0) return '+100%';
  const pct = ((current - previous) / previous) * 100;
  const sign = pct > 0 ? '+' : '';
  return `${sign}${pct.toFixed(1)}%`;
}

function formatCompactMoney(amount) {
  const n = Number(amount || 0);
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${Math.round(n / 1_000)}k`;
  return `$${Math.round(n)}`;
}

function buildDonutSegments(items, total) {
  if (total <= 0) return [];
  let accumulatedOffset = 0;
  return items.map((item) => {
    const ratio = item.count / total;
    const length = ratio * DONUT_CIRCUMFERENCE;
    const segment = {
      ...item,
      pct: Math.round(ratio * 100),
      dash: `${length.toFixed(2)} ${DONUT_CIRCUMFERENCE.toFixed(2)}`,
      offset: (-accumulatedOffset).toFixed(2),
    };
    accumulatedOffset += length;
    return segment;
  });
}

function isInWindow(dateStr, start, end) {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return false;
  return d >= start && d < end;
}

/**
 * Consulta Supabase y construye todas las métricas, gráficos y tablas del Dashboard Ejecutivo.
 */
export async function fetchDashboardAdminData(rangeId = '30d') {
  const bounds = getPeriodBounds(rangeId);

  const [habitacionesRes, reservasRes, pagosRes, consultasRes] =
    await Promise.all([
      supabase
        .from('habitaciones')
        .select('id, numero, nombre, tipo, precio_noche, estado, activa')
        .eq('activa', true),
      supabase
        .from('reservas')
        .select(
          'id, habitacion_id, fecha_ingreso, fecha_egreso, total, estado, created_at'
        ),
      supabase
        .from('pagos')
        .select('id, reserva_id, monto, metodo, estado, fecha_pago'),
      supabase
        .from('consultas')
        .select(
          'id, estado, created_at, respuestas_consulta(id, operador_id, fecha_envio, perfiles(nombre, apellido))'
        ),
    ]);

  if (habitacionesRes.error) {
    throw new Error(habitacionesRes.error.message);
  }
  if (reservasRes.error) {
    throw new Error(reservasRes.error.message);
  }
  if (pagosRes.error) {
    throw new Error(pagosRes.error.message);
  }
  if (consultasRes.error) {
    throw new Error(consultasRes.error.message);
  }

  const habitaciones = habitacionesRes.data ?? [];
  const reservas = reservasRes.data ?? [];
  const pagos = pagosRes.data ?? [];
  const consultas = consultasRes.data ?? [];

  const roomById = new Map(habitaciones.map((h) => [h.id, h]));
  const occupiedStatuses = new Set(['pendiente', 'confirmada', 'finalizada']);

  const computePeriodMetrics = (start, end, days) => {
    const activeRoomsCount = habitaciones.length;
    const totalRoomNightsCapacity = activeRoomsCount * days;

    let occupiedNights = 0;
    let totalReservaValue = 0;
    let totalReservaNights = 0;

    for (const r of reservas) {
      if (!occupiedStatuses.has(r.estado)) continue;
      const nights = countOverlapNights(
        r.fecha_ingreso,
        r.fecha_egreso,
        start,
        end
      );
      if (nights > 0) {
        occupiedNights += nights;
        const fullNights = Math.max(
          1,
          countOverlapNights(
            r.fecha_ingreso,
            r.fecha_egreso,
            new Date(2000, 0, 1),
            new Date(2100, 0, 1)
          )
        );
        const nightly = Number(r.total || 0) / fullNights;
        totalReservaValue += nightly * nights;
        totalReservaNights += nights;
      }
    }

    const approvedPayments = pagos.filter(
      (p) => p.estado === 'aprobado' && isInWindow(p.fecha_pago, start, end)
    );
    const revenue = approvedPayments.reduce(
      (acc, p) => acc + Number(p.monto || 0),
      0
    );

    const occupancyPct =
      totalRoomNightsCapacity > 0
        ? (occupiedNights / totalRoomNightsCapacity) * 100
        : 0;
    const revPar =
      totalRoomNightsCapacity > 0 ? revenue / totalRoomNightsCapacity : 0;
    const avgHabitacionRate =
      habitaciones.length > 0
        ? habitaciones.reduce((acc, h) => acc + Number(h.precio_noche || 0), 0) /
          habitaciones.length
        : 0;
    const adr =
      totalReservaNights > 0
        ? totalReservaValue / totalReservaNights
        : avgHabitacionRate;

    return { occupancyPct, revPar, adr, revenue };
  };

  const currentStats = computePeriodMetrics(
    bounds.start,
    bounds.end,
    bounds.days
  );
  const prevStats = computePeriodMetrics(
    bounds.prevStart,
    bounds.prevEnd,
    bounds.prevDays
  );

  const kpis = [
    {
      key: 'occupancy',
      label: 'TASA DE OCUPACIÓN',
      value: `${currentStats.occupancyPct.toFixed(1)}%`,
      delta: formatDelta(currentStats.occupancyPct, prevStats.occupancyPct),
    },
    {
      key: 'revpar',
      label: 'REVPAR · INGRESO POR HAB.',
      value: formatARS(Math.round(currentStats.revPar)),
      delta: formatDelta(currentStats.revPar, prevStats.revPar),
    },
    {
      key: 'adr',
      label: 'ADR · TARIFA DIARIA PROMEDIO',
      value: formatARS(Math.round(currentStats.adr)),
      delta: formatDelta(currentStats.adr, prevStats.adr),
    },
    {
      key: 'revenue',
      label: bounds.revenueTitle,
      value: formatARS(Math.round(currentStats.revenue)),
      delta: formatDelta(currentStats.revenue, prevStats.revenue),
    },
  ];

  // Serie mensual de los últimos 11 meses hasta el mes actual
  const now = new Date();
  const rawMonthly = [];
  for (let offset = 10; offset >= 0; offset -= 1) {
    const mStart = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const mEnd = new Date(now.getFullYear(), now.getMonth() - offset + 1, 1);
    const mDays = Math.round((mEnd - mStart) / 86400000);
    const monthRevenue = pagos
      .filter(
        (p) => p.estado === 'aprobado' && isInWindow(p.fecha_pago, mStart, mEnd)
      )
      .reduce((acc, p) => acc + Number(p.monto || 0), 0);

    let monthNights = 0;
    for (const r of reservas) {
      if (!occupiedStatuses.has(r.estado)) continue;
      monthNights += countOverlapNights(
        r.fecha_ingreso,
        r.fecha_egreso,
        mStart,
        mEnd
      );
    }
    const capacity = habitaciones.length * mDays;
    const monthOcc =
      capacity > 0 ? Math.min(100, (monthNights / capacity) * 100) : 0;

    rawMonthly.push({
      month: MONTH_SHORT_NAMES[mStart.getMonth()],
      year: mStart.getFullYear(),
      revenue: monthRevenue,
      occupancyPct: monthOcc,
      highlight: offset === 0,
    });
  }

  const maxMonthlyRevenue = Math.max(
    1,
    ...rawMonthly.map((m) => m.revenue)
  );
  const chartBaseY = 240;
  const chartTopY = 30;
  const chartHeight = chartBaseY - chartTopY;

  const monthlySeries = rawMonthly.map((m, idx) => {
    const x = 75 + idx * 55;
    const barHeight =
      m.revenue > 0
        ? Math.max(6, Math.round((m.revenue / maxMonthlyRevenue) * chartHeight))
        : 4;
    const y = chartBaseY - barHeight;
    const lineY = Math.round(
      chartBaseY - (m.occupancyPct / 100) * chartHeight
    );
    return {
      ...m,
      x,
      y,
      h: barHeight,
      lineY,
      fill: m.highlight ? '#1A1817' : m.occupancyPct >= 50 ? '#725b38' : '#1c1b1b',
    };
  });

  const yTicks = [1, 0.75, 0.5, 0.25].map((ratio, idx) => ({
    y: 34 + idx * 55,
    label: formatCompactMoney(maxMonthlyRevenue * ratio),
  }));

  // Donut 1: Estado de reservas (en el rango seleccionado o globales si se filtran por created_at/fechas)
  const reservasEnRango = reservas.filter(
    (r) =>
      isInWindow(r.created_at, bounds.start, bounds.end) ||
      countOverlapNights(
        r.fecha_ingreso,
        r.fecha_egreso,
        bounds.start,
        bounds.end
      ) > 0
  );

  const countStatus = (statuses) =>
    reservasEnRango.filter((r) => statuses.includes(r.estado)).length;

  const reservationStatsRaw = [
    {
      label: 'Confirmadas',
      count: countStatus(['confirmada']),
      colorClass: 'bg-primary',
      textClass: 'text-primary',
      stroke: '#1A1817',
    },
    {
      label: 'Finalizadas / Liberadas',
      count: countStatus(['finalizada', 'liberada']),
      colorClass: 'bg-secondary',
      textClass: 'text-primary',
      stroke: '#725b38',
    },
    {
      label: 'Pendientes',
      count: countStatus(['pendiente']),
      colorClass: 'bg-secondary-fixed-dim',
      textClass: 'text-primary',
      stroke: '#e0c298',
    },
    {
      label: 'Canceladas',
      count: countStatus(['cancelada']),
      colorClass: 'bg-error',
      textClass: 'text-error',
      stroke: '#ba1a1a',
    },
  ];
  const totalReservationsInPeriod = reservationStatsRaw.reduce(
    (acc, s) => acc + s.count,
    0
  );
  const reservationStatusStats = buildDonutSegments(
    reservationStatsRaw,
    totalReservationsInPeriod
  );

  // Donut 2: Rendimiento por Operador: Mails (respuestas_consulta + consultas urgentes)
  const operatorPalette = [
    { colorClass: 'bg-primary', textClass: 'text-primary', stroke: '#1A1817' },
    { colorClass: 'bg-secondary', textClass: 'text-primary', stroke: '#725b38' },
    {
      colorClass: 'bg-secondary-fixed-dim',
      textClass: 'text-primary',
      stroke: '#e0c298',
    },
    { colorClass: 'bg-outline', textClass: 'text-primary', stroke: '#747878' },
  ];

  const operatorCounts = new Map();
  for (const c of consultas) {
    for (const resp of c.respuestas_consulta ?? []) {
      if (!isInWindow(resp.fecha_envio, bounds.start, bounds.end)) continue;
      const opKey = resp.operador_id || 'sistema';
      const opName = resp.perfiles
        ? `${resp.perfiles.nombre ?? ''} ${resp.perfiles.apellido ?? ''}`.trim() ||
          'Operador'
        : 'Equipo Recepción';
      const current = operatorCounts.get(opKey) || { label: opName, count: 0 };
      current.count += 1;
      operatorCounts.set(opKey, current);
    }
  }

  const urgentPendingCount = consultas.filter(
    (c) =>
      c.estado === 'urgente' && isInWindow(c.created_at, bounds.start, bounds.end)
  ).length;

  const sortedOperators = [...operatorCounts.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, 3)
    .map((op, index) => ({
      ...op,
      labelClass: 'text-on-surface',
      ...operatorPalette[index % operatorPalette.length],
    }));

  const mailStatsRaw = [
    ...sortedOperators,
    {
      label: 'Consultas Urgentes',
      count: urgentPendingCount,
      colorClass: 'bg-error',
      textClass: 'text-error font-semibold',
      labelClass: 'text-error font-semibold',
      stroke: '#ba1a1a',
    },
  ];
  const totalMailActivity = mailStatsRaw.reduce((acc, m) => acc + m.count, 0);
  const operatorMailStats = buildDonutSegments(mailStatsRaw, totalMailActivity);

  // Desglose por Método de Pago (public.pagos aprobados en el período)
  const paymentTotals = new Map();
  let totalApprovedPeriod = 0;
  for (const p of pagos) {
    if (p.estado !== 'aprobado' || !isInWindow(p.fecha_pago, bounds.start, bounds.end)) {
      continue;
    }
    const key = String(p.metodo || 'otro').toLowerCase();
    const amount = Number(p.monto || 0);
    totalApprovedPeriod += amount;
    paymentTotals.set(key, (paymentTotals.get(key) || 0) + amount);
  }

  const paymentBreakdown = [...paymentTotals.entries()]
    .sort(([, a], [, b]) => b - a)
    .map(([methodKey, amount]) => {
      const meta = PAYMENT_METHOD_META[methodKey] || {
        label: methodKey,
        barClass: 'bg-outline',
      };
      const pct =
        totalApprovedPeriod > 0
          ? Math.round((amount / totalApprovedPeriod) * 100)
          : 0;
      return {
        name: meta.label,
        amount,
        pct,
        barClass: meta.barClass,
      };
    });

  // Rendimiento por Tipo de Habitación (public.habitaciones + public.reservas)
  const categoryMap = new Map();
  for (const h of habitaciones) {
    const category = h.tipo || 'Sin categoría';
    const entry = categoryMap.get(category) || {
      category,
      roomsCount: 0,
      priceSum: 0,
      occupiedNights: 0,
      revenue: 0,
    };
    entry.roomsCount += 1;
    entry.priceSum += Number(h.precio_noche || 0);
    categoryMap.set(category, entry);
  }

  for (const r of reservas) {
    if (!occupiedStatuses.has(r.estado)) continue;
    const room = roomById.get(r.habitacion_id);
    if (!room) continue;
    const nights = countOverlapNights(
      r.fecha_ingreso,
      r.fecha_egreso,
      bounds.start,
      bounds.end
    );
    if (nights <= 0) continue;

    const category = room.tipo || 'Sin categoría';
    const entry = categoryMap.get(category);
    if (!entry) continue;

    const fullNights = Math.max(
      1,
      countOverlapNights(
        r.fecha_ingreso,
        r.fecha_egreso,
        new Date(2000, 0, 1),
        new Date(2100, 0, 1)
      )
    );
    const nightly = Number(r.total || 0) / fullNights;
    entry.occupiedNights += nights;
    entry.revenue += nightly * nights;
  }

  const totalCategoryRevenue = [...categoryMap.values()].reduce(
    (acc, c) => acc + c.revenue,
    0
  );

  const roomPerformance = [...categoryMap.values()]
    .map((entry) => {
      const capacity = entry.roomsCount * bounds.days;
      const occupancyPct =
        capacity > 0 ? (entry.occupiedNights / capacity) * 100 : 0;
      const avgRate =
        entry.roomsCount > 0 ? entry.priceSum / entry.roomsCount : 0;
      const sharePct =
        totalCategoryRevenue > 0
          ? (entry.revenue / totalCategoryRevenue) * 100
          : 0;
      return {
        category: entry.category,
        roomsCount: entry.roomsCount,
        occupancy: `${occupancyPct.toFixed(1)}%`,
        avgRate: formatARS(Math.round(avgRate)),
        revenue: formatARS(Math.round(entry.revenue)),
        share: `${sharePct.toFixed(1)}%`,
      };
    })
    .sort((a, b) => b.roomsCount - a.roomsCount);

  return {
    compareLabel: bounds.compareLabel,
    kpis,
    monthlySeries,
    yTicks,
    reservationStatusStats,
    totalReservationsInPeriod,
    operatorMailStats,
    totalMailActivity,
    paymentBreakdown,
    roomPerformance,
  };
}
