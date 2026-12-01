import { describe, expect, it } from "vitest";
import {
  buildRedirects,
  classifyPath,
  extractPage,
  isServedByNewApp,
  parseSitemap,
  resolveAssetUrl,
  sanitiseContent,
} from "../../scripts/lib/seo-extract";

const ORIGIN = "https://autrix.in";

describe("classifyPath", () => {
  it.each([
    ["/", "home", undefined],
    ["/about/", "static", undefined],
    ["/blog/Are-Smart-Lights-Worth-It", "blogPost", "are-smart-lights-worth-it"],
    ["/solutions/lighting-automation", "solution", "lighting-automation"],
    ["/services/amc", "service", "amc"],
    ["/spaces/bedroom", "space", "bedroom"],
    ["/projects/villa-gurgaon", "caseStudy", "villa-gurgaon"],
  ])("%s -> %s", (p, kind, slug) => {
    const c = classifyPath(p);
    expect(c.kind).toBe(kind);
    expect(c.slug).toBe(slug);
  });

  it("flags unknown static paths as unmapped", () => {
    expect(isServedByNewApp(classifyPath("/contact"))).toBe(true);
    expect(isServedByNewApp(classifyPath("/careers"))).toBe(false);
  });
});

describe("parseSitemap", () => {
  it("reads urlsets and sitemap indexes", () => {
    const urlset = `<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
      <url><loc>https://autrix.in</loc><lastmod>2026-09-08</lastmod></url>
      <url><loc>https://autrix.in/blog/x</loc></url></urlset>`;
    expect(parseSitemap(urlset).urls).toEqual([
      { loc: "https://autrix.in", lastmod: "2026-09-08" },
      { loc: "https://autrix.in/blog/x", lastmod: undefined },
    ]);
    const index = `<sitemapindex><sitemap><loc>https://autrix.in/sitemap-blog.xml</loc></sitemap></sitemapindex>`;
    expect(parseSitemap(index).sitemaps).toEqual(["https://autrix.in/sitemap-blog.xml"]);
  });
});

describe("resolveAssetUrl", () => {
  it("unwraps Next.js image optimiser URLs to the original asset", () => {
    expect(resolveAssetUrl("/_next/image?url=%2Fimages%2Fhero.jpg&w=1920&q=75", `${ORIGIN}/`)).toBe(
      `${ORIGIN}/images/hero.jpg`,
    );
  });
  it("ignores data URIs", () => {
    expect(resolveAssetUrl("data:image/png;base64,xx", ORIGIN)).toBeUndefined();
  });
});

describe("sanitiseContent", () => {
  it("keeps semantic content, strips chrome, classes and scripts", () => {
    const html = `<div class="x"><h2 class="a" style="opacity:0">Why</h2><script>alert(1)</script>
      <p>Read <a class="l" href="https://autrix.in/Blog/Foo/">this</a> <span>now</span></p>
      <button>Buy</button><img src="/_next/image?url=%2Fimages%2Fa.webp&w=640" alt="A" class="c">
      <iframe src="https://evil.example/x"></iframe><p> </p></div>`;
    const out = sanitiseContent(html, `${ORIGIN}/blog/x`, ORIGIN);
    expect(out).toContain("<h2>Why</h2>");
    expect(out).toContain('<a href="/blog/foo">this</a>');
    expect(out).toContain('<img src="https://autrix.in/images/a.webp" alt="A">');
    expect(out).not.toMatch(/script|button|iframe|class=|style=|<span|<div/);
    expect(out).not.toMatch(/<p>\s*<\/p>/);
  });
});

describe("extractPage", () => {
  const html = `<!doctype html><html><head>
    <title>Smart Lighting Automation in Delhi, India | Autrix</title>
    <meta name="description" content="Lighting automation for modern homes.">
    <link rel="canonical" href="https://autrix.in/solutions/lighting-automation">
    <meta property="og:title" content="Smart Lighting"><meta property="og:image" content="https://autrix.in/images/og.jpg">
    <meta name="twitter:card" content="summary_large_image">
    <script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"Service","name":"Lighting"},
      {"@type":"FAQPage","mainEntity":[{"@type":"Question","name":"Is it wireless?","acceptedAnswer":{"@type":"Answer","text":"Yes."}}]}]}</script>
    </head><body><header><a href="/about">About</a></header>
    <main><h1>Smart Lighting Automation for Modern Home.</h1><h2>Benefits</h2><p>Save energy every day.</p>
    <img srcset="/_next/image?url=%2Fimages%2Fl.jpg&w=640 640w, /_next/image?url=%2Fimages%2Fl.jpg&w=1920 1920w" alt="Lit room"></main>
    <footer><a href="/blog/how-to-automate-lights-at-home/">Blog</a></footer></body></html>`;

  const page = extractPage({
    html, url: `${ORIGIN}/solutions/lighting-automation`, finalUrl: `${ORIGIN}/solutions/lighting-automation`, status: 200, siteOrigin: ORIGIN,
  });

  it("captures core SEO fields", () => {
    expect(page.title).toBe("Smart Lighting Automation in Delhi, India | Autrix");
    expect(page.metaDescription).toBe("Lighting automation for modern homes.");
    expect(page.canonical).toBe("https://autrix.in/solutions/lighting-automation");
    expect(page.h1s).toEqual(["Smart Lighting Automation for Modern Home."]);
    expect(page.og).toMatchObject({ title: "Smart Lighting", image: "https://autrix.in/images/og.jpg" });
    expect(page.twitter.card).toBe("summary_large_image");
    expect(page.kind).toBe("solution");
  });

  it("parses JSON-LD @graph and FAQs", () => {
    expect(page.jsonLd).toHaveLength(1);
    expect(page.faqs).toEqual([{ q: "Is it wireless?", a: "Yes." }]);
  });

  it("collects images (OG + largest srcset) and normalised internal links", () => {
    expect(page.images.map((i) => i.src)).toEqual(["https://autrix.in/images/og.jpg", "https://autrix.in/images/l.jpg"]);
    expect(page.internalLinks).toEqual(["/about", "/blog/how-to-automate-lights-at-home"]);
  });

  it("extracts clean body HTML from <main>", () => {
    expect(page.bodyHtml).toContain("<h2>Benefits</h2>");
    expect(page.wordCount).toBeGreaterThan(5);
  });
});

describe("buildRedirects", () => {
  it("emits a rule only when the legacy server redirected to a different path", () => {
    const base = { status: 200, kind: "static" as const, h1s: [], headings: [], og: {}, twitter: {}, jsonLd: [], images: [], internalLinks: [], wordCount: 0, faqs: [] };
    const rules = buildRedirects(
      [
        { ...base, url: `${ORIGIN}/old-page`, finalUrl: `${ORIGIN}/about`, path: "/old-page" },
        { ...base, url: `${ORIGIN}/contact`, finalUrl: `${ORIGIN}/contact`, path: "/contact" },
      ],
      ORIGIN,
    );
    expect(rules).toEqual([{ source: "/old-page", destination: "/about", reason: "legacy server redirected" }]);
  });
});
