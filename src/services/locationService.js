import { CURATED_DESTINATIONS } from "@/constants/destinations";

const GOOGLE_MAPS_KEY =
  import.meta.env.VITE_GOOGLE_MAPS_API_KEY ||
  import.meta.env.VITE_GOOGLE_PLACE_API_KEY;

let googlePlacesPromise = null;

function loadGooglePlacesScript() {
  if (!GOOGLE_MAPS_KEY) return Promise.resolve(null);
  if (window.google?.maps?.places) return Promise.resolve(window.google.maps);
  if (googlePlacesPromise) return googlePlacesPromise;

  googlePlacesPromise = new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_KEY}&libraries=places`;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(window.google?.maps || null);
    script.onerror = () => resolve(null);
    document.head.appendChild(script);
  });

  return googlePlacesPromise;
}

async function searchWithGooglePlaces(query) {
  try {
    const maps = await loadGooglePlacesScript();
    if (!maps?.places?.AutocompleteService) return null;

    const service = new maps.places.AutocompleteService();
    return await new Promise((resolve) => {
      service.getPlacePredictions(
        { input: query, types: ["(regions)"] },
        (predictions, status) => {
          if (status !== maps.places.PlacesServiceStatus.OK || !predictions?.length) {
            resolve(null);
            return;
          }
          resolve(
            predictions.slice(0, 6).map((item) => ({
              id: item.place_id,
              label: item.description,
              mainText: item.structured_formatting?.main_text || item.description,
              secondaryText: item.structured_formatting?.secondary_text || "",
              source: "google",
              placeId: item.place_id,
            }))
          );
        }
      );
    });
  } catch {
    return null;
  }
}

async function searchWithPhoton(query) {
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=6&lang=en`;
  const resp = await fetch(url);
  if (!resp.ok) throw new Error("Photon search failed");
  const data = await resp.json();
  const seen = new Set();

  return (data.features || [])
    .map((f) => {
      const p = f.properties || {};
      const parts = [p.name, p.state, p.country].filter(Boolean);
      const label = [...new Set(parts)].join(", ");
      const [lng, lat] = f.geometry?.coordinates || [0, 0];
      return {
        id: `${p.osm_id || label}`,
        label,
        mainText: p.name || label,
        secondaryText: [p.state, p.country].filter(Boolean).join(", "),
        lat,
        lng,
        source: "osm",
      };
    })
    .filter((item) => {
      if (!item.label || seen.has(item.label)) return false;
      seen.add(item.label);
      return true;
    });
}

export async function searchLocations(query) {
  const trimmed = query?.trim();
  if (!trimmed || trimmed.length < 2) {
    return CURATED_DESTINATIONS.map((d) => ({
      id: d.id,
      label: d.name,
      mainText: d.name,
      secondaryText: d.region,
      lat: d.lat,
      lng: d.lng,
      source: "curated",
    }));
  }

  const googleResults = await searchWithGooglePlaces(trimmed);
  if (googleResults?.length) return googleResults;

  try {
    return await searchWithPhoton(trimmed);
  } catch {
    return CURATED_DESTINATIONS.filter((d) =>
      d.name.toLowerCase().includes(trimmed.toLowerCase())
    ).map((d) => ({
      id: d.id,
      label: d.name,
      mainText: d.name,
      secondaryText: d.region,
      lat: d.lat,
      lng: d.lng,
      source: "curated",
    }));
  }
}

export async function geocodeLocation(locationLabel) {
  if (!locationLabel) return null;
  try {
    const results = await searchWithPhoton(locationLabel);
    if (results?.[0]?.lat && results?.[0]?.lng) {
      return { lat: results[0].lat, lng: results[0].lng };
    }
  } catch {
    // ignore fallback failure
  }
  const match = CURATED_DESTINATIONS.find((d) =>
    locationLabel.toLowerCase().includes(d.name.split(",")[0].toLowerCase())
  );
  return match ? { lat: match.lat, lng: match.lng } : null;
}

/**
 * Reverse geocodes browser GPS coordinates via Nominatim (and Google Geocoder fallback)
 * to return a clean "City, State, Country" label for automatic Starting Location detection.
 */
export async function reverseGeocodeCoords(lat, lng) {
  try {
    const resp = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=en`
    );
    if (resp.ok) {
      const data = await resp.json();
      const addr = data?.address || {};
      const city =
        addr.city || addr.town || addr.village || addr.county || addr.state_district;
      const state = addr.state;
      const country = addr.country;
      const parts = [city, state, country].filter(Boolean);
      const label = [...new Set(parts)].join(", ");
      if (label) return label;
    }
  } catch {
    // fallback to Google Geocoder JS SDK
  }

  try {
    const maps = await loadGooglePlacesScript();
    if (maps?.Geocoder) {
      const geocoder = new maps.Geocoder();
      const label = await new Promise((resolve) => {
        geocoder.geocode({ location: { lat, lng } }, (results, status) => {
          if (status === "OK" && results?.length) {
            const locality =
              results.find((r) => r.types?.includes("locality")) || results[0];
            resolve(locality.formatted_address || null);
          } else {
            resolve(null);
          }
        });
      });
      if (label) return label;
    }
  } catch {
    // ignore
  }
  return null;
}

export function detectCurrentLocation() {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(new Error("Geolocation is not supported in this browser."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        const label = await reverseGeocodeCoords(latitude, longitude);
        if (label) {
          resolve({ label, lat: latitude, lng: longitude });
        } else {
          reject(new Error("Could not resolve your city name from GPS."));
        }
      },
      (err) => {
        reject(
          new Error(
            err?.code === 1
              ? "Location permission denied. Please allow location access in your browser."
              : "Unable to detect your current location."
          )
        );
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  });
}
