import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function CtaBand({
  title = "Planning a new home or upgrading the one you live in?",
  body = "Tell us about your space. We'll visit, plan the automation room by room and send you a clear, itemised quote.",
}: {
  title?: string;
  body?: string;
}) {
  return (
    <section className="px-4 py-20 sm:px-6">
      <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 rounded-3xl bg-zinc-950 p-8 text-zinc-50 sm:p-12 md:flex-row md:items-center md:justify-between">
        <div className="max-w-xl space-y-3">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h2>
          <p className="text-zinc-400">{body}</p>
        </div>
        <Link
          href="/contact"
          className="inline-flex h-11 shrink-0 items-center gap-2 rounded-lg bg-brand px-5 font-medium text-brand-foreground transition hover:brightness-105"
        >
          Book a consultation <ArrowRight className="size-4" />
        </Link>
      </div>
    </section>
  );
}
