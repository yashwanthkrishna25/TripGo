import { cn } from "@/lib/utils";

/**
 * ReactBits-inspired ambient Aurora gradient backdrop.
 */
export function Aurora({ className }) {
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}
    >
      <div className="animate-aurora absolute -top-24 -left-24 h-96 w-96 rounded-full bg-primary/25 blur-[110px]" />
      <div
        className="animate-aurora absolute top-1/3 -right-24 h-[28rem] w-[28rem] rounded-full bg-secondary/20 blur-[120px]"
        style={{ animationDelay: "3s" }}
      />
      <div
        className="animate-aurora absolute -bottom-24 left-1/3 h-80 w-80 rounded-full bg-amber-500/15 blur-[110px]"
        style={{ animationDelay: "6s" }}
      />
    </div>
  );
}
