const DAY_MS = 24 * 60 * 60 * 1000;

export const startOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

export const getSummaryWindowBounds = (now: Date, days: number) => {
  const currentStart = startOfDay(new Date(now.getTime() - (days - 1) * DAY_MS));
  const previousStart = new Date(currentStart.getTime() - days * DAY_MS);

  return {
    currentStart,
    previousStart,
  };
};

// Postgres numeric values arrive as strings.
type NumericLike = number | string;

export const getDeltaPercent = (current: NumericLike, previous: NumericLike) => {
  const currentNumber = Number(current);
  const previousNumber = Number(previous);

  if (previousNumber === 0) {
    return currentNumber === 0 ? 0 : 100;
  }

  return ((currentNumber - previousNumber) / previousNumber) * 100;
};

type ChartItem = {
  date: string;
  revenueCents: number | string;
  orders: number | string;
};

export const normalizeRevenueByDay = (chart: ChartItem[]) =>
  chart.map((item) => ({
    date: item.date,
    revenueCents: Number(item.revenueCents),
    orders: Number(item.orders),
  }));

export type OrderQueryRow = {
  current_revenue: string;
  previous_revenue: string;
  current_paid_orders: number;
  previous_paid_orders: number;
  chart: ChartItem[];
};

export const buildSummaryResponse = ({
  now,
  days,
  orderRow,
  activeProducts,
  customers,
}: {
  now: Date;
  days: number;
  orderRow: OrderQueryRow;
  activeProducts: number;
  customers: number;
}) => {
  const currentRevenue = orderRow.current_revenue;
  const currentPaidOrders = orderRow.current_paid_orders;
  const previousPaidOrders = orderRow.previous_paid_orders;

  return {
    generatedAt: now.toISOString(),
    windowDays: days,
    kpis: {
      totalRevenueCents: Number(currentRevenue),
      revenueDeltaPct: getDeltaPercent(orderRow.current_revenue, orderRow.previous_revenue),
      paidOrders: currentPaidOrders,
      paidOrdersDeltaPct: getDeltaPercent(currentPaidOrders, previousPaidOrders),
      activeProducts,
      customers,
    },
    chart: {
      revenueByDay: normalizeRevenueByDay(orderRow.chart),
    },
  };
};
