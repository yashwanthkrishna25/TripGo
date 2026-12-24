import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
} from "firebase/firestore";
import { db, isFirebaseConfigured } from "@/services/firebaseConfig";
import {
  deleteBackendFeedback,
  fetchPublicFeedback,
  postCustomerFeedback,
} from "@/services/apiClient";

const LOCAL_KEY = "tripgo_customer_feedback_v1";

export const FEEDBACK_CATEGORIES = [
  "Overall Experience",
  "AI Trip Planner",
  "Booking & Payments",
  "UI/UX Design",
  "Mobile Speed",
];

function loadLocalFeedback() {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalFeedback(items) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify((items || []).slice(0, 150)));
  } catch {
    // Ignore storage quota issues
  }
}

export function summarizeFeedback(items = []) {
  const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let sum = 0;
  let validCount = 0;
  for (const r of items) {
    const rating = Math.min(5, Math.max(1, Math.round(Number(r?.rating) || 0)));
    if (rating >= 1 && rating <= 5) {
      distribution[rating] += 1;
      sum += rating;
      validCount += 1;
    }
  }
  const averageRating = validCount > 0 ? Number((sum / validCount).toFixed(1)) : 0;
  return {
    averageRating,
    totalReviews: validCount,
    distribution,
  };
}

/**
 * Updates the JSON-LD WebApplication schema in index.html with genuine aggregateRating
 * ONLY when real submitted reviews exist (strictly compliant with Google Review Snippet policy).
 */
export function syncSeoStructuredData({ averageRating, totalReviews, reviews = [] }) {
  if (typeof document === "undefined") return;
  const el = document.getElementById("tripgo-schema-jsonld");
  if (!el) return;

  const baseSchema = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "TripGo. Travel Companion",
    url: "https://trip-go-chi.vercel.app/",
    applicationCategory: "TravelApplication",
    operatingSystem: "Web",
    description:
      "AI-powered budget trip planner, live Google Maps explorer, curated luxury stays, famous local foods, and multi-modal transit booking platform.",
    author: {
      "@type": "Person",
      name: "P. Yashwanth Krishna",
      url: "https://github.com/yashwanthkrishna25",
    },
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "INR",
    },
  };

  if (totalReviews > 0 && averageRating > 0) {
    baseSchema.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: String(averageRating),
      bestRating: "5",
      worstRating: "1",
      ratingCount: String(totalReviews),
    };
    const publicReviews = reviews.filter((r) => r.allowFeature !== false).slice(0, 5);
    if (publicReviews.length > 0) {
      baseSchema.review = publicReviews.map((r) => ({
        "@type": "Review",
        author: { "@type": "Person", name: String(r.name || "Traveler") },
        reviewRating: {
          "@type": "Rating",
          ratingValue: String(r.rating),
          bestRating: "5",
          worstRating: "1",
        },
        reviewBody: String(r.comment || ""),
        datePublished: r.createdAtMs
          ? new Date(r.createdAtMs).toISOString().slice(0, 10)
          : undefined,
      }));
    }
  }

  el.textContent = JSON.stringify(baseSchema);
}

export async function fetchCustomerFeedback() {
  const mergedMap = new Map();

  // 1. Read Express backend feedback
  const backendPromise = fetchPublicFeedback()
    .then((res) => (res.ok && Array.isArray(res.data?.reviews) ? res.data.reviews : []))
    .catch(() => []);

  // 2. Read Firebase Firestore feedback collection
  const firestorePromise = isFirebaseConfigured
    ? getDocs(
        query(collection(db, "feedback"), orderBy("createdAtMs", "desc"), limit(120))
      )
        .then((snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() })))
        .catch(() => [])
    : Promise.resolve([]);

  const [backendList, firestoreList] = await Promise.all([backendPromise, firestorePromise]);

  for (const item of [...firestoreList, ...backendList, ...loadLocalFeedback()]) {
    if (!item?.id) continue;
    if (!mergedMap.has(item.id)) {
      mergedMap.set(item.id, item);
    }
  }

  const reviews = Array.from(mergedMap.values()).sort(
    (a, b) => Number(b.createdAtMs || 0) - Number(a.createdAtMs || 0)
  );
  saveLocalFeedback(reviews);

  const summary = summarizeFeedback(reviews);
  syncSeoStructuredData({ ...summary, reviews });

  return { reviews, summary };
}

export async function submitCustomerFeedback({
  rating,
  name,
  city = "",
  testedCity = "",
  category = "Overall Experience",
  comment,
  allowFeature = true,
  source = "web",
  user = null,
}) {
  const cleanName = String(name || "").trim().slice(0, 80);
  const cleanComment = String(comment || "").trim().slice(0, 600);
  const numRating = Math.min(5, Math.max(1, Math.round(Number(rating) || 0)));

  if (!numRating || numRating < 1 || numRating > 5) {
    throw new Error("Please select a 1 to 5 star rating.");
  }
  if (cleanName.length < 2) {
    throw new Error("Please enter your name (minimum 2 characters).");
  }
  if (cleanComment.length < 5) {
    throw new Error("Please write a short review (minimum 5 characters).");
  }

  const reviewId = `fb_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const item = {
    id: reviewId,
    rating: numRating,
    name: cleanName,
    city: String(city || "").trim().slice(0, 80),
    testedCity: String(testedCity || "").trim().slice(0, 80),
    category: FEEDBACK_CATEGORIES.includes(category) ? category : "Overall Experience",
    comment: cleanComment,
    allowFeature: Boolean(allowFeature),
    source: String(source || "web").slice(0, 32),
    verified: Boolean(user?.uid),
    userId: user?.uid || "",
    createdAtMs: Date.now(),
  };

  let persistedCloud = false;
  let persistedBackend = false;

  if (isFirebaseConfigured) {
    try {
      await setDoc(doc(db, "feedback", reviewId), item);
      persistedCloud = true;
    } catch {
      // Graceful fallback if Firestore rules update hasn't been published yet
    }
  }

  const backendRes = await postCustomerFeedback(item).catch(() => ({ ok: false }));
  if (backendRes?.ok) {
    persistedBackend = true;
  }

  const localExisting = loadLocalFeedback();
  const nextList = [item, ...localExisting.filter((f) => f.id !== item.id)];
  saveLocalFeedback(nextList);

  const summary = summarizeFeedback(nextList);
  syncSeoStructuredData({ ...summary, reviews: nextList });

  return {
    review: item,
    summary,
    persistedCloud,
    persistedBackend,
  };
}

export async function removeCustomerFeedback(id, adminToken = "") {
  if (!id) return false;
  if (isFirebaseConfigured) {
    try {
      await deleteDoc(doc(db, "feedback", id));
    } catch {
      // Ignore if rules block client delete
    }
  }
  if (adminToken) {
    await deleteBackendFeedback(adminToken, id).catch(() => {});
  }
  const filtered = loadLocalFeedback().filter((f) => f.id !== id);
  saveLocalFeedback(filtered);
  return true;
}
