import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "@/services/firebaseConfig";

const HOTELS_COLLECTION = "hotels";
const LOCAL_HOTELS_KEY = "tripgo_partner_hotels_v1";

export const CURATED_PARTNER_HOTELS = [
  {
    id: "partner_imperial_delhi",
    hotelName: "The Imperial New Delhi",
    city: "Delhi",
    hotelAddress: "Janpath Lane, Connaught Place, New Delhi 110001",
    pricePerNightNumber: 12500,
    currency: "INR",
    pricePerNight: "INR 12500/night",
    roomsAvailable: 18,
    rating: 4.9,
    tier: "Ultra Luxury",
    imageUrl:
      "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1400&q=85",
    amenities: ["Heritage Suites", "Breakfast Included", "Pool", "Spa"],
    description: "Iconic art-deco landmark hotel steps from Connaught Place & India Gate.",
    geoCoordinates: { latitude: 28.6256, longitude: 77.2185 },
    status: "approved",
  },
  {
    id: "partner_bloomrooms_delhi",
    hotelName: "Bloomrooms @ New Delhi Station",
    city: "Delhi",
    hotelAddress: "Arakashan Road, Paharganj, New Delhi 110055",
    pricePerNightNumber: 3400,
    currency: "INR",
    pricePerNight: "INR 3400/night",
    roomsAvailable: 26,
    rating: 4.5,
    tier: "Balanced Comfort",
    imageUrl:
      "https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1400&q=85",
    amenities: ["Free Wi-Fi", "24/7 Cafe", "Rain Shower", "Metro Access"],
    description: "Crisp modern boutique rooms adjacent to New Delhi Railway Station & Airport Express.",
    geoCoordinates: { latitude: 28.6438, longitude: 77.2167 },
    status: "approved",
  },
  {
    id: "partner_taj_aguada_goa",
    hotelName: "Taj Fort Aguada Resort & Spa",
    city: "Goa",
    hotelAddress: "Sinquerim, Candolim, North Goa 403515",
    pricePerNightNumber: 11500,
    currency: "INR",
    pricePerNight: "INR 11500/night",
    roomsAvailable: 14,
    rating: 4.9,
    tier: "Boutique Luxury",
    imageUrl:
      "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1400&q=85",
    amenities: ["Sea View", "Infinity Pool", "Beach Access", "Breakfast"],
    description: "16th-century coastal rampart resort overlooking the Arabian Sea in North Goa.",
    geoCoordinates: { latitude: 15.4925, longitude: 73.7736 },
    status: "approved",
  },
  {
    id: "partner_kumarakom_kerala",
    hotelName: "Kumarakom Lake Resort",
    city: "Kerala",
    hotelAddress: "Vayitharamattom, Kumarakom, Kerala 686563",
    pricePerNightNumber: 9800,
    currency: "INR",
    pricePerNight: "INR 9800/night",
    roomsAvailable: 12,
    rating: 4.8,
    tier: "Boutique Luxury",
    imageUrl:
      "https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=1400&q=85",
    amenities: ["Backwater Cruises", "Ayurveda Spa", "Pool Villas", "Free Wi-Fi"],
    description: "Heritage backwater retreat set on the serene shores of Vembanad Lake.",
    geoCoordinates: { latitude: 9.6175, longitude: 76.4301 },
    status: "approved",
  },
  {
    id: "partner_katikies_santorini",
    hotelName: "Katikies Chromata Caldera Suites",
    city: "Santorini",
    hotelAddress: "Imerovigli Cliffside, Santorini 84700, Greece",
    pricePerNightNumber: 18500,
    currency: "INR",
    pricePerNight: "INR 18500/night",
    roomsAvailable: 9,
    rating: 4.9,
    tier: "Ultra Luxury",
    imageUrl:
      "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1400&q=85",
    amenities: ["Caldera Infinity Pool", "Sunset Terrace", "Airport Shuttle"],
    description: "White-washed Cycladic cliffside suites perched above the Aegean caldera.",
    geoCoordinates: { latitude: 36.4326, longitude: 25.4235 },
    status: "approved",
  },
  {
    id: "partner_hoshinoya_kyoto",
    hotelName: "Hoshinoya Riverside Ryokan",
    city: "Kyoto",
    hotelAddress: "Arashiyama Genrokuzancho, Nishikyo Ward, Kyoto",
    pricePerNightNumber: 16200,
    currency: "INR",
    pricePerNight: "INR 16200/night",
    roomsAvailable: 11,
    rating: 4.9,
    tier: "Ultra Luxury",
    imageUrl:
      "https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=1400&q=85",
    amenities: ["River Boat Arrival", "Kaiseki Dining", "Tatami Suites"],
    description: "Tranquil Oi River sanctuary immersed in Arashiyama cedar and maple hills.",
    geoCoordinates: { latitude: 35.0124, longitude: 135.6705 },
    status: "approved",
  },
];

