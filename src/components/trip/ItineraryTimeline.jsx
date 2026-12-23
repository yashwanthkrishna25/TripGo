import { useState } from "react";
import {
  Clock,
  CloudRain,
  ExternalLink,
  Lightbulb,
  Loader2,
  MessageSquareText,
  Navigation,
  Sun,
  Ticket,
} from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SmartImage } from "@/components/ui/smart-image";
import { invokeMultiProviderAI } from "@/services/llmRouter";
import { buildGoogleMapsUrl, extractJsonFromAI } from "@/utils/formatters";

export function ItineraryTimeline({ trip, onAskAI, onUpdateTrip }) {
  const itinerary = trip?.tripData?.itinerary || [];
  const location = trip?.userSelection?.location || "";
  const [selectedDay, setSelectedDay] = useState("all");
  const [swappingDay, setSwappingDay] = useState(null);

  const handleSmartRainSwap = async (dayObj) => {
    if (!onUpdateTrip || swappingDay) return;
    setSwappingDay(dayObj.day);
    try {
      const prompt = `Suggest a Rain / Rush Indoor Smart Swap for Day ${dayObj.day} in "${location}". Return ONLY valid JSON with key "places": array of 3 real indoor museums, covered markets, cultural halls, or iconic cafes inside "${location}" with fields: "timeSlot", "placeName", "placeDetails", "ticketPricing", "travelTime", "timeSpent", "bestTimeToVisit", "proTip", "geoCoordinates": {"latitude": 0, "longitude": 0}.`;
      const { text } = await invokeMultiProviderAI({
        messages: [{ role: "user", content: prompt }],
        jsonMode: true,
      });
      const parsed = extractJsonFromAI(text);
      if (Array.isArray(parsed?.places) && parsed.places.length) {
        await onUpdateTrip(dayObj.day, parsed.places, `${dayObj.theme} (Smart Rain/Indoor Swap)`);
        toast.success(`Swapped Day ${dayObj.day} stops with indoor & crowd-smart alternatives!`);
      } else {
        toast.error("Could not parse swapped itinerary stops");
      }
    } catch {
      toast.error("Smart Day Swap could not connect to AI right now.");
    } finally {
      setSwappingDay(null);
    }
  };

  if (!itinerary.length) {
    return (
      <div className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground">
        No daily itinerary stops found.
      </div>
    );
  }

  const visibleDays =
    selectedDay === "all"
      ? itinerary
      : itinerary.filter((d) => String(d.day) === String(selectedDay));

  return (
    <div className="space-y-6">
      {/* Day Selector Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSelectedDay("all")}
          className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
            selectedDay === "all"
              ? "border-primary bg-primary text-primary-foreground"
              : "bg-card text-muted-foreground hover:text-foreground"
          }`}
        >
          All {itinerary.length} Days
        </button>
        {itinerary.map((d) => (
          <button
            key={d.day}
            type="button"
            onClick={() => setSelectedDay(d.day)}
            className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
              String(selectedDay) === String(d.day)
                ? "border-primary bg-primary text-primary-foreground"
                : "bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            Day {d.day}
          </button>
        ))}
      </div>

      {/* Days */}
      <div className="space-y-10">
        {visibleDays.map((dayObj) => (
          <div key={dayObj.day} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
              <div>
                <Badge className="mb-1">Day {dayObj.day}</Badge>
                <h3 className="font-display text-2xl font-extrabold">
                  {dayObj.theme || `Exploring ${location}`}
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {dayObj.bestTimeSummary && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <Sun className="h-4 w-4 text-amber-500" />
                    {dayObj.bestTimeSummary}
                  </span>
                )}
                {onUpdateTrip && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={swappingDay === dayObj.day}
                    onClick={() => handleSmartRainSwap(dayObj)}
                    className="no-print h-8 gap-1.5 rounded-full text-xs"
                  >
                    {swappingDay === dayObj.day ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CloudRain className="h-3.5 w-3.5 text-secondary" />
                    )}
                    Rain / Rush? Smart Swap
                  </Button>
                )}
              </div>
            </div>

            <div className="relative space-y-5 pl-6 before:absolute before:bottom-3 before:left-2.5 before:top-3 before:w-0.5 before:bg-border">
              {(dayObj.places || []).map((place, idx) => {
                const mapsUrl = buildGoogleMapsUrl({
                  name: place.placeName,
                  address: location,
                  lat: place.geoCoordinates?.latitude,
                  lng: place.geoCoordinates?.longitude,
                });
                const isDiningStop =
                  /(dinner|lunch|breakfast|brunch|cafe|restaurant|karim|bhavan|paranthe|biryani|bistro|kitchen|dhaba|food|street food)/i.test(
                    `${place.placeName || ""} ${place.placeDetails || ""}`
                  );

                return (
                  <div key={`${place.placeName}-${idx}`} className="relative">
                    <span className="absolute -left-6 top-6 flex h-5 w-5 items-center justify-center rounded-full border-2 border-primary bg-background text-[10px] font-bold text-primary">
                      {idx + 1}
                    </span>

                    <Card className="overflow-hidden hover:shadow-md">
                      <div className="grid sm:grid-cols-12">
                        <div className="h-44 sm:col-span-4 sm:h-full">
                          <SmartImage
                            query={`${place.placeName} ${location}`}
                            category={isDiningStop ? "restaurant" : "place"}
                            slotIndex={(dayObj.day - 1) * 5 + idx}
                            alt={place.placeName}
                            className="h-full w-full"
                          />
                        </div>

                        <div className="flex flex-col justify-between p-5 sm:col-span-8">
                          <div>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-primary">
                                <Clock className="h-3.5 w-3.5" />
                                {place.timeSlot || "Flexible"}
                              </span>
                              <div className="flex flex-wrap gap-2">
                                {place.timeSpent && (
                                  <Badge variant="muted">{place.timeSpent}</Badge>
                                )}
                                {place.ticketPricing && (
                                  <Badge variant="secondary" className="gap-1 font-mono">
                                    <Ticket className="h-3 w-3" />
                                    {place.ticketPricing}
                                  </Badge>
                                )}
                              </div>
                            </div>

                            <h4 className="mt-2 font-display text-lg font-bold">
                              {place.placeName}
                            </h4>
                            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                              {place.placeDetails}
                            </p>

                            {place.proTip && (
                              <div className="mt-3 flex items-start gap-2 rounded-xl bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
                                <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                <span>{place.proTip}</span>
                              </div>
                            )}
                          </div>

                          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                              <Navigation className="h-3.5 w-3.5 text-secondary" />
                              {place.travelTime || "Short transit"} • Best:{" "}
                              {place.bestTimeToVisit || "Daytime"}
                            </span>

                            <div className="flex items-center gap-2">
                              {onAskAI && (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => onAskAI(place.placeName, dayObj.day)}
                                  className="gap-1 rounded-full text-xs text-secondary"
                                >
                                  <MessageSquareText className="h-3.5 w-3.5" />
                                  Ask AI
                                </Button>
                              )}
                              <a href={mapsUrl} target="_blank" rel="noreferrer">
                                <Button size="sm" variant="outline" className="gap-1.5 rounded-full">
                                  Directions <ExternalLink className="h-3.5 w-3.5" />
                                </Button>
                              </a>
                            </div>
                          </div>
                        </div>
                      </div>
                    </Card>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
