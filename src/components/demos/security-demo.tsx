"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Bell, Eye, Lock, LockOpen, Mic, PersonWalking, ShieldCheck, ShieldOff, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { ActionButton, Chip, DemoShell, MiniTile, Tile } from "./demo-kit";

type CamId = "gate" | "garden" | "terrace" | "living";

const CAMS: Record<CamId, { label: string; image: string; zone: { left: number; top: number; width: number; height: number } }> = {
  gate: { label: "Front gate", image: "/images/spaces/entry.jpg", zone: { left: 30, top: 62, width: 20, height: 34 } },
  garden: { label: "Garden", image: "/images/spaces/garden.jpg", zone: { left: 42, top: 60, width: 18, height: 32 } },
  terrace: { label: "Terrace", image: "/images/solution-porch.jpg", zone: { left: 46, top: 56, width: 30, height: 32 } },
  living: { label: "Living room", image: "/images/hero-interior.jpg", zone: { left: 28, top: 55, width: 22, height: 32 } },
};

type Event = { kind: "motion" | "visitor"; cam: CamId } | null;

function now() {
  return new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
}

export function SecurityDemo() {
  const [cam, setCam] = useState<CamId>("gate");
  const [armed, setArmed] = useState(true);
  const [night, setNight] = useState(false);
  const [locked, setLocked] = useState(true);
  const [event, setEvent] = useState<Event>(null);
  const [log, setLog] = useState<{ t: string; text: string }[]>([]);
  const [clock, setClock] = useState<string | null>(null);

  // Camera clock (client only, so server and client HTML match).
  useEffect(() => {
    const id = window.setInterval(() => setClock(now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  function addLog(text: string) {
    setLog((l) => [{ t: now(), text }, ...l].slice(0, 3));
  }

  function motion() {
    setEvent({ kind: "motion", cam });
    addLog(armed ? `Motion at ${CAMS[cam].label}. Alert sent to your phone.` : `Motion at ${CAMS[cam].label} (logged).`);
  }

  function doorbell() {
    setCam("gate");
    setEvent({ kind: "visitor", cam: "gate" });
    addLog("Doorbell pressed at the front gate.");
  }

  function unlock() {
    setLocked(false);
    setEvent(null);
    addLog("Gate door unlocked from the app. Re-locks in 10 seconds.");
    window.setTimeout(() => setLocked(true), 10_000);
  }

  const current = CAMS[cam];
  const showBox = event && event.cam === cam;

  return (
    <DemoShell
      image={current.image}
      alt={`Live camera view: ${current.label}`}
      ar={1344 / 768}
      place={`Cameras · ${current.label}`}
      imageStyle={{ filter: night ? "grayscale(1) brightness(1.35) contrast(1.15)" : "none" }}
      chips={
        <>
          <Chip>
            <span className="size-1.5 animate-pulse rounded-full bg-red-500" /> REC {clock ?? "--:--:--"}
          </Chip>
          <Chip tone={armed ? "ok" : "default"}>
            {armed ? <ShieldCheck className="size-3" /> : <ShieldOff className="size-3" />} {armed ? "Armed" : "Disarmed"}
          </Chip>
          {showBox && (
            <Chip tone="alert">
              {event.kind === "visitor" ? <Bell className="size-3" /> : <PersonWalking className="size-3" />}
              {event.kind === "visitor" ? "Visitor at gate" : "Motion detected"}
            </Chip>
          )}
        </>
      }
      overlays={
        <>
          <div aria-hidden className={cn("pointer-events-none absolute inset-0 bg-emerald-400/30 mix-blend-color transition-opacity", night ? "opacity-100" : "opacity-0")} />
          <div aria-hidden className="scanlines pointer-events-none absolute inset-0 opacity-60" />
          {showBox && (
            <div
              aria-hidden
              className="pointer-events-none absolute rounded-sm border-2 border-red-500 shadow-[0_0_0_9999px_rgba(0,0,0,.15)]"
              style={{ left: `${current.zone.left}%`, top: `${current.zone.top}%`, width: `${current.zone.width}%`, height: `${current.zone.height}%` }}
            >
              <span className="absolute -top-5 left-0 rounded bg-red-500 px-1.5 text-[10px] font-medium text-white">
                {event.kind === "visitor" ? "Person · 97%" : "Motion"}
              </span>
              <span className="alarm-flash absolute inset-0 bg-red-500/15" />
            </div>
          )}
          <span className="pointer-events-none absolute bottom-[3%] right-[2%] font-mono text-[clamp(8px,1vw,12px)] text-white/80">
            CAM {Object.keys(CAMS).indexOf(cam) + 1} · {current.label.toUpperCase()}
          </span>
        </>
      }
      panel={
        <>
          <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Cameras">
            {(Object.keys(CAMS) as CamId[]).map((id) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={cam === id}
                aria-label={CAMS[id].label}
                onClick={() => setCam(id)}
                className={cn(
                  "relative aspect-video overflow-hidden rounded-lg ring-2 transition",
                  cam === id ? "ring-brand" : "ring-transparent opacity-70 hover:opacity-100",
                )}
              >
                <Image src={CAMS[id].image} alt="" fill sizes="80px" className="object-cover" />
                {event?.cam === id && <span className="absolute right-1 top-1 size-2 animate-pulse rounded-full bg-red-500" />}
              </button>
            ))}
          </div>

          {event?.kind === "visitor" ? (
            <Tile className="ring-1 ring-brand/60">
              <p className="flex items-center gap-2 text-sm font-medium text-zinc-50">
                <Bell className="size-4 text-brand" /> Someone is at the front gate
              </p>
              <div className="mt-3 grid grid-cols-3 gap-2">
                <ActionButton onClick={unlock}>
                  <LockOpen className="size-4" /> Unlock
                </ActionButton>
                <ActionButton tone="ghost" onClick={() => addLog("Two-way audio started with the visitor.")}>
                  <Mic className="size-4" /> Talk
                </ActionButton>
                <ActionButton tone="ghost" onClick={() => setEvent(null)}>
                  <X className="size-4" /> Dismiss
                </ActionButton>
              </div>
            </Tile>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <ActionButton tone="ghost" onClick={motion}>
                <PersonWalking className="size-4" /> Simulate motion
              </ActionButton>
              <ActionButton tone="ghost" onClick={doorbell}>
                <Bell className="size-4" /> Ring doorbell
              </ActionButton>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <MiniTile icon={ShieldCheck} label="Alarm" status={armed ? "Armed (away)" : "Disarmed"} on={armed} onToggle={() => setArmed((a) => !a)} />
            <MiniTile icon={Eye} label="Night vision" status={night ? "Infrared on" : "Off"} on={night} onToggle={() => setNight((n) => !n)} />
          </div>
          <Tile>
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-sm">
                {locked ? <Lock className="size-4 text-emerald-400" /> : <LockOpen className="size-4 text-brand" />}
                Gate door {locked ? "locked" : "unlocked"}
              </span>
              <button
                type="button"
                onClick={() => (locked ? unlock() : setLocked(true))}
                className="rounded-lg border border-white/15 px-3 py-1 text-xs hover:bg-white/10"
              >
                {locked ? "Unlock" : "Lock now"}
              </button>
            </div>
          </Tile>

          <div className="min-h-16 space-y-1 text-xs" aria-live="polite">
            {log.length === 0 ? (
              <p className="text-zinc-500">Try it: simulate motion or ring the doorbell.</p>
            ) : (
              log.map((l, i) => (
                <p key={l.t + i} className={cn("truncate", i === 0 ? "text-zinc-200" : "text-zinc-500")}>
                  <span className="font-mono text-zinc-500">{l.t}</span> {l.text}
                </p>
              ))
            )}
          </div>
        </>
      }
    />
  );
}
