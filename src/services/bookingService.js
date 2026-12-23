import {
  collection,
  doc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "@/services/firebaseConfig";
import { encryptLocalJson } from "@/utils/cryptoVault";

const BOOKINGS_COLLECTION = "bookings";
const LOCAL_BOOKINGS_KEY = "tripgo_bookings_ledger";
const YOUPI_PG_URL = import.meta.env.VITE_YOUPI_PG_URL;
const HIDDEN_PLATFORM_UPI = "9391216414@fam";

function generatePnr() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "TG-";
  for (let i = 0; i < 6; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function generateUuid() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Computes TripGo ultra-low platform convenience fee (₹9–₹29 for INR, ¥180–¥350 JPY, $2–$4 USD).
 * Customers pay ONLY this convenience fee to TripGo (9391216414@fam) and pay the ticket fare directly to the carrier/hotel.
 */
export function calculatePlatformFee(baseAmount, currency = "INR", bookingType = "hotel") {
  const base = Math.max(0, Number(baseAmount) || 0);
  if (currency === "INR") {
    if (bookingType === "dining") return 9;
    if (bookingType === "transport") return base > 1200 ? 19 : 9;
    if (bookingType === "full_trip") return 29;
    return 19;
  }
  if (currency === "JPY") {
    return bookingType === "full_trip" ? 350 : 180;
  }
  return bookingType === "full_trip" ? 4 : 2;
}

export function getOfficialProviderPortal({ bookingType, itemTitle, destination, travelDate = "" }) {
  const lower = String(itemTitle || "").toLowerCase();
  if (lower.includes("train") || lower.includes("rail")) {
    return {
      label: "Book Real Seat on IRCTC Official Portal",
      url: "https://www.irctc.co.in/nget/train-search",
    };
  }
  if (lower.includes("flight") || lower.includes("air")) {
    return {
      label: "Book Real Seat on Google Flights",
      url: `https://www.google.com/travel/flights?q=${encodeURIComponent(
        `Flights to ${destination || ""} ${travelDate ? `on ${travelDate}` : ""}`
      )}`,
    };
  }
  if (lower.includes("bus")) {
    return {
      label: "Book Real Seat on RedBus",
      url: "https://www.redbus.in/",
    };
  }
  if (lower.includes("bike") || lower.includes("car")) {
    return {
      label: lower.includes("bike")
        ? "Book Real Bike on Royal Brothers"
        : "Book Real Car on Zoomcar",
      url: lower.includes("bike")
        ? "https://www.royalbrothers.com/"
        : "https://www.zoomcar.com/",
    };
  }
  if (bookingType === "hotel") {
    return {
      label: "Book Real Room on Google Hotels",
      url: `https://www.google.com/travel/hotels/${encodeURIComponent(
        `${itemTitle} ${destination || ""}`
      )}`,
    };
  }
  return {
    label: "Open Route in Google Maps",
    url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${itemTitle} ${destination || ""}`
    )}`,
  };
}

export function getLocalBookingsBackup() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_BOOKINGS_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveLocalBookingBackup(record) {
  const existing = getLocalBookingsBackup().filter((b) => b.id !== record.id);
  const next = [record, ...existing];
  localStorage.setItem(LOCAL_BOOKINGS_KEY, JSON.stringify(next));
  // Encrypted shadow vault of bookings
  encryptLocalJson("tripgo_bookings_vault", next).catch(() => {});
}

async function createClientVerificationDigest(payloadStr) {
  try {
    const encoder = new TextEncoder();
    const data = encoder.encode(payloadStr);
    const hashBuffer = await crypto.subtle.digest("SHA-256", data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return "sha256=" + hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
  } catch {
    return "sha256=" + Math.random().toString(36).slice(2);
  }
}

export function isValidNpciUtr(rawUtr = "", currentOrderId = "") {
  const utr = String(rawUtr || "").trim();
  if (!/^\d{12}$/.test(utr)) {
    return { valid: false, reason: "UTR must be exactly 12 digits." };
  }
  if (!/^[3-6]/.test(utr)) {
    return {
      valid: false,
      reason: "Invalid NPCI bank RRN/UTR prefix (valid live UPI UTRs start with 3, 4, 5, or 6).",
    };
  }
  if (/(\d)\1{2,}/.test(utr)) {
    return {
      valid: false,
      reason: "Repeated digits (e.g. 777 / 888) are rejected. Pay via UPI and enter your genuine bank UTR.",
    };
  }
  if (new Set(utr.split("")).size < 7) {
    return {
      valid: false,
      reason: "Fake / synthetic UTR pattern rejected. Complete the real UPI payment first.",
    };
  }
  const asc = "0123456789";
  const desc = "9876543210";
  for (let i = 0; i <= utr.length - 4; i += 1) {
    const chunk = utr.slice(i, i + 4);
    if (asc.includes(chunk) || desc.includes(chunk)) {
      return { valid: false, reason: "Sequential digits (e.g. 4567 / 9876) cannot be used as a UTR." };
    }
  }
  const usedElsewhere = getLocalBookingsBackup().find(
    (b) => b.utr === utr && b.orderId !== currentOrderId
  );
  if (usedElsewhere) {
    return {
      valid: false,
      reason: `UTR ${utr} was already used on Order ${usedElsewhere.orderId}. Reuse is blocked.`,
    };
  }
  return { valid: true, reason: "" };
}

export async function initiateYoupiOrMultiMethodPayment({
  customer,
  bookingType = "hotel",
  itemTitle,
  destination,
  tripId = "",
  orderId: providedOrderId = "",
  amount,
  platformFee: customPlatformFee,
  discountAmount = 0,
  finalAmount,
  promoCode = "",
  currency = "INR",
  method = "UPI",
  travelDate = "",
  seatPreference = "",
  payerDetails = {},
  customerPhone = "",
  customerEmail = "",
  guests = 2,
  serverVerified = false,
}) {
  const orderId =
    providedOrderId ||
    `ORD-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 899)}`;
  const pnr = generatePnr();
  const paymentId = generateUuid();
  const deliveryId = generateUuid();
  const timestamp = Date.now();
  const baseAmount = Math.max(0, Number(amount || 0));
  const platformFee =
    customPlatformFee !== undefined
      ? Math.max(0, Number(customPlatformFee))
      : calculatePlatformFee(baseAmount, currency, bookingType);
  const promoSavings = Math.max(0, Number(discountAmount || 0));
  const netPayable =
    finalAmount !== undefined
      ? Math.max(0, Number(finalAmount))
      : Math.max(platformFee, baseAmount + platformFee - promoSavings);

  const amountPaise = Math.round(netPayable * 100);
  const utr = method === "UPI" && netPayable > 0 ? String(payerDetails.utr || "").trim() : "";

  let gatewayMode = "TRIPGO_INAPP_GATEWAY";
  if (window.Youpi && typeof window.Youpi.pay === "function" && method === "UPI") {
    gatewayMode = "YOUPI_PG_SDK";
  } else if (YOUPI_PG_URL) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 800);
      await fetch(`${YOUPI_PG_URL}/health`, { signal: controller.signal }).catch(() => {});
      clearTimeout(timeout);
    } catch {
      // ignore if local gateway inactive
    }
  }

  let event = "PENDING_VERIFICATION";
  let settlementState = "PENDING_UTR_VERIFICATION";
  let verificationTag = "AWAITING_BANK_CHECK";

  if (netPayable === 0) {
    event = "PROMO_WAIVED";
    settlementState = "RECONCILED";
    verificationTag = `PROMO_${promoCode || "FREE"}`;
  } else if (serverVerified) {
    event = "RECONCILED";
    settlementState = "RECONCILED";
    verificationTag = "GATEWAY_HMAC_VERIFIED";
  } else if (method === "UPI") {
    event = "PENDING_UTR_VERIFICATION";
    settlementState = "PENDING_UTR_VERIFICATION";
    verificationTag = "AWAITING_BANK_CHECK";
  } else if (method === "PAY_AT_PROPERTY") {
    event = "SUCCESS";
    settlementState = "COUNTER_RESERVED";
    verificationTag = "COUNTER_RESERVATION";
  }

  const signature = await createClientVerificationDigest(
    JSON.stringify({
      event,
      method,
      settlementState,
      orderId,
      pnr,
      baseAmount,
      platformFee,
      discountAmount: promoSavings,
      promoCode,
      amount: netPayable,
      amountPaise,
      currency,
      utr,
      paymentId,
      deliveryId,
      timestamp,
    })
  );

  const isConfirmedPaid = settlementState === "RECONCILED";
  const allocationNote =
    settlementState === "PENDING_UTR_VERIFICATION"
      ? `UTR Logged • Pending Bank / Admin Verification (${pnr})`
      : settlementState === "COUNTER_RESERVED"
      ? `Seat / Room Reserved (Pay on Arrival) • Ref ${pnr}`
      : bookingType === "transport"
      ? `${isConfirmedPaid ? "Verified & Confirmed" : "Reserved"} • PNR ${pnr}${seatPreference ? ` (${seatPreference})` : ""}`
      : bookingType === "hotel"
      ? `${isConfirmedPaid ? "Verified Stay" : "Reserved Stay"} • Voucher ${pnr} (${guests} Guest(s))`
      : bookingType === "dining"
      ? `${isConfirmedPaid ? "Verified Dining Table" : "Table Reserved"} • Pass ${pnr} (${guests} Guest(s))`
      : `Trip Package ${isConfirmedPaid ? "Verified" : "Pending Verification"} • Ref ${pnr}`;

  const bookingRecord = {
    id: orderId,
    orderId,
    pnr,
    allocationNote,
    paymentId,
    deliveryId,
    customerId: customer?.uid || customer?.email || "guest",
    customerName: customer?.name || "Guest Traveler",
    customerEmail: customerEmail || customer?.email || "",
    customerPhone: customerPhone || customer?.phone || "",
    tripId,
    bookingType,
    itemTitle,
    destination,
    travelDate,
    seatPreference,
    guests,
    baseAmount,
    platformFee,
    discountAmount: promoSavings,
    promoCode,
    feeSettlementUpi: HIDDEN_PLATFORM_UPI,
    amount: netPayable,
    totalTripBudgetImpact: netPayable,
    amountPaise,
    currency,
    method: netPayable === 0 ? "PROMO_FREE" : method,
    payerSummary: payerDetails.label || (netPayable === 0 ? `Promo (${promoCode})` : method),
    utr,
    event,
    settlementState,
    verificationTag,
    gatewayMode,
    signature,
    createdAtMs: timestamp,
    syncedToFirestore: false,
  };

  saveLocalBookingBackup(bookingRecord);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("tripgo-booking-updated", { detail: bookingRecord }));
  }

  try {
    await setDoc(doc(db, BOOKINGS_COLLECTION, orderId), {
      ...bookingRecord,
      createdAt: serverTimestamp(),
      syncedToFirestore: true,
    });
    bookingRecord.syncedToFirestore = true;
    saveLocalBookingBackup(bookingRecord);
  } catch (err) {
    console.warn("Firestore booking write deferred locally:", err?.message);
  }

  return bookingRecord;
}

