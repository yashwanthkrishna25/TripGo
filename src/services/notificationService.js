import { getImmediateFallbackPhoto } from "@/services/photoService";
import { dispatchServerNotifications } from "@/services/apiClient";

const EMAILJS_SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID;
const EMAILJS_TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
const EMAILJS_PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

export function buildTripQrUrl(tripUrl = "") {
  if (!tripUrl) return "";
  return `https://api.qrserver.com/v1/create-qr-code/?size=280x280&data=${encodeURIComponent(
    tripUrl
  )}`;
}

export function buildCompleteTripMessage({ user, userSelection, tripData, tripUrl }) {
  const location = userSelection?.location || tripData?.location || "Your Trip";
  const origin = userSelection?.origin || tripData?.origin || "Origin";
  const coverImage = getImmediateFallbackPhoto(location, "destination", 0);
  const qrImageUrl = buildTripQrUrl(tripUrl);

  const lines = [
    `TripGo. Travel Companion — Your Complete AI Trip & Master QR Pass`,
    `Traveler: ${user?.name || "Traveler"}`,
    `Route: ${origin} -> ${location} (${userSelection?.noOfDays || 3} Days)`,
    `Budget: ${userSelection?.budgetAmount} ${userSelection?.currency || "INR"}`,
    tripUrl ? `Scan / Open Live Trip Plan: ${tripUrl}` : "",
    qrImageUrl ? `Scannable Master Trip QR Code: ${qrImageUrl}` : "",
    `Destination Cover Photo: ${coverImage}`,
    "",
    `--- Transport Options & Estimated Fares ---`,
    ...(tripData?.transportOptions || []).map(
      (t) => `• ${t.mode} (${t.provider}): ${t.costDisplay || t.estimatedCost} (${t.duration})`
    ),
    "",
    `--- Top Budget-Matched Hotels ---`,
    ...(tripData?.hotels || []).slice(0, 6).map(
      (h) => `• ${h.hotelName} — ${h.pricePerNight} | ${h.hotelAddress}`
    ),
    "",
    `--- Famous Foods & Restaurants ---`,
    ...(tripData?.famousFoods || []).slice(0, 5).map(
      (f) => `• ${f.dish} — ${f.typicalPrice}${f.whereToTry ? ` (${f.whereToTry})` : ""}`
    ),
    ...(tripData?.restaurants || []).slice(0, 6).map(
      (r) => `• ${r.name} (${r.cuisine}) — ${r.signatureDish} (${r.avgCostPerPerson})`
    ),
    "",
    `--- Day-by-Day Itinerary ---`,
    ...(tripData?.itinerary || []).map((d) => {
      const stops = (d.places || [])
        .map((p) => `${p.timeSlot}: ${p.placeName} (${p.ticketPricing})`)
        .join(" | ");
      return `Day ${d.day} (${d.theme}): ${stops}`;
    }),
  ].filter((x) => x !== undefined);

  return lines.join("\n");
}

/**
 * Renders a branded PNG card with TripGo Logo, Route, Budget, Highlights & Scannable QR Code
 * so customers can download and share an instant visual Trip Pass via WhatsApp or Email.
 */
