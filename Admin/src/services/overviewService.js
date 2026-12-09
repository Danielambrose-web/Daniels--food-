import { WEEKLY_REVENUE_BASE } from "../data/initialData";
import { apiRequest, isBackendConfigured } from "./apiClient";

export function computeDishPerformance({ orders = [], menuItems = [] }) {
  const dishUnitsToday = {};

  for (const order of orders) {
    if (order.status === "Cancelled") continue;
    for (const line of order.items || []) {
      dishUnitsToday[line.name] =
        (dishUnitsToday[line.name] || 0) + (Number(line.quantity) || 1);
    }
  }

  return menuItems
    .map((item) => {
      const liveQty = dishUnitsToday[item.name] || 0;
      const ordersCount = liveQty;
      return {
        id: item.id,
        name: item.name,
        category: item.category,
        emoji: item.emoji,
        image: item.image || "",
        ordersCount,
        price: item.price,
        baseMonthlyUnits: item.baseMonthlyUnits || 0,
        trend: item.trend ?? 8,
        liveQty,
      };
    })
    .sort((a, b) => b.ordersCount - a.ordersCount);
}

export function computeOverviewSummary({ orders = [], menuItems = [] }) {
  let todayRevenue = 0;
  let activeOrderCount = 0;
  let prepSum = 0;
  const activeCustomers = new Set();

  for (const order of orders) {
    if (order.status !== "Cancelled") {
      todayRevenue += Number(order.total) || 0;
      activeOrderCount += 1;
      prepSum += Number(order.prepMinutes) || 24;
      if (order.customer) activeCustomers.add(order.customer);
    }
  }

  const avgPrepMinutes =
    activeOrderCount > 0 ? Math.round(prepSum / activeOrderCount) : 0;

  const dishStats = computeDishPerformance({ orders, menuItems });
  const maxDishCount = Math.max(dishStats[0]?.ordersCount || 0, 1);

  const topDishesToday = dishStats.slice(0, 5).map((dish) => ({
    ...dish,
    ratio: dish.ordersCount > 0 ? Math.max(0.18, dish.ordersCount / maxDishCount) : 0.18,
  }));

  const weeklyRevenue = [
    ...WEEKLY_REVENUE_BASE,
    {
      label: "Sun",
      value: todayRevenue,
      orders: activeOrderCount,
      muted: false,
    },
  ];

  return {
    todayRevenue,
    totalOrdersToday: orders.length,
    avgPrepMinutes,
    customersToday: activeCustomers.size,
    recentOrders: orders.slice(0, 5),
    topDishesToday,
    weeklyRevenue,
  };
}

export async function fetchOverviewSummary({ orders = [], menuItems = [] }) {
  if (isBackendConfigured()) {
    const result = await apiRequest("/overview", { method: "GET" });
    if (result.data) {
      return { ...result.data, synced: true, mode: "backend" };
    }
  }

  return {
    ...computeOverviewSummary({ orders, menuItems }),
    synced: false,
    mode: "local",
  };
}
