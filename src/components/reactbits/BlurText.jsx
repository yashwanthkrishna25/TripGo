import { cn } from "@/lib/utils";

/**
 * ReactBits-inspired BlurText staggered word reveal.
 */
export function BlurText({ text, className = "", delayStep = 55 }) {
  const words = text.split(" ");

  return (
    <span className={cn("inline-flex flex-wrap gap-x-[0.28em]", className)}>
      {words.map((word, idx) => (
        <span
          key={`${word}-${idx}`}
          className="inline-block opacity-0 animate-fade-up"
          style={{ animationDelay: `${idx * delayStep}ms` }}
        >
          {word}
        </span>
      ))}
    </span>
  );
}
