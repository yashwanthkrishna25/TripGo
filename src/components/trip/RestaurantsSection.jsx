import { useMemo, useState } from "react";
import { CalendarDays, ExternalLink, MapPin, Sparkles, Star, UtensilsCrossed } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SmartImage } from "@/components/ui/smart-image";
import { PaymentModal } from "@/components/checkout/PaymentModal";
import { buildGoogleMapsUrl } from "@/utils/formatters";

function parseCostEstimate(costStr = "", currency = "INR") {
  const digits = String(costStr || "").replace(/[^\d]/g, " ").trim().split(/\s+/).map(Number).filter(Boolean);
  if (digits.length) return digits[0];
  return currency === "INR" ? 450 : 25;
}

export function RestaurantsSection({ trip }) {
  const restaurants = useMemo(
    () => trip?.tripData?.restaurants || [],
    [trip?.tripData?.restaurants]
  );
  const famousFoods = useMemo(
    () => trip?.tripData?.famousFoods || [],
    [trip?.tripData?.famousFoods]
  );
  const location = trip?.userSelection?.location || "";
  const currency = trip?.userSelection?.currency || trip?.tripData?.budgetBreakdown?.currency || "INR";
  const guests = Math.max(1, Number(trip?.userSelection?.travelerCount) || 2);
  const [filter, setFilter] = useState("All");
  const [diningDate, setDiningDate] = useState(() => new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [bookingRestaurant, setBookingRestaurant] = useState(null);

  const mealTypes = useMemo(() => {
    const unique = new Set(restaurants.map((r) => r.mealType).filter(Boolean));
    return ["All", ...Array.from(unique)];
  }, [restaurants]);

  const filtered =
    filter === "All" ? restaurants : restaurants.filter((r) => r.mealType === filter);

  if (!restaurants.length && !famousFoods.length) {
    return (
      <div className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground">
        No restaurant recommendations found for this trip yet.
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {famousFoods.length > 0 && (
        <div className="space-y-4">
          <div>
            <h2 className="flex items-center gap-2 font-display text-xl font-bold">
              <Sparkles className="h-5 w-5 text-amber-500" /> Famous Local Dishes to Try in {location}
            </h2>
            <p className="text-xs text-muted-foreground">
              Iconic regional specialties with real local price estimates.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {famousFoods.map((food, idx) => (
              <Card key={`${food.dish}-${idx}`} className="flex overflow-hidden">
                <div className="h-28 w-28 shrink-0">
                  <SmartImage
                    query={`${food.dish} ${location}`}
                    category="food"
                    slotIndex={idx + 1}
                    alt={food.dish}
                    className="h-full w-full"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between p-3.5">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-sm font-bold leading-snug">{food.dish}</h3>
                      <Badge variant="amber" className="shrink-0 font-mono text-[10px]">
                        {food.typicalPrice}
                      </Badge>
                    </div>
                    <p className="mt-1 line-clamp-2 text-[11px] text-muted-foreground">
                      {food.description}
                    </p>
                  </div>
                  {food.whereToTry && (
                    <p className="mt-1.5 truncate text-[11px] font-medium text-secondary">
                      Best at: {food.whereToTry}
                    </p>
                  )}
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="flex items-center gap-2 font-display text-2xl font-bold">
            <UtensilsCrossed className="h-5 w-5 text-primary" /> Curated Restaurants &amp; Cafés
          </h2>
          <p className="text-sm text-muted-foreground">
            Matched to your budget &amp; dietary preference ({trip?.userSelection?.dietary || "Any"}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-full border bg-card px-3 py-1 text-xs">
            <CalendarDays className="h-3.5 w-3.5 text-primary" />
            <input
              type="date"
              value={diningDate}
              min={new Date().toISOString().slice(0, 10)}
              onChange={(e) => setDiningDate(e.target.value)}
              className="bg-transparent font-mono text-xs font-bold outline-none"
            />
          </div>
          {mealTypes.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setFilter(type)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                filter === type
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((rest, idx) => {
          const mapsUrl = buildGoogleMapsUrl({
            name: rest.name,
            address: rest.address,
            lat: rest.geoCoordinates?.latitude,
            lng: rest.geoCoordinates?.longitude,
          });

          return (
            <Card key={`${rest.name}-${idx}`} className="flex flex-col overflow-hidden hover:shadow-lg">
              <div className="relative h-44 w-full">
                <SmartImage
                  query={`${rest.name} ${rest.cuisine} restaurant ${location}`}
                  category="restaurant"
                  slotIndex={idx}
                  alt={rest.name}
                  className="h-full w-full"
                />
                <div className="absolute left-3 top-3 flex gap-1.5">
                  <Badge className="bg-slate-950/75 text-white backdrop-blur-md">
                    {rest.mealType || "Dining"}
                  </Badge>
                </div>
                <Badge
                  variant="amber"
                  className="absolute right-3 top-3 bg-white/95 font-mono shadow-sm"
                >
                  <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                  {rest.rating || "4.6"}
                </Badge>
              </div>

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <h3 className="font-display text-lg font-bold">{rest.name}</h3>
                  <p className="text-xs font-medium text-secondary">{rest.cuisine}</p>

                  {rest.signatureDish && (
                    <div className="mt-3 flex items-start gap-1.5 rounded-xl bg-amber-500/10 p-2.5 text-xs">
                      <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                      <span>
                        <strong>Must-try:</strong> {rest.signatureDish}
                      </span>
                    </div>
                  )}

                  <p className="mt-3 flex items-start gap-1.5 text-xs text-muted-foreground">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                    <span>{rest.address}</span>
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                  <div>
                    <p className="font-mono text-sm font-bold">{rest.avgCostPerPerson}</p>
                    <p className="text-[11px] text-muted-foreground">Avg. per person</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <a href={mapsUrl} target="_blank" rel="noreferrer">
                      <Button size="sm" variant="outline" className="gap-1 rounded-full">
                        Map <ExternalLink className="h-3 w-3" />
                      </Button>
                    </a>
                    <Button
                      size="sm"
                      onClick={() =>
                        setBookingRestaurant({
                          ...rest,
                          estimatedTableAmount: parseCostEstimate(rest.avgCostPerPerson, currency) * guests,
                        })
                      }
                      className="uiverse-glow-btn rounded-full px-3.5 text-xs"
                    >
                      Book Table
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {bookingRestaurant && (
        <PaymentModal
          open={Boolean(bookingRestaurant)}
          onOpenChange={(v) => !v && setBookingRestaurant(null)}
          bookingType="dining"
          itemTitle={`Table Reservation: ${bookingRestaurant.name}`}
          destination={location}
          tripId={trip?.id || ""}
          tripData={trip?.tripData}
          tripBudget={trip?.userSelection?.budgetAmount || 0}
          travelDate={diningDate}
          seatPreference={`${guests} Guests • Priority Table`}
          amount={bookingRestaurant.estimatedTableAmount}
          currency={currency}
          guests={guests}
        />
      )}
    </div>
  );
}
