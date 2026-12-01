import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { ContactForm, ContactFormWithParams } from "@/components/contact/contact-form";
import { site, whatsappLink } from "@/config/site";

export const metadata: Metadata = {
  title: "Contact",
  description: `Book a smart home consultation with ${site.name} in ${site.serviceArea}.`,
};

const channels = [
  { icon: Phone, label: "Call us", value: site.phone, href: site.phoneHref },
  { icon: MessageCircle, label: "WhatsApp", value: site.phone, href: whatsappLink(), external: true },
  { icon: Mail, label: "Email", value: site.email, href: `mailto:${site.email}` },
  { icon: MapPin, label: "Visit", value: site.address },
];

export default function ContactPage() {
  return (
    <>
      <section className="relative isolate overflow-hidden bg-zinc-950 px-4 pb-40 pt-20 text-zinc-50 sm:px-6">
        <Image src="/images/spaces/entry.jpg" alt="" fill priority sizes="100vw" className="-z-10 object-cover opacity-40" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-zinc-950/60 to-zinc-950" />
        <div className="mx-auto max-w-6xl space-y-4">
          <p className="text-sm font-medium text-brand">Contact</p>
          <h1 className="max-w-2xl text-4xl font-semibold tracking-tight sm:text-6xl">Let&apos;s plan your smart home</h1>
          <p className="max-w-xl text-lg text-zinc-300">
            Tell us about your property. We&apos;ll call you back to schedule a free site visit.
          </p>
        </div>
      </section>

      {/* Pulled up over the hero; needs its own layer so it sits on top of the (positioned) hero. */}
      <section className="relative z-10 px-4 pb-24 sm:px-6">
        <div className="mx-auto -mt-28 grid max-w-6xl items-start gap-6 lg:grid-cols-[1fr_340px]">
          <Suspense fallback={<ContactForm />}>
            <ContactFormWithParams />
          </Suspense>

          <ul className="space-y-3">
            {channels.map(({ icon: Icon, label, value, href, external }) => {
              const body = (
                <>
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand/15 text-amber-700">
                    <Icon className="size-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm text-muted-foreground">{label}</span>
                    <span className="block truncate font-medium">{value}</span>
                  </span>
                </>
              );
              const cls = "flex items-center gap-4 rounded-2xl border bg-card p-5 shadow-sm";
              return (
                <li key={label}>
                  {href ? (
                    <a
                      href={href}
                      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      className={`${cls} transition hover:-translate-y-0.5 hover:border-brand/60 hover:shadow-md`}
                    >
                      {body}
                    </a>
                  ) : (
                    <div className={cls}>{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </>
  );
}
