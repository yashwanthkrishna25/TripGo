import { useEffect, useState } from "react";
import { useLocation, useNavigate, useOutletContext } from "react-router-dom";
import {
  ArrowRight,
  Bot,
  CalendarDays,
  Compass,
  FolderHeart,
  Plus,
  Sparkles,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { Hero4K } from "@/components/landing/Hero4K";
import { BentoDestinations } from "@/components/landing/BentoDestinations";
import { OffersShowcase, OffersWelcomePopup } from "@/components/landing/OffersBanner";
import { SignatureDiscoveryStrip } from "@/components/landing/SignatureDiscoveryStrip";
import { FeaturesSection } from "@/components/landing/FeaturesSection";
import { CustomerReviewsStrip } from "@/components/landing/CustomerReviewsStrip";
import { Footer } from "@/components/layout/Footer";
import { LocationAutocomplete } from "@/components/planner/LocationAutocomplete";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { SmartImage } from "@/components/ui/smart-image";
import { useAuth } from "@/context/AuthContext";
import { getUserTrips } from "@/services/tripService";
import { detectCurrentLocation } from "@/services/locationService";
import { CURRENCIES } from "@/constants/options";
import { formatCurrency } from "@/utils/formatters";
import { setPageSeo } from "@/services/feedbackService";

function SignedInCustomerHome({ user, onOpenChat }) {
  const navigate = useNavigate();
  const [recentTrips, setRecentTrips] = useState([]);
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [days, setDays] = useState(4);
  const [budget, setBudget] = useState("");
  const [currency, setCurrency] = useState(user?.preferredCurrency || "INR");

  useEffect(() => {
    if (user) {
      getUserTrips(user).then((list) => setRecentTrips(list.slice(0, 3)));
    }
    if (window.location.hash === "#explore") {
      setTimeout(() => {
        document.getElementById("explore")?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    } else if (window.location.hash === "#offers") {
      setTimeout(() => {
        document.getElementById("offers")?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    }
    if (typeof navigator !== "undefined" && navigator.permissions?.query) {
      navigator.permissions
        .query({ name: "geolocation" })
        .then((res) => {
          if (res.state === "granted") {
            detectCurrentLocation()
              .then((loc) => setOrigin((prev) => prev || loc.label))
              .catch(() => {});
          }
        })
        .catch(() => {});
    }
  }, [user]);

  const handleQuickPlan = (e) => {
    e.preventDefault();
    if (!budget || Number(budget) <= 0) {
      toast.info("Enter your target budget to customize AI suggestions.");
    }
    navigate("/create-trip", {
      state: {
        prefill: {
          origin: origin.trim(),
          location: destination.trim(),
          noOfDays: Number(days) || 4,
          budgetAmount: budget ? Number(budget) : "",
          currency,
        },
      },
    });
  };

  return (
    <div className="w-full space-y-8 px-4 py-6 sm:px-6 lg:px-8">
      {/* Direct Customer Home Banner */}
      <div className="rounded-3xl bg-[#232620] p-6 text-[#F4EFEA] shadow-xl sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Badge className="mb-2 bg-[#F25C6E] text-white">
              Welcome back, {user.name}
            </Badge>
            <h1 className="font-display text-2xl font-extrabold sm:text-3xl">
              Where Should TripGo Plan Your Next Journey?
            </h1>
            <p className="mt-1 text-xs text-[#F4EFEA]/75 sm:text-sm">
              Turn on location or search any starting city, enter destination, days &amp; your own
              budget — AI plans end-to-end transit, stays &amp; food.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={onOpenChat}
            className="gap-2 rounded-full border-white/25 bg-white/10 text-white hover:bg-white/20"
          >
            <Bot className="h-4 w-4 text-[#F25C6E]" /> TripGo Genius
          </Button>
        </div>

        <form
          onSubmit={handleQuickPlan}
          className="relative z-30 mt-6 grid grid-cols-1 gap-2.5 rounded-2xl bg-[#F4EFEA] p-2.5 text-[#232620] md:grid-cols-[1.3fr_1.3fr_0.75fr_1.45fr_0.9fr]"
        >
          <div className="flex items-center">
            <LocationAutocomplete
              value={origin}
              onChange={setOrigin}
              variant="origin"
              placeholder="From city or Locate"
              allowDetectLocation
              showQuickPicks={false}
              compact
            />
          </div>
          <div className="flex items-center">
            <LocationAutocomplete
              value={destination}
              onChange={setDestination}
              variant="destination"
              placeholder="Where to? (e.g. Goa, Tokyo)"
              showQuickPicks={false}
              compact
            />
          </div>
          <div className="relative flex items-center">
            <CalendarDays className="pointer-events-none absolute left-3 h-4 w-4 text-secondary" />
            <Input
              type="number"
              min={1}
              max={14}
              value={days}
              onChange={(e) => setDays(e.target.value)}
              className="h-12 rounded-2xl border-0 bg-white pl-9 pr-11 font-mono text-sm font-bold"
            />
            <span className="pointer-events-none absolute right-3 text-xs text-muted-foreground">
              days
            </span>
          </div>
          <div className="relative flex items-center gap-1">
            <Wallet className="pointer-events-none absolute left-2.5 h-4 w-4 text-primary" />
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              aria-label="Currency"
              className="h-12 shrink-0 rounded-2xl bg-white pl-7 pr-1 text-xs font-bold outline-none"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code}
                </option>
              ))}
            </select>
            <Input
              type="number"
              min={1}
              step={50}
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              placeholder="Enter budget"
              className="h-12 min-w-0 flex-1 rounded-2xl border-0 bg-white font-mono text-sm font-bold placeholder:font-sans placeholder:text-xs"
            />
          </div>
          <Button type="submit" className="uiverse-glow-btn h-12 gap-1.5 rounded-2xl">
            Plan <ArrowRight className="h-4 w-4" />
          </Button>
        </form>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-[#F4EFEA]/75">Instant 1-Click Previews:</span>
          <button
            type="button"
            onClick={() => navigate("/view-trip/demo-goa")}
            className="rounded-full border border-white/20 bg-white/10 px-3 py-1 font-semibold text-white transition hover:bg-white/20"
          >
            Goa · 3D (₹6,500)
          </button>
          <button
            type="button"
            onClick={() => navigate("/view-trip/demo-kerala")}
            className="rounded-full border border-white/20 bg-white/10 px-3 py-1 font-semibold text-white transition hover:bg-white/20"
          >
            Kerala · 4D (₹14,000)
          </button>
          <button
            type="button"
            onClick={() => navigate("/view-trip/demo-kyoto")}
            className="rounded-full border border-white/20 bg-white/10 px-3 py-1 font-semibold text-white transition hover:bg-white/20"
          >
            Kyoto · 4D (₹68,000)
          </button>
        </div>
      </div>

      {/* Recent Saved Trips */}
      {recentTrips.length > 0 && (
        <div>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-xl font-bold">
              <FolderHeart className="h-5 w-5 text-primary" /> Your Recent Trips
            </h2>
            <Button variant="ghost" size="sm" onClick={() => navigate("/my-trips")}>
              View All →
            </Button>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            {recentTrips.map((t, idx) => {
              const loc = t.userSelection?.location || t.tripData?.location;
              return (
                <Card
                  key={t.id}
                  onClick={() => navigate(`/view-trip/${t.id}`)}
                  className="cursor-pointer overflow-hidden hover:-translate-y-0.5 hover:shadow-lg"
                >
                  <div className="h-36 w-full">
                    <SmartImage query={loc} category="destination" slotIndex={idx} className="h-full w-full" />
                  </div>
                  <div className="p-4">
                    <h3 className="truncate font-display text-base font-bold">{loc}</h3>
                    <p className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                      <span>{t.userSelection?.noOfDays} Days</span>•
                      <span className="font-mono">
                        {formatCurrency(t.userSelection?.budgetAmount, t.userSelection?.currency)}
                      </span>
                    </p>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* Curated Destinations & Signature Food/Hotels/Restaurants */}
      <OffersShowcase />
      <div id="explore">
        <SignatureDiscoveryStrip />
        <BentoDestinations />
      </div>
      <CustomerReviewsStrip />

      <div className="flex justify-center pb-8">
        <Button
          size="lg"
          onClick={() => navigate("/create-trip")}
          className="uiverse-glow-btn gap-2 rounded-full px-8"
        >
          <Plus className="h-4 w-4" /> Open Full AI Trip Builder
        </Button>
      </div>
    </div>
  );
}

export default function HomePage() {
  const { user, loading } = useAuth();
  const { openChat } = useOutletContext() || {};
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setPageSeo({
      title: "TripGo — Free AI Trip Planner, Hotels & Travel Booking",
      description:
        "Plan any trip on your exact budget with TripGo AI. Explore live Google Maps places, famous food, hotels & book flights, trains, buses & rides.",
      path: "/",
    });
  }, []);

  useEffect(() => {
    if (location.hash === "#explore") {
      setTimeout(() => {
        document.getElementById("explore")?.scrollIntoView({ behavior: "smooth" });
      }, 80);
    } else if (location.hash === "#offers") {
      setTimeout(() => {
        document.getElementById("offers")?.scrollIntoView({ behavior: "smooth" });
      }, 80);
    }
  }, [location.hash]);

  if (!loading && user) {
    return <SignedInCustomerHome user={user} onOpenChat={openChat} />;
  }

  return (
    <div>
      <OffersWelcomePopup />
      <Hero4K onOpenChat={openChat} />
      <OffersShowcase />
      <div id="explore">
        <SignatureDiscoveryStrip />
        <BentoDestinations />
      </div>
      <FeaturesSection />
      <CustomerReviewsStrip />

      {/* Landing Bottom CTA */}
      <section className="mx-auto mb-20 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-[#232620] px-6 py-14 text-center text-[#F4EFEA] shadow-2xl sm:px-12">
          <img
            src="https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=2400&q=85"
            alt="Tropical shoreline"
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover opacity-30"
          />
          <div className="relative z-10 mx-auto max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1 text-xs font-semibold backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-[#F25C6E]" /> Ready in Seconds
            </span>
            <h2 className="mt-4 font-display text-3xl font-extrabold sm:text-4xl">
              Your Next Unforgettable Trip Starts With TripGo.
            </h2>
            <p className="mt-3 text-sm text-[#F4EFEA]/85 sm:text-base">
              Real places, real market prices, multimodal transit comparison, and instant WhatsApp
              &amp; Gmail ticket delivery.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Button
                size="lg"
                onClick={() => navigate("/create-trip")}
                className="uiverse-glow-btn gap-2 rounded-full px-8 shadow-lg shadow-primary/30"
              >
                <Compass className="h-4 w-4" /> Start Planning Free <ArrowRight className="h-4 w-4" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={openChat}
                className="rounded-full border-white/30 bg-white/10 text-white hover:bg-white/20"
              >
                Open TripGo Genius
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer ONLY on Landing Page */}
      <Footer />
    </div>
  );
}
