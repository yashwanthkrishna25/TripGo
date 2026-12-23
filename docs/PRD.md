# Product Requirements Document (PRD)

## Product
**My Trip Plane** — An AI-powered Travel Concierge & Budget-Aware Trip Planner.

## Problem
Travelers waste hours bouncing between maps, hotel sites, restaurant reviews, and spreadsheets to fit a multi-day trip within a fixed budget.

## Target Users
- Solo travelers, couples, families, and friend groups planning domestic or international trips with a clear day count and budget ceiling.

## Core Features
1. **4K Editorial Landing Experience**: High-resolution destination showcase, quick-plan bar, ReactBits-inspired animated UI, and crisp vector icons.
2. **Firebase Authentication**: Google Sign-In + Email/Password Sign-Up, Sign-In, and Password Reset backed by Firebase Auth and Firestore user profiles.
3. **Smart Location & Budget Trip Planner**:
   - Location autocomplete (Google Places + OpenStreetMap fallback) and trending destinations.
   - Days (`1–14`), currency & exact numeric budget + tier, traveler group/count, pace, interests, and dietary preferences.
4. **AI Trip Engine**:
   - Generates structured JSON itineraries with budget breakdown, budget-matched **Hotels**, budget/dietary-matched **Restaurants & Cafés**, day-by-day attractions with timing/travel/ticket costs, and packing checklist.
5. **Advanced Trip Viewer & Interactive Map**:
   - 4K cover banner, interactive budget chart, day timeline, hotel & restaurant cards, interactive Leaflet + Google Maps links, checklist persistence, and Print/PDF export.
6. **My Trips Dashboard**: Saved trip history, search, filters, favorites, and delete.
7. **AI Travel Concierge Chatbot**: Context-aware assistant (floating + embedded) with Firestore chat persistence.
