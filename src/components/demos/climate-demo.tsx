"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { Fan, Flame, Leaf, Power, Snowflake, Sparkles, Thermometer, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { Chip, DemoShell, MiniTile, Segmented, Stepper, Tile, ToggleRow } from "./demo-kit";

type Mode = "cool" | "heat" | "fan" | "auto";
type FanSpeed = "low" | "med" | "high";

const OUTSIDE = 34; // a Delhi afternoon
const FAN_SPEED: Record<FanSpeed, string> = { low: "2.6s", med: "1.6s", high: "0.9s" };

export function ClimateDemo() {
  const [power, setPower] = useState(true);
  const [mode, setMode] = useState<Mode>("cool");
  const [setpoint, setSetpoint] = useState(23);
  const [fan, setFan] = useState<FanSpeed>("med");
  const [room, setRoom] = useState(27.5);
  const [eco, setEco] = useState(true);
  const [schedule, setSchedule] = useState(false);

  // Simulate the room drifting towards the setpoint (or the outside temperature when off).
  useEffect(() => {
    const id = window.setInterval(() => {
      setRoom((r) => {
        let target = OUTSIDE;
        let rate = 0.04;
        if (power && mode !== "fan") {
          target = mode === "auto" ? 24 : setpoint;
          rate = fan === "high" ? 0.22 : fan === "med" ? 0.15 : 0.09;
        }
        const next = r + (target - r) * rate;
        return Math.abs(next - target) < 0.05 ? target : Math.round(next * 10) / 10;
      });
    }, 700);
    return () => window.clearInterval(id);
  }, [power, mode, setpoint, fan]);

  const effective = mode === "auto" ? 24 : setpoint;
  const cooling = power && (mode === "cool" || (mode === "auto" && room > 24.2));
  const heating = power && (mode === "heat" || (mode === "auto" && room < 23.8));
  const airColor = heating ? "rgba(255,170,90,.6)" : "rgba(150,205,255,.6)";
  const status = !power ? "Off" : mode === "fan" ? "Fan only" : room === effective ? "Holding" : cooling ? "Cooling" : heating ? "Heating" : "Idle";
  const ModeIcon = mode === "heat" ? Flame : mode === "fan" ? Fan : mode === "auto" ? Sparkles : Snowflake;

  return (
    <DemoShell
      image="/images/demos/climate.jpg"
      alt="Living room with a ceiling AC vent and an Autrix thermostat on the wall"
      ar={953 / 706}
      place="Living room · Climate"
      imageStyle={{ filter: `saturate(${power ? 1 : 0.85})` }}
      chips={
        <>
          <Chip>
            <Thermometer className="size-3" /> Room {room.toFixed(1)}°C
          </Chip>
          <Chip>Outside {OUTSIDE}°C</Chip>
          {eco && power && (
            <Chip tone="ok">
              <Leaf className="size-3" /> Eco
            </Chip>
          )}
        </>
      }
      overlays={
        <>
          {/* Airflow from the ceiling vent */}
          <div
            aria-hidden
            className={cn(
              "airflow pointer-events-none absolute left-[13%] top-[12%] h-[42%] w-[42%] -skew-x-12 transition-opacity duration-700",
              power ? "opacity-100" : "opacity-0",
            )}
            style={{ "--air": airColor, "--air-speed": FAN_SPEED[fan] } as CSSProperties}
          />
          {/* Room tint: cool blue or warm orange */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 mix-blend-soft-light transition-all duration-1000"
            style={{
              background: room > 26 ? "rgba(255,140,60,1)" : "rgba(90,160,255,1)",
              opacity: Math.min(0.45, Math.abs(room - 25) * 0.08),
            }}
          />
          {/* Live thermostat screen */}
          <div
            aria-hidden
            className="pointer-events-none absolute left-[73%] top-[39.5%] flex h-[30.5%] w-[14.5%] flex-col items-center justify-center rounded-[6%] bg-[#0b1220] text-white [container-type:size]"
          >
            {power ? (
              <>
                <ModeIcon className={cn("size-[14cqh]", heating ? "text-orange-400" : "text-sky-300")} />
                <span className="text-[30cqh] font-semibold leading-none tabular-nums">{effective}°</span>
                <span className="mt-[3cqh] text-[9cqh] text-white/60">Room {room.toFixed(1)}°</span>
                <span className="mt-[4cqh] flex items-end gap-[2cqw]">
                  {[1, 2, 3].map((n) => (
                    <span
                      key={n}
                      className={cn(
                        "w-[5cqw] rounded-sm",
                        n <= (fan === "low" ? 1 : fan === "med" ? 2 : 3) ? "bg-sky-300" : "bg-white/20",
                      )}
                      style={{ height: `${4 + n * 3}cqh` }}
                    />
                  ))}
                </span>
              </>
            ) : (
              <span className="text-[10cqh] text-white/40">Off</span>
            )}
          </div>
        </>
      }
      panel={
        <>
          <Tile>
            <ToggleRow icon={Power} label={`AC · ${status}`} on={power} onToggle={() => setPower((p) => !p)} />
            <div className="mt-3">
              <Stepper label="temperature" value={setpoint} unit="°C" min={16} max={30} onChange={setSetpoint} disabled={!power || mode === "fan" || mode === "auto"} />
            </div>
          </Tile>

          <div className="space-y-1.5">
            <p className="text-xs text-zinc-500">Mode</p>
            <Segmented<Mode>
              label="Mode"
              value={mode}
              onChange={setMode}
              options={[
                { value: "cool", label: "Cool", icon: Snowflake },
                { value: "heat", label: "Heat", icon: Flame },
                { value: "fan", label: "Fan", icon: Fan },
                { value: "auto", label: "Auto", icon: Sparkles },
              ]}
            />
          </div>

          <div className="space-y-1.5">
            <p className="text-xs text-zinc-500">Fan speed</p>
            <Segmented<FanSpeed>
              label="Fan speed"
              value={fan}
              onChange={setFan}
              options={[
                { value: "low", label: "Low" },
                { value: "med", label: "Medium" },
                { value: "high", label: "High" },
              ]}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <MiniTile icon={Leaf} label="Eco mode" status={eco ? "Off in empty rooms" : "Off"} on={eco} onToggle={() => setEco((e) => !e)} />
            <MiniTile icon={Clock} label="Pre-cool" status={schedule ? "Daily at 6:00 pm" : "No schedule"} on={schedule} onToggle={() => setSchedule((s) => !s)} />
          </div>
        </>
      }
    />
  );
}
