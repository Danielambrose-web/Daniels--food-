import { INITIAL_ORDERS } from "../data/initialData";
import {
  apiRequest,
  isBackendConfigured,
  readLocalStorage,
  removeLocalStorage,
  writeLocalStorage,
} from "./apiClient";

const ORDERS_STORAGE_KEY = "daniels-food-orders-v3";
const LEGACY_COMBINED_KEYS = ["daniels-food-admin-v3", "daniels-food-admin-v2", "daniels-food-admin-v1"];

export function loadLocalOrders() {
  const saved = readLocalStorage(ORDERS_STORAGE_KEY);
  if (Array.isArray(saved)) {
    return saved;
  }

  // Migrate orders from previous combined v3 key if present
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

export function saveLocalOrders(orders) {
  writeLocalStorage(ORDERS_STORAGE_KEY, orders);
}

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

export async function patchOrderStatus(orderId, nextStatus) {
  if (!isBackendConfigured()) {
    return { synced: false, mode: "local" };
  }

  return apiRequest(`/orders/${encodeURIComponent(orderId)}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status: nextStatus }),
  });
}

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
