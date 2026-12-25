"use client";

import { useEffect, useRef } from "react";
import { SnowEngine } from "./snowEngine";

/** Section-by-section snow intensity along the page (0..1 of the scrollable height). */
const CURVE: [number, number][] = [
  [0, 0.5], [0.08, 0.6], [0.16, 0.8], [0.3, 0.85], [0.42, 0.5], [0.55, 0.55],
  [0.62, 1.0], [0.72, 0.95], [0.82, 0.65], [0.92, 1.0], [0.96, 1.3], [1, 1.1],
];
const intensityAt = (p: number) => {
  for (let i = 1; i < CURVE.length; i++) {
    if (p <= CURVE[i][0]) {
      const [x0, y0] = CURVE[i - 1], [x1, y1] = CURVE[i];
      return y0 + ((y1 - y0) * (p - x0)) / Math.max(1e-6, x1 - x0);
    }
  }
  return CURVE[CURVE.length - 1][1];
};

/**
 * Fixed, pointer-transparent snowfall over the whole page. Gentle in the hero, richer at the couple message,
 * a soft blizzard pulse at the countdown; streaks with scrolling, flakes shy away from the cursor.
 */
export function SnowField() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const touch = window.matchMedia("(pointer: coarse)").matches;
    const area = window.innerWidth * window.innerHeight;
    const count = Math.round(Math.min(1400, Math.max(260, area / (touch ? 950 : 1000))));
    const eng = new SnowEngine(canvas, { count, size: touch ? 0.9 : 1, fall: 78, drift: 15, turbulence: 1, scrollStreak: reduced ? 0 : 0.35, pointerRadius: touch ? 0 : 110 });
    eng.reduced = reduced;
    const fit = () => eng.resize(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1);
    fit();
    const onScroll = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      eng.setScroll(window.scrollY);
      eng.setIntensity(intensityAt(window.scrollY / max));
    };
    onScroll();
    const onMove = (e: PointerEvent) => eng.setPointer(e.clientX, e.clientY);
    const onLeave = () => eng.setPointer(-9999, -9999);
    const onVis = () => (document.hidden ? eng.stop() : eng.start());
    window.addEventListener("resize", fit);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", onVis);
    eng.start();
    return () => {
      eng.destroy();
      window.removeEventListener("resize", fit);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);
  return <canvas ref={ref} aria-hidden data-layer="fx-snow-field" style={{ position: "fixed", inset: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 40 }} />;
}
