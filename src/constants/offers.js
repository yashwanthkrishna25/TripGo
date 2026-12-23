export const PROMO_OFFERS = [
  {
    id: "train_bus_200",
    code: "TRIPGO200",
    badge: "Rail & Bus Deal",
    title: "Flat ₹200 OFF on Train & Bus Seat Bookings",
    subtitle: "Pick your preferred coach & berth inside TripGo and save ₹200 instantly on checkout.",
    discountType: "flat_fare",
    value: 200,
    maxDiscount: 200,
    appliesTo: "transport",
    savingsText: "Save ₹200",
    image:
      "https://images.unsplash.com/photo-1474487548417-781cb71495f3?auto=format&fit=crop&w=1400&q=85",
    accent: "from-[#2E5254] to-[#1A3537]",
  },
  {
    id: "hotel_20",
    code: "STAY20",
    badge: "Luxury Stays Offer",
    title: "20% OFF (Up to ₹1,500) on Verified Hotels",
    subtitle: "Instant 20% discount applied directly to any hotel stay or boutique villa reservation.",
    discountType: "percent_fare",
    value: 20,
    maxDiscount: 1500,
    appliesTo: "hotel",
    savingsText: "20% OFF Stays",
    image:
      "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1400&q=85",
    accent: "from-[#F25C6E] to-[#D93D52]",
  },
  {
    id: "full_trip_500",
    code: "FIRST500",
    badge: "End-to-End Escape",
    title: "₹500 OFF Complete AI Trip Packages",
    subtitle: "Book your complete destination itinerary, transit & stay together with ₹500 instant savings.",
    discountType: "flat_fare",
    value: 500,
    maxDiscount: 500,
    appliesTo: "full_trip",
    savingsText: "Flat ₹500 OFF",
    image:
      "https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?auto=format&fit=crop&w=1400&q=85",
    accent: "from-[#7875A6] to-[#4E4B78]",
  },
];

const ACTIVE_OFFER_KEY = "tripgo_active_offer_v2";

export function getActivePromoOffer() {
  try {
    const raw = localStorage.getItem(ACTIVE_OFFER_KEY);
    if (!raw) return null;
    const code = JSON.parse(raw)?.code;
    return PROMO_OFFERS.find((o) => o.code === code) || null;
  } catch {
    return null;
  }
}

export function activatePromoOffer(code) {
  const found = PROMO_OFFERS.find(
    (o) => o.code.toUpperCase() === String(code || "").toUpperCase()
  );
  if (!found) return null;
  localStorage.setItem(
    ACTIVE_OFFER_KEY,
    JSON.stringify({ code: found.code, activatedAt: Date.now() })
  );
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("tripgo-offer-updated", { detail: found }));
  }
  return found;
}

export function clearPromoOffer() {
  localStorage.removeItem(ACTIVE_OFFER_KEY);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("tripgo-offer-updated", { detail: null }));
  }
}

/**
 * Applies a claimed TripGo promo directly to the actual Booking Total (Fare + Fee)
 * so customers see real visible price reductions inside Checkout!
 */
export function applyOfferToBooking(
  baseFare,
  platformFee,
  currency = "INR",
  bookingType = "hotel",
  offer = null
) {
  const fare = Math.max(0, Number(baseFare) || 0);
  const fee = Math.max(0, Number(platformFee) || 0);
  const subtotal = fare + fee;

  if (!offer || subtotal <= 0) {
    return {
      subtotal,
      discountAmount: 0,
      finalPayable: subtotal,
      appliedCode: "",
    };
  }

  // Scale USD/EUR/JPY sensibly when offer value is in INR
  const currencyScale =
    currency === "INR" ? 1 : currency === "JPY" ? 1.8 : 0.012;

  let discount = 0;
  if (offer.discountType === "percent_fare") {
    const rawPct = Math.round(subtotal * ((offer.value || 15) / 100));
    const cap = Math.round((offer.maxDiscount || 1500) * currencyScale);
    discount = Math.min(rawPct, cap);
  } else {
    const flatVal = Math.round((offer.value || 200) * currencyScale);
    // Full discount when bookingType matches, otherwise 50% cross-category goodwill savings
    discount =
      offer.appliesTo === "all" || offer.appliesTo === bookingType
        ? flatVal
        : Math.max(1, Math.round(flatVal * 0.5));
  }

  // Keep minimum ₹1 + platform fee Floor if booking is tiny, or cap discount at 60% of subtotal
  discount = Math.min(discount, Math.floor(subtotal * 0.6));
  const finalPayable = Math.max(fee, subtotal - discount);

  return {
    subtotal,
    discountAmount: subtotal - finalPayable,
    finalPayable,
    appliedCode: offer.code,
  };
}
