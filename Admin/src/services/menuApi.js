const API_BASE_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

export function isBackendConfigured() {
  return Boolean(API_BASE_URL);
}

/**
 * Builds multipart/form-data so the actual uploaded image File (or existing image URL)
 * can be pushed directly to the Node backend to update the customer Frontend.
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

export async function pushMenuItemCreate(itemData) {
  if (!API_BASE_URL) {
    return { synced: false, mode: "local" };
  }

  const response = await fetch(`${API_BASE_URL}/menu`, {
    method: "POST",
    body: buildMenuFormData(itemData),
  });

  if (!response.ok) {
    throw new Error(`Backend rejected menu creation (${response.status})`);
  }

  const data = await response.json();
  return { synced: true, mode: "backend", item: data };
}

export async function pushMenuItemUpdate(itemId, updates) {
  if (!API_BASE_URL) {
    return { synced: false, mode: "local" };
  }

  const response = await fetch(`${API_BASE_URL}/menu/${encodeURIComponent(itemId)}`, {
    method: "PUT",
    body: buildMenuFormData(updates),
  });

  if (!response.ok) {
    throw new Error(`Backend rejected menu update (${response.status})`);
  }

  const data = await response.json();
  return { synced: true, mode: "backend", item: data };
}

export async function pushMenuAvailability(itemId, available) {
  if (!API_BASE_URL) {
    return { synced: false, mode: "local" };
  }

  const response = await fetch(
    `${API_BASE_URL}/menu/${encodeURIComponent(itemId)}/availability`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ available }),
    }
  );

  if (!response.ok) {
    throw new Error(`Backend rejected availability toggle (${response.status})`);
  }

  return { synced: true, mode: "backend" };
}

export async function pushMenuItemDelete(itemId) {
  if (!API_BASE_URL) {
    return { synced: false, mode: "local" };
  }

  const response = await fetch(`${API_BASE_URL}/menu/${encodeURIComponent(itemId)}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    throw new Error(`Backend rejected menu delete (${response.status})`);
  }

  return { synced: true, mode: "backend" };
}
