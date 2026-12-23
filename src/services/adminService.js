import { collection, deleteDoc, doc, getDocs, updateDoc } from "firebase/firestore";
import { db } from "@/services/firebaseConfig";

export async function fetchAdminOverviewData() {
  const [usersSnap, tripsSnap, hotelsSnap, bookingsSnap] = await Promise.allSettled([
    getDocs(collection(db, "users")),
    getDocs(collection(db, "AITrips")),
    getDocs(collection(db, "hotels")),
    getDocs(collection(db, "bookings")),
  ]);

  const toList = (res) =>
    res.status === "fulfilled"
      ? res.value.docs.map((d) => ({ id: d.id, ...d.data() }))
      : [];

  return {
    users: toList(usersSnap),
    trips: toList(tripsSnap).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0)),
    hotels: toList(hotelsSnap).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0)),
    bookings: toList(bookingsSnap).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0)),
  };
}

export async function adminUpdateUserRole(uid, role) {
  await updateDoc(doc(db, "users", uid), { role });
}

export async function adminDeleteTrip(tripId) {
  await deleteDoc(doc(db, "AITrips", tripId));
}
