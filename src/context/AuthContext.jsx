import { createContext, useContext, useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db, googleProvider } from "@/services/firebaseConfig";

const AuthContext = createContext(null);
const ADMIN_SESSION_KEY = "tripgo_admin_session";
const PROFILE_CACHE_PREFIX = "tripgo_profile_";

const ADMIN_CRED_USER = "Yash";
const ADMIN_CRED_PASS = "Yash@1234";
const ADMIN_SHADOW_EMAIL = "yash.admin@tripgo.app";

let failedLoginTimestamps = [];

function checkRateLimit() {
  const now = Date.now();
  failedLoginTimestamps = failedLoginTimestamps.filter((t) => now - t < 60000);
  if (failedLoginTimestamps.length >= 6) {
    throw new Error("Too many login attempts. Please wait 60 seconds and try again.");
  }
}

function getLocalProfilePatch(uid) {
  if (!uid) return {};
  try {
    return JSON.parse(localStorage.getItem(`${PROFILE_CACHE_PREFIX}${uid}`) || "{}");
  } catch {
    return {};
  }
}

function saveLocalProfilePatch(uid, patch) {
  if (!uid) return;
  const merged = { ...getLocalProfilePatch(uid), ...patch };
  localStorage.setItem(`${PROFILE_CACHE_PREFIX}${uid}`, JSON.stringify(merged));
}

function normalizeUser(firebaseUser, role = "customer", extra = {}) {
  if (!firebaseUser) return null;
  const localPatch = getLocalProfilePatch(firebaseUser.uid);
  return {
    uid: firebaseUser.uid,
    email: firebaseUser.email || extra.email || "",
    name:
      localPatch.name ||
      extra.name ||
      firebaseUser.displayName ||
      firebaseUser.email?.split("@")[0] ||
      "Traveler",
    picture: localPatch.picture || extra.picture || firebaseUser.photoURL || "",
    phone: localPatch.phone || extra.phone || "",
    preferredCurrency: localPatch.preferredCurrency || extra.preferredCurrency || "INR",
    role: role === "admin" ? "admin" : "customer",
  };
}

