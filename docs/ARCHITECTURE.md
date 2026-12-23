# Architecture

## Stack
- **Frontend**: React 18 + Vite 6 + Tailwind CSS v3 + React Router DOM v7
- **Icons & Visuals**: `lucide-react` + `react-icons` (no AI-generated icons), ReactBits-inspired interactive UI primitives, curated 4K Unsplash photography + Google Places / Wikimedia photo fallback
- **Maps & Location**: Google Maps / Places API (`VITE_GOOGLE_MAPS_API_KEY`) with seamless OpenStreetMap (Nominatim/Photon) + Leaflet interactive map fallback
- **AI**: Google Gemini (`@google/generative-ai`) structured JSON generator + conversational travel concierge
- **Database & Auth**: Firebase Authentication + Cloud Firestore (`users/{uid}`, `users/{uid}/chats`, `AITrips/{tripId}`)

## Layer Separation
- `src/services/`: All Firebase, Gemini AI, Geocoding, and Photo resolution logic.
- `src/context/`: `AuthContext` and `ThemeContext` state providers.
- `src/components/ui/`: Reusable low-level UI primitives.
- `src/components/reactbits/`: Reusable animated interactive UI primitives (`Aurora`, `SpotlightCard`, `BlurText`, `ShinyText`, `CountUp`).
- `src/components/{landing,planner,trip,chat,layout}/`: Domain UI components without direct DB boilerplate.
- `src/pages/`: Route-level pages wired inside `createBrowserRouter`.
