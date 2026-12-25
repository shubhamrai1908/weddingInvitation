"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

type Props = {
  count: number;
  /** card height divided by card width */
  aspect: number;
  /** render one card; `w`/`h` are its size in px, `active` is true for the centre card */
  render: (index: number, w: number, h: number, active: boolean) => ReactNode;
  maxCardW?: number;
  /** share of the container width one card takes */
  fill?: number;
  /** height reserved below the cards for dots (and caption if the parent shows one) */
  footer?: number;
  label: string;
  onChange?: (index: number) => void;
  /** accessible names for the dots */
  dotLabel?: (i: number) => string;
  accent?: string;
};

/**
 * Swipeable 3D card carousel: one big centre card, blurred neighbours that tilt away, looping, one card per swipe.
 * Pointer swipe (touch and mouse), arrow buttons, arrow keys and dots. Transforms and opacity only while moving.
 */
export function Carousel3D({ count, aspect, render, maxCardW = 330, fill = 0.64, footer = 54, label, onChange, dotLabel, accent = "#C98A2B" }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 360, h: 520 });
  const [index, setIndex] = useState(0);
  const [drag, setDrag] = useState(0);
  const [dragging, setDragging] = useState(false);
  const st = useRef({ id: -1, x0: 0, y0: 0, moved: false, t0: 0, locked: false });

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  let cw = Math.min(maxCardW, box.w * fill);
  const availH = Math.max(200, box.h - footer);
  if (cw * aspect > availH) cw = availH / aspect;
  const ch = cw * aspect;
  const spacing = cw * 0.66;

  const go = useCallback(
    (to: number) => {
      const n = ((to % count) + count) % count;
      setIndex(n);
      onChange?.(n);
    },
    [count, onChange]
  );

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("[data-nodrag]")) return;
    st.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, moved: false, t0: performance.now(), locked: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const s = st.current;
    if (s.id !== e.pointerId) return;
    const dx = e.clientX - s.x0, dy = e.clientY - s.y0;
    if (!s.locked) {
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        s.locked = true;
        s.moved = true;
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        setDragging(true);
      } else if (Math.abs(dy) > 10) {
        s.id = -1;
        return;
      }
    }
    if (s.locked) setDrag(Math.max(-spacing * 1.2, Math.min(spacing * 1.2, dx)));
  };
  const finish = (e: React.PointerEvent) => {
    const s = st.current;
    if (s.id !== e.pointerId) return;
    const dx = e.clientX - s.x0;
    const v = Math.abs(dx) / Math.max(1, performance.now() - s.t0);
    if (s.locked && (Math.abs(dx) > spacing * 0.28 || v > 0.45)) go(index + (dx < 0 ? 1 : -1));
    s.id = -1;
    setDrag(0);
    setDragging(false);
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") { e.preventDefault(); go(index + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); go(index - 1); }
  };

  // iPhone browsers ignore touch-action: pan-y, take a sideways swipe as a page scroll and send pointercancel, so
  // the cards never move. Once a swipe is clearly sideways, stop the page from scrolling. This needs a non-passive
  // touchmove listener (React's own touch handlers are passive and cannot call preventDefault).
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let x0 = 0, y0 = 0, dir = 0;
    const start = (e: TouchEvent) => { if (e.touches.length !== 1) return; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dir = 0; };
    const move = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const dx = e.touches[0].clientX - x0, dy = e.touches[0].clientY - y0;
      if (!dir && (Math.abs(dx) > 4 || Math.abs(dy) > 4)) dir = Math.abs(dx) > Math.abs(dy) ? 1 : 2;
      if (dir === 1 && e.cancelable) e.preventDefault();
    };
    el.addEventListener("touchstart", start, { passive: true });
    el.addEventListener("touchmove", move, { passive: false });
    return () => { el.removeEventListener("touchstart", start); el.removeEventListener("touchmove", move); };
  }, []);

  const half = count / 2;
  const cards = Array.from({ length: count }, (_, i) => {
    const d = ((i - index + half) % count + count) % count - half; // shortest signed distance, loops
    const f = d + (dragging ? drag / spacing : 0);
    const a = Math.abs(f);
    const hidden = a > 2.45;
    const side = Math.abs(d) >= 1;
    const style: CSSProperties = {
      position: "absolute",
      left: "50%",
      top: 0,
      width: cw,
      height: ch,
      marginLeft: -cw / 2,
      transform: `translate3d(${f * spacing}px, 0, ${-Math.min(a, 2) * 120}px) rotateY(${-f * 26}deg) scale(${1 - Math.min(a, 2) * 0.12})`,
      opacity: hidden ? 0 : Math.max(0.35, 1 - a * 0.3),
      visibility: hidden ? "hidden" : "visible",
      filter: side ? "blur(1.6px)" : "none",
      transition: dragging ? "none" : "transform 0.55s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.4s ease",
      zIndex: 10 - Math.round(a * 2),
      pointerEvents: hidden ? "none" : "auto",
      cursor: side ? "pointer" : "grab",
      willChange: "transform",
    };
    return (
      <div key={i} style={style} role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${count}`} aria-hidden={side ? true : undefined} onClick={() => side && !st.current.moved && go(i)}>
        {render(i, cw, ch, d === 0)}
      </div>
    );
  });

  return (
    <div
      ref={root}
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      tabIndex={0}
      onKeyDown={onKey}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={finish}
      onPointerCancel={finish}
      style={{ position: "relative", width: "100%", height: "100%", touchAction: "pan-y", outline: "none", userSelect: "none" }}
    >
      <div style={{ position: "relative", width: "100%", height: ch, perspective: 1100, perspectiveOrigin: "50% 40%" }}>
        <div style={{ position: "absolute", inset: 0, transformStyle: "preserve-3d" }}>{cards}</div>
        <button data-nodrag aria-label="Previous" onClick={() => go(index - 1)} className="kd-car-arrow" style={{ left: 4 }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
        <button data-nodrag aria-label="Next" onClick={() => go(index + 1)} className="kd-car-arrow" style={{ right: 4 }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 5l7 7-7 7" /></svg>
        </button>
      </div>
      <div data-nodrag style={{ position: "absolute", left: 0, right: 0, top: ch + 14, display: "flex", justifyContent: "center", gap: 8 }}>
        {Array.from({ length: count }, (_, i) => (
          <button key={i} aria-label={dotLabel ? dotLabel(i) : `Slide ${i + 1}`} aria-current={i === index} onClick={() => go(i)} className="kd-dot" style={{ background: i === index ? accent : "rgba(27,36,64,0.22)", width: i === index ? 22 : 8 }} />
        ))}
      </div>
      <span aria-live="polite" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>{`Slide ${index + 1} of ${count}`}</span>
    </div>
  );
}
