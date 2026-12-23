import { CURRENCIES } from "@/constants/options";

export function formatCurrency(amount, currencyCode = "USD") {
  const numeric = Number(amount);
  if (!Number.isFinite(numeric)) return String(amount || "—");
  const found = CURRENCIES.find((c) => c.code === currencyCode) || CURRENCIES[0];
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: found.code,
      maximumFractionDigits: 0,
    }).format(numeric);
  } catch {
    return `${found.symbol}${numeric.toLocaleString()}`;
  }
}

export function buildGoogleMapsUrl({ name, address, lat, lng }) {
  if (Number.isFinite(Number(lat)) && Number.isFinite(Number(lng)) && Number(lat) !== 0 && Number(lng) !== 0) {
    const query = name ? `${encodeURIComponent(name)}@${lat},${lng}` : `${lat},${lng}`;
    return `https://www.google.com/maps/search/?api=1&query=${query}`;
  }
  const q = encodeURIComponent([name, address].filter(Boolean).join(", "));
  return `https://www.google.com/maps/search/?api=1&query=${q}`;
}

export function extractJsonFromAI(rawText) {
  if (!rawText || typeof rawText !== "string") {
    throw new Error("Empty response from AI");
  }
  const cleaned = rawText
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      const slice = cleaned.slice(firstBrace, lastBrace + 1);
      return JSON.parse(slice);
    }
    throw new Error("Unable to parse structured JSON from AI response");
  }
}

export function hashStringIndex(str = "", length = 1) {
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash) % Math.max(length, 1);
}
