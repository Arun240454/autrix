"use client";

import { useEffect, useState } from "react";
import { Car, ChevronsLeftRight, Footprints, Lightbulb, Pause, TimerReset, TriangleExclamationPoint } from "lucide-react";
import { cn } from "@/lib/utils";
import { ActionButton, Chip, DemoShell, MiniTile, Tile } from "./demo-kit";

type Gate = {
  pos: number; // 0 = closed, 100 = fully open
  target: number;
  autoClose: boolean;
  obstacle: boolean;
  closeIn: number | null; // ticks until auto-close
  alert: string | null;
};

const STEP = 1.6; // % per tick
const TICK = 80; // ms
const AUTO_CLOSE_TICKS = 100; // 8 seconds

function tick(g: Gate): Gate {
  let { pos, target, closeIn } = g;

  if (pos > target && g.obstacle) {
    // Safety sensor: never close onto a car. Reverse to fully open.
    return { ...g, target: 100, closeIn: null, alert: "Car detected in the gateway. Gate reopened." };
  }
  if (pos < target) pos = Math.min(target, pos + STEP);
  else if (pos > target) pos = Math.max(target, pos - STEP);

  if (pos === 100 && target === 100 && g.autoClose && !g.obstacle) {
    closeIn = closeIn === null ? AUTO_CLOSE_TICKS : closeIn - 1;
    if (closeIn <= 0) {
      target = 0;
      closeIn = null;
    }
  } else if (target !== 100 || !g.autoClose || g.obstacle) {
    closeIn = null;
  }
  // The safety alert stays until the user acts (Open/Close/moving the car clears it).
  return { ...g, pos, target, closeIn };
}

