import { useState } from "react";
import { CalendarDays, CheckCircle2, ExternalLink, Hotel, MapPin, Star, Wallet } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SmartImage } from "@/components/ui/smart-image";
import { PaymentModal } from "@/components/checkout/PaymentModal";
import { buildGoogleMapsUrl } from "@/utils/formatters";

export function HotelsSection({ trip }) {
  const hotels = trip?.tripData?.hotels || [];
  const location = trip?.userSelection?.location || "";
  const currency = trip?.userSelection?.currency || trip?.tripData?.budgetBreakdown?.currency || "USD";
  const nights = Math.max(1, (Number(trip?.userSelection?.noOfDays) || 3) - 1);
  const [checkInDate, setCheckInDate] = useState(() => {
    const d = new Date(Date.now() + 86400000);
    return d.toISOString().slice(0, 10);
  });
  const [bookingHotel, setBookingHotel] = useState(null);

  if (!hotels.length) {
    return (
      <div className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground">
        No hotel options found for this trip yet.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 font-display text-2xl font-bold">
            <Hotel className="h-5 w-5 text-secondary" /> Budget-Matched Hotels &amp; Partner Stays
          </h2>
          <p className="text-sm text-muted-foreground">
            Shortlisted for {location} aligned with your {trip?.userSelection?.budgetTier || "selected"}{" "}
            budget. Unlock with a tiny TripGo fee &amp; book rooms directly.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-2xl border bg-card px-3.5 py-2 text-xs shadow-sm">
          <CalendarDays className="h-4 w-4 text-secondary" />
          <span className="font-semibold text-muted-foreground">Check-In:</span>
          <input
            type="date"
            value={checkInDate}
            min={new Date().toISOString().slice(0, 10)}
            onChange={(e) => setCheckInDate(e.target.value)}
            className="bg-transparent font-mono font-bold outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {hotels.map((hotel, idx) => {
          const mapsUrl = buildGoogleMapsUrl({
            name: hotel.hotelName,
            address: hotel.hotelAddress,
            lat: hotel.geoCoordinates?.latitude,
            lng: hotel.geoCoordinates?.longitude,
          });
          const estimatedTotal =
            (Number(hotel.pricePerNightNumber) || 120) * nights;

          return (
            <Card key={`${hotel.hotelName}-${idx}`} className="overflow-hidden hover:shadow-lg">
              <div className="grid h-full sm:grid-cols-5">
                <div className="relative h-48 sm:col-span-2 sm:h-full">
                  <SmartImage
                    query={`${hotel.hotelName} ${location}`}
                    category="hotel"
                    slotIndex={idx}
                    directUrl={hotel.imageUrl}
                    alt={hotel.hotelName}
                    className="h-full w-full"
                  />
                  {hotel.isPartnerHotel && (
                    <Badge className="absolute left-2.5 top-2.5 gap-1 bg-emerald-600 text-white">
                      <CheckCircle2 className="h-3 w-3" /> Partner Stay
                    </Badge>
                  )}
                </div>

                <div className="flex flex-col justify-between p-5 sm:col-span-3">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-lg font-bold leading-snug">
                        {hotel.hotelName}
                      </h3>
                      <Badge variant="amber" className="shrink-0 gap-1 font-mono">
                        <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                        {hotel.rating || "4.5"}
                      </Badge>
                    </div>

                    <p className="mt-1.5 flex items-start gap-1.5 text-xs text-muted-foreground">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                      <span>{hotel.hotelAddress}</span>
                    </p>

                    <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">
                      {hotel.description}
                    </p>

                    {hotel.whyItFits && (
                      <p className="mt-2 rounded-xl bg-secondary/10 px-3 py-1.5 text-xs font-medium text-secondary">
                        {hotel.whyItFits}
                      </p>
                    )}

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {(hotel.amenities || []).slice(0, 3).map((am) => (
                        <Badge key={am} variant="muted" className="text-[11px]">
                          {am}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                    <div>
                      <p className="flex items-center gap-1 font-mono text-sm font-bold text-foreground">
                        <Wallet className="h-3.5 w-3.5 text-primary" />
                        {hotel.pricePerNight || hotel.price}
                      </p>
                      {hotel.totalStayEstimate && (
                        <p className="text-[11px] text-muted-foreground">
                          Est. {nights} nights: {hotel.totalStayEstimate}
                        </p>
                      )}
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
                          setBookingHotel({ ...hotel, estimatedTotal })
                        }
                        className="uiverse-glow-btn rounded-full px-4"
                      >
                        Book
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {bookingHotel && (
        <PaymentModal
          open={Boolean(bookingHotel)}
          onOpenChange={(v) => !v && setBookingHotel(null)}
          bookingType="hotel"
          itemTitle={`${bookingHotel.hotelName} (${nights} Nights)`}
          destination={location}
          tripId={trip?.id || ""}
          tripData={trip?.tripData}
          tripBudget={trip?.userSelection?.budgetAmount || 0}
          partnerUpiId={bookingHotel.partnerUpiId || ""}
          travelDate={checkInDate}
          seatPreference={`${nights} Night(s) Deluxe Stay`}
          amount={bookingHotel.estimatedTotal}
          currency={currency}
          guests={trip?.userSelection?.travelerCount || 2}
        />
      )}
    </div>
  );
}
