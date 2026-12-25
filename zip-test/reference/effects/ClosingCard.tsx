"use client";

import wedding from "../wedding.json";

/** Closing note at the very end: emblem, one warm line, and the families' names. */
export function ClosingCard() {
  return (
    <div className="kd-close">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="svg/emblem.svg" alt="" aria-hidden width={34} height={47} draggable={false} />
      <h3>{wedding.closing.line}</h3>
      <p>{wedding.closing.families}</p>
    </div>
  );
}
