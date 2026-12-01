"use client";

import type { ComponentType } from "react";
import { CinemaDemo } from "./cinema-demo";
import { ClimateDemo } from "./climate-demo";
import { CurtainsDemo } from "./curtains-demo";
import { GateDemo } from "./gate-demo";
import { LightingDemo } from "./lighting-demo";
import { PorchDemo } from "./porch-demo";
import { SecurityDemo } from "./security-demo";
import { SensorsDemo } from "./sensors-demo";

import type { DEMO_SLUGS } from "./demo-slugs";

/** Interactive demo for each solution, keyed by its URL slug. Keep in sync with demo-slugs.ts. */
const DEMOS: Record<(typeof DEMO_SLUGS)[number], ComponentType> = {
  "lighting-automation": LightingDemo,
  "climate-control": ClimateDemo,
  "motorized-gate": GateDemo,
  "motorized-porch": PorchDemo,
  "curtain-blinds-automation": CurtainsDemo,
  "safety-security": SecurityDemo,
  "home-cinema": CinemaDemo,
  "smart-sensors": SensorsDemo,
};

export function SolutionDemo({ slug }: { slug: string }) {
  const Demo = DEMOS[slug as keyof typeof DEMOS];
  return Demo ? <Demo /> : null;
}
