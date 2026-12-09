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

export function loadLocalMenuItems() {
  const saved = readLocalStorage(MENU_STORAGE_KEY);
  if (Array.isArray(saved)) {
    return saved;
  }

  // Migrate any user-created items from previous combined v3 key
  const prevCombined = readLocalStorage("daniels-food-admin-v3");
  if (prevCombined && Array.isArray(prevCombined.menuItems)) {
    writeLocalStorage(MENU_STORAGE_KEY, prevCombined.menuItems);
    return prevCombined.menuItems;
  }

  return INITIAL_MENU_ITEMS;
}

export function saveLocalMenuItems(menuItems) {
  writeLocalStorage(MENU_STORAGE_KEY, menuItems);
}

/**
 * Builds multipart/form-data so the actual uploaded image File (or existing image URL)
 * is pushed directly to the backend to update the customer Frontend.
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
    formData.append("image", itemData.imageFile);
  } else if (itemData.image) {
    formData.append("imageUrl", itemData.image);
  }

  return formData;
}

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

export async function toggleMenuAvailabilityRemote(itemId, available) {
  if (!isBackendConfigured()) {
    return { synced: false, mode: "local" };
  }

  return apiRequest(`/menu/${encodeURIComponent(itemId)}/availability`, {
    method: "PATCH",
    body: JSON.stringify({ available }),
  });
}

export async function deleteMenuItemRemote(itemId) {
  if (!isBackendConfigured()) {
    return { synced: false, mode: "local" };
  }

  return apiRequest(`/menu/${encodeURIComponent(itemId)}`, {
    method: "DELETE",
  });
}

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

export function getMenuCategories(menuItems = []) {
  return ["All", ...new Set(menuItems.map((item) => item.category))];
}

export {
  loadFrequentImages,
  saveFrequentImages,
  upsertFrequentImage,
};
