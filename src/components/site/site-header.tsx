"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, Phone, X } from "lucide-react";
import { mainNav, site } from "@/config/site";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the mobile menu after navigating.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  return (
    <header
      className={cn(
        "sticky top-0 z-40 text-zinc-50 transition-colors duration-300",
        scrolled || open ? "border-b border-white/10 bg-zinc-950/90 backdrop-blur" : "bg-zinc-950",
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
        <Logo />

        <nav aria-label="Main" className="hidden items-center gap-7 text-sm text-zinc-300 md:flex">
          {mainNav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "transition-colors hover:text-white",
                pathname === item.href && "text-white",
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <a
            href={site.phoneHref}
            className="hidden items-center gap-1.5 px-2 text-sm text-zinc-300 hover:text-white lg:inline-flex"
          >
            <Phone className="size-4" /> {site.phone}
          </a>
          <Link
            href="/contact"
            className="hidden h-9 items-center rounded-lg bg-brand px-4 text-sm font-medium text-brand-foreground transition hover:brightness-105 sm:inline-flex"
          >
            Book a consultation
          </Link>
          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((o) => !o)}
            className="grid size-9 place-items-center rounded-lg border border-white/15 md:hidden"
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      <nav
        id="mobile-nav"
        aria-label="Mobile"
        className={cn(
          "grid overflow-hidden transition-[grid-template-rows] duration-300 md:hidden",
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
        )}
      >
        <div className="min-h-0">
          <div className="space-y-1 px-4 pb-4">
            {mainNav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="block rounded-lg px-3 py-2.5 text-zinc-200 hover:bg-white/5"
              >
                {item.label}
              </Link>
            ))}
            <a href={site.phoneHref} className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-zinc-200 hover:bg-white/5">
              <Phone className="size-4" /> {site.phone}
            </a>
            <Link
              href="/contact"
              onClick={() => setOpen(false)}
              className="mt-2 block rounded-lg bg-brand px-3 py-2.5 text-center font-medium text-brand-foreground"
            >
              Book a consultation
            </Link>
          </div>
        </div>
      </nav>
    </header>
  );
}
