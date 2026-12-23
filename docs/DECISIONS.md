# Architecture Decisions (`DECISIONS.md`)

## ADR-001: Firebase Auth + Cloud Firestore
Use Firebase Authentication (Google + Email/Password) paired with Cloud Firestore (`AITrips`, `users/{uid}/chats`) instead of `localStorage`-only OAuth profiles, enabling real user ownership, protected routes, and persistent chat history.

## ADR-002: Dual-Mode Maps & Location Search
Use Google Maps/Places API when configured with graceful fallback to OpenStreetMap (Nominatim/Photon) and Leaflet interactive maps so location autocomplete and map rendering never fail due to API quota or referrer restrictions.

## ADR-003: Structured Gemini JSON + Resilient Fallback
Configure Gemini with `responseMimeType: "application/json"` and wrap responses in a parser/normalizer that guarantees hotels, restaurants, budget breakdown, and day-by-day plans always match UI contracts.
