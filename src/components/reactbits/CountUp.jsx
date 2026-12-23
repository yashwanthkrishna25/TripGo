import { useEffect, useState } from "react";

/**
 * ReactBits-inspired smooth animated number counter.
 */
export function CountUp({ to = 0, duration = 1100, suffix = "", prefix = "" }) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    let start = null;
    let rafId;

    const step = (timestamp) => {
      if (!start) start = timestamp;
      const progress = Math.min((timestamp - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(eased * to));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [to, duration]);

  return (
    <span className="tabular-nums">
      {prefix}
      {value.toLocaleString()}
      {suffix}
    </span>
  );
}
