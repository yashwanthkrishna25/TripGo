import { extractJsonFromAI } from "@/utils/formatters";
import { geocodeLocation } from "@/services/locationService";
import { getAllPartnerHotels } from "@/services/hotelService";
import { invokeMultiProviderAI } from "@/services/llmRouter";

function buildTripPrompt(selection, matchingPartnerHotels = []) {
  const {
    origin = "Bengaluru, India",
    location,
    noOfDays,
    budgetAmount,
    currency,
    budgetTier,
    preferredTransport = "All Modes (AI Best)",
    traveler,
    travelerCount,
    pace,
    interests = [],
    dietary = "Any / Local Cuisine",
    customNotes = "",
  } = selection;

  const partnerNote = matchingPartnerHotels.length
    ? `\nVERIFIED ADMIN HOTELS IN ${location}: ${matchingPartnerHotels
        .map((h) => `${h.hotelName} (${h.pricePerNight}, ${h.hotelAddress})`)
        .join("; ")}`
    : "";

  return `You are TripGo's End-to-End Travel Planner & Cost Economist.
Generate a 100% REALISTIC JSON travel plan from "${origin}" to "${location}" for ${noOfDays} days.
Return ONLY valid JSON. Do NOT omit "itinerary" or "restaurants" or "hotels".

CUSTOMER INPUTS:
- Origin: ${origin}
- Destination: ${location}
- Days: ${noOfDays}
- Travelers: ${traveler} (${travelerCount} people)
- Budget: ${budgetAmount} ${currency} (${budgetTier})
- Preferred Transit: ${preferredTransport}
- Pace: ${pace}
- Interests: ${interests.length ? interests.join(", ") : "Landmarks, culture, food"}
- Dietary: ${dietary}
- Notes: ${customNotes || "None"}${partnerNote}

RULES:
1. Use 100% REAL famous places, real hotels, and real restaurants located strictly inside ${location} (never return places from any other city or generic names).
2. Calibrate all prices to real market rates in ${currency} for ${travelerCount} traveler(s) over ${noOfDays} days. If ${budgetAmount} ${currency} is insufficient for ${origin} -> ${location} transport + stays + food, set "budgetFeasibility": "Exceeds Budget" and explain clearly in "budgetWarning" how to adjust (e.g., Train/Bus instead of Flight, budget hostels, fewer paid attractions).
3. Include ALL 5 "transportOptions" ("Flight", "Train", "Bus", "Car", "Bike") calibrated for ${origin} to ${location}, marking ${preferredTransport} prominently as recommended when practical.
4. Respect customer preferences strictly: Pace="${pace}", Dietary="${dietary}", Interests="${interests.join(", ")}", Notes="${customNotes || "None"}".
5. Include 6 real "hotels" (city-accurate hotels in ${location}), 6-8 real "restaurants" (authentic dining spots matching ${dietary}), 5-6 "famousFoods" dishes with street/local prices, and EXACTLY ${noOfDays} days in "itinerary" (3-4 unique real stops per day with accurate non-zero geoCoordinates inside ${location}).

JSON SCHEMA:
{
  "origin": "${origin}",
  "location": "${location}",
  "summary": "2-sentence vivid overview",
  "cultureAndEtiquette": "Local culture & etiquette tips",
  "budgetFeasibility": "Comfortable | Tight | Exceeds Budget",
  "budgetWarning": "Budget advice",
  "bestTimeToVisit": "Best months",
  "weatherNote": "Weather tips",
  "localCurrency": "Local currency info",
  "language": "Primary language(s)",
  "safetyTips": ["Tip 1", "Tip 2"],
  "transportOptions": [
    { "mode": "Flight", "provider": "Airlines", "estimatedCost": 0, "costDisplay": "${currency} 0", "duration": "2h", "recommended": true, "highlights": "Details", "withinBudget": true },
    { "mode": "Train", "provider": "Rail", "estimatedCost": 0, "costDisplay": "${currency} 0", "duration": "8h", "recommended": false, "highlights": "Details", "withinBudget": true },
    { "mode": "Bus", "provider": "Coach", "estimatedCost": 0, "costDisplay": "${currency} 0", "duration": "10h", "recommended": false, "highlights": "Details", "withinBudget": true },
    { "mode": "Car", "provider": "Cab / Drive", "estimatedCost": 0, "costDisplay": "${currency} 0", "duration": "7h", "recommended": false, "highlights": "Details", "withinBudget": true },
    { "mode": "Bike", "provider": "Rental / Ride", "estimatedCost": 0, "costDisplay": "${currency} 0", "duration": "9h", "recommended": false, "highlights": "Details", "withinBudget": true }
  ],
  "famousFoods": [
    { "dish": "Dish Name", "description": "Why famous", "typicalPrice": "${currency} 0", "whereToTry": "Where" }
  ],
  "budgetBreakdown": {
    "currency": "${currency}",
    "targetBudget": ${Number(budgetAmount) || 1500},
    "transport": 0,
    "accommodation": 0,
    "foodAndDining": 0,
    "activities": 0,
    "localTransport": 0,
    "buffer": 0,
    "totalEstimated": 0,
    "remainingSavings": 0
  },
  "hotels": [
    {
      "hotelName": "Real Hotel Name",
      "hotelAddress": "Address",
      "pricePerNightNumber": 0,
      "pricePerNight": "${currency} 0/night",
      "totalStayEstimate": "${currency} 0",
      "rating": 4.6,
      "amenities": ["Wi-Fi", "Breakfast"],
      "whyItFits": "Reason",
      "description": "Short description",
      "geoCoordinates": { "latitude": 0, "longitude": 0 }
    }
  ],
  "restaurants": [
    {
      "name": "Real Restaurant Name",
      "cuisine": "Cuisine",
      "mealType": "Breakfast | Lunch | Dinner | Cafe",
      "avgCostNumber": 0,
      "avgCostPerPerson": "${currency} 0",
      "signatureDish": "Famous dish",
      "dietaryNote": "${dietary}",
      "rating": 4.7,
      "address": "Address",
      "geoCoordinates": { "latitude": 0, "longitude": 0 }
    }
  ],
  "itinerary": [
    {
      "day": 1,
      "theme": "Day Theme",
      "bestTimeSummary": "08:30 AM - 08:30 PM",
      "places": [
        {
          "timeSlot": "09:00 AM - 11:30 AM",
          "placeName": "Real Landmark",
          "placeDetails": "2-sentence guide",
          "ticketPricing": "Fee or Free",
          "travelTime": "15 mins taxi",
          "timeSpent": "2.5 hours",
          "bestTimeToVisit": "Morning",
          "proTip": "Insider tip",
          "geoCoordinates": { "latitude": 0, "longitude": 0 }
        }
      ]
    }
  ],
  "packingChecklist": [
    { "item": "Essential item", "category": "Essentials" }
  ],
  "localPhrases": [
    { "phrase": "Hello", "translation": "Greeting", "pronunciation": "Guide" }
  ]
}`;
}

