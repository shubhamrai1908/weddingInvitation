"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { animate, motion, useMotionValue, useTransform, type MotionValue } from "motion/react";
import type { ComponentKey, Scene, SceneFx, SceneNode } from "./types";
import { useStage } from "./stage";

/** Faint breath mist drifting from Nandi's muzzle (CSS only; hidden for reduced motion). */
function NandiBreath() {
  return (
    <span className="kd-breath" aria-hidden>
      <i /><i /><i />
    </span>
  );
}

export type ComponentRenderer = (node: SceneNode) => ReactNode;
export type ComponentRegistry = Partial<Record<ComponentKey, ComponentRenderer>>;

const ASSET_BASE = "images/";

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function boxStyle(n: SceneNode): CSSProperties {
  const [x, y, w, h] = n.b;
  return {
    position: "absolute",
    left: x,
    top: y,
    width: w,
    height: h,
    zIndex: n.z,
    boxSizing: "border-box",
    overflow: n.ov === "clip" ? "clip" : n.ov,
    borderRadius: n.br,
    background: n.bg,
    boxShadow: n.bs,
    mixBlendMode: n.mix as CSSProperties["mixBlendMode"],
    filter: n.filter,
    border: n.bd,
    // decorative layers never block clicks; only interactive components receive pointer events
    pointerEvents: n.comp && !n.pe ? "auto" : "none",
    cursor: n.cur,
  };
}

function textStyle(n: SceneNode): CSSProperties {
  const t = n.ty!;
  return {
    margin: 0,
    fontFamily: `'${t.ff}', sans-serif`,
    fontSize: t.fs,
    fontWeight: Number(t.fw),
    lineHeight: t.lh === "normal" ? "normal" : `${t.lh}px`,
    letterSpacing: t.ls,
    color: t.c,
    textAlign: t.ta as CSSProperties["textAlign"],
    textTransform: t.tt as CSSProperties["textTransform"],
    fontStyle: t.fst,
    textWrap: t.tw as CSSProperties["textWrap"],
    fontFeatureSettings: t.ffs,
    overflowWrap: "break-word",
    whiteSpace: n.nw ? "pre" : "pre-wrap",
  };
}

function staticTransform(n: SceneNode): string | undefined {
  if (!n.bt) return undefined;
  const [x, y, s, r] = n.bt;
  return `translate(${x}px, ${y}px) rotate(${r}deg) scale(${s})`;
}

type Props = { node: SceneNode; registry: ComponentRegistry };

function Content({ node, registry }: Props) {
  if (node.ba) return <ArchFrame node={node} />;
  if (node.comp) return <>{registry[node.comp]?.(node)}</>;
  if (node.t === "img") {
    const img = (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={ASSET_BASE + node.src}
        alt={node.alt ?? ""}
        draggable={false}
        loading={node.lz ? "lazy" : undefined}
        decoding="async"
        style={{ display: "block", width: "100%", height: "100%", objectFit: node.of as CSSProperties["objectFit"], objectPosition: node.opos, borderRadius: "inherit" }}
      />
    );
    if (!node.gl?.length && !node.tw?.length && !node.fxm) return img;
    return (
      <div className={node.fxm === "drift" ? "kd-drift" : undefined} aria-hidden style={node.fxm === "drift" ? { position: "absolute", top: 0, left: "-7%", width: "114%", height: "100%" } : { position: "relative", width: "100%", height: "100%" }}>
        {img}
        {node.gl?.map(([x, y, r], i) => (
          <span key={i} className="kd-glow" style={{ left: x - r, top: y - r, width: 2 * r, height: 2 * r, animationDelay: `${((i * 0.37) % 2).toFixed(2)}s`, animationDuration: `${(2.4 + ((i * 0.53) % 1.8)).toFixed(2)}s` }} />
        ))}
        {node.tw?.map(([x, y, r], i) => (
          <span key={`t${i}`} className="kd-twinkle" style={{ left: x - r, top: y - r, width: 2 * r, height: 2 * r, animationDelay: `${((i * 1.37) % 6).toFixed(2)}s`, animationDuration: `${(3.6 + ((i * 0.71) % 3)).toFixed(2)}s` }} />
        ))}
        {node.fxm === "nandi" && <NandiBreath />}
      </div>
    );
  }
  if (node.t === "svg") {
    return <div style={{ width: "100%", height: "100%" }} dangerouslySetInnerHTML={{ __html: node.svg ?? "" }} />;
  }
  if (node.t === "text") return <>{node.tx}</>;
  return (
    <>
      {node.k?.map((k, i) => (
        <SceneLayer key={i} node={k} registry={registry} />
      ))}
    </>
  );
}

export function SceneLayer({ node, registry }: Props) {
  const fx = node.fx;
  if (node.dy && !fx) return <ShiftLayer node={node} registry={registry} />;
  const isText = node.t === "text";
  if (!fx) {
    const style: CSSProperties = { ...boxStyle(node), transform: staticTransform(node), opacity: node.op, ...(isText ? textStyle(node) : null) };
    return (
      <div data-layer={node.n} style={style}>
        <Content node={node} registry={registry} />
      </div>
    );
  }
  return <FxLayer node={node} fx={fx} registry={registry} />;
}

