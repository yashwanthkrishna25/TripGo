import crypto from "node:crypto";
import express from "express";
import {
  getServerOrder,
  hasProcessedDelivery,
  listServerOrders,
  markDeliveryProcessed,
  upsertServerOrder,
} from "../storage.js";
import { sendAutomatedNotifications } from "./notifications.js";
import { requireAdmin } from "./connectors.js";
import { issueCarrierBookingForOrder } from "./providers.js";

const router = express.Router();

function isStrictNpciUtrServer(rawUtr = "") {
  const utr = String(rawUtr || "").trim();
  if (!/^[3-6]\d{11}$/.test(utr)) {
    return {
      valid: false,
      reason: "Invalid NPCI RRN/UTR. Real UPI UTRs are 12 digits matching active bank prefixes (3xxx–6xxx).",
    };
  }
  if (/(\d)\1{2,}/.test(utr)) {
    return { valid: false, reason: "Synthetic repeated digits rejected. Enter your genuine bank UTR." };
  }
  if (new Set(utr.split("")).size < 7) {
    return { valid: false, reason: "Low-entropy synthetic UTR rejected. Complete real UPI payment first." };
  }
  const asc = "0123456789";
  const desc = "9876543210";
  for (let i = 0; i <= utr.length - 4; i += 1) {
    const chunk = utr.slice(i, i + 4);
    if (asc.includes(chunk) || desc.includes(chunk)) {
      return { valid: false, reason: "Sequential digit pattern rejected. Enter your authentic UPI UTR." };
    }
  }
  return { valid: true, reason: "" };
}

function safeCompare(a = "", b = "") {
  const bufA = Buffer.from(String(a), "utf8");
  const bufB = Buffer.from(String(b), "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

// 1. Register or initiate a server-tracked TripGo payment order
router.post("/create-order", express.json(), async (req, res) => {
  try {
    const {
      orderId,
      itemTitle,
      destination,
      bookingType = "hotel",
      baseAmount = 0,
      platformFee = 0,
      discountAmount = 0,
      finalAmount = 0,
      currency = "INR",
      method = "UPI",
      customerPhone = "",
      customerEmail = "",
      customerName = "",
      travelDate = "",
      seatPreference = "",
    } = req.body || {};

    if (!orderId || Number(finalAmount) < 0) {
      return res.status(400).json({ error: "orderId and valid finalAmount are required." });
    }

    const existing = getServerOrder(orderId);
    if (existing && Number(existing.amount) !== Number(finalAmount)) {
      return res.status(409).json({
        error: "ORDER_AMOUNT_MISMATCH",
        message: "Order ID already registered with a different amount.",
      });
    }

    const order = upsertServerOrder(orderId, {
      orderId,
      itemTitle,
      destination,
      bookingType,
      baseAmount: Number(baseAmount),
      platformFee: Number(platformFee),
      discountAmount: Number(discountAmount),
      amount: Number(finalAmount),
      amountPaise: Math.round(Number(finalAmount) * 100),
      currency,
      method,
      customerPhone,
      customerEmail,
      customerName,
      travelDate,
      seatPreference,
      settlementState: Number(finalAmount) === 0 ? "RECONCILED" : "PENDING",
      gateway: "TRIPGO_BACKEND",
    });

    // Forward order intent to local YouPI-PG V2 REST API (/api/v1/payments) if configured & running
    const youpiUrl = process.env.YOUPI_PG_URL || process.env.VITE_YOUPI_PG_URL;
    const youpiMerchantId = process.env.YOUPI_MERCHANT_ID || "00000000-0000-0000-0000-000000000001";
    const youpiMerchantKey = process.env.YOUPI_MERCHANT_API_KEY || "";
    let youpiSession = null;
    if (youpiUrl && youpiMerchantKey && method === "UPI" && Number(finalAmount) > 0) {
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 1800);
        const yResp = await fetch(`${youpiUrl}/api/v1/payments`, {
          method: "POST",
          signal: ctrl.signal,
          headers: {
            "Content-Type": "application/json",
            "X-Merchant-Id": youpiMerchantId,
            "X-Merchant-Key": youpiMerchantKey,
          },
          body: JSON.stringify({
            orderId,
            amount: Number(finalAmount),
            currency,
            customerEmail,
            customerPhone,
          }),
        });
        clearTimeout(timer);
        if (yResp.ok) {
          youpiSession = await yResp.json().catch(() => null);
        }
      } catch {
        // YouPI-PG daemon optional
      }
    }

    return res.json({ ok: true, order, youpiSession });
  } catch (err) {
    return res.status(500).json({ error: err?.message || "Failed to create order" });
  }
});

