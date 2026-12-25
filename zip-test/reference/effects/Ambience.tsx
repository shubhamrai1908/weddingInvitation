"use client";

import { useEffect, useRef, useState } from "react";
import wedding from "../wedding.json";

/**
 * Sound for the site.
 * - Wind: a very quiet mountain-wind loop that is always on (no control). audio/wind.mp3 is already mixed 20 dB down:
 *   iPhones ignore an audio element's volume and play the file as it is, so the quietness lives in the file
 *   (windVolume 0.07 keeps computers at the same level). Never boost or replace the file. Browsers only allow sound after a gesture, so it
 *   starts at the first tap, click or key press and fades in slowly. It pauses while the tab is hidden.
 * - Music: a small play/pause + mute capsule. It plays the song in `wedding.json` (a placeholder until the real MP3 is added),
 *   fades in and out, loops, and gently lowers the wind while it plays.
 */
export function Ambience({ wind = true, music = true }: { wind?: boolean; music?: boolean }) {
  const windEl = useRef<HTMLAudioElement | null>(null);
  const musEl = useRef<HTMLAudioElement | null>(null);
  const raf = useRef<Record<string, number>>({});
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [ready, setReady] = useState(false);
  const base = wedding.ambience.windVolume;
  const musicVol = wedding.music.volume;

  const fade = (a: HTMLAudioElement | null, key: string, to: number, ms: number, done?: () => void) => {
    if (!a) return;
    cancelAnimationFrame(raf.current[key]);
    const from = a.volume, t0 = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / ms);
      a.volume = Math.max(0, Math.min(1, from + (to - from) * k));
      if (k < 1) raf.current[key] = requestAnimationFrame(step);
      else done?.();
    };
    raf.current[key] = requestAnimationFrame(step);
  };

  // wind: try straight away, otherwise on the first gesture
  useEffect(() => {
    if (!wind) return;
    const a = new Audio("audio/wind.mp3");
    a.loop = true;
    a.volume = 0;
    a.preload = "auto";
    windEl.current = a;
    let started = false;
    const start = () => {
      if (started) return;
      a.play().then(() => { started = true; fade(a, "wind", base, 5000); detach(); }).catch(() => {});
    };
    const evs = ["pointerdown", "touchend", "keydown", "click"] as const;
    const detach = () => evs.forEach((e) => window.removeEventListener(e, start));
    evs.forEach((e) => window.addEventListener(e, start, { passive: true }));
    start();
    const vis = () => { if (document.hidden) a.pause(); else if (started) a.play().catch(() => {}); };
    document.addEventListener("visibilitychange", vis);
    return () => { detach(); document.removeEventListener("visibilitychange", vis); a.pause(); cancelAnimationFrame(raf.current.wind); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wind]);

  useEffect(() => {
    if (!music) return;
    const a = new Audio(wedding.music.src);
    a.loop = true;
    a.volume = 0;
    a.preload = "none";
    musEl.current = a;
    setReady(true);
    return () => { a.pause(); cancelAnimationFrame(raf.current.music); };
  }, [music]);

  const toggle = () => {
    const a = musEl.current;
    if (!a) return;
    if (!playing) {
      a.muted = muted;
      a.play().then(() => { setPlaying(true); fade(a, "music", musicVol, 2500); fade(windEl.current, "wind", base * 0.5, 1500); }).catch(() => {});
    } else {
      setPlaying(false);
      fade(a, "music", 0, 1200, () => a.pause());
      fade(windEl.current, "wind", base, 2500);
    }
  };
  const mute = () => {
    const a = musEl.current;
    const m = !muted;
    setMuted(m);
    if (a) a.muted = m;
  };

  if (!music || !ready) return null;
  return (
    <div className="kd-music" data-layer="fx-music" role="group" aria-label="Music">
      <button type="button" onClick={toggle} aria-pressed={playing} aria-label={playing ? "Pause the music" : "Play the music"} title={wedding.music.title}>
        {playing ? (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
        ) : (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M8 5v14l11-7z" /></svg>
        )}
      </button>
      {playing && (
        <button type="button" onClick={mute} aria-pressed={muted} aria-label={muted ? "Unmute the music" : "Mute the music"}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" />
            {muted ? <path d="M17 9l5 6M22 9l-5 6" /> : <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />}
          </svg>
        </button>
      )}
    </div>
  );
}
