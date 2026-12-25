"use client";

import { useEffect, useRef } from "react";

type P = { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; hue: 0 | 1; rot: number; spin: number };

/**
 * A small, tasteful trail of ice and gold sparkles behind the mouse. Desktop (fine pointer) only,
 * switched off for touch and for prefers-reduced-motion. Runs its animation loop only while sparkles are alive.
 */
export function CursorSparkle() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    if (!window.matchMedia("(pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d")!;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0, h = 0, raf = 0, last = 0, lx = -1, ly = -1, acc = 0;
    const ps: P[] = [];
    const fit = () => {
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      canvas.style.width = w + "px"; canvas.style.height = h + "px";
    };
    fit();
    const star = (x: number, y: number, r: number, rot: number) => {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = rot + (i * Math.PI) / 4;
        const rr = i % 2 ? r * 0.28 : r;
        ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
      ctx.closePath();
    };
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      for (let i = ps.length - 1; i >= 0; i--) {
        const p = ps[i];
        p.life += dt;
        if (p.life >= p.max) { ps.splice(i, 1); continue; }
        p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 38 * dt; p.rot += p.spin * dt;
        const t = p.life / p.max;
        const a = (1 - t) * (1 - t);
        ctx.globalAlpha = a;
        ctx.shadowBlur = 8;
        ctx.shadowColor = p.hue ? "rgba(242,181,68,0.9)" : "rgba(169,199,222,0.95)";
        ctx.fillStyle = p.hue ? "#FFE3A0" : "#FFFFFF";
        star(p.x, p.y, p.size * (1 - t * 0.5), p.rot);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (ps.length) raf = requestAnimationFrame(frame);
      else { raf = 0; ctx.clearRect(0, 0, w, h); }
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== "mouse") return;
      if (lx >= 0) acc += Math.hypot(e.clientX - lx, e.clientY - ly);
      lx = e.clientX; ly = e.clientY;
      while (acc > 26 && ps.length < 60) {
        acc -= 26;
        ps.push({ x: lx + (Math.random() - 0.5) * 8, y: ly + (Math.random() - 0.5) * 8, vx: (Math.random() - 0.5) * 34, vy: -8 + Math.random() * 12, life: 0, max: 0.55 + Math.random() * 0.5, size: 3 + Math.random() * 3.5, hue: Math.random() < 0.3 ? 1 : 0, rot: Math.random() * 3, spin: (Math.random() - 0.5) * 4 });
      }
      if (!raf && ps.length) { last = performance.now(); raf = requestAnimationFrame(frame); }
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("resize", fit);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", fit);
      cancelAnimationFrame(raf);
    };
  }, []);
  return <canvas ref={ref} aria-hidden data-layer="fx-cursor-sparkle" style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 41 }} />;
}