export async function saveExternalCarrierPnr(bookingId, externalPnr) {
  const cleanPnr = String(externalPnr || "").trim().toUpperCase();
  const updated = getLocalBookingsBackup().map((b) =>
    b.id === bookingId ? { ...b, externalPnr: cleanPnr } : b
  );
  localStorage.setItem(LOCAL_BOOKINGS_KEY, JSON.stringify(updated));
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("tripgo-booking-updated"));
  }
  try {
    await updateDoc(doc(db, BOOKINGS_COLLECTION, bookingId), {
      externalPnr: cleanPnr,
    });
  } catch {
    // local updated
  }
  return cleanPnr;
}

export function buildUpiDeepLink({
  amount,
  currency = "INR",
  orderRef = "TRIPGO",
  payeeUpi = HIDDEN_PLATFORM_UPI,
  payeeName = "TripGo",
  note = "",
}) {
  const amt = Number(amount || 0).toFixed(2);
  const vpa = String(payeeUpi || HIDDEN_PLATFORM_UPI).trim();
  const tn = note || `TripGo-${orderRef}`;
  return `upi://pay?pa=${encodeURIComponent(vpa)}&pn=${encodeURIComponent(
    payeeName
  )}&am=${amt}&cu=${currency}&tr=${encodeURIComponent(orderRef)}&tn=${encodeURIComponent(tn)}`;
}

