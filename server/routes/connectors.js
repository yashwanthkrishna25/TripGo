import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import nodemailer from "nodemailer";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ENV_LOCAL_PATH = path.resolve(__dirname, "../../.env.local");

const router = express.Router();

const ALLOWED_CONNECTOR_KEYS = new Set([
  "RAZORPAY_KEY_ID",
  "RAZORPAY_KEY_SECRET",
  "RAZORPAY_WEBHOOK_SECRET",
  "RAZORPAY_PARTNER_ACCOUNT_ID",
  "YOUPI_PG_URL",
  "YOUPI_WEBHOOK_SECRET",
  "DUFFEL_ACCESS_TOKEN",
  "LITEAPI_KEY",
  "IRCTC_B2B_API_URL",
  "IRCTC_B2B_API_KEY",
  "RAPIDAPI_RAIL_KEY",
  "WHATSAPP_CLOUD_TOKEN",
  "WHATSAPP_PHONE_NUMBER_ID",
  "SMTP_HOST",
  "SMTP_PORT",
  "SMTP_USER",
  "SMTP_PASS",
]);

function getAdminSecret() {
  if (!process.env.ADMIN_API_SECRET) {
    process.env.ADMIN_API_SECRET = crypto.randomBytes(32).toString("hex");
  }
  return process.env.ADMIN_API_SECRET;
}

function issueAdminToken(email) {
  const payload = Buffer.from(
    JSON.stringify({
      email,
      role: "admin",
      exp: Date.now() + 2 * 60 * 60 * 1000,
    })
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getAdminSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

function verifyAdminToken(token) {
  if (!token || typeof token !== "string" || !token.includes(".")) return null;
  const [payload, sig] = token.split(".");
  const expected = crypto
    .createHmac("sha256", getAdminSecret())
    .update(payload)
    .digest("base64url");
  if (
    sig.length !== expected.length ||
    !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))
  ) {
    return null;
  }
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!data || data.role !== "admin" || Date.now() > Number(data.exp || 0)) {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

export function requireAdmin(req, res, next) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  const verified = verifyAdminToken(token);
  if (!verified) {
    return res.status(401).json({ error: "Admin authentication required." });
  }
  req.admin = verified;
  next();
}

function upsertEnvLocal(updates) {
  let content = fs.existsSync(ENV_LOCAL_PATH)
    ? fs.readFileSync(ENV_LOCAL_PATH, "utf8")
    : "";
  const lines = content.split(/\r?\n/);

  for (const [key, rawValue] of Object.entries(updates)) {
    const safeVal = String(rawValue ?? "").replace(/[\r\n]/g, "").trim();
    const idx = lines.findIndex((line) => line.startsWith(`${key}=`));
    if (idx >= 0) {
      lines[idx] = `${key}=${safeVal}`;
    } else {
      lines.push(`${key}=${safeVal}`);
    }
    if (safeVal) {
      process.env[key] = safeVal;
    } else {
      delete process.env[key];
    }
  }

  try {
    fs.writeFileSync(ENV_LOCAL_PATH, lines.join("\n"), "utf8");
    return { persistedToDisk: true };
  } catch {
    // Serverless environments (e.g., Vercel) have a read-only filesystem; live process.env stays updated
    return { persistedToDisk: false };
  }
}

// POST /api/connectors/auth — verify Admin via Firebase ID token or backend admin credentials
router.post("/auth", async (req, res) => {
  const { idToken, username, password } = req.body || {};

  if (idToken) {
    const fbKey = process.env.VITE_FIREBASE_API_KEY;
    if (!fbKey) {
      return res.status(500).json({ error: "Firebase API key missing on server." });
    }
    try {
      const resp = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(fbKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ idToken }),
        }
      );
      const data = await resp.json();
      const fbUser = data?.users?.[0];
      if (resp.ok && fbUser?.email === "yash.admin@tripgo.app") {
        return res.json({ ok: true, token: issueAdminToken(fbUser.email) });
      }
      return res.status(401).json({ error: "Invalid Firebase Admin token." });
    } catch (err) {
      return res.status(500).json({ error: err?.message || "Auth verification error." });
    }
  }

  const expectedUser = process.env.ADMIN_USERNAME || "Yash";
  const expectedPass = process.env.ADMIN_PASSWORD || "Yash@1234";
  if (
    typeof username === "string" &&
    typeof password === "string" &&
    username.trim() === expectedUser &&
    password === expectedPass
  ) {
    return res.json({ ok: true, token: issueAdminToken("yash.admin@tripgo.app") });
  }

  return res.status(401).json({ error: "Invalid Admin credentials." });
});

