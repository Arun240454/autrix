import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, MessageCircle, MousePointerClick } from "lucide-react";
import { hasDemo } from "@/components/demos/demo-slugs";
import { SolutionDemo } from "@/components/demos/solution-demo";
import { CtaBand } from "@/components/site/cta-band";
import { SolutionCard } from "@/components/site/solution-card";
import { whatsappLink } from "@/config/site";
import { getSolution, productsBySolution, solutions } from "@/config/solutions";

export function generateStaticParams() {
  return solutions.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata(props: PageProps<"/solutions/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const solution = getSolution(slug);
  if (!solution) return {};
  return {
    title: solution.title,
    description: solution.intro,
    openGraph: { images: [solution.image] },
  };
}

// Every valid slug is prerendered by generateStaticParams. Awaiting params outside
// <Suspense> keeps unknown slugs a real HTTP 404 instead of a streamed soft 404.
export const instant = false;

export default async function SolutionPage(props: PageProps<"/solutions/[slug]">) {
  const { slug } = await props.params;
  const solution = getSolution(slug);
  if (!solution) notFound();

  const Icon = solution.icon;
  const products = productsBySolution[solution.key] ?? [];
  const others = solutions.filter((s) => s.slug !== slug).slice(0, 4);

  return (
    <>
      {/* Photo hero */}
      <section className="relative isolate overflow-hidden bg-zinc-950 text-zinc-50">
        <Image
          src={solution.image}
          alt=""
          fill
          priority
          sizes="100vw"
          className="-z-10 object-cover opacity-60"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-zinc-950 via-zinc-950/80 to-zinc-950/10" />
        <div className="mx-auto max-w-6xl px-4 py-24 sm:px-6 sm:py-32">
          <Link href="/solutions" className="mb-8 inline-flex items-center gap-1.5 text-sm text-zinc-300 hover:text-white">
            <ArrowLeft className="size-4" /> All solutions
          </Link>
          <span className="mb-6 grid size-14 place-items-center rounded-2xl bg-brand text-brand-foreground">
            <Icon className="size-7" />
          </span>
          <h1 className="max-w-2xl text-4xl font-semibold tracking-tight sm:text-6xl">{solution.title}</h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-zinc-300">{solution.intro}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href={`/contact?solution=${solution.slug}`}
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-brand px-5 font-medium text-brand-foreground transition hover:brightness-105"
            >
              Get a quote <ArrowRight className="size-4" />
            </Link>
            <a
              href={whatsappLink(`Hi Autrix, I'm interested in ${solution.title}.`)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-white/20 px-5 font-medium transition hover:bg-white/10"
            >
              <MessageCircle className="size-4" /> Ask on WhatsApp
            </a>
            {hasDemo(solution.slug) && (
              <a
                href="#demo"
                className="inline-flex h-11 items-center gap-2 rounded-lg px-3 font-medium text-zinc-200 underline-offset-4 hover:underline"
              >
                <MousePointerClick className="size-4" /> Try the live demo
              </a>
            )}
          </div>
        </div>
      </section>

      {/* Interactive demo */}
      {hasDemo(solution.slug) && (
        <section id="demo" className="scroll-mt-16 border-t border-white/5 bg-zinc-950 px-4 py-16 text-zinc-50 sm:px-6">
          <div className="mx-auto max-w-6xl">
            <div className="mb-6 flex flex-col justify-between gap-2 md:flex-row md:items-end">
              <div>
                <p className="text-sm font-medium text-brand">Try it live</p>
                <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">See {solution.title.toLowerCase()} in action</h2>
              </div>
              <p className="flex items-center gap-2 text-sm text-zinc-400">
                <MousePointerClick className="size-4 text-brand" /> Everything here is clickable. It&apos;s a simulation of the Autrix app.
              </p>
            </div>
            <SolutionDemo slug={solution.slug} />
          </div>
        </section>
      )}

      {/* Features */}
      <section className="px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <h2 className="reveal mb-8 text-3xl font-semibold tracking-tight">What you get</h2>
          <ul className="grid gap-4 sm:grid-cols-2">
            {solution.features.map((f) => (
              <li
                key={f}
                className="reveal flex items-start gap-4 rounded-2xl border bg-card p-5 transition hover:border-brand/60 hover:shadow-md"
              >
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand text-brand-foreground">
                  <Check className="size-4" />
                </span>
                <span className="pt-0.5">{f}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Products */}
      {products.length > 0 && (
        <section className="bg-muted/60 px-4 py-20 sm:px-6">
          <div className="mx-auto max-w-6xl">
            <h2 className="reveal mb-2 text-3xl font-semibold tracking-tight">Products we install</h2>
            <p className="reveal mb-8 text-muted-foreground">
              Hardware we fit and configure as part of {solution.title.toLowerCase()}.
            </p>
            <ul className="grid grid-cols-2 gap-4 lg:grid-cols-3">
              {products.map((prod) => (
                <li key={prod.name} className="reveal group overflow-hidden rounded-2xl border bg-background">
                  <div className="relative aspect-[3/2] overflow-hidden bg-white">
                    <Image
                      src={prod.image}
                      alt={prod.name}
                      fill
                      sizes="(min-width: 1024px) 360px, 50vw"
                      className="object-contain p-3 transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <p className="border-t px-4 py-3 text-sm font-medium">{prod.name}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <CtaBand title={`Interested in ${solution.title.toLowerCase()}?`} />

      <section className="px-4 pb-20 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <h2 className="mb-6 text-xl font-semibold tracking-tight">Pairs well with</h2>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {others.map((s) => (
              <SolutionCard key={s.slug} solution={s} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
