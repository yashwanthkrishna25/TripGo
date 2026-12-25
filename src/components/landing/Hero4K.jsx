import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  Compass,
  Hotel,
  Landmark,
  Plane,
  Sparkles,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LocationAutocomplete } from "@/components/planner/LocationAutocomplete";
import { SplitText } from "@/components/reactbits/SplitText";
import { ShinyText } from "@/components/reactbits/ShinyText";
import { CountUp } from "@/components/reactbits/CountUp";
import { HERO_4K_SLIDES } from "@/constants/destinations";
import { CURRENCIES } from "@/constants/options";
import { detectCurrentLocation } from "@/services/locationService";

const CATEGORY_RIBBON = [
  { id: "all", label: "All Journeys", icon: Compass, slideIndex: 0 },
  { id: "hotels", label: "Luxury Hotels", icon: Hotel, slideIndex: 3 },
  { id: "landmarks", label: "Famous Places", icon: Landmark, slideIndex: 4 },
  { id: "transit", label: "Planes, Trains & Bikes", icon: Plane, slideIndex: 2 },
  { id: "food", label: "Food & Cafes", icon: UtensilsCrossed, slideIndex: 1 },
];

export function Hero4K({ onOpenChat }) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [activeCategory, setActiveCategory] = useState("all");
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [days, setDays] = useState(4);
  const [budget, setBudget] = useState("");
  const [currency, setCurrency] = useState("INR");
  const navigate = useNavigate();

  // Auto-detect origin if customer already granted browser geolocation permission
  useEffect(() => {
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
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % HERO_4K_SLIDES.length);
    }, 5200);
    return () => clearInterval(timer);
  }, []);

  const handleQuickPlan = (e) => {
    e.preventDefault();
    if (!budget || Number(budget) <= 0) {
      toast.info("Enter your target budget to customize AI recommendations.");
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

  const activeSlide = HERO_4K_SLIDES[slideIdx];

  return (
    <section className="relative flex min-h-[88vh] items-center overflow-x-clip bg-moss-950 text-white">
      {HERO_4K_SLIDES.map((slide, idx) => (
        <img
          key={slide.id}
          src={slide.image}
          alt={slide.title}
          className={`absolute inset-0 h-full w-full object-cover transition-all duration-1000 ${
            idx === slideIdx ? "opacity-100 scale-100" : "opacity-0 scale-105"
          }`}
        />
      ))}

      <div className="absolute inset-0 bg-gradient-to-b from-moss-950/80 via-moss-950/45 to-moss-950/92" />

      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 pb-16 pt-12 sm:px-6 lg:px-8">
        {/* Category Icon Ribbon — horizontal scrollbar cleanly hidden */}
        <div className="no-scrollbar mx-auto mb-8 flex max-w-4xl items-center justify-start gap-2 overflow-x-auto pb-1 sm:justify-center">
          {CATEGORY_RIBBON.map((cat) => {
            const Icon = cat.icon;
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setActiveCategory(cat.id);
                  setSlideIdx(cat.slideIndex);
                }}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold backdrop-blur-md transition ${
                  active
                    ? "border-primary bg-primary text-white shadow-lg shadow-primary/30"
                    : "border-white/20 bg-white/10 text-slate-200 hover:bg-white/20"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Slide-Synced Dynamic Headline & Information */}
        <div key={activeSlide.id} className="mx-auto max-w-5xl text-center">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-semibold backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            <ShinyText className="font-semibold">{activeSlide.badge}</ShinyText>
          </div>

          <h1 className="font-display text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-6xl lg:text-7xl">
            <SplitText text={activeSlide.headline} className="justify-center" delay={35} />{" "}
            <span className="font-serif italic text-primary">{activeSlide.accent}</span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-sm text-slate-200/95 sm:text-lg animate-in fade-in duration-500">
            {activeSlide.subtitle}
          </p>

          {/* Search Pill — z-30 keeps autocomplete dropdown strictly above lower stats cards */}
          <form
            onSubmit={handleQuickPlan}
            className="relative z-30 mx-auto mt-9 grid max-w-6xl grid-cols-1 gap-2.5 rounded-3xl border border-white/25 bg-[#F4EFEA]/95 p-3 text-[#232620] shadow-2xl backdrop-blur-xl lg:grid-cols-[1.35fr_1.35fr_0.75fr_1.5fr_0.95fr]"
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
                placeholder={`Where to? (e.g., ${activeSlide.title.split(",")[0]})`}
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
                aria-label="Trip days"
                className="h-12 rounded-2xl border-0 bg-white/95 pl-9 pr-11 font-mono text-sm font-semibold text-[#232620]"
              />
              <span className="pointer-events-none absolute right-3 text-xs text-muted-foreground">
                days
              </span>
            </div>

            <div className="relative flex items-center gap-1.5">
              <Wallet className="pointer-events-none absolute left-3 h-4 w-4 text-primary" />
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                aria-label="Currency"
                className="h-12 shrink-0 rounded-2xl bg-white/95 pl-8 pr-1 text-xs font-semibold text-[#232620] outline-none"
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
                aria-label="Budget"
                className="h-12 min-w-0 flex-1 rounded-2xl border-0 bg-white/95 font-mono text-sm font-semibold text-[#232620] placeholder:font-sans placeholder:text-xs"
              />
            </div>

            <Button
              type="submit"
              className="uiverse-glow-btn h-12 gap-2 rounded-2xl text-sm font-semibold shadow-lg shadow-primary/25"
            >
              Plan Trip
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <div className="relative z-10 mt-6 flex flex-wrap items-center justify-center gap-2.5 text-xs text-slate-200">
            <span className="font-semibold text-white/80">Instant 1-Click Demo:</span>
            <button
              type="button"
              onClick={() => navigate("/view-trip/demo-goa")}
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/35 bg-emerald-500/20 px-3.5 py-1.5 font-semibold text-emerald-100 backdrop-blur-md transition hover:bg-emerald-500/35"
            >
              Goa · 3D (₹6,500)
            </button>
            <button
              type="button"
              onClick={() => navigate("/view-trip/demo-kerala")}
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/35 bg-amber-500/20 px-3.5 py-1.5 font-semibold text-amber-100 backdrop-blur-md transition hover:bg-amber-500/35"
            >
              Kerala · 4D (₹14,000)
            </button>
            <button
              type="button"
              onClick={() => navigate("/view-trip/demo-kyoto")}
              className="inline-flex items-center gap-1.5 rounded-full border border-primary/45 bg-primary/25 px-3.5 py-1.5 font-semibold text-white backdrop-blur-md transition hover:bg-primary/40"
            >
              Kyoto · 4D (₹68,000)
            </button>
          </div>

          <div className="relative z-10 mt-4 flex flex-wrap items-center justify-center gap-4 text-xs text-slate-200">
            <button
              type="button"
              onClick={onOpenChat}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-2 font-medium text-white transition hover:bg-white/20"
            >
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              Open TripGo Genius (Vision &amp; Chat)
            </button>
            <div className="inline-flex items-center gap-2 rounded-full bg-black/40 px-4 py-2 backdrop-blur-sm">
              <Compass className="h-3.5 w-3.5 text-primary" />
              <span>{activeSlide.title}</span>
              <div className="ml-1 flex gap-1">
                {HERO_4K_SLIDES.map((s, i) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={`Slide ${i + 1}`}
                    onClick={() => setSlideIdx(i)}
                    className={`h-1.5 rounded-full transition-all ${
                      i === slideIdx ? "w-5 bg-primary" : "w-1.5 bg-white/40"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 mx-auto mt-12 grid max-w-3xl grid-cols-3 gap-4 rounded-2xl border border-white/15 bg-white/10 p-5 text-center backdrop-blur-md">
          <div>
            <p className="font-display text-2xl font-extrabold sm:text-3xl">
              <CountUp to={190} suffix="+" />
            </p>
            <p className="mt-1 text-xs text-slate-300">Countries &amp; Real Places</p>
          </div>
          <div className="border-x border-white/15">
            <p className="font-display text-2xl font-extrabold text-primary sm:text-3xl">
              <CountUp to={5} suffix=" Modes" />
            </p>
            <p className="mt-1 text-xs text-slate-300">Plane · Train · Bus · Car · Bike</p>
          </div>
          <div>
            <p className="font-display text-2xl font-extrabold text-teal-300 sm:text-3xl">
              <CountUp to={100} suffix="%" />
            </p>
            <p className="mt-1 text-xs text-slate-300">Real-Time Budget Precision</p>
          </div>
        </div>
      </div>
    </section>
  );
}
