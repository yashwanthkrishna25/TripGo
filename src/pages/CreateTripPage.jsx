import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { FcGoogle } from "react-icons/fc";
import {
  Bike,
  Bus,
  CalendarDays,
  Car,
  Check,
  Compass,
  Minus,
  Navigation,
  Plane,
  Plus,
  Sparkles,
  TrainFront,
  Utensils,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { LocationAutocomplete } from "@/components/planner/LocationAutocomplete";
import { TripGeneratingLoader } from "@/components/planner/TripGeneratingLoader";
import { Aurora } from "@/components/reactbits/Aurora";
import { SignatureDiscoveryStrip } from "@/components/landing/SignatureDiscoveryStrip";
import {
  CURRENCIES,
  DIETARY_OPTIONS,
  SelectBudgetOptions,
  SelectTravelersList,
  TRAVEL_INTERESTS,
  TRAVEL_PACES,
} from "@/constants/options";
import { useAuth } from "@/context/AuthContext";
import { generateTripPlan } from "@/services/aiService";
import { saveTrip } from "@/services/tripService";
import { detectCurrentLocation } from "@/services/locationService";
import { dispatchTripToWhatsAppAndGmail } from "@/services/notificationService";
import { formatCurrency } from "@/utils/formatters";
import { setPageSeo } from "@/services/feedbackService";

const TRANSPORT_PREFERENCES = [
  { id: "All Modes (AI Best)", label: "All Modes", icon: Compass },
  { id: "Flight", label: "Plane", icon: Plane },
  { id: "Train", label: "Train", icon: TrainFront },
  { id: "Bus", label: "Bus", icon: Bus },
  { id: "Car", label: "Car", icon: Car },
  { id: "Bike", label: "Bike", icon: Bike },
];

export default function CreateTripPage() {
  const { user, signInWithGoogle } = useAuth();
  const navigate = useNavigate();
  const routerLocation = useLocation();
  const prefill = routerLocation.state?.prefill;

  const [formData, setFormData] = useState({
    origin: prefill?.origin || "",
    location: prefill?.location || "",
    noOfDays: prefill?.noOfDays || 4,
    currency: prefill?.currency || user?.preferredCurrency || "INR",
    budgetAmount: prefill?.budgetAmount ?? "",
    budgetTier: "Balanced Comfort",
    preferredTransport: "All Modes (AI Best)",
    traveler: "2 People",
    travelerCount: 2,
    pace: "Balanced",
    interests: ["Culture & Heritage", "Food & Local Dining"],
    dietary: "Any / Local Cuisine",
    customNotes: "",
  });

  const [loading, setLoading] = useState(false);
  const [authDialogOpen, setAuthDialogOpen] = useState(false);
  const [autoSendSummary, setAutoSendSummary] = useState(true);

  useEffect(() => {
    setPageSeo({
      title: "AI Trip Planner — Budget Itinerary, Trains & Hotels | TripGo",
      description:
        "Enter your starting city, destination, days & budget to generate an AI itinerary with flights, trains, buses, hotels & famous local food.",
      path: "/create-trip",
    });
  }, []);

  useEffect(() => {
    if (!prefill?.origin && typeof navigator !== "undefined" && navigator.permissions?.query) {
      navigator.permissions
        .query({ name: "geolocation" })
        .then((res) => {
          if (res.state === "granted") {
            detectCurrentLocation()
              .then((loc) =>
                setFormData((prev) => ({
                  ...prev,
                  origin: prev.origin || loc.label,
                }))
              )
              .catch(() => {});
          }
        })
        .catch(() => {});
    }
  }, [prefill?.origin]);

  useEffect(() => {
    if (prefill) {
      setFormData((prev) => ({
        ...prev,
        origin: prefill.origin || prev.origin,
        location: prefill.location ?? prev.location,
        noOfDays: prefill.noOfDays ?? prev.noOfDays,
        currency: prefill.currency ?? prev.currency,
        budgetAmount:
          prefill.budgetAmount !== undefined && prefill.budgetAmount !== ""
            ? prefill.budgetAmount
            : prev.budgetAmount,
      }));
    }
  }, [prefill]);

  const updateField = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const toggleInterest = (label) => {
    setFormData((prev) => {
      const exists = prev.interests.includes(label);
      const next = exists
        ? prev.interests.filter((item) => item !== label)
        : [...prev.interests, label];
      return { ...prev, interests: next };
    });
  };

  const handleCurrencyChange = (nextCurrency) => {
    setFormData((prev) => ({
      ...prev,
      currency: nextCurrency,
    }));
  };

  const handleTierSelect = (tier) => {
    setFormData((prev) => ({
      ...prev,
      budgetTier: tier.title,
    }));
  };

  const dailyAllowance = useMemo(() => {
    const days = Math.max(1, Number(formData.noOfDays) || 1);
    return Math.round((Number(formData.budgetAmount) || 0) / days);
  }, [formData.budgetAmount, formData.noOfDays]);

  const executeGeneration = async (activeUser) => {
    setLoading(true);
    try {
      const { data: tripData, provider } = await generateTripPlan(formData);
      toast.success(`Real-data itinerary generated via ${provider}!`);

      const tripId = await saveTrip({
        user: activeUser,
        userSelection: formData,
        tripData,
      });

      if (autoSendSummary) {
        const { whatsappUrl, gmailUrl } = await dispatchTripToWhatsAppAndGmail({
          user: activeUser,
          userSelection: formData,
          tripData,
          tripId,
        });
        window.open(whatsappUrl, "_blank", "noopener,noreferrer");
        window.open(gmailUrl, "_blank", "noopener,noreferrer");
        toast.info("Opened WhatsApp & Gmail with your complete trip plan & images!");
      }

      navigate(`/view-trip/${tripId}`);
    } catch (err) {
      console.error("Trip generation failed:", err);
      toast.error(err?.message || "Failed to generate trip. Please retry.");
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateClick = async () => {
    if (!formData.origin?.trim()) {
      toast.error("Please enter your starting location.");
      return;
    }
    if (!formData.location?.trim()) {
      toast.error("Please search and select a destination first.");
      return;
    }
    if (!formData.noOfDays || formData.noOfDays < 1 || formData.noOfDays > 14) {
      toast.error("Trip duration must be between 1 and 14 days.");
      return;
    }
    if (!formData.budgetAmount || Number(formData.budgetAmount) <= 0) {
      toast.error("Please enter a valid positive budget amount.");
      return;
    }

    if (!user) {
      setAuthDialogOpen(true);
      return;
    }

    await executeGeneration(user);
  };

  const handleGoogleAndContinue = async () => {
    try {
      const signedInUser = await signInWithGoogle();
      setAuthDialogOpen(false);
      await executeGeneration(signedInUser);
    } catch (err) {
      toast.error(err?.message || "Google sign-in failed");
    }
  };

  return (
    <div className="relative min-h-screen pb-20">
      <Aurora className="opacity-45" />
      {loading && <TripGeneratingLoader destination={formData.location} />}

      <div className="relative z-10 w-full px-4 pt-8 sm:px-6 lg:px-8">
        <div className="mb-8">
          <Badge className="mb-3">
            <Sparkles className="h-3.5 w-3.5" /> TripGo Real-Data End-to-End Planner
          </Badge>
          <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            Customize Every Detail — AI Analyzes Everything for You
          </h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            Provide your origin, destination, days, transport preference (Plane, Train, Bus, Car,
            Bike), exact budget, and food preferences for 100% real places &amp; real fares.
          </p>
        </div>

        <div className="space-y-8">
          {/* 1. Origin & Destination */}
          <section className="space-y-6 rounded-3xl border bg-card/90 p-6 shadow-sm backdrop-blur-sm sm:p-8">
            <div>
              <h2 className="mb-3 flex items-center gap-2 font-display text-xl font-bold">
                <Navigation className="h-5 w-5 text-secondary" /> 1A. Starting Location (Auto-Suggest or Turn On GPS)
              </h2>
              <LocationAutocomplete
                value={formData.origin}
                onChange={(val) => updateField("origin", val)}
                variant="origin"
                placeholder="Type your starting city or click Locate for live GPS..."
                allowDetectLocation
                showQuickPicks={false}
              />
            </div>

            <div>
              <h2 className="mb-3 flex items-center gap-2 font-display text-xl font-bold">
                <Compass className="h-5 w-5 text-primary" /> 1B. Destination Location
              </h2>
              <LocationAutocomplete
                value={formData.location}
                onChange={(val) => updateField("location", val)}
              />
            </div>
          </section>

          {/* 2. Duration & Preferred Transport */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="rounded-3xl border bg-card/90 p-6 shadow-sm sm:p-8">
              <h2 className="mb-4 flex items-center gap-2 font-display text-xl font-bold">
                <CalendarDays className="h-5 w-5 text-secondary" /> 2. Trip Duration
              </h2>
              <div className="flex items-center gap-4">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="h-11 w-11 rounded-xl"
                  onClick={() =>
                    updateField("noOfDays", Math.max(1, Number(formData.noOfDays) - 1))
                  }
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <div className="flex-1 text-center">
                  <span className="font-display text-3xl font-extrabold text-foreground">
                    {formData.noOfDays}
                  </span>
                  <span className="ml-2 text-sm font-medium text-muted-foreground">
                    {formData.noOfDays === 1 ? "Day" : "Days"}
                  </span>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="h-11 w-11 rounded-xl"
                  onClick={() =>
                    updateField("noOfDays", Math.min(14, Number(formData.noOfDays) + 1))
                  }
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <input
                type="range"
                min={1}
                max={14}
                value={formData.noOfDays}
                onChange={(e) => updateField("noOfDays", Number(e.target.value))}
                className="mt-5 w-full accent-primary"
              />
            </section>

            <section className="rounded-3xl border bg-card/90 p-6 shadow-sm sm:p-8">
              <h2 className="mb-4 font-display text-xl font-bold">
                3. Preferred Transport Mode
              </h2>
              <div className="grid grid-cols-3 gap-2.5">
                {TRANSPORT_PREFERENCES.map((t) => {
                  const Icon = t.icon;
                  const active = formData.preferredTransport === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => updateField("preferredTransport", t.id)}
                      className={`flex flex-col items-center gap-1.5 rounded-2xl border p-3 text-center transition ${
                        active
                          ? "border-primary bg-primary/10 text-primary ring-2 ring-primary/20"
                          : "hover:border-primary/40"
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                      <span className="text-xs font-semibold">{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* 4. Exact Budget */}
          <section className="rounded-3xl border bg-card/90 p-6 shadow-sm sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 font-display text-xl font-bold">
                  <Wallet className="h-5 w-5 text-primary" /> 4. Total End-to-End Budget
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  AI checks real-world fares &amp; warns you transparently if budget is tight.
                </p>
              </div>
              <Badge variant="amber" className="font-mono text-xs">
                ~{formatCurrency(dailyAllowance, formData.currency)} / day
              </Badge>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                  Currency
                </label>
                <select
                  value={formData.currency}
                  onChange={(e) => handleCurrencyChange(e.target.value)}
                  className="h-12 w-full rounded-xl border bg-background px-3 text-sm font-semibold"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                  Total Budget Cap ({formData.currency}) *
                </label>
                <Input
                  type="number"
                  min={1}
                  step={50}
                  value={formData.budgetAmount}
                  onChange={(e) =>
                    updateField("budgetAmount", e.target.value === "" ? "" : Number(e.target.value))
                  }
                  placeholder="Enter your budget amount (e.g., 25000)"
                  className="h-12 rounded-xl font-mono text-lg font-bold placeholder:font-sans placeholder:text-sm"
                />
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {SelectBudgetOptions.map((item) => {
                const Icon = item.icon;
                const active = formData.budgetTier === item.title;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleTierSelect(item)}
                    className={`rounded-2xl border p-4 text-left transition-all ${
                      active
                        ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                        : "hover:border-primary/40 hover:shadow-sm"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                          active ? "bg-primary text-white" : "bg-muted text-foreground"
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      {active && <Check className="h-4 w-4 text-primary" />}
                    </div>
                    <h3 className="mt-3 font-bold">{item.title}</h3>
                    <p className="mt-1 text-xs text-muted-foreground">{item.desc}</p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 5. Travelers & Pace */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <section className="rounded-3xl border bg-card/90 p-6 shadow-sm sm:p-8 lg:col-span-8">
              <h2 className="mb-4 font-display text-xl font-bold">5. Travelers</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {SelectTravelersList.map((item) => {
                  const Icon = item.icon;
                  const active = formData.traveler === item.people;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        updateField("traveler", item.people);
                        updateField("travelerCount", item.count);
                      }}
                      className={`rounded-2xl border p-3.5 text-left transition-all ${
                        active
                          ? "border-secondary bg-secondary/5 ring-2 ring-secondary/20"
                          : "hover:border-secondary/40"
                      }`}
                    >
                      <Icon
                        className={`h-5 w-5 ${active ? "text-secondary" : "text-muted-foreground"}`}
                      />
                      <h3 className="mt-2 text-sm font-bold">{item.title}</h3>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">{item.people}</p>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="rounded-3xl border bg-card/90 p-6 shadow-sm sm:p-8 lg:col-span-4">
              <h2 className="mb-4 font-display text-xl font-bold">6. Daily Pace</h2>
              <div className="space-y-2.5">
                {TRAVEL_PACES.map((pace) => {
                  const Icon = pace.icon;
                  const active = formData.pace === pace.title;
                  return (
                    <button
                      key={pace.id}
                      type="button"
                      onClick={() => updateField("pace", pace.title)}
                      className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition ${
                        active
                          ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                          : "hover:border-primary/40"
                      }`}
                    >
                      <Icon className={`h-4 w-4 ${active ? "text-primary" : "text-muted-foreground"}`} />
                      <div>
                        <p className="text-sm font-semibold">{pace.title}</p>
                        <p className="text-[11px] text-muted-foreground">{pace.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* 7. Interests, Dietary & Custom Notes */}
          <section className="space-y-5 rounded-3xl border bg-card/90 p-6 shadow-sm sm:p-8">
            <h2 className="flex items-center gap-2 font-display text-xl font-bold">
              <Utensils className="h-5 w-5 text-primary" /> 7. Interests, Food &amp; Special
              Requests
            </h2>
            <div className="flex flex-wrap gap-2.5">
              {TRAVEL_INTERESTS.map((interest) => {
                const Icon = interest.icon;
                const active = formData.interests.includes(interest.label);
                return (
                  <button
                    key={interest.id}
                    type="button"
                    onClick={() => toggleInterest(interest.label)}
                    className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition ${
                      active
                        ? "border-primary bg-primary text-primary-foreground shadow-sm"
                        : "bg-background hover:border-primary/40"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {interest.label}
                  </button>
                );
              })}
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Food &amp; Dietary Filter
              </p>
              <div className="flex flex-wrap gap-2">
                {DIETARY_OPTIONS.map((opt) => {
                  const active = formData.dietary === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => updateField("dietary", opt)}
                      className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                        active
                          ? "border-secondary bg-secondary text-white"
                          : "bg-background text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Additional Customer Preferences (Optional)
              </label>
              <Input
                value={formData.customNotes}
                onChange={(e) => updateField("customNotes", e.target.value)}
                placeholder="e.g., Prefer sunrise beaches, wheelchair accessible stays, vegetarian thalis, local bike rental"
                className="h-11 rounded-xl"
              />
            </div>
          </section>

          {/* Submit */}
          <div className="flex flex-col justify-between gap-4 rounded-3xl border bg-card p-6 shadow-md sm:flex-row sm:items-center">
            <div className="space-y-2">
              <p className="font-display text-lg font-bold">
                {formData.origin} → {formData.location || "Select destination"} ({formData.noOfDays}{" "}
                Days)
              </p>
              <p className="text-sm text-muted-foreground">
                Budget: {formatCurrency(formData.budgetAmount, formData.currency)} •{" "}
                {formData.preferredTransport}
              </p>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-secondary">
                <input
                  type="checkbox"
                  checked={autoSendSummary}
                  onChange={(e) => setAutoSendSummary(e.target.checked)}
                  className="h-4 w-4 accent-primary"
                />
                Automatically send full trip plan &amp; image links to my WhatsApp &amp; Gmail
              </label>
            </div>
            <Button
              type="button"
              size="lg"
              disabled={loading}
              onClick={handleGenerateClick}
              className="uiverse-glow-btn h-12 w-full gap-2 rounded-2xl px-8 text-base font-semibold shadow-lg shadow-primary/25 sm:w-auto"
            >
              <Sparkles className="h-4 w-4" />
              Generate Real-Data Trip
            </Button>
          </div>
        </div>
      </div>

      <SignatureDiscoveryStrip />

      <Dialog open={authDialogOpen} onOpenChange={setAuthDialogOpen}>
        <DialogContent className="rounded-3xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-extrabold">
              Sign In to Save &amp; Book Your Trip
            </DialogTitle>
            <DialogDescription>
              Sign in as a Customer to save your itinerary, unlock real bookings, and send tickets
              to WhatsApp &amp; Gmail.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-2 space-y-3">
            <Button
              type="button"
              variant="outline"
              onClick={handleGoogleAndContinue}
              className="h-11 w-full gap-3 rounded-xl font-semibold"
            >
              <FcGoogle className="h-5 w-5" />
              Continue with Google &amp; Generate
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => navigate("/auth", { state: { from: "/create-trip" } })}
              className="h-11 w-full rounded-xl font-semibold"
            >
              Sign In / Sign Up
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
