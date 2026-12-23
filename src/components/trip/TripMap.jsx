import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import { Hotel, Landmark, MapPin, UtensilsCrossed } from "lucide-react";
import { Card } from "@/components/ui/card";

const MARKER_COLORS = {
  hotel: "#0D9488",
  restaurant: "#D97706",
  place: "#E85D3F",
};

export function TripMap({ trip }) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const layerGroupRef = useRef(null);

  const [filters, setFilters] = useState({
    hotel: true,
    restaurant: true,
    place: true,
  });

  const markers = useMemo(() => {
    const list = [];
    const tripData = trip?.tripData || {};

    (tripData.hotels || []).forEach((h) => {
      const lat = Number(h.geoCoordinates?.latitude);
      const lng = Number(h.geoCoordinates?.longitude);
      if (Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0)) {
        list.push({
          type: "hotel",
          title: h.hotelName,
          subtitle: `${h.pricePerNight || ""} • Rating ${h.rating || "4.5"}`,
          address: h.hotelAddress,
          lat,
          lng,
        });
      }
    });

    (tripData.restaurants || []).forEach((r) => {
      const lat = Number(r.geoCoordinates?.latitude);
      const lng = Number(r.geoCoordinates?.longitude);
      if (Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0)) {
        list.push({
          type: "restaurant",
          title: r.name,
          subtitle: `${r.cuisine || ""} • ${r.avgCostPerPerson || ""}`,
          address: r.address,
          lat,
          lng,
        });
      }
    });

    (tripData.itinerary || []).forEach((dayObj) => {
      (dayObj.places || []).forEach((p) => {
        const lat = Number(p.geoCoordinates?.latitude);
        const lng = Number(p.geoCoordinates?.longitude);
        if (Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0)) {
          list.push({
            type: "place",
            title: `Day ${dayObj.day}: ${p.placeName}`,
            subtitle: `${p.timeSlot || ""} • ${p.ticketPricing || ""}`,
            address: trip?.userSelection?.location || "",
            lat,
            lng,
          });
        }
      });
    });

    return list;
  }, [trip]);

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [48.8566, 2.3522],
      zoom: 12,
      scrollWheelZoom: false,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = layerGroupRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    const visible = markers.filter((m) => filters[m.type]);
    const bounds = [];

    visible.forEach((m) => {
      const color = MARKER_COLORS[m.type] || MARKER_COLORS.place;
      const marker = L.circleMarker([m.lat, m.lng], {
        radius: 9,
        fillColor: color,
        color: "#ffffff",
        weight: 2.5,
        opacity: 1,
        fillOpacity: 0.95,
      });

      const googleUrl = `https://www.google.com/maps/search/?api=1&query=${m.lat},${m.lng}`;
      marker.bindPopup(
        `<div style="min-width:190px;font-family:Inter,sans-serif">
          <div style="font-size:10px;text-transform:uppercase;font-weight:700;color:${color}">${m.type}</div>
          <div style="font-size:14px;font-weight:700;margin:2px 0">${m.title}</div>
          <div style="font-size:12px;color:#64748b;margin-bottom:6px">${m.subtitle}</div>
          <a href="${googleUrl}" target="_blank" rel="noreferrer" style="font-size:12px;font-weight:600;color:#E85D3F;text-decoration:none">Open in Google Maps &rarr;</a>
        </div>`
      );
      marker.addTo(layer);
      bounds.push([m.lat, m.lng]);
    });

    if (bounds.length > 0) {
      map.fitBounds(bounds, { padding: [45, 45], maxZoom: 14 });
    }
    setTimeout(() => map.invalidateSize(), 120);
  }, [markers, filters]);

  const toggleFilter = (key) => {
    setFilters((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-display text-2xl font-bold">
            <MapPin className="h-5 w-5 text-primary" /> Interactive Trip Map
          </h2>
          <p className="text-sm text-muted-foreground">
            Click any pin to view prices, timing, and direct Google Maps directions.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => toggleFilter("hotel")}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
              filters.hotel
                ? "border-secondary bg-secondary/10 text-secondary"
                : "text-muted-foreground opacity-60"
            }`}
          >
            <Hotel className="h-3.5 w-3.5" /> Hotels
          </button>
          <button
            type="button"
            onClick={() => toggleFilter("restaurant")}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
              filters.restaurant
                ? "border-amber-500 bg-amber-500/10 text-amber-600"
                : "text-muted-foreground opacity-60"
            }`}
          >
            <UtensilsCrossed className="h-3.5 w-3.5" /> Restaurants
          </button>
          <button
            type="button"
            onClick={() => toggleFilter("place")}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
              filters.place
                ? "border-primary bg-primary/10 text-primary"
                : "text-muted-foreground opacity-60"
            }`}
          >
            <Landmark className="h-3.5 w-3.5" /> Sights
          </button>
        </div>
      </div>

      <Card className="overflow-hidden">
        <div ref={mapContainerRef} className="h-[480px] w-full z-0" />
      </Card>
    </div>
  );
}