// POST /api/connectors/save — admin updates allowlisted keys into .env.local + process.env live
router.post("/save", requireAdmin, (req, res) => {
  const { values } = req.body || {};
  if (!values || typeof values !== "object") {
    return res.status(400).json({ error: "Missing key-value updates." });
  }

  const filtered = {};
  for (const [key, val] of Object.entries(values)) {
    if (ALLOWED_CONNECTOR_KEYS.has(key) && typeof val === "string") {
      filtered[key] =
        key === "SMTP_PASS" ? val.replace(/\s+/g, "").trim() : val.trim();
    }
  }

  if (Object.keys(filtered).length === 0) {
    return res.status(400).json({ error: "No valid allowlisted connector keys supplied." });
  }

  upsertEnvLocal(filtered);
  return res.json({
    ok: true,
    updatedKeys: Object.keys(filtered),
  });
});

// POST /api/connectors/test — run live verification test for a connector
router.post("/test", requireAdmin, async (req, res) => {
  const { connector, testEmail } = req.body || {};

  try {
    if (connector === "googleMapsAndPlaces") {
      const gKey = process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY;
      if (!gKey) return res.json({ ok: false, message: "Google Maps API key not set." });
      const r = await fetch("https://places.googleapis.com/v1/places:searchText", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": gKey,
          "X-Goog-FieldMask": "places.id,places.displayName,places.rating",
        },
        body: JSON.stringify({ textQuery: "hotels in Goa", maxResultCount: 5 }),
      });
      const d = await r.json();
      if (r.ok && d.places?.length) {
        return res.json({
          ok: true,
          message: `Google Places (New) live verified (${d.places.length} real hotels returned for Goa).`,
        });
      }
      return res.json({ ok: false, message: d?.error?.message || `Places HTTP ${r.status}` });
    }

    if (connector === "youpiPgWebhook") {
      const secret = process.env.YOUPI_WEBHOOK_SECRET;
      if (!secret) return res.json({ ok: false, message: "YOUPI_WEBHOOK_SECRET not set." });
      const port = Number(process.env.PORT) || 8787;
      const orderId = `ORD-TEST-${Date.now().toString().slice(-6)}`;
      await fetch(`http://127.0.0.1:${port}/api/payments/create-order`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, finalAmount: 19, currency: "INR", method: "UPI" }),
      });
      const bodyStr = JSON.stringify({
        event: "RECONCILED",
        method: "UPI",
        settlementState: "RECONCILED",
        orderId,
        amount: "19.00",
        amountPaise: 1900,
        utr: "412345678901",
      });
      const ts = String(Date.now());
      const sigV1 =
        "sha256=" +
        crypto.createHmac("sha256", secret).update(bodyStr).digest("hex");
      const sigV2 =
        "sha256=" +
        crypto.createHmac("sha256", secret).update(`${ts}.${bodyStr}`).digest("hex");
      const whResp = await fetch(`http://127.0.0.1:${port}/api/payments/youpi-webhook`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Gateway-Delivery-Id": `test-${ts}`,
          "X-Gateway-Timestamp": ts,
          "X-Gateway-Signature": sigV1,
          "X-Gateway-Signature-V2": sigV2,
        },
        body: bodyStr,
      });
      const whData = await whResp.json();
      if (whResp.ok && whData.settlementState === "RECONCILED") {
        return res.json({
          ok: true,
          message: `YouPI HMAC-SHA256 signature & reconciliation verified on ${orderId}.`,
        });
      }
      return res.json({ ok: false, message: whData?.error || "Webhook verification failed." });
    }

    if (connector === "gmailSmtp") {
      const host = process.env.SMTP_HOST || "smtp.gmail.com";
      const user = process.env.SMTP_USER;
      const rawPass = process.env.SMTP_PASS || "";
      const pass = host.includes("gmail") ? rawPass.replace(/\s+/g, "") : rawPass;
      if (!user || !pass) return res.json({ ok: false, message: "Enter SMTP_USER & SMTP_PASS first." });
      const transporter = nodemailer.createTransport({
        host,
        port: Number(process.env.SMTP_PORT) || 465,
        secure: true,
        auth: { user, pass },
      });
      await transporter.verify();
      if (testEmail) {
        await transporter.sendMail({
          from: `"TripGo. Admin Test" <${user}>`,
          to: testEmail,
          subject: "TripGo SMTP Live Test — Verified",
          text: "Your TripGo automated email & QR dispatch server is connected and verified.",
        });
      }
      return res.json({
        ok: true,
        message: testEmail
          ? `SMTP verified & test email sent to ${testEmail}.`
          : "Gmail SMTP credentials verified successfully.",
      });
    }

    if (connector === "razorpayRoute") {
      const id = process.env.RAZORPAY_KEY_ID;
      const secret = process.env.RAZORPAY_KEY_SECRET;
      if (!id || !secret) return res.json({ ok: false, message: "Enter Razorpay Key ID & Secret first." });
      const auth = Buffer.from(`${id}:${secret}`).toString("base64");
      const r = await fetch("https://api.razorpay.com/v1/payments?count=1", {
        headers: { Authorization: `Basic ${auth}` },
      });
      if (r.ok) {
        return res.json({ ok: true, message: "Razorpay API authentication succeeded." });
      }
      const d = await r.json().catch(() => ({}));
      return res.json({ ok: false, message: d?.error?.description || `HTTP ${r.status}` });
    }

    if (connector === "duffelFlights") {
      const token = process.env.DUFFEL_ACCESS_TOKEN;
      if (!token) return res.json({ ok: false, message: "Enter DUFFEL_ACCESS_TOKEN first." });
      const r = await fetch("https://api.duffel.com/air/airports?limit=1", {
        headers: { Authorization: `Bearer ${token}`, "Duffel-Version": "v2" },
      });
      if (r.ok) return res.json({ ok: true, message: "Duffel Flights API token verified." });
      return res.json({ ok: false, message: `Duffel returned HTTP ${r.status}` });
    }

    if (connector === "liteApiHotels") {
      const key = process.env.LITEAPI_KEY;
      if (!key) return res.json({ ok: false, message: "Enter LITEAPI_KEY first." });
      const r = await fetch("https://api.liteapi.travel/v3.0/data/countries?limit=1", {
        headers: { "X-API-Key": key },
      });
      if (r.ok) return res.json({ ok: true, message: "LiteAPI Hotels key verified." });
      return res.json({ ok: false, message: `LiteAPI returned HTTP ${r.status}` });
    }

    if (connector === "whatsappCloud") {
      const token = process.env.WHATSAPP_CLOUD_TOKEN;
      const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
      if (!token || !phoneId) return res.json({ ok: false, message: "Enter Meta WhatsApp token & Phone ID." });
      const r = await fetch(`https://graph.facebook.com/v20.0/${encodeURIComponent(phoneId)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (r.ok) return res.json({ ok: true, message: "Meta WhatsApp Cloud API phone ID verified." });
      const d = await r.json().catch(() => ({}));
      return res.json({ ok: false, message: d?.error?.message || `Meta returned HTTP ${r.status}` });
    }

    return res.status(400).json({ ok: false, message: "Unknown connector test target." });
  } catch (err) {
    return res.json({ ok: false, message: err?.message || "Connection test failed." });
  }
});

export default router;
