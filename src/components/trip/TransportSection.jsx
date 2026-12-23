import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeftRight,
  Bike,
  Bus,
  CalendarDays,
  Car,
  Clock,
  Leaf,
  Navigation,
  Plane,
  ShieldCheck,
  Sparkles,
  TrainFront,
  Users,
  Zap,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PaymentModal } from "@/components/checkout/PaymentModal";
import { CarrierSeatMapModal } from "@/components/trip/CarrierSeatMapModal";
import {
  estimateLocalRides,
  searchLiveBuses,
  searchLiveFlights,
  searchLiveTrains,
} from "@/services/apiClient";
import { formatCurrency } from "@/utils/formatters";

function defaultTomorrow() {
  return new Date(Date.now() + 86400000).toISOString().slice(0, 10);
}

function build7DayRibbon(baseDateStr, baseFare = 4500) {
  const start = new Date(baseDateStr || Date.now());
  const mults = [1.0, 0.94, 0.88, 0.96, 1.08, 1.15, 0.92];
  return mults.map((m, i) => {
    const dt = new Date(start.getTime() + i * 86400000);
    return {
      iso: dt.toISOString().slice(0, 10),
      label: dt.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }),
      fare: Math.round(baseFare * m),
      cheapest: m === 0.88,
    };
  });
}

