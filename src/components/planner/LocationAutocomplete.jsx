import { useEffect, useRef, useState } from "react";
import { Loader2, LocateFixed, MapPin, Navigation, Search, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { detectCurrentLocation, searchLocations } from "@/services/locationService";
import { CURATED_DESTINATIONS } from "@/constants/destinations";
import { cn } from "@/lib/utils";

export function LocationAutocomplete({
  value,
  onChange,
  placeholder = "Search any city, island, or country (e.g., Tokyo, Goa, Paris)",
  variant = "destination", // "origin" | "destination"
  showQuickPicks = true,
  allowDetectLocation = false,
  compact = false,
  inputClassName = "",
}) {
  const [query, setQuery] = useState(value || "");
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const wrapperRef = useRef(null);

  useEffect(() => {
    setQuery(value || "");
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(async () => {
      setSearching(true);
      const hits = await searchLocations(query);
      setResults(hits);
      setSearching(false);
    }, 220);
    return () => clearTimeout(timer);
  }, [query, open]);

  const handleSelect = (item) => {
    setQuery(item.label);
    onChange(item.label);
    setOpen(false);
  };

  const handleDetectLocation = async () => {
    setDetecting(true);
    try {
      const detected = await detectCurrentLocation();
      setQuery(detected.label);
      onChange(detected.label);
      setOpen(false);
      toast.success(`Detected location: ${detected.label}`);
    } catch (err) {
      toast.error(err?.message || "Could not detect your location");
    } finally {
      setDetecting(false);
    }
  };

  const LeadingIcon = variant === "origin" ? Navigation : compact ? MapPin : Search;

  return (
    <div ref={wrapperRef} className={compact ? "relative w-full" : "space-y-3"}>
      <div className="relative flex items-center">
        <LeadingIcon
          className={cn(
            "pointer-events-none absolute left-3.5 h-4 w-4",
            variant === "origin"
              ? "text-secondary"
              : compact
              ? "text-primary"
              : "text-muted-foreground"
          )}
        />
        <Input
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            onChange(e.target.value);
            setOpen(true);
          }}
          placeholder={placeholder}
          className={cn(
            compact
              ? "h-12 rounded-2xl border-0 bg-white/90 pl-10 text-sm font-medium text-[#232620]"
              : "h-12 rounded-xl pl-10 text-base",
            allowDetectLocation ? "pr-24" : "pr-10",
            inputClassName
          )}
        />

        <div className="absolute right-2 flex items-center gap-1">
          {searching && <Loader2 className="h-4 w-4 animate-spin text-primary" />}
          {allowDetectLocation && (
            <button
              type="button"
              onClick={handleDetectLocation}
              disabled={detecting}
              title="Use my current GPS location"
              className="inline-flex items-center gap-1 rounded-full bg-secondary/15 px-2.5 py-1 text-[11px] font-bold text-secondary transition hover:bg-secondary hover:text-white disabled:opacity-60"
            >
              {detecting ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <LocateFixed className="h-3 w-3" />
              )}
              <span className={compact ? "hidden sm:inline" : ""}>
                {detecting ? "..." : "Locate"}
              </span>
            </button>
          )}
        </div>

        {open && results.length > 0 && (
          <div className="absolute left-0 right-0 top-14 z-50 max-h-64 overflow-y-auto rounded-2xl border bg-popover p-1.5 text-popover-foreground shadow-2xl">
            {results.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item)}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition hover:bg-primary/10"
              >
                <MapPin className="h-4 w-4 shrink-0 text-primary" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-foreground">{item.mainText}</p>
                  {item.secondaryText && (
                    <p className="truncate text-xs text-muted-foreground">{item.secondaryText}</p>
                  )}
                </div>
                <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] uppercase text-muted-foreground">
                  {item.source}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Quick Trending Chips */}
      {showQuickPicks && !compact && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 text-amber-500" /> Quick picks:
          </span>
          {CURATED_DESTINATIONS.slice(0, 5).map((dest) => (
            <button
              key={dest.id}
              type="button"
              onClick={() => {
                setQuery(dest.name);
                onChange(dest.name);
              }}
              className="rounded-full border bg-card px-3 py-1 text-xs font-medium text-foreground transition hover:border-primary hover:text-primary"
            >
              {dest.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