// 2. Razorpay Order + Route Split Transfer Creator
router.post("/razorpay/create-order", express.json(), async (req, res) => {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    return res.status(503).json({
      configured: false,
      error: "RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET not configured in .env.local",
    });
  }

  try {
    const {
      orderId,
      baseAmount = 0,
      platformFee = 0,
      finalAmount = 0,
      currency = "INR",
      itemTitle = "TripGo Booking",
      partnerAccountId = process.env.RAZORPAY_PARTNER_ACCOUNT_ID || "",
    } = req.body || {};

    const amountPaise = Math.max(100, Math.round(Number(finalAmount) * 100));
    const partnerPaise = Math.max(0, Math.round(Number(baseAmount) * 100));

    const payload = {
      amount: amountPaise,
      currency,
      receipt: orderId || `TG_${Date.now()}`,
      notes: { itemTitle, platformFee: String(platformFee) },
    };

    // Automatic Split Settlement via Razorpay Route when Partner Linked Account ID is set
    if (partnerAccountId && partnerPaise > 0 && partnerPaise < amountPaise) {
      payload.transfers = [
        {
          account: partnerAccountId,
          amount: partnerPaise,
          currency,
          notes: { purpose: "Carrier / Hotel Net Settlement" },
          on_hold: 0,
        },
      ];
    }

    const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const rResp = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${auth}`,
      },
      body: JSON.stringify(payload),
    });

    const data = await rResp.json();
    if (!rResp.ok) {
      return res.status(rResp.status).json({ error: data?.error?.description || "Razorpay error" });
    }

    upsertServerOrder(orderId || data.id, {
      orderId: orderId || data.id,
      razorpayOrderId: data.id,
      amount: Number(finalAmount),
      amountPaise,
      currency,
      platformFee: Number(platformFee),
      splitTransferConfigured: Boolean(payload.transfers?.length),
      settlementState: "PENDING",
      gateway: "RAZORPAY_ROUTE",
    });

    return res.json({ ok: true, keyId, razorpayOrder: data });
  } catch (err) {
    return res.status(500).json({ error: err?.message || "Razorpay order failed" });
  }
});

// 3. Razorpay Signature Verification (Server-Side HMAC-SHA256)
router.post("/razorpay/verify", express.json(), async (req, res) => {
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) {
    return res.status(503).json({ error: "Razorpay secret not configured." });
  }
  const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
  const expected = crypto
    .createHmac("sha256", keySecret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest("hex");

  if (!safeCompare(razorpay_signature || "", expected)) {
    return res.status(401).json({ error: "Invalid Razorpay payment signature" });
  }

  let updated = upsertServerOrder(orderId || razorpay_order_id, {
    razorpayOrderId: razorpay_order_id,
    razorpayPaymentId: razorpay_payment_id,
    event: "CAPTURED",
    settlementState: "RECONCILED",
    verifiedServerSide: true,
  });

  const fulfillment = await issueCarrierBookingForOrder(updated).catch(() => null);
  if (fulfillment?.issued) {
    updated = upsertServerOrder(updated.orderId, {
      carrierPnr: fulfillment.carrierPnr,
      carrierProvider: fulfillment.provider,
      carrierFulfillmentStatus: "ISSUED",
    });
  }

  if (updated.customerEmail || updated.customerPhone) {
    sendAutomatedNotifications(updated).catch(() => {});
  }

  return res.json({ ok: true, order: updated });
});

// 4. YouPI-PG V2 Signed Server-to-Server Webhook (RAW UNPARSED BYTES HMAC-SHA256)
router.post(
  "/youpi-webhook",
  express.raw({ type: "application/json" }),
  async (req, res) => {
    const secret = process.env.YOUPI_WEBHOOK_SECRET || "";
    if (!secret) {
      return res.status(503).json({ error: "YOUPI_WEBHOOK_SECRET not configured on server." });
    }

    const rawBody = req.body;
    const sigV1 = String(req.headers["x-gateway-signature"] || "");
    const sigV2 = String(req.headers["x-gateway-signature-v2"] || "");
    const timestampHeader = String(req.headers["x-gateway-timestamp"] || "");
    const deliveryId = String(req.headers["x-gateway-delivery-id"] || "");

    const expectedV1 =
      "sha256=" + crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
    const v1Valid = safeCompare(sigV1, expectedV1);

    let v2Valid = true;
    if (sigV2 && timestampHeader) {
      const expectedV2 =
        "sha256=" +
        crypto
          .createHmac("sha256", secret)
          .update(Buffer.concat([Buffer.from(`${timestampHeader}.`, "utf8"), rawBody]))
          .digest("hex");
      v2Valid = safeCompare(sigV2, expectedV2);
    }

    if (!v1Valid || !v2Valid) {
      return res.status(401).json({ error: "Invalid YouPI webhook HMAC signature" });
    }

    const payload = JSON.parse(rawBody.toString("utf8"));
    const dedupeKey = deliveryId || payload.deliveryId;
    if (hasProcessedDelivery(dedupeKey)) {
      return res.status(200).json({ received: true, deduplicated: true });
    }

    const existing = getServerOrder(payload.orderId);
    if (existing && payload.amountPaise && Number(existing.amountPaise) !== Number(payload.amountPaise)) {
      return res.status(409).json({ error: "ORDER_AMOUNT_MISMATCH" });
    }

    const isReconciledUpi =
      payload.event === "RECONCILED" &&
      payload.method === "UPI" &&
      payload.settlementState === "RECONCILED";

    let updated = upsertServerOrder(payload.orderId, {
      orderId: payload.orderId,
      utr: payload.utr || existing?.utr || "",
      paymentId: payload.paymentId || existing?.paymentId || "",
      amount: Number(payload.amount || existing?.amount || 0),
      amountPaise: Number(payload.amountPaise || existing?.amountPaise || 0),
      method: payload.method || existing?.method || "UPI",
      event: payload.event,
      settlementState: isReconciledUpi ? "RECONCILED" : payload.settlementState || "NOT_RECONCILED",
      verificationTag: payload.verificationTag || "",
      verifiedWebhook: true,
    });

    markDeliveryProcessed(dedupeKey);

    if (isReconciledUpi) {
      const fulfillment = await issueCarrierBookingForOrder(updated).catch(() => null);
      if (fulfillment?.issued) {
        updated = upsertServerOrder(updated.orderId, {
          carrierPnr: fulfillment.carrierPnr,
          carrierProvider: fulfillment.provider,
          carrierFulfillmentStatus: "ISSUED",
        });
      }
      if (updated.customerEmail || updated.customerPhone) {
        sendAutomatedNotifications(updated).catch(() => {});
      }
    }

    return res.status(200).json({ received: true, settlementState: updated.settlementState });
  }
);

// 5. Submit genuine customer 12-digit UTR (Replay-checked; stays PENDING until Admin / Bank verifies)
router.post("/submit-utr", express.json(), (req, res) => {
  const { orderId, utr, finalAmount, currency = "INR" } = req.body || {};
  if (!orderId || !utr) {
    return res.status(400).json({ error: "orderId and 12-digit utr are required." });
  }
  const check = isStrictNpciUtrServer(utr);
  if (!check.valid) {
    return res.status(400).json({ error: check.reason });
  }

  const cleanUtr = String(utr).trim();
  const duplicate = listServerOrders().find(
    (o) => o.utr === cleanUtr && o.orderId !== orderId
  );
  if (duplicate) {
    return res.status(409).json({
      error: "DUPLICATE_UTR_REJECTED",
      message: `UTR ${cleanUtr} was already submitted on order ${duplicate.orderId}. Each UPI transfer has a unique UTR.`,
    });
  }

  const existing = getServerOrder(orderId);
  if (existing && finalAmount !== undefined && Number(existing.amount) !== Number(finalAmount)) {
    return res.status(409).json({ error: "ORDER_AMOUNT_MISMATCH" });
  }

  const updated = upsertServerOrder(orderId, {
    orderId,
    utr: cleanUtr,
    amount: Number(finalAmount ?? existing?.amount ?? 0),
    amountPaise: Math.round(Number(finalAmount ?? existing?.amount ?? 0) * 100),
    currency,
    method: "UPI",
    event: "PENDING_UTR_VERIFICATION",
    settlementState: "PENDING_UTR_VERIFICATION",
    verifiedWebhook: false,
  });

  return res.json({ ok: true, order: updated });
});

// 6. Admin Bank Verification (Unlocks final confirmed PNR + triggers notifications + live client poller)
router.post("/admin/verify-utr", express.json(), requireAdmin, async (req, res) => {
  const { orderId } = req.body || {};
  if (!orderId) return res.status(400).json({ error: "orderId required." });
  const existing = getServerOrder(orderId);
  if (!existing) {
    const created = upsertServerOrder(orderId, {
      orderId,
      event: "RECONCILED",
      settlementState: "RECONCILED",
      verifiedWebhook: true,
      reconciledByAdmin: true,
    });
    return res.json({ ok: true, order: created });
  }

  let updated = upsertServerOrder(orderId, {
    event: "RECONCILED",
    settlementState: "RECONCILED",
    verifiedWebhook: true,
    reconciledByAdmin: true,
  });

  const fulfillment = await issueCarrierBookingForOrder(updated).catch(() => null);
  if (fulfillment?.issued) {
    updated = upsertServerOrder(updated.orderId, {
      carrierPnr: fulfillment.carrierPnr,
      carrierProvider: fulfillment.provider,
      carrierFulfillmentStatus: "ISSUED",
    });
  }

  if (updated.customerEmail || updated.customerPhone) {
    sendAutomatedNotifications(updated).catch(() => {});
  }
  return res.json({ ok: true, order: updated });
});

// 7. Query live order & webhook settlement status
router.get("/order/:orderId", (req, res) => {
  const order = getServerOrder(req.params.orderId);
  if (!order) return res.status(404).json({ error: "Order not found" });
  return res.json({ ok: true, order });
});

router.get("/orders", (_req, res) => {
  return res.json({ ok: true, orders: listServerOrders() });
});

export default router;
