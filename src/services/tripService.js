import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "@/services/firebaseConfig";
import { DEMO_TRIPS } from "@/constants/demoTrips";

const COLLECTION_NAME = "AITrips";

export async function saveTrip({ user, userSelection, tripData }) {
  if (!user?.uid && !user?.email) {
    throw new Error("Please sign in to save your trip.");
  }

  const docId = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const payload = {
    id: docId,
    userId: user.uid || user.email,
    userEmail: user.email,
    userName: user.name || "Traveler",
    userSelection,
    tripData,
    isFavorite: false,
    isPublic: true,
    checkedPackingItems: [],
    createdAt: serverTimestamp(),
    createdAtMs: Date.now(),
  };

  await setDoc(doc(db, COLLECTION_NAME, docId), payload);
  return docId;
}

export async function getTripById(tripId) {
  if (tripId && DEMO_TRIPS[tripId]) {
    return DEMO_TRIPS[tripId];
  }
  const snap = await getDoc(doc(db, COLLECTION_NAME, tripId));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
}

export async function getUserTrips(user) {
  if (!user?.email && !user?.uid) return [];
  const results = new Map();

  if (user.uid) {
    const qUid = query(collection(db, COLLECTION_NAME), where("userId", "==", user.uid));
    const snapUid = await getDocs(qUid);
    snapUid.forEach((d) => results.set(d.id, { id: d.id, ...d.data() }));
  }

  if (user.email) {
    const qEmail = query(
      collection(db, COLLECTION_NAME),
      where("userEmail", "==", user.email)
    );
    const snapEmail = await getDocs(qEmail);
    snapEmail.forEach((d) => results.set(d.id, { id: d.id, ...d.data() }));
  }

  return Array.from(results.values()).sort(
    (a, b) => (b.createdAtMs || Number(b.id?.split("_")[0]) || 0) - (a.createdAtMs || Number(a.id?.split("_")[0]) || 0)
  );
}

export async function toggleTripFavorite(tripId, currentVal) {
  if (tripId && DEMO_TRIPS[tripId]) {
    return !currentVal;
  }
  await updateDoc(doc(db, COLLECTION_NAME, tripId), {
    isFavorite: !currentVal,
  });
  return !currentVal;
}

export async function updateTripPackingChecklist(tripId, checkedItems) {
  if (tripId && DEMO_TRIPS[tripId]) return;
  await updateDoc(doc(db, COLLECTION_NAME, tripId), {
    checkedPackingItems: checkedItems,
  });
}

export async function updateTripData(tripId, updatedTripData) {
  if (tripId && DEMO_TRIPS[tripId]) return;
  await updateDoc(doc(db, COLLECTION_NAME, tripId), {
    tripData: updatedTripData,
  });
}

export async function deleteTripById(tripId) {
  await deleteDoc(doc(db, COLLECTION_NAME, tripId));
}
