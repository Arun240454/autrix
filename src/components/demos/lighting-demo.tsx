"use client";

import { useState } from "react";
import { BookOpen, Lamp, Lightbulb, Moon, Sofa, Sunrise, Sun } from "lucide-react";
import { Chip, DemoShell, SceneGrid, Slider, Tile } from "./demo-kit";

type SceneKey = "relax" | "read" | "night" | "wake";
type Lights = { main: number; cove: number; lamps: number; kelvin: number };

const SCENES: Record<SceneKey, Lights> = {
  relax: { main: 30, cove: 75, lamps: 80, kelvin: 2700 },
  read: { main: 85, cove: 40, lamps: 100, kelvin: 4000 },
  night: { main: 0, cove: 8, lamps: 12, kelvin: 2700 },
  wake: { main: 70, cove: 50, lamps: 0, kelvin: 5200 },
};

export function LightingDemo() {
  const [l, setL] = useState<Lights>(SCENES.relax);
  const [scene, setScene] = useState<SceneKey | null>("relax");

  function update(patch: Partial<Lights>) {
    setL((s) => ({ ...s, ...patch }));
    setScene(null);
  }
  function apply(key: SceneKey) {
    setL(SCENES[key]);
    setScene(key);
  }

  const t = (l.kelvin - 2700) / (6500 - 2700); // 0 warm … 1 cool
  const brightness = 0.32 + 0.5 * (l.main / 100) + 0.12 * (l.cove / 100) + 0.08 * (l.lamps / 100);

  return (
    <DemoShell
      image="/images/spaces/bedroom.jpg"
      alt="Bedroom with bedside lamps, a lit ceiling cove and sheer curtains"
      ar={1344 / 768}
      place="Master bedroom · Lights"
      imageStyle={{ filter: `brightness(${brightness}) saturate(${0.75 + 0.25 * (l.main / 100)})` }}
      chips={
        <>
          <Chip>
            <Lightbulb className="size-3" /> {scene ? labelOf(scene) : "Custom"}
          </Chip>
          <Chip>{l.kelvin}K</Chip>
        </>
      }
      overlays={
        <>
          {/* Ceiling cove */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 mix-blend-screen transition-opacity duration-700"
            style={{
              opacity: l.cove / 100,
              background: "linear-gradient(180deg, rgba(255,205,140,.55) 0%, rgba(255,205,140,.15) 10%, transparent 20%)",
              maskImage: "linear-gradient(to right, transparent 48%, black 60%)",
              WebkitMaskImage: "linear-gradient(to right, transparent 48%, black 60%)",
            }}
          />
          {/* Bedside lamps */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 mix-blend-screen transition-opacity duration-700"
            style={{
              opacity: l.lamps / 100,
              background:
                "radial-gradient(9% 16% at 55.5% 49%, rgba(255,200,120,.8), transparent 70%)," +
                "radial-gradient(9% 16% at 92.5% 52%, rgba(255,200,120,.8), transparent 70%)",
            }}
          />
          {/* Colour temperature */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 mix-blend-soft-light transition-opacity duration-700"
            style={{ background: "rgb(255,150,70)", opacity: (1 - t) * 0.45 }}
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 mix-blend-soft-light transition-opacity duration-700"
            style={{ background: "rgb(120,170,255)", opacity: t * 0.55 }}
          />
        </>
      }
      panel={
        <>
          <SceneGrid<SceneKey>
            scenes={[
              { key: "relax", label: "Relax", icon: Sofa },
              { key: "read", label: "Read", icon: BookOpen },
              { key: "night", label: "Night", icon: Moon },
              { key: "wake", label: "Wake up", icon: Sunrise },
            ]}
            active={scene}
            onSelect={apply}
          />

          <Tile className="space-y-3">
            <Zone icon={Lightbulb} label="Main lights" value={l.main} onChange={(v) => update({ main: v })} />
            <Zone icon={Sun} label="Ceiling cove" value={l.cove} onChange={(v) => update({ cove: v })} />
            <Zone icon={Lamp} label="Bedside lamps" value={l.lamps} onChange={(v) => update({ lamps: v })} />
          </Tile>

          <Tile>
            <div className="mb-1.5 flex items-center justify-between text-sm">
              <span>Colour temperature</span>
              <span className="tabular-nums text-zinc-400">{l.kelvin}K</span>
            </div>
            <div className="h-1.5 rounded-full bg-gradient-to-r from-amber-400 via-zinc-100 to-sky-300" aria-hidden />
            <Slider label="Colour temperature" min={2700} max={6500} value={l.kelvin} onChange={(v) => update({ kelvin: Math.round(v / 100) * 100 })} />
            <div className="flex justify-between text-[11px] text-zinc-500">
              <span>Warm</span>
              <span>Daylight</span>
            </div>
          </Tile>
          <p className="text-xs text-zinc-400">Try it: switch between Read and Night, or slide the colour temperature.</p>
        </>
      }
    />
  );
}

function labelOf(key: SceneKey) {
  return { relax: "Relax", read: "Read", night: "Night", wake: "Wake up" }[key];
}

function Zone({ icon: Icon, label, value, onChange }: { icon: typeof Sun; label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-sm">
        <span className="flex items-center gap-2">
          <Icon className="size-4 text-brand" /> {label}
        </span>
        <span className="tabular-nums text-zinc-400">{value === 0 ? "Off" : `${value}%`}</span>
      </div>
      <Slider label={label} value={value} onChange={onChange} />
    </div>
  );
}
