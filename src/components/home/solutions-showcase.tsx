"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Check, MousePointerClick } from "lucide-react";
import { solutions } from "@/config/solutions";
import { cn } from "@/lib/utils";

const ROTATE_MS = 6000;

export function SolutionsShowcase() {
  const [active, setActive] = useState(0);
  const [autoplay, setAutoplay] = useState(true);

  useEffect(() => {
    if (!autoplay) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setActive((i) => (i + 1) % solutions.length), ROTATE_MS);
    return () => window.clearInterval(id);
  }, [autoplay]);

  function select(i: number) {
    setActive(i);
    setAutoplay(false);
  }

  const current = solutions[active]!;

  return (
    <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
      {/* Picker */}
      <div
        role="tablist"
        aria-label="Solutions"
        className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0"
      >
        {solutions.map((s, i) => {
          const Icon = s.icon;
          const selected = i === active;
          return (
            <button
              key={s.slug}
              type="button"
              role="tab"
              id={`sol-tab-${s.slug}`}
              aria-selected={selected}
              aria-controls="sol-panel"
              onClick={() => select(i)}
              className={cn(
                "relative flex shrink-0 snap-start items-center gap-3 overflow-hidden rounded-xl border px-4 py-3 text-left text-sm transition",
                selected
                  ? "border-brand/60 bg-brand/10 text-zinc-50"
                  : "border-white/10 text-zinc-400 hover:border-white/20 hover:text-zinc-100",
              )}
            >
              <Icon className={cn("size-4 shrink-0", selected && "text-brand")} />
              <span className="whitespace-nowrap font-medium">{s.title}</span>
              {selected && autoplay && (
                <span
                  key={active}
                  aria-hidden
                  className="progress-bar absolute bottom-0 left-0 h-0.5 bg-brand"
                  style={{ animationDuration: `${ROTATE_MS}ms` }}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Panel */}
      <div
        id="sol-panel"
        role="tabpanel"
        aria-labelledby={`sol-tab-${current.slug}`}
        className="overflow-hidden rounded-3xl border border-white/10 bg-zinc-900"
      >
        <div className="relative aspect-[16/9] w-full">
          {solutions.map((s, i) => (
            <Image
              key={s.slug}
              src={s.image}
              alt={s.title}
              fill
              sizes="(min-width: 1024px) 820px, 100vw"
              className={cn(
                "object-cover transition-all duration-700 ease-out",
                i === active ? "scale-100 opacity-100" : "scale-105 opacity-0",
              )}
            />
          ))}
          <div className="absolute inset-0 bg-gradient-to-t from-zinc-900 via-zinc-900/20 to-transparent" />
          <h3 className="absolute bottom-5 left-6 right-6 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            {current.title}
          </h3>
        </div>
        <div className="grid gap-6 p-6 md:grid-cols-[1fr_auto] md:items-end">
          <div className="space-y-4">
            <p className="max-w-xl leading-relaxed text-zinc-400">{current.intro}</p>
            <ul className="grid gap-2 sm:grid-cols-2">
              {current.features.map((f) => (
                <li key={f} className="flex items-start gap-2 text-sm text-zinc-300">
                  <Check className="mt-0.5 size-4 shrink-0 text-brand" />
                  {f}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-wrap gap-2 self-start md:flex-col">
            <Link
              href={`/solutions/${current.slug}#demo`}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand px-4 text-sm font-medium text-brand-foreground transition hover:brightness-105"
            >
              <MousePointerClick className="size-4" /> Try the demo
            </Link>
            <Link
              href={`/solutions/${current.slug}`}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/15 px-4 text-sm font-medium text-zinc-100 transition hover:bg-white/10"
            >
              Learn more <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
