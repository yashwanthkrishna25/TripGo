import {
  CURATED_DESTINATIONS,
  DESTINATION_LUXURY_HEROES,
  FALLBACK_CATEGORY_IMAGES,
} from "@/constants/destinations";
import { hashStringIndex } from "@/utils/formatters";

const GOOGLE_MAPS_KEY =
  import.meta.env.VITE_GOOGLE_MAPS_API_KEY ||
  import.meta.env.VITE_GOOGLE_PLACE_API_KEY;

const photoCache = new Map();
const usedInSession = new Set();

const BLOCKED_FILENAME_TERMS = [
  "map",
  "locator",
  "flag",
  "emblem",
  "coat_of_arms",
  "seal",
  "logo",
  "diagram",
  "chart",
  "svg",
  "icon",
  "blank",
  "district",
  "taluk",
  "division",
  "administrative",
  "outline",
  "silhouette",
  "signature",
  "portrait",
  "headshot",
  "actor",
  "actress",
  "film",
  "movie",
  "poster",
  "manuscript",
  "painting",
  "fresco",
  "miniature",
  "vijay",
  "caricature",
  "screenshot",
  "slum",
  "shanty",
  "shack",
  "dharavi",
  "poverty",
  "garbage",
  "trash",
  "dump",
  "crowded_alley",
  "ruin",
  "broken",
];

const COASTAL_HINTS = [
  "beach",
  "goa",
  "bali",
  "santorini",
  "maldives",
  "phuket",
  "kerala",
  "amalfi",
  "island",
  "resort",
  "lagoon",
  "coastal",
];

const INDIAN_FOOD_HINTS = [
  "indian",
  "mughlai",
  "south indian",
  "north indian",
  "biryani",
  "dosa",
  "thali",
  "karim",
  "saravana",
  "paranthe",
  "dhaba",
  "tandoori",
  "curry",
  "masala",
  "chaat",
  "delhi",
  "mumbai",
  "hyderabad",
  "bengaluru",
  "chennai",
  "jaipur",
  "kerala",
];

function isValidPhotoUrl(url = "", query = "") {
  if (!url || typeof url !== "string") return false;
  const lower = url.toLowerCase();
  const qLower = (query || "").toLowerCase();
  if (!lower.startsWith("http")) return false;
  if (lower.endsWith(".svg") || lower.includes(".svg?")) return false;
  if (BLOCKED_FILENAME_TERMS.some((term) => lower.includes(term))) return false;
  // Prevent unrelated Taj Mahal photos appearing for hotels/restaurants in other places
  if (lower.includes("taj_mahal") && !qLower.includes("taj mahal") && !qLower.includes("agra")) {
    return false;
  }
  return true;
}

function withTimeout(promise, ms = 3200) {
  return Promise.race([
    promise,
    new Promise((resolve) => setTimeout(() => resolve(null), ms)),
  ]);
}

function pickContextFallbackPool(query = "", category = "place") {
  const lower = query.toLowerCase();

  if (category === "hotel") {
    const isCoastal = COASTAL_HINTS.some((h) => lower.includes(h));
    return isCoastal
      ? FALLBACK_CATEGORY_IMAGES.hotel
      : FALLBACK_CATEGORY_IMAGES.hotel_city || FALLBACK_CATEGORY_IMAGES.hotel;
  }

  if (category === "restaurant") {
    const isIndian = INDIAN_FOOD_HINTS.some((h) => lower.includes(h));
    return isIndian
      ? FALLBACK_CATEGORY_IMAGES.restaurant_indian || FALLBACK_CATEGORY_IMAGES.restaurant
      : FALLBACK_CATEGORY_IMAGES.restaurant;
  }

  if (category === "food") {
    const isIndian = INDIAN_FOOD_HINTS.some((h) => lower.includes(h));
    return isIndian
      ? FALLBACK_CATEGORY_IMAGES.restaurant_indian || FALLBACK_CATEGORY_IMAGES.food
      : FALLBACK_CATEGORY_IMAGES.food || FALLBACK_CATEGORY_IMAGES.restaurant;
  }

  return FALLBACK_CATEGORY_IMAGES[category] || FALLBACK_CATEGORY_IMAGES.place;
}

