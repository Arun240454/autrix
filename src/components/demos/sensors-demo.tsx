"use client";

import { useEffect, useState } from "react";
import { AppWindow, Droplets, Flame, Footprints, Lightbulb, Radar, Thermometer, Wind } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { ActionButton, Chip, DemoShell, MiniTile, Tile } from "./demo-kit";

type SensorId = "motion" | "window" | "climate" | "smoke" | "leak" | "air";
type Sim = "motion" | "window" | "smoke" | "leak";

const SENSORS: { id: SensorId; label: string; icon: LucideIcon; x: number; y: number; sim?: Sim }[] = [
  { id: "motion", label: "Motion sensor", icon: Footprints, x: 6, y: 9, sim: "motion" },
  { id: "smoke", label: "Smoke detector", icon: Flame, x: 50, y: 4, sim: "smoke" },
  { id: "window", label: "Window contact", icon: AppWindow, x: 80.5, y: 44, sim: "window" },
  { id: "climate", label: "Temperature & humidity", icon: Thermometer, x: 22, y: 42 },
  { id: "air", label: "Air quality", icon: Wind, x: 44, y: 56 },
  { id: "leak", label: "Water leak sensor", icon: Droplets, x: 91, y: 91, sim: "leak" },
];

export function SensorsDemo() {
  const [occupied, setOccupied] = useState(false);
  const [windowOpen, setWindowOpen] = useState(false);
  const [smoke, setSmoke] = useState(false);
  const [leak, setLeak] = useState(false);
  const [follow, setFollow] = useState(true);
  const [temp, setTemp] = useState(24.6);
  const [humidity, setHumidity] = useState(52);
  const [aqi, setAqi] = useState(38);
  const [note, setNote] = useState<string | null>(null);

  // Gentle live readings. An open window lets heat and dust in.
  useEffect(() => {
    const id = window.setInterval(() => {
      setTemp((t) => Math.round((t + (windowOpen ? 0.15 : (24.5 - t) * 0.2)) * 10) / 10);
      setHumidity((h) => Math.round(h + (windowOpen ? 0.6 : (52 - h) * 0.2)));
      setAqi((a) => Math.round(a + (smoke ? 25 : windowOpen ? 4 : (38 - a) * 0.3)));
    }, 1200);
    return () => window.clearInterval(id);
  }, [windowOpen, smoke]);

  // Nobody moving for 8 seconds: room is empty again.
  useEffect(() => {
    if (!occupied) return;
    const id = window.setTimeout(() => {
      setOccupied(false);
      setNote("No motion for a while. Lights switched off.");
    }, 8000);
    return () => window.clearTimeout(id);
  }, [occupied]);

  function trigger(sim: Sim) {
    if (sim === "motion") {
      setOccupied(true);
      setNote(follow ? "Motion detected. Lights on, they'll switch off when the room is empty." : "Motion detected and logged.");
    } else if (sim === "window") {
      const next = !windowOpen;
      setWindowOpen(next);
      setNote(next ? "Window opened. AC paused so you don't cool the outdoors." : "Window closed. AC resumed.");
    } else if (sim === "smoke") {
      const next = !smoke;
      setSmoke(next);
      setNote(next ? "Smoke detected! Siren on, alert sent to everyone in the family." : "Smoke alarm cleared.");
    } else {
      const next = !leak;
      setLeak(next);
      setNote(next ? "Water leak under the cabinet. Main valve closed, alert sent." : "Leak cleared. Valve re-opened.");
    }
  }

  const lightsOn = follow && occupied;
  const active: Record<SensorId, boolean> = {
    motion: occupied,
    window: windowOpen,
    smoke,
    leak,
    climate: false,
    air: aqi > 100,
  };
  const alarm = smoke || leak;

  return (
    <DemoShell
      image="/images/spaces/living.jpg"
      alt="Living room at sunset with sensors marked around the room"
      ar={1344 / 768}
      place="Living room · Sensors"
      imageStyle={{ filter: `brightness(${lightsOn ? 1.05 : 0.62})` }}
      chips={
        <>
          <Chip>
            <Thermometer className="size-3" /> {temp.toFixed(1)}°C · {humidity}%
          </Chip>
          <Chip tone={aqi > 100 ? "alert" : "default"}>AQI {aqi}</Chip>
          {smoke && <Chip tone="alert">Smoke alarm</Chip>}
          {leak && <Chip tone="alert">Water leak</Chip>}
          {lightsOn && (
            <Chip tone="ok">
              <Lightbulb className="size-3" /> Lights on
            </Chip>
          )}
        </>
      }
      overlays={
        <>
          <div aria-hidden className={cn("pointer-events-none absolute inset-0 bg-red-600/25", smoke ? "alarm-flash" : "opacity-0")} />
          {SENSORS.map((s) => {
            const on = active[s.id];
            const danger = (s.id === "smoke" && smoke) || (s.id === "leak" && leak) || (s.id === "air" && aqi > 100);
            const Icon = s.icon;
            const marker = (
              <>
                {on && <span className={cn("absolute inset-0 animate-ping rounded-full", danger ? "bg-red-500/60" : "bg-brand/60")} />}
                <span
                  className={cn(
                    "relative grid size-full place-items-center rounded-full border text-white shadow-lg transition",
                    danger ? "border-red-300 bg-red-600" : on ? "border-amber-200 bg-brand text-brand-foreground" : "border-white/40 bg-black/60",
                  )}
                >
                  <Icon className="size-1/2" />
                </span>
              </>
            );
            const cls = "absolute size-[clamp(22px,3.4%,34px)] -translate-x-1/2 -translate-y-1/2";
            return s.sim ? (
              <button
                key={s.id}
                type="button"
                title={`${s.label}: tap to simulate`}
                aria-label={`Simulate ${s.label}`}
                onClick={() => trigger(s.sim!)}
                className={cls}
                style={{ left: `${s.x}%`, top: `${s.y}%` }}
              >
                {marker}
              </button>
            ) : (
              <span key={s.id} title={s.label} className={cls} style={{ left: `${s.x}%`, top: `${s.y}%` }}>
                {marker}
              </span>
            );
          })}
        </>
      }
      panel={
        <>
          <div className="grid grid-cols-3 gap-2 text-center">
            {[
              { label: "Temp", value: `${temp.toFixed(1)}°` },
              { label: "Humidity", value: `${humidity}%` },
              { label: "AQI", value: String(aqi), bad: aqi > 100 },
            ].map((r) => (
              <Tile key={r.label} className="px-2 py-2.5">
                <p className={cn("text-lg font-semibold tabular-nums", r.bad ? "text-red-400" : "text-zinc-50")}>{r.value}</p>
                <p className="text-[11px] text-zinc-500">{r.label}</p>
              </Tile>
            ))}
          </div>

          <div>
            <p className="mb-1.5 text-xs text-zinc-500">Simulate an event (or tap a sensor on the photo)</p>
            <div className="grid grid-cols-2 gap-2">
              <ActionButton tone={occupied ? "brand" : "ghost"} onClick={() => trigger("motion")}>
                <Footprints className="size-4" /> Walk in
              </ActionButton>
              <ActionButton tone={windowOpen ? "brand" : "ghost"} onClick={() => trigger("window")}>
                <AppWindow className="size-4" /> {windowOpen ? "Close window" : "Open window"}
              </ActionButton>
              <ActionButton tone={smoke ? "danger" : "ghost"} onClick={() => trigger("smoke")}>
                <Flame className="size-4" /> {smoke ? "Clear smoke" : "Smoke test"}
              </ActionButton>
              <ActionButton tone={leak ? "danger" : "ghost"} onClick={() => trigger("leak")}>
                <Droplets className="size-4" /> {leak ? "Fix leak" : "Water leak"}
              </ActionButton>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <MiniTile icon={Lightbulb} label="Lights follow motion" status={follow ? "Automation on" : "Off"} on={follow} onToggle={() => setFollow((f) => !f)} />
            <Tile>
              <div className="flex items-center gap-2">
                <Radar className="size-4 text-brand" />
                <span className="text-sm">{SENSORS.length} sensors</span>
              </div>
              <p className={cn("mt-2 text-xs", alarm ? "text-red-400" : "text-emerald-400")}>{alarm ? "Attention needed" : "All normal"}</p>
            </Tile>
          </div>

          <p className={cn("min-h-8 text-xs", alarm ? "text-red-400" : "text-zinc-400")} aria-live="polite">
            {note ?? "Try it: walk into the room, then open the window."}
          </p>
        </>
      }
    />
  );
}