async function hydrateMissingItineraryAndFood({ selection, raw }) {
  const rawItin = raw?.itinerary || raw?.days || raw?.dailyPlan || [];
  const rawRest = raw?.restaurants || raw?.dining || raw?.eateries || [];

  // Skip extra round-trip whenever primary fast model already returned itinerary + restaurants
  if (rawItin.length >= 1 && rawRest.length >= 3) {
    return { itinerary: rawItin, restaurants: rawRest };
  }

  const days = Math.max(1, Math.min(14, Number(selection.noOfDays) || 3));
  try {
    const hydratePrompt = `For a ${days}-day trip to "${selection.location}" with budget ${selection.budgetAmount} ${selection.currency} (${selection.dietary}), return ONLY valid JSON with:
1. "itinerary": array of ${days} days, each with "day", "theme", "bestTimeSummary", and 3 real "places" ("timeSlot", "placeName", "placeDetails", "ticketPricing", "travelTime", "timeSpent", "bestTimeToVisit", "proTip", "geoCoordinates": {"latitude": 0, "longitude": 0}).
2. "restaurants": array of 6 real restaurants/cafes in "${selection.location}" ("name", "cuisine", "mealType", "avgCostNumber", "avgCostPerPerson", "signatureDish", "dietaryNote", "rating", "address", "geoCoordinates": {"latitude": 0, "longitude": 0}).`;

    const { text } = await invokeMultiProviderAI({
      messages: [{ role: "user", content: hydratePrompt }],
      jsonMode: true,
    });
    const extra = extractJsonFromAI(text);
    return {
      itinerary:
        Array.isArray(extra?.itinerary) && extra.itinerary.length ? extra.itinerary : rawItin,
      restaurants:
        Array.isArray(extra?.restaurants) && extra.restaurants.length
          ? extra.restaurants
          : rawRest,
    };
  } catch {
    return { itinerary: rawItin, restaurants: rawRest };
  }
}

