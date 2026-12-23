import { useEffect, useState } from "react";

/**
 * Netflix / JioHotstar-inspired cinematic TripGo. logo intro.
 * Plays smoothly for ~2s on every page load/refresh, then reveals the current page.
 */
export function SplashIntro() {
  const [visible, setVisible] = useState(true);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const fadeTimer = setTimeout(() => setFading(true), 1750);
    const hideTimer = setTimeout(() => setVisible(false), 2250);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#232620] text-[#F4EFEA] transition-opacity duration-500 ${
        fading ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      <div className="pointer-events-none absolute h-80 w-80 rounded-full bg-[#F25C6E]/30 blur-[110px] animate-pulse" />

      <div className="relative flex flex-col items-center gap-5 animate-in zoom-in-90 fade-in duration-700">
        <div className="relative flex h-28 w-28 items-center justify-center rounded-3xl border border-white/15 bg-[#F4EFEA] p-3 shadow-2xl shadow-[#F25C6E]/35">
          <img src="/logo.svg" alt="TripGo." className="h-full w-full object-contain" />
        </div>

        <div className="text-center">
          <h1 className="font-display text-5xl font-extrabold tracking-tight sm:text-6xl">
            TripGo<span className="text-[#F25C6E]">.</span>
          </h1>
          <p className="mt-2 text-xs font-semibold uppercase tracking-[0.38em] text-[#F4EFEA]/75">
            Travel Companion
          </p>
        </div>

        <div className="mt-2 h-1 w-40 overflow-hidden rounded-full bg-white/15">
          <div className="h-full w-full origin-left animate-[shimmer_1.8s_ease-in-out] bg-gradient-to-r from-[#F25C6E] via-amber-300 to-[#F25C6E]" />
        </div>
      </div>

      <button
        type="button"
        onClick={() => setVisible(false)}
        className="mt-10 rounded-full border border-white/20 px-4 py-1.5 text-[11px] font-medium text-white/70 transition hover:bg-white/10 hover:text-white"
      >
        Skip Intro
      </button>
    </div>
  );
}
