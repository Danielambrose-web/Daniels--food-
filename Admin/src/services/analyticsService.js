import { ORDERS_BY_HOUR_BASE, WEEKLY_REVENUE_BASE } from "../data/initialData";
import { apiRequest, isBackendConfigured } from "./apiClient";
import { computeDishPerformance } from "./overviewService";

export function computeAnalyticsSummary({ orders = [], menuItems = [] }) {
  let totalRevenue = 0;
  let activeOrderCount = 0;
  let cancelledCount = 0;

  for (const order of orders) {
    if (order.status === "Cancelled") {
      cancelledCount += 1;
    } else {
      totalRevenue += Number(order.total) || 0;
      activeOrderCount += 1;
    }
  }

  const avgOrderValue =
    activeOrderCount > 0 ? Math.round(totalRevenue / activeOrderCount) : 0;

  const completionRate =
    orders.length > 0
      ? (((orders.length - cancelledCount) / orders.length) * 100).toFixed(1)
      : "0.0";

  const dishStats = computeDishPerformance({ orders, menuItems });
  const bestPerformingDishes = dishStats
    .map((dish) => {
      const unitsSold = (dish.baseMonthlyUnits || 0) + dish.liveQty;
      return {
        ...dish,
        unitsSold,
        revenue: unitsSold * dish.price,
      };
    })
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  const dailyRevenue = [
    ...WEEKLY_REVENUE_BASE.map((day) => ({ ...day, muted: day.value === 0 })),
    {
      label: "Sun",
      value: totalRevenue,
      orders: activeOrderCount,
      muted: false,
    },
  ];

  const hourlyOrders = ORDERS_BY_HOUR_BASE.map((slot) => ({
    ...slot,
    muted: !slot.peak,
  }));

  return {
    revenueThisMonth: totalRevenue,
    ordersThisMonth: orders.length,
    avgOrderValue,
    completionRate,
    dailyRevenue,
    hourlyOrders,
    bestPerformingDishes,
  };
}

export async function fetchAnalyticsSummary({ orders = [], menuItems = [] }) {
  if (isBackendConfigured()) {
    const result = await apiRequest("/analytics", { method: "GET" });
    if (result.data) {
      return { ...result.data, synced: true, mode: "backend" };
    }
  }

  return {
    ...computeAnalyticsSummary({ orders, menuItems }),
    synced: false,
    mode: "local",
  };
}
