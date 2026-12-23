import { cn } from "@/lib/utils";

/**
 * ReactBits-inspired ShinyText metallic shimmer label.
 */
export function ShinyText({ children, className = "" }) {
  return (
    <span
      className={cn(
        "inline-block bg-gradient-to-r from-primary via-amber-400 to-secondary bg-[length:200%_100%] bg-clip-text text-transparent animate-shimmer",
        className
      )}
    >
      {children}
    </span>
  );
}
