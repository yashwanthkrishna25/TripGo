import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  CalendarDays,
  CreditCard,
  FolderHeart,
  Heart,
  Mail,
  MapPin,
  MessageCircle,
  Plus,
  Search,
  Trash2,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Tabs } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { SmartImage } from "@/components/ui/smart-image";
import { SignatureDiscoveryStrip } from "@/components/landing/SignatureDiscoveryStrip";
import { useAuth } from "@/context/AuthContext";
import { deleteTripById, getUserTrips, toggleTripFavorite } from "@/services/tripService";
import {
  buildGmailDispatchUrl,
  buildWhatsAppDispatchUrl,
  getCustomerBookings,
} from "@/services/bookingService";
import { formatCurrency } from "@/utils/formatters";

export default function MyTripsPage() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const tab = searchParams.get("tab") === "bookings" ? "bookings" : "trips";
  const setTab = (next) => setSearchParams({ tab: next });
  const [trips, setTrips] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }

    let mounted = true;
    const loadData = () => {
      Promise.all([getUserTrips(user), getCustomerBookings(user)])
        .then(([tripList, bookingList]) => {
          if (mounted) {
            setTrips(tripList);
            setBookings(bookingList);
          }
        })
        .catch(() => toast.error("Failed to load your saved trips"))
        .finally(() => {
          if (mounted) setLoading(false);
        });
    };

    setLoading(true);
    loadData();
    window.addEventListener("tripgo-booking-updated", loadData);

    return () => {
      mounted = false;
      window.removeEventListener("tripgo-booking-updated", loadData);
    };
  }, [user, authLoading]);

  const filtered = useMemo(() => {
    return trips.filter((t) => {
      const loc = (t.userSelection?.location || t.tripData?.location || "").toLowerCase();
      const matchesSearch = !search.trim() || loc.includes(search.toLowerCase());
      const matchesFav = !onlyFavorites || t.isFavorite;
      return matchesSearch && matchesFav;
    });
  }, [trips, search, onlyFavorites]);

  const handleDelete = async (e, tripId) => {
    e.stopPropagation();
    try {
      await deleteTripById(tripId);
      setTrips((prev) => prev.filter((t) => t.id !== tripId));
      toast.success("Trip deleted");
    } catch {
      toast.error("Could not delete trip");
    }
  };

  const handleToggleFav = async (e, trip) => {
    e.stopPropagation();
    try {
      const next = await toggleTripFavorite(trip.id, trip.isFavorite);
      setTrips((prev) =>
        prev.map((t) => (t.id === trip.id ? { ...t, isFavorite: next } : t))
      );
    } catch {
      toast.error("Could not update favorite");
    }
  };

  if (!authLoading && !user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <FolderHeart className="h-7 w-7" />
        </div>
        <h1 className="mt-5 font-display text-3xl font-extrabold">
          Sign In to View Trips &amp; Bookings
        </h1>
        <p className="mt-2 text-muted-foreground">
          Your AI itineraries, hotel reservations, and payment receipts sync securely across
          devices.
        </p>
        <Button
          onClick={() => navigate("/auth", { state: { from: "/my-trips" } })}
          className="mt-6 rounded-full px-8"
        >
          Sign In / Create Account
        </Button>
      </div>
    );
  }

  return (
    <div className="w-full px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight">
            My Trips &amp; Bookings
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Revisit your AI-generated itineraries and verified payment receipts.
          </p>
        </div>
        <Button
          onClick={() => navigate("/create-trip")}
          className="uiverse-glow-btn gap-2 rounded-full px-6 shadow-md shadow-primary/20"
        >
          <Plus className="h-4 w-4" /> Plan New Trip
        </Button>
      </div>

      <div className="no-scrollbar mt-6 overflow-x-auto pb-1">
        <Tabs
          activeTab={tab}
          onChange={setTab}
          tabs={[
            { id: "trips", label: "Saved AI Trips", icon: FolderHeart, count: trips.length },
            { id: "bookings", label: "Bookings & Receipts", icon: CreditCard, count: bookings.length },
          ]}
        />
      </div>

      {tab === "trips" ? (
        <>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search your destinations..."
                className="rounded-full pl-10"
              />
            </div>
            <Button
              type="button"
              variant={onlyFavorites ? "default" : "outline"}
              onClick={() => setOnlyFavorites((p) => !p)}
              className="gap-2 rounded-full"
            >
              <Heart className={`h-4 w-4 ${onlyFavorites ? "fill-white" : ""}`} />
              Favorites Only
            </Button>
          </div>

          {loading ? (
            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <Skeleton key={n} className="h-72 rounded-3xl" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="mt-12 rounded-3xl border border-dashed p-14 text-center">
              <MapPin className="mx-auto h-10 w-10 text-muted-foreground" />
              <h3 className="mt-4 font-display text-xl font-bold">No trips found yet</h3>
              <Button onClick={() => navigate("/create-trip")} className="mt-5 rounded-full">
                Plan Your First Trip
              </Button>
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((trip) => {
                const sel = trip.userSelection || {};
                const loc = sel.location || trip.tripData?.location || "Destination";
                const currency = sel.currency || trip.tripData?.budgetBreakdown?.currency || "USD";
                const budget = sel.budgetAmount || trip.tripData?.budgetBreakdown?.targetBudget;

                return (
                  <Card
                    key={trip.id}
                    onClick={() => navigate(`/view-trip/${trip.id}`)}
                    className="group cursor-pointer overflow-hidden hover:-translate-y-1 hover:shadow-xl"
                  >
                    <div className="relative h-48 w-full">
                      <SmartImage
                        query={loc}
                        category="destination"
                        alt={loc}
                        className="h-full w-full"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
                      <div className="absolute right-3 top-3 flex gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => handleToggleFav(e, trip)}
                          aria-label="Favorite trip"
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow transition hover:scale-105"
                        >
                          <Heart
                            className={`h-4 w-4 ${
                              trip.isFavorite ? "fill-rose-500 text-rose-500" : ""
                            }`}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleDelete(e, trip.id)}
                          aria-label="Delete trip"
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow transition hover:bg-rose-500 hover:text-white"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="absolute bottom-3 left-4 right-4 text-white">
                        <h3 className="truncate font-display text-xl font-bold">{loc}</h3>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 p-4">
                      <Badge variant="outline" className="gap-1">
                        <CalendarDays className="h-3.5 w-3.5 text-primary" />
                        {sel.noOfDays || trip.tripData?.itinerary?.length || 3} Days
                      </Badge>
                      <Badge variant="amber" className="gap-1 font-mono">
                        <Wallet className="h-3.5 w-3.5" />
                        {formatCurrency(budget, currency)}
                      </Badge>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      ) : (
        <div className="mt-8 space-y-4">
          {bookings.map((b) => (
            <Card key={b.id} className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  {b.pnr && <Badge className="font-mono text-xs">PNR {b.pnr}</Badge>}
                  <span className="font-mono text-xs font-bold text-primary">{b.orderId}</span>
                  <Badge variant={b.settlementState === "RECONCILED" ? "secondary" : "amber"}>
                    {b.settlementState}
                  </Badge>
                  <Badge variant="outline">{b.method}</Badge>
                </div>
                <h3 className="font-display text-lg font-bold">{b.itemTitle}</h3>
                <p className="text-xs text-muted-foreground">
                  {b.destination}
                  {b.travelDate ? ` • Date: ${b.travelDate}` : ""}
                  {b.seatPreference ? ` • ${b.seatPreference}` : ""}
                  {b.utr ? ` • UTR ${b.utr}` : ""}
                </p>
              </div>
              <div className="flex flex-col items-end gap-2">
                <div className="text-right">
                  <p className="font-mono text-xl font-extrabold">
                    {formatCurrency(b.amount, b.currency)}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {b.discountAmount > 0
                      ? `Saved ${formatCurrency(b.discountAmount, b.currency)} (${b.promoCode})`
                      : b.event}
                  </p>
                </div>
                <div className="flex gap-2">
                  <a
                    href={buildWhatsAppDispatchUrl(b.customerPhone, b)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Button size="sm" variant="outline" className="gap-1 rounded-full text-xs text-emerald-600">
                      <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                    </Button>
                  </a>
                  <a
                    href={buildGmailDispatchUrl(b.customerEmail, b)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Button size="sm" variant="outline" className="gap-1 rounded-full text-xs text-primary">
                      <Mail className="h-3.5 w-3.5" /> Gmail
                    </Button>
                  </a>
                </div>
              </div>
            </Card>
          ))}
          {!bookings.length && (
            <div className="rounded-3xl border border-dashed p-12 text-center text-sm text-muted-foreground">
              No bookings yet. Open any trip or featured hotel to complete an in-app booking!
            </div>
          )}
        </div>
      )}

      <SignatureDiscoveryStrip />
    </div>
  );
}
