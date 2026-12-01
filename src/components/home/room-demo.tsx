"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";
import {
  Blinds,
  Clapperboard,
  Lightbulb,
  Lock,
  Minus,
  Moon,
  Plus,
  Snowflake,
  Sunset,
  Tv,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { RoomCurtains } from "./room-curtains";
import { TvScreen } from "./tv-screen";

type RoomState = {
  lights: number; // 0-100
  curtainsOpen: boolean;
  ac: boolean;
  temp: number;
  tv: boolean;
};

const SCENES = {
  evening: {
    label: "Evening",
    icon: Sunset,
    state: { lights: 85, curtainsOpen: true, ac: true, temp: 24, tv: false },
  },
  movie: {
    label: "Movie",
    icon: Clapperboard,
    state: { lights: 12, curtainsOpen: false, ac: true, temp: 23, tv: true },
  },
  night: {
    label: "Night",
    icon: Moon,
    state: { lights: 4, curtainsOpen: false, ac: true, temp: 26, tv: false },
  },
  away: {
    label: "Away",
    icon: Lock,
    state: { lights: 0, curtainsOpen: false, ac: false, temp: 26, tv: false },
  },
} satisfies Record<string, { label: string; icon: typeof Moon; state: RoomState }>;

type SceneKey = keyof typeof SCENES;

export function RoomDemo() {
  const [room, setRoom] = useState<RoomState>(SCENES.evening.state);
  const [scene, setScene] = useState<SceneKey | null>("evening");

  function update(patch: Partial<RoomState>) {
    setRoom((r) => ({ ...r, ...patch }));
    setScene(null);
  }

  function applyScene(key: SceneKey) {
    setRoom(SCENES[key].state);
    setScene(key);
  }

  const level = room.lights / 100;
  const brightness = 0.22 + 0.78 * level - (room.curtainsOpen ? 0 : 0.06);

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
      {/* The room. The frame fills its grid cell; the "stage" inside covers it while keeping
          the photo's aspect ratio, so the curtain/TV overlays stay aligned with the picture. */}
      <div className="relative aspect-[1344/768] w-full overflow-hidden rounded-3xl border border-white/10 bg-black shadow-2xl shadow-black/50 [container-type:size] lg:aspect-auto lg:min-h-[440px]">
        <div className="absolute left-1/2 top-1/2 h-[max(100cqh,calc(100cqw*768/1344))] w-[max(100cqw,calc(100cqh*1344/768))] -translate-x-1/2 -translate-y-1/2">
        <Image
          src="/images/hero-interior.jpg"
          alt="Living room with automated cove lighting, curtains and TV"
          fill
          priority
          sizes="(min-width: 1152px) 800px, 100vw"
          className="object-cover transition-[filter] duration-700 ease-out"
          style={{ filter: `brightness(${brightness}) saturate(${0.7 + 0.3 * level})` }}
        />

        {/* Warm light from lamps and the ceiling cove */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 mix-blend-screen transition-opacity duration-700"
          style={{
            opacity: level,
            background:
              "radial-gradient(18% 22% at 20% 46%, rgba(255,190,110,.55), transparent 70%)," +
              "radial-gradient(16% 22% at 76% 49%, rgba(255,190,110,.5), transparent 70%)," +
              "linear-gradient(180deg, transparent 9%, rgba(255,200,120,.35) 13%, transparent 19%)",
          }}
        />

        {/* Drapes in the window recess, behind the sofa, plant and armchair */}
        <RoomCurtains open={room.curtainsOpen ? 1 : 0} brightness={0.3 + 0.75 * level} />

        {/* TV: picture projected onto the angled screen in the photo, with light spill */}
        <TvScreen on={room.tv} />

        {/* Cool tint when the AC is running */}
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-0 bg-sky-400/10 mix-blend-soft-light transition-opacity duration-700",
            room.ac ? "opacity-100" : "opacity-0",
          )}
        />

        </div>

        {/* Status chips */}
        <div className="absolute left-3 top-3 flex flex-wrap gap-2 text-[11px] font-medium sm:left-4 sm:top-4 sm:text-xs">
          <span className="flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1.5 text-white backdrop-blur">
            <span className="size-1.5 animate-pulse rounded-full bg-emerald-400" /> Living room
          </span>
          <span className="rounded-full bg-black/55 px-3 py-1.5 text-white backdrop-blur">
            {scene ? `Scene: ${SCENES[scene].label}` : "Custom"}
          </span>
          <span className="hidden rounded-full bg-black/55 px-3 py-1.5 text-white backdrop-blur sm:inline">
            <Snowflake className="mr-1 inline size-3" />
            {room.ac ? `${room.temp}°C · cooling` : "AC off"}
          </span>
        </div>
      </div>

      {/* The app: a compact side panel, sized to sit level with the photo */}
      <div className="flex flex-col gap-3 rounded-3xl border border-white/10 bg-zinc-900/80 p-4 backdrop-blur">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-zinc-500">Autrix app</p>
            <p className="text-sm font-semibold text-zinc-50">Living room</p>
          </div>
          <span className="flex items-center gap-1.5 text-xs text-emerald-400">
            <span className="size-1.5 animate-pulse rounded-full bg-emerald-400" /> Online
          </span>
        </div>

        <div className="grid grid-cols-4 gap-2" role="group" aria-label="Scenes">
          {(Object.keys(SCENES) as SceneKey[]).map((key) => {
            const { label, icon: Icon } = SCENES[key];
            const active = scene === key;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                onClick={() => applyScene(key)}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 rounded-xl border px-1 py-2.5 text-xs transition",
                  active
                    ? "border-brand bg-brand text-brand-foreground"
                    : "border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10",
                )}
              >
                <Icon className="size-4" />
                {label}
              </button>
            );
          })}
        </div>

        <div className="grid flex-1 grid-cols-2 content-between gap-3">
          <Tile className="col-span-2">
            <Row icon={Lightbulb} label={`Lights ${room.lights}%`} on={room.lights > 0} onToggle={() => update({ lights: room.lights > 0 ? 0 : 80 })} />
            <input
              type="range"
              min={0}
              max={100}
              value={room.lights}
              aria-label="Light brightness"
              onChange={(e) => update({ lights: Number(e.target.value) })}
              className="mt-2 w-full accent-[var(--brand)]"
            />
          </Tile>

          <MiniTile
            icon={Blinds}
            label="Curtains"
            status={room.curtainsOpen ? "Open" : "Closed"}
            on={room.curtainsOpen}
            onToggle={() => update({ curtainsOpen: !room.curtainsOpen })}
          />

          <MiniTile
            icon={Tv}
            label="TV"
            status={room.tv ? "Playing" : "Off"}
            on={room.tv}
            onToggle={() => update({ tv: !room.tv })}
          />

          <Tile className="col-span-2">
            <Row icon={Snowflake} label="AC" on={room.ac} onToggle={() => update({ ac: !room.ac })} />
            <div className={cn("mt-2 flex items-center justify-between gap-3 transition-opacity", !room.ac && "opacity-40")}>
              <button
                type="button"
                aria-label="Lower temperature"
                disabled={!room.ac || room.temp <= 16}
                onClick={() => update({ temp: room.temp - 1 })}
                className="grid size-8 place-items-center rounded-full border border-white/15 text-zinc-200 hover:bg-white/10 disabled:opacity-40"
              >
                <Minus className="size-4" />
              </button>
              <span className="text-xl font-semibold tabular-nums text-zinc-50" aria-live="polite">
                {room.temp}°C
              </span>
              <button
                type="button"
                aria-label="Raise temperature"
                disabled={!room.ac || room.temp >= 30}
                onClick={() => update({ temp: room.temp + 1 })}
                className="grid size-8 place-items-center rounded-full border border-white/15 text-zinc-200 hover:bg-white/10 disabled:opacity-40"
              >
                <Plus className="size-4" />
              </button>
            </div>
          </Tile>
        </div>
      </div>
    </div>
  );
}

