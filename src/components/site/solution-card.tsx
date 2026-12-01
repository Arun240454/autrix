import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { SolutionInfo } from "@/config/solutions";

export function SolutionCard({ solution }: { solution: SolutionInfo }) {
  const Icon = solution.icon;
  return (
    <Link
      href={`/solutions/${solution.slug}`}
      className="group relative flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-2xl bg-zinc-900 text-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
    >
      <Image
        src={solution.image}
        alt=""
        fill
        sizes="(min-width: 1024px) 280px, (min-width: 640px) 45vw, 100vw"
        className="object-cover transition-transform duration-700 ease-out group-hover:scale-110"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
      <span className="absolute right-4 top-4 grid size-9 place-items-center rounded-full bg-white/15 opacity-0 backdrop-blur transition group-hover:opacity-100">
        <ArrowUpRight className="size-4" />
      </span>
      <div className="relative space-y-2 p-5">
        <span className="grid size-9 place-items-center rounded-lg bg-brand text-brand-foreground">
          <Icon className="size-4" />
        </span>
        <h3 className="text-lg font-semibold">{solution.title}</h3>
        <p className="max-h-0 overflow-hidden text-sm leading-relaxed text-zinc-300 opacity-0 max-sm:max-h-24 max-sm:opacity-100 transition-all duration-500 group-hover:max-h-24 group-hover:opacity-100 group-focus-visible:max-h-24 group-focus-visible:opacity-100">
          {solution.short}
        </p>
      </div>
    </Link>
  );
}