export function GateDemo() {
  const [g, setG] = useState<Gate>({ pos: 0, target: 0, autoClose: true, obstacle: false, closeIn: null, alert: null });
  const [lights, setLights] = useState(true);

  useEffect(() => {
    const id = window.setInterval(() => setG(tick), TICK);
    return () => window.clearInterval(id);
  }, []);

  const moving = g.pos !== g.target;
  const pct = Math.round(g.pos);
  const state = moving
    ? g.target > g.pos
      ? `Opening · ${pct}%`
      : `Closing · ${pct}%`
    : pct === 0
      ? "Closed"
      : pct === 100
        ? "Open"
        : `Stopped at ${pct}%`;
  const lightsOn = lights || moving;

  return (
    <DemoShell
      image="/images/demos/gate.jpg"
      alt="Modern house behind a sliding wood-and-glass motorized gate at dusk"
      ar={1087 / 539}
      place="Main gate"
      imageStyle={{ filter: `brightness(${lightsOn ? 1 : 0.8})` }}
      chips={
        <>
          <Chip tone={moving ? "default" : pct === 0 ? "ok" : "default"}>
            <ChevronsLeftRight className="size-3" /> {state}
          </Chip>
          {g.closeIn !== null && (
            <Chip>
              <TimerReset className="size-3" /> Auto-close in {Math.ceil((g.closeIn * TICK) / 1000)}s
            </Chip>
          )}
          {g.alert && (
            <Chip tone="alert">
              <TriangleExclamationPoint className="size-3" /> Safety stop
            </Chip>
          )}
        </>
      }
      overlays={
        <>
          {/* Warning beacon on the gate pillar, flashing while the gate moves */}
          <div
            aria-hidden
            className={cn("pointer-events-none absolute left-[33.5%] top-[31.5%] size-[9%] -translate-x-1/2 -translate-y-1/2 rounded-full", moving ? "beacon" : "opacity-0")}
            style={{ background: "radial-gradient(circle, rgba(255,170,40,.95), rgba(255,140,0,.35) 40%, transparent 70%)" }}
          />
          {/* Driveway lights */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 mix-blend-screen transition-opacity duration-700"
            style={{
              opacity: lightsOn ? 1 : 0,
              background:
                "radial-gradient(10% 14% at 88% 80%, rgba(255,200,120,.45), transparent 70%)," +
                "radial-gradient(10% 14% at 96% 62%, rgba(255,200,120,.35), transparent 70%)," +
                "radial-gradient(14% 10% at 46% 72%, rgba(255,200,120,.3), transparent 70%)",
            }}
          />
          {/* Travel indicator along the gate track */}
          <div aria-hidden className="pointer-events-none absolute bottom-[3%] left-[7%] h-[1.4%] w-[73%] overflow-hidden rounded-full bg-black/50">
            <div className="h-full rounded-full bg-brand transition-[width] duration-100" style={{ width: `${g.pos}%` }} />
          </div>
          {/* Car in the gateway */}
          {g.obstacle && (
            <div aria-hidden className="pointer-events-none absolute bottom-[8%] left-[50%] grid size-[11%] -translate-x-1/2 place-items-center rounded-full bg-red-600/80 text-white ring-4 ring-red-500/40">
              <Car className="size-1/2" />
            </div>
          )}
        </>
      }
      panel={
        <>
          {/* Top-down view of the sliding gate */}
          <Tile>
            <p className="mb-2 text-xs text-zinc-500">Live view (top-down)</p>
            <svg viewBox="0 0 200 64" className="w-full" role="img" aria-label={`Gate ${state}`}>
              <rect x="0" y="18" width="24" height="16" rx="2" fill="#3f3f46" />
              <rect x="176" y="18" width="24" height="16" rx="2" fill="#3f3f46" />
              <line x1="0" y1="38" x2="176" y2="38" stroke="#52525b" strokeWidth="1.5" strokeDasharray="3 3" />
              <rect x={24 - 1.52 * g.pos} y="24" width="152" height="8" rx="2" fill="#b07a45" />
              <rect x={24 - 1.52 * g.pos} y="24" width="152" height="8" rx="2" fill="none" stroke="#f5a524" strokeWidth={moving ? 1.5 : 0} />
              {g.obstacle && (
                <g>
                  <rect x="84" y="42" width="32" height="18" rx="4" fill="#dc2626" />
                  <text x="100" y="55" textAnchor="middle" fontSize="9" fill="white">car</text>
                </g>
              )}
              <text x="100" y="12" textAnchor="middle" fontSize="9" fill="#a1a1aa">{pct}% open</text>
            </svg>
          </Tile>

          <div className="grid grid-cols-3 gap-2">
            <ActionButton onClick={() => setG((s) => ({ ...s, target: 100, alert: null }))}>Open</ActionButton>
            <ActionButton tone="ghost" onClick={() => setG((s) => ({ ...s, target: s.pos, closeIn: null }))}>
              <Pause className="size-4" /> Stop
            </ActionButton>
            <ActionButton tone="ghost" onClick={() => setG((s) => ({ ...s, target: 0, alert: null }))}>
              Close
            </ActionButton>
          </div>
          <ActionButton tone="ghost" onClick={() => setG((s) => ({ ...s, target: 30, alert: null }))}>
            <Footprints className="size-4" /> Pedestrian opening (30%)
          </ActionButton>

          <div className="grid grid-cols-2 gap-3">
            <MiniTile
              icon={TimerReset}
              label="Auto-close"
              status={g.autoClose ? "After 8 seconds" : "Off"}
              on={g.autoClose}
              onToggle={() => setG((s) => ({ ...s, autoClose: !s.autoClose }))}
            />
            <MiniTile
              icon={Lightbulb}
              label="Driveway lights"
              status={lights ? "On" : "Auto while moving"}
              on={lights}
              onToggle={() => setLights((l) => !l)}
            />
          </div>

          <Tile className={cn(g.obstacle && "ring-1 ring-red-500/60")}>
            <MiniRowToggle
              on={g.obstacle}
              onToggle={() => setG((s) => ({ ...s, obstacle: !s.obstacle, alert: s.obstacle ? null : s.alert }))}
            />
            <p className="mt-1.5 text-xs text-zinc-500">
              {g.alert ?? "Try it: start closing the gate, then park a car in the way."}
            </p>
          </Tile>
        </>
      }
    />
  );
}

function MiniRowToggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onToggle}
      className={cn(
        "flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition",
        on ? "bg-red-600 text-white" : "bg-white/10 text-zinc-100 hover:bg-white/15",
      )}
    >
      <Car className="size-4" /> {on ? "Car in gateway (tap to move it)" : "Park a car in the gateway"}
    </button>
  );
}
