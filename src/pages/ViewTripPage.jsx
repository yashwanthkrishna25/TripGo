import { useEffect, useState } from "react";
import { useNavigate, useOutletContext, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  CheckSquare,
  CreditCard,
  Hotel,
  MapPin,
  PieChart,
  Plane,
  UtensilsCrossed,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs } from "@/components/ui/tabs";
import { TripHeader } from "@/components/trip/TripHeader";
import { TransportSection } from "@/components/trip/TransportSection";
import { BudgetBreakdown } from "@/components/trip/BudgetBreakdown";
import { HotelsSection } from "@/components/trip/HotelsSection";
import { RestaurantsSection } from "@/components/trip/RestaurantsSection";
import { ItineraryTimeline } from "@/components/trip/ItineraryTimeline";
import { TripMap } from "@/components/trip/TripMap";
import { PackingChecklist } from "@/components/trip/PackingChecklist";
import { PaymentModal } from "@/components/checkout/PaymentModal";
import { getTripById, toggleTripFavorite, updateTripData } from "@/services/tripService";
import { setPageSeo } from "@/services/feedbackService";
import { getCustomerBookings } from "@/services/bookingService";
import { useAuth } from "@/context/AuthContext";
import { formatCurrency } from "@/utils/formatters";

export default function ViewTripPage() {
  const { tripId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { openChat, setActiveTripContext } = useOutletContext() || {};

  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("itinerary");
  const [fullCheckoutOpen, setFullCheckoutOpen] = useState(false);
  const [bookedSpent, setBookedSpent] = useState(0);

  useEffect(() => {
    const computeSpent = async () => {
      if (!user || !tripId) return;
      const list = await getCustomerBookings(user);
      const total = list
        .filter((b) => b.tripId === tripId)
        .reduce(
          (sum, b) =>
            sum + (Number(b.totalTripBudgetImpact ?? b.baseAmount ?? b.amount) || 0),
          0
        );
      setBookedSpent(total);
    };

    computeSpent();
    const handler = () => computeSpent();
    window.addEventListener("tripgo-booking-updated", handler);
    return () => window.removeEventListener("tripgo-booking-updated", handler);
  }, [user, tripId]);

  useEffect(() => {
    let mounted = true;
    async function fetchTrip() {
      setLoading(true);
      try {
        const data = await getTripById(tripId);
        if (!mounted) return;
        if (!data) {
          toast.error("Trip not found");
          setTrip(null);
        } else {
          setTrip(data);
          setActiveTripContext?.(data);
          const loc = data.userSelection?.location || data.tripData?.location || "Trip Plan";
          setPageSeo({
            title: `${loc} ${data.userSelection?.noOfDays || ""}-Day Itinerary | TripGo`,
            description:
              data.tripData?.summary ||
              `Explore ${loc} budget itinerary, trains, flights, hotels & famous local food on TripGo.`,
            path: `/view-trip/${tripId}`,
          });
        }
      } catch (err) {
        console.error(err);
        toast.error("Failed to load trip");
      } finally {
        if (mounted) setLoading(false);
      }
    }

    if (tripId) fetchTrip();
    return () => {
      mounted = false;
      setActiveTripContext?.(null);
    };
  }, [tripId, setActiveTripContext]);

  const handleToggleFavorite = async () => {
    if (!trip) return;
    try {
      const next = await toggleTripFavorite(trip.id, trip.isFavorite);
      setTrip((prev) => ({ ...prev, isFavorite: next }));
      toast.success(next ? "Added to Favorites" : "Removed from Favorites");
    } catch {
      toast.error("Sign in as the trip owner to favorite this trip");
    }
  };

  const handleSmartDaySwapUpdate = async (dayNum, nextPlaces, nextTheme) => {
    if (!trip?.tripData) return;
    const updatedItinerary = (trip.tripData.itinerary || []).map((d) =>
      d.day === dayNum ? { ...d, theme: nextTheme, places: nextPlaces } : d
    );
    const nextTripData = { ...trip.tripData, itinerary: updatedItinerary };
    setTrip((prev) => ({ ...prev, tripData: nextTripData }));
    try {
      await updateTripData(trip.id, nextTripData);
    } catch {
      // UI updated cleanly even if visitor is viewing a shared QR link
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
        <Skeleton className="h-80 w-full rounded-3xl" />
        <Skeleton className="h-96 w-full rounded-3xl" />
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h2 className="font-display text-2xl font-bold">Trip Not Found</h2>
        <Button onClick={() => navigate("/create-trip")} className="mt-6 rounded-full">
          Plan a New Trip
        </Button>
      </div>
    );
  }

  const currency =
    trip.userSelection?.currency || trip.tripData?.budgetBreakdown?.currency || "USD";
  const packageTotal =
    Number(trip.tripData?.budgetBreakdown?.totalEstimated) ||
    Number(trip.userSelection?.budgetAmount) ||
    1500;

  const tabs = [
    {
      id: "itinerary",
      label: "Itinerary",
      icon: Calendar,
      count: trip.tripData?.itinerary?.length || 0,
    },
    {
      id: "transport",
      label: "Transit (Air/Rail/Bus/Car)",
      icon: Plane,
      count: trip.tripData?.transportOptions?.length || 0,
    },
    {
      id: "hotels",
      label: "Hotels",
      icon: Hotel,
      count: trip.tripData?.hotels?.length || 0,
    },
    {
      id: "restaurants",
      label: "Food & Dining",
      icon: UtensilsCrossed,
      count: trip.tripData?.restaurants?.length || 0,
    },
    { id: "budget", label: "Budget & Info", icon: PieChart },
    { id: "map", label: "Map View", icon: MapPin },
    { id: "packing", label: "Packing", icon: CheckSquare },
  ];

  return (
    <div className="w-full space-y-8 px-4 py-6 sm:px-6 lg:px-8">
      {trip.isDemo && (
        <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/30 bg-primary/10 px-4 py-3 text-xs">
          <div>
            <span className="font-bold text-primary">Instant Live Demo Trip</span>
            <span className="ml-2 text-muted-foreground">
              Explore real places, map pins, trains/flights/buses &amp; hotels — or customize this for your exact dates &amp; budget.
            </span>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={() =>
              navigate("/create-trip", {
                state: {
                  prefill: {
                    origin: trip.userSelection?.origin || "",
                    location: trip.userSelection?.location || "",
                    noOfDays: trip.userSelection?.noOfDays || 3,
                    budgetAmount: trip.userSelection?.budgetAmount || "",
                    currency: trip.userSelection?.currency || "INR",
                  },
                },
              })
            }
            className="rounded-full text-xs"
          >
            Customize This Trip →
          </Button>
        </div>
      )}

      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Button
          type="button"
          variant="ghost"
          onClick={() => navigate(user ? "/my-trips" : "/")}
          className="gap-1.5 rounded-full"
        >
          <ArrowLeft className="h-4 w-4" /> {user ? "My Trips" : "Back to Home"}
        </Button>

        <Button
          type="button"
          onClick={() => setFullCheckoutOpen(true)}
          className="uiverse-glow-btn gap-2 rounded-full px-6 shadow-md shadow-primary/25"
        >
          <CreditCard className="h-4 w-4" />
          Book Complete Trip ({formatCurrency(packageTotal, currency)})
        </Button>
      </div>

      <TripHeader
        trip={trip}
        isFavorite={trip.isFavorite}
        onToggleFavorite={handleToggleFavorite}
        onOpenChat={openChat}
        bookedSpent={bookedSpent}
      />

      <div className="no-print no-scrollbar flex justify-start overflow-x-auto pb-1">
        <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />
      </div>

      <div>
        {activeTab === "itinerary" && (
          <ItineraryTimeline
            trip={trip}
            onAskAI={() => openChat?.()}
            onUpdateTrip={handleSmartDaySwapUpdate}
          />
        )}
        {activeTab === "transport" && <TransportSection trip={trip} />}
        {activeTab === "hotels" && <HotelsSection trip={trip} />}
        {activeTab === "restaurants" && <RestaurantsSection trip={trip} />}
        {activeTab === "budget" && <BudgetBreakdown trip={trip} />}
        {activeTab === "map" && <TripMap trip={trip} />}
        {activeTab === "packing" && <PackingChecklist trip={trip} />}
      </div>

      <PaymentModal
        open={fullCheckoutOpen}
        onOpenChange={setFullCheckoutOpen}
        bookingType="full_trip"
        itemTitle={`Complete ${trip.userSelection?.noOfDays || 3}-Day Package: ${
          trip.userSelection?.location || trip.tripData?.location
        }`}
        destination={trip.userSelection?.location || trip.tripData?.location}
        tripId={trip.id}
        tripData={trip.tripData}
        tripBudget={trip.userSelection?.budgetAmount || 0}
        amount={packageTotal}
        currency={currency}
        guests={trip.userSelection?.travelerCount || 2}
      />
    </div>
  );
}
