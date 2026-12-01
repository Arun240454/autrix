import type { Metadata } from "next";
import Image from "next/image";
import { CtaBand } from "@/components/site/cta-band";
import { SolutionCard } from "@/components/site/solution-card";
import { solutions } from "@/config/solutions";

export const metadata: Metadata = {
  title: "Smart Home Solutions",
  description:
    "Lighting automation, climate control, motorized gates and porches, curtains and blinds, security, home cinema and smart sensors.",
};

export default function SolutionsPage() {
  return (
    <>
      <section className="relative isolate overflow-hidden bg-zinc-950 px-4 py-24 text-zinc-50 sm:px-6">
        <Image src="/images/spaces/living.jpg" alt="" fill priority sizes="100vw" className="-z-10 object-cover opacity-45" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-zinc-950 via-zinc-950/75 to-transparent" />
        <div className="mx-auto max-w-6xl space-y-4">
          <p className="text-sm font-medium text-brand">Solutions</p>
          <h1 className="max-w-3xl text-4xl font-semibold tracking-tight sm:text-6xl">Eight solutions, one connected home</h1>
          <p className="max-w-xl text-lg text-zinc-300">
            Pick what matters most to you. Everything works together and can be extended later.
          </p>
        </div>
      </section>
      <section className="px-4 py-16 sm:px-6">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {solutions.map((s) => (
            <div key={s.slug} className="reveal">
              <SolutionCard solution={s} />
            </div>
          ))}
        </div>
      </section>
      <CtaBand />
    </>
  );
}