function normalizeTripData(raw, selection, fallbackCoords, partnerHotels = [], hydrated = {}) {
  const days = Math.max(1, Math.min(14, Number(selection.noOfDays) || 3));
  const targetBudget = Number(selection.budgetAmount) || 1500;
  const currency = selection.currency || "INR";
  const origin = selection.origin || "Your City";
  const baseLat = fallbackCoords?.lat || 15.2993;
  const baseLng = fallbackCoords?.lng || 74.124;

  const normalizeCoords = (coords, offsetIndex = 0) => {
    const lat = Number(coords?.latitude ?? coords?.lat);
    const lng = Number(coords?.longitude ?? coords?.lng);
    if (Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0)) {
      return { latitude: lat, longitude: lng };
    }
    const delta = (offsetIndex + 1) * 0.009;
    return { latitude: baseLat + delta, longitude: baseLng - delta };
  };

  const b = raw?.budgetBreakdown || {};
  const transport = Number(b.transport) || Math.round(targetBudget * 0.22);
  const accommodation = Number(b.accommodation) || Math.round(targetBudget * 0.34);
  const foodAndDining = Number(b.foodAndDining) || Math.round(targetBudget * 0.2);
  const activities = Number(b.activities) || Math.round(targetBudget * 0.12);
  const localTransport = Number(b.localTransport) || Math.round(targetBudget * 0.07);
  const sum = transport + accommodation + foodAndDining + activities + localTransport;
  const buffer = Number(b.buffer) || Math.max(0, targetBudget - sum);
  const totalEstimated = Number(b.totalEstimated) || sum + buffer;
  const remainingSavings = Math.max(0, targetBudget - sum);

  const mappedPartnerHotels = partnerHotels.map((ph, idx) => ({
    id: ph.id,
    isPartnerHotel: true,
    hotelName: ph.hotelName,
    hotelAddress: `${ph.hotelAddress || ""}, ${ph.city || ""}`.replace(/^,\s*/, ""),
    pricePerNightNumber: ph.pricePerNightNumber,
    pricePerNight: ph.pricePerNight,
    totalStayEstimate: `${ph.currency || currency} ${
      (Number(ph.pricePerNightNumber) || 1500) * Math.max(days - 1, 1)
    }`,
    rating: ph.rating || 4.8,
    amenities: ph.amenities || ["Verified Stay", "Instant Booking"],
    whyItFits: "Verified TripGo Curated Property — Instant Booking",
    description: ph.description || "Curated property listed and verified by TripGo Admin.",
    imageUrl: ph.imageUrl || "",
    geoCoordinates: normalizeCoords(ph.geoCoordinates, idx + 50),
  }));

  const aiHotels = (Array.isArray(raw?.hotels) ? raw.hotels : []).map((h, i) => ({
    hotelName: h.hotelName || h.name || `Hotel ${i + 1}`,
    hotelAddress: h.hotelAddress || h.address || selection.location,
    pricePerNightNumber:
      Number(h.pricePerNightNumber) || Math.round(accommodation / Math.max(days - 1, 1)),
    pricePerNight:
      h.pricePerNight ||
      `${currency} ${Math.round(accommodation / Math.max(days - 1, 1))}/night`,
    totalStayEstimate: h.totalStayEstimate || `${currency} ${accommodation}`,
    rating: Number(h.rating) || 4.5,
    amenities: Array.isArray(h.amenities) ? h.amenities : ["Wi-Fi", "Breakfast", "Central"],
    whyItFits: h.whyItFits || `Matched to your ${selection.budgetTier} budget`,
    description: h.description || "Well-reviewed accommodation convenient to major attractions.",
    geoCoordinates: normalizeCoords(h.geoCoordinates, i),
  }));

  const finalRestaurants = hydrated.restaurants || raw?.restaurants || [];
  const finalItinerary = hydrated.itinerary || raw?.itinerary || [];

  return {
    origin,
    location: raw?.location || selection.location,
    summary:
      raw?.summary ||
      `End-to-end ${days}-day journey from ${origin} to ${selection.location} tailored to ${targetBudget} ${currency}.`,
    cultureAndEtiquette:
      raw?.cultureAndEtiquette ||
      `Respect local traditions, dress modestly at heritage sites, and explore neighborhood markets in ${selection.location}.`,
    budgetFeasibility:
      raw?.budgetFeasibility ||
      (totalEstimated > targetBudget * 1.08 ? "Exceeds Budget" : "Comfortable"),
    budgetWarning: raw?.budgetWarning || "",
    bestTimeToVisit: raw?.bestTimeToVisit || "Spring & Autumn for pleasant weather",
    weatherNote: raw?.weatherNote || "Pack breathable layers and check local forecast.",
    localCurrency: raw?.localCurrency || currency,
    language: raw?.language || "Local language & English in travel hubs",
    safetyTips: Array.isArray(raw?.safetyTips) && raw.safetyTips.length
      ? raw.safetyTips
      : [
          "Keep digital booking receipts & ID handy.",
          "Confirm local taxi/auto meter or app fares before boarding.",
          "Carry small bills for street food stalls.",
        ],
    transportOptions: Array.isArray(raw?.transportOptions) ? raw.transportOptions : [],
    famousFoods: Array.isArray(raw?.famousFoods) ? raw.famousFoods : [],
    budgetBreakdown: {
      currency,
      targetBudget,
      transport,
      accommodation,
      foodAndDining,
      activities,
      localTransport,
      buffer,
      totalEstimated,
      remainingSavings,
    },
    hotels: [...mappedPartnerHotels, ...aiHotels],
    restaurants: finalRestaurants.map((r, i) => ({
      name: r.name || `Local Kitchen ${i + 1}`,
      cuisine: r.cuisine || "Regional Specialties",
      mealType: r.mealType || "Lunch & Dinner",
      avgCostNumber: Number(r.avgCostNumber) || Math.round(foodAndDining / (days * 2.5)),
      avgCostPerPerson:
        r.avgCostPerPerson || `${currency} ${Math.round(foodAndDining / (days * 2.5))}`,
      signatureDish: r.signatureDish || "Chef's Signature Plate",
      dietaryNote: r.dietaryNote || selection.dietary || "Local cuisine",
      rating: Number(r.rating) || 4.6,
      address: r.address || selection.location,
      geoCoordinates: normalizeCoords(r.geoCoordinates, i + 12),
    })),
    itinerary: finalItinerary.map((dayObj, dIdx) => ({
      day: Number(dayObj.day) || dIdx + 1,
      theme: dayObj.theme || `Day ${dIdx + 1} Discovery`,
      bestTimeSummary: dayObj.bestTimeSummary || "09:00 AM - 08:30 PM",
      places: (Array.isArray(dayObj.places) ? dayObj.places : []).map((p, pIdx) => ({
        timeSlot: p.timeSlot || `${9 + pIdx * 3}:00`,
        placeName: p.placeName || p.name || `Highlight ${pIdx + 1}`,
        placeDetails: p.placeDetails || p.details || "Explore this iconic landmark.",
        ticketPricing: p.ticketPricing || "Free / Varies",
        travelTime: p.travelTime || "15 mins transit",
        timeSpent: p.timeSpent || "2.5 hours",
        bestTimeToVisit: p.bestTimeToVisit || "Morning",
        proTip: p.proTip || "Arrive early for photos.",
        geoCoordinates: normalizeCoords(p.geoCoordinates, dIdx * 4 + pIdx + 24),
      })),
    })),
    packingChecklist:
      Array.isArray(raw?.packingChecklist) && raw.packingChecklist.length
        ? raw.packingChecklist
        : [
            { item: "ID / Passport & TripGo booking receipt", category: "Documents" },
            { item: "Comfortable walking shoes", category: "Apparel" },
            { item: "Power bank & universal adapter", category: "Tech" },
            { item: "Weather-appropriate jacket", category: "Apparel" },
          ],
    localPhrases:
      Array.isArray(raw?.localPhrases) && raw.localPhrases.length
        ? raw.localPhrases
        : [
            { phrase: "Hello", translation: "Warm local greeting", pronunciation: "Friendly tone" },
            { phrase: "Thank you", translation: "Expression of thanks", pronunciation: "Always polite" },
          ],
  };
}

