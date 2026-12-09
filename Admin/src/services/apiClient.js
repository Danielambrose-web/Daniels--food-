const API_BASE_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

export function isBackendConfigured() {
  return Boolean(API_BASE_URL);
}

export async function apiRequest(endpoint, options = {}) {
  if (!API_BASE_URL) {
    return { synced: false, mode: "local", data: null };
  }

  const { body, headers = {}, ...rest } = options;
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...rest,
    headers: isFormData
      ? headers
      : { "Content-Type": "application/json", ...headers },
    body,
  });

  if (!response.ok) {
    throw new Error(`Request failed (${response.status}) for ${endpoint}`);
  }

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json()
    : null;

  return { synced: true, mode: "backend", data };
}

export function readLocalStorage(key) {
  try {
    if (typeof window === "undefined") return null;
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function writeLocalStorage(key, value) {
  try {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or restricted mode errors
  }
}

export function removeLocalStorage(key) {
  try {
    if (typeof window === "undefined") return;
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage errors
  }
}
