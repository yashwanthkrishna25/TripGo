import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Hotel,
  MapPin,
  Star,
  Wallet,
} from "lucide-react";
import { CURATED_DESTINATIONS, TRANSPORT_SHOWCASE } from "@/constants/destinations";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SmartImage } from "@/components/ui/smart-image";
import { Tilt3DCard } from "@/components/reactbits/Tilt3DCard";
import { getAllPartnerHotels } from "@/services/hotelService";
import { PaymentModal } from "@/components/checkout/PaymentModal";
import { formatCurrency } from "@/utils/formatters";

export function BentoDestinations() {
  const navigate = useNavigate();
  const [featuredHotels, setFeaturedHotels] = useState([]);
  const [bookingHotel, setBookingHotel] = useState(null);

  useEffect(() => {
    getAllPartnerHotels().then((list) =>
      setFeaturedHotels(list.filter((h) => h.status !== "paused").slice(0, 6))
    );
  }, []);

  const handleSelectDestination = (dest) => {
    navigate("/create-trip", {
      state: {
        prefill: {
          location: dest.name,
          noOfDays: dest.recommendedDays,
          currency: dest.currency,
        },
      },
    });
  };

  return (
    <section className="mx-auto max-w-7xl space-y-20 px-4 py-20 sm:px-6 lg:px-8">
      {/* 1. Famous Places 4K Bento */}
      <div>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <Badge variant="secondary" className="mb-3">
              60 · 30 · 10 Stone · Moss · Coral Curated Escapes
            </Badge>
            <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              Famous Places &amp; Iconic Destinations
            </h2>
            <p className="mt-2 max-w-2xl text-muted-foreground">
              Click any destination to launch an end-to-end AI blueprint with realistic transport
              fares, hotels, street food, and landmarks inside your budget.
            </p>
          </div>
        </div>

        <div className="mt-10 grid auto-rows-[235px] grid-cols-1 gap-5 md:grid-cols-4">
          {CURATED_DESTINATIONS.map((dest) => (
            <button
              key={dest.id}
              type="button"
              onClick={() => handleSelectDestination(dest)}
              className={`group relative overflow-hidden rounded-3xl border text-left shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${dest.span}`}
            >
              <img
                src={dest.image}
                alt={dest.name}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-moss-950/90 via-moss-950/30 to-transparent" />

              <div className="relative z-10 flex h-full flex-col justify-between p-5 text-white">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-md">
                    {dest.tag}
                  </span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 backdrop-blur-md transition-colors group-hover:bg-primary">
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </div>

                <div>
                  <p className="flex items-center gap-1 text-xs font-medium text-slate-200">
                    <MapPin className="h-3.5 w-3.5 text-primary" /> {dest.region}
                  </p>
                  <h3 className="mt-1 font-display text-xl font-bold">{dest.name}</h3>
                  <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs text-slate-200">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-teal-300" /> {dest.recommendedDays}{" "}
                      Days
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono">
                      <Wallet className="h-3.5 w-3.5 text-amber-300" /> ~
                      {formatCurrency(dest.sampleBudget, dest.currency)}
                    </span>
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* 2. Realistic Travel Modes Showcase (Planes · Trains · Cars · Bikes) */}
      <div>
        <div className="mb-8">
          <Badge className="mb-3">End-to-End Transit Intelligence</Badge>
          <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            Travel Your Way: Planes, Trains, Cars &amp; Bikes
          </h2>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            Whether you prefer scenic rail, highway bike rides, chauffeured cars, or direct flights,
            TripGo AI calculates exact fares against your trip budget.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {TRANSPORT_SHOWCASE.map((item) => (
            <Tilt3DCard key={item.id}>
              <div
                onClick={() => navigate("/create-trip")}
                className="group relative h-72 cursor-pointer overflow-hidden rounded-3xl border shadow-sm hover:shadow-xl"
              >
                <img
                  src={item.image}
                  alt={item.mode}
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-moss-950/90 via-moss-950/35 to-transparent" />
                <div className="relative z-10 flex h-full flex-col justify-end p-5 text-white">
                  <h3 className="font-display text-lg font-bold">{item.mode}</h3>
                  <p className="mt-1 text-xs text-slate-200">{item.tagline}</p>
                </div>
              </div>
            </Tilt3DCard>
          ))}
        </div>
      </div>

      {/* 3. Admin-Curated Luxury Hotels */}
      {featuredHotels.length > 0 && (
        <div>
          <div>
            <Badge className="mb-3 gap-1">
              <Hotel className="h-3.5 w-3.5" /> Curated Luxury Stays
            </Badge>
            <h2 className="font-display text-3xl font-extrabold tracking-tight">
              Verified Hotels Ready for Instant Booking
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredHotels.map((hotel, idx) => (
              <Tilt3DCard key={hotel.id}>
                <div className="overflow-hidden rounded-3xl border bg-card shadow-sm hover:shadow-xl">
                  <div className="relative h-52 w-full">
                    <SmartImage
                      query={`${hotel.hotelName} ${hotel.city}`}
                      category="hotel"
                      slotIndex={idx}
                      directUrl={hotel.imageUrl}
                      alt={hotel.hotelName}
                      className="h-full w-full"
                    />
                    <Badge className="absolute left-3 top-3 gap-1 bg-emerald-600 text-white">
                      <CheckCircle2 className="h-3 w-3" /> Verified Stay
                    </Badge>
                    <Badge
                      variant="amber"
                      className="absolute right-3 top-3 bg-white/95 font-mono"
                    >
                      <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                      {hotel.rating || 4.7}
                    </Badge>
                  </div>
                  <div className="p-5">
                    <h3 className="font-display text-lg font-bold">{hotel.hotelName}</h3>
                    <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                      <MapPin className="h-3.5 w-3.5 text-primary" /> {hotel.city}
                    </p>
                    <div className="mt-4 flex items-center justify-between border-t pt-3">
                      <span className="font-mono text-sm font-bold text-foreground">
                        {hotel.pricePerNight}
                      </span>
                      <Button
                        size="sm"
                        onClick={() => setBookingHotel(hotel)}
                        className="uiverse-glow-btn rounded-full px-4"
                      >
                        Book Stay
                      </Button>
                    </div>
                  </div>
                </div>
              </Tilt3DCard>
            ))}
          </div>
        </div>
      )}

      {bookingHotel && (
        <PaymentModal
          open={Boolean(bookingHotel)}
          onOpenChange={(v) => !v && setBookingHotel(null)}
          bookingType="hotel"
          itemTitle={`${bookingHotel.hotelName} (1 Night)`}
          destination={bookingHotel.city}
          amount={Number(bookingHotel.pricePerNightNumber) || 2500}
          currency={bookingHotel.currency || "INR"}
        />
      )}
    </section>
  );
}
