import {
  addDoc,
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "@/services/firebaseConfig";
import { invokeMultiProviderAI } from "@/services/llmRouter";

function buildSystemInstruction(tripContext, hasActivePhoto = false) {
  const base = `You are TripGo Genius — a friendly, expert Travel, Food, Heritage & Antiques Assistant.
RESPONSE STYLE RULES (STRICT):
- Write in clean, natural plain conversational text.
- NEVER use Markdown tables (no pipe "|" symbols or "|---|---|").
- NEVER use Markdown heading hashes ("###" or "##") or code blocks.
- Use simple short paragraphs and clean "•" bullet points when listing items.
- Provide 100% factual, helpful details with realistic local prices.
- When a customer uploads a photo:
  1) Food or hotel menu: name the dishes, ingredients, spice/taste profile, typical prices, and recommend the best dish to order.
  2) Antique piece or artifact: identify the exact object, material, cultural origin, historical dynasty/era, and approximate age in years/centuries.
  3) Hotel, restaurant, storefront, or landmark: identify the exact property/venue name, city/neighborhood, map location/address, highlights, and pricing.${
    hasActivePhoto
      ? "\n- IMPORTANT PHOTO MEMORY RULE: The customer already uploaded a photo in this conversation (attached for reference). Answer ALL follow-up questions (location, map address, pricing, menu, history, antique age) directly using the attached photo and earlier analysis without ever asking the customer to re-upload the image."
      : ""
  }`;

  if (!tripContext) return base;

  const origin = tripContext?.userSelection?.origin || tripContext?.tripData?.origin || "Origin";
  const location = tripContext?.userSelection?.location || tripContext?.tripData?.location;
  const days = tripContext?.userSelection?.noOfDays;
  const budget = tripContext?.userSelection?.budgetAmount;
  const currency = tripContext?.userSelection?.currency || "INR";

  return `${base}

Active Trip Context:
Route: ${origin} to ${location}, ${days} days, Budget ${budget} ${currency}.
Hotels: ${(tripContext?.tripData?.hotels || []).map((h) => h.hotelName).join(", ") || "N/A"}.
Restaurants: ${(tripContext?.tripData?.restaurants || []).map((r) => r.name).join(", ") || "N/A"}.`;
}

export async function sendConciergeMessage({
  user,
  message,
  imageDataUrl = "",
  activePhotoContext = "",
  history = [],
  tripContext = null,
}) {
  // Preserve latest uploaded photo from current turn OR previous turns in session!
  const latestHistoryPhoto = [...history].reverse().find((m) => m.imageDataUrl)?.imageDataUrl || "";
  const effectivePhoto = imageDataUrl || activePhotoContext || latestHistoryPhoto;
  const hasPhoto = Boolean(effectivePhoto);

  const systemInstruction = buildSystemInstruction(tripContext, hasPhoto);

  // Keep full conversation history (never filter out image turns — describe earlier images cleanly)
  const cleanHistory = history.slice(-10).map((m) => ({
    role: m.role === "assistant" ? "assistant" : "user",
    content: m.imageDataUrl
      ? `${m.content || "Uploaded photo"} [Customer uploaded a photo in this turn]`
      : m.content,
  }));

  const userContent = hasPhoto
    ? [
        {
          type: "text",
          text:
            message?.trim() ||
            "Analyze this uploaded image carefully: identify what it is, location/address if venue, history/age if antique, or best dishes & prices if food.",
        },
        {
          type: "image_url",
          image_url: { url: effectivePhoto },
        },
      ]
    : message;

  const { text, provider } = await invokeMultiProviderAI({
    messages: [...cleanHistory, { role: "user", content: userContent }],
    systemInstruction,
    jsonMode: false,
    hasImage: hasPhoto,
  });

  if (user?.uid) {
    saveChatTurn({
      userId: user.uid,
      tripId: tripContext?.id || "global",
      message: imageDataUrl ? `[Uploaded Photo] ${message}` : message,
      reply: text,
    }).catch(() => {});
  }

  return { reply: text, provider };
}

async function saveChatTurn({ userId, tripId, message, reply }) {
  const ref = collection(db, "users", userId, "chats");
  await addDoc(ref, {
    tripId,
    role: "user",
    content: message,
    createdAt: serverTimestamp(),
  });
  await addDoc(ref, {
    tripId,
    role: "assistant",
    content: reply,
    createdAt: serverTimestamp(),
  });
}

export async function loadRecentChatHistory(userId, tripId = "global") {
  if (!userId) return [];
  try {
    const ref = collection(db, "users", userId, "chats");
    const q = query(ref, orderBy("createdAt", "desc"), limit(24));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((item) => !tripId || item.tripId === tripId)
      .reverse();
  } catch {
    return [];
  }
}
