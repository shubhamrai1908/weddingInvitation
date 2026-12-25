"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { motionValue, type MotionValue } from "motion/react";

/**
 * Shared scroll + stage state. The page is authored on a fixed-width "stage" (px);
 * `zoom` scales the stage to the viewport. Scroll values are exposed in stage px so
 * scroll-linked effects read the same numbers as the design.
 */
type StageCtx = {
  zoom: number;
  viewportH: number; // in stage px
  scrollY: MotionValue<number>; // stage px
  /** extra height (stage px) the invitation scroll adds when it is unrolled; everything below the arch moves down by this much */
  shift: MotionValue<number>;
};

const Ctx = createContext<StageCtx | null>(null);

export function useStage() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useStage must be used inside <StageProvider>");
  return c;
}

export function StageProvider({ zoom, children }: { zoom: number; children: ReactNode }) {
  const [scrollY] = useState(() => motionValue(0));
  const [shift] = useState(() => motionValue(0));
  const [vh, setVh] = useState(900);

  useEffect(() => {
    const onResize = () => setVh(window.innerHeight);
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      scrollY.set(window.scrollY / zoom);
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [zoom, scrollY]);

  const value = useMemo(() => ({ zoom, viewportH: vh / zoom, scrollY, shift }), [zoom, vh, scrollY, shift]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