function matchLuxuryDestinationImage(query = "") {
  const normalized = (query || "").toLowerCase();
  if (!normalized) return null;
  for (const [cityKey, imgUrl] of Object.entries(DESTINATION_LUXURY_HEROES)) {
    if (normalized.includes(cityKey)) return imgUrl;
  }
  const curatedMatch = CURATED_DESTINATIONS.find((d) =>
    normalized.includes(d.name.split(",")[0].toLowerCase())
  );
  return curatedMatch?.image || null;
}

function getUniqueFallback(query, category = "place", slotIndex = 0) {
  if (category === "destination") {
    const heroImg = matchLuxuryDestinationImage(query);
    if (heroImg) return heroImg;
  }
  const pool = pickContextFallbackPool(query, category);
  const baseIdx = hashStringIndex(`${category}:${query || ""}:${slotIndex}`, pool.length);
  return pool[(baseIdx + slotIndex) % pool.length];
}

// Live Google Places API (New) Photo Lookup — pulls crisp luxury landmarks, hotels & dining photos
async function fetchGooglePlacePhoto(query, category = "place") {
  if (!GOOGLE_MAPS_KEY) return null;
  try {
    const refinedQuery =
      category === "hotel"
        ? `${query} luxury hotel exterior pool`
        : category === "restaurant" || category === "food"
        ? `${query} fine dining restaurant food`
        : category === "destination"
        ? `${query} iconic landmark skyline architecture tourism`
        : `${query} tourist landmark attraction`;

    const resp = await withTimeout(
      fetch("https://places.googleapis.com/v1/places:searchText", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": GOOGLE_MAPS_KEY,
          "X-Goog-FieldMask": "places.displayName,places.photos",
        },
        body: JSON.stringify({
          textQuery: refinedQuery,
          maxResultCount: 4,
        }),
      }),
      3200
    );

    if (!resp || !resp.ok) return null;
    const data = await resp.json();
    for (const place of data?.places || []) {
      const photos = place?.photos || [];
      const landscape =
        photos.find((p) => !p.widthPx || !p.heightPx || p.widthPx >= p.heightPx * 0.9) ||
        photos[0];
      if (landscape?.name) {
        return `https://places.googleapis.com/v1/${landscape.name}/media?maxWidthPx=1600&key=${encodeURIComponent(
          GOOGLE_MAPS_KEY
        )}`;
      }
    }
    return null;
  } catch {
    return null;
  }
}

async function fetchWikipediaCandidates(query, category = "place") {
  // Never run generic Wikipedia search for hotels or restaurants (avoids actor/person portraits & paintings)
  if (category === "hotel" || category === "restaurant" || category === "food") {
    return [];
  }
  try {
    const clean = query.replace(/[^\w\s,]/g, " ").trim();
    const url = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
      clean
    )}&gsrlimit=5&prop=pageimages|description&piprop=thumbnail&pithumbsize=1200&format=json&origin=*`;
    const resp = await withTimeout(fetch(url), 1800);
    if (!resp || !resp.ok) return [];
    const data = await resp.json();
    const pages = Object.values(data?.query?.pages || {});
    return pages
      .filter((p) => {
        const desc = (p?.description || "").toLowerCase();
        if (
          desc.includes("actor") ||
          desc.includes("politician") ||
          desc.includes("film") ||
          desc.includes("singer") ||
          desc.includes("novelist") ||
          desc.includes("painting")
        ) {
          return false;
        }
        const thumb = p?.thumbnail;
        if (!thumb?.source) return false;
        if (thumb.width && thumb.height && thumb.width < thumb.height * 1.05) {
          return false;
        }
        return isValidPhotoUrl(thumb.source, query);
      })
      .map((p) => p.thumbnail.source);
  } catch {
    return [];
  }
}

async function fetchWikimediaCommonsCandidates(query, category = "place") {
  try {
    const scopedQuery =
      category === "hotel"
        ? `${query} hotel building interior`
        : category === "restaurant" || category === "food"
        ? `${query} dish cuisine food`
        : query;

    const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
      `${scopedQuery} filetype:bitmap`
    )}&gsrnamespace=6&gsrlimit=6&prop=imageinfo&iiprop=url|dimensions|extmetadata&iiurlwidth=1200&format=json&origin=*`;
    const resp = await withTimeout(fetch(url), 1800);
    if (!resp || !resp.ok) return [];
    const data = await resp.json();
    const pages = Object.values(data?.query?.pages || {});
    return pages
      .map((p) => {
        const info = p?.imageinfo?.[0];
        if (!info) return null;
        if (info.width && info.height && info.width < info.height * 1.15) return null;
        const metaText = [
          p.title,
          info?.extmetadata?.ObjectName?.value,
          info?.extmetadata?.Categories?.value,
          info?.extmetadata?.ImageDescription?.value,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        if (BLOCKED_FILENAME_TERMS.some((term) => metaText.includes(term))) {
          return null;
        }
        return info.thumburl || info.url;
      })
      .filter((src) => isValidPhotoUrl(src, query) && /\.(jpe?g|png|webp)/i.test(src));
  } catch {
    return [];
  }
}

