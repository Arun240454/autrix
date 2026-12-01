import { MapPin, Quote, Star } from "lucide-react";
import { reviewSummary, reviews } from "@/config/reviews";
import { cn } from "@/lib/utils";

function Stars({ rating, className }: { rating: number; className?: string }) {
  return (
    <span className={cn("flex gap-0.5", className)} role="img" aria-label={`${rating} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} aria-hidden className={cn("size-3.5", i < rating ? "fill-brand text-brand" : "text-zinc-300")} />
      ))}
    </span>
  );
}

export function CustomerReviews() {
  return (
    <section aria-labelledby="reviews-title" className="overflow-hidden bg-muted/60 px-4 py-24 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="reveal mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl space-y-3">
            <p className="text-sm font-medium text-amber-700">{reviewSummary.eyebrow}</p>
            <h2 id="reviews-title" className="text-3xl font-semibold tracking-tight sm:text-4xl">
              {reviewSummary.title}
            </h2>
          </div>
          <div className="flex items-center gap-4 rounded-2xl border bg-background px-5 py-4 shadow-sm">
            <span className="text-4xl font-semibold tabular-nums">{reviewSummary.average}</span>
            <span className="space-y-1">
              <Stars rating={5} className="[&_svg]:size-4" />
              <span className="block text-sm text-muted-foreground">{reviewSummary.basedOn}</span>
            </span>
          </div>
        </div>

        <ul className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-3">
          {reviews.map((r) => (
            <li
              key={r.name}
              className="reveal w-[85%] shrink-0 snap-center sm:w-[60%] md:w-auto"
            >
              <article className="group relative flex h-full flex-col rounded-2xl border bg-background p-6 transition duration-300 hover:-translate-y-1 hover:border-brand/50 hover:shadow-xl">
                <Quote aria-hidden className="absolute right-5 top-5 size-9 text-brand/25 transition group-hover:text-brand/50" />
                <span className="mb-3 self-start rounded-full bg-brand/15 px-2.5 py-1 text-xs font-medium text-amber-800">
                  {r.project}
                </span>
                <Stars rating={r.rating} />
                <blockquote className="mt-4 flex-1 text-[15px] leading-relaxed text-muted-foreground">
                  <p>“{r.text}”</p>
                </blockquote>
                <footer className="mt-6 flex items-center gap-3 border-t pt-5">
                  <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-zinc-950 text-sm font-semibold text-brand">
                    {r.name.charAt(0)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">{r.name}</span>
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <MapPin aria-hidden className="size-3 shrink-0 text-amber-700/70" /> {r.location}
                      <span aria-hidden>·</span>
                      <time>{r.date}</time>
                    </span>
                  </span>
                </footer>
              </article>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-center text-xs text-muted-foreground md:hidden">Swipe to read more reviews →</p>
      </div>
    </section>
  );
}
