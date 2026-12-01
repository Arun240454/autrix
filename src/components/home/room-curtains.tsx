"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * Drapes for the living-room photo (hero-interior.jpg).
 *
 * All numbers are % of the photo. The curtains hang in the window recess from the ceiling track
 * to the floor. `curtain-mask.png` covers exactly this region: it's transparent where the sofa,
 * armchair, plant pot and individual plant leaves stand in front of the curtains (the leaves were
 * separated from the city view by colour), so the drapes pass behind them.
 */
const REGION = { left: 22.8, top: 22.5, width: 71.5 - 22.8, height: 71.2 - 22.5 };
const MASK = "url(/images/demos/curtain-mask.png)";

/** Deterministic pseudo-random numbers, so server and client render the same folds. */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

type Stop = { at: number; color: string };

/** Horizontal light/shadow across uneven folds: narrow dark valleys, broad lit crests. */
function foldStops(seed: number, folds: number): Stop[] {
  const r = rng(seed);
  const widths = Array.from({ length: folds }, () => 0.7 + r() * 0.6);
  const total = widths.reduce((a, b) => a + b, 0);
  const stops: Stop[] = [];
  const shade = (k: number) => {
    // Warm greige fabric. k: 0 = deep valley, 1 = lit crest.
    const c = (lo: number, hi: number) => Math.round(lo + (hi - lo) * k);
    return `rgb(${c(18, 128)},${c(16, 114)},${c(14, 101)})`;
  };
  let p = 0;
  for (const w of widths) {
    const len = w / total;
    const crest = 0.72 + r() * 0.28;
    const valley = r() * 0.08;
    const peakAt = 0.42 + r() * 0.16;
    stops.push({ at: p, color: shade(valley) });
    stops.push({ at: p + len * 0.14, color: shade(crest * 0.45) });
    stops.push({ at: p + len * peakAt, color: shade(crest) });
    stops.push({ at: p + len * 0.82, color: shade(crest * 0.4) });
    p += len;
  }
  stops.push({ at: 1, color: shade(0.03) });
  return stops;
}

/** Bottom hem: a gentle wave that follows the folds. viewBox is 0 0 100 100. */
function hemPath(seed: number, folds: number) {
  const r = rng(seed + 7);
  let d = "M0 0 H100 V98.6";
  for (let i = folds; i > 0; i--) {
    const x0 = (i / folds) * 100, x1 = ((i - 1) / folds) * 100;
    d += ` Q${((x0 + x1) / 2).toFixed(2)} ${(99.2 + r() * 0.8).toFixed(2)} ${x1.toFixed(2)} ${(98.4 + r() * 0.5).toFixed(2)}`;
  }
  return d + " Z";
}

function Panel({ side, openness, seed }: { side: "left" | "right"; openness: number; seed: number }) {
  const id = useId().replace(/:/g, "");
  const folds = 9;
  const stops = foldStops(seed, folds);
  // Fully open, each panel gathers into ~14% of the track; closed, it reaches just past the middle.
  const scale = 1 - openness * 0.86;
  const lead = side === "left" ? "right" : "left"; // the edge that travels

  return (
    <div
      className={cn(
        "absolute top-0 h-full w-[51%] transition-transform duration-[2200ms] ease-in-out will-change-transform",
        side === "left" ? "left-0 origin-left" : "right-0 origin-right",
      )}
      style={{ transform: `scaleX(${scale})` }}
    >
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="size-full drop-shadow-[0_0_10px_rgba(0,0,0,0.55)]">
        <defs>
          <linearGradient id={`f${id}`} x1="0" x2="1" y1="0" y2="0">
            {stops.map((s, i) => (
              <stop key={i} offset={s.at} stopColor={s.color} />
            ))}
          </linearGradient>
          {/* Light falls off towards the floor; the track shades the top */}
          <linearGradient id={`v${id}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#000" stopOpacity="0.55" />
            <stop offset="0.05" stopColor="#000" stopOpacity="0.12" />
            <stop offset="0.35" stopColor="#000" stopOpacity="0" />
            <stop offset="0.85" stopColor="#000" stopOpacity="0.18" />
            <stop offset="1" stopColor="#000" stopOpacity="0.5" />
          </linearGradient>
          {/* The rolled leading edge catches a little light, then turns into shadow */}
          <linearGradient id={`e${id}`} x1={lead === "right" ? "0" : "1"} x2={lead === "right" ? "1" : "0"} y1="0" y2="0">
            <stop offset="0.9" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.955" stopColor="#fff" stopOpacity="0.09" />
            <stop offset="0.985" stopColor="#000" stopOpacity="0.35" />
            <stop offset="1" stopColor="#000" stopOpacity="0.6" />
          </linearGradient>
          {/* Woven texture: fine vertical threads */}
          <filter id={`t${id}`} x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.9 0.035" numOctaves="2" seed={seed} result="n" />
            <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.32 -0.08" />
          </filter>
          <clipPath id={`h${id}`} clipPathUnits="userSpaceOnUse">
            <path d={hemPath(seed, folds)} />
          </clipPath>
        </defs>
        <g clipPath={`url(#h${id})`}>
          <rect width="100" height="100" fill={`url(#f${id})`} />
          <rect width="100" height="100" filter={`url(#t${id})`} />
          {/* Heading pleats along the track */}
          <rect width="100" height="2.2" fill="#14110f" opacity="0.85" />
          <rect y="2.2" width="100" height="1.2" fill={`url(#f${id})`} opacity="0.6" />
          <rect width="100" height="100" fill={`url(#v${id})`} />
          <rect width="100" height="100" fill={`url(#e${id})`} />
          {/* Hem weight */}
          <rect y="96.6" width="100" height="3.4" fill="#000" opacity="0.18" />
        </g>
      </svg>
    </div>
  );
}

/** `open` 0…1. `brightness` should match the room so the fabric darkens with the lights. */
export function RoomCurtains({ open, brightness }: { open: number; brightness: number }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute transition-[filter] duration-700"
      style={{
        left: `${REGION.left}%`,
        top: `${REGION.top}%`,
        width: `${REGION.width}%`,
        height: `${REGION.height}%`,
        maskImage: MASK,
        WebkitMaskImage: MASK,
        maskSize: "100% 100%",
        WebkitMaskSize: "100% 100%",
        maskRepeat: "no-repeat",
        WebkitMaskRepeat: "no-repeat",
        filter: `brightness(${brightness})`,
      }}
    >
      <Panel side="left" openness={open} seed={11} />
      <Panel side="right" openness={open} seed={29} />
    </div>
  );
}
