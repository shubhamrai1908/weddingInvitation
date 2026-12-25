"use client";

import { useEffect, useRef, useState } from "react";
import wedding from "../wedding.json";

const SPARK = Array.from({ length: 16 }, (_, i) => ({ x: (i * 53 + 11) % 97, y: (i * 37 + 7) % 91, s: 3 + (i % 4), d: (i * 0.43) % 3.2 }));

/** Grand Reception: a deep midnight card with gold type, twinkling stars and a Brahma Kamal that blooms in two corners. */
export function ReceptionCard() {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const r = wedding.reception;
  return (
    <div ref={ref} className={`kd-recv${seen ? " is-in" : ""}`}>
      <span className="kd-recv-frame" aria-hidden />
      {SPARK.map((p, i) => <i key={i} className="kd-star" aria-hidden style={{ left: `${p.x}%`, top: `${p.y}%`, width: p.s, height: p.s, animationDelay: `${p.d}s` }} />)}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="kd-bloom kd-bloom-a" src="images/kamal-flower.webp" alt="" aria-hidden draggable={false} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="kd-bloom kd-bloom-b" src="images/kamal-flower.webp" alt="" aria-hidden draggable={false} />
      <div className="kd-recv-body">
        <p className="kd-recv-kicker">{r.kicker}</p>
        <h3 className="kd-recv-title">{r.title}</h3>
        <span className="kd-recv-rule" aria-hidden />
        <p className="kd-recv-date">{r.dateLabel}</p>
        <p className="kd-recv-line">{r.time}</p>
        <p className="kd-recv-line">{r.place}</p>
        <p className="kd-recv-dress"><span>Dress code</span> {r.dress}</p>
      </div>
    </div>
  );
}
