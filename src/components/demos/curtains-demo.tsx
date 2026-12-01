"use client";

import { useState } from "react";
import { Bed, Clock, Moon, Sun, SunDim, Sunrise } from "lucide-react";
import { cn } from "@/lib/utils";
import { ActionButton, Chip, DemoShell, MiniTile, SceneGrid, Slider, Tile, fabric, sheer } from "./demo-kit";

type SceneKey = "wake" | "glare" | "evening" | "sleep";
const SCENES: Record<SceneKey, { sheer: number; blackout: number }> = {
  wake: { sheer: 0, blackout: 0 },
  glare: { sheer: 100, blackout: 0 },
  evening: { sheer: 100, blackout: 55 },
  sleep: { sheer: 100, blackout: 100 },
};

// The window glass in the photo, in % of the image.
const WINDOW = { left: 34.5, top: 6, width: 35.5, height: 94 };

export function CurtainsDemo() {
  const [sheerPct, setSheer] = useState(0);
  const [blackout, setBlackout] = useState(0);
  const [scene, setScene] = useState<SceneKey | null>("wake");
  const [sunSensor, setSunSensor] = useState(true);
  const [harshSun, setHarshSun] = useState(false);
  const [schedule, setSchedule] = useState(true);
  const [note, setNote] = useState<string | null>(null);

  function apply(key: SceneKey) {
    setSheer(SCENES[key].sheer);
    setBlackout(SCENES[key].blackout);
    setScene(key);
    setNote(null);
  }

  function toggleSun() {
    const next = !harshSun;
    setHarshSun(next);
    if (next && sunSensor && sheerPct < 100) {
      setSheer(100);
      setScene(null);
      setNote("Sunlight sensor: strong glare detected. Sheers closed, the view stays.");
    } else setNote(null);
  }

  const glare = harshSun ? Math.max(0, 1 - sheerPct / 100) * Math.max(0, 1 - blackout / 100) : 0;
  const brightness = 1 - 0.55 * (blackout / 100) - 0.08 * (sheerPct / 100) + 0.12 * glare;

  return (
    <DemoShell
      image="/images/demos/curtains.jpg"
      alt="Living room with floor-to-ceiling windows, sheer and blackout curtains, and a city view"
      ar={722 / 526}
      place="Living room · Curtains"
      imageStyle={{ filter: `brightness(${brightness})` }}
      chips={
        <>
          <Chip>Sheers {sheerPct}%</Chip>
          <Chip>Blackout {blackout}%</Chip>
          {harshSun && <Chip tone={glare > 0.4 ? "alert" : "ok"}>{glare > 0.4 ? "Glare!" : "Glare blocked"}</Chip>}
        </>
      }
      overlays={
        <>
          {/* Sun glare through the open window */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 mix-blend-screen transition-opacity duration-700"
            style={{ opacity: glare, background: "radial-gradient(40% 55% at 52% 45%, rgba(255,230,170,.9), transparent 70%)" }}
          />
          <div
            aria-hidden
            className="pointer-events-none absolute"
            style={{ left: `${WINDOW.left}%`, top: `${WINDOW.top}%`, width: `${WINDOW.width}%`, height: `${WINDOW.height}%` }}
          >
            {(["left", "right"] as const).map((side) => (
              <div key={side}>
                <Panel side={side} pct={sheerPct} bg={sheer} />
                <Panel side={side} pct={blackout} bg={fabric(0.98)} shadow />
              </div>
            ))}
          </div>
        </>
      }
      panel={
        <>
          <SceneGrid<SceneKey>
            scenes={[
              { key: "wake", label: "Wake up", icon: Sunrise },
              { key: "glare", label: "No glare", icon: SunDim },
              { key: "evening", label: "Evening", icon: Moon },
              { key: "sleep", label: "Sleep", icon: Bed },
            ]}
            active={scene}
            onSelect={apply}
          />

          <Tile>
            <Row label="Sheer curtains" value={sheerPct} />
            <Slider label="Sheer curtains closed" value={sheerPct} onChange={(v) => { setSheer(v); setScene(null); }} />
            <div className="mt-3">
              <Row label="Blackout curtains" value={blackout} />
              <Slider label="Blackout curtains closed" value={blackout} onChange={(v) => { setBlackout(v); setScene(null); }} />
            </div>
          </Tile>

          <div className="grid grid-cols-2 gap-3">
            <MiniTile icon={Sun} label="Sunlight sensor" status={sunSensor ? "Closes sheers on glare" : "Off"} on={sunSensor} onToggle={() => setSunSensor((s) => !s)} />
            <MiniTile icon={Clock} label="Schedule" status={schedule ? "Open at 7:00 am" : "No schedule"} on={schedule} onToggle={() => setSchedule((s) => !s)} />
          </div>

          <ActionButton tone={harshSun ? "brand" : "ghost"} onClick={toggleSun}>
            <Sun className="size-4" /> {harshSun ? "Afternoon sun is out" : "Simulate harsh afternoon sun"}
          </ActionButton>
          <p className={cn("min-h-8 text-xs", note ? "text-emerald-400" : "text-zinc-400")}>
            {note ?? "Try it: open everything with Wake up, then simulate the afternoon sun."}
          </p>
        </>
      }
    />
  );
}

function Row({ label, value }: { label: string; value: number }) {
  return (
    <div className="mb-1.5 flex items-center justify-between text-sm">
      <span>{label}</span>
      <span className="tabular-nums text-zinc-400">{value === 0 ? "Open" : value === 100 ? "Closed" : `${value}% closed`}</span>
    </div>
  );
}

function Panel({ side, pct, bg, shadow }: { side: "left" | "right"; pct: number; bg: string; shadow?: boolean }) {
  return (
    <div
      className={cn(
        "absolute top-0 h-full w-1/2 transition-transform duration-[1200ms] ease-in-out",
        side === "left" ? "left-0 origin-left" : "right-0 origin-right",
      )}
      style={{
        transform: `scaleX(${Math.max(0.001, pct / 100)})`,
        background: bg,
        boxShadow: shadow ? "inset 0 -40px 50px rgba(0,0,0,.35)" : undefined,
      }}
    />
  );
}
