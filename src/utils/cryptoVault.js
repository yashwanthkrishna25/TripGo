// Client-side AES-GCM vault & input sanitization helpers for TripGo
const SALT_CONTEXT = "tripgo-client-vault-v1";

function getDeviceSecretSeed() {
  if (typeof window === "undefined") return "server-seed";
  let seed = localStorage.getItem("tripgo_vault_seed");
  if (!seed) {
    const arr = new Uint8Array(16);
    crypto.getRandomValues(arr);
    seed = Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
    localStorage.setItem("tripgo_vault_seed", seed);
  }
  return `${seed}:${SALT_CONTEXT}`;
}

async function deriveAesKey() {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    enc.encode(getDeviceSecretSeed()),
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );
  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: enc.encode("tripgo-salt-2026"),
      iterations: 50000,
      hash: "SHA-256",
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function encryptLocalJson(storageKey, value) {
  try {
    if (!crypto?.subtle) {
      localStorage.setItem(storageKey, JSON.stringify(value));
      return;
    }
    const key = await deriveAesKey();
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encoded = new TextEncoder().encode(JSON.stringify(value));
    const cipherBuf = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoded);
    const payload = {
      v: 1,
      iv: Array.from(iv),
      data: Array.from(new Uint8Array(cipherBuf)),
    };
    localStorage.setItem(storageKey, JSON.stringify(payload));
  } catch {
    localStorage.setItem(storageKey, JSON.stringify(value));
  }
}

export async function decryptLocalJson(storageKey, fallback = null) {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.v === 1 && Array.isArray(parsed.iv) && Array.isArray(parsed.data)) {
      if (!crypto?.subtle) return fallback;
      const key = await deriveAesKey();
      const iv = new Uint8Array(parsed.iv);
      const data = new Uint8Array(parsed.data);
      const plainBuf = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, data);
      return JSON.parse(new TextDecoder().decode(plainBuf));
    }
    return parsed;
  } catch {
    return fallback;
  }
}

export function sanitizeText(value = "", maxLen = 500) {
  return String(value)
    .replace(/[<>]/g, "")
    .trim()
    .slice(0, maxLen);
}

export function isSafeHttpUrl(url = "") {
  try {
    const u = new URL(url);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}
