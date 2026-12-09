export const INITIAL_MENU_ITEMS = [];

export const INITIAL_ORDERS = [
  {
    id: "#0038",
    customer: "Emeka O.",
    phone: "+234 803 412 8890",
    email: "emeka.o@example.com",
    orderType: "Delivery",
    address: "14 Admiralty Way, Lekki Phase 1, Lagos",
    itemsSummary: "Jollof Rice, Chicken",
    items: [
      { name: "Jollof Rice", quantity: 1, price: 3500 },
      { name: "Chicken Side", quantity: 1, price: 1300 },
    ],
    total: 4800,
    status: "Preparing",
    minutesAgo: 2,
    prepMinutes: 22,
    notes: "Extra plantain on the side.",
  },
  {
    id: "#0037",
    customer: "Fatima B.",
    phone: "+234 809 224 1901",
    email: "fatima.b@example.com",
    orderType: "Delivery",
    address: "22 Adeola Odeku, Victoria Island, Lagos",
    itemsSummary: "Suya Platter ×2",
    items: [{ name: "Suya Platter", quantity: 2, price: 3600 }],
    total: 7200,
    status: "Pending",
    minutesAgo: 8,
    prepMinutes: 25,
    notes: "Keep yaji spice separate.",
  },
  {
    id: "#0036",
    customer: "Chidi N.",
    phone: "+234 802 998 3310",
    email: "chidi.n@example.com",
    orderType: "Pickup",
    address: "Pickup at Daniels Kitchen",
    itemsSummary: "Egusi Soup, Eba",
    items: [{ name: "Egusi Soup", quantity: 1, price: 3500 }],
    total: 3500,
    status: "Ready",
    minutesAgo: 14,
    prepMinutes: 24,
    notes: "Soft eba wrap please.",
  },
];

export const WEEKLY_REVENUE_BASE = [
  { label: "Mon", value: 0, orders: 0 },
  { label: "Tue", value: 0, orders: 0 },
  { label: "Wed", value: 0, orders: 0 },
  { label: "Thu", value: 0, orders: 0 },
  { label: "Fri", value: 0, orders: 0 },
  { label: "Sat", value: 0, orders: 0 },
];

export const ORDERS_BY_HOUR_BASE = [
  { label: "8am", value: 0, peak: false },
  { label: "10", value: 0, peak: false },
  { label: "12", value: 1, peak: true },
  { label: "2pm", value: 1, peak: true },
  { label: "4", value: 1, peak: true },
  { label: "6", value: 0, peak: false },
  { label: "8", value: 0, peak: false },
  { label: "10", value: 0, peak: false },
  { label: "12am", value: 0, peak: false },
];

export const ORDER_STATUS_FLOW = {
  Pending: ["Preparing", "Cancelled"],
  Preparing: ["Ready", "Cancelled"],
  Ready: ["Delivered"],
  Delivered: [],
  Cancelled: [],
};
