/**
 * ============================================================================
 * apiClient.js — Shared HTTP & LocalStorage Infrastructure Layer
 * ============================================================================
 *
 * Purpose in the Daniels food Admin architecture:
 *   All page-level data services (overviewService, ordersService, menuService,
 *   analyticsService) sit on top of this file so none of them duplicate fetch
 *   setup, header handling, error checking, or localStorage guards.
 *
 * Dual-mode design (Localhost-first -> Backend-ready):
 *   - While you are building without a running Node/Express server, VITE_API_URL
 *     is unset, so `isBackendConfigured()` returns `false` and the app persists
 *     everything in browser `localStorage` on localhost.
 *   - Once your Node backend is ready, set `VITE_API_URL=http://localhost:5000/api`
 *     in `Admin/.env` (and restart Vite). Every service will automatically switch
 *     to sending real HTTP requests to your API.
 */

// Vite exposes environment variables prefixed with `VITE_` via `import.meta.env`.
// Stripping any trailing slash ensures `${API_BASE_URL}${endpoint}` never has `//`.
const API_BASE_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

/**
 * Checks whether a backend API base URL has been configured in `.env`.
 * Page services call this before attempting network requests.
 *
 * @returns {boolean} `true` if `VITE_API_URL` is non-empty, otherwise `false`.
 */
export function isBackendConfigured() {
  return Boolean(API_BASE_URL);
}

/**
 * Sends an HTTP request to the configured Node backend.
 *
 * Key details:
 * 1. If no backend URL is configured, it short-circuits cleanly and returns
 *    `{ synced: false, mode: "local", data: null }` instead of throwing.
 * 2. Detects `FormData` bodies (used for food image file uploads): when sending
 *    `FormData`, we MUST NOT manually set `"Content-Type": "application/json"`,
 *    because the browser needs to automatically generate the
 *    `multipart/form-data; boundary=...` header for Node/Multer to parse files.
 * 3. Throws a descriptive `Error` on non-2xx HTTP status codes so callers can
 *    keep optimistic local state intact and display a helpful sync message.
 *
 * @param {string} endpoint - API path starting with `/` (e.g. `"/menu"`, `"/orders"`).
 * @param {RequestInit} [options={}] - Standard `fetch` options (`method`, `body`, `headers`, etc.).
 * @returns {Promise<{ synced: boolean, mode: "local" | "backend", data: any }>}
 */
export async function apiRequest(endpoint, options = {}) {
  if (!API_BASE_URL) {
    return { synced: false, mode: "local", data: null };
  }

  const { body, headers = {}, ...rest } = options;

  // `FormData` is used when pushing binary files (like uploaded food photos).
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...rest,
    headers: isFormData
      ? headers // Let the browser attach multipart boundary headers automatically
      : { "Content-Type": "application/json", ...headers },
    body,
  });

  // `fetch` only rejects on network failures, NOT on HTTP 4xx/5xx responses.
  // Checking `response.ok` ensures server validation/auth errors are caught properly.
  if (!response.ok) {
    throw new Error(`Request failed (${response.status}) for ${endpoint}`);
  }

  // Safely parse JSON only when the server actually returns a JSON payload
  // (e.g., DELETE endpoints often return 204 No Content with an empty body).
  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json()
    : null;

  return { synced: true, mode: "backend", data };
}

/**
 * Safely reads and JSON-parses a key from `window.localStorage`.
 * Guards against non-browser environments, missing keys, and corrupted JSON.
 *
 * @param {string} key - The storage key to read.
 * @returns {any | null} Parsed value, or `null` if missing/unreadable.
 */
export function readLocalStorage(key) {
  try {
    if (typeof window === "undefined") return null;
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/**
 * Safely serializes and saves a value to `window.localStorage`.
 * Wrapped in try/catch so storage quota limits or private browsing blocks
 * never crash the React UI.
 *
 * @param {string} key - The storage key to write.
 * @param {any} value - Any JSON-serializable data.
 */
export function writeLocalStorage(key, value) {
  try {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or restricted browser mode errors
  }
}

/**
 * Safely deletes a key from `window.localStorage` (used during cache migrations).
 *
 * @param {string} key - The storage key to remove.
 */
export function removeLocalStorage(key) {
  try {
    if (typeof window === "undefined") return;
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage errors
  }
}
