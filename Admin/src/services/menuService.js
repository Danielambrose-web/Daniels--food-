/**
 * ============================================================================
 * menuService.js — Data Service Layer for the Menu Items Page
 * ============================================================================
 *
 * Purpose:
 *   Manages everything related to `Admin/src/pages/MenuItems/MenuItems.jsx`
 *   and `MenuItemModal.jsx`:
 *   - Persisting menu items locally in `localStorage` (`"daniels-food-menu-v3"`)
 *   - Managing the localhost "Frequently Used Images" library (`utils/imageStorage.js`)
 *   - Packaging dish metadata + the actual uploaded `File` binary into `FormData`
 *     so your Node backend receives the real food image and updates the Frontend
 *   - Category extraction and search/category/availability filtering
 *
 * Backend Endpoints Expected (when `VITE_API_URL` is configured):
 *   GET    /menu                    -> returns `Array<MenuItem>`
 *   POST   /menu                    -> multipart/form-data (fields + `image` file or `imageUrl`)
 *   PUT    /menu/:id                -> multipart/form-data (fields + `image` file or `imageUrl`)
 *   PATCH  /menu/:id/availability   -> JSON `{ available: boolean }`
 *   DELETE /menu/:id                -> deletes menu item
 */

import { INITIAL_MENU_ITEMS } from "../data/initialData";
import {
  loadFrequentImages,
  saveFrequentImages,
  upsertFrequentImage,
} from "../utils/imageStorage";
import {
  apiRequest,
  isBackendConfigured,
  readLocalStorage,
  writeLocalStorage,
} from "./apiClient";

const MENU_STORAGE_KEY = "daniels-food-menu-v3";

/**
 * Loads saved menu items from `localStorage`, migrating any custom items from
 * the previous combined v3 key if present. Defaults to `INITIAL_MENU_ITEMS` (`[]`).
 *
 * @returns {Array<Object>} Menu items array.
 */
export function loadLocalMenuItems() {
  const saved = readLocalStorage(MENU_STORAGE_KEY);
  if (Array.isArray(saved)) {
    return saved;
  }

  // Migrate any user-created items from the previous combined storage key
  const prevCombined = readLocalStorage("daniels-food-admin-v3");
  if (prevCombined && Array.isArray(prevCombined.menuItems)) {
    writeLocalStorage(MENU_STORAGE_KEY, prevCombined.menuItems);
    return prevCombined.menuItems;
  }

  return INITIAL_MENU_ITEMS;
}

/**
 * Persists the menu items array to `localStorage`.
 *
 * @param {Array<Object>} menuItems
 */
export function saveLocalMenuItems(menuItems) {
  writeLocalStorage(MENU_STORAGE_KEY, menuItems);
}

/**
 * Builds a `FormData` payload for creating or updating a menu item on the backend.
 *
 * Why `FormData`?
 *   - On localhost (before backend), we store a compressed Data URL in `localStorage`
 *     for instant preview and Frequently Used Images reuse.
 *   - When pushing to your Node backend (e.g. using Multer + Cloudinary/disk storage),
 *     we attach the original `File` object (`itemData.imageFile`) under `"image"` so
 *     the server stores the real image file and returns a public URL for the Frontend.
 *   - If the admin reused a Frequently Used Image instead of picking a new file,
 *     we send `imageUrl` so the backend can reference that existing image URL.
 *
 * @param {Object} itemData - Menu item form payload.
 * @returns {FormData}
 */
export function buildMenuFormData(itemData) {
  const formData = new FormData();
  formData.append("name", itemData.name);
  formData.append("category", itemData.category);
  formData.append("price", String(itemData.price ?? 0));
  formData.append("prepMinutes", String(itemData.prepMinutes ?? 20));
  formData.append("description", itemData.description || "");
  formData.append("available", String(itemData.available !== false));

  if (itemData.imageFile instanceof File) {
    // Actual binary File uploaded from the admin's computer
    formData.append("image", itemData.imageFile);
  } else if (itemData.image) {
    // Reused image from Frequently Used Images or an existing URL
    formData.append("imageUrl", itemData.image);
  }

  return formData;
}

/**
 * Fetches menu items from the backend (`GET /menu`) when configured,
 * otherwise returns locally persisted menu items.
 *
 * @returns {Promise<{ menuItems: Array<Object>, synced: boolean, mode: "local" | "backend" }>}
 */
