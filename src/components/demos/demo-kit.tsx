"use client";

import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import { Minus, Plus, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Photo on the left, app panel on the right (stacked on mobile).
 *
 * The photo frame fills its grid cell. Inside it, a "stage" covers the frame while keeping the
 * photo's aspect ratio (`ar`), so overlays positioned in % of the photo stay aligned with it.
 */
export function DemoShell({
  image,
  alt,
  ar,
  imageStyle,
  overlays,
  chips,
  place,
  panel,
}: {
  image: string;
  alt: string;
  /** Photo width / height. */
  ar: number;
  imageStyle?: CSSProperties;
  overlays?: ReactNode;
  chips?: ReactNode;
  /** Room or device name shown in the panel header. */
  place: string;
  panel: ReactNode;
}) {
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
      <div
        className="relative aspect-[var(--ar)] w-full overflow-hidden rounded-3xl border border-white/10 bg-black shadow-2xl shadow-black/50 [container-type:size] lg:aspect-auto lg:min-h-[440px]"
        style={{ "--ar": ar } as CSSProperties}
      >
        <div className="absolute left-1/2 top-1/2 h-[max(100cqh,calc(100cqw/var(--ar)))] w-[max(100cqw,calc(100cqh*var(--ar)))] -translate-x-1/2 -translate-y-1/2">
          <Image
            src={image}
            alt={alt}
            fill
            sizes="(min-width: 1152px) 800px, 100vw"
            className="object-cover transition-[filter] duration-700 ease-out"
            style={imageStyle}
          />
          {overlays}
        </div>
        {chips && (
          <div className="absolute left-3 top-3 flex flex-wrap gap-2 text-[11px] font-medium sm:left-4 sm:top-4 sm:text-xs">
            {chips}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-3 rounded-3xl border border-white/10 bg-zinc-900/80 p-4 text-zinc-200 backdrop-blur">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-zinc-500">Autrix app</p>
            <p className="text-sm font-semibold text-zinc-50">{place}</p>
          </div>
          <span className="flex items-center gap-1.5 text-xs text-emerald-400">
            <span className="size-1.5 animate-pulse rounded-full bg-emerald-400" /> Online
          </span>
        </div>
        {panel}
      </div>
    </div>
  );
}

export function Chip({ children, tone = "default" }: { children: ReactNode; tone?: "default" | "alert" | "ok" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 backdrop-blur",
        tone === "alert" && "bg-red-600/85 text-white",
        tone === "ok" && "bg-emerald-600/80 text-white",
        tone === "default" && "bg-black/55 text-white",
      )}
    >
      {children}
    </span>
  );
}

export function Switch({ label, on, onToggle, disabled }: { label: string; on: boolean; onToggle: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={onToggle}
      className={cn(
        "relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-40",
        on ? "bg-brand" : "bg-zinc-700",
      )}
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

export function Tile({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("min-w-0 rounded-2xl bg-white/5 p-3", className)}>{children}</div>;
}

function IconDot({ icon: Icon, on }: { icon: LucideIcon; on: boolean }) {
  return (
    <span
      className={cn(
        "grid size-7 shrink-0 place-items-center rounded-full transition",
        on ? "bg-brand/20 text-brand" : "bg-white/5 text-zinc-500",
      )}
    >
      <Icon className="size-3.5" />
    </span>
  );
}

/** Full-width row: icon + label on the left, switch on the right. */
export function ToggleRow({
  icon,
  label,
  on,
  onToggle,
  disabled,
}: {
  icon: LucideIcon;
  label: string;
  on: boolean;
  onToggle: () => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="flex min-w-0 items-center gap-2 text-sm text-zinc-200">
        <IconDot icon={icon} on={on} />
        <span className="truncate">{label}</span>
      </span>
      <Switch label={label} on={on} onToggle={onToggle} disabled={disabled} />
    </div>
  );
}

/** Half-width tile: icon and switch on top, name and status underneath. */
export function MiniTile({
  icon,
  label,
  status,
  on,
  onToggle,
}: {
  icon: LucideIcon;
  label: string;
  status: string;
  on: boolean;
  onToggle: () => void;
}) {
  return (
    <Tile>
      <div className="flex items-center justify-between gap-2">
        <IconDot icon={icon} on={on} />
        <Switch label={label} on={on} onToggle={onToggle} />
      </div>
      <p className="mt-2 truncate text-sm text-zinc-200">{label}</p>
      <p className="truncate text-xs text-zinc-500">{status}</p>
    </Tile>
  );
}

export type SceneOption<K extends string> = { key: K; label: string; icon: LucideIcon };

export function SceneGrid<K extends string>({
  scenes,
  active,
  onSelect,
  label = "Scenes",
}: {
  scenes: SceneOption<K>[];
  active: K | null;
  onSelect: (key: K) => void;
  label?: string;
}) {
  return (
    <div className="grid grid-cols-4 gap-2" role="group" aria-label={label}>
      {scenes.map(({ key, label: text, icon: Icon }) => {
        const on = active === key;
        return (
          <button
            key={key}
            type="button"
            aria-pressed={on}
            onClick={() => onSelect(key)}
            className={cn(
              "flex flex-col items-center justify-center gap-1 rounded-xl border px-1 py-2.5 text-xs transition",
              on ? "border-brand bg-brand text-brand-foreground" : "border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10",
            )}
          >
            <Icon className="size-4" />
            <span className="truncate">{text}</span>
          </button>
        );
      })}
    </div>
  );
}

export function Segmented<V extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: V; label: string; icon?: LucideIcon }[];
  value: V;
  onChange: (v: V) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="grid auto-cols-fr grid-flow-col gap-1 rounded-xl bg-black/30 p-1">
      {options.map(({ value: v, label: text, icon: Icon }) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={value === v}
          onClick={() => onChange(v)}
          className={cn(
            "flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs transition",
            value === v ? "bg-zinc-50 text-zinc-900" : "text-zinc-400 hover:text-zinc-100",
          )}
        >
          {Icon && <Icon className="size-3.5" />}
          {text}
        </button>
      ))}
    </div>
  );
}

