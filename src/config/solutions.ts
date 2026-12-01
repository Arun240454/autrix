import type { LucideIcon } from "lucide-react";
import {
  Blinds,
  Clapperboard,
  Fence,
  Lightbulb,
  Radar,
  ShieldCheck,
  Thermometer,
  Warehouse,
} from "lucide-react";

/** Mirrors the Prisma `Solution` enum. */
export type SolutionKey =
  | "SMART_LIGHTING"
  | "SMART_CLIMATE"
  | "MOTORIZED_GATE"
  | "MOTORIZED_PORCH"
  | "CURTAINS_BLINDS"
  | "SAFETY_SECURITY"
  | "HOME_CINEMA"
  | "SMART_SENSORS";

export type SolutionInfo = {
  key: SolutionKey;
  /** Kept identical to the legacy autrix.in slugs (see scripts/lib/seo-extract.ts). */
  slug: string;
  title: string;
  short: string;
  intro: string;
  features: string[];
  icon: LucideIcon;
  image: string;
};

export const solutions: SolutionInfo[] = [
  {
    key: "SMART_LIGHTING",
    slug: "lighting-automation",
    title: "Lighting Automation",
    short: "Scenes, dimming and schedules for every light in the house.",
    intro:
      "Set the mood of a room with one tap. Group lights into scenes, dim them smoothly, and let schedules and sensors switch them for you.",
    features: [
      "One-tap scenes such as Morning, Movie and Away",
      "Smooth dimming and tunable white",
      "Sunrise and sunset schedules",
      "Works with your existing modular switches",
    ],
    icon: Lightbulb,
    image: "/images/solution-lighting.webp",
  },
  {
    key: "SMART_CLIMATE",
    slug: "climate-control",
    title: "Climate Control",
    short: "ACs and fans that run on schedules, presence and temperature.",
    intro:
      "Bring every AC and fan into one app. Pre-cool rooms before you get home and stop paying for rooms nobody is in.",
    features: [
      "Control split and ducted ACs from the app",
      "Pre-cool on a schedule or as you head home",
      "Turn off automatically in empty rooms",
      "Room-by-room temperature at a glance",
    ],
    icon: Thermometer,
    image: "/images/solution-climate.webp",
  },
  {
    key: "MOTORIZED_GATE",
    slug: "motorized-gate",
    title: "Motorized Gate",
    short: "Sliding and swing gates you open from your phone or car.",
    intro:
      "Open the main gate from your phone, a remote or a schedule, with safety sensors that stop it for people and vehicles.",
    features: [
      "Sliding and swing gate motors",
      "Open from the app, a remote or a schedule",
      "Obstacle sensors and manual release",
      "See who opened the gate, and when",
    ],
    icon: Fence,
    image: "/images/solution-motorize-gate.jpg",
  },
  {
    key: "MOTORIZED_PORCH",
    slug: "motorized-porch",
    title: "Motorized Porch",
    short: "Automatic pergolas and motorised roofs that react to the weather.",
    intro:
      "An automatic pergola or motorised roof over your porch, courtyard or balcony. It closes when rain starts, retracts in strong wind and opens up for the sun, even when you're not home.",
    features: [
      "Automatic pergolas and retractable roofs",
      "Rain, wind and sunlight sensors",
      "Wind-safe automatic retraction",
      "Integrated ambient lighting",
    ],
    icon: Warehouse,
    image: "/images/solution-porch.jpg",
  },
  {
    key: "CURTAINS_BLINDS",
    slug: "curtain-blinds-automation",
    title: "Curtains & Blinds",
    short: "Quiet motorized curtains and blinds on a schedule.",
    intro:
      "Wake up to curtains opening with the sunrise. Quiet tracks and motors for curtains, rollers, zebra and Roman blinds.",
    features: [
      "Whisper-quiet curtain tracks",
      "Roller, zebra and Roman blinds",
      "Sunrise, sunset and scene control",
      "Works with your own fabric",
    ],
    icon: Blinds,
    image: "/images/solution-curtain.webp",
  },
  {
    key: "SAFETY_SECURITY",
    slug: "safety-security",
    title: "Safety & Security",
    short: "Cameras, smart locks and video doorbells in one place.",
    intro:
      "See who is at the door, lock up from anywhere and get alerts the moment something looks wrong.",
    features: [
      "HD cameras with remote viewing",
      "Smart door locks and video doorbells",
      "Intrusion, smoke and gas alerts",
      "Away mode that simulates someone at home",
    ],
    icon: ShieldCheck,
    image: "/images/solution-security.png",
  },
  {
    key: "HOME_CINEMA",
    slug: "home-cinema",
    title: "Home Cinema",
    short: "Dedicated theatre rooms and living-room cinema setups.",
    intro:
      "From a living-room setup to a dedicated theatre, with acoustics, projection and lighting that dims when the film starts.",
    features: [
      "Dolby Atmos speaker layouts",
      "Projector and screen or large-format TV",
      "Acoustic treatment and seating",
      "One button for lights, curtains and AV",
    ],
    icon: Clapperboard,
    image: "/images/home-theatre-solution.jpg",
  },
  {
    key: "SMART_SENSORS",
    slug: "smart-sensors",
    title: "Smart Sensors",
    short: "Motion, door, leak and air sensors that trigger automations.",
    intro:
      "Sensors are what make a home feel automatic: lights that follow you, alerts for leaks, and air quality you can see.",
    features: [
      "Motion and presence sensors",
      "Door and window contacts",
      "Water leak and smoke detection",
      "Temperature, humidity and air quality",
    ],
    icon: Radar,
    image: "/images/solution-sensors.webp",
  },
];

export function getSolution(slug: string): SolutionInfo | undefined {
  return solutions.find((s) => s.slug === slug);
}

export type Product = { name: string; image: string };

const p = (name: string, file: string): Product => ({ name, image: `/images/products/${file}` });

/** Hardware Autrix installs for each solution (photos from autrix.in). */
export const productsBySolution: Partial<Record<SolutionKey, Product[]>> = {
  SMART_LIGHTING: [
    p("Smart switches & touch panels", "smart-switches-touch-panels.png"),
    p("Smart retro switch", "smart-retro-switch.png"),
    p("Smart dimming", "smart-dimming.png"),
    p("Scene keypads", "scene-keypads.png"),
    p("Multi-function touch screen", "multi-function-touch-screen.png"),
    p("Smart light panel", "panel-smart-light.jpg"),
  ],
  SMART_CLIMATE: [
    p("Smart thermostat panel", "smart-thermostat-panel.png"),
    p("IR blaster", "ir-blaster.png"),
  ],
  MOTORIZED_GATE: [
    p("Sliding gate motor", "sliding-gate.jpg"),
    p("Swing gate motor", "swing-gate.jpg"),
  ],
  CURTAINS_BLINDS: [
    p("Curtain motor", "curtain-motor.png"),
    p("Curtain track", "curtain-track.png"),
    p("Blind motor", "blind-motor.png"),
  ],
  SAFETY_SECURITY: [
    p("Smart security camera", "smart-camera.jpeg"),
    p("Smart door lock", "door-lock.jpeg"),
    p("Video door bell", "door-bell.jpeg"),
  ],
  HOME_CINEMA: [
    p("Home theatre system", "home-theatre-system.jpg"),
    p("AV control system", "av-control-system.jpg"),
  ],
};
