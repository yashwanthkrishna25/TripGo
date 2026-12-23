import { useMemo, useState } from "react";
import { Bus, Check, MapPin, Plane } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/utils/formatters";

const BUS_LOWER_DECK = [
  { id: "L1", label: "L1 • Window", status: "available" },
  { id: "L2", label: "L2 • Aisle", status: "booked" },
  { id: "L3", label: "L3 • Sleeper", status: "ladies" },
  { id: "L4", label: "L4 • Sleeper", status: "available" },
  { id: "L5", label: "L5 • Window", status: "available" },
  { id: "L6", label: "L6 • Aisle", status: "available" },
  { id: "L7", label: "L7 • Sleeper", status: "booked" },
  { id: "L8", label: "L8 • Sleeper", status: "available" },
];

const BUS_UPPER_DECK = [
  { id: "U1", label: "U1 • Single", status: "available" },
  { id: "U2", label: "U2 • Single", status: "booked" },
  { id: "U3", label: "U3 • Double", status: "available" },
  { id: "U4", label: "U4 • Double", status: "available" },
  { id: "U5", label: "U5 • Ladies", status: "ladies" },
  { id: "U6", label: "U6 • Single", status: "available" },
  { id: "U7", label: "U7 • Double", status: "available" },
  { id: "U8", label: "U8 • Double", status: "available" },
];

const FLIGHT_ROWS = [1, 2, 3, 4, 5, 6];
const FLIGHT_COLS = ["A", "B", "C", "D", "E", "F"];
const FLIGHT_BOOKED = new Set(["1C", "2D", "3B", "4E", "5A"]);

