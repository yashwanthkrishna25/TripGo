import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";

import paymentsRouter from "./routes/payments.js";
import providersRouter from "./routes/providers.js";
import notificationsRouter from "./routes/notifications.js";
import connectorsRouter from "./routes/connectors.js";
import feedbackRouter from "./routes/feedback.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Load root .env.local / .env cleanly so user only manages one env file
dotenv.config({ path: path.resolve(__dirname, "../.env.local") });
dotenv.config({ path: path.resolve(__dirname, "../.env") });

const app = express();
const PORT = Number(process.env.PORT) || 8787;

app.use(helmet());
app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin) return cb(null, true);
      if (
        origin.startsWith("http://localhost:") ||
        origin.startsWith("http://127.0.0.1:") ||
        origin.endsWith(".vercel.app") ||
        (process.env.CORS_ORIGIN && origin === process.env.CORS_ORIGIN)
      ) {
        return cb(null, true);
      }
      return cb(null, false);
    },
    credentials: true,
  })
);

// Rate limiter for high-traffic burst stability
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use("/api", apiLimiter);

// Mount payments router BEFORE global express.json() so webhook HMAC reads exact raw bytes
app.use("/api/payments", paymentsRouter);

app.use(express.json({ limit: "2mb" }));
app.use("/api/providers", providersRouter);
app.use("/api/notifications", notificationsRouter);
app.use("/api/connectors", connectorsRouter);
app.use("/api/feedback", feedbackRouter);

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "tripgo-backend", timestamp: Date.now() });
});

// Smart rotating QR router for YK Business Card (alternates 2 portfolios per scan & per device)
const YK_PORTFOLIOS = [
  "https://3d-portfolio-yashwanths-projects-1918d04e.vercel.app/",
  "https://portfolio-folder.netlify.app/",
];
let ykGlobalCursor = Math.floor(Date.now() / 1000) % 2;

app.get("/api/yk", (req, res) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Expires", "0");

  const cookieHeader = String(req.headers.cookie || "");
  const match = cookieHeader.match(/(?:^|;\s*)yk_last=(0|1)/);
  let nextIdx;
  if (match) {
    nextIdx = match[1] === "0" ? 1 : 0;
  } else {
    ykGlobalCursor = (ykGlobalCursor + 1) % 2;
    nextIdx = ykGlobalCursor;
  }

  res.setHeader("Set-Cookie", `yk_last=${nextIdx}; Max-Age=31536000; Path=/; SameSite=Lax`);
  return res.redirect(302, YK_PORTFOLIOS[nextIdx]);
});

app.get("/api/connectors/status", async (_req, res) => {
  let youpiOnline = false;
  const youpiUrl = process.env.YOUPI_PG_URL || process.env.VITE_YOUPI_PG_URL;
  if (youpiUrl) {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 1500);
      const r = await fetch(`${youpiUrl}/health`, { signal: ctrl.signal });
      clearTimeout(t);
      youpiOnline = r.ok;
    } catch {
      youpiOnline = false;
    }
  }

  const hasAiKey = Boolean(
    process.env.VITE_GROQ_API_KEY ||
      process.env.VITE_OPENROUTER_API_KEY ||
      process.env.VITE_GOOGLE_GEMINI_AI_API_KEY
  );

  res.json({
    ok: true,
    connectors: {
      backendOnline: true,
      firebaseDatabase: Boolean(process.env.VITE_FIREBASE_API_KEY && process.env.VITE_FIREBASE_PROJECT_ID),
      googleMapsAndPlaces: Boolean(process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY),
      multiAiCascade: hasAiKey,
      youpiPgWebhook: Boolean(process.env.YOUPI_WEBHOOK_SECRET),
      youpiPgDaemonReachable: youpiOnline,
      razorpayRoute: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
      razorpaySplitAccount: Boolean(process.env.RAZORPAY_PARTNER_ACCOUNT_ID),
      duffelFlights: Boolean(process.env.DUFFEL_ACCESS_TOKEN),
      liteApiHotels: Boolean(process.env.LITEAPI_KEY),
      irctcB2bRail: Boolean(process.env.IRCTC_B2B_API_URL && process.env.IRCTC_B2B_API_KEY),
      railScheduleLookup: Boolean(
        process.env.RAPIDAPI_RAIL_KEY ||
          process.env.IRCTC_B2B_API_URL ||
          process.env.VITE_GOOGLE_MAPS_API_KEY
      ),
      whatsappCloud: Boolean(
        process.env.WHATSAPP_CLOUD_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID
      ),
      gmailSmtp: Boolean(process.env.SMTP_USER && process.env.SMTP_PASS),
    },
  });
});

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  app.listen(PORT, () => {
    console.log(`TripGo Production Backend listening on http://localhost:${PORT}`);
  });
}

export default app;
