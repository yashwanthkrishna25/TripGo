import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Hotel, MapPin, Star, UtensilsCrossed } from "lucide-react";
import { SIGNATURE_DISCOVERY } from "@/constants/destinations";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

/**
 * Reusable Famous Foods, Famous Hotels & Iconic Restaurants discovery block
 * rendered across Landing, Home, and Planner views.
 */
export function SignatureDiscoveryStrip() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("foods");

  const planCity = (city) => {
    navigate("/create-trip", {
      state: { prefill: { location: city, noOfDays: 4, currency: "INR" } },
    });
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Badge variant="secondary" className="mb-2">
            Taste · Stay · Dine
          </Badge>
          <h2 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
            Famous Foods, Signature Hotels &amp; Top Restaurants
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Explore real dishes, iconic stays, and restaurants with transparent prices.
          </p>
        </div>

        <div className="inline-flex rounded-full border bg-card p-1">
          <button
            type="button"
            onClick={() => setActiveTab("foods")}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              activeTab === "foods" ? "bg-primary text-white" : "text-muted-foreground"
            }`}
          >
            Famous Foods
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("hotels")}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              activeTab === "hotels" ? "bg-primary text-white" : "text-muted-foreground"
            }`}
          >
            Famous Hotels
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("restaurants")}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              activeTab === "restaurants" ? "bg-primary text-white" : "text-muted-foreground"
            }`}
          >
            Restaurants
          </button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {activeTab === "foods" &&
          SIGNATURE_DISCOVERY.foods.map((item) => (
            <Card key={item.name} className="overflow-hidden hover:shadow-lg">
              <div className="relative h-44 w-full">
                <img
                  src={item.image}
                  alt={item.name}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
                <Badge className="absolute right-3 top-3 bg-white/95 font-mono text-[#232620]">
                  {item.price}
                </Badge>
              </div>
              <div className="p-4">
                <h3 className="font-display text-base font-bold">{item.name}</h3>
                <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5 text-primary" /> {item.city} • {item.spot}
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => planCity(item.city)}
                  className="mt-3 w-full rounded-full text-xs"
                >
                  Plan Food Trip
                </Button>
              </div>
            </Card>
          ))}

        {activeTab === "hotels" &&
          SIGNATURE_DISCOVERY.hotels.map((item) => (
            <Card key={item.name} className="overflow-hidden hover:shadow-lg">
              <div className="relative h-44 w-full">
                <img
                  src={item.image}
                  alt={item.name}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
                <Badge className="absolute left-3 top-3 gap-1 bg-white/95 font-mono text-[#232620]">
                  <Star className="h-3 w-3 fill-amber-500 text-amber-500" /> {item.rating}
                </Badge>
              </div>
              <div className="p-4">
                <h3 className="flex items-center gap-1.5 font-display text-base font-bold">
                  <Hotel className="h-4 w-4 text-secondary" /> {item.name}
                </h3>
                <p className="mt-1 text-xs text-muted-foreground">{item.city}</p>
                <div className="mt-3 flex items-center justify-between border-t pt-2.5">
                  <span className="font-mono text-xs font-bold text-primary">{item.price}</span>
                  <Button
                    size="sm"
                    onClick={() => planCity(item.city)}
                    className="rounded-full text-xs"
                  >
                    Plan Stay
                  </Button>
                </div>
              </div>
            </Card>
          ))}

        {activeTab === "restaurants" &&
          SIGNATURE_DISCOVERY.restaurants.map((item) => (
            <Card key={item.name} className="overflow-hidden hover:shadow-lg">
              <div className="relative h-44 w-full">
                <img
                  src={item.image}
                  alt={item.name}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
                <Badge className="absolute right-3 top-3 bg-white/95 font-mono text-[#232620]">
                  {item.avgCost}
                </Badge>
              </div>
              <div className="p-4">
                <h3 className="flex items-center gap-1.5 font-display text-base font-bold">
                  <UtensilsCrossed className="h-4 w-4 text-primary" /> {item.name}
                </h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  {item.cuisine} • {item.city}
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => planCity(item.city)}
                  className="mt-3 w-full rounded-full text-xs"
                >
                  Explore Dining
                </Button>
              </div>
            </Card>
          ))}
      </div>
    </section>
  );
}