async function fetchOrCreateUserProfile(firebaseUser, preferredRole) {
  if (!firebaseUser) return { role: preferredRole || "customer", extra: {} };
  try {
    const ref = doc(db, "users", firebaseUser.uid);
    const snap = await getDoc(ref);
    const existing = snap.exists() ? snap.data() : {};
    const finalRole =
      preferredRole === "admin" || existing.role === "admin" ? "admin" : "customer";

    await setDoc(
      ref,
      {
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        displayName:
          existing.displayName ||
          firebaseUser.displayName ||
          firebaseUser.email?.split("@")[0] ||
          "Traveler",
        photoURL: existing.photoURL || firebaseUser.photoURL || "",
        phone: existing.phone || "",
        preferredCurrency: existing.preferredCurrency || "INR",
        role: finalRole,
        lastLoginAt: serverTimestamp(),
      },
      { merge: true }
    );
    return {
      role: finalRole,
      extra: {
        name: existing.displayName,
        picture: existing.photoURL,
        phone: existing.phone,
        preferredCurrency: existing.preferredCurrency,
      },
    };
  } catch (err) {
    console.warn("User profile sync skipped:", err?.message || err);
    return { role: preferredRole === "admin" ? "admin" : "customer", extra: {} };
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const cachedAdmin = sessionStorage.getItem(ADMIN_SESSION_KEY);
    if (cachedAdmin) {
      try {
        const parsed = JSON.parse(cachedAdmin);
        setUser({ ...parsed, ...getLocalProfilePatch(parsed.uid) });
      } catch {
        sessionStorage.removeItem(ADMIN_SESSION_KEY);
      }
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const isShadowAdmin = firebaseUser.email === ADMIN_SHADOW_EMAIL;
        const { role, extra } = await fetchOrCreateUserProfile(
          firebaseUser,
          isShadowAdmin ? "admin" : "customer"
        );
        const normalized = normalizeUser(firebaseUser, role, extra);
        setUser(normalized);
        localStorage.setItem("user", JSON.stringify(normalized));
      } else if (!sessionStorage.getItem(ADMIN_SESSION_KEY)) {
        localStorage.removeItem("user");
        setUser(null);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const signInWithGoogle = async () => {
    const result = await signInWithPopup(auth, googleProvider);
    const { role, extra } = await fetchOrCreateUserProfile(result.user, "customer");
    const normalized = normalizeUser(result.user, role, extra);
    setUser(normalized);
    return normalized;
  };

  const signUpWithEmail = async ({ name, email, password, phone = "" }) => {
    const result = await createUserWithEmailAndPassword(auth, email, password);
    const displayName = name?.trim() || email.split("@")[0];
    await updateProfile(result.user, { displayName });

    try {
      await setDoc(
        doc(db, "users", result.user.uid),
        {
          uid: result.user.uid,
          email: result.user.email,
          displayName,
          phone: phone.trim(),
          preferredCurrency: "INR",
          role: "customer",
          createdAt: serverTimestamp(),
          lastLoginAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (err) {
      console.warn("Firestore user record error:", err?.message);
    }

    const normalized = normalizeUser({ ...result.user, displayName }, "customer", { phone });
    setUser(normalized);
    return normalized;
  };

  const signInWithEmail = async ({ email, password }) => {
    checkRateLimit();
    try {
      const result = await signInWithEmailAndPassword(auth, email, password);
      const { role, extra } = await fetchOrCreateUserProfile(result.user);
      const normalized = normalizeUser(result.user, role, extra);
      setUser(normalized);
      return normalized;
    } catch (err) {
      failedLoginTimestamps.push(Date.now());
      throw err;
    }
  };

  const signInAsAdmin = async ({ username, password }) => {
    checkRateLimit();
    if (username.trim() !== ADMIN_CRED_USER || password !== ADMIN_CRED_PASS) {
      failedLoginTimestamps.push(Date.now());
      throw new Error("Invalid Admin username or password.");
    }

    try {
      const res = await signInWithEmailAndPassword(auth, ADMIN_SHADOW_EMAIL, ADMIN_CRED_PASS);
      const { extra } = await fetchOrCreateUserProfile(res.user, "admin");
      const adminUser = normalizeUser(
        { ...res.user, displayName: "Yash (Admin)" },
        "admin",
        extra
      );
      sessionStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(adminUser));
      setUser(adminUser);
      return adminUser;
    } catch {
      try {
        const res = await createUserWithEmailAndPassword(auth, ADMIN_SHADOW_EMAIL, ADMIN_CRED_PASS);
        await updateProfile(res.user, { displayName: "Yash (Admin)" });
        await fetchOrCreateUserProfile(res.user, "admin");
        const adminUser = normalizeUser({ ...res.user, displayName: "Yash (Admin)" }, "admin");
        sessionStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(adminUser));
        setUser(adminUser);
        return adminUser;
      } catch {
        const localPatch = getLocalProfilePatch("admin_yash");
        const fallbackAdmin = {
          uid: "admin_yash",
          email: ADMIN_SHADOW_EMAIL,
          name: localPatch.name || "Yash (Admin)",
          picture: localPatch.picture || "",
          phone: localPatch.phone || "",
          preferredCurrency: localPatch.preferredCurrency || "INR",
          role: "admin",
        };
        sessionStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(fallbackAdmin));
        localStorage.setItem("user", JSON.stringify(fallbackAdmin));
        setUser(fallbackAdmin);
        return fallbackAdmin;
      }
    }
  };

  const updateUserSettings = async ({ name, phone, preferredCurrency, picture }) => {
    if (!user?.uid) throw new Error("Not signed in");
    const patch = {
      ...(name !== undefined ? { name } : {}),
      ...(phone !== undefined ? { phone } : {}),
      ...(preferredCurrency !== undefined ? { preferredCurrency } : {}),
      ...(picture !== undefined ? { picture } : {}),
    };

    saveLocalProfilePatch(user.uid, patch);
    setUser((prev) => {
      const updated = { ...prev, ...patch };
      localStorage.setItem("user", JSON.stringify(updated));
      if (updated.role === "admin") {
        sessionStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(updated));
      }
      return updated;
    });

    if (auth.currentUser && name) {
      await updateProfile(auth.currentUser, { displayName: name }).catch(() => {});
    }

    try {
      await setDoc(
        doc(db, "users", user.uid),
        {
          ...(name !== undefined ? { displayName: name } : {}),
          ...(phone !== undefined ? { phone } : {}),
          ...(preferredCurrency !== undefined ? { preferredCurrency } : {}),
          ...(picture !== undefined ? { photoURL: picture } : {}),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (err) {
      console.warn("Firestore profile update fell back locally:", err?.message);
    }
  };

  const resetPassword = async (email) => {
    await sendPasswordResetEmail(auth, email);
  };

  const logout = async () => {
    sessionStorage.removeItem(ADMIN_SESSION_KEY);
    localStorage.removeItem("user");
    try {
      await signOut(auth);
    } catch {
      // ignore
    }
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        signInWithGoogle,
        signUpWithEmail,
        signInWithEmail,
        signInAsAdmin,
        updateUserSettings,
        resetPassword,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