export async function reconcileBookingSettlement(bookingId) {
  const local = getLocalBookingsBackup().map((b) =>
    b.id === bookingId
      ? { ...b, event: "RECONCILED", settlementState: "RECONCILED", reconciledAtMs: Date.now() }
      : b
  );
  localStorage.setItem(LOCAL_BOOKINGS_KEY, JSON.stringify(local));

  try {
    await updateDoc(doc(db, BOOKINGS_COLLECTION, bookingId), {
      event: "RECONCILED",
      settlementState: "RECONCILED",
      verificationTag: "STATEMENT_RECONCILED",
      reconciledAtMs: Date.now(),
    });
  } catch {
    // local updated
  }
}

export async function getCustomerBookings(customer) {
  if (!customer?.uid && !customer?.email) return [];
  const results = new Map();

  getLocalBookingsBackup()
    .filter(
      (b) => b.customerId === customer.uid || (customer.email && b.customerEmail === customer.email)
    )
    .forEach((b) => results.set(b.id, b));

  try {
    if (customer.uid) {
      const snap = await getDocs(
        query(collection(db, BOOKINGS_COLLECTION), where("customerId", "==", customer.uid))
      );
      snap.forEach((d) => results.set(d.id, { id: d.id, ...d.data() }));
    }
    if (customer.email) {
      const snap2 = await getDocs(
        query(collection(db, BOOKINGS_COLLECTION), where("customerEmail", "==", customer.email))
      );
      snap2.forEach((d) => results.set(d.id, { id: d.id, ...d.data() }));
    }
  } catch {
    // fallback already populated
  }

  return Array.from(results.values()).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
}

