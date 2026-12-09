const FREQUENT_IMAGES_KEY = "daniels-food-frequent-images-v1";
const MAX_DIMENSION = 640;
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_FREQUENT_IMAGES = 16;

export function compressImageFile(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type || !file.type.startsWith("image/")) {
      reject(new Error("Please select a valid image file (PNG, JPG, or WEBP)."));
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      reject(new Error("Image is too large. Please choose a file under 5 MB."));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read image file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Unsupported image format."));
      img.onload = () => {
        const scale = Math.min(1, MAX_DIMENSION / Math.max(img.width, img.height));
        const targetWidth = Math.max(1, Math.round(img.width * scale));
        const targetHeight = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement("canvas");
        canvas.width = targetWidth;
        canvas.height = targetHeight;

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve({ dataUrl: String(reader.result), fileName: file.name });
          return;
        }

        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
        // Preserve transparency for PNG/WEBP when needed, otherwise use compact JPEG
        const outputType = file.type === "image/png" ? "image/png" : "image/jpeg";
        const dataUrl = canvas.toDataURL(outputType, 0.82);

        resolve({
          dataUrl,
          fileName: file.name,
        });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function loadFrequentImages(menuItems = []) {
  try {
    if (typeof window === "undefined") return [];
    const raw = window.localStorage.getItem(FREQUENT_IMAGES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage read errors
  }

  // Seed from any existing menu items that already have images
  const seeded = [];
  for (const item of menuItems) {
    if (item.image) {
      seeded.push({
        id: `img-${item.id}`,
        src: item.image,
        name: item.imageName || item.name,
        usageCount: 1,
        lastUsedAt: Date.now(),
      });
    }
  }
  return seeded;
}

export function saveFrequentImages(images) {
  try {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(FREQUENT_IMAGES_KEY, JSON.stringify(images));
  } catch {
    // Ignore storage quota errors
  }
}

export function upsertFrequentImage(existingList, { src, name }) {
  if (!src) return existingList;

  const now = Date.now();
  const matchIndex = existingList.findIndex((entry) => entry.src === src);
  let nextList;

  if (matchIndex > -1) {
    nextList = existingList.map((entry, idx) =>
      idx === matchIndex
        ? {
            ...entry,
            name: name || entry.name,
            usageCount: (entry.usageCount || 1) + 1,
            lastUsedAt: now,
          }
        : entry
    );
  } else {
    nextList = [
      {
        id: `img-${now}`,
        src,
        name: name || "Food image",
        usageCount: 1,
        lastUsedAt: now,
      },
      ...existingList,
    ];
  }

  return nextList
    .sort((a, b) => b.usageCount - a.usageCount || b.lastUsedAt - a.lastUsedAt)
    .slice(0, MAX_FREQUENT_IMAGES);
}