function getLocalHotels() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_HOTELS_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveLocalHotels(list) {
  localStorage.setItem(LOCAL_HOTELS_KEY, JSON.stringify(list));
}

export async function addOrganizerHotel(organizer, hotelInput) {
  const id = `hotel_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const payload = {
    id,
    organizerId: organizer?.uid || organizer?.email || "partner",
    organizerName: organizer?.name || "Partner Hotelier",
    organizerEmail: organizer?.email || "",
    hotelName: hotelInput.hotelName,
    city: hotelInput.city,
    hotelAddress: hotelInput.hotelAddress,
    pricePerNightNumber: Number(hotelInput.pricePerNightNumber) || 2500,
    currency: hotelInput.currency || "INR",
    pricePerNight: `${hotelInput.currency || "INR"} ${Number(hotelInput.pricePerNightNumber) || 2500}/night`,
    roomsAvailable: Number(hotelInput.roomsAvailable) || 10,
    rating: Number(hotelInput.rating) || 4.7,
    tier: hotelInput.tier || "Balanced Comfort",
    partnerUpiId: String(hotelInput.partnerUpiId || "").trim(),
    imageUrl: hotelInput.imageUrl || "",
    amenities: Array.isArray(hotelInput.amenities)
      ? hotelInput.amenities
      : String(hotelInput.amenities || "Wi-Fi, Breakfast, Pool")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
    description: hotelInput.description || "",
    geoCoordinates: {
      latitude: Number(hotelInput.latitude) || 0,
      longitude: Number(hotelInput.longitude) || 0,
    },
    status: "approved",
    createdAtMs: Date.now(),
  };

  saveLocalHotels([payload, ...getLocalHotels().filter((h) => h.id !== id)]);

  try {
    await setDoc(doc(db, HOTELS_COLLECTION, id), {
      ...payload,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn("Firestore hotel write saved locally:", err?.message);
  }
  return payload;
}

export async function syncCuratedPartnerHotels(adminUser) {
  const now = Date.now();
  const existingLocal = getLocalHotels();
  const merged = new Map(existingLocal.map((h) => [h.id, h]));

  for (const h of CURATED_PARTNER_HOTELS) {
    if (!merged.has(h.id)) {
      const record = {
        ...h,
        organizerId: adminUser?.uid || "admin_yash",
        organizerName: adminUser?.name || "TripGo Verified Partners",
        organizerEmail: adminUser?.email || "yash.admin@tripgo.app",
        createdAtMs: now,
      };
      merged.set(h.id, record);
      try {
        await setDoc(
          doc(db, HOTELS_COLLECTION, h.id),
          { ...record, createdAt: serverTimestamp() },
          { merge: true }
        );
      } catch {
        // local copy preserved
      }
    }
  }
  const result = Array.from(merged.values()).sort(
    (a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0)
  );
  saveLocalHotels(result);
  return result;
}

export async function getAllPartnerHotels() {
  const merged = new Map();
  getLocalHotels().forEach((h) => merged.set(h.id, h));
  try {
    const snap = await getDocs(collection(db, HOTELS_COLLECTION));
    snap.docs.forEach((d) => merged.set(d.id, { id: d.id, ...d.data() }));
  } catch {
    // fallback already populated
  }
  return Array.from(merged.values()).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
}

export async function getOrganizerHotels(organizerId) {
  if (!organizerId) return [];
  try {
    const q = query(
      collection(db, HOTELS_COLLECTION),
      where("organizerId", "==", organizerId)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
  } catch {
    return getLocalHotels().filter((h) => h.organizerId === organizerId);
  }
}

export async function updatePartnerHotel(hotelId, patch) {
  saveLocalHotels(
    getLocalHotels().map((h) => (h.id === hotelId ? { ...h, ...patch } : h))
  );
  try {
    await updateDoc(doc(db, HOTELS_COLLECTION, hotelId), patch);
  } catch {
    // local updated
  }
}

export async function deletePartnerHotel(hotelId) {
  saveLocalHotels(getLocalHotels().filter((h) => h.id !== hotelId));
  try {
    await deleteDoc(doc(db, HOTELS_COLLECTION, hotelId));
  } catch {
    // local deleted
  }
}
