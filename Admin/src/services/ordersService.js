/**
 * ============================================================================
 * ordersService.js — Data Service Layer for the Orders Page
 * ============================================================================
 *
 * Purpose:
 *   Encapsulates all data persistence, API synchronization, filtering, and
 *   status-counting logic for `Admin/src/pages/Orders/Orders.jsx` and the
 *   Order Details modal (`OrderModal.jsx`).
 *
 * Storage & Backend Contract:
 *   - Localhost key: `"daniels-food-orders-v3"`
 *   - Backend endpoints (when `VITE_API_URL` is configured):
 *       GET   /orders              -> returns `Array<Order>`
 *       PATCH /orders/:id/status   -> body `{ status: "Preparing" | "Ready" | ... }`
 */

import { INITIAL_ORDERS } from "../data/initialData";
import {
  apiRequest,
  isBackendConfigured,
  readLocalStorage,
  removeLocalStorage,
  writeLocalStorage,
} from "./apiClient";

const ORDERS_STORAGE_KEY = "daniels-food-orders-v3";

// Earlier versions stored orders and menu items together under a single key.
// Removing old keys after migration prevents stale mock orders from lingering.
const LEGACY_COMBINED_KEYS = [
  "daniels-food-admin-v3",
  "daniels-food-admin-v2",
  "daniels-food-admin-v1",
];

/**
 * Loads orders from `localStorage` on localhost, migrating from the legacy
 * combined v3 key if present, or falling back to the 3 seeded `INITIAL_ORDERS`.
 *
 * @returns {Array<Object>} Saved or initial list of order objects.
 */
export function loadLocalOrders() {
  const saved = readLocalStorage(ORDERS_STORAGE_KEY);
  if (Array.isArray(saved)) {
    return saved;
  }

  // One-time migration from the previous combined storage format
  const prevCombined = readLocalStorage("daniels-food-admin-v3");
  if (prevCombined && Array.isArray(prevCombined.orders)) {
    writeLocalStorage(ORDERS_STORAGE_KEY, prevCombined.orders);
    return prevCombined.orders;
  }

  for (const legacyKey of LEGACY_COMBINED_KEYS) {
    removeLocalStorage(legacyKey);
  }

  return INITIAL_ORDERS;
}

/**
 * Persists the current orders array to `localStorage`.
 *
 * @param {Array<Object>} orders - Latest orders list.
 */
export function saveLocalOrders(orders) {
  writeLocalStorage(ORDERS_STORAGE_KEY, orders);
}

/**
 * Loads orders from the Node backend (`GET /orders`) when configured and caches
 * the response locally. Falls back to `loadLocalOrders()` in local-only mode.
 *
 * @returns {Promise<{ orders: Array<Object>, synced: boolean, mode: "local" | "backend" }>}
 */
export async function fetchOrders() {
  if (isBackendConfigured()) {
    const result = await apiRequest("/orders", { method: "GET" });
    if (Array.isArray(result.data)) {
      saveLocalOrders(result.data);
      return { orders: result.data, synced: true, mode: "backend" };
    }
  }

  return { orders: loadLocalOrders(), synced: false, mode: "local" };
}

/**
 * Pushes an order status transition (e.g. `Pending -> Preparing`) to the backend.
 * `encodeURIComponent(orderId)` safely encodes `#` in IDs like `"#0037"` into `%230037`
 * so the browser doesn't treat `#0037` as a URL hash fragment.
 *
 * @param {string} orderId - Order identifier (e.g. `"#0037"`).
 * @param {string} nextStatus - Target status (`"Preparing"`, `"Ready"`, `"Delivered"`, `"Cancelled"`).
 * @returns {Promise<{ synced: boolean, mode: "local" | "backend", data: any }>}
 */
export async function patchOrderStatus(orderId, nextStatus) {
  if (!isBackendConfigured()) {
    return { synced: false, mode: "local", data: null };
  }

  return apiRequest(`/orders/${encodeURIComponent(orderId)}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status: nextStatus }),
  });
}

/**
 * Counts how many orders are in each workflow bucket for the Orders filter tabs
 * (`All`, `Pending`, `Preparing`, `Ready`, `Delivered`) and sidebar badge (`Pending`).
 *
 * @param {Array<Object>} [orders=[]]
 * @returns {{ All: number, Pending: number, Preparing: number, Ready: number, Delivered: number, Cancelled: number }}
 */
export function computeOrderCounts(orders = []) {
  const counts = {
    All: orders.length,
    Pending: 0,
    Preparing: 0,
    Ready: 0,
    Delivered: 0,
    Cancelled: 0,
  };

  for (const order of orders) {
    if (counts[order.status] !== undefined) {
      counts[order.status] += 1;
    }
  }

  return counts;
}

/**
 * Filters orders by active status tab and live search text.
 * Matches against order number (`#0038`), customer name (`Emeka O.`), or dish summary.
 *
 * @param {Array<Object>} [orders=[]]
 * @param {{ status?: string, searchQuery?: string }} [filters={}]
 * @returns {Array<Object>} Filtered order rows.
 */
export function filterOrders(orders = [], { status = "All", searchQuery = "" } = {}) {
  const query = searchQuery.trim().toLowerCase();

  return orders.filter((order) => {
    const matchesStatus = status === "All" || order.status === status;
    if (!matchesStatus) return false;
    if (!query) return true;

    return (
      order.id.toLowerCase().includes(query) ||
      order.customer.toLowerCase().includes(query) ||
      (order.itemsSummary || "").toLowerCase().includes(query)
    );
  });
}
