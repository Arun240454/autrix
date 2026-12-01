"use client";

import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Check, CircleCheck, Mail, Send } from "lucide-react";
import { site, whatsappLink } from "@/config/site";
import { solutions } from "@/config/solutions";
import { cn } from "@/lib/utils";

const PROPERTY_TYPES = [
  "Apartment",
  "Builder floor",
  "Independent house",
  "Villa",
  "Penthouse",
  "Farmhouse",
  "Office",
  "Hospitality",
];

type Errors = Partial<Record<"name" | "phone", string>>;

/** Reads ?solution=<slug> to preselect a solution. */
export function ContactFormWithParams() {
  const params = useSearchParams();
  const slug = params.get("solution");
  return <ContactForm initialSolutions={slug && solutions.some((s) => s.slug === slug) ? [slug] : []} />;
}

export function ContactForm({ initialSolutions = [] }: { initialSolutions?: string[] }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [propertyType, setPropertyType] = useState("");
  const [stage, setStage] = useState<"New build" | "Retrofit" | "">("");
  const [picked, setPicked] = useState<string[]>(initialSolutions);
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [sentText, setSentText] = useState<string | null>(null);

  function toggle(slug: string) {
    setPicked((p) => (p.includes(slug) ? p.filter((s) => s !== slug) : [...p, slug]));
  }

  function validate(): Errors {
    const e: Errors = {};
    if (name.trim().length < 2) e.name = "Please enter your name.";
    const digits = phone.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
    if (!/^[6-9]\d{9}$/.test(digits)) e.phone = "Enter a valid 10-digit mobile number.";
    return e;
  }

  function buildText() {
    const chosen = solutions.filter((s) => picked.includes(s.slug)).map((s) => s.title);
    return [
      "Hi Autrix, I'd like a smart home consultation.",
      "",
      `Name: ${name.trim()}`,
      `Phone: ${phone.trim()}`,
      city && `City: ${city.trim()}`,
      propertyType && `Property: ${propertyType}`,
      stage && `Stage: ${stage}`,
      chosen.length > 0 && `Interested in: ${chosen.join(", ")}`,
      message.trim() && `Message: ${message.trim()}`,
    ]
      .filter(Boolean)
      .join("\n");
  }

  function onSubmit(ev: FormEvent) {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length > 0) return;
    const text = buildText();
    window.open(whatsappLink(text), "_blank", "noopener,noreferrer");
    setSentText(text);
  }

  if (sentText) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-3xl border bg-card p-8">
        <CircleCheck className="size-10 text-emerald-600" />
        <h2 className="text-2xl font-semibold">Almost done!</h2>
        <p className="text-muted-foreground">
          WhatsApp has opened with your details filled in. Press send there and we&apos;ll get back to you.
        </p>
        <div className="flex flex-wrap gap-3">
          <a
            href={`mailto:${site.email}?subject=${encodeURIComponent("Smart home consultation")}&body=${encodeURIComponent(sentText)}`}
            className="inline-flex h-10 items-center gap-2 rounded-lg border px-4 text-sm font-medium hover:bg-muted"
          >
            <Mail className="size-4" /> Send by email instead
          </a>
          <button
            type="button"
            onClick={() => setSentText(null)}
            className="h-10 rounded-lg px-4 text-sm text-muted-foreground hover:text-foreground"
          >
            Edit details
          </button>
        </div>
      </div>
    );
  }

  const field =
    "h-11 w-full rounded-lg border bg-background px-3.5 text-sm outline-none transition focus:border-brand focus:ring-3 focus:ring-brand/25";

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6 rounded-3xl border bg-card p-6 shadow-sm sm:p-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1.5">
          <span className="text-sm font-medium">Name *</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
            aria-invalid={!!errors.name}
            className={cn(field, errors.name && "border-destructive")}
          />
          {errors.name && <span className="text-xs text-destructive">{errors.name}</span>}
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-medium">Mobile number *</span>
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="98XXXXXXXX"
            aria-invalid={!!errors.phone}
            className={cn(field, errors.phone && "border-destructive")}
          />
          {errors.phone && <span className="text-xs text-destructive">{errors.phone}</span>}
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-medium">City</span>
          <input value={city} onChange={(e) => setCity(e.target.value)} autoComplete="address-level2" placeholder="e.g. Delhi, Noida, Gurugram" className={field} />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-medium">Property type</span>
          <select value={propertyType} onChange={(e) => setPropertyType(e.target.value)} className={field}>
            <option value="">Select…</option>
            {PROPERTY_TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
      </div>

      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-medium">Is the home new or already built?</legend>
        <div className="inline-flex rounded-lg border p-1">
          {(["New build", "Retrofit"] as const).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={stage === s}
              onClick={() => setStage(stage === s ? "" : s)}
              className={cn(
                "rounded-md px-4 py-1.5 text-sm transition",
                stage === s ? "bg-zinc-950 text-white" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {s}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-3 text-sm font-medium">What would you like to automate?</legend>
        <div className="flex flex-wrap gap-2">
          {solutions.map((s) => {
            const on = picked.includes(s.slug);
            const Icon = s.icon;
            return (
              <button
                key={s.slug}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(s.slug)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-sm transition",
                  on ? "border-brand bg-brand/15 text-foreground" : "text-muted-foreground hover:border-zinc-400",
                )}
              >
                {on ? <Check className="size-4 text-amber-700" /> : <Icon className="size-4" />}
                {s.title}
              </button>
            );
          })}
        </div>
      </fieldset>

      <label className="block space-y-1.5">
        <span className="text-sm font-medium">Anything else?</span>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={3}
          placeholder="Number of rooms, timelines, questions…"
          className={cn(field, "h-auto py-2.5")}
        />
      </label>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <button
          type="submit"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-brand px-6 font-medium text-brand-foreground transition hover:brightness-105"
        >
          <Send className="size-4" /> Send enquiry
        </button>
        <p className="text-xs text-muted-foreground">Opens WhatsApp with your details filled in.</p>
      </div>
    </form>
  );
}
