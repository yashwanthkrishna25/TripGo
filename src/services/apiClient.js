// Client connector for TripGo Express Backend (/api -> http://localhost:8787 via Vite proxy)
const API_BASE = import.meta.env.VITE_API_BASE_URL || "";

async function requestJson(path, options = {}, timeoutMs = 4500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(`${API_BASE}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
    });
    const data = await resp.json().catch(() => ({}));
    return { ok: resp.ok, status: resp.status, data };
  } catch (err) {
    return { ok: false, status: 0, error: err?.message || "Backend unreachable" };
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchConnectorStatus() {
  const res = await requestJson("/api/connectors/status", { method: "GET" }, 2500);
  if (!res.ok) return { backendOnline: false, connectors: {} };
  return { backendOnline: true, connectors: res.data?.connectors || {} };
}

export async function authenticateAdminBackend({ idToken, username, password } = {}) {
  return requestJson("/api/connectors/auth", {
    method: "POST",
    body: JSON.stringify({ idToken, username, password }),
  }, 6000);
}

export async function saveBackendConnectors(adminToken, values) {
  return requestJson("/api/connectors/save", {
    method: "POST",
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ values }),
  }, 6000);
}

export async function testBackendConnector(adminToken, connector, testEmail = "") {
  return requestJson("/api/connectors/test", {
    method: "POST",
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ connector, testEmail }),
  }, 12000);
}

export async function createBackendOrder(payload) {
  return requestJson("/api/payments/create-order", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function pollBackendOrderStatus(orderId) {
  if (!orderId) return { ok: false };
  return requestJson(`/api/payments/order/${encodeURIComponent(orderId)}`, { method: "GET" }, 2500);
}

export async function submitUtrForVerification(payload) {
  return requestJson("/api/payments/submit-utr", {
    method: "POST",
    body: JSON.stringify(payload),
  }, 6000);
}

export async function adminVerifyOrderUtr(adminToken, orderId) {
  return requestJson("/api/payments/admin/verify-utr", {
    method: "POST",
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ orderId }),
  }, 6000);
}

export async function createRazorpayRouteOrder(payload) {
  return requestJson("/api/payments/razorpay/create-order", {
    method: "POST",
    body: JSON.stringify(payload),
  }, 8000);
}

export async function verifyRazorpayPayment(payload) {
  return requestJson("/api/payments/razorpay/verify", {
    method: "POST",
    body: JSON.stringify(payload),
  }, 8000);
}

export async function dispatchServerNotifications(payload) {
  return requestJson("/api/notifications/dispatch", {
    method: "POST",
    body: JSON.stringify(payload),
  }, 6000);
}

export async function searchLiveFlights(payload) {
  return requestJson("/api/providers/flights/search", {
    method: "POST",
    body: JSON.stringify(payload),
  }, 10000);
}

export async function searchLiveHotels(payload) {
  return requestJson("/api/providers/hotels/search", {
    method: "POST",
    body: JSON.stringify(payload),
  }, 10000);
}

export async function searchLiveTrains(payload) {
  return requestJson("/api/providers/trains/search", {
    method: "POST",
    body: JSON.stringify(payload),
  }, 10000);
}

export async function searchLiveBuses(payload) {
  return requestJson("/api/providers/buses/search", {
    method: "POST",
    body: JSON.stringify(payload),
  }, 10000);
}

export async function estimateLocalRides(payload) {
  return requestJson("/api/providers/rides/estimate", {
    method: "POST",
    body: JSON.stringify(payload),
  }, 10000);
}

export async function fetchPublicFeedback() {
  return requestJson("/api/feedback", { method: "GET" }, 5000);
}

export async function postCustomerFeedback(payload) {
  return requestJson("/api/feedback", {
    method: "POST",
    body: JSON.stringify(payload),
  }, 6000);
}

export async function deleteBackendFeedback(adminToken, id) {
  return requestJson(`/api/feedback/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${adminToken}` },
  }, 6000);
}
