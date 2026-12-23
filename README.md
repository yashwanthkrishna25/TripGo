# TripGo

**TripGo. Travel Companion** — AI-powered end-to-end travel planning, in-app multi-modal booking studio (Flights, Trains, Buses, Local Bike/Auto/Cab, Hotels, Food & Dining), UPI Fee-Only & Partner Split Checkout, Scannable Master QR Passes, TripGo Genius Vision Concierge, and Admin Real-Time Analytics Dashboard.

## Stack
- **Frontend:** React, Vite, Tailwind CSS, Firebase Auth & Firestore
- **Backend:** Node.js, Express (`server/index.js`, Vercel Serverless adapter `api/index.js`)
- **APIs:** Google Maps / Places (New) / Routes API, Multi-Provider AI Cascade (Groq / OpenRouter / Gemini), YouPI-PG UPI Gateway, Nodemailer Gmail SMTP

## Quick Start (Local)
1. Copy `.env.example` to `.env.local` and fill your keys.
2. Run both frontend and backend together:
   ```bash
   npm install
   npm run dev:full
   ```

## Deploy to Vercel
- Connect the GitHub repository in Vercel (`https://vercel.com/new`).
- Add your `.env.local` environment variables in Vercel **Project Settings → Environment Variables**.
- `vercel.json` automatically builds the Vite app (`dist/`) and routes `/api/*` to `api/index.js`.
