import { useEffect, useMemo, useState } from "react";
import { AdminContext } from "./AdminContextInstance";
import { INITIAL_MENU_ITEMS, INITIAL_ORDERS } from "../data/initialData";
import { isBackendConfigured } from "../services/apiClient";
import {
  computeOrderCounts,
  fetchOrders,
  loadLocalOrders,
  patchOrderStatus,
  saveLocalOrders,
} from "../services/ordersService";
import {
  createMenuItemRemote,
  deleteMenuItemRemote,
  fetchMenuItems,
  loadFrequentImages,
  loadLocalMenuItems,
  saveFrequentImages,
  saveLocalMenuItems,
  toggleMenuAvailabilityRemote,
  updateMenuItemRemote,
  upsertFrequentImage,
} from "../services/menuService";
import { computeOverviewSummary } from "../services/overviewService";
import { computeAnalyticsSummary } from "../services/analyticsService";

export function AdminProvider({ children }) {
  const [orders, setOrders] = useState(loadLocalOrders);
  const [menuItems, setMenuItems] = useState(loadLocalMenuItems);
  const [frequentImages, setFrequentImages] = useState(() =>
    loadFrequentImages(menuItems)
  );
  const [readOrderAlerts, setReadOrderAlerts] = useState([]);
  const [syncNotice, setSyncNotice] = useState("");

  useEffect(() => {
    saveLocalOrders(orders);
  }, [orders]);

  useEffect(() => {
    saveLocalMenuItems(menuItems);
  }, [menuItems]);

  useEffect(() => {
    saveFrequentImages(frequentImages);
  }, [frequentImages]);

  // Hydrate from backend API when VITE_API_URL is configured
  useEffect(() => {
    if (!isBackendConfigured()) return undefined;
    let active = true;

    Promise.all([fetchOrders(), fetchMenuItems()])
      .then(([ordersRes, menuRes]) => {
        if (!active) return;
        if (ordersRes.synced) setOrders(ordersRes.orders);
        if (menuRes.synced) setMenuItems(menuRes.menuItems);
      })
      .catch(() => {
        // Retain local cached state when backend is unreachable
      });

    return () => {
      active = false;
    };
  }, []);

  const updateOrderStatus = async (orderId, nextStatus) => {
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId ? { ...order, status: nextStatus } : order
      )
    );

    try {
      await patchOrderStatus(orderId, nextStatus);
    } catch {
      // Keep optimistic status locally if backend is unreachable
    }
  };

  const acceptOrder = (orderId) => updateOrderStatus(orderId, "Preparing");

  const recordImageUsage = (imageSrc, imageName) => {
    if (!imageSrc) return;
    setFrequentImages((prev) =>
      upsertFrequentImage(prev, { src: imageSrc, name: imageName })
    );
  };

  const removeFrequentImage = (imageId) => {
    setFrequentImages((prev) => prev.filter((entry) => entry.id !== imageId));
  };

  const addMenuItem = async (itemData) => {
    const newItem = {
      id: `menu-${Date.now()}`,
      name: itemData.name.trim(),
      category: itemData.category.trim() || "Specials",
      price: Number(itemData.price) || 0,
      description: itemData.description?.trim() || "",
      emoji: itemData.emoji || "🍽️",
      image: itemData.image || "",
      imageName: itemData.imageName || itemData.name.trim(),
      accentBg: "#F3F2EE",
      available: itemData.available !== false,
      baseMonthlyUnits: 0,
      trend: 12,
      prepMinutes: Number(itemData.prepMinutes) || 20,
    };

    setMenuItems((prev) => [...prev, newItem]);
    if (newItem.image) {
      recordImageUsage(newItem.image, newItem.imageName);
    }

    try {
      const result = await createMenuItemRemote(itemData);
      if (result.synced && result.item?.image) {
        setMenuItems((prev) =>
          prev.map((item) =>
            item.id === newItem.id ? { ...item, image: result.item.image } : item
          )
        );
        setSyncNotice(`"${newItem.name}" pushed to backend.`);
      } else {
        setSyncNotice(`"${newItem.name}" saved locally (ready to push to backend).`);
      }
    } catch (error) {
      setSyncNotice(error.message || "Saved locally; backend sync pending.");
    }

    return newItem;
  };

  const updateMenuItem = async (itemId, updates) => {
    const previous = menuItems.find((item) => item.id === itemId);
    const cleanedUpdates = {
      name: updates.name?.trim() ?? previous?.name ?? "",
      category: updates.category?.trim() || previous?.category || "Specials",
      price:
        updates.price !== undefined
          ? Number(updates.price) || 0
          : previous?.price ?? 0,
      prepMinutes:
        updates.prepMinutes !== undefined
          ? Number(updates.prepMinutes) || 20
          : previous?.prepMinutes ?? 20,
      description:
        updates.description !== undefined
          ? updates.description.trim()
          : previous?.description || "",
      emoji: updates.emoji ?? previous?.emoji ?? "🍽️",
      image: updates.image !== undefined ? updates.image : previous?.image || "",
      imageName:
        updates.imageName !== undefined
          ? updates.imageName
          : previous?.imageName || updates.name?.trim() || "",
      available:
        updates.available !== undefined
          ? updates.available
          : previous?.available !== false,
    };

    setMenuItems((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, ...cleanedUpdates } : item
      )
    );

    if (cleanedUpdates.image) {
      recordImageUsage(
        cleanedUpdates.image,
        cleanedUpdates.imageName || cleanedUpdates.name
      );
    }

    try {
      const result = await updateMenuItemRemote(itemId, updates);
      if (result.synced && result.item?.image) {
        setMenuItems((prev) =>
          prev.map((item) =>
            item.id === itemId ? { ...item, image: result.item.image } : item
          )
        );
        setSyncNotice(`"${cleanedUpdates.name}" updated on backend.`);
      } else {
        setSyncNotice(`"${cleanedUpdates.name}" saved locally (ready to push to backend).`);
      }
    } catch (error) {
      setSyncNotice(error.message || "Saved locally; backend sync pending.");
    }
  };

  const toggleMenuItemAvailability = async (itemId) => {
    const target = menuItems.find((item) => item.id === itemId);
    const nextAvailable = target ? !target.available : true;

    setMenuItems((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, available: !item.available } : item
      )
    );

    try {
      await toggleMenuAvailabilityRemote(itemId, nextAvailable);
    } catch {
      // Keep local change intact if backend is offline
    }
  };

  const deleteMenuItem = async (itemId) => {
    setMenuItems((prev) => prev.filter((item) => item.id !== itemId));
    try {
      await deleteMenuItemRemote(itemId);
    } catch {
      // Keep local deletion intact if backend is offline
    }
  };

  const markAllAlertsRead = () => {
    setReadOrderAlerts(
      orders.filter((o) => o.status === "Pending").map((o) => o.id)
    );
  };

  const clearSyncNotice = () => setSyncNotice("");

  const resetDemoData = () => {
    setOrders(INITIAL_ORDERS);
    setMenuItems(INITIAL_MENU_ITEMS);
    setFrequentImages(loadFrequentImages(INITIAL_MENU_ITEMS));
    setReadOrderAlerts([]);
    setSyncNotice("");
  };

  const derived = useMemo(() => {
    const orderCounts = computeOrderCounts(orders);
    const overviewSummary = computeOverviewSummary({ orders, menuItems });
    const monthlyAnalytics = computeAnalyticsSummary({ orders, menuItems });

    const pendingOrders = orders.filter((order) => order.status === "Pending");
    const unreadAlertsCount = pendingOrders.filter(
      (order) => !readOrderAlerts.includes(order.id)
    ).length;

    return {
      orderCounts,
      pendingCount: orderCounts.Pending,
      ...overviewSummary,
      monthlyAnalytics,
      pendingOrders,
      unreadAlertsCount,
    };
  }, [orders, menuItems, readOrderAlerts]);

  return (
    <AdminContext.Provider
      value={{
        orders,
        menuItems,
        frequentImages,
        backendConfigured: isBackendConfigured(),
        syncNotice,
        clearSyncNotice,
        ...derived,
        updateOrderStatus,
        acceptOrder,
        addMenuItem,
        updateMenuItem,
        toggleMenuItemAvailability,
        deleteMenuItem,
        removeFrequentImage,
        markAllAlertsRead,
        resetDemoData,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}
