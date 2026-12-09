/**
 * ============================================================================
 * analyticsService.js — Data Service Layer for the Analytics Page
 * ============================================================================
 *
 * Purpose:
 *   Powers `Admin/src/pages/Analytics/Analytics.jsx` by transforming raw orders
 *   and menu data into business insights:
 *   - Monthly KPI cards: Revenue this month, Orders this month, Avg. order value,
 *     and Order completion rate
 *   - Daily revenue bar chart (Mon–Sun)
 *   - Orders by time of day chart (8am–12am)
 *   - Best performing dishes table (units sold, revenue, trend %)
 *
 * Dual-mode behavior:
 *   - When `VITE_API_URL` is configured, `fetchAnalyticsSummary()` requests
 *     `GET /analytics` from the Node backend.
 *   - On localhost without a backend, `computeAnalyticsSummary()` computes all
 *     metrics directly from the current `orders` and `menuItems` state.
 */

import { ORDERS_BY_HOUR_BASE, WEEKLY_REVENUE_BASE } from "../data/initialData";
import { apiRequest, isBackendConfigured } from "./apiClient";
import { computeDishPerformance } from "./overviewService";

/**
 * Computes all KPIs, chart datasets, and top-dish rankings for the Analytics page.
 *
 * Calculations:
 * - `revenueThisMonth`: Total value of all non-cancelled orders.
 * - `ordersThisMonth`: Total number of orders recorded.
 * - `avgOrderValue`: `revenueThisMonth / activeOrderCount` (rounded to nearest Naira).
 * - `completionRate`: Percentage of orders that were NOT cancelled (1 decimal place).
 * - `bestPerformingDishes`: Top 5 dishes sorted by total revenue (`unitsSold * price`).
 *
 * @param {{ orders: Array, menuItems: Array }} params
 * @returns {Object} Structured Analytics DTO ready for charts and tables.
 */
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

  // Reuse shared dish aggregation and compute revenue per dish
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

  // Mark zero-revenue days as muted so the BarChart styles empty days subtly
  const dailyRevenue = [
    ...WEEKLY_REVENUE_BASE.map((day) => ({ ...day, muted: day.value === 0 })),
    {
      label: "Sun",
      value: totalRevenue,
      orders: activeOrderCount,
      muted: false,
    },
  ];

  // Off-peak time slots render in soft mint while peak service hours render in dark green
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

/**
 * Fetches pre-aggregated Analytics data from `GET /analytics` when a backend
 * is configured, or computes it locally from `orders` and `menuItems`.
 *
 * Expected Node backend response (`GET /analytics`):
 *   { revenueThisMonth, ordersThisMonth, avgOrderValue, completionRate,
 *     dailyRevenue, hourlyOrders, bestPerformingDishes }
 *
 * @param {{ orders: Array, menuItems: Array }} params
 * @returns {Promise<Object>} Analytics DTO tagged with `{ synced, mode }`.
 */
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
