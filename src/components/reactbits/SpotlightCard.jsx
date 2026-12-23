import { useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * ReactBits-inspired SpotlightCard with mouse-tracking radial glow.
 */
export function SpotlightCard({
  children,
  className = "",
  spotlightColor = "rgba(232, 93, 63, 0.14)",
  onClick,
}) {
  const cardRef = useRef(null);
  const [coords, setCoords] = useState({ x: 0, y: 0, opacity: 0 });

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    setCoords({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      opacity: 1,
    });
  };

  return (
    <div
      ref={cardRef}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setCoords((prev) => ({ ...prev, opacity: 1 }))}
      onMouseLeave={() => setCoords((prev) => ({ ...prev, opacity: 0 }))}
      className={cn(
        "relative overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg",
        className
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: coords.opacity,
          background: `radial-gradient(520px circle at ${coords.x}px ${coords.y}px, ${spotlightColor}, transparent 45%)`,
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