export async function generateTripPlan(selection) {
  // Fetch fast local/Firestore partner hotels quickly; run geocoding IN PARALLEL with the AI generation!
  const allPartnerHotels = await Promise.race([
    getAllPartnerHotels(),
    new Promise((resolve) => setTimeout(() => resolve([]), 900)),
  ]);

  const destCity = (selection.location || "").split(",")[0].trim().toLowerCase();
  const matchingPartnerHotels = allPartnerHotels.filter(
    (h) =>
      h.status !== "paused" &&
      destCity &&
      ((h.city || "").toLowerCase().includes(destCity) ||
        destCity.includes((h.city || "").toLowerCase()))
  );

  const prompt = buildTripPrompt(selection, matchingPartnerHotels);
  const [coords, aiResult] = await Promise.all([
    geocodeLocation(selection.location).catch(() => null),
    invokeMultiProviderAI({
      messages: [{ role: "user", content: prompt }],
      jsonMode: true,
    }),
  ]);

  const parsed = extractJsonFromAI(aiResult.text);
  const hydrated = await hydrateMissingItineraryAndFood({ selection, raw: parsed });

  return {
    data: normalizeTripData(parsed, selection, coords, matchingPartnerHotels, hydrated),
    usedFallback: false,
    provider: aiResult.provider,
  };
}
