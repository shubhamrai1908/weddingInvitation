"use client";

import { useEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import wedding from "../wedding.json";
import { useStage } from "../stage";
import { downloadIcs, type CalEvent } from "./calendar";

const GOLD = "#C98A2B";

const ev: CalEvent = {
  uid: `${wedding.couple.groom.name}-${wedding.couple.bride.name}-vivah`.toLowerCase(),
  title: `Wedding of ${wedding.couple.groom.name} and ${wedding.couple.bride.name}`,
  startISO: wedding.wedding.startISO,
  endISO: wedding.wedding.endISO,
  location: `${wedding.wedding.venueName}, ${wedding.wedding.address}`,
  description: `${wedding.invitationLine}.`,
};

function useCountdown(iso: string) {
  const [t, setT] = useState<string | null>(null);
  useEffect(() => {
    const target = new Date(iso).getTime();
    const tick = () => {
      const ms = Math.max(0, target - Date.now());
      const d = Math.floor(ms / 86400000), h = Math.floor((ms % 86400000) / 3600000), m = Math.floor((ms % 3600000) / 60000), s = Math.floor((ms % 60000) / 1000);
      setT(`${d} days · ${h} hrs · ${m} min`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [iso]);
  return t;
}

const PETALS = ["#F2B544", "#E09A3E", "#FFFFFF", "#A9C7DE", "#C98A2B"];

/**
 * Pull-to-reveal scroll for the invitation arch: a wooden rod, a rolled paper scroll and a marigold tassel.
 * Drag (or tap / press Enter on) the tassel and the paper unrolls to show the invitation, date, countdown and Add to calendar.
 */
export function PullScroll() {
  const root = useRef<HTMLDivElement>(null);
  const paperEl = useRef<HTMLDivElement>(null);
  const [natH, setNatH] = useState(0);
  const [box, setBox] = useState({ w: 300, h: 500 });
  const [open, setOpen] = useState(false);
  const [touched, setTouched] = useState(false);
  const [burst, setBurst] = useState<{ id: number; items: { dx: number; dy: number; rot: number; delay: number }[] }>({ id: 0, items: [] });
  const sheetH = useMotionValue(0);
  const { shift } = useStage();
  const gesture = useRef({ id: -1, y0: 0, h0: 0, moved: false, t0: 0 });
  const count = useCountdown(wedding.wedding.startISO);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const u = Math.min(1.3, Math.max(0.85, box.w / 300));
  useEffect(() => {
    const el = paperEl.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setNatH(el.offsetHeight));
    ro.observe(el);
    setNatH(el.offsetHeight);
    return () => ro.disconnect();
  }, []);
  const max = natH || 400 * u; // height of the unrolled paper (measured, so any width fits); the page makes room for it
  const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const settle = (to: number) => {
    animate(sheetH, to, { duration: reduced ? 0.01 : 0.85, ease: [0.2, 0.8, 0.2, 1] });
    const nowOpen = to > 0;
    setOpen(nowOpen);
    if (nowOpen && !reduced) {
      // random particle spread is decided here (an event), not while rendering
      const items = Array.from({ length: 30 }, (_, k) => {
        const a = (k / 30) * Math.PI * 2 + Math.random() * 0.4, r = 90 + Math.random() * 170;
        return { dx: Math.cos(a) * r, dy: Math.sin(a) * r * 0.8 - 40, rot: Math.random() * 540 - 270, delay: Math.random() * 0.12 };
      });
      setBurst((b) => ({ id: b.id + 1, items }));
    }
  };

  const down = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    gesture.current = { id: e.pointerId, y0: e.clientY, h0: sheetH.get(), moved: false, t0: performance.now() };
    setTouched(true);
  };
  const move = (e: React.PointerEvent) => {
    const g = gesture.current;
    if (g.id !== e.pointerId) return;
    const dy = e.clientY - g.y0;
    if (Math.abs(dy) > 6) g.moved = true;
    // the paper follows the finger at 1.6x so a short pull already shows a clear preview
    if (g.moved) sheetH.set(Math.max(0, Math.min(max, g.h0 + dy * 1.6)));
  };
  const up = (e: React.PointerEvent) => {
    const g = gesture.current;
    if (g.id !== e.pointerId) return;
    g.id = -1;
    if (!g.moved) return settle(sheetH.get() > max * 0.5 ? 0 : max);
    // a deliberate pull (more than 24 px, or a quick flick) always finishes; it never snaps back
    const dy = e.clientY - g.y0, v = dy / Math.max(1, performance.now() - g.t0);
    if (g.h0 > 0) settle(dy < -24 || v < -0.35 ? 0 : max);
    else settle(dy > 24 || v > 0.35 ? max : 0);
  };
  const key = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setTouched(true); settle(sheetH.get() > max * 0.5 ? 0 : max); }
  };

  const clipH = useTransform(sheetH, (v) => v);
  // everything below the arch moves down as the paper unrolls
  useEffect(() => sheetH.on("change", (v) => shift.set(v)), [sheetH, shift]);
  useEffect(() => () => shift.set(0), [shift]);
  const hint = !touched && !open;

  return (
    <div ref={root} className="kd-scroll" style={{ ["--u" as string]: u }}>
      {/* wooden rod */}
      <div className="kd-rod" style={{ height: 24 * u }}>
        <i className="kd-cap" style={{ left: -4 * u }} /><i className="kd-cap" style={{ right: -4 * u }} />
      </div>
      {/* the paper (revealed from the top as it unrolls) */}
      <motion.div className="kd-sheet" style={{ height: clipH }} id="kd-sheet" aria-hidden={!open}>
        <div className="kd-paper" ref={paperEl}>
          <p className="kd-s-kicker">Save the Date</p>
          <p className="kd-s-invite">{wedding.invitationLine}.</p>
          <p className="kd-s-parents"><b>{wedding.couple.groom.name}</b> {wedding.couple.groom.relation} {wedding.couple.groom.parents}</p>
          <p className="kd-s-parents"><b>{wedding.couple.bride.name}</b> {wedding.couple.bride.relation} {wedding.couple.bride.parents}</p>
          <span className="kd-s-rule" aria-hidden />
          <p className="kd-s-date">{wedding.wedding.dateLabel}</p>
          <p className="kd-s-sub">Pheras at {wedding.wedding.pheraTime}</p>
          <p className="kd-s-venue"><b>{wedding.wedding.venueName}</b><br />{wedding.wedding.address}</p>
          <p className="kd-s-count" aria-live="off">{count ?? " "}</p>
          <div className="kd-s-actions">
            <button type="button" className="kd-pill kd-pill-solid" tabIndex={open ? 0 : -1} onClick={() => downloadIcs([ev], "wedding.ics")}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M8 3v4M16 3v4M3 10h18M12 14v4M10 16h4" /></svg>
              Add to calendar
            </button>
          </div>
        </div>
        <span className="kd-sheet-shade" aria-hidden />
      </motion.div>
      {/* roller + tassel: pull down to unroll */}
      <div className="kd-roller" style={{ height: 40 * u, touchAction: "none", cursor: "grab" }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}><i className="kd-cap" style={{ left: -2 * u }} /><i className="kd-cap" style={{ right: -2 * u }} /></div>
      <button
        type="button"
        className="kd-tassel"
        aria-expanded={open}
        aria-controls="kd-sheet"
        aria-label={open ? "Roll up the invitation scroll" : "Pull the tassel to unroll the invitation scroll"}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onKeyDown={key}
        style={{ height: 70 * u, width: 54 * u }}
      >
        <svg viewBox="0 0 54 70" width="100%" height="100%" aria-hidden>
          <line x1="27" y1="0" x2="27" y2="26" stroke={GOLD} strokeWidth="2.4" />
          <circle cx="27" cy="29" r="5" fill="#E09A3E" stroke={GOLD} />
          <path d="M27 34c-9 0-12 9-11 18 1 6 3 12 5 16h12c2-4 4-10 5-16 1-9-2-18-11-18z" fill="#F2A33C" stroke="#C97A18" strokeWidth="1.4" />
          {[18, 23, 28, 33, 38].map((x) => <path key={x} d={`M${x} 46v22`} stroke="#C97A18" strokeWidth="1" opacity="0.6" />)}
        </svg>
        {hint && (
          <span className="kd-finger" aria-hidden>
            <svg viewBox="0 0 24 24" width={26 * u} height={26 * u} fill="#F4F8FC" stroke="#1D2740" strokeWidth="1.4" strokeLinejoin="round"><path d="M9 11V5a1.6 1.6 0 0 1 3.2 0v5l3 .7a2 2 0 0 1 1.6 2l-.4 5.4A3 3 0 0 1 13.4 21H11a3 3 0 0 1-2.4-1.2L5.8 16a1.5 1.5 0 0 1 2.3-1.9L9 15z" /></svg>
            <em>Pull</em>
          </span>
        )}
      </button>
      {/* on to the events */}
      <div className="kd-next" style={{ height: 78 * u }}>
        <p>On the following events</p>
        <svg width={20 * u} height={20 * u} viewBox="0 0 24 24" fill="none" stroke="#1B2440" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="kd-chev"><path d="M6 9l6 6 6-6" /></svg>
      </div>
      {/* celebration burst (marigold petals and snow crystals) */}
      {burst.id > 0 && (
        <span className="kd-burst" key={burst.id} aria-hidden>
          {burst.items.map((p, k) => (
            <i key={k} style={{ ["--dx" as string]: `${p.dx * u}px`, ["--dy" as string]: `${p.dy * u}px`, ["--rot" as string]: `${p.rot}deg`, background: PETALS[k % PETALS.length], animationDelay: `${p.delay}s` }} />
          ))}
        </span>
      )}
    </div>
  );
}
