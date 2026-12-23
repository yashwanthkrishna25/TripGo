import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = process.env.VERCEL
  ? path.join("/tmp", "tripgo-data")
  : path.join(__dirname, "data");
const ORDERS_FILE = path.join(DATA_DIR, "orders.json");

let state = {
  orders: {},
  processedDeliveries: [],
};

function loadInitialState() {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    if (fs.existsSync(ORDERS_FILE)) {
      const raw = fs.readFileSync(ORDERS_FILE, "utf8");
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        state = {
          orders: parsed.orders || {},
          processedDeliveries: Array.isArray(parsed.processedDeliveries)
            ? parsed.processedDeliveries.slice(-2000)
            : [],
        };
      }
    }
  } catch (err) {
    console.warn("Order store init warning:", err?.message);
  }
}

loadInitialState();

function persist() {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(ORDERS_FILE, JSON.stringify(state, null, 2), "utf8");
  } catch (err) {
    console.warn("Order store persist warning:", err?.message);
  }
}

export function upsertServerOrder(orderId, patch) {
  const existing = state.orders[orderId] || { orderId, createdAtMs: Date.now() };
  state.orders[orderId] = {
    ...existing,
    ...patch,
    updatedAtMs: Date.now(),
  };
  persist();
  return state.orders[orderId];
}

export function getServerOrder(orderId) {
  return state.orders[orderId] || null;
}

export function listServerOrders() {
  return Object.values(state.orders).sort(
    (a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0)
  );
}

export function hasProcessedDelivery(deliveryId) {
  return Boolean(deliveryId && state.processedDeliveries.includes(deliveryId));
}

export function markDeliveryProcessed(deliveryId) {
  if (!deliveryId) return;
  if (!state.processedDeliveries.includes(deliveryId)) {
    state.processedDeliveries.push(deliveryId);
    if (state.processedDeliveries.length > 2000) {
      state.processedDeliveries = state.processedDeliveries.slice(-2000);
    }
    persist();
  }
}
