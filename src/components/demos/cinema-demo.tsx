"use client";

import Image from "next/image";
import { useState } from "react";
import { Blinds, Clapperboard, Coffee, Lightbulb, Pause, Play, Power, Projector, Volume2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { ActionButton, Chip, DemoShell, MiniTile, SceneGrid, Slider, Tile } from "./demo-kit";

type SceneKey = "movie" | "interval" | "lightsup" | "off";
type Room = { lights: number; screen: boolean; curtainsOpen: boolean; playing: boolean };

const SCENES: Record<SceneKey, Room> = {
  movie: { lights: 6, screen: true, curtainsOpen: true, playing: true },
  interval: { lights: 45, screen: true, curtainsOpen: true, playing: false },
  lightsup: { lights: 100, screen: false, curtainsOpen: false, playing: false },
  off: { lights: 0, screen: false, curtainsOpen: false, playing: false },
};

// Screen area in % of the photo.
const SCREEN = { left: 45.5, top: 14.5, right: 79, bottom: 56 };
const clip = `inset(${SCREEN.top}% ${100 - SCREEN.right}% ${100 - SCREEN.bottom}% ${SCREEN.left}%)`;

export function CinemaDemo() {
  const [room, setRoom] = useState<Room>(SCENES.lightsup);
  const [scene, setScene] = useState<SceneKey | null>("lightsup");
  const [volume, setVolume] = useState(60);

  function update(patch: Partial<Room>) {
    setRoom((r) => ({ ...r, ...patch }));
    setScene(null);
  }
  function apply(key: SceneKey) {
    setRoom(SCENES[key]);
    setScene(key);
  }

  const level = room.lights / 100;
  const showing = room.screen && room.curtainsOpen;
  const status = !room.screen ? "Projector off" : room.playing ? "Now playing" : "Paused";

  return (
    <DemoShell
      image="/images/demos/cinema.jpg"
      alt="Home theatre with recliners, a projection screen, masking curtains and wall lighting"
      ar={1015 / 535}
      place="Home theatre"
      imageStyle={{ filter: `brightness(${0.28 + 0.72 * level})` }}
      chips={
        <>
          <Chip>
            <Clapperboard className="size-3" /> {status}
          </Chip>
          <Chip>
            <Lightbulb className="size-3" /> {room.lights}%
          </Chip>
          {room.playing && room.screen && (
            <Chip>
              <Volume2 className="size-3" /> {volume}%
            </Chip>
          )}
        </>
      }
      overlays={
        <>
          {/* Wall and ceiling cove light */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 mix-blend-screen transition-opacity duration-700"
            style={{
              opacity: level * 0.9,
              background:
                "radial-gradient(6% 22% at 32% 36%, rgba(255,190,110,.5), transparent 70%)," +
                "radial-gradient(6% 22% at 95% 38%, rgba(255,190,110,.45), transparent 70%)," +
                "linear-gradient(180deg, rgba(255,200,130,.25), transparent 8%)",
            }}
          />
          {/* The screen stays bright even when the room is dark */}
          <div
            aria-hidden
            className={cn("pointer-events-none absolute inset-0 transition-opacity duration-700", showing ? "opacity-100" : "opacity-0")}
            style={{ clipPath: clip }}
          >
            <Image src="/images/demos/cinema.jpg" alt="" fill sizes="(min-width: 1152px) 800px, 100vw" className="object-cover" />
            <div className={cn("tv-shift absolute inset-0 mix-blend-overlay transition-opacity", room.playing ? "opacity-25" : "opacity-0")} />
            {!room.playing && (
              <div className="absolute inset-0 grid place-items-center bg-black/30">
                <Pause className="size-[6%] text-white/80" />
              </div>
            )}
          </div>
          {/* Projector off: dark screen */}
          <div
            aria-hidden
            className={cn("pointer-events-none absolute bg-zinc-900 transition-opacity duration-500", room.screen ? "opacity-0" : "opacity-95")}
            style={{ left: `${SCREEN.left}%`, top: `${SCREEN.top}%`, width: `${SCREEN.right - SCREEN.left}%`, height: `${SCREEN.bottom - SCREEN.top}%` }}
          />
          {/* Light from the screen falling on the seats */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 mix-blend-screen transition-opacity duration-700"
            style={{
              opacity: showing && room.playing ? 0.45 * (1 - level) : 0,
              background: "radial-gradient(40% 45% at 62% 60%, rgba(110,160,255,.55), transparent 70%)",
            }}
          />
          {/* Masking curtains closing over the screen */}
          <div
            aria-hidden
            className="pointer-events-none absolute"
            style={{ left: `${SCREEN.left - 1}%`, top: `${SCREEN.top - 3}%`, width: `${SCREEN.right - SCREEN.left + 2}%`, height: `${SCREEN.bottom - SCREEN.top + 6}%` }}
          >
            {(["left", "right"] as const).map((side) => (
              <div
                key={side}
                className={cn(
                  "absolute top-0 h-full w-1/2 transition-transform duration-[1400ms] ease-in-out",
                  side === "left" ? "left-0 origin-left" : "right-0 origin-right",
                )}
                style={{
                  transform: `scaleX(${room.curtainsOpen ? 0.001 : 1})`,
                  background: "repeating-linear-gradient(90deg, rgba(30,30,36,.98) 0 7%, rgba(18,18,22,.98) 7% 14%)",
                }}
              />
            ))}
          </div>
        </>
      }
      panel={
        <>
          <SceneGrid<SceneKey>
            scenes={[
              { key: "movie", label: "Movie", icon: Clapperboard },
              { key: "interval", label: "Interval", icon: Coffee },
              { key: "lightsup", label: "Lights up", icon: Lightbulb },
              { key: "off", label: "All off", icon: Power },
            ]}
            active={scene}
            onSelect={apply}
          />

          <Tile>
            <div className="mb-1.5 flex items-center justify-between text-sm">
              <span>Room lights</span>
              <span className="tabular-nums text-zinc-400">{room.lights}%</span>
            </div>
            <Slider label="Room lights" value={room.lights} onChange={(v) => update({ lights: v })} />
          </Tile>

          <div className="grid grid-cols-2 gap-3">
            <MiniTile icon={Projector} label="Projector" status={room.screen ? "On" : "Off"} on={room.screen} onToggle={() => update({ screen: !room.screen, playing: room.screen ? false : room.playing })} />
            <MiniTile icon={Blinds} label="Screen curtains" status={room.curtainsOpen ? "Open" : "Closed"} on={room.curtainsOpen} onToggle={() => update({ curtainsOpen: !room.curtainsOpen })} />
          </div>

          <Tile>
            <div className="flex items-center gap-3">
              <ActionButton
                onClick={() => update({ playing: !room.playing, screen: true, curtainsOpen: true })}
                tone={room.playing ? "ghost" : "brand"}
              >
                {room.playing ? <Pause className="size-4" /> : <Play className="size-4" />}
              </ActionButton>
              <div className="min-w-0 flex-1">
                <Slider label="Volume" value={volume} onChange={setVolume} />
              </div>
              <span aria-hidden className="flex h-6 items-end gap-0.5">
                {[0, 1, 2, 3, 4].map((i) => (
                  <span
                    key={i}
                    className={cn("w-1 rounded-sm bg-brand", room.playing && room.screen ? "eq-bar" : "opacity-30")}
                    style={{ height: `${Math.max(15, volume)}%`, animationDelay: `${i * 0.13}s` }}
                  />
                ))}
              </span>
            </div>
          </Tile>
          <p className="text-xs text-zinc-400">Try it: tap Movie and watch the room get ready.</p>
        </>
      }
    />
  );
}
