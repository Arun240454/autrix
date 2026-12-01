"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";

const SPACES = [
  {
    title: "Living room",
    image: "/images/spaces/living.jpg",
    body: "Scenes for evenings, guests and movie night. Lights, curtains and climate move together.",
  },
  {
    title: "Bedroom",
    image: "/images/spaces/bedroom.jpg",
    body: "Curtains that open with the sunrise and a single Good night button for the whole house.",
  },
  {
    title: "Home theatre",
    image: "/images/spaces/cinema.jpg",
    body: "Acoustics, projection and seating, with lights that dim when the film starts.",
  },
  {
    title: "Entrance & gate",
    image: "/images/spaces/entry.jpg",
    body: "Motorized gates, video door bells and smart locks that greet you as you arrive.",
  },
  {
    title: "Garden & outdoors",
    image: "/images/spaces/garden.jpg",
    body: "Landscape lighting on sunset schedules, and porch shades that open with a tap.",
  },
  {
    title: "Security",
    image: "/images/spaces/security.jpg",
    body: "Cameras, sensors and alerts you can check from anywhere, at any hour.",
  },
];

export function SpacesGallery() {
  const [active, setActive] = useState(0);

  return (
    <>
      {/* Desktop: expanding panels */}
      <div className="hidden h-[480px] gap-3 md:flex">
        {SPACES.map((s, i) => {
          const open = i === active;
          return (
            <button
              key={s.title}
              type="button"
              aria-expanded={open}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onClick={() => setActive(i)}
              className={cn(
                "group relative min-w-0 overflow-hidden rounded-3xl text-left transition-[flex-grow] duration-700 ease-out",
                open ? "grow-[5]" : "grow",
              )}
              style={{ flexBasis: 0 }}
            >
              <Image
                src={s.image}
                alt={s.title}
                fill
                sizes="(min-width: 1024px) 700px, 60vw"
                className={cn("object-cover transition-transform duration-700", open ? "scale-100" : "scale-110")}
              />
              <div
                className={cn(
                  "absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent transition-opacity",
                  open ? "opacity-100" : "opacity-70",
                )}
              />
              <div className="absolute inset-x-0 bottom-0 p-6 text-white">
                <h3
                  className={cn(
                    "font-semibold transition-all duration-500",
                    open ? "text-2xl" : "origin-bottom-left text-sm [writing-mode:vertical-rl] rotate-180",
                  )}
                >
                  {s.title}
                </h3>
                <p
                  className={cn(
                    "max-w-md text-sm leading-relaxed text-zinc-200 transition-all duration-500",
                    open ? "mt-2 max-h-24 opacity-100" : "max-h-0 opacity-0",
                  )}
                >
                  {s.body}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Mobile: swipeable cards */}
      <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 md:hidden">
        {SPACES.map((s) => (
          <figure key={s.title} className="relative aspect-[3/4] w-[78%] shrink-0 snap-center overflow-hidden rounded-3xl">
            <Image src={s.image} alt={s.title} fill sizes="80vw" className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
            <figcaption className="absolute inset-x-0 bottom-0 p-5 text-white">
              <span className="block text-xl font-semibold">{s.title}</span>
              <span className="mt-1 block text-sm text-zinc-200">{s.body}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </>
  );
}
