import { useEffect, useMemo, useState } from "react";
import { AdminContext } from "./AdminContextInstance";
import {
  INITIAL_MENU_ITEMS,
  INITIAL_ORDERS,
  ORDERS_BY_HOUR_BASE,
  WEEKLY_REVENUE_BASE,
} from "../data/initialData";
import {
  loadFrequentImages,
  saveFrequentImages,
  upsertFrequentImage,
} from "../utils/imageStorage";
import {
  isBackendConfigured,
  pushMenuAvailability,
  pushMenuItemCreate,
  pushMenuItemDelete,
  pushMenuItemUpdate,
} from "../services/menuApi";

const STORAGE_KEY = "daniels-food-admin-v2";
const LEGACY_STORAGE_KEY = "daniels-food-admin-v1";
const TEMP_SEED_IDS = new Set([
  "menu-1",
  "menu-2",
  "menu-3",
  "menu-4",
  "menu-5",
  "menu-6",
  "menu-7",
]);

function loadInitialState() {
  try {
    if (typeof window === "undefined") {
      return { orders: INITIAL_ORDERS, menuItems: INITIAL_MENU_ITEMS };
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        orders:
          Array.isArray(parsed.orders) && parsed.orders.length > 0
            ? parsed.orders
            : INITIAL_ORDERS,
        menuItems: Array.isArray(parsed.menuItems)
          ? parsed.menuItems
          : INITIAL_MENU_ITEMS,
      };
    }

    // Migrate from v1 while clearing out temporary seed menu items
    const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacyRaw) {
      const legacyParsed = JSON.parse(legacyRaw);
      const customItems = Array.isArray(legacyParsed.menuItems)
        ? legacyParsed.menuItems.filter((item) => !TEMP_SEED_IDS.has(item.id))
        : INITIAL_MENU_ITEMS;
      window.localStorage.removeItem(LEGACY_STORAGE_KEY);
      return {
        orders:
          Array.isArray(legacyParsed.orders) && legacyParsed.orders.length > 0
            ? legacyParsed.orders
            : INITIAL_ORDERS,
        menuItems: customItems,
      };
    }

    return { orders: INITIAL_ORDERS, menuItems: INITIAL_MENU_ITEMS };
  } catch {
    return { orders: INITIAL_ORDERS, menuItems: INITIAL_MENU_ITEMS };
  }
}

export function AdminProvider({ children }) {
  const [initial] = useState(loadInitialState);
  const [orders, setOrders] = useState(initial.orders);
  const [menuItems, setMenuItems] = useState(initial.menuItems);
  const [frequentImages, setFrequentImages] = useState(() =>
    loadFrequentImages(initial.menuItems)
  );
  const [readOrderAlerts, setReadOrderAlerts] = useState([]);
  const [syncNotice, setSyncNotice] = useState("");

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ orders, menuItems })
      );
    } catch {
      // Ignore storage quota / privacy mode restrictions
    }
  }, [orders, menuItems]);

  useEffect(() => {
    saveFrequentImages(frequentImages);
  }, [frequentImages]);

  const updateOrderStatus = (orderId, nextStatus) => {
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId ? { ...order, status: nextStatus } : order
      )
    );
  };

  const acceptOrder = (orderId) => {
    updateOrderStatus(orderId, "Preparing");
  };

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
      const result = await pushMenuItemCreate(itemData);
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
      const result = await pushMenuItemUpdate(itemId, updates);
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
      await pushMenuAvailability(itemId, nextAvailable);
    } catch {
      // Keep local change intact if backend is offline
    }
  };

  const deleteMenuItem = async (itemId) => {
    setMenuItems((prev) => prev.filter((item) => item.id !== itemId));
    try {
      await pushMenuItemDelete(itemId);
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
    const orderCounts = {
      All: orders.length,
      Pending: 0,
      Preparing: 0,
      Ready: 0,
      Delivered: 0,
      Cancelled: 0,
    };

    let todayRevenue = 0;
    let activeOrderCount = 0;
    let prepSum = 0;
    const dishUnitsToday = {};

    for (const order of orders) {
      if (orderCounts[order.status] !== undefined) {
        orderCounts[order.status] += 1;
      }
      if (order.status !== "Cancelled") {
        todayRevenue += Number(order.total) || 0;
        activeOrderCount += 1;
        prepSum += Number(order.prepMinutes) || 24;

        for (const line of order.items || []) {
          const key = line.name;
          dishUnitsToday[key] =
            (dishUnitsToday[key] || 0) + (Number(line.quantity) || 1);
        }
      }
    }

    const avgPrepMinutes =
      activeOrderCount > 0 ? Math.round(prepSum / activeOrderCount) : 0;

    const recentOrders = orders.slice(0, 5);

    const baselineTodayOrders = {
      "Jollof Rice": 27,
      "Suya Platter": 19,
      "Egusi Soup": 18,
      "Grilled Chicken": 14,
      "Pepper Soup": 12,
    };

    const dishStats = menuItems
      .map((item) => {
        const liveQty = dishUnitsToday[item.name] || 0;
        const ordersCount = (baselineTodayOrders[item.name] || 4) + liveQty;
        return {
          id: item.id,
          name: item.name,
          category: item.category,
          emoji: item.emoji,
          image: item.image || "",
          ordersCount,
          price: item.price,
          baseMonthlyUnits: item.baseMonthlyUnits || 0,
          trend: item.trend ?? 8,
          liveQty,
        };
      })
      .sort((a, b) => b.ordersCount - a.ordersCount);

    const maxDishCount = dishStats[0]?.ordersCount || 1;
    const topDishesToday = dishStats.slice(0, 5).map((dish) => ({
      ...dish,
      ratio: Math.max(0.18, dish.ordersCount / maxDishCount),
    }));

    const weeklyRevenue = [
      ...WEEKLY_REVENUE_BASE,
      {
        label: "Sun",
        value: Math.round(todayRevenue * 0.42),
        orders: activeOrderCount,
        muted: true,
      },
    ];

    const revenueThisMonth = 1555500 + todayRevenue;
    const ordersThisMonth = 1004 + orders.length;
    const avgOrderValue =
      activeOrderCount > 0 ? Math.round(todayRevenue / activeOrderCount) : 0;
    const completionRate =
      orders.length > 0
        ? (((orders.length - orderCounts.Cancelled) / orders.length) * 100).toFixed(1)
        : "0.0";

    const bestPerformingDishes = [...dishStats]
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

    const pendingOrders = orders.filter((order) => order.status === "Pending");
    const unreadAlertsCount = pendingOrders.filter(
      (order) => !readOrderAlerts.includes(order.id)
    ).length;

    return {
      orderCounts,
      pendingCount: orderCounts.Pending,
      todayRevenue,
      totalOrdersToday: orders.length,
      avgPrepMinutes,
      customersToday: 104 + orders.length,
      recentOrders,
      topDishesToday,
      weeklyRevenue,
      monthlyAnalytics: {
        revenueThisMonth,
        ordersThisMonth,
        avgOrderValue,
        completionRate,
        hourlyOrders: ORDERS_BY_HOUR_BASE,
        bestPerformingDishes,
      },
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
