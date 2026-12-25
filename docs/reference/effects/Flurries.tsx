"use client";

import { useEffect, useRef } from "react";
import { SnowEngine } from "./snowEngine";

type Props = { count?: number; size?: number; turbulence?: number };

/**
 * Hero snow flurries: replaces the flock of birds with a transparent canvas of bigger, bokeh-heavy flakes,
 * stronger gusts and a cursor that pushes them away. Same box as the old bird canvas.
 */
export function Flurries({ count = 70, size = 1.25, turbulence = 1.7 }: Props) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText = "position:absolute;inset:0;pointer-events:none";
    el.appendChild(canvas);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const touch = window.matchMedia("(pointer: coarse)").matches;
    const eng = new SnowEngine(canvas, { count, size, fall: 46, drift: 26, turbulence, scrollStreak: 0, pointerRadius: touch ? 0 : 130, bands: [0.28, 0.4, 0.32] });
    eng.reduced = reduced;
    const fit = () => eng.resize(el.clientWidth || 400, el.clientHeight || 400, window.devicePixelRatio || 1);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const z = r.width / (el.clientWidth || r.width);
      eng.setPointer((e.clientX - r.left) / z, (e.clientY - r.top) / z);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? eng.start() : eng.stop()), { rootMargin: "100px" });
    io.observe(el);
    return () => {
      eng.destroy();
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      canvas.remove();
    };
  }, [count, size, turbulence]);
  return <div ref={host} style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden", pointerEvents: "none" }} />;
}
