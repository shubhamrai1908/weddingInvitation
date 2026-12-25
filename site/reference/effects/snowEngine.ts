/**
 * A small, dependency-free snow simulation on a 2D canvas.
 *
 * - three depth bands (far: small and slow, mid, near: large soft bokeh flakes) drawn from pre-rendered sprites
 * - wind = base drift + a swirling flow field + travelling gust waves + scroll velocity + pointer push
 * - adapts to frame time, pauses when the tab is hidden, and renders a sparse static frame for reduced motion
 */
export type SnowOptions = {
  /** maximum number of flakes (scaled by intensity and the adaptive quality factor) */
  count: number;
  /** multiplier on flake size */
  size?: number;
  /** fall speed in px/s for the nearest flakes */
  fall?: number;
  /** base sideways drift in px/s */
  drift?: number;
  /** strength of the swirl field and gust waves (0..2) */
  turbulence?: number;
  /** how strongly page scrolling streaks the flakes (0 = off) */
  scrollStreak?: number;
  /** pointer push radius in CSS px (0 = off) */
  pointerRadius?: number;
  /** probability weights for the near / mid / far bands */
  bands?: [number, number, number];
};

type Flake = { x: number; y: number; z: number; r: number; ph: number; sp: number; a: number; band: 0 | 1 | 2 };

function makeSprite(size: number, kind: "crisp" | "soft"): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const m = size / 2;
  if (kind === "soft") {
    const grad = g.createRadialGradient(m, m, 0, m, m, m);
    grad.addColorStop(0, "rgba(255,255,255,0.95)");
    grad.addColorStop(0.45, "rgba(250,253,255,0.55)");
    grad.addColorStop(0.8, "rgba(205,224,245,0.18)");
    grad.addColorStop(1, "rgba(205,224,245,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
  } else {
    // crisp flake: white core with a thin cool rim so it stays visible on pale snow backgrounds
    g.beginPath();
    g.arc(m, m, m * 0.62, 0, Math.PI * 2);
    g.fillStyle = "rgba(255,255,255,0.97)";
    g.fill();
    g.lineWidth = Math.max(1, size * 0.07);
    g.strokeStyle = "rgba(110,145,190,0.42)";
    g.stroke();
  }
  return c;
}

export class SnowEngine {
  private ctx: CanvasRenderingContext2D;
  private flakes: Flake[] = [];
  private w = 0;
  private h = 0;
  private dpr = 1;
  private raf = 0;
  private last = 0;
  private t = 0;
  private quality = 1;
  private slow = 0;
  private intensity = 1;
  private scrollVel = 0;
  private lastScroll = 0;
  private px = -9999;
  private py = -9999;
  private gust = { x: -2000, active: 0, dir: 1, strength: 0, next: 6 };
  private sprites: { soft: HTMLCanvasElement; crisp: HTMLCanvasElement };
  reduced = false;

  constructor(private canvas: HTMLCanvasElement, private o: SnowOptions) {
    this.ctx = canvas.getContext("2d", { alpha: true })!;
    this.sprites = { soft: makeSprite(64, "soft"), crisp: makeSprite(32, "crisp") };
  }

  resize(w: number, h: number, dpr: number) {
    this.w = w;
    this.h = h;
    this.dpr = Math.min(dpr, 2);
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.canvas.style.width = w + "px";
    this.canvas.style.height = h + "px";
    this.seed();
    if (this.reduced) this.drawStatic();
  }

  private seed() {
    const n = this.o.count;
    const bw = this.o.bands ?? [0.1, 0.3, 0.6];
    const size = this.o.size ?? 1;
    this.flakes = Array.from({ length: n }, () => {
      const u = Math.random();
      const band: 0 | 1 | 2 = u < bw[0] ? 0 : u < bw[0] + bw[1] ? 1 : 2;
      const z = band === 0 ? 0.75 + Math.random() * 0.25 : band === 1 ? 0.4 + Math.random() * 0.3 : 0.08 + Math.random() * 0.25;
      const r = (band === 0 ? 3.6 + Math.random() * 3.6 : band === 1 ? 1.5 + Math.random() * 1.2 : 0.7 + Math.random() * 0.7) * size;
      return { x: Math.random() * this.w, y: Math.random() * this.h, z, r, ph: Math.random() * 6.283, sp: 0.6 + Math.random() * 0.8, a: band === 0 ? 0.55 : band === 1 ? 0.85 : 0.75, band };
    });
    // keep draw order stable: far first
    this.flakes.sort((a, b) => a.z - b.z);
  }

  setIntensity(v: number) {
    this.intensity = v;
  }

  setPointer(x: number, y: number) {
    this.px = x;
    this.py = y;
  }

  /** feed the current scroll offset (px); velocity is derived here */
  setScroll(y: number) {
    this.lastScroll = y;
  }

