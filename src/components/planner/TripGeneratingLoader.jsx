import { useEffect, useState } from "react";
import { CheckCircle2, Compass, Hotel, Loader2, Route, Utensils } from "lucide-react";

const GENERATION_STEPS = [
  { icon: Compass, label: "Analyzing destination highlights & seasonal timing" },
  { icon: Hotel, label: "Selecting budget-matched hotels & neighborhoods" },
  { icon: Utensils, label: "Curating restaurants aligned with your budget & diet" },
  { icon: Route, label: "Optimizing day-by-day route & interactive map pins" },
];

export function TripGeneratingLoader({ destination }) {
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev < GENERATION_STEPS.length - 1 ? prev + 1 : prev));
    }, 1800);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/85 p-4 backdrop-blur-md">
      <div className="w-full max-w-md rounded-3xl border bg-card p-8 shadow-2xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Loader2 className="h-7 w-7 animate-spin" />
        </div>
        <h3 className="mt-5 text-center font-display text-2xl font-extrabold">
          Crafting Your {destination || "Dream"} Trip
        </h3>
        <p className="mt-2 text-center text-sm text-muted-foreground">
          Balancing your budget, accommodations, dining, and daily schedule...
        </p>

        <div className="mt-7 space-y-3">
          {GENERATION_STEPS.map((step, idx) => {
            const Icon = step.icon;
            const done = idx < activeIdx;
            const current = idx === activeIdx;
            return (
              <div
                key={step.label}
                className={`flex items-center gap-3 rounded-xl border p-3 text-sm transition-all ${
                  current
                    ? "border-primary bg-primary/5 font-semibold text-foreground"
                    : done
                    ? "border-secondary/30 bg-secondary/5 text-foreground"
                    : "border-border/60 text-muted-foreground opacity-60"
                }`}
              >
                {done ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-secondary" />
                ) : (
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      current ? "animate-pulse text-primary" : "text-muted-foreground"
                    }`}
                  />
                )}
                <span>{step.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