function Tile({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("min-w-0 rounded-2xl bg-white/5 p-3", className)}>{children}</div>;
}

/** Half-width tile: icon and switch on top, name and status underneath, so nothing overflows. */
function MiniTile({
  icon: Icon,
  label,
  status,
  on,
  onToggle,
}: {
  icon: typeof Moon;
  label: string;
  status: string;
  on: boolean;
  onToggle: () => void;
}) {
  return (
    <Tile>
      <div className="flex items-center justify-between gap-2">
        <span
          className={cn(
            "grid size-7 place-items-center rounded-full transition",
            on ? "bg-brand/20 text-brand" : "bg-white/5 text-zinc-500",
          )}
        >
          <Icon className="size-3.5" />
        </span>
        <Switch label={label} on={on} onToggle={onToggle} />
      </div>
      <p className="mt-2 truncate text-sm text-zinc-200">{label}</p>
      <p className="text-xs text-zinc-500">{status}</p>
    </Tile>
  );
}

function Switch({ label, on, onToggle }: { label: string; on: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onToggle}
      className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors", on ? "bg-brand" : "bg-zinc-700")}
    >
      <span
        className={cn(
          "absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow transition-transform",
          on && "translate-x-5",
        )}
      />
    </button>
  );
}

function Row({
  icon: Icon,
  label,
  on,
  onToggle,
}: {
  icon: typeof Moon;
  label: string;
  on: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="flex min-w-0 items-center gap-2 text-sm text-zinc-200">
        <span
          className={cn(
            "grid size-7 shrink-0 place-items-center rounded-full transition",
            on ? "bg-brand/20 text-brand" : "bg-white/5 text-zinc-500",
          )}
        >
          <Icon className="size-3.5" />
        </span>
        <span className="truncate">{label}</span>
      </span>
      <Switch label={label} on={on} onToggle={onToggle} />
    </div>
  );
}
