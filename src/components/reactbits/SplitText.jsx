import { useEffect, useRef } from "react";
import gsap from "gsap";
import { cn } from "@/lib/utils";

/**
 * ReactBits-style GSAP SplitText character/word reveal component.
 */
export function SplitText({
  text = "",
  className = "",
  delay = 40,
  duration = 0.6,
}) {
  const containerRef = useRef(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const words = el.querySelectorAll(".split-word");
    gsap.fromTo(
      words,
      { opacity: 0, y: 24, rotateX: -20 },
      {
        opacity: 1,
        y: 0,
        rotateX: 0,
        duration,
        stagger: delay / 1000,
        ease: "power3.out",
      }
    );
  }, [text, delay, duration]);

  return (
    <span ref={containerRef} className={cn("inline-flex flex-wrap gap-x-[0.26em]", className)}>
      {text.split(" ").map((word, i) => (
        <span key={`${word}-${i}`} className="split-word inline-block will-change-transform">
          {word}
        </span>
      ))}
    </span>
  );
}
