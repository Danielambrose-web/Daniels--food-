/**
 * ============================================================================
 * overviewService.js — Data Service Layer for the Overview Page
 * ============================================================================
 *
 * Purpose:
 *   Powers the main Overview dashboard (`Admin/src/pages/Overview/Overview.jsx`):
 *   - Top 4 KPI StatCards: Revenue today, Total orders, Avg. prep time, Customers today
 *   - Recent Orders preview table (top 5 newest orders)
 *   - Top Dishes Today ranking with progress bar ratios
 *   - Revenue This Week bar chart (Mon–Sun)
 *
 * How it works:
 *   - `computeDishPerformance()` and `computeOverviewSummary()` derive real-time
 *     KPIs directly from the live `orders` and `menuItems` arrays whenever an order
 *     status changes or a menu item is updated.
 *   - `fetchOverviewSummary()` optionally calls `GET /overview` on your Node
 *     backend when `VITE_API_URL` is set, falling back to `computeOverviewSummary()`
 *     on localhost.
 */

import { WEEKLY_REVENUE_BASE } from "../data/initialData";
import { apiRequest, isBackendConfigured } from "./apiClient";

/**
 * Aggregates live order line items against the current menu catalog to rank dishes.
 * Shared by both `overviewService.js` and `analyticsService.js` so dish ranking
 * logic lives in one place.
 *
 * Notes:
 * - Cancelled orders are excluded so cancelled items do not inflate dish demand.
 * - Preserves `image` and `emoji` so UI cards can display either uploaded food
 *   photos or fallback icons.
 *
 * @param {{ orders: Array, menuItems: Array }} params
 * @returns {Array<Object>} Dishes sorted from highest `ordersCount` to lowest.
 */
export function computeDishPerformance({ orders = [], menuItems = [] }) {
  // Build a lookup map: { "Jollof Rice": 3, "Suya Platter": 2, ... }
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

/**
 * Computes the complete Overview dashboard summary DTO from current state.
 *
 * Calculations:
 * - `todayRevenue`: Sum of `order.total` for all non-cancelled orders.
 * - `totalOrdersToday`: Total number of orders in the queue (including all statuses).
 * - `avgPrepMinutes`: Mean `prepMinutes` across non-cancelled orders.
 * - `customersToday`: Count of unique customer names from non-cancelled orders.
 * - `recentOrders`: First 5 orders (assumed newest-first).
 * - `topDishesToday`: Top 5 dishes with normalized `ratio` (0.18..1.0) for progress bars.
 * - `weeklyRevenue`: Mon–Sat baseline slots + live Sunday slot driven by `todayRevenue`.
 *
 * @param {{ orders: Array, menuItems: Array }} params
 * @returns {Object} Overview metrics and chart/list datasets.
 */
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
  // Avoid dividing by zero when no dishes have orders yet
  const maxDishCount = Math.max(dishStats[0]?.ordersCount || 0, 1);

  const topDishesToday = dishStats.slice(0, 5).map((dish) => ({
    ...dish,
    // Keep a minimum 18% bar fill so ranked items remain visually legible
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

/**
 * Fetches Overview summary data from the backend (`GET /overview`) when available,
 * or computes it locally from the provided `orders` and `menuItems`.
 *
 * Expected Node backend response (`GET /overview`):
 *   { todayRevenue, totalOrdersToday, avgPrepMinutes, customersToday,
 *     recentOrders, topDishesToday, weeklyRevenue }
 *
 * @param {{ orders: Array, menuItems: Array }} params
 * @returns {Promise<Object>} Overview summary tagged with `{ synced, mode }`.
 */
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
