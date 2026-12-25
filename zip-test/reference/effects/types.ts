/** Shape of the generated scene files in `./scene/*.json`. Boxes are relative to the parent layer. */
export type Transition = {
  type?: "spring" | "tween";
  duration?: number;
  bounce?: number;
  delay?: number;
  ease?: string | number[];
};

export type AppearFx = {
  /** State before the layer is revealed. o=opacity, r=rotate(deg), s=scale */
  en: { o: number; x: number; y: number; r: number; s: number };
  tr: Transition;
  /** IntersectionObserver threshold */
  th: number;
  /** Only animate the first time the layer enters the viewport */
  once: boolean;
  /** Triggered by the layer's untransformed box (a trigger ref) instead of its visual box */
  tg?: boolean;
};

export type ScrollTargetFx = {
  from: { o: number; r: number; s: number; x: number; y: number };
  to: { o: number; r: number; s: number; x: number; y: number };
  /** Scroll distance (px, stage space) over which `from` becomes `to` */
  range: [number, number | null];
};

export type SceneFx = {
  ap?: AppearFx;
  /** Parallax: extra translateY = (1 - sp / 100) * scrollY */
  par?: { sp: number; off: number; adj: boolean };
  st?: ScrollTargetFx;
};

export type TextStyle = {
  ff: string;
  fs: number;
  fw: string;
  lh: number | "normal";
  ls?: number;
  c: string;
  ta: string;
  tt?: string;
  fst?: string;
  /** CSS text-wrap (e.g. balance) */
  tw?: string;
  /** CSS font-feature-settings */
  ffs?: string;
};

export type ComponentKey =
  | "smoothScroll"
  | "countdown"
  | "rsvp"
  | "map"
  | "scrollFill"
  | "gallery"
  | "birds"
  | "scrollArrow"
  | "flag"
  | "bell"
  | "pullScroll"
  | "eventCarousel"
  | "storyCarousel"
  | "reception"
  | "closing";

export type SceneNode = {
  /** layout box relative to parent: [x, y, w, h] */
  b: [number, number, number, number];
  n?: string;
  t: "div" | "img" | "svg" | "text";
  z?: number;
  ov?: string;
  br?: string;
  bg?: string;
  bs?: string;
  mix?: string;
  filter?: string;
  bd?: string;
  pe?: 1;
  cur?: string;
  op?: number;
  /** base transform: [translateX, translateY, scale, rotateDeg] */
  bt?: [number, number, number, number];
  fx?: SceneFx;
  comp?: ComponentKey;
  bell?: number;
  /** per-instance settings for code components (birds, bells) */
  cp?: { birdSize?: number; cohesion?: number; proximityRadius?: number; mass?: number; /** "d" = desktop variant, "c" = compact (tablet/phone) */ fam?: "d" | "c" };
  /** typography of a code component's text (scroll-fill message) */
  cty?: { ff: string; fs: number; lh: number; fw: string; ls?: number; ta: string };
  src?: string;
  /** moves down with the unrolling invitation scroll */
  dy?: 1;
  /** nine-slice border-image data for the arch: slice (image px) and border widths (stage px), top right bottom left */
  ba?: { sl: [number, number, number, number]; bw: [number, number, number, number] };
  /** lazy-load this image (below the fold) */
  lz?: 1;
  /** warm lamp glows on this image: [x, y, radius] in layer px (flicker effect) */
  gl?: [number, number, number][];
  /** twinkling glints on bright snow: [x, y, size] in layer px */
  tw?: [number, number, number][];
  /** extra ambient effect: slow drift (mist) or idle animation (Nandi breath) */
  fxm?: "drift" | "nandi";
  of?: string;
  opos?: string;
  alt?: string;
  svg?: string;
  tx?: string;
  ty?: TextStyle;
  /** 1 when the text is a single line (no wrapping) */
  nw?: 0 | 1;
  k?: SceneNode[];
};

export type Scene = {
  stage: { w: number; h: number; x: number };
  root: SceneNode;
};
