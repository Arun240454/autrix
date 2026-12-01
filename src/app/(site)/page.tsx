import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  Building2,
  Cable,
  Castle,
  Headset,
  Hotel,
  House,
  MousePointerClick,
  Smartphone,
  Trees,
} from "lucide-react";
import { RoomDemo } from "@/components/home/room-demo";
import { SolutionsShowcase } from "@/components/home/solutions-showcase";
import { SpacesGallery } from "@/components/home/spaces-gallery";
import { CtaBand } from "@/components/site/cta-band";
import { site } from "@/config/site";

const highlights = [
  {
    icon: Smartphone,
    title: "One app for the whole house",
    body: "Lights, ACs, curtains, gate and cameras in one place, plus voice control.",
  },
  {
    icon: Cable,
    title: "New build or retrofit",
    body: "We plan wiring with your architect, or automate a finished home with minimal civil work.",
  },
  {
    icon: Headset,
    title: "Support after handover",
    body: "Warranty, annual maintenance plans and a support team that knows your installation.",
  },
];

const steps = [
  { title: "Consultation", body: "Tell us about your home and what you want it to do." },
  { title: "Site survey", body: "We visit, measure and map every room and circuit." },
  { title: "Itemised quote", body: "A clear room-by-room quote, with no surprises later." },
  { title: "Wiring & installation", body: "Our own team wires, mounts and configures everything." },
  { title: "Commissioning", body: "Scenes and automations are tuned to how you live." },
  { title: "Handover & support", body: "We walk you through the app and stay on call afterwards." },
];

const spaces = [
  { icon: Building2, label: "Apartments" },
  { icon: Building2, label: "Builder floors" },
  { icon: House, label: "Independent houses" },
  { icon: Castle, label: "Villas & penthouses" },
  { icon: Trees, label: "Farmhouses" },
  { icon: Briefcase, label: "Offices" },
  { icon: Hotel, label: "Hospitality" },
];

export default function HomePage() {
  return (
    <>
      {/* Hero + interactive demo */}
      <section id="demo" className="relative scroll-mt-16 overflow-hidden bg-zinc-950 text-zinc-50">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-48 left-1/2 h-[40rem] w-[70rem] -translate-x-1/2 rounded-full bg-brand/15 blur-3xl"
        />
        <div className="relative mx-auto max-w-6xl px-4 pb-20 pt-14 sm:px-6 sm:pt-20">
          <div className="mb-10 grid gap-6 lg:grid-cols-[1.3fr_1fr] lg:items-end">
            <div>
              <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-zinc-300">
                <span className="size-1.5 rounded-full bg-brand" />
                Smart home automation in {site.serviceArea}
              </p>
              <h1 className="text-4xl font-semibold leading-[1.08] tracking-tight sm:text-6xl">
                Your whole home, <span className="text-brand">one tap away.</span>
              </h1>
            </div>
            <div className="space-y-5">
              <p className="text-lg leading-relaxed text-zinc-400">
                Lighting, climate, curtains, gates, security and home cinema, designed, wired and installed by
                Autrix.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/contact"
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-brand px-5 font-medium text-brand-foreground transition hover:brightness-105"
                >
                  Book a consultation <ArrowRight className="size-4" />
                </Link>
                <Link
                  href="/solutions"
                  className="inline-flex h-11 items-center rounded-lg border border-white/15 px-5 font-medium text-zinc-100 transition hover:bg-white/5"
                >
                  Explore solutions
                </Link>
              </div>
            </div>
          </div>

          <p className="mb-3 flex items-center gap-2 text-sm text-zinc-400">
            <MousePointerClick className="size-4 text-brand" />
            Try it: pick a scene or flip a switch and watch the room respond.
          </p>
          <RoomDemo />

          <dl className="mt-14 grid gap-8 border-t border-white/10 pt-10 sm:grid-cols-3">
            {highlights.map(({ icon: Icon, title, body }) => (
              <div key={title} className="reveal space-y-2">
                <dt className="flex items-center gap-2 font-medium">
                  <Icon className="size-4 text-brand" />
                  {title}
                </dt>
                <dd className="text-sm leading-relaxed text-zinc-400">{body}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Solutions showcase */}
      <section id="solutions" className="scroll-mt-16 border-t border-white/5 bg-zinc-950 px-4 py-24 text-zinc-50 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="reveal mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl space-y-3">
              <p className="text-sm font-medium text-brand">Solutions</p>
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                Everything in your home, working together
              </h2>
            </div>
            <Link href="/solutions" className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-300 hover:text-white">
              All solutions <ArrowRight className="size-4" />
            </Link>
          </div>
          <SolutionsShowcase />
        </div>
      </section>

      {/* Why Autrix */}
      <section className="px-4 py-24 sm:px-6">
        <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-2">
          <div className="reveal relative aspect-[4/5] overflow-hidden rounded-3xl lg:aspect-[3/4]">
            <Image
              src="/images/about-scene.jpg"
              alt="Smart home controlled from a phone"
              fill
              sizes="(min-width: 1024px) 560px, 100vw"
              className="object-cover"
            />
          </div>
          <div className="reveal space-y-6">
            <p className="text-sm font-medium text-amber-700">Why Autrix</p>
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Automation that feels effortless, because it was planned properly
            </h2>
            <p className="text-lg leading-relaxed text-muted-foreground">
              We don&apos;t sell boxes and leave. The same team designs the system around your floor plan,
              installs it, tunes every scene, and supports it for years after.
            </p>
            <ul className="space-y-4">
              {highlights.map(({ icon: Icon, title, body }) => (
                <li key={title} className="flex gap-4">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand/15 text-amber-700">
                    <Icon className="size-5" />
                  </span>
                  <span>
                    <span className="block font-semibold">{title}</span>
                    <span className="text-sm text-muted-foreground">{body}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Process */}
      <section id="process" className="scroll-mt-16 bg-muted/60 px-4 py-24 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="reveal mb-12 max-w-2xl space-y-3">
            <p className="text-sm font-medium text-amber-700">How it works</p>
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">From first call to handover, one team</h2>
          </div>
          <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {steps.map((step, i) => (
              <li
                key={step.title}
                className="reveal group rounded-2xl border bg-background p-6 transition hover:-translate-y-1 hover:border-brand/50 hover:shadow-lg"
              >
                <span className="grid size-10 place-items-center rounded-full bg-zinc-950 font-mono text-sm text-brand transition group-hover:bg-brand group-hover:text-brand-foreground">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-4 font-semibold">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Spaces */}
      <section id="spaces" className="scroll-mt-16 px-4 py-24 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="reveal mb-10 max-w-2xl space-y-3">
            <p className="text-sm font-medium text-amber-700">Spaces</p>
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Start with one room, or the whole house</h2>
          </div>
          <SpacesGallery />
          <h3 className="mt-12 text-sm font-medium text-muted-foreground">Properties we automate</h3>
          <ul className="mt-4 flex flex-wrap gap-3">
            {spaces.map(({ icon: Icon, label }) => (
              <li
                key={label}
                className="inline-flex items-center gap-2 rounded-full border bg-background px-4 py-2.5 text-sm transition hover:border-brand hover:bg-brand/10"
              >
                <Icon className="size-4 text-muted-foreground" />
                {label}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