/** A layer below the invitation arch: it moves down by the amount the scroll has been unrolled. */
function ShiftLayer({ node, registry }: Props) {
  const { shift } = useStage();
  return (
    <motion.div data-layer={node.n} style={{ ...boxStyle(node), y: shift }}>
      <Content node={node} registry={registry} />
    </motion.div>
  );
}

/** The arch: a nine-slice image whose middle stretches as the scroll unrolls. */
function ArchFrame({ node }: { node: SceneNode }) {
  const { shift } = useStage();
  const h = useTransform(shift, (s) => node.b[3] + s);
  const a = node.ba!;
  return (
    <motion.div
      aria-hidden
      style={{
        width: "100%",
        height: h,
        boxSizing: "border-box",
        borderStyle: "solid",
        borderWidth: `${a.bw[0]}px ${a.bw[1]}px ${a.bw[2]}px ${a.bw[3]}px`,
        borderImageSource: `url(${ASSET_BASE + node.src})`,
        borderImageSlice: `${a.sl[0]} ${a.sl[1]} ${a.sl[2]} ${a.sl[3]} fill`,
        borderImageRepeat: "stretch",
        pointerEvents: "none",
      }}
    />
  );
}

function FxLayer({ node, fx, registry }: Props & { fx: SceneFx }) {
  const { scrollY } = useStage();
  const sentinel = useRef<HTMLDivElement>(null);
  const visualRef = useRef<HTMLDivElement>(null);
  const ap = fx.ap;
  const bt = node.bt ?? [0, 0, 1, 0];

  const ax = useMotionValue(ap ? ap.en.x : 0);
  const ay = useMotionValue(ap ? ap.en.y : 0);
  const ar = useMotionValue(ap ? ap.en.r : 0);
  const as = useMotionValue(ap ? ap.en.s : 1);
  const ao = useMotionValue(ap ? ap.en.o : 1);

  // appear effect: animate to rest when the layer enters the viewport
  useEffect(() => {
    // Effects with a trigger ref (the hero group) fire from the "Hero Banner" section, not from their own box
    const banner = ap?.tg ? document.querySelector<HTMLElement>('[data-layer="Hero Banner"]') : null;
    const target = ap?.tg ? (banner ?? sentinel.current) : visualRef.current;
    if (!ap || !target) return;
    const rest = [0, 0, 0, 1, 1] as const;
    const mvs = [ax, ay, ar, as, ao] as const;
    // The reference never re-hides a revealed layer (even when "animate once" is off), so each reveal plays once.
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        mvs.forEach((mv, i) => {
          animate(mv, rest[i], { ...(ap.tr as object) });
        });
        io.disconnect();
      },
      { threshold: ap.th }
    );
    io.observe(target);
    return () => io.disconnect();
  }, [ap, ax, ay, ar, as, ao]);

  const par = fx.par;
  const st = fx.st;
  const stEnd = st?.range[1] ?? 1;

  const transform = useTransform([ax, ay, ar, as, scrollY] as MotionValue<number>[], ([x, y, r, s, sy]: number[]) => {
    const p = st ? clamp01(sy / stEnd) : 0;
    const tx = bt[0] + x + (st ? lerp(st.from.x, st.to.x, p) : 0);
    const ty = bt[1] + y + (par ? (1 - par.sp / 100) * sy : 0) + (st ? lerp(st.from.y, st.to.y, p) : 0);
    const rot = bt[3] + r + (st ? lerp(st.from.r, st.to.r, p) - st.from.r : 0);
    const sc = bt[2] * s * (st ? lerp(st.from.s, st.to.s, p) / st.from.s : 1);
    return `translate(${tx}px, ${ty}px) rotate(${rot}deg) scale(${sc})`;
  });
  const opacity = useTransform([ao, scrollY] as MotionValue<number>[], ([o, sy]: number[]) => {
    const p = st ? clamp01(sy / stEnd) : 0;
    return o * (st ? lerp(st.from.o, st.to.o, p) / st.from.o : 1) * (node.op ?? 1);
  });

  const outer = boxStyle(node);
  const inner: CSSProperties = { position: "absolute", inset: 0, willChange: "transform, opacity", ...(node.t === "text" ? textStyle(node) : null) };
  // visual styles go on the inner layer so they transform with it
  const { zIndex, left, top, width, height, position } = outer;
  const visual = { ...outer, position: "absolute" as const, left: 0, top: 0, width: "100%", height: "100%", zIndex: undefined };
  return (
    <div ref={sentinel} style={{ position, left, top, width, height, zIndex, pointerEvents: node.comp && !node.pe ? "auto" : "none" }}>
      <motion.div ref={visualRef} data-layer={node.n} style={{ ...visual, ...inner, transform, opacity }}>
        <Content node={node} registry={registry} />
      </motion.div>
    </div>
  );
}

export function SceneView({ scene, registry }: { scene: Scene; registry: ComponentRegistry }) {
  const root = scene.root;
  return (
    <div style={{ position: "relative", width: scene.stage.w, height: scene.stage.h, overflow: "clip", zIndex: 1 }}>
      {root.k?.map((k, i) => (
        <SceneLayer key={i} node={k} registry={registry} />
      ))}
    </div>
  );
}
