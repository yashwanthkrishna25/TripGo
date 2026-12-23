# Test Plan (`TEST_PLAN.md`)

## Authentication
- User can sign up with email/password and sign in with Google or email/password.
- Invalid credentials display user-friendly error messages.
- Unauthenticated access to `/my-trips` prompts sign-in.

## Trip Planner & AI Generation
- Location search returns autocomplete suggestions for any city/destination.
- Days (`1–14`), exact numeric budget + currency, travelers, interests, and dietary filters validate properly.
- Generated trip saves to Firestore and navigates to `/view-trip/:tripId`.

## Trip Viewer, Map & Chatbot
- Trip page displays 4K cover image, budget breakdown, hotels, restaurants, day-by-day itinerary, interactive map pins, and persistent packing checklist.
- AI Travel Concierge responds with context from the active trip and saves messages.

## Responsive & Build
- Verify layout at `375px`, `768px`, and `1440px`.
- `npm run lint` and `npm run build` succeed cleanly.