export function Stepper({
  value,
  unit,
  onChange,
  min,
  max,
  disabled,
  label,
}: {
  value: number;
  unit: string;
  onChange: (v: number) => void;
  min: number;
  max: number;
  disabled?: boolean;
  label: string;
}) {
  const btn =
    "grid size-8 place-items-center rounded-full border border-white/15 text-zinc-200 hover:bg-white/10 disabled:opacity-40";
  return (
    <div className={cn("flex items-center justify-between gap-3 transition-opacity", disabled && "opacity-40")}>
      <button type="button" aria-label={`Lower ${label}`} disabled={disabled || value <= min} onClick={() => onChange(value - 1)} className={btn}>
        <Minus className="size-4" />
      </button>
      <span className="text-xl font-semibold tabular-nums text-zinc-50" aria-live="polite">
        {value}
        {unit}
      </span>
      <button type="button" aria-label={`Raise ${label}`} disabled={disabled || value >= max} onClick={() => onChange(value + 1)} className={btn}>
        <Plus className="size-4" />
      </button>
    </div>
  );
}

export function Slider({
  value,
  onChange,
  label,
  min = 0,
  max = 100,
  disabled,
}: {
  value: number;
  onChange: (v: number) => void;
  label: string;
  min?: number;
  max?: number;
  disabled?: boolean;
}) {
  return (
    <input
      type="range"
      min={min}
      max={max}
      value={value}
      disabled={disabled}
      aria-label={label}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full accent-[var(--brand)] disabled:opacity-40"
    />
  );
}

/** A primary action button for the panel (e.g. "Open gate"). */
export function ActionButton({
  children,
  onClick,
  tone = "brand",
  disabled,
}: {
  children: ReactNode;
  onClick: () => void;
  tone?: "brand" | "ghost" | "danger";
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex h-10 items-center justify-center gap-2 rounded-xl px-3 text-sm font-medium transition disabled:opacity-40",
        tone === "brand" && "bg-brand text-brand-foreground hover:brightness-105",
        tone === "ghost" && "border border-white/10 text-zinc-200 hover:bg-white/5",
        tone === "danger" && "bg-red-600 text-white hover:bg-red-500",
      )}
    >
      {children}
    </button>
  );
}

/** Pleated fabric background for curtain overlays. */
export const fabric = (opacity = 0.97) =>
  `repeating-linear-gradient(90deg, rgba(58,52,47,${opacity}) 0 7%, rgba(38,34,31,${opacity}) 7% 14%)`;

export const sheer = "repeating-linear-gradient(90deg, rgba(255,250,240,.55) 0 6%, rgba(235,228,215,.38) 6% 12%)";
