"use client";

import wedding from "../wedding.json";
import { Carousel3D } from "./Carousel3D";
import { downloadIcs, type CalEvent } from "./calendar";

type Fn = (typeof wedding.functions)[number];

/** Small animated icon per function (CSS-animated SVG, a few elements each). */
function Motif({ kind, size }: { kind: string; size: number }) {
  const common = { width: size, height: size, viewBox: "0 0 48 48", fill: "none", stroke: "#C98A2B", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  switch (kind) {
    case "marigold":
      return (
        <svg {...common} className="kd-ico-spin">
          {Array.from({ length: 10 }, (_, i) => <ellipse key={i} cx="24" cy="11" rx="4" ry="8" fill="#F2B544" fillOpacity="0.85" transform={`rotate(${i * 36} 24 24)`} />)}
          <circle cx="24" cy="24" r="5" fill="#E09A3E" />
        </svg>
      );
    case "henna":
      return (
        <svg {...common} className="kd-ico-sway">
          <path d="M24 42c-8-4-12-11-8-19 2-4 7-6 9-10 3 4 4 8 2 12-1 3-5 4-4 8" />
          <path d="M24 42c8-4 12-11 8-19" />
          <circle cx="24" cy="12" r="2" fill="#C98A2B" /><circle cx="16" cy="30" r="1.6" fill="#C98A2B" /><circle cx="33" cy="30" r="1.6" fill="#C98A2B" />
        </svg>
      );
    case "music":
      return (
        <svg {...common} className="kd-ico-bob">
          <path d="M18 34V12l18-4v22" /><ellipse cx="14" cy="34" rx="5" ry="4" fill="#C98A2B" /><ellipse cx="32" cy="30" rx="5" ry="4" fill="#C98A2B" />
        </svg>
      );
    case "lamps":
      return (
        <svg {...common}>
          <path d="M8 34h32l-4 6H12z" fill="#C98A2B" fillOpacity="0.35" />
          <path className="kd-ico-flame" d="M24 10c6 7 6 12 0 16-6-4-6-9 0-16z" fill="#F2B544" stroke="#E09A3E" />
          <path d="M12 30c4-3 8-3 12 0 4-3 8-3 12 0" />
        </svg>
      );
    case "fire":
      return (
        <svg {...common}>
          <path className="kd-ico-flame" d="M24 6c8 8 12 14 8 22-2 4-6 7-8 7s-6-3-8-7c-4-8 0-14 8-22z" fill="#E09A3E" fillOpacity="0.9" stroke="#C98A2B" />
          <path className="kd-ico-flame" style={{ animationDelay: "0.4s" }} d="M24 20c4 5 5 8 3 11-1 2-2 3-3 3s-2-1-3-3c-2-3-1-6 3-11z" fill="#F7E2A0" stroke="none" />
          <path d="M10 42h28" />
        </svg>
      );
    default: // peak
      return (
        <svg {...common}>
          <path d="M4 38l12-20 8 12 6-9 14 17z" fill="#A9C7DE" fillOpacity="0.55" />
          <path className="kd-ico-twinkle" d="M36 10l1.6 4.4L42 16l-4.4 1.6L36 22l-1.6-4.4L30 16l4.4-1.6z" fill="#F2B544" stroke="none" />
        </svg>
      );
  }
}

const cal = (f: Fn): CalEvent => ({
  uid: `${wedding.couple.groom.name}-${wedding.couple.bride.name}-${f.id}`.toLowerCase(),
  title: `${f.title}: ${wedding.couple.groom.name} weds ${wedding.couple.bride.name}`,
  startISO: f.startISO,
  endISO: f.endISO,
  location: `${wedding.wedding.venueName}, ${wedding.wedding.address}`,
  description: `Dress code: ${f.dress}`,
});

/** The wedding functions as a swipeable 3D carousel; every card can be added to the visitor's calendar. */
export function EventCarousel() {
  const fns = wedding.functions;
  return (
    <Carousel3D
      count={fns.length}
      aspect={1.4}
      maxCardW={340}
      fill={0.66}
      footer={50}
      label="Wedding functions"
      dotLabel={(i) => fns[i].title}
      render={(i, w, _h, active) => {
        const f = fns[i];
        const u = w / 300;
        return (
          <article className="kd-ev" style={{ ["--u" as string]: u }}>
            <div className="kd-ev-img" style={{ backgroundImage: `url(images/event-${f.id}.webp)` }}>
              <span className="kd-ev-icon"><Motif kind={f.motif} size={Math.round(46 * u)} /></span>
            </div>
            <div className="kd-ev-body">
              <h3 className="kd-ev-title" style={{ color: "#9C531F" }}>{f.title}</h3>
              <p className="kd-ev-line kd-ev-day">{f.day} · {f.dateLabel}</p>
              <p className="kd-ev-line">{f.time}</p>
              <p className="kd-ev-line kd-ev-place">{f.place}</p>
              <div className="kd-ev-dress">
                <span className="kd-swatch" style={{ background: f.color }} aria-hidden />
                <span><b>{f.dress}</b><i>{f.colorName}</i></span>
              </div>
              <div className="kd-ev-actions" data-nodrag>
                <button type="button" tabIndex={active ? 0 : -1} className="kd-pill" onClick={() => downloadIcs([cal(f)], `${f.id}.ics`)}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M8 3v4M16 3v4M3 10h18" /></svg>
                  Add to calendar
                </button>
              </div>
            </div>
          </article>
        );
      }}
    />
  );
}