export async function generateBrandedTripQrCardPng({
  user,
  userSelection,
  tripData,
  tripId,
  booking = null,
}) {
  const tripUrl =
    typeof window !== "undefined" ? `${window.location.origin}/view-trip/${tripId}?qr=1` : "";
  const qrSrc = buildTripQrUrl(tripUrl);

  const canvas = document.createElement("canvas");
  canvas.width = 960;
  canvas.height = 540;
  const ctx = canvas.getContext("2d");

  // Background Moss Black luxury card frame
  ctx.fillStyle = "#232620";
  ctx.fillRect(0, 0, 960, 540);

  // Warm Stone inner card
  ctx.fillStyle = "#F4EFEA";
  ctx.beginPath();
  ctx.roundRect(24, 24, 912, 492, 28);
  ctx.fill();

  // Top Header Bar
  ctx.fillStyle = "#232620";
  ctx.beginPath();
  ctx.roundRect(24, 24, 912, 88, [28, 28, 0, 0]);
  ctx.fill();

  // Coral accent badge (TripGo Logo square)
  ctx.fillStyle = "#F25C6E";
  ctx.beginPath();
  ctx.roundRect(52, 44, 48, 48, 12);
  ctx.fill();

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 24px sans-serif";
  ctx.fillText("T", 68, 76);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 28px sans-serif";
  ctx.fillText("TripGo.", 116, 72);
  ctx.fillStyle = "#D4CFC7";
  ctx.font = "bold 11px sans-serif";
  ctx.fillText("OFFICIAL AI TRAVEL & BOOKING QR PASS", 116, 92);

  if (booking?.pnr) {
    ctx.fillStyle = "#F25C6E";
    ctx.beginPath();
    ctx.roundRect(700, 48, 210, 40, 20);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 15px monospace";
    ctx.fillText(`PASS: ${booking.pnr}`, 726, 73);
  }

  // Main Details Left Column
  const origin = userSelection?.origin || tripData?.origin || "Origin";
  const dest = userSelection?.location || tripData?.location || "Destination";
  const days = userSelection?.noOfDays || tripData?.itinerary?.length || 3;
  const budgetStr = `${userSelection?.currency || "INR"} ${userSelection?.budgetAmount || ""}`;

  ctx.fillStyle = "#232620";
  ctx.font = "bold 30px sans-serif";
  ctx.fillText(`${origin} → ${dest}`.slice(0, 38), 52, 165);

  ctx.fillStyle = "#5B5E55";
  ctx.font = "16px sans-serif";
  ctx.fillText(
    `Traveler: ${user?.name || booking?.customerName || "Traveler"}  •  ${days} Days  •  Budget: ${budgetStr}`,
    52,
    198
  );

  // Highlights blocks
  const blocks = [
    {
      label: "TRANSIT & PREFERENCE",
      val: booking
        ? `${booking.itemTitle} ${booking.travelDate ? `(${booking.travelDate})` : ""}`
        : (tripData?.transportOptions || [])
            .slice(0, 3)
            .map((t) => `${t.mode}: ${t.costDisplay || t.estimatedCost}`)
            .join(" | ") || "Multimodal Routes",
    },
    {
      label: "TOP STAY & FAMOUS FOOD",
      val: `${tripData?.hotels?.[0]?.hotelName || "Verified Stay"}  •  ${
        tripData?.famousFoods?.[0]?.dish || tripData?.restaurants?.[0]?.signatureDish || "Local Cuisine"
      }`,
    },
    {
      label: "DAY 1 HIGHLIGHTS",
      val:
        (tripData?.itinerary?.[0]?.places || [])
          .slice(0, 3)
          .map((p) => p.placeName)
          .join(" → ") || "Curated Iconic Stops",
    },
  ];

  let yPos = 240;
  for (const b of blocks) {
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.roundRect(52, yPos, 560, 66, 14);
    ctx.fill();

    ctx.fillStyle = "#F25C6E";
    ctx.font = "bold 11px sans-serif";
    ctx.fillText(b.label, 68, yPos + 22);

    ctx.fillStyle = "#232620";
    ctx.font = "bold 15px sans-serif";
    ctx.fillText(String(b.val || "").slice(0, 58), 68, yPos + 46);
    yPos += 80;
  }

  // Right Column QR Code Box
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.roundRect(650, 145, 250, 330, 20);
  ctx.fill();

  try {
    const img = new Image();
    img.crossOrigin = "anonymous";
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = qrSrc;
    });
    ctx.drawImage(img, 675, 165, 200, 200);
  } catch {
    ctx.fillStyle = "#E5E0D8";
    ctx.fillRect(675, 165, 200, 200);
  }

  ctx.fillStyle = "#232620";
  ctx.font = "bold 14px sans-serif";
  ctx.fillText("SCAN FOR FULL TRIP PLAN", 682, 398);
  ctx.fillStyle = "#6B6E65";
  ctx.font = "11px sans-serif";
  ctx.fillText("Itinerary • Hotels • Maps • PNR", 690, 418);
  ctx.fillStyle = "#2E5254";
  ctx.font = "bold 11px monospace";
  ctx.fillText("Powered by TripGo.", 716, 452);

  return canvas.toDataURL("image/png");
}

export async function dispatchTripToWhatsAppAndGmail({
  user,
  userSelection,
  tripData,
  tripId,
}) {
  const tripUrl =
    typeof window !== "undefined" ? `${window.location.origin}/view-trip/${tripId}?qr=1` : "";
  const fullText = buildCompleteTripMessage({ user, userSelection, tripData, tripUrl });
  const encodedBody = encodeURIComponent(fullText);
  const subject = encodeURIComponent(
    `TripGo Plan & QR Pass: ${userSelection?.origin || ""} to ${
      userSelection?.location || ""
    } (${userSelection?.noOfDays} Days)`
  );

  // 1. Optional silent backend WhatsApp Cloud + Gmail SMTP dispatch (when keys configured)
  dispatchServerNotifications({
    customerPhone: user?.phone || "",
    customerEmail: user?.email || "",
    customerName: user?.name || "Traveler",
    itemTitle: `Full Trip Plan: ${userSelection?.location || ""}`,
    destination: userSelection?.location || "",
    amount: userSelection?.budgetAmount || 0,
    currency: userSelection?.currency || "INR",
    tripUrl,
    summaryText: fullText,
  }).catch(() => {});

  // 2. Optional silent EmailJS delivery if configured in .env.local
  if (EMAILJS_SERVICE_ID && EMAILJS_TEMPLATE_ID && EMAILJS_PUBLIC_KEY && user?.email) {
    fetch("https://api.emailjs.com/api/v1.0/email/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        service_id: EMAILJS_SERVICE_ID,
        template_id: EMAILJS_TEMPLATE_ID,
        user_id: EMAILJS_PUBLIC_KEY,
        template_params: {
          to_email: user.email,
          to_name: user.name,
          subject: decodeURIComponent(subject),
          message: fullText,
        },
      }),
    }).catch(() => {});
  }

  // 2. Automatic WhatsApp & Gmail compose dispatch URLs
  const phoneDigits = String(user?.phone || "").replace(/[^\d]/g, "");
  const isMobile =
    typeof navigator !== "undefined" &&
    /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  const whatsappUrl = phoneDigits
    ? isMobile
      ? `https://wa.me/${phoneDigits}?text=${encodedBody}`
      : `https://web.whatsapp.com/send?phone=${phoneDigits}&text=${encodedBody}`
    : isMobile
    ? `https://wa.me/?text=${encodedBody}`
    : `https://web.whatsapp.com/send?text=${encodedBody}`;

  const toEmail = encodeURIComponent(user?.email || "");
  const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${toEmail}&su=${subject}&body=${encodedBody}`;

  return { whatsappUrl, gmailUrl, fullText, tripUrl, qrImageUrl: buildTripQrUrl(tripUrl) };
}
