export const site = {
  name: "Autrix",
  legalName: "Autrix Solutions Private Limited",
  tagline: "Smart home automation, designed and installed end to end.",
  description:
    "Autrix designs, wires and installs smart home automation in Delhi NCR: lighting, climate, curtains, gates, security, home cinema and sensors, all controlled from one app.",
  email: "sales@autrix.in",
  phone: "+91 75035 51957",
  phoneHref: "tel:+917503551957",
  whatsappNumber: "917503551957",
  address: "Surajmal Vihar, Delhi 110092",
  serviceArea: "Delhi NCR",
} as const;

export function whatsappLink(text?: string) {
  const base = `https://wa.me/${site.whatsappNumber}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

export const mainNav = [
  { href: "/#demo", label: "Live demo" },
  { href: "/solutions", label: "Solutions" },
  { href: "/#process", label: "How it works" },
  { href: "/contact", label: "Contact" },
] as const;
