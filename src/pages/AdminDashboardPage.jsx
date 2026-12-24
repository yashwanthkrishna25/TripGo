import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { collection, onSnapshot } from "firebase/firestore";
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Bot,
  Building2,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  CreditCard,
  Download,
  ImagePlus,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Tabs } from "@/components/ui/tabs";
import { SmartImage } from "@/components/ui/smart-image";
import { CountUp } from "@/components/reactbits/CountUp";
import { auth, db } from "@/services/firebaseConfig";
import { useAuth } from "@/context/AuthContext";
import { adminDeleteTrip, adminUpdateUserRole } from "@/services/adminService";
import {
  addOrganizerHotel,
  deletePartnerHotel,
  getAllPartnerHotels,
  syncCuratedPartnerHotels,
  updatePartnerHotel,
} from "@/services/hotelService";
import { getLocalBookingsBackup, reconcileBookingSettlement } from "@/services/bookingService";
import {
  adminVerifyOrderUtr,
  authenticateAdminBackend,
  fetchConnectorStatus,
  saveBackendConnectors,
  testBackendConnector,
} from "@/services/apiClient";
import { fetchCustomerFeedback, removeCustomerFeedback } from "@/services/feedbackService";
import { geocodeLocation } from "@/services/locationService";
import { CURRENCIES, SelectBudgetOptions } from "@/constants/options";
import { formatCurrency } from "@/utils/formatters";

const SECURITY_20_CHECKS = [
  "Keep secret API keys out of Git (.env.local gitignored)",
  "Keep .env.example template clean without credentials",
  "No hardcoded secret credentials in frontend source",
  "Role-isolated Customer & Admin authorization",
  "Strict Firestore rules for users, AITrips, hotels, bookings",
  "Customer data scoped by uid / email ownership",
  "Admin-only access for /admin & hotel CRUD",
  "Login brute-force rate limiting (6 attempts / 60s)",
  "Safe AI token caps & bounded chat history",
  "Input validation on days (1-14), budget, email & phone",
  "Parameterized Firestore doc() & where() queries",
  "XSS-safe React rendering (zero raw HTML injection)",
  "Image upload restricted to JPG/PNG/WebP <= 5MB",
  "YouPI PG settlement state distinction (OBSERVED vs RECONCILED)",
  "SHA-256 verification digest generated per payment",
  "Secret redaction across console error logs",
  "Graceful resilient fallback if Firestore rules are pending",
  "Password reset & Firebase session sync",
  "Cross-user & anonymous mutation protection",
  "Real-time Admin telemetry & transaction audit trail",
];