export async function fetchMenuItems() {
  if (isBackendConfigured()) {
    const result = await apiRequest("/menu", { method: "GET" });
    if (Array.isArray(result.data)) {
      saveLocalMenuItems(result.data);
      return { menuItems: result.data, synced: true, mode: "backend" };
    }
  }

  return { menuItems: loadLocalMenuItems(), synced: false, mode: "local" };
}

/**
 * Pushes a newly created menu item (including its uploaded `File` if present)
 * to `POST /menu` on the backend.
 *
 * @param {Object} itemData - Dish fields and optional `imageFile`.
 * @returns {Promise<{ synced: boolean, mode: "local" | "backend", item: Object | null }>}
 */
export async function createMenuItemRemote(itemData) {
  if (!isBackendConfigured()) {
    return { synced: false, mode: "local", item: null };
  }

  const result = await apiRequest("/menu", {
    method: "POST",
    body: buildMenuFormData(itemData),
  });

  return { synced: true, mode: "backend", item: result.data };
}

/**
 * Pushes menu item edits (including a new `imageFile` if replaced) to `PUT /menu/:id`.
 *
 * @param {string} itemId - ID of the menu item being edited.
 * @param {Object} updates - Updated dish fields and optional `imageFile`.
 * @returns {Promise<{ synced: boolean, mode: "local" | "backend", item: Object | null }>}
 */
export async function updateMenuItemRemote(itemId, updates) {
  if (!isBackendConfigured()) {
    return { synced: false, mode: "local", item: null };
  }

  const result = await apiRequest(`/menu/${encodeURIComponent(itemId)}`, {
    method: "PUT",
    body: buildMenuFormData(updates),
  });

  return { synced: true, mode: "backend", item: result.data };
}

/**
 * Syncs a quick availability switch toggle (`Available` / `Unavailable`)
 * with `PATCH /menu/:id/availability` without re-uploading the dish image.
 *
 * @param {string} itemId - Target menu item ID.
 * @param {boolean} available - New availability state.
 * @returns {Promise<{ synced: boolean, mode: "local" | "backend", data?: any }>}
 */
export async function toggleMenuAvailabilityRemote(itemId, available) {
  if (!isBackendConfigured()) {
    return { synced: false, mode: "local" };
  }

  return apiRequest(`/menu/${encodeURIComponent(itemId)}/availability`, {
    method: "PATCH",
    body: JSON.stringify({ available }),
  });
}

/**
 * Deletes a menu item on the backend via `DELETE /menu/:id`.
 *
 * @param {string} itemId - ID of the menu item to delete.
 * @returns {Promise<{ synced: boolean, mode: "local" | "backend", data?: any }>}
 */
export async function deleteMenuItemRemote(itemId) {
  if (!isBackendConfigured()) {
    return { synced: false, mode: "local" };
  }

  return apiRequest(`/menu/${encodeURIComponent(itemId)}`, {
    method: "DELETE",
  });
}

/**
 * Filters menu items by search text, selected category, and availability filter.
 * Used by the Menu Items toolbar search bar and Filter popover.
 *
 * @param {Array<Object>} [menuItems=[]]
 * @param {{ searchQuery?: string, category?: string, availability?: string }} [filters={}]
 * @returns {Array<Object>}
 */
export function filterMenuItems(
  menuItems = [],
  { searchQuery = "", category = "All", availability = "All" } = {}
) {
  const query = searchQuery.trim().toLowerCase();

  return menuItems.filter((item) => {
    if (category !== "All" && item.category !== category) return false;
    if (availability === "Available" && !item.available) return false;
    if (availability === "Unavailable" && item.available) return false;
    if (!query) return true;

    return (
      item.name.toLowerCase().includes(query) ||
      item.category.toLowerCase().includes(query) ||
      (item.description || "").toLowerCase().includes(query)
    );
  });
}

/**
 * Extracts unique category names from the current menu catalog and prepends `"All"`.
 *
 * @param {Array<Object>} [menuItems=[]]
 * @returns {Array<string>}
 */
export function getMenuCategories(menuItems = []) {
  return ["All", ...new Set(menuItems.map((item) => item.category))];
}

// Re-export localhost Frequent Image Library helpers so the Menu page and context
// only need to import menu-related operations from `menuService.js`.
export {
  loadFrequentImages,
  saveFrequentImages,
  upsertFrequentImage,
};
