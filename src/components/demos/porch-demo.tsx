"use client";

import { useEffect, useState } from "react";
import { CloudRain, Lightbulb, Sparkles, Sun, TriangleExclamationPoint, Umbrella, Wind } from "lucide-react";
import { cn } from "@/lib/utils";
import { ActionButton, Chip, DemoShell, MiniTile, Segmented, Slider, Tile } from "./demo-kit";

type Weather = "clear" | "rain" | "wind";

export function PorchDemo() {
  const [pos, setPos] = useState(100); // 0 = retracted (open sky), 100 = fully covered
  const [target, setTarget] = useState(100);
  const [weather, setWeatherState] = useState<Weather>("clear");
  const [auto, setAutoState] = useState(true);
  const [lights, setLights] = useState(true);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    if (pos === target) return;
    const id = window.setInterval(() => {
      setPos((p) => (p < target ? Math.min(target, p + 1.5) : Math.max(target, p - 1.5)));
    }, 60);
    return () => window.clearInterval(id);
  }, [pos, target]);

  function react(w: Weather, isAuto: boolean) {
    if (!isAuto) return setNote(null);
    if (w === "rain") {
      setTarget(100);
      setNote("Rain sensor: closing the roof to keep the furniture dry.");
    } else if (w === "wind") {
      setTarget(0);
      setNote("Wind sensor: 48 km/h gusts. Retracting the roof to protect it.");
    } else setNote(null);
  }

  function setWeather(w: Weather) {
    setWeatherState(w);
    react(w, auto);
  }

  function setAuto(a: boolean) {
    setAutoState(a);
    react(weather, a);
  }

  function manual(t: number) {
    setTarget(t);
    setNote(auto && weather !== "clear" ? "Manual override. Auto mode will react to the next weather change." : null);
  }

  const wet = weather === "rain" && pos < 60;
  const photoFilter = `brightness(${weather === "rain" ? 0.8 : 1}) saturate(${weather === "rain" ? 0.85 : 1})`;
  const rainMask = pos > 85 ? "linear-gradient(to right, transparent 68%, black 80%)" : undefined;
  const moving = pos !== target;
  const state = moving ? (target > pos ? "Closing" : "Opening") : pos === 100 ? "Roof closed" : pos === 0 ? "Roof open" : `${Math.round(pos)}% closed`;

  return (
    <DemoShell
      image="/images/solution-porch.jpg"
      alt="Covered terrace with a motorised roof, sofas and a garden at dusk"
      ar={1344 / 768}
      place="Terrace · Pergola"
      imageStyle={{ filter: photoFilter }}
      chips={
        <>
          <Chip>
            <Umbrella className="size-3" /> {state}
          </Chip>
          <Chip>
            {weather === "rain" ? <CloudRain className="size-3" /> : weather === "wind" ? <Wind className="size-3" /> : <Sun className="size-3" />}
            {weather === "rain" ? "Raining" : weather === "wind" ? "Wind 48 km/h" : "Clear"}
          </Chip>
          {wet && (
            <Chip tone="alert">
              <TriangleExclamationPoint className="size-3" /> Furniture getting wet
            </Chip>
          )}
        </>
      }
      overlays={
        <>
          {/* Rain: everywhere when the roof is open, only over the garden when it is covered */}
          <div
            aria-hidden
            className={cn("rain pointer-events-none absolute inset-0 transition-opacity duration-500", weather === "rain" ? "opacity-100" : "opacity-0")}
            style={{ maskImage: rainMask, WebkitMaskImage: rainMask }}
          />
          {/* Ambient lighting: table lamp and a strip under the roof edge */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 mix-blend-screen transition-opacity duration-700"
            style={{
              opacity: lights ? 1 : 0,
              background:
                "radial-gradient(9% 14% at 41% 58%, rgba(255,190,110,.7), transparent 70%)," +
                "linear-gradient(176deg, transparent 33%, rgba(255,200,130,.28) 38%, transparent 46%)," +
                "radial-gradient(40% 25% at 45% 80%, rgba(255,190,120,.18), transparent 70%)",
            }}
          />
        </>
      }
      panel={
        <>
          {/* Side view of the roof */}
          <Tile>
            <p className="mb-2 text-xs text-zinc-500">Live view (side)</p>
            <svg viewBox="0 0 200 70" className="w-full" role="img" aria-label={state}>
              <rect x="0" y="6" width="14" height="64" fill="#3f3f46" />
              <line x1="14" y1="16" x2="190" y2="22" stroke="#52525b" strokeWidth="1" strokeDasharray="3 3" />
              <line x1="188" y1="22" x2="188" y2="70" stroke="#52525b" strokeWidth="2" />
              <line x1="14" y1="16" x2={14 + 1.74 * pos} y2={16 + 0.06 * pos} stroke={moving ? "#f5a524" : "#a1a1aa"} strokeWidth="5" strokeLinecap="round" />
              <rect x="70" y="56" width="70" height="10" rx="3" fill={wet ? "#3b82f6" : "#71717a"} />
              {weather === "rain" &&
                [30, 60, 90, 120, 150, 175].map((x) => <line key={x} x1={x} y1="0" x2={x - 4} y2="10" stroke="#93c5fd" strokeWidth="1.2" />)}
              {weather === "wind" &&
                [10, 26].map((y) => <path key={y} d={`M120 ${y} q15 -6 30 0 t30 0`} stroke="#a1a1aa" fill="none" strokeWidth="1.2" />)}
            </svg>
          </Tile>

          <div className="space-y-1.5">
            <p className="text-xs text-zinc-500">Simulate the weather</p>
            <Segmented<Weather>
              label="Weather"
              value={weather}
              onChange={setWeather}
              options={[
                { value: "clear", label: "Clear", icon: Sun },
                { value: "rain", label: "Rain", icon: CloudRain },
                { value: "wind", label: "Wind", icon: Wind },
              ]}
            />
          </div>

          <Tile>
            <div className="mb-2 flex items-center justify-between text-sm">
              <span>Roof position</span>
              <span className="tabular-nums text-zinc-400">{Math.round(pos)}% closed</span>
            </div>
            <Slider label="Roof position" value={target} onChange={manual} />
            <div className="mt-3 grid grid-cols-2 gap-2">
              <ActionButton tone="ghost" onClick={() => manual(0)}>
                Open
              </ActionButton>
              <ActionButton tone="ghost" onClick={() => manual(100)}>
                Close
              </ActionButton>
            </div>
          </Tile>

          <div className="grid grid-cols-2 gap-3">
            <MiniTile icon={Sparkles} label="Auto mode" status={auto ? "Reacts to weather" : "Manual"} on={auto} onToggle={() => setAuto(!auto)} />
            <MiniTile icon={Lightbulb} label="Ambient lights" status={lights ? "On" : "Off"} on={lights} onToggle={() => setLights((l) => !l)} />
          </div>

          <p className={cn("min-h-8 text-xs", wet ? "text-red-400" : "text-zinc-400")}>
            {wet && !auto ? "Turn on Auto mode and the roof closes by itself when rain starts." : (note ?? "Try it: switch the weather to Rain or Wind.")}
          </p>
        </>
      }
    />
  );
}