  start() {
    if (this.reduced) return this.drawStatic();
    if (this.raf) return;
    this.last = performance.now();
    const loop = (now: number) => {
      this.raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      this.step(dt);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  destroy() {
    this.stop();
  }

  private prevScroll = 0;
  private step(dt: number) {
    if (dt <= 0) return;
    this.t += dt;
    const t = this.t;
    // adaptive quality from frame time
    if (dt > 0.024) this.slow++;
    else this.slow = Math.max(0, this.slow - 1);
    if (this.slow > 24) { this.quality = Math.max(0.35, this.quality * 0.85); this.slow = 0; }
    // scroll velocity (px/s), smoothed
    const sv = (this.lastScroll - this.prevScroll) / dt;
    this.prevScroll = this.lastScroll;
    this.scrollVel += (sv - this.scrollVel) * Math.min(1, dt * 6);
    // gust waves
    const turb = this.o.turbulence ?? 1;
    this.gust.next -= dt;
    if (this.gust.next <= 0 && !this.gust.active) {
      this.gust.active = 1;
      this.gust.dir = Math.random() < 0.7 ? 1 : -1;
      this.gust.x = this.gust.dir > 0 ? -300 : this.w + 300;
      this.gust.strength = (60 + Math.random() * 70) * turb;
      this.gust.next = 7 + Math.random() * 9;
    }
    if (this.gust.active) {
      this.gust.x += this.gust.dir * 520 * dt;
      if (this.gust.x < -400 || this.gust.x > this.w + 400) this.gust.active = 0;
    }

    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);
    const active = Math.min(this.flakes.length, Math.round(this.flakes.length * Math.min(1.25, this.intensity) * this.quality));
    const fall = this.o.fall ?? 70;
    const drift = this.o.drift ?? 14;
    const streak = this.o.scrollStreak ?? 0.35;
    const pr = this.o.pointerRadius ?? 0;
    const base = (0.55 + 0.45 * Math.sin(t * 0.17)) * drift;
    const stride = this.flakes.length / Math.max(1, active);

    for (let k = 0; k < active; k++) {
      const f = this.flakes[Math.min(this.flakes.length - 1, Math.floor(k * stride))];
      // swirling flow field (cheap curl-like noise from layered sines)
      const sx = f.x * 0.0042, sy = f.y * 0.0038;
      const wx = Math.sin(sy * 1.7 + t * 0.35 + f.ph * 0.05) + 0.6 * Math.sin(sy * 3.1 - t * 0.5 + sx);
      const wy = Math.cos(sx * 1.9 - t * 0.3) * 0.5 + 0.3 * Math.cos(sx * 3.3 + sy * 2.0 + t * 0.4);
      let vx = base * (0.5 + f.z) + wx * 22 * turb * (0.4 + f.z) + Math.sin(t * f.sp + f.ph) * 9 * (0.3 + f.z);
      let vy = fall * (0.28 + f.z * 0.9) * f.sp * 0.9 + wy * 12 * turb;
      // gust wave: a travelling soft band that pushes flakes sideways and lifts them slightly
      if (this.gust.active) {
        const d = (f.x - this.gust.x) / 260;
        const g = Math.exp(-d * d);
        vx += this.gust.dir * this.gust.strength * g * (0.4 + f.z);
        vy -= this.gust.strength * 0.18 * g * (0.4 + f.z);
      }
      // scrolling streaks the snow against the scroll direction
      vy -= this.scrollVel * streak * (0.12 + f.z * 0.55);
      // pointer push
      if (pr) {
        const dx = f.x - this.px, dy = f.y - this.py;
        const d2 = dx * dx + dy * dy;
        if (d2 < pr * pr) {
          const d = Math.sqrt(d2) + 0.001;
          const p = (1 - d / pr) * 260 * (0.3 + f.z);
          vx += (dx / d) * p;
          vy += (dy / d) * p;
        }
      }
      f.x += vx * dt;
      f.y += vy * dt;
      const m = 40;
      if (f.y > this.h + m) { f.y = -m; f.x = Math.random() * this.w; }
      else if (f.y < -m * 2) { f.y = this.h + m; f.x = Math.random() * this.w; }
      if (f.x > this.w + m) f.x = -m;
      else if (f.x < -m) f.x = this.w + m;
      this.draw(f);
    }
  }

  private draw(f: Flake) {
    const ctx = this.ctx;
    const near = f.band === 0;
    const spr = near ? this.sprites.soft : this.sprites.crisp;
    const s = f.r * (near ? 2.6 : 2.1);
    ctx.globalAlpha = f.a * (near ? 0.9 : 1);
    ctx.drawImage(spr, f.x - s / 2, f.y - s / 2, s, s);
  }

  /** sparse, still snowfall for prefers-reduced-motion */
  drawStatic() {
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);
    const n = Math.min(this.flakes.length, 90);
    for (let i = 0; i < n; i++) this.draw(this.flakes[i * Math.floor(this.flakes.length / n)] ?? this.flakes[i]);
    ctx.globalAlpha = 1;
  }
}