function pickUnused(candidates = [], slotIndex = 0) {
  if (!candidates.length) return null;
  for (let i = 0; i < candidates.length; i += 1) {
    const candidate = candidates[(slotIndex + i) % candidates.length];
    if (!usedInSession.has(candidate)) {
      usedInSession.add(candidate);
      return candidate;
    }
  }
  return candidates[slotIndex % candidates.length];
}

/**
 * Context-verified high-resolution photo resolver:
 * 1. Curated destination hero match for known destinations
 * 2. Google Places real photography (authoritative for specific hotels/restaurants/landmarks)
 * 3. Strictly filtered Wikimedia Commons / Wikipedia landscape photography (rejects portraits/paintings)
 * 4. Sub-category matched 4K Unsplash photography (e.g. city hotel vs coastal resort, Indian cuisine vs fine dining)
 */
export async function resolvePhotoUrl(query, category = "place", slotIndex = 0) {
  const cleanQuery = (query || "").trim();
  const cacheKey = `v3:${category}:${cleanQuery.toLowerCase()}:${slotIndex}`;
  if (photoCache.has(cacheKey)) {
    return photoCache.get(cacheKey);
  }

  if (category === "destination" && cleanQuery) {
    const luxuryHero = matchLuxuryDestinationImage(cleanQuery);
    if (luxuryHero) {
      photoCache.set(cacheKey, luxuryHero);
      return luxuryHero;
    }
  }

  if (cleanQuery) {
    // 1. Prioritize real Google Places photo so exact hotel / restaurant / landmark renders faithfully
    const googleUrl = await fetchGooglePlacePhoto(cleanQuery, category);
    if (googleUrl && !usedInSession.has(googleUrl)) {
      usedInSession.add(googleUrl);
      photoCache.set(cacheKey, googleUrl);
      return googleUrl;
    }

    // 2. Fallback to strict landscape Wikimedia Commons / Wikipedia only for clear non-portrait hits
    const [commonsList, wikiList] = await Promise.all([
      fetchWikimediaCommonsCandidates(cleanQuery, category),
      fetchWikipediaCandidates(cleanQuery, category),
    ]);

    const chosen =
      pickUnused(commonsList, slotIndex) || pickUnused(wikiList, slotIndex);
    if (chosen) {
      photoCache.set(cacheKey, chosen);
      return chosen;
    }
  }

  const fallback = getUniqueFallback(cleanQuery, category, slotIndex);
  photoCache.set(cacheKey, fallback);
  return fallback;
}

export function getImmediateFallbackPhoto(query, category = "place", slotIndex = 0) {
  return getUniqueFallback(query, category, slotIndex);
}
