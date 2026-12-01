"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/** A point in % of the photo: [x, y]. */
type Pt = readonly [number, number];

/**
 * The TV screen's corners in hero-interior.jpg (% of width, % of height), measured on the photo.
 * The TV hangs at an angle, so this is a true perspective quad, not a rectangle.
 */
const SCREEN: { tl: Pt; tr: Pt; br: Pt; bl: Pt } = {
  tl: [80.35, 33.5],
  tr: [96.25, 24.4],
  br: [96.15, 56.2],
  bl: [80.35, 54.5],
};

// Size of the flat element we project onto the quad (16:9 content).
const CW = 1600;
const CH = 900;

/**
 * CSS matrix3d that maps a CW×CH box (origin top-left) onto the four corners.
 * Standard square-to-quad projective mapping (Heckbert, 1989).
 */
function quadMatrix(tl: Pt, tr: Pt, br: Pt, bl: Pt): string {
  const [x0, y0] = tl, [x1, y1] = tr, [x2, y2] = br, [x3, y3] = bl;
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  const den = dx1 * dy2 - dx2 * dy1;
  const g = (dx3 * dy2 - dx2 * dy3) / den;
  const h = (dx1 * dy3 - dx3 * dy1) / den;
  const a = x1 - x0 + g * x1, b = x3 - x0 + h * x3, c = x0;
  const d = y1 - y0 + g * y1, e = y3 - y0 + h * y3, f = y0;
  // Scale from the CW×CH box to the unit square first (u = X/CW, v = Y/CH).
  const m = [a / CW, d / CW, 0, g / CW, b / CH, e / CH, 0, h / CH, 0, 0, 1, 0, c, f, 0, 1];
  return `matrix3d(${m.map((n) => +n.toFixed(10)).join(",")})`;
}

export function TvScreen({ on }: { on: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);

  // The stage is responsive, so recompute the projection whenever it resizes.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry!.contentRect;
      setSize((s) => (s && s.w === width && s.h === height ? s : { w: width, h: height }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const px = (p: Pt): Pt => (size ? [(p[0] / 100) * size.w, (p[1] / 100) * size.h] : [0, 0]);
  const transform = size ? quadMatrix(px(SCREEN.tl), px(SCREEN.tr), px(SCREEN.br), px(SCREEN.bl)) : undefined;

  return (
    <div ref={ref} aria-hidden className="pointer-events-none absolute inset-0">
      {/* Light thrown by the screen onto the wall, the console and the floor */}
      <div
        className={cn("absolute inset-0 mix-blend-screen transition-opacity", on ? "tv-spill opacity-100 duration-[1800ms] ease-out" : "opacity-0 duration-700 ease-out")}
        style={{
          background:
            "radial-gradient(14% 26% at 88% 40%, rgba(120,170,255,.38), transparent 70%)," +
            "radial-gradient(18% 10% at 86% 60%, rgba(110,160,255,.30), transparent 70%)," +
            "radial-gradient(20% 12% at 80% 86%, rgba(100,150,255,.14), transparent 70%)",
        }}
      />

      {size && (
        <div className="absolute left-0 top-0 origin-top-left" style={{ width: CW, height: CH, transform }}>
          <div
            className={cn(
              "absolute inset-0 overflow-hidden bg-black transition-opacity",
              on ? "tv-power-on opacity-100" : "opacity-0 duration-700 ease-out",
            )}
          >
            {/* Picture, with a slow drift like a moving camera */}
            <div className="tv-drift absolute -inset-[4%]">
              <Image src="/images/demos/tv-frame.jpg" alt="" fill sizes="320px" loading="eager" className="object-cover" />
            </div>
            {/* Panel edges fall off slightly */}
            <div className="absolute inset-0 shadow-[inset_0_0_120px_30px_rgba(0,0,0,.55)]" />
            {/* Glass glare from the room */}
            <div
              className="absolute inset-0"
              style={{ background: "linear-gradient(115deg, rgba(255,255,255,.10) 0%, rgba(255,255,255,.03) 28%, transparent 42%, transparent 78%, rgba(255,255,255,.05) 100%)" }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