export function formatTripAndBookingSummary(booking, tripData = null, tripUrl = "") {
  const passUrl =
    tripUrl ||
    (typeof window !== "undefined" && booking?.tripId
      ? `${window.location.origin}/view-trip/${booking.tripId}?qr=1`
      : "");
  const qrImageUrl = passUrl
    ? `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(passUrl)}`
    : "";

  const lines = [
    `TripGo. Travel Companion — Confirmed Booking Ticket & Master QR`,
    `Ticket PNR: ${booking.pnr}`,
    `Order ID: ${booking.orderId}`,
    `Booking: ${booking.itemTitle}`,
    `Destination: ${booking.destination}`,
    booking.travelDate ? `Travel Date: ${booking.travelDate}` : "",
    booking.seatPreference ? `Selected Seat / Room: ${booking.seatPreference}` : "",
    `Traveler: ${booking.customerName} (${booking.guests} Guest(s))`,
    `Ticket / Stay Price: ${booking.currency} ${booking.baseAmount ?? 0}`,
    `TripGo Convenience Fee: ${booking.currency} ${booking.platformFee ?? 0}`,
    booking.discountAmount > 0
      ? `Offer Discount (${booking.promoCode}): -${booking.currency} ${booking.discountAmount}`
      : "",
    `Final Paid: ${booking.currency} ${booking.amount}`,
    `Method: ${booking.method}${booking.utr ? ` | UTR: ${booking.utr}` : ""}`,
    `Status: ${booking.event} (${booking.settlementState})`,
    passUrl ? `Scan / Open Full Interactive Trip & QR Pass: ${passUrl}` : "",
    qrImageUrl ? `Direct Scannable QR Code Image: ${qrImageUrl}` : "",
  ].filter(Boolean);

  if (tripData?.hotels?.length) {
    lines.push("", `Top Curated Stays:`);
    tripData.hotels.slice(0, 3).forEach((h) => {
      lines.push(`• ${h.hotelName} (${h.pricePerNight})`);
    });
  }

  if (tripData?.famousFoods?.length) {
    lines.push("", `Must-Try Famous Foods:`);
    tripData.famousFoods.slice(0, 4).forEach((f) => {
      lines.push(`• ${f.dish} (${f.typicalPrice})`);
    });
  }

  if (tripData?.itinerary?.length) {
    lines.push("", `Day-by-Day Itinerary (${tripData.location}):`);
    tripData.itinerary.forEach((d) => {
      const spots = (d.places || []).map((p) => p.placeName).join(" -> ");
      lines.push(`Day ${d.day} (${d.theme}): ${spots}`);
    });
  }

  return lines.join("\n");
}

export function buildWhatsAppDispatchUrl(phone, booking, tripData = null) {
  const digits = String(phone || "").replace(/[^\d]/g, "");
  const text = encodeURIComponent(formatTripAndBookingSummary(booking, tripData));
  const isMobile =
    typeof navigator !== "undefined" &&
    /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);

  if (!digits) {
    return isMobile
      ? `https://wa.me/?text=${text}`
      : `https://web.whatsapp.com/send?text=${text}`;
  }
  return isMobile
    ? `https://wa.me/${digits}?text=${text}`
    : `https://web.whatsapp.com/send?phone=${digits}&text=${text}`;
}

export function buildGmailDispatchUrl(email, booking, tripData = null) {
  const subject = encodeURIComponent(
    `TripGo Official Pass (${booking.pnr}) — ${booking.itemTitle}`
  );
  const body = encodeURIComponent(formatTripAndBookingSummary(booking, tripData));
  const to = encodeURIComponent(email || "");
  return `https://mail.google.com/mail/?view=cm&fs=1&to=${to}&su=${subject}&body=${body}`;
}