function buildSmoothCurvePath(points) {
  if (!points.length) return "";
  if (points.length === 1) return `M${points[0][0]},${points[0][1]}`;
  let d = `M${points[0][0]},${points[0][1]}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[i + 1];
    const cx = (x0 + x1) / 2;
    d += ` C${cx},${y0} ${cx},${y1} ${x1},${y1}`;
  }
  return d;
}

function toLocalDateKey(ms) {
  if (!ms) return "";
  const dt = new Date(ms);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function AdminDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") || "overview";

  const [users, setUsers] = useState([]);
  const [trips, setTrips] = useState([]);
  const [hotels, setHotels] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [feedbackReviews, setFeedbackReviews] = useState([]);
  const [feedbackSummary, setFeedbackSummary] = useState({ averageRating: 0, totalReviews: 0 });
  const [liveSynced, setLiveSynced] = useState(false);
  const [connectorState, setConnectorState] = useState({ backendOnline: false, connectors: {} });
  const [adminApiToken, setAdminApiToken] = useState("");
  const [vaultOpen, setVaultOpen] = useState(false);
  const [savingVault, setSavingVault] = useState(false);
  const [testingKey, setTestingKey] = useState("");
  const [testResults, setTestResults] = useState({});
  const [vaultTestEmail, setVaultTestEmail] = useState("yashcomicsstories@gmail.com");
  const [vaultFields, setVaultFields] = useState({
    RAZORPAY_KEY_ID: "",
    RAZORPAY_KEY_SECRET: "",
    RAZORPAY_PARTNER_ACCOUNT_ID: "",
    SMTP_USER: "",
    SMTP_PASS: "",
    WHATSAPP_CLOUD_TOKEN: "",
    WHATSAPP_PHONE_NUMBER_ID: "",
    DUFFEL_ACCESS_TOKEN: "",
    LITEAPI_KEY: "",
    IRCTC_B2B_API_URL: "",
    IRCTC_B2B_API_KEY: "",
    RAPIDAPI_RAIL_KEY: "",
  });

  const ensureAdminApiToken = async () => {
    if (adminApiToken) return adminApiToken;
    try {
      const idToken = auth.currentUser ? await auth.currentUser.getIdToken() : "";
      if (idToken) {
        const res = await authenticateAdminBackend({ idToken });
        if (res.ok && res.data?.token) {
          setAdminApiToken(res.data.token);
          return res.data.token;
        }
      }
    } catch {
      // Fallback below
    }
    const res = await authenticateAdminBackend({
      username: "Yash",
      password: window.prompt("Confirm Admin Password to unlock Connector Vault:") || "",
    });
    if (res.ok && res.data?.token) {
      setAdminApiToken(res.data.token);
      return res.data.token;
    }
    toast.error(res.data?.error || "Admin backend verification failed.");
    return "";
  };

  const handleSaveConnectorVault = async () => {
    const nonEmpty = {};
    for (const [k, v] of Object.entries(vaultFields)) {
      if (typeof v === "string" && v.trim()) {
        nonEmpty[k] = v.trim();
      }
    }
    if (Object.keys(nonEmpty).length === 0) {
      toast.error("Paste at least one API key before saving.");
      return;
    }
    setSavingVault(true);
    try {
      const token = await ensureAdminApiToken();
      if (!token) return;
      const res = await saveBackendConnectors(token, nonEmpty);
      if (res.ok) {
        toast.success(
          `Saved ${res.data.updatedKeys.length} key(s) live into .env.local & activated immediately!`
        );
        const refreshed = await fetchConnectorStatus();
        setConnectorState(refreshed);
        setVaultFields((prev) => {
          const cleared = { ...prev };
          for (const k of res.data.updatedKeys) cleared[k] = "";
          return cleared;
        });
      } else {
        toast.error(res.data?.error || "Failed to save connectors.");
      }
    } finally {
      setSavingVault(false);
    }
  };

  const handleRunConnectorTest = async (connectorKey) => {
    setTestingKey(connectorKey);
    try {
      const token = await ensureAdminApiToken();
      if (!token) return;
      const res = await testBackendConnector(
        token,
        connectorKey,
        connectorKey === "gmailSmtp" ? vaultTestEmail : ""
      );
      setTestResults((prev) => ({
        ...prev,
        [connectorKey]: { ok: Boolean(res.data?.ok), message: res.data?.message || res.error || "Checked" },
      }));
      if (res.data?.ok) {
        toast.success(res.data.message);
      } else {
        toast.error(res.data?.message || "Test returned an issue.");
      }
    } finally {
      setTestingKey("");
    }
  };

  const [chartMetric, setChartMetric] = useState("revenue"); // revenue | events | fees
  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("all");
  const [selectedDate, setSelectedDate] = useState(""); // "" = all dates, or YYYY-MM-DD
  const [calendarCursor, setCalendarCursor] = useState(() => {
    const n = new Date();
    return { year: n.getFullYear(), month: n.getMonth() };
  });
  const [syncingHotels, setSyncingHotels] = useState(false);

  const [hotelForm, setHotelForm] = useState({
    hotelName: "",
    city: "",
    hotelAddress: "",
    pricePerNightNumber: 3500,
    currency: "INR",
    roomsAvailable: 14,
    rating: 4.8,
    tier: "Balanced Comfort",
    partnerUpiId: "",
    amenities: "Free Wi-Fi, Breakfast, Pool, Airport Pickup",
    imageUrl: "",
    description: "",
  });
  const [addingHotel, setAddingHotel] = useState(false);
  const hotelFileRef = useRef(null);

  const handleHotelPhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Only JPG, PNG, or WebP images are supported.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Hotel image must be smaller than 5 MB.");
      return;
    }
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const img = new Image();
          img.onload = () => {
            const maxW = 840;
            const scale = Math.min(1, maxW / Math.max(img.width, 1));
            const canvas = document.createElement("canvas");
            canvas.width = Math.round(img.width * scale);
            canvas.height = Math.round(img.height * scale);
            canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL("image/jpeg", 0.82));
          };
          img.onerror = () => reject(new Error("Invalid image"));
          img.src = reader.result;
        };
        reader.onerror = () => reject(new Error("Cannot read file"));
        reader.readAsDataURL(file);
      });
      setHotelForm((prev) => ({ ...prev, imageUrl: dataUrl }));
      toast.success("Hotel image uploaded from your device!");
    } catch (err) {
      toast.error(err?.message || "Failed to load hotel image");
    }
  };

  useEffect(() => {
    if (user?.role !== "admin") return undefined;

    fetchConnectorStatus().then(setConnectorState);
    fetchCustomerFeedback().then((res) => {
      setFeedbackReviews(res.reviews || []);
      setFeedbackSummary(res.summary || { averageRating: 0, totalReviews: 0 });
    });
    const unsubs = [];

    unsubs.push(
      onSnapshot(
        collection(db, "users"),
        (snap) => {
          setUsers(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
          setLiveSynced(true);
        },
        () => {}
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, "AITrips"),
        (snap) => {
          setTrips(
            snap.docs
              .map((d) => ({ id: d.id, ...d.data() }))
              .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0))
          );
          setLiveSynced(true);
        },
        () => {}
      )
    );

    const hydrateHotels = async () => {
      const current = await getAllPartnerHotels();
      if (current.length === 0) {
        const seeded = await syncCuratedPartnerHotels(user);
        setHotels(seeded);
      } else {
        setHotels(current);
      }
    };
    hydrateHotels();

    unsubs.push(
      onSnapshot(
        collection(db, "hotels"),
        (snap) => {
          const fsHotels = snap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
          if (fsHotels.length > 0) {
            setHotels(fsHotels);
          }
          setLiveSynced(true);
        },
        () => {}
      )
    );

    const mergeBookings = (fsList) => {
      const merged = new Map();
      getLocalBookingsBackup().forEach((b) => merged.set(b.id, b));
      fsList.forEach((b) => merged.set(b.id, b));
      setBookings(
        Array.from(merged.values()).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0))
      );
    };

    mergeBookings([]);
    const onLocalBooking = () => mergeBookings([]);
    window.addEventListener("tripgo-booking-updated", onLocalBooking);

    unsubs.push(
      onSnapshot(
        collection(db, "bookings"),
        (snap) => {
          mergeBookings(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
          setLiveSynced(true);
        },
        () => mergeBookings([])
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, "feedback"),
        (snap) => {
          const list = snap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
          if (list.length > 0) {
            setFeedbackReviews(list);
          }
          setLiveSynced(true);
        },
        () => {}
      )
    );

    return () => {
      window.removeEventListener("tripgo-booking-updated", onLocalBooking);
      unsubs.forEach((u) => u());
    };
  }, [user]);

  const scopedBookings = useMemo(() => {
    if (!selectedDate) return bookings;
    return bookings.filter(
      (b) => toLocalDateKey(b.createdAtMs || b.reconciledAtMs || 0) === selectedDate
    );
  }, [bookings, selectedDate]);

  const scopedTrips = useMemo(() => {
    if (!selectedDate) return trips;
    return trips.filter((t) => toLocalDateKey(t.createdAtMs || 0) === selectedDate);
  }, [trips, selectedDate]);

  const stats = useMemo(() => {
    const totalRevenue = scopedBookings.reduce(
      (s, b) => s + (Number(b.totalTripBudgetImpact ?? b.baseAmount ?? b.amount) || 0),
      0
    );
    const totalPlatformFees = scopedBookings.reduce((s, b) => s + (Number(b.platformFee) || 0), 0);
    const reconciled = scopedBookings.filter((b) => b.settlementState === "RECONCILED").length;
    const pendingUpi = scopedBookings.filter((b) => b.settlementState === "NOT_RECONCILED").length;
    const counterBookings = scopedBookings.filter(
      (b) => b.settlementState === "COUNTER_RESERVED"
    ).length;
    const reconciliationRate = scopedBookings.length
      ? Math.round((reconciled / scopedBookings.length) * 100)
      : 100;

    const avgOrderValue = scopedBookings.length ? Math.round(totalRevenue / scopedBookings.length) : 0;
    const avgTripBudget = scopedTrips.length
      ? Math.round(
          scopedTrips.reduce((s, t) => s + (Number(t.userSelection?.budgetAmount) || 0), 0) /
            scopedTrips.length
        )
      : 0;

    const buckets = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const barCounts = buckets.map((day, idx) => {
      const dayTrips = scopedTrips.filter((t) => {
        const d = new Date(t.createdAtMs || Date.now()).getDay();
        return (d + 6) % 7 === idx;
      });
      const dayBookings = scopedBookings.filter((b) => {
        const d = new Date(b.createdAtMs || Date.now()).getDay();
        return (d + 6) % 7 === idx;
      });
      const revenue = dayBookings.reduce((s, b) => s + (Number(b.amount) || 0), 0);
      const fees = dayBookings.reduce((s, b) => s + (Number(b.platformFee) || 0), 0);
      return {
        day,
        trips: dayTrips.length,
        bookings: dayBookings.length,
        events: dayTrips.length + dayBookings.length,
        revenue,
        fees,
      };
    });

    const metricMax = Math.max(
      1,
      ...barCounts.map((b) =>
        chartMetric === "revenue" ? b.revenue : chartMetric === "fees" ? b.fees : b.events
      )
    );
    const peakBar = barCounts.reduce(
      (best, cur) =>
        (chartMetric === "revenue"
          ? cur.revenue > best.revenue
          : chartMetric === "fees"
          ? cur.fees > best.fees
          : cur.events > best.events)
          ? cur
          : best,
      barCounts[0]
    );

    // Real category mix for Donut Chart
    const categoryTotals = [
      {
        id: "transport",
        label: "Transit (Air/Rail/Bus/Car/Bike)",
        value: scopedBookings
          .filter((b) => b.bookingType === "transport")
          .reduce((s, b) => s + (Number(b.amount) || 0), 0),
        count: scopedBookings.filter((b) => b.bookingType === "transport").length,
        stroke: "#2E5254",
        color: "bg-[#2E5254]",
      },
      {
        id: "hotel",
        label: "Hotels & Stays",
        value: scopedBookings
          .filter((b) => b.bookingType === "hotel")
          .reduce((s, b) => s + (Number(b.amount) || 0), 0),
        count: scopedBookings.filter((b) => b.bookingType === "hotel").length,
        stroke: "#EE7A5C",
        color: "bg-[#EE7A5C]",
      },
      {
        id: "full_trip",
        label: "Complete Trip Packages",
        value: scopedBookings
          .filter((b) => b.bookingType === "full_trip")
          .reduce((s, b) => s + (Number(b.amount) || 0), 0),
        count: scopedBookings.filter((b) => b.bookingType === "full_trip").length,
        stroke: "#F5B763",
        color: "bg-[#F5B763]",
      },
    ];

    // Real top planned destinations
    const destMap = new Map();
    scopedTrips.forEach((t) => {
      const destName = (t.userSelection?.location || t.tripData?.location || "Unknown").trim();
      const prev = destMap.get(destName) || { name: destName, count: 0, totalBudget: 0 };
      prev.count += 1;
      prev.totalBudget += Number(t.userSelection?.budgetAmount) || 0;
      destMap.set(destName, prev);
    });
    const topDestinations = Array.from(destMap.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // Real payment method breakdown
    const methodMap = new Map();
    scopedBookings.forEach((b) => {
      const m = b.method || "UPI";
      const prev = methodMap.get(m) || { method: m, count: 0, volume: 0 };
      prev.count += 1;
      prev.volume += Number(b.amount) || 0;
      methodMap.set(m, prev);
    });
    const paymentMethods = Array.from(methodMap.values()).sort((a, b) => b.volume - a.volume);

    // Real Calendar month events across full bookings & trips so user can see active dates!
    const { year, month } = calendarCursor;
    const now = new Date();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
    const dayActivity = {};
    [...trips, ...bookings].forEach((item) => {
      if (!item.createdAtMs) return;
      const dt = new Date(item.createdAtMs);
      if (dt.getFullYear() === year && dt.getMonth() === month) {
        const dNum = dt.getDate();
        dayActivity[dNum] = (dayActivity[dNum] || 0) + 1;
      }
    });

    return {
      totalRevenue,
      totalPlatformFees,
      reconciled,
      pendingUpi,
      counterBookings,
      reconciliationRate,
      avgOrderValue,
      avgTripBudget,
      barCounts,
      metricMax,
      peakBar,
      categoryTotals,
      topDestinations,
      paymentMethods,
      calendarMeta: {
        year,
        month,
        label: new Date(year, month, 1).toLocaleString("en-US", { month: "long", year: "numeric" }),
        daysInMonth,
        firstWeekday,
        todayKey: toLocalDateKey(now.getTime()),
        dayActivity,
      },
    };
  }, [scopedBookings, scopedTrips, bookings, trips, chartMetric, calendarCursor]);

  const filteredBookings = useMemo(() => {
    return scopedBookings.filter((b) => {
      const q = orderSearch.trim().toLowerCase();
      const matchesSearch =
        !q ||
        (b.orderId || "").toLowerCase().includes(q) ||
        (b.pnr || "").toLowerCase().includes(q) ||
        (b.customerName || "").toLowerCase().includes(q) ||
        (b.itemTitle || "").toLowerCase().includes(q) ||
        (b.destination || "").toLowerCase().includes(q);
      const matchesStatus =
        orderStatusFilter === "all" ||
        (orderStatusFilter === "reconciled" && b.settlementState === "RECONCILED") ||
        (orderStatusFilter === "pending" && b.settlementState !== "RECONCILED");
      return matchesSearch && matchesStatus;
    });
  }, [scopedBookings, orderSearch, orderStatusFilter]);

  if (!authLoading && user?.role !== "admin") {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <ShieldCheck className="h-7 w-7" />
        </div>
        <h1 className="mt-5 font-display text-3xl font-extrabold">Admin Access Only</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Only the platform administrator can access live analytics, hotel management, user roles,
          and payment reconciliation.
        </p>
        <Button onClick={() => navigate("/auth")} className="mt-6 rounded-full px-8">
          Go to Admin Login
        </Button>
      </div>
    );
  }

  const setTab = (nextTab) => setSearchParams({ tab: nextTab });

  const handleExportCsv = () => {
    const header = [
      "OrderID",
      "PNR",
      "Customer",
      "Email",
      "Phone",
      "Item",
      "Destination",
      "Method",
      "Currency",
      "BaseAmount",
      "PlatformFee",
      "TotalPaid",
      "SettlementState",
      "UTR",
    ];
    const rows = bookings.map((b) =>
      [
        b.orderId,
        b.pnr,
        b.customerName,
        b.customerEmail,
        b.customerPhone,
        b.itemTitle,
        b.destination,
        b.method,
        b.currency,
        b.baseAmount ?? b.amount,
        b.platformFee ?? 0,
        b.amount,
        b.settlementState,
        b.utr || "",
      ]
        .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
        .join(",")
    );
    const csv = [header.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tripgo-bookings-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${bookings.length} live bookings to CSV!`);
  };

  const handleSyncCuratedHotels = async () => {
    setSyncingHotels(true);
    try {
      const updated = await syncCuratedPartnerHotels(user);
      setHotels(updated);
      toast.success(`Synced ${updated.length} verified partner hotels!`);
    } catch {
      toast.error("Could not sync curated hotels");
    } finally {
      setSyncingHotels(false);
    }
  };

  const handleAddHotel = async (e) => {
    e.preventDefault();
    if (!hotelForm.hotelName.trim() || !hotelForm.city.trim()) {
      toast.error("Hotel name and city are required");
      return;
    }
    setAddingHotel(true);
    try {
      const coords = await geocodeLocation(`${hotelForm.hotelAddress || ""} ${hotelForm.city}`);
      const created = await addOrganizerHotel(user, {
        ...hotelForm,
        latitude: coords?.lat || 0,
        longitude: coords?.lng || 0,
      });
      setHotels((prev) => [created, ...prev.filter((h) => h.id !== created.id)]);
      setHotelForm((prev) => ({
        ...prev,
        hotelName: "",
        hotelAddress: "",
        partnerUpiId: "",
        imageUrl: "",
        description: "",
      }));
      toast.success("Hotel added and live across customer searches!");
    } catch (err) {
      toast.error(err?.message || "Failed to add hotel");
    } finally {
      setAddingHotel(false);
    }
  };

  const handleReconcile = async (bookingId) => {
    try {
      await reconcileBookingSettlement(bookingId);
      const token = await ensureAdminApiToken().catch(() => "");
      if (token) {
        await adminVerifyOrderUtr(token, bookingId).catch(() => {});
      }
      setBookings((prev) =>
        prev.map((b) =>
          b.id === bookingId
            ? { ...b, event: "RECONCILED", settlementState: "RECONCILED" }
            : b
        )
      );
      toast.success(`Order ${bookingId} bank-reconciled & customer ticket unlocked!`);
    } catch {
      toast.error("Could not update settlement");
    }
  };

  const handleDeleteReview = async (reviewId) => {
    const token = await ensureAdminApiToken().catch(() => "");
    await removeCustomerFeedback(reviewId, token);
    setFeedbackReviews((prev) => prev.filter((r) => r.id !== reviewId));
    toast.success("Customer review removed");
  };

  const tabs = [
    { id: "overview", label: "Overview", icon: BarChart3 },
    { id: "bookings", label: "Bookings", icon: CreditCard, count: bookings.length },
    { id: "hotels", label: "Hotels", icon: Building2, count: hotels.length },
    { id: "trips", label: "Trips", icon: Compass, count: trips.length },
    { id: "reviews", label: "Reviews", icon: Star, count: feedbackReviews.length },
    { id: "users", label: "Users", icon: Users, count: users.length },
    { id: "security", label: "Security", icon: ShieldAlert },
  ];

  // Donut chart segments math
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  let runningOffset = 0;
  const donutSegments = stats.categoryTotals.map((cat) => {
    const fraction = stats.totalRevenue > 0 ? cat.value / stats.totalRevenue : 0;
    const dashLength = fraction * circumference;
    const seg = {
      ...cat,
      pct: Math.round(fraction * 100),
      dashArray: `${dashLength} ${circumference}`,
      dashOffset: -runningOffset,
    };
    runningOffset += dashLength;
    return seg;
  });

  return (
    <div className="min-h-screen bg-background pb-16">
      <div className="w-full space-y-6 px-4 pt-6 sm:px-6 lg:px-8">
        {/* Luxury Command Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border bg-card/95 p-5 shadow-sm backdrop-blur-xl">
          <div className="flex items-center gap-3.5">
            <img src="/logo.svg" alt="TripGo Admin" className="h-11 w-11 rounded-xl shadow-sm" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-extrabold">TripGo Command Center</h1>
                <Badge variant="secondary" className="gap-1 text-[10px]">
                  <Activity className="h-3 w-3 animate-pulse" />
                  {liveSynced ? "LIVE REAL-TIME SYNC" : "SYNCING FIRESTORE"}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Live revenue analytics, velocity graphs, booking reconciliation, hotel inventory &amp;
                customer telemetry
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-full border bg-background/80 px-2.5 py-1">
              <CalendarIcon className="h-3.5 w-3.5 text-primary" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                aria-label="Filter dashboard by date"
                className="bg-transparent font-mono text-xs outline-none"
              />
              {selectedDate && (
                <button
                  type="button"
                  onClick={() => setSelectedDate("")}
                  title="Show all dates"
                  className="rounded-full p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <Button
              size="sm"
              variant={selectedDate === stats.calendarMeta.todayKey ? "default" : "outline"}
              onClick={() =>
                setSelectedDate((prev) =>
                  prev === stats.calendarMeta.todayKey ? "" : stats.calendarMeta.todayKey
                )
              }
              className="rounded-full text-xs"
            >
              Today
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={handleExportCsv}
              className="gap-1.5 rounded-full"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => navigate("/settings")}
              className="gap-1.5 rounded-full"
            >
              <Settings className="h-3.5 w-3.5" /> Settings
            </Button>
            <Button
              size="sm"
              onClick={() => setTab("hotels")}
              className="uiverse-glow-btn gap-1.5 rounded-full"
            >
              <Plus className="h-3.5 w-3.5" /> Add Hotel
            </Button>
          </div>
        </div>

        {selectedDate && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-primary/30 bg-primary/10 px-4 py-2.5 text-xs">
            <span>
              Showing live dashboard data filtered for{" "}
              <strong className="font-mono text-primary">{selectedDate}</strong> (
              {scopedBookings.length} booking(s) • {scopedTrips.length} AI trip(s))
            </span>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setSelectedDate("")}
              className="h-7 rounded-full text-xs text-primary hover:bg-primary/15"
            >
              Show All Dates ×
            </Button>
          </div>
        )}

        {/* Clean Tab Bar (scrollbar hidden) */}
        <div className="no-scrollbar overflow-x-auto pb-1">
          <Tabs tabs={tabs} activeTab={activeTab} onChange={setTab} />
        </div>

        {/* Top 4 KPI Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-3xl bg-[#2E5254] p-5 text-white shadow-sm">
            <div className="flex items-center justify-between text-xs text-white/75">
              <span>Total Booking Volume</span>
              <span className="rounded-full bg-white/15 px-2 py-0.5 font-mono text-[10px]">
                Avg ₹{stats.avgOrderValue.toLocaleString()}
              </span>
            </div>
            <p className="mt-2 font-mono text-3xl font-extrabold">
              <CountUp to={Math.round(stats.totalRevenue)} prefix="₹" />
            </p>
            <p className="mt-2 text-[11px] text-white/80">
              {scopedBookings.length} verified customer orders
            </p>
          </div>

          <div className="rounded-3xl bg-[#EE7A5C] p-5 text-white shadow-sm">
            <div className="flex items-center justify-between text-xs text-white/85">
              <span>Platform Fee Earnings</span>
              <span className="rounded-full bg-black/15 px-2 py-0.5 font-mono text-[10px]">
                Auto-Split
              </span>
            </div>
            <p className="mt-2 font-mono text-3xl font-extrabold">
              <CountUp to={Math.round(stats.totalPlatformFees)} prefix="₹" />
            </p>
            <p className="mt-2 text-[11px] text-white/90">Settlement UPI: 9391216414@fam</p>
          </div>

          <div className="rounded-3xl bg-[#F5B763] p-5 text-[#232620] shadow-sm">
            <div className="flex items-center justify-between text-xs font-semibold text-[#232620]/75">
              <span>Customer AI Trips</span>
              <span className="rounded-full bg-black/10 px-2 py-0.5 font-mono text-[10px]">
                Avg ₹{stats.avgTripBudget.toLocaleString()}
              </span>
            </div>
            <p className="mt-2 font-mono text-3xl font-extrabold">
              <CountUp to={scopedTrips.length} />
            </p>
            <p className="mt-2 text-[11px] font-medium text-[#232620]/85">
              {hotels.length} verified partner hotels synced
            </p>
          </div>

          <div className="rounded-3xl bg-[#7875A6] p-5 text-white shadow-sm">
            <div className="flex items-center justify-between text-xs text-white/80">
              <span>Registered Accounts</span>
              <span className="rounded-full bg-white/15 px-2 py-0.5 font-mono text-[10px]">
                {stats.reconciliationRate}% settled
              </span>
            </div>
            <p className="mt-2 font-mono text-3xl font-extrabold">
              <CountUp to={users.length} />
            </p>
            <p className="mt-2 text-[11px] text-white/85">
              {stats.pendingUpi} pending UPI reconciliations
            </p>
          </div>
        </div>

        {/* OVERVIEW ANALYTICS */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            {/* Row 1: Revenue Pill Bar Chart (Dribbble Style) + Calendar + Settlement/Activity */}
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
              {/* Interactive Multi-Mode Bar Chart */}
              <Card className="p-6 xl:col-span-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-bold">
                      {chartMetric === "revenue"
                        ? "Revenue Flow"
                        : chartMetric === "fees"
                        ? "Platform Fee Earnings"
                        : "Trips & Bookings Activity"}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Real-time weekday distribution ({scopedTrips.length + scopedBookings.length} total
                      events)
                    </p>
                  </div>
                  <div className="inline-flex rounded-full border bg-muted/50 p-0.5 text-[11px]">
                    {[
                      { id: "revenue", label: "Revenue" },
                      { id: "fees", label: "Fees" },
                      { id: "events", label: "Events" },
                    ].map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setChartMetric(m.id)}
                        className={`rounded-full px-2.5 py-1 font-semibold transition ${
                          chartMetric === m.id
                            ? "bg-primary text-white shadow-sm"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="relative mt-6 flex h-52 items-end justify-between gap-2.5 pt-6">
                  {stats.barCounts.map((b) => {
                    const val =
                      chartMetric === "revenue"
                        ? b.revenue
                        : chartMetric === "fees"
                        ? b.fees
                        : b.events;
                    const pct = Math.max(8, Math.round((val / stats.metricMax) * 100));
                    const isPeak = b.day === stats.peakBar?.day && val > 0;
                    const displayVal =
                      chartMetric === "events" ? val : `₹${Math.round(val).toLocaleString()}`;

                    return (
                      <div key={b.day} className="group flex flex-1 flex-col items-center gap-2">
                        <span
                          className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold transition ${
                            isPeak
                              ? "bg-primary text-white shadow-sm"
                              : "text-muted-foreground group-hover:text-foreground"
                          }`}
                        >
                          {displayVal}
                        </span>
                        <div className="flex h-36 w-full items-end justify-center rounded-2xl bg-muted/50 p-1">
                          <div
                            style={{ height: `${pct}%` }}
                            className={`w-full rounded-xl transition-all duration-500 ${
                              isPeak
                                ? "bg-gradient-to-t from-indigo-500 via-primary to-rose-400 shadow-md shadow-primary/30"
                                : "bg-gradient-to-t from-[#2E5254] to-secondary/90 group-hover:from-primary/80 group-hover:to-primary"
                            }`}
                          />
                        </div>
                        <span className="text-[11px] font-semibold text-muted-foreground">
                          {b.day}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </Card>

              {/* Smooth Curve Trajectory Area Chart */}
              <Card className="flex flex-col justify-between p-6 xl:col-span-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-display text-lg font-bold">Booking Velocity Curve</h3>
                    <p className="text-xs text-muted-foreground">
                      Live daily order volume trajectory
                    </p>
                  </div>
                  <Badge variant="outline" className="gap-1 font-mono text-[11px] text-emerald-500">
                    <TrendingUp className="h-3 w-3" /> {scopedBookings.length} orders
                  </Badge>
                </div>

                <svg viewBox="0 0 280 140" className="mt-4 w-full overflow-visible">
                  <defs>
                    <linearGradient id="velocityGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#F25C6E" stopOpacity="0.42" />
                      <stop offset="100%" stopColor="#F25C6E" stopOpacity="0.02" />
                    </linearGradient>
                  </defs>
                  {[30, 65, 100].map((gy) => (
                    <line
                      key={gy}
                      x1="0"
                      y1={gy}
                      x2="280"
                      y2={gy}
                      stroke="currentColor"
                      strokeDasharray="4 4"
                      className="text-border/70"
                    />
                  ))}
                  {(() => {
                    const maxRev = Math.max(1, ...stats.barCounts.map((b) => b.revenue || b.events));
                    const pts = stats.barCounts.map((b, i) => {
                      const val = b.revenue || b.events;
                      const x = i * 43 + 10;
                      const y = 115 - Math.round((val / maxRev) * 85);
                      return [x, y];
                    });
                    const curve = buildSmoothCurvePath(pts);
                    const area = `${curve} L${pts[pts.length - 1][0]},125 L${pts[0][0]},125 Z`;
                    return (
                      <>
                        <path d={area} fill="url(#velocityGrad)" />
                        <path
                          d={curve}
                          fill="none"
                          stroke="#F25C6E"
                          strokeWidth="3"
                          strokeLinecap="round"
                        />
                        {pts.map(([x, y], i) => (
                          <g key={i}>
                            <circle
                              cx={x}
                              cy={y}
                              r="4.5"
                              fill="#232620"
                              stroke="#F25C6E"
                              strokeWidth="2.5"
                            />
                            <text
                              x={x}
                              y="136"
                              textAnchor="middle"
                              className="fill-muted-foreground text-[9px] font-medium"
                            >
                              {stats.barCounts[i].day}
                            </text>
                          </g>
                        ))}
                      </>
                    );
                  })()}
                </svg>
              </Card>

              {/* Live Activity Calendar (Click any date to filter live dashboard data) */}
              <Card className="p-5 xl:col-span-3">
                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1.5">
                    <CalendarIcon className="h-4 w-4 text-primary" />
                    <h3 className="font-display text-sm font-bold">{stats.calendarMeta.label}</h3>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label="Previous month"
                      onClick={() =>
                        setCalendarCursor(({ year, month }) =>
                          month === 0 ? { year: year - 1, month: 11 } : { year, month: month - 1 }
                        )
                      }
                      className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next month"
                      onClick={() =>
                        setCalendarCursor(({ year, month }) =>
                          month === 11 ? { year: year + 1, month: 0 } : { year, month: month + 1 }
                        )
                      }
                      className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-muted-foreground">
                  {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
                    <span key={i}>{d}</span>
                  ))}
                </div>
                <div className="mt-1.5 grid grid-cols-7 gap-1 text-center text-xs">
                  {Array.from({ length: stats.calendarMeta.firstWeekday }).map((_, i) => (
                    <span key={`empty-${i}`} />
                  ))}
                  {Array.from({ length: stats.calendarMeta.daysInMonth }).map((_, idx) => {
                    const dayNum = idx + 1;
                    const dateKey = `${stats.calendarMeta.year}-${String(
                      stats.calendarMeta.month + 1
                    ).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
                    const hits = stats.calendarMeta.dayActivity[dayNum] || 0;
                    const isToday = dateKey === stats.calendarMeta.todayKey;
                    const isSelected = selectedDate === dateKey;
                    return (
                      <button
                        key={dayNum}
                        type="button"
                        onClick={() =>
                          setSelectedDate((prev) => (prev === dateKey ? "" : dateKey))
                        }
                        title={
                          hits
                            ? `${hits} TripGo events on ${dateKey} (click to view live data)`
                            : `Filter by ${dateKey}`
                        }
                        className={`relative flex h-7 w-full items-center justify-center rounded-lg font-mono text-[11px] transition ${
                          isSelected
                            ? "bg-primary font-bold text-white shadow-sm"
                            : isToday
                            ? "border border-primary/60 bg-primary/15 font-bold text-primary"
                            : hits > 0
                            ? "bg-secondary/20 font-bold text-secondary hover:bg-secondary/35"
                            : "text-muted-foreground hover:bg-muted"
                        }`}
                      >
                        {dayNum}
                        {hits > 0 && !isSelected && (
                          <span className="absolute bottom-0.5 h-1 w-1 rounded-full bg-primary" />
                        )}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-3 text-[11px] text-muted-foreground">
                  {selectedDate
                    ? `Filtered: ${selectedDate} (${scopedBookings.length} orders, ${scopedTrips.length} trips). Click again to clear.`
                    : "Click any calendar date to view that day's live bookings & trips."}
                </p>
              </Card>
            </div>

            {/* Row 2: Multi-Segment Spend Donut + Settlement Ring + Top Destinations & Payment Mix */}
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
              {/* Multi-Segment Spend Donut */}
              <Card className="p-6 xl:col-span-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-display text-lg font-bold">Spending &amp; Booking Mix</h3>
                    <p className="text-xs text-muted-foreground">
                      Live revenue split across booking categories
                    </p>
                  </div>
                  <Badge variant="secondary" className="font-mono text-xs">
                    {scopedBookings.length} txns
                  </Badge>
                </div>

                <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row">
                  <div className="relative flex h-40 w-40 shrink-0 items-center justify-center">
                    <svg className="h-40 w-40 -rotate-90" viewBox="0 0 110 110">
                      <circle
                        cx="55"
                        cy="55"
                        r={radius}
                        fill="none"
                        stroke="currentColor"
                        className="text-muted/70"
                        strokeWidth="12"
                      />
                      {donutSegments.map(
                        (seg) =>
                          seg.value > 0 && (
                            <circle
                              key={seg.id}
                              cx="55"
                              cy="55"
                              r={radius}
                              fill="none"
                              stroke={seg.stroke}
                              strokeWidth="12"
                              strokeDasharray={seg.dashArray}
                              strokeDashoffset={seg.dashOffset}
                            />
                          )
                      )}
                    </svg>
                    <div className="absolute text-center">
                      <p className="font-mono text-base font-extrabold">
                        {formatCurrency(stats.totalRevenue, "INR")}
                      </p>
                      <p className="text-[10px] text-muted-foreground">Total Paid</p>
                    </div>
                  </div>

                  <div className="w-full flex-1 space-y-3">
                    {donutSegments.map((cat) => (
                      <div key={cat.id} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="flex items-center gap-2 font-semibold">
                            <span className={`h-2.5 w-2.5 rounded-full ${cat.color}`} />
                            {cat.label}
                          </span>
                          <span className="font-mono font-bold">{cat.pct}%</span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                          <span>{cat.count} orders</span>
                          <span className="font-mono">{formatCurrency(cat.value, "INR")}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>

              {/* Top Destinations + Settlement & AI Summary */}
              <Card className="p-6 xl:col-span-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-display text-lg font-bold">Top Planned Destinations</h3>
                    <p className="text-xs text-muted-foreground">
                      Most searched cities by customers
                    </p>
                  </div>
                  <MapPin className="h-4 w-4 text-primary" />
                </div>

                <div className="mt-4 space-y-3">
                  {stats.topDestinations.map((dest) => {
                    const maxDest = stats.topDestinations[0]?.count || 1;
                    const widthPct = Math.max(12, Math.round((dest.count / maxDest) * 100));
                    return (
                      <div key={dest.name} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="truncate font-semibold">{dest.name}</span>
                          <span className="font-mono text-muted-foreground">
                            {dest.count} trip(s) • Avg ₹
                            {Math.round(dest.totalBudget / dest.count).toLocaleString()}
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            style={{ width: `${widthPct}%` }}
                            className="h-full rounded-full bg-gradient-to-r from-secondary to-primary"
                          />
                        </div>
                      </div>
                    );
                  })}
                  {!stats.topDestinations.length && (
                    <p className="text-xs text-muted-foreground">No trip destinations planned yet.</p>
                  )}
                </div>
              </Card>

              {/* AI Ops Executive Summary + Settlement Score */}
              <Card className="flex flex-col justify-between p-6 xl:col-span-3">
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="flex items-center gap-1.5 font-display text-base font-bold">
                      <Bot className="h-4 w-4 text-primary" /> AI Ops Summary
                    </h3>
                    <Badge variant="amber" className="font-mono text-[10px]">
                      {stats.reconciliationRate}% Settled
                    </Badge>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                    Live telemetry shows{" "}
                    <strong className="text-foreground">
                      {formatCurrency(stats.totalRevenue, "INR")}
                    </strong>{" "}
                    across{" "}
                    <strong className="text-foreground">{scopedBookings.length} orders</strong>, generating{" "}
                    <strong className="text-primary">
                      {formatCurrency(stats.totalPlatformFees, "INR")}
                    </strong>{" "}
                    in convenience fees routed to{" "}
                    <span className="font-mono">9391216414@fam</span>.
                  </p>
                </div>

                {/* Settlement progress bar */}
                <div className="mt-4 space-y-2 rounded-2xl border bg-muted/40 p-3.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">Settlement Health</span>
                    <span className="font-mono font-bold text-primary">
                      {stats.reconciled}/{scopedBookings.length}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      style={{ width: `${Math.max(4, stats.reconciliationRate)}%` }}
                      className="h-full rounded-full bg-gradient-to-r from-[#EE7A5C] to-emerald-500 transition-all"
                    />
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    {stats.pendingUpi} UPI pending statement match • {stats.counterBookings}{" "}
                    pay-at-counter
                  </p>
                </div>

                {stats.pendingUpi > 0 && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setTab("bookings")}
                    className="mt-3 w-full rounded-full text-xs"
                  >
                    Reconcile {stats.pendingUpi} Pending Orders →
                  </Button>
                )}
              </Card>
            </div>

            {/* Row 3: Live Invoices / Orders & Latest Trips */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <Card className="p-6 lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-bold">
                      Recent Real-Time Orders &amp; Invoices
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Instant payment method, UTR, and fee split telemetry
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setTab("bookings")}
                    className="rounded-full text-xs"
                  >
                    Manage All →
                  </Button>
                </div>
                <div className="mt-4 space-y-2.5">
                  {scopedBookings.slice(0, 6).map((b) => (
                    <div
                      key={b.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-background/60 p-3.5 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-primary">{b.pnr || b.orderId}</span>
                          <Badge
                            variant={b.settlementState === "RECONCILED" ? "secondary" : "amber"}
                            className="text-[10px]"
                          >
                            {b.settlementState}
                          </Badge>
                          <Badge variant="outline" className="text-[10px]">
                            {b.method}
                          </Badge>
                        </div>
                        <p className="mt-1 truncate font-bold">{b.itemTitle}</p>
                        <p className="text-muted-foreground">
                          {b.customerName} • Platform Fee:{" "}
                          <span className="font-mono font-semibold text-primary">
                            {formatCurrency(b.platformFee || 0, b.currency)}
                          </span>{" "}
                          → 9391216414@fam
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="text-right">
                          <p className="font-mono text-sm font-extrabold">
                            {formatCurrency(b.amount, b.currency)}
                          </p>
                          <span className="text-[10px] text-muted-foreground">{b.destination}</span>
                        </div>
                        {b.settlementState !== "RECONCILED" && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleReconcile(b.id)}
                            className="h-8 rounded-full text-[11px]"
                          >
                            Settle
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                  {!scopedBookings.length && (
                    <p className="text-xs text-muted-foreground">
                      No bookings recorded{selectedDate ? ` on ${selectedDate}` : " yet"}.
                    </p>
                  )}
                </div>
              </Card>

              <Card className="p-6 lg:col-span-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-display text-lg font-bold">Latest Customer AI Trips</h3>
                    <p className="text-xs text-muted-foreground">
                      Generated itineraries across cities &amp; budgets
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setTab("trips")}
                    className="rounded-full text-xs"
                  >
                    View All →
                  </Button>
                </div>
                <div className="mt-4 space-y-2.5">
                  {scopedTrips.slice(0, 6).map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between gap-2 rounded-2xl border bg-background/60 p-3 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-bold">
                          {t.userSelection?.origin ? `${t.userSelection.origin} → ` : ""}
                          {t.userSelection?.location || t.tripData?.location}
                        </p>
                        <p className="truncate text-muted-foreground">
                          {t.userName || t.userEmail} • {t.userSelection?.noOfDays} Days •{" "}
                          {formatCurrency(
                            t.userSelection?.budgetAmount,
                            t.userSelection?.currency
                          )}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => navigate(`/view-trip/${t.id}`)}
                        className="shrink-0 rounded-full text-xs"
                      >
                        Open <ArrowUpRight className="ml-1 h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                  {!scopedTrips.length && (
                    <p className="text-xs text-muted-foreground">
                      No customer trips{selectedDate ? ` on ${selectedDate}` : " yet"}.
                    </p>
                  )}
                </div>
              </Card>
            </div>
          </div>
        )}

        {/* BOOKINGS TAB */}
        {activeTab === "bookings" && (
          <Card className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold">
                  All Customer Bookings, Platform Fee Routing &amp; Reconciliation
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Convenience fees collected per booking are routed to{" "}
                  <strong className="font-mono">9391216414@fam</strong>.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Search PNR, order, customer..."
                    className="h-9 w-56 rounded-full pl-8 text-xs"
                  />
                </div>
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="h-9 rounded-full border bg-background px-3 text-xs font-semibold"
                >
                  <option value="all">All Status</option>
                  <option value="reconciled">Reconciled</option>
                  <option value="pending">Pending / Counter</option>
                </select>
              </div>
            </div>

            <div className="mt-5 space-y-3">
              {filteredBookings.map((b) => (
                <div
                  key={b.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border bg-background/60 p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-primary">{b.orderId}</span>
                      {b.pnr && (
                        <Badge variant="outline" className="font-mono text-[10px]">
                          PNR: {b.pnr}
                        </Badge>
                      )}
                      <Badge variant={b.settlementState === "RECONCILED" ? "secondary" : "amber"}>
                        {b.settlementState}
                      </Badge>
                      <Badge variant="outline">{b.method}</Badge>
                    </div>
                    <p className="mt-1 font-semibold">{b.itemTitle}</p>
                    <p className="text-xs text-muted-foreground">
                      {b.customerName} ({b.customerEmail}) • Base:{" "}
                      {formatCurrency(b.baseAmount ?? b.amount, b.currency)} + Platform Fee:{" "}
                      {formatCurrency(b.platformFee || 0, b.currency)} →{" "}
                      <span className="font-mono">{b.feeSettlementUpi || "9391216414@fam"}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-lg font-extrabold">
                      {formatCurrency(b.amount, b.currency)}
                    </span>
                    {b.settlementState !== "RECONCILED" && (
                      <Button
                        size="sm"
                        onClick={() => handleReconcile(b.id)}
                        className="gap-1.5 rounded-full"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Reconcile
                      </Button>
                    )}
                  </div>
                </div>
              ))}
              {!filteredBookings.length && (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No matching bookings found.
                </p>
              )}
            </div>
          </Card>
        )}

        {/* HOTELS TAB */}
        {activeTab === "hotels" && (
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <Card className="p-6 xl:col-span-5">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-display text-lg font-bold">
                  <Plus className="h-4 w-4 text-primary" /> Add Verified Hotel
                </h2>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={syncingHotels}
                  onClick={handleSyncCuratedHotels}
                  className="gap-1.5 rounded-full text-xs"
                >
                  <RefreshCw className={`h-3 w-3 ${syncingHotels ? "animate-spin" : ""}`} />
                  Sync Partner Stays
                </Button>
              </div>
              <form onSubmit={handleAddHotel} className="mt-4 space-y-3">
                <Input
                  placeholder="Hotel Name *"
                  value={hotelForm.hotelName}
                  onChange={(e) => setHotelForm({ ...hotelForm, hotelName: e.target.value })}
                  required
                />
                <Input
                  placeholder="City (e.g., Delhi, Goa, Kyoto) *"
                  value={hotelForm.city}
                  onChange={(e) => setHotelForm({ ...hotelForm, city: e.target.value })}
                  required
                />
                <Input
                  placeholder="Street / Neighborhood"
                  value={hotelForm.hotelAddress}
                  onChange={(e) => setHotelForm({ ...hotelForm, hotelAddress: e.target.value })}
                />
                <Input
                  placeholder="Partner UPI ID (optional, e.g., hotel@okaxis for direct fare)"
                  value={hotelForm.partnerUpiId}
                  onChange={(e) => setHotelForm({ ...hotelForm, partnerUpiId: e.target.value })}
                />
                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={hotelForm.currency}
                    onChange={(e) => setHotelForm({ ...hotelForm, currency: e.target.value })}
                    className="rounded-md border bg-background px-2 text-sm"
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.code}
                      </option>
                    ))}
                  </select>
                  <Input
                    type="number"
                    value={hotelForm.pricePerNightNumber}
                    onChange={(e) =>
                      setHotelForm({ ...hotelForm, pricePerNightNumber: e.target.value })
                    }
                    placeholder="Price/Night"
                  />
                  <Input
                    type="number"
                    value={hotelForm.roomsAvailable}
                    onChange={(e) =>
                      setHotelForm({ ...hotelForm, roomsAvailable: e.target.value })
                    }
                    placeholder="Rooms"
                  />
                </div>
                <select
                  value={hotelForm.tier}
                  onChange={(e) => setHotelForm({ ...hotelForm, tier: e.target.value })}
                  className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                >
                  {SelectBudgetOptions.map((t) => (
                    <option key={t.id} value={t.title}>
                      {t.title}
                    </option>
                  ))}
                </select>
                <div className="space-y-2 rounded-2xl border border-dashed bg-background/50 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-muted-foreground">
                      Hotel Photo (Upload from Device or Paste URL)
                    </span>
                    <input
                      ref={hotelFileRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleHotelPhotoUpload}
                      className="hidden"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => hotelFileRef.current?.click()}
                      className="h-8 gap-1.5 rounded-full text-xs"
                    >
                      <ImagePlus className="h-3.5 w-3.5 text-primary" /> Upload from Device
                    </Button>
                  </div>
                  {hotelForm.imageUrl && (
                    <div className="relative h-28 w-full overflow-hidden rounded-xl border">
                      <img
                        src={hotelForm.imageUrl}
                        alt="Hotel preview"
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setHotelForm((prev) => ({ ...prev, imageUrl: "" }))}
                        className="absolute right-2 top-2 rounded-full bg-black/70 px-2 py-0.5 text-[10px] text-white"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                  <Input
                    placeholder="Or paste 4K Image URL (optional)"
                    value={hotelForm.imageUrl.startsWith("data:") ? "" : hotelForm.imageUrl}
                    onChange={(e) => setHotelForm({ ...hotelForm, imageUrl: e.target.value })}
                  />
                </div>
                <Button type="submit" disabled={addingHotel} className="w-full rounded-xl">
                  <Sparkles className="mr-1.5 h-4 w-4" />
                  {addingHotel ? "Publishing..." : "Publish Hotel"}
                </Button>
              </form>
            </Card>

            <div className="space-y-3 xl:col-span-7">
              {hotels.map((h, idx) => (
                <Card key={h.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="flex items-center gap-3">
                    <div className="h-14 w-20 shrink-0 overflow-hidden rounded-xl">
                      <SmartImage
                        query={`${h.hotelName} ${h.city}`}
                        category="hotel"
                        slotIndex={idx}
                        directUrl={h.imageUrl}
                        className="h-full w-full"
                      />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-bold">{h.hotelName}</p>
                        <Badge variant={h.status === "approved" ? "secondary" : "amber"}>
                          {h.status || "approved"}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {h.city} • {h.pricePerNight} • {h.roomsAvailable || 10} rooms
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const next = h.status === "approved" ? "paused" : "approved";
                        updatePartnerHotel(h.id, { status: next });
                        setHotels((prev) =>
                          prev.map((x) => (x.id === h.id ? { ...x, status: next } : x))
                        );
                      }}
                      className="rounded-full text-xs"
                    >
                      {h.status === "approved" ? "Pause" : "Approve"}
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => {
                        deletePartnerHotel(h.id);
                        setHotels((prev) => prev.filter((x) => x.id !== h.id));
                      }}
                      className="rounded-full text-xs"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </Card>
              ))}
              {!hotels.length && (
                <Card className="p-8 text-center text-sm text-muted-foreground">
                  No hotels synced yet. Click &ldquo;Sync Partner Stays&rdquo; or add a hotel on the left.
                </Card>
              )}
            </div>
          </div>
        )}

        {/* TRIPS TAB */}
        {activeTab === "trips" && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {trips.map((t) => (
              <Card key={t.id} className="flex items-center justify-between gap-3 p-4">
                <div>
                  <p className="font-bold">
                    {t.userSelection?.origin ? `${t.userSelection.origin} → ` : ""}
                    {t.userSelection?.location || t.tripData?.location}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {t.userName || t.userEmail} • {t.userSelection?.noOfDays} Days •{" "}
                    {formatCurrency(
                      t.userSelection?.budgetAmount,
                      t.userSelection?.currency
                    )}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => navigate(`/view-trip/${t.id}`)}
                    className="rounded-full text-xs"
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => adminDeleteTrip(t.id)}
                    className="rounded-full text-xs"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}

        {/* REVIEWS TAB */}
        {activeTab === "reviews" && (
          <Card className="p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 font-display text-xl font-bold">
                  <Star className="h-5 w-5 fill-amber-400 text-amber-400" /> Customer Ratings &amp; Social Feedback
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Live reviews submitted from LinkedIn, Instagram, Facebook, WhatsApp &amp; TripGo web visitors.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="font-mono text-xs">
                  Avg {feedbackSummary.averageRating || "—"} ★ ({feedbackReviews.length} reviews)
                </Badge>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => navigate("/feedback")}
                  className="rounded-full text-xs"
                >
                  Open Public Feedback Page →
                </Button>
              </div>
            </div>

            {feedbackReviews.length === 0 ? (
              <div className="rounded-2xl border border-dashed p-8 text-center text-xs text-muted-foreground">
                No customer reviews submitted yet. Share <span className="font-mono font-semibold text-primary">https://trip-go-chi.vercel.app/feedback</span> on LinkedIn, Instagram &amp; WhatsApp to collect ratings!
              </div>
            ) : (
              <div className="space-y-3">
                {feedbackReviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border bg-background/70 p-4"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm">{rev.name}</span>
                        <Badge variant="secondary" className="text-[10px]">
                          {rev.rating} ★ • {rev.category || "Overall"}
                        </Badge>
                        {rev.city && (
                          <span className="text-[11px] text-muted-foreground">{rev.city}</span>
                        )}
                        {rev.testedCity && (
                          <span className="text-[11px] text-primary">Tested: {rev.testedCity}</span>
                        )}
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-foreground">{rev.comment}</p>
                    </div>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => handleDeleteReview(rev.id)}
                      className="rounded-full text-xs"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}

        {/* USERS TAB */}
        {activeTab === "users" && (
          <Card className="p-6">
            <h2 className="mb-4 font-display text-xl font-bold">Registered Accounts</h2>
            <div className="space-y-3">
              {users.map((u) => (
                <div
                  key={u.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3.5"
                >
                  <div>
                    <p className="font-semibold">{u.displayName || u.email}</p>
                    <p className="text-xs text-muted-foreground">
                      {u.email} {u.phone ? `• ${u.phone}` : ""}
                    </p>
                  </div>
                  <select
                    value={u.role === "admin" ? "admin" : "customer"}
                    onChange={(e) => adminUpdateUserRole(u.uid || u.id, e.target.value)}
                    className="rounded-xl border bg-background px-3 py-1.5 text-xs font-semibold"
                  >
                    <option value="customer">Customer</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* SECURITY TAB */}
        {activeTab === "security" && (
          <div className="space-y-6">
            <Card className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="flex items-center gap-2 font-display text-xl font-bold">
                    <Activity className="h-5 w-5 text-primary" /> Live Backend &amp; Partner API Connectors
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Live health &amp; verification across Firebase, Google Maps, AI engines, payments, and messaging.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={connectorState.backendOnline ? "secondary" : "amber"}>
                    {connectorState.backendOnline ? "Backend :8787 ONLINE" : "Backend Offline (Frontend Mode)"}
                  </Badge>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 rounded-xl text-xs"
                    onClick={() => setVaultOpen((v) => !v)}
                  >
                    {vaultOpen ? "Hide Key Vault" : "Add / Update Partner Keys"}
                  </Button>
                </div>
              </div>

              <div className="mt-4 space-y-5">
                <div>
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-emerald-500">
                    Core 100% Free Stack (Active Now — ₹0 Monthly Cost)
                  </p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {[
                      { key: "firebaseDatabase", label: "Firebase Auth & DB", env: "FREE SPARK TIER", testable: false },
                      { key: "googleMapsAndPlaces", label: "Google Maps & Places", env: "FREE CREDIT TIER", testable: true },
                      { key: "multiAiCascade", label: "Multi-AI Concierge", env: "GROQ + OPENROUTER + GEMINI", testable: false },
                      { key: "youpiPgDaemonReachable", label: "YouPI-PG (:6100) + HMAC", env: "100% FREE SELF-HOSTED", testable: false },
                      { key: "gmailSmtp", label: "Gmail Ticket & QR Emailer", env: "100% FREE GMAIL SMTP", testable: true },
                      { key: "railScheduleLookup", label: "Routes & Rail Distance", env: "GOOGLE ROUTES LIVE", testable: false },
                    ].map((c) => {
                      const isConnected = Boolean(connectorState.connectors?.[c.key]);
                      const lastTest = testResults[c.key];
                      return (
                        <div key={c.key} className="flex flex-col justify-between rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-3.5 text-xs">
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold">{c.label}</span>
                              <Badge variant={isConnected ? "secondary" : "outline"} className="text-[10px]">
                                {isConnected ? "CONNECTED" : "OFFLINE"}
                              </Badge>
                            </div>
                            <p className="mt-1.5 font-mono text-[10px] text-muted-foreground">{c.env}</p>
                            {lastTest && (
                              <p className={`mt-1.5 text-[10px] font-medium ${lastTest.ok ? "text-emerald-500" : "text-amber-500"}`}>
                                {lastTest.message}
                              </p>
                            )}
                          </div>
                          {c.testable && connectorState.backendOnline && (
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              disabled={testingKey === c.key}
                              onClick={() => handleRunConnectorTest(c.key)}
                              className="mt-2 h-7 w-full justify-center rounded-lg border text-[10px]"
                            >
                              {testingKey === c.key ? "Testing..." : "Test Live Now"}
                            </Button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Optional Free-Sandbox / Paid B2B Add-Ons (Site Works Cleanly Without These)
                  </p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {[
                      { key: "duffelFlights", label: "Duffel Flights API", env: "FREE SANDBOX AT DUFFEL.COM", testable: true },
                      { key: "liteApiHotels", label: "LiteAPI Hotels", env: "FREE SANDBOX AT LITEAPI.TRAVEL", testable: true },
                      { key: "whatsappCloud", label: "WhatsApp Cloud API", env: "FREE 1,000/MO (META CLOUD)", testable: true },
                      { key: "razorpayRoute", label: "Razorpay Test / Live", env: "FREE TEST MODE AT RAZORPAY", testable: true },
                      { key: "razorpaySplitAccount", label: "Partner Linked Acct", env: "OPTIONAL ROUTE SPLIT", testable: false },
                      { key: "irctcB2bRail", label: "IRCTC B2B Rail", env: "OPTIONAL PAID B2B LICENSE", testable: false },
                    ].map((c) => {
                      const isConnected = Boolean(connectorState.connectors?.[c.key]);
                      const lastTest = testResults[c.key];
                      return (
                        <div key={c.key} className="flex flex-col justify-between rounded-2xl border bg-background/70 p-3.5 text-xs">
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold">{c.label}</span>
                              <Badge variant={isConnected ? "secondary" : "outline"} className="text-[10px]">
                                {isConnected ? "CONNECTED" : "OPTIONAL"}
                              </Badge>
                            </div>
                            <p className="mt-1.5 font-mono text-[10px] text-muted-foreground">{c.env}</p>
                            {lastTest && (
                              <p className={`mt-1.5 text-[10px] font-medium ${lastTest.ok ? "text-emerald-500" : "text-amber-500"}`}>
                                {lastTest.message}
                              </p>
                            )}
                          </div>
                          {c.testable && connectorState.backendOnline && (
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              disabled={testingKey === c.key}
                              onClick={() => handleRunConnectorTest(c.key)}
                              className="mt-2 h-7 w-full justify-center rounded-lg border text-[10px]"
                            >
                              {testingKey === c.key ? "Testing..." : "Test Live Now"}
                            </Button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {vaultOpen && (
                <div className="mt-5 space-y-4 rounded-2xl border border-primary/30 bg-background/90 p-5">
                  <div>
                    <h3 className="font-display text-base font-bold">
                      Admin Partner Key Vault (Auto-Saves &amp; Activates Without Restart)
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Paste any merchant or API credential below. Blank fields remain unchanged.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold">Gmail SMTP User (Email)</label>
                      <Input
                        value={vaultFields.SMTP_USER}
                        onChange={(e) => setVaultFields((p) => ({ ...p, SMTP_USER: e.target.value }))}
                        placeholder="you@gmail.com"
                        className="h-9 rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold">Gmail 16-Char App Password</label>
                      <Input
                        type="password"
                        value={vaultFields.SMTP_PASS}
                        onChange={(e) => setVaultFields((p) => ({ ...p, SMTP_PASS: e.target.value }))}
                        placeholder="xxxx xxxx xxxx xxxx"
                        className="h-9 rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold">Test Email Recipient</label>
                      <Input
                        value={vaultTestEmail}
                        onChange={(e) => setVaultTestEmail(e.target.value)}
                        placeholder="admin@gmail.com"
                        className="h-9 rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold">Razorpay Key ID</label>
                      <Input
                        value={vaultFields.RAZORPAY_KEY_ID}
                        onChange={(e) => setVaultFields((p) => ({ ...p, RAZORPAY_KEY_ID: e.target.value }))}
                        placeholder="rzp_live_..."
                        className="h-9 rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold">Razorpay Key Secret</label>
                      <Input
                        type="password"
                        value={vaultFields.RAZORPAY_KEY_SECRET}
                        onChange={(e) => setVaultFields((p) => ({ ...p, RAZORPAY_KEY_SECRET: e.target.value }))}
                        placeholder="Secret..."
                        className="h-9 rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold">Razorpay Partner Account ID (Split)</label>
                      <Input
                        value={vaultFields.RAZORPAY_PARTNER_ACCOUNT_ID}
                        onChange={(e) => setVaultFields((p) => ({ ...p, RAZORPAY_PARTNER_ACCOUNT_ID: e.target.value }))}
                        placeholder="acc_..."
                        className="h-9 rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold">WhatsApp Cloud Token</label>
                      <Input
                        type="password"
                        value={vaultFields.WHATSAPP_CLOUD_TOKEN}
                        onChange={(e) => setVaultFields((p) => ({ ...p, WHATSAPP_CLOUD_TOKEN: e.target.value }))}
                        placeholder="EAAG..."
                        className="h-9 rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold">WhatsApp Phone Number ID</label>
                      <Input
                        value={vaultFields.WHATSAPP_PHONE_NUMBER_ID}
                        onChange={(e) => setVaultFields((p) => ({ ...p, WHATSAPP_PHONE_NUMBER_ID: e.target.value }))}
                        placeholder="109..."
                        className="h-9 rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold">Duffel Flights Token</label>
                      <Input
                        type="password"
                        value={vaultFields.DUFFEL_ACCESS_TOKEN}
                        onChange={(e) => setVaultFields((p) => ({ ...p, DUFFEL_ACCESS_TOKEN: e.target.value }))}
                        placeholder="duffel_test_..."
                        className="h-9 rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold">LiteAPI Hotels Key</label>
                      <Input
                        type="password"
                        value={vaultFields.LITEAPI_KEY}
                        onChange={(e) => setVaultFields((p) => ({ ...p, LITEAPI_KEY: e.target.value }))}
                        placeholder="sand_..."
                        className="h-9 rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold">IRCTC B2B URL</label>
                      <Input
                        value={vaultFields.IRCTC_B2B_API_URL}
                        onChange={(e) => setVaultFields((p) => ({ ...p, IRCTC_B2B_API_URL: e.target.value }))}
                        placeholder="https://partner.irctc..."
                        className="h-9 rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold">IRCTC B2B API Key</label>
                      <Input
                        type="password"
                        value={vaultFields.IRCTC_B2B_API_KEY}
                        onChange={(e) => setVaultFields((p) => ({ ...p, IRCTC_B2B_API_KEY: e.target.value }))}
                        placeholder="Partner Key..."
                        className="h-9 rounded-xl text-xs"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <Button
                      type="button"
                      disabled={savingVault}
                      onClick={handleSaveConnectorVault}
                      className="rounded-xl px-6 text-xs"
                    >
                      {savingVault ? "Saving & Activating..." : "Save & Activate Keys Now"}
                    </Button>
                  </div>
                </div>
              )}
            </Card>

            <Card className="p-6">
              <h2 className="flex items-center gap-2 font-display text-xl font-bold">
                <ShieldCheck className="h-5 w-5 text-secondary" /> 20-Point Production Security
                Checklist
              </h2>
              <div className="mt-5 grid grid-cols-1 gap-2.5 md:grid-cols-2">
                {SECURITY_20_CHECKS.map((item, idx) => (
                  <div
                    key={item}
                    className="flex items-center gap-3 rounded-xl border bg-background/70 p-3 text-xs"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                    <span className="font-mono text-[11px] font-bold text-primary">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="font-medium">{item}</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
