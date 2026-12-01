/** Solution slugs that have an interactive demo (see solution-demo.tsx). Safe to import on the server. */
export const DEMO_SLUGS = [
  "lighting-automation",
  "climate-control",
  "motorized-gate",
  "motorized-porch",
  "curtain-blinds-automation",
  "safety-security",
  "home-cinema",
  "smart-sensors",
] as const;

export function hasDemo(slug: string): boolean {
  return (DEMO_SLUGS as readonly string[]).includes(slug);
}
