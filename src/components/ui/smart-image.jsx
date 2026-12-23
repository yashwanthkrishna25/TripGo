import { useEffect, useState } from "react";
import { resolvePhotoUrl, getImmediateFallbackPhoto } from "@/services/photoService";
import { cn } from "@/lib/utils";

export function SmartImage({
  query,
  category = "place",
  slotIndex = 0,
  alt,
  className,
  directUrl,
}) {
  const [src, setSrc] = useState(
    () => directUrl || getImmediateFallbackPhoto(query, category, slotIndex)
  );

  useEffect(() => {
    let active = true;
    if (directUrl) {
      setSrc(directUrl);
      return;
    }
    resolvePhotoUrl(query, category, slotIndex).then((resolved) => {
      if (active && resolved) {
        setSrc((prev) => (prev !== resolved ? resolved : prev));
      }
    });
    return () => {
      active = false;
    };
  }, [query, category, slotIndex, directUrl]);

  return (
    <div className={cn("relative overflow-hidden bg-muted", className)}>
      <img
        src={src}
        alt={alt || query || "Travel destination"}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => {
          const fallback = getImmediateFallbackPhoto(query, category, slotIndex + 3);
          if (src !== fallback) {
            setSrc(fallback);
          }
        }}
        className="h-full w-full object-cover transition-transform duration-500"
      />
    </div>
  );
}