export function TransportSection({ trip }) {
  const options = trip?.tripData?.transportOptions || [];
  const defaultOrigin = trip?.userSelection?.origin || trip?.tripData?.origin || "Bengaluru";
  const defaultDest = trip?.userSelection?.location || trip?.tripData?.location || "Goa";
  const currency = trip?.userSelection?.currency || trip?.tripData?.budgetBreakdown?.currency || "INR";
  const guests = Math.max(1, Number(trip?.userSelection?.travelerCount) || 1);

  const [subMode, setSubMode] = useState("all"); // all | train | bus | flight | ride
  const [fromCity, setFromCity] = useState(defaultOrigin);
  const [toCity, setToCity] = useState(defaultDest);
  const [travelDate, setTravelDate] = useState(defaultTomorrow);
  const [splitByGroup, setSplitByGroup] = useState(false);

  // Train state (IRCTC-style in-app)
  const [trainQuota, setTrainQuota] = useState("GENERAL");
  const [trainTimeFilter, setTrainTimeFilter] = useState("all");
  const [trainBerthPref, setTrainBerthPref] = useState("Lower Berth (LB)");
  const [liveTrainMeta, setLiveTrainMeta] = useState(null);

  // Bus state (AbhiBus-style in-app)
  const [busFilter, setBusFilter] = useState("all");
  const [liveBuses, setLiveBuses] = useState([]);

  // Flight state (IndiGo-style in-app)
  const [flightCabin, setFlightCabin] = useState("Economy");
  const [nonStopOnly, setNonStopOnly] = useState(false);
  const [liveFlightOffer, setLiveFlightOffer] = useState(null);

  // Local Ride state (Rapido-style Bike/Auto/Cab inside destination)
  const [ridePickup, setRidePickup] = useState(`${defaultDest} Railway Station`);
  const [rideDrop, setRideDrop] = useState(`${defaultDest} City Center`);
  const [rideResult, setRideResult] = useState(null);
  const [selectedRideId, setSelectedRideId] = useState("bike");
  const [loadingRides, setLoadingRides] = useState(false);

  // Seat map modal & Checkout modal
  const [seatModal, setSeatModal] = useState(null);
  const [selectedBooking, setSelectedBooking] = useState(null);

  useEffect(() => {
    searchLiveTrains({ originCity: fromCity, destinationCity: toCity, dateOfJourney: travelDate })
      .then((r) => r?.ok && setLiveTrainMeta(r.data))
      .catch(() => {});
    searchLiveBuses({ originCity: fromCity, destinationCity: toCity, travelDate })
      .then((r) => r?.ok && setLiveBuses(r.data?.buses || []))
      .catch(() => {});
    searchLiveFlights({ originCity: fromCity, destinationCity: toCity, departureDate: travelDate })
      .then((r) => r?.ok && setLiveFlightOffer(r.data))
      .catch(() => {});
  }, [fromCity, toCity, travelDate]);

  useEffect(() => {
    setLoadingRides(true);
    estimateLocalRides({ pickup: ridePickup, drop: rideDrop })
      .then((r) => r?.ok && setRideResult(r.data))
      .finally(() => setLoadingRides(false));
  }, [ridePickup, rideDrop]);

  const distanceKm =
    liveTrainMeta?.routeMetrics?.distanceKm ||
    liveFlightOffer?.routeMetrics?.distanceKm ||
    Math.max(120, Math.round(450));

  const aiFlightCost = Number(options.find((o) => /flight|air/i.test(o.mode))?.estimatedCost || 0);
  const baseFlightFare =
    aiFlightCost > 0
      ? aiFlightCost
      : Math.round(Math.max(2600, Math.min(18000, 1850 + distanceKm * 4.3)));

  const dayRibbon = useMemo(
    () => build7DayRibbon(travelDate, baseFlightFare),
    [travelDate, baseFlightFare]
  );

  // Dynamic IRCTC-style train schedule list calibrated to route distance
  const trainSchedules = useMemo(() => {
    const sl = Math.round(Math.max(210, distanceKm * 0.72));
    const ac3 = Math.round(Math.max(620, distanceKm * 1.95));
    const ac2 = Math.round(Math.max(960, distanceKm * 2.85));
    const cc = Math.round(Math.max(580, distanceKm * 1.8));
    const quotaMult = trainQuota === "TATKAL" ? 1.25 : 1;

    return [
      {
        number: "20701",
        name: `${fromCity.split(",")[0]} – ${toCity.split(",")[0]} Vande Bharat Express`,
        dep: "06:15",
        arr: "13:05",
        dur: `${Math.max(3, Math.round(distanceKm / 82))}h 50m`,
        slot: "morning",
        classes: [
          { code: "CC", label: "AC Chair Car", fare: Math.round(cc * quotaMult), avail: "AVL 42" },
          { code: "EC", label: "Exec. Chair", fare: Math.round(ac2 * 1.2 * quotaMult), avail: "AVL 14" },
        ],
      },
      {
        number: "12785",
        name: `${fromCity.split(",")[0]} – ${toCity.split(",")[0]} Superfast Express`,
        dep: "14:20",
        arr: "23:45",
        dur: `${Math.max(4, Math.round(distanceKm / 56))}h 25m`,
        slot: "afternoon",
        classes: [
          { code: "SL", label: "Sleeper (SL)", fare: Math.round(sl * quotaMult), avail: "AVL 68" },
          { code: "3E", label: "3AC Economy", fare: Math.round(ac3 * 0.88 * quotaMult), avail: "AVL 24" },
          { code: "3A", label: "AC 3 Tier", fare: Math.round(ac3 * quotaMult), avail: "AVL 19" },
          { code: "2A", label: "AC 2 Tier", fare: Math.round(ac2 * quotaMult), avail: "AVL 8" },
        ],
      },
      {
        number: "12219",
        name: `${fromCity.split(",")[0]} Overnight Duronto Express`,
        dep: "21:40",
        arr: "06:55",
        dur: `${Math.max(4, Math.round(distanceKm / 60))}h 15m`,
        slot: "night",
        classes: [
          { code: "SL", label: "Sleeper (SL)", fare: Math.round(sl * 1.05 * quotaMult), avail: "RAC 6" },
          { code: "3A", label: "AC 3 Tier", fare: Math.round(ac3 * 1.05 * quotaMult), avail: "AVL 31" },
          { code: "2A", label: "AC 2 Tier", fare: Math.round(ac2 * 1.05 * quotaMult), avail: "AVL 11" },
          { code: "1A", label: "First AC", fare: Math.round(ac2 * 1.65 * quotaMult), avail: "AVL 3" },
        ],
      },
    ].filter((t) => trainTimeFilter === "all" || t.slot === trainTimeFilter);
  }, [fromCity, toCity, distanceKm, trainQuota, trainTimeFilter]);

  // Dynamic IndiGo-style flights list
  const flightSchedules = useMemo(() => {
    const cabinMult = flightCabin === "Stretch | Business" ? 2.15 : 1;
    return [
      {
        code: "6E 642",
        airline: "IndiGo",
        dep: "07:20",
        arr: "09:10",
        dur: `${Math.max(1, Math.floor(distanceKm / 650))}h 50m`,
        stops: "Non-stop",
        fare: Math.round(baseFlightFare * cabinMult),
      },
      {
        code: "QP 1318",
        airline: "Akasa Air",
        dep: "13:15",
        arr: "15:15",
        dur: `${Math.max(1, Math.floor(distanceKm / 640))}h 55m`,
        stops: "Non-stop",
        fare: Math.round(baseFlightFare * 0.94 * cabinMult),
      },
      {
        code: "AI 845",
        airline: "Air India",
        dep: "18:45",
        arr: "22:10",
        dur: `${Math.max(2, Math.floor(distanceKm / 420))}h 25m`,
        stops: "1 Stop (Fast Connect)",
        fare: Math.round(baseFlightFare * 0.88 * cabinMult),
      },
    ].filter((f) => !nonStopOnly || f.stops === "Non-stop");
  }, [distanceKm, baseFlightFare, flightCabin, nonStopOnly]);

  const filteredBuses = useMemo(() => {
    if (busFilter === "all") return liveBuses;
    if (busFilter === "sleeper") return liveBuses.filter((b) => /sleeper/i.test(b.busType));
    if (busFilter === "volvo") return liveBuses.filter((b) => /volvo|prime/i.test(b.busType));
    return liveBuses;
  }, [liveBuses, busFilter]);

  const showAmount = (val) => {
    const n = Number(val) || 0;
    return splitByGroup ? Math.round(n / guests) : n;
  };

  return (
    <div className="space-y-6">
      {/* Unified In-App Multi-Modal Control Header */}
      <Card className="space-y-4 rounded-3xl p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-xl font-extrabold sm:text-2xl">
                Direct In-App Travel Booking Studio
              </h2>
              <Badge variant="secondary" className="gap-1 text-[10px]">
                <ShieldCheck className="h-3 w-3" /> Zero Outside Redirects
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Search live Trains, Buses, Flights &amp; Local Bike/Auto/Cab rides by exact route ({distanceKm} km via Google Routes), pick seats, and pay inside TripGo.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSplitByGroup((s) => !s)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                splitByGroup ? "border-primary bg-primary text-white" : "bg-muted/50 hover:border-primary/40"
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              {splitByGroup ? `Per Person (÷${guests})` : `Total (${guests} Guest${guests > 1 ? "s" : ""})`}
            </button>
            <div className="flex items-center gap-1.5 rounded-full border bg-background px-3 py-1 text-xs">
              <CalendarDays className="h-3.5 w-3.5 text-primary" />
              <input
                type="date"
                value={travelDate}
                min={new Date().toISOString().slice(0, 10)}
                onChange={(e) => setTravelDate(e.target.value)}
                className="bg-transparent font-mono text-xs font-bold outline-none"
              />
            </div>
          </div>
        </div>

        {/* Editable From -> To Route Bar */}
        <div className="grid grid-cols-1 items-center gap-2 rounded-2xl border bg-muted/40 p-3 sm:grid-cols-[1fr_auto_1fr]">
          <div>
            <span className="text-[10px] font-bold uppercase text-muted-foreground">From Origin</span>
            <Input
              value={fromCity}
              onChange={(e) => setFromCity(e.target.value)}
              className="mt-0.5 h-9 rounded-xl bg-background text-xs font-semibold"
            />
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              const prev = fromCity;
              setFromCity(toCity);
              setToCity(prev);
            }}
            className="mx-auto mt-3 h-9 w-9 rounded-full border bg-background p-0"
            title="Swap Origin & Destination"
          >
            <ArrowLeftRight className="h-4 w-4 text-primary" />
          </Button>
          <div>
            <span className="text-[10px] font-bold uppercase text-muted-foreground">To Destination</span>
            <Input
              value={toCity}
              onChange={(e) => setToCity(e.target.value)}
              className="mt-0.5 h-9 rounded-xl bg-background text-xs font-semibold"
            />
          </div>
        </div>

        {/* Travel Mode Switcher Tabs (IRCTC / AbhiBus / IndiGo / Rapido all inside TripGo) */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: "all", label: "Smart Optimizer (All Modes)", icon: Sparkles },
            { id: "train", label: "Trains & Berth Booking", icon: TrainFront },
            { id: "bus", label: "Buses & 2-Deck Seat Map", icon: Bus },
            { id: "flight", label: "Flights & 7-Day Fares", icon: Plane },
            { id: "ride", label: "Bike · Auto · Cab Local Ride", icon: Bike },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = subMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubMode(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-2xl border px-3.5 py-2 text-xs font-bold transition ${
                  active
                    ? "border-primary bg-primary text-white shadow-sm"
                    : "bg-background hover:border-primary/40"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </Card>

      {/* 1. OVERVIEW / SMART ROUTE OPTIMIZER */}
      {subMode === "all" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Card className="border-emerald-500/30 bg-emerald-500/5 p-4 text-xs">
              <div className="flex items-center justify-between font-bold text-emerald-600 dark:text-emerald-300">
                <span className="flex items-center gap-1.5"><Leaf className="h-4 w-4" /> Lowest Cost &amp; Eco Pick</span>
                <Badge variant="secondary">Save ~78% CO₂</Badge>
              </div>
              <p className="mt-1 font-semibold text-foreground">
                Train Sleeper / 3AC ({formatCurrency(showAmount(trainSchedules[1]?.classes?.[0]?.fare || 650), currency)})
              </p>
            </Card>
            <Card className="border-primary/30 bg-primary/5 p-4 text-xs">
              <div className="flex items-center justify-between font-bold text-primary">
                <span className="flex items-center gap-1.5"><Zap className="h-4 w-4" /> Fastest Connection</span>
                <Badge variant="outline">Non-Stop Air</Badge>
              </div>
              <p className="mt-1 font-semibold text-foreground">
                {flightSchedules[0]?.airline} {flightSchedules[0]?.code} ({flightSchedules[0]?.dur})
              </p>
            </Card>
            <Card className="border-amber-500/30 bg-amber-500/5 p-4 text-xs">
              <div className="flex items-center justify-between font-bold text-amber-600 dark:text-amber-300">
                <span className="flex items-center gap-1.5"><Bike className="h-4 w-4" /> Last-Mile Arrival</span>
                <Badge variant="amber">Instant Pickup</Badge>
              </div>
              <p className="mt-1 font-semibold text-foreground">
                Local Moto Bike from ₹29 / Auto from ₹45
              </p>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {(options.length
              ? options
              : [
                  { mode: "Flight", provider: "IndiGo / Air India", duration: flightSchedules[0].dur, estimatedCost: baseFlightFare, recommended: true },
                  { mode: "Train", provider: "Vande Bharat / Express", duration: trainSchedules[1].dur, estimatedCost: trainSchedules[1].classes[2].fare, recommended: true },
                  { mode: "Bus", provider: "Volvo 9600 AC Sleeper", duration: liveBuses[0]?.duration || "9h 20m", estimatedCost: liveBuses[0]?.fare || 1100 },
                  { mode: "Bike / Cab", provider: "Local Rides Hub", duration: rideResult?.etaText || "22 mins", estimatedCost: rideResult?.services?.[0]?.recommendedFare || 45 },
                ]
            ).map((opt, idx) => {
              const lower = (opt.mode || "").toLowerCase();
              const targetTab = lower.includes("train")
                ? "train"
                : lower.includes("bus")
                ? "bus"
                : lower.includes("flight") || lower.includes("air")
                ? "flight"
                : "ride";
              const Icon =
                targetTab === "train"
                  ? TrainFront
                  : targetTab === "bus"
                  ? Bus
                  : targetTab === "flight"
                  ? Plane
                  : lower.includes("car")
                  ? Car
                  : Bike;
              return (
                <Card key={`${opt.mode}-${idx}`} className="flex flex-col justify-between p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="font-display text-base font-bold">{opt.mode}</h3>
                        <p className="text-xs text-muted-foreground">{opt.provider}</p>
                      </div>
                    </div>
                    <Badge variant={opt.withinBudget !== false ? "secondary" : "amber"}>
                      {opt.duration}
                    </Badge>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t pt-3">
                    <div>
                      <p className="font-mono text-lg font-extrabold">
                        {formatCurrency(showAmount(opt.estimatedCost || 900), currency)}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {splitByGroup ? "Per person estimate" : "Direct in-app carrier booking"}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => setSubMode(targetTab)}
                      className="uiverse-glow-btn rounded-full px-4 text-xs"
                    >
                      Open {opt.mode} Picker →
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. IRCTC-STYLE IN-APP TRAIN SEARCH & CLASS BERTH BOOKER */}
      {subMode === "train" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-3.5 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-muted-foreground">Quota:</span>
              {["GENERAL", "TATKAL", "LADIES", "SENIOR CITIZEN"].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setTrainQuota(q)}
                  className={`rounded-full border px-2.5 py-1 font-bold transition ${
                    trainQuota === q ? "border-primary bg-primary text-white" : "hover:border-primary/40"
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-muted-foreground">Berth:</span>
              <select
                value={trainBerthPref}
                onChange={(e) => setTrainBerthPref(e.target.value)}
                className="h-8 rounded-xl border bg-background px-2.5 text-xs font-semibold"
              >
                <option>Lower Berth (LB)</option>
                <option>Side Lower (SL)</option>
                <option>Middle Berth (MB)</option>
                <option>Upper Berth (UB)</option>
                <option>Window Seat (WS)</option>
              </select>
              <select
                value={trainTimeFilter}
                onChange={(e) => setTrainTimeFilter(e.target.value)}
                className="h-8 rounded-xl border bg-background px-2.5 text-xs font-semibold"
              >
                <option value="all">All Departures</option>
                <option value="morning">Morning (06–12)</option>
                <option value="afternoon">Mid Day (12–18)</option>
                <option value="night">Night (18–24)</option>
              </select>
            </div>
          </div>

          {trainSchedules.map((train) => (
            <Card key={train.number} className="space-y-4 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="font-mono text-[11px]">
                      #{train.number}
                    </Badge>
                    <h3 className="font-display text-base font-bold">{train.name}</h3>
                  </div>
                  <p className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                    <strong className="font-mono text-sm text-foreground">{train.dep}</strong> {fromCity}
                    <span>─── {train.dur} • {distanceKm} km ───</span>
                    <strong className="font-mono text-sm text-foreground">{train.arr}</strong> {toCity}
                  </p>
                </div>
                <Badge variant="secondary">{trainQuota} QUOTA</Badge>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {train.classes.map((cls) => (
                  <button
                    key={cls.code}
                    type="button"
                    onClick={() =>
                      setSelectedBooking({
                        mode: "Train",
                        itemTitle: `Train #${train.number} ${train.name} (${cls.code})`,
                        amount: cls.fare,
                        seatPreference: `${cls.label} • ${trainBerthPref} • ${trainQuota}`,
                      })
                    }
                    className="flex flex-col items-start rounded-2xl border bg-muted/30 p-3 text-left transition hover:border-primary hover:bg-primary/5"
                  >
                    <div className="flex w-full items-center justify-between text-xs font-bold">
                      <span>{cls.code}</span>
                      <span className="text-[10px] text-emerald-600 dark:text-emerald-400">
                        {cls.avail}
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-base font-extrabold text-primary">
                      {formatCurrency(showAmount(cls.fare), currency)}
                    </p>
                    <p className="text-[10px] text-muted-foreground">Book {cls.code} inside TripGo →</p>
                  </button>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* 3. ABHIBUS-STYLE IN-APP BUS SEARCH & 2-DECK SEAT PICKER */}
      {subMode === "bus" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border bg-card p-3 text-xs">
            <span className="font-bold text-muted-foreground">Filter Buses:</span>
            {[
              { id: "all", label: "All Verified Buses" },
              { id: "sleeper", label: "AC Sleeper (2+1)" },
              { id: "volvo", label: "Volvo 9600 / Electric" },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setBusFilter(f.id)}
                className={`rounded-full border px-3 py-1 font-bold transition ${
                  busFilter === f.id ? "border-primary bg-primary text-white" : "hover:border-primary/40"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {filteredBuses.map((bus) => (
            <Card key={bus.id} className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-base font-bold">{bus.operator}</h3>
                  <Badge variant="secondary" className="text-[10px]">
                    ★ {bus.rating} ({bus.reviews})
                  </Badge>
                  <Badge variant="amber" className="text-[10px]">
                    {bus.seatsLeft} Seats Left
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">{bus.busType}</p>
                <p className="flex items-center gap-2 text-xs">
                  <strong className="font-mono text-sm">{bus.departure}</strong> {fromCity}
                  <span className="text-muted-foreground">─── {bus.duration} ───</span>
                  <strong className="font-mono text-sm">{bus.arrival}</strong> {toCity}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(bus.amenities || []).map((a) => (
                    <span key={a} className="rounded-md bg-muted px-2 py-0.5 text-[10px] font-medium">
                      {a}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 border-t pt-3 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
                <div className="sm:text-right">
                  <p className="font-mono text-xl font-extrabold text-primary">
                    {formatCurrency(showAmount(bus.fare), currency)}
                  </p>
                  <p className="text-[10px] text-muted-foreground">2-Deck Live Seat Map</p>
                </div>
                <Button
                  onClick={() =>
                    setSeatModal({
                      mode: "bus",
                      carrierTitle: `${bus.operator} (${bus.busType})`,
                      unitFare: bus.fare,
                      itemTitle: `Bus: ${bus.operator} (${fromCity} → ${toCity})`,
                    })
                  }
                  className="uiverse-glow-btn rounded-xl px-5 text-xs font-bold"
                >
                  Select Seats
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* 4. INDIGO-STYLE IN-APP FLIGHT SEARCH + 7-DAY FARE RIBBON + SEAT MAP */}
      {subMode === "flight" && (
        <div className="space-y-4">
          {/* 7-Day Lowest Fare Strip */}
          <div className="no-scrollbar flex gap-2 overflow-x-auto rounded-2xl border bg-card p-3">
            {dayRibbon.map((d) => (
              <button
                key={d.iso}
                type="button"
                onClick={() => setTravelDate(d.iso)}
                className={`min-w-[105px] flex-1 rounded-xl border px-3 py-2 text-center text-xs transition ${
                  travelDate === d.iso
                    ? "border-primary bg-primary/10 text-primary"
                    : "hover:border-primary/40"
                }`}
              >
                <p className="font-bold">{d.label}</p>
                <p className="mt-0.5 font-mono text-sm font-extrabold">
                  {formatCurrency(showAmount(d.fare), currency)}
                </p>
                {d.cheapest && (
                  <span className="text-[9px] font-bold text-emerald-500">Lowest Fare</span>
                )}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex gap-2">
              {["Economy", "Stretch | Business"].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setFlightCabin(c)}
                  className={`rounded-full border px-3.5 py-1.5 font-bold transition ${
                    flightCabin === c ? "border-primary bg-primary text-white" : "bg-card"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setNonStopOnly((v) => !v)}
              className={`rounded-full border px-3 py-1.5 font-bold transition ${
                nonStopOnly ? "border-emerald-500 bg-emerald-500/10 text-emerald-600" : "bg-card"
              }`}
            >
              {nonStopOnly ? "✓ Non-Stop Only" : "Show Non-Stop Only"}
            </button>
          </div>

          {flightSchedules.map((f) => (
            <Card key={f.code} className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="font-mono text-xs">{f.code}</Badge>
                  <h3 className="font-display text-base font-bold">{f.airline}</h3>
                  <Badge variant="secondary" className="text-[10px]">{f.stops}</Badge>
                </div>
                <p className="flex items-center gap-2 text-xs">
                  <strong className="font-mono text-base">{f.dep}</strong> {fromCity}
                  <span className="text-muted-foreground">─── {f.dur} ───</span>
                  <strong className="font-mono text-base">{f.arr}</strong> {toCity}
                </p>
              </div>
              <div className="flex items-center justify-between gap-4 border-t pt-3 sm:border-0 sm:pt-0">
                <div className="sm:text-right">
                  <p className="font-mono text-xl font-extrabold text-primary">
                    {formatCurrency(showAmount(f.fare), currency)}
                  </p>
                  <p className="text-[10px] text-muted-foreground">{flightCabin}</p>
                </div>
                <Button
                  onClick={() =>
                    setSeatModal({
                      mode: "flight",
                      carrierTitle: `${f.airline} ${f.code} (${flightCabin})`,
                      unitFare: f.fare,
                      itemTitle: `Flight ${f.code} (${f.airline}: ${fromCity} → ${toCity})`,
                    })
                  }
                  className="uiverse-glow-btn rounded-xl px-5 text-xs font-bold"
                >
                  Select Seat &amp; Book
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* 5. RAPIDO-STYLE IN-APP LOCAL RIDE PICKER: BIKE · AUTO · CAB NON-AC / PREMIUM / XL */}
      {subMode === "ride" && (
        <Card className="space-y-5 rounded-3xl p-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-bold text-muted-foreground">
                Pickup Location (Station / Airport / Address)
              </label>
              <Input
                value={ridePickup}
                onChange={(e) => setRidePickup(e.target.value)}
                className="h-10 rounded-xl text-xs font-medium"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold text-muted-foreground">
                Drop Location (Hotel / Landmark / Locality)
              </label>
              <Input
                value={rideDrop}
                onChange={(e) => setRideDrop(e.target.value)}
                className="h-10 rounded-xl text-xs font-medium"
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-2xl bg-muted/50 px-4 py-2.5 text-xs">
            <span className="flex items-center gap-1.5 font-semibold">
              <Navigation className="h-3.5 w-3.5 text-primary" />
              {loadingRides
                ? "Calculating live Google Routes distance..."
                : `Estimated Route: ${rideResult?.distanceKm || 8} km • ETA ${rideResult?.etaText || "18 mins"}`}
            </span>
            <Badge variant="secondary">Direct Ride Inside TripGo</Badge>
          </div>

          <div className="space-y-2.5">
            {(rideResult?.services || []).map((svc) => {
              const active = selectedRideId === svc.id;
              const Icon = svc.id === "bike" ? Bike : svc.id === "auto" ? Clock : Car;
              return (
                <button
                  key={svc.id}
                  type="button"
                  onClick={() => setSelectedRideId(svc.id)}
                  className={`flex w-full items-center justify-between rounded-2xl border p-4 text-left transition ${
                    active
                      ? "border-primary bg-primary/10 ring-1 ring-primary"
                      : "bg-card hover:border-primary/40"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-muted text-primary">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-display text-sm font-bold">{svc.label}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {svc.subtitle} • ETA {svc.eta}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-sm font-extrabold text-foreground">
                      {formatCurrency(svc.min, currency)} – {formatCurrency(svc.max, currency)}
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      Fixed Assist Fare: {formatCurrency(svc.recommendedFare, currency)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {rideResult?.services?.length > 0 && (
            <Button
              type="button"
              onClick={() => {
                const picked =
                  rideResult.services.find((s) => s.id === selectedRideId) ||
                  rideResult.services[0];
                setSelectedBooking({
                  mode: picked.label,
                  itemTitle: `${picked.label} (${ridePickup} → ${rideDrop})`,
                  amount: picked.recommendedFare,
                  seatPreference: `Direct Ride • ETA ${picked.eta} (${rideResult.distanceKm} km)`,
                });
              }}
              className="uiverse-glow-btn h-12 w-full rounded-2xl text-sm font-bold"
            >
              Continue Booking Ride Inside TripGo →
            </Button>
          )}
        </Card>
      )}

      {seatModal && (
        <CarrierSeatMapModal
          open={Boolean(seatModal)}
          onOpenChange={(v) => !v && setSeatModal(null)}
          mode={seatModal.mode}
          carrierTitle={seatModal.carrierTitle}
          origin={fromCity}
          destination={toCity}
          unitFare={seatModal.unitFare}
          currency={currency}
          passengers={guests}
          onConfirmSeats={({ seatsLabel, totalFare }) => {
            setSelectedBooking({
              mode: seatModal.mode === "bus" ? "Bus" : "Flight",
              itemTitle: seatModal.itemTitle,
              amount: totalFare,
              seatPreference: seatsLabel,
            });
          }}
        />
      )}

      {selectedBooking && (
        <PaymentModal
          open={Boolean(selectedBooking)}
          onOpenChange={(v) => !v && setSelectedBooking(null)}
          bookingType="transport"
          itemTitle={selectedBooking.itemTitle}
          destination={toCity}
          tripId={trip?.id || ""}
          tripData={trip?.tripData}
          tripBudget={trip?.userSelection?.budgetAmount || 0}
          travelDate={travelDate}
          seatPreference={selectedBooking.seatPreference}
          amount={Number(selectedBooking.amount) || 1200}
          currency={currency}
          guests={guests}
        />
      )}
    </div>
  );
}