export function CarrierSeatMapModal({
  open,
  onOpenChange,
  mode = "bus", // "bus" | "flight"
  carrierTitle = "",
  origin = "",
  destination = "",
  unitFare = 1200,
  currency = "INR",
  passengers = 1,
  onConfirmSeats,
}) {
  const [deck, setDeck] = useState("lower");
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [boardingPoint, setBoardingPoint] = useState(`${origin} Central Hub`);
  const [droppingPoint, setDroppingPoint] = useState(`${destination} City Center`);

  const maxSeats = Math.max(1, Math.min(6, Number(passengers) || 1));

  const toggleSeat = (seatId, status = "available") => {
    if (status === "booked") return;
    setSelectedSeats((prev) => {
      if (prev.includes(seatId)) return prev.filter((s) => s !== seatId);
      if (prev.length >= maxSeats) return [...prev.slice(1), seatId];
      return [...prev, seatId];
    });
  };

  const totalFare = useMemo(() => {
    const count = Math.max(1, selectedSeats.length);
    return Math.round(unitFare * count);
  }, [unitFare, selectedSeats.length]);

  const boardingChoices = [
    `${origin} Central Hub (21:15)`,
    `${origin} Bypass Pickup (21:45)`,
    `${origin} Metro Junction (22:10)`,
  ];
  const droppingChoices = [
    `${destination} City Center`,
    `${destination} Railway Junction`,
    `${destination} Main Bus Terminal`,
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-display text-lg font-extrabold">
            {mode === "bus" ? (
              <Bus className="h-5 w-5 text-primary" />
            ) : (
              <Plane className="h-5 w-5 text-primary" />
            )}
            {mode === "bus" ? "Select Bus Seats & Boarding Point" : "Select Aircraft Cabin Seats"}
          </DialogTitle>
          <DialogDescription>
            {carrierTitle} • {origin} → {destination} (Pick up to {maxSeats} seat(s))
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 rounded-xl bg-muted/50 px-3 py-2 text-[11px]">
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded border bg-background" /> Available
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-primary" /> Selected
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-muted-foreground/30" /> Booked
            </span>
            {mode === "bus" && (
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded border border-pink-400 bg-pink-500/20" /> Ladies
              </span>
            )}
          </div>

          {mode === "bus" ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-muted p-1">
                <button
                  type="button"
                  onClick={() => setDeck("lower")}
                  className={`rounded-lg py-1.5 text-xs font-bold transition ${
                    deck === "lower" ? "bg-background text-primary shadow-sm" : "text-muted-foreground"
                  }`}
                >
                  Lower Deck
                </button>
                <button
                  type="button"
                  onClick={() => setDeck("upper")}
                  className={`rounded-lg py-1.5 text-xs font-bold transition ${
                    deck === "upper" ? "bg-background text-primary shadow-sm" : "text-muted-foreground"
                  }`}
                >
                  Upper Deck
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5 rounded-2xl border bg-card p-4">
                {(deck === "lower" ? BUS_LOWER_DECK : BUS_UPPER_DECK).map((s) => {
                  const isPicked = selectedSeats.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      disabled={s.status === "booked"}
                      onClick={() => toggleSeat(s.id, s.status)}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                        s.status === "booked"
                          ? "cursor-not-allowed bg-muted/40 text-muted-foreground/50 line-through"
                          : isPicked
                          ? "border-primary bg-primary text-white shadow-sm"
                          : s.status === "ladies"
                          ? "border-pink-400/50 bg-pink-500/10 text-pink-600 dark:text-pink-300"
                          : "bg-background hover:border-primary/50"
                      }`}
                    >
                      <span>{s.label}</span>
                      {isPicked && <Check className="h-3.5 w-3.5" />}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div>
                  <label className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-muted-foreground">
                    <MapPin className="h-3 w-3 text-primary" /> Boarding Point
                  </label>
                  <select
                    value={boardingPoint}
                    onChange={(e) => setBoardingPoint(e.target.value)}
                    className="h-9 w-full rounded-xl border bg-background px-2.5 text-xs font-medium"
                  >
                    {boardingChoices.map((b) => (
                      <option key={b}>{b}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-muted-foreground">
                    <MapPin className="h-3 w-3 text-secondary" /> Dropping Point
                  </label>
                  <select
                    value={droppingPoint}
                    onChange={(e) => setDroppingPoint(e.target.value)}
                    className="h-9 w-full rounded-xl border bg-background px-2.5 text-xs font-medium"
                  >
                    {droppingChoices.map((d) => (
                      <option key={d}>{d}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-2 rounded-2xl border bg-card p-4">
              <div className="flex justify-between text-[11px] font-semibold text-muted-foreground">
                <span>Row 1–2: Extra Legroom XL</span>
                <span>A / F: Window Seats</span>
              </div>
              <div className="space-y-1.5">
                {FLIGHT_ROWS.map((row) => (
                  <div key={row} className="grid grid-cols-7 items-center gap-1.5 text-center">
                    {FLIGHT_COLS.slice(0, 3).map((col) => {
                      const seatId = `${row}${col}`;
                      const booked = FLIGHT_BOOKED.has(seatId);
                      const picked = selectedSeats.includes(seatId);
                      return (
                        <button
                          key={seatId}
                          type="button"
                          disabled={booked}
                          onClick={() => toggleSeat(seatId, booked ? "booked" : "available")}
                          className={`rounded-lg border py-1.5 font-mono text-[11px] font-bold transition ${
                            booked
                              ? "cursor-not-allowed bg-muted/40 text-muted-foreground/40"
                              : picked
                              ? "border-primary bg-primary text-white"
                              : row <= 2
                              ? "border-amber-500/40 bg-amber-500/10 hover:border-primary"
                              : "bg-background hover:border-primary/50"
                          }`}
                        >
                          {seatId}
                        </button>
                      );
                    })}
                    <span className="font-mono text-[10px] text-muted-foreground">{row}</span>
                    {FLIGHT_COLS.slice(3).map((col) => {
                      const seatId = `${row}${col}`;
                      const booked = FLIGHT_BOOKED.has(seatId);
                      const picked = selectedSeats.includes(seatId);
                      return (
                        <button
                          key={seatId}
                          type="button"
                          disabled={booked}
                          onClick={() => toggleSeat(seatId, booked ? "booked" : "available")}
                          className={`rounded-lg border py-1.5 font-mono text-[11px] font-bold transition ${
                            booked
                              ? "cursor-not-allowed bg-muted/40 text-muted-foreground/40"
                              : picked
                              ? "border-primary bg-primary text-white"
                              : row <= 2
                              ? "border-amber-500/40 bg-amber-500/10 hover:border-primary"
                              : "bg-background hover:border-primary/50"
                          }`}
                        >
                          {seatId}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between border-t pt-3">
            <div>
              <p className="text-[11px] text-muted-foreground">
                Seats:{" "}
                <strong className="text-foreground">
                  {selectedSeats.length ? selectedSeats.join(", ") : "Auto-Best Available"}
                </strong>
              </p>
              <p className="font-mono text-lg font-extrabold text-primary">
                {formatCurrency(totalFare, currency)}
              </p>
            </div>
            <Button
              type="button"
              onClick={() => {
                const chosen = selectedSeats.length
                  ? selectedSeats.join(", ")
                  : mode === "bus"
                  ? "L1 • Window"
                  : "4A • Window";
                onConfirmSeats?.({
                  seatsLabel:
                    mode === "bus"
                      ? `Seats ${chosen} • ${boardingPoint}`
                      : `Seat ${chosen}`,
                  totalFare,
                  seatCount: Math.max(1, selectedSeats.length),
                });
                onOpenChange(false);
              }}
              className="uiverse-glow-btn rounded-xl px-5 text-xs font-bold"
            >
              Proceed to Book Inside TripGo →
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
