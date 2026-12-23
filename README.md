<div align="center">

<img src="./public/logo.svg" alt="TripGo Travel Companion Logo" width="110" height="110" />

# TripGo. — AI Travel Companion & Unified Booking Studio

**End-to-End AI Trip Planning • Multi-Modal In-App Booking (Flights, Trains, Buses, Local Bike/Auto/Cab, Hotels & Dining) • UPI Fee & Partner Split Checkout • Master QR Passes • Admin Real-Time Analytics**

[![Vite](https://img.shields.io/badge/Vite-6.x-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![React](https://img.shields.io/badge/React-18-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![Express](https://img.shields.io/badge/Express-Backend-232620?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![Firebase](https://img.shields.io/badge/Firebase-Auth%20%26%20Firestore-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)](https://firebase.google.com/)
[![Vercel Ready](https://img.shields.io/badge/Vercel-Full--Stack%20Ready-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://vercel.com/)

</div>

---

## Live Application Screenshots

<table>
  <tr>
    <td align="center" width="50%">
      <img src="./docs/screenshots/01-landing-hero.jpg" alt="TripGo 4K Landing Hero & AI Trip Search" />
      <br />
      <strong>1. 4K Destination Hero &amp; Instant Trip Bar</strong>
      <br />
      <sub>GPS origin detection, budget-aware input, quick AI concierge &amp; 5 travel modes.</sub>
    </td>
    <td align="center" width="50%">
      <img src="./docs/screenshots/02-itinerary-overview.jpg" alt="AI Trip Blueprint & Day-by-Day Itinerary" />
      <br />
      <strong>2. AI Itinerary &amp; Smart Rain/Rush Swap</strong>
      <br />
      <sub>Luxury city skyline banners, live remaining budget meter &amp; Master QR Pass.</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="./docs/screenshots/03-transit-booking-studio.jpg" alt="Direct In-App Multi-Modal Travel Booking Studio" />
      <br />
      <strong>3. Direct In-App Travel Booking Studio</strong>
      <br />
      <sub>Flights, Trains, 2-Deck Bus Seat Maps &amp; Local Bike/Auto/Cab inside TripGo.</sub>
    </td>
    <td align="center" width="50%">
      <img src="./docs/screenshots/04-hotels-stays.jpg" alt="Budget-Matched Hotels & Partner Stays" />
      <br />
      <strong>4. Budget-Matched Hotels &amp; Partner Stays</strong>
      <br />
      <sub>Verified partner stays + live Google Places properties with room &amp; UPI checkout.</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="./docs/screenshots/05-food-dining.jpg" alt="Famous Local Dishes & Restaurant Booking" />
      <br />
      <strong>5. Famous Food &amp; Curated Dining Reservations</strong>
      <br />
      <sub>Regional specialty dishes with real prices plus in-app table booking.</sub>
    </td>
    <td align="center" width="50%">
      <img src="./docs/screenshots/06-budget-toolkit.jpg" alt="End-to-End Budget Breakdown & Smart Toolkit" />
      <br />
      <strong>6. End-to-End Budget Breakdown &amp; Smart Toolkit</strong>
      <br />
      <sub>Category spend bars, group expense split, currency conversion &amp; local safety tips.</sub>
    </td>
  </tr>
</table>

---

## Key Capabilities & Innovations

### 1. Customer Experience & AI Concierge
- **Origin-to-Destination AI Planner (`/create-trip`):** Supports automatic GPS origin detection (`Locate`), multi-currency formatting (`INR`, `USD`, `EUR`, `GBP`, `JPY`, etc.), custom traveler count, dietary preferences, and strict budget calibration via a multi-provider AI router (`Groq`, `OpenRouter`, `Nvidia`, `Google Gemini`, `Hugging Face`).
- **4K Context-Verified Photography (`src/services/photoService.js`):** Queries **Google Places API (New)** landmark/hotel photography paired with curated 4K destination heroes and negative-keyword filtering.
- **TripGo Genius Vision AI (`/ai-concierge` & Floating Concierge):** Supports **device photo uploads** (dishes, monuments, antiques, or hotels) with multi-turn visual Q&A memory, voice/text prompts, copy & share actions.
- **Group Expense Split & Live Map Toolkit (`src/components/trip/BudgetBreakdown.jsx`, `TripMap.jsx`):** Splits total trip spend across travelers with 1-click WhatsApp share, interactive Leaflet pins, currency converter, weather advisory, emergency numbers, and interactive packing progress (`PackingChecklist.jsx`).

### 2. Unified In-App Travel Booking Studio (`src/components/trip/TransportSection.jsx`)
Every travel mode operates completely **inside TripGo** without leaving to third-party portals:
- **Trains (IRCTC-Style):** `GENERAL` / `TATKAL` / `LADIES` / `SENIOR CITIZEN` quotas, time filters, berth preferences (`LB`, `SL`, `MB`, `UB`, `WS`), and clickable coach classes (`SL`, `3E`, `3A`, `2A`, `1A`, `CC`) priced dynamically via Google Routes API distance.
- **Buses (AbhiBus-Style):** Operator filters (`AC Sleeper 2+1`, `Volvo 9600 Multi-Axle`), boarding & dropping points, and an interactive **2-Deck Bus Seat Map** (`Lower Deck` + `Upper Deck`).
- **Flights (IndiGo-Style):** Interactive **7-Day Lowest Fare Calendar Ribbon**, Cabin selector (`Economy` / `Stretch | Business`), non-stop filter, and interactive **Aircraft Cabin Seat Map (`1A`–`6F`)**.
- **Local Rides (Rapido-Style):** Live Pickup → Drop distance & ETA via Google Routes for **Moto Bike**, **Auto Rickshaw**, **Cab Non-AC**, **Cab Premium AC**, and **Cab XL / SUV**.
- **Hotels & Food Dining:** Direct in-app room picking (`HotelsSection.jsx`) and restaurant table reservations (`RestaurantsSection.jsx`).

### 3. End-to-End Checkout, Anti-Fake UTR & Fee Settlement Flow
- **Clear Payment Modes (`src/components/checkout/PaymentModal.jsx`):**
  - **TripGo Fee Only (₹0 Gateway Cost Default):** Collects only TripGo's transparent convenience fee (`₹9` Trains/Buses/Dining, `₹19` Hotels/Flights, `₹29` Full Trip packages) via order-locked UPI QR (`9391216414@fam`), keeping the carrier/hotel fare separate.
  - **Direct 2-QR Partner Split:** When a Partner Hotel includes a `Partner UPI ID`, TripGo displays both QRs side-by-side so the convenience fee goes to TripGo and the stay fare goes directly to the partner UPI.
  - **Full Fare + Auto Split (Razorpay Route Ready):** Supports single-checkout Razorpay Route transfers (`RAZORPAY_PARTNER_ACCOUNT_ID`) with server-side HMAC-SHA256 verification.
- **Anti-Fake UTR & YouPI-PG Integration:** Enforces strict NPCI 12-digit RRN validation (`[3-6]\d{11}`, entropy/sequence rejection), server-side duplicate UTR blocking (`409 DUPLICATE_UTR_REJECTED`), raw-bytes HMAC-SHA256 YouPI-PG V2 webhook verification, and **`PENDING_UTR_VERIFICATION` → `RECONCILED`** locking until Admin or bank webhook confirms receipt.
- **Master QR Pass & Auto Dispatch:** Generates scannable Master QR Passes, printable/downloadable branded PNG QR cards, and automatic HTML ticket emails (embedded QR via Nodemailer Gmail SMTP) plus WhatsApp pass dispatch.

### 4. Admin Real-Time Control Center (`/admin`)
- **Live Analytics & Date Calendar Filter:** Real-time Firestore + Backend KPIs, spline/bar/donut charts filtered by selected date.
- **Real-Time Bookings Verification:** Reconciles pending customer UTRs in real time (`POST /api/payments/admin/verify-utr`), automatically triggering live frontend poller unlock, carrier PNR hooks, and email dispatch.
- **Partner Hotels Manager:** Device image upload (`<= 5MB` validated), geocoding, and `Partner UPI ID` attachment.
- **20-Point Security & Partner Key Vault (`/admin?tab=security`):** Live connector telemetry separating the **100% Free Core Stack** from optional sandbox/B2B add-ons, live **Test Now** probes, and HMAC-authenticated in-UI credential management.

---

## System Architecture

```mermaid
flowchart LR
  U["Customer / Admin Browser (React + Vite)"] -->|"/api/* proxy"| BE["Express Backend (server/index.js / api/index.js)"]
  U -->|"Auth & Live Sync"| FB["Firebase Auth + Firestore (Hardened Rules)"]
  BE -->|"Places New & Routes API"| GM["Google Maps Platform"]
  U -->|"Multi-Provider AI"| AI["Groq / OpenRouter / Gemini / HuggingFace"]
  BE -->|"HMAC Webhooks & Split Orders"| PG["YouPI-PG V2 / Razorpay Route"]
  BE -->|"Automated Ticket + QR"| NT["Gmail SMTP (Nodemailer) / WhatsApp Cloud"]
```

---

## Project Structure

```text
my-trip-plane/
├── api/
│   └── index.js                   # Vercel Serverless adapter for Express backend
├── public/
│   └── logo.svg                   # Custom TripGo brand emblem & favicon
├── server/
│   ├── index.js                   # Express app (Helmet, CORS, Rate Limiter, Routers)
│   ├── storage.js                 # Persistent JSON ledger (/tmp fallback on Vercel)
│   └── routes/
│       ├── connectors.js          # Admin HMAC auth, Key Vault save & live tests
│       ├── notifications.js       # Nodemailer Gmail SMTP QR email + WhatsApp Cloud
│       ├── payments.js            # Order locks, anti-fake UTR, Razorpay Route & YouPI HMAC
│       └── providers.js           # Google Places/Routes + Duffel/LiteAPI/IRCTC B2B hooks
├── src/
│   ├── components/
│   │   ├── chat/                  # Floating TripGo Genius Vision AI assistant
│   │   ├── checkout/              # Multi-stage PaymentModal (Fee-Only, Split QR, Master QR)
│   │   ├── landing/               # Hero4K, OffersBanner, BentoDestinations, SignatureStrip
│   │   ├── layout/                # Navbar, Left-docked Navigation Menu, SplashIntro, Footer
│   │   └── trip/                  # TransportSection, CarrierSeatMapModal, Hotels, Restaurants, Map
│   ├── constants/                 # Verified 4K photography, currencies, promo offers
│   ├── context/                   # AuthContext (Customer + Admin session + rate limiting)
│   ├── pages/                     # Home, Auth, CreateTrip, ViewTrip, MyTrips, Admin, Settings, Legal
│   └── services/                  # AI router, Places photo resolver, booking, notifications, apiClient
├── .env.example                   # Complete environment variable reference template
├── firestore.rules                # Role-hardened Firestore security rules
├── firebase.json                  # Firebase rules deploy manifest
└── vercel.json                    # Full-stack Vercel build & /api/* rewrite config
```

---

## Quick Start (Local Development)

### 1. Prerequisites
- **Node.js 20+** (or v22/v24)
- Free **Firebase** project (`virat-login-a1b3e` or your own project)
- Free **Google Maps Platform** key (with Places API New & Routes API enabled)
- At least one free **AI API key** (`Groq`, `OpenRouter`, or `Google AI Studio Gemini`)

### 2. Installation & Environment Setup
```bash
git clone https://github.com/yashwanthkrishna25/TripGo.git
cd TripGo
cp .env.example .env.local
npm install
```

Populate `.env.local` with your Firebase, Google Maps, AI keys, and (optionally) Gmail App Password (`SMTP_USER`, `SMTP_PASS`) for automated QR ticket emails.

### 3. Start Full-Stack Dev Mode
```bash
npm run dev:full
```
- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:8787` (proxied automatically via `/api`)

*(Optional)* Start the standalone **YouPI-PG** gateway locally on port `6100` if self-hosting UPI observation alongside TripGo.

---

## Deploying Full-Stack to Vercel

1. Go to **`https://vercel.com/new`** and import **`yashwanthkrishna25/TripGo`**.
2. Leave **Framework Preset** as **Vite** (`vercel.json` automatically configures `dist/` + `/api/*` serverless routing via `api/index.js`).
3. Copy your keys from `.env.local` into **Vercel → Project Settings → Environment Variables** (`VITE_FIREBASE_*`, `VITE_GOOGLE_MAPS_API_KEY`, AI keys, `SMTP_*`, `YOUPI_WEBHOOK_SECRET`, `ADMIN_API_SECRET`).
4. Click **Deploy**.
5. Add your live `.vercel.app` domain under **Firebase Console → Authentication → Settings → Authorized domains** so Google Sign-In works in production, and publish `firestore.rules` in **Firestore Database → Rules**.

---

## Security Practices Included
- `.env.local`, `.env`, and runtime `server/data/*.json` files are strictly gitignored.
- Webhook signatures verified via `crypto.timingSafeEqual` over raw unparsed bytes (`X-Gateway-Signature` / `X-Gateway-Signature-V2`).
- Replay & duplicate UTR protection (`409 DUPLICATE_UTR_REJECTED`) and order amount tampering guard (`409 ORDER_AMOUNT_MISMATCH`).
- Role-isolated Firestore security rules preventing self-escalation to `admin` and scoping bookings/trips by `uid`/`email`.
