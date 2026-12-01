/**
 * Pure HTML/XML extraction helpers for the autrix.in SEO migration.
 * No network or filesystem access here, so everything is unit-testable.
 */
import * as cheerio from "cheerio";

export type PageKind = "home" | "static" | "blogPost" | "solution" | "service" | "space" | "caseStudy";

export interface Classified {
  kind: PageKind;
  /** Normalised path in the new app (no trailing slash, lowercase). */
  path: string;
  slug?: string;
}

export interface SitemapEntry {
  loc: string;
  lastmod?: string;
}

export interface ExtractedPage {
  url: string;
  path: string;
  kind: PageKind;
  slug?: string;
  status: number;
  finalUrl: string;
  lastmod?: string;
  title?: string;
  metaDescription?: string;
  canonical?: string;
  robots?: string;
  h1s: string[];
  headings: Array<{ level: number; text: string }>;
  og: Record<string, string>;
  twitter: Record<string, string>;
  jsonLd: unknown[];
  images: Array<{ src: string; alt?: string }>;
  internalLinks: string[];
  bodyHtml?: string;
  wordCount: number;
  datePublished?: string;
  dateModified?: string;
  faqs: Array<{ q: string; a: string }>;
}

/** Map the 8 live /solutions/* slugs to the Prisma `Solution` enum. */
export const SOLUTION_SLUG_MAP: Record<string, string> = {
  "lighting-automation": "SMART_LIGHTING",
  "climate-control": "SMART_CLIMATE",
  "motorized-gate": "MOTORIZED_GATE",
  "motorized-porch": "MOTORIZED_PORCH",
  "curtain-blinds-automation": "CURTAINS_BLINDS",
  "safety-security": "SAFETY_SECURITY",
  "home-cinema": "HOME_CINEMA",
  "smart-sensors": "SMART_SENSORS",
};

export function normalisePath(pathname: string): string {
  let p = decodeURIComponent(pathname).toLowerCase().replace(/\/{2,}/g, "/");
  p = p.replace(/\/index\.(html?|php)$/, "/");
  if (p.length > 1) p = p.replace(/\/+$/, "");
  return p || "/";
}

export function classifyPath(pathname: string): Classified {
  const path = normalisePath(pathname);
  if (path === "/") return { kind: "home", path };
  const segs = path.split("/").filter(Boolean);
  if (segs.length === 2) {
    const [section, slug] = segs as [string, string];
    switch (section) {
      case "blog":
        return { kind: "blogPost", path, slug };
      case "solutions":
        return { kind: "solution", path, slug };
      case "services":
        return { kind: "service", path, slug };
      case "spaces":
        return { kind: "space", path, slug };
      case "projects":
        return { kind: "caseStudy", path, slug };
    }
  }
  return { kind: "static", path };
}

/** Routes the new app will serve. Anything else needs a redirect decision. */
export const STATIC_ROUTES = new Set([
  "/", "/about", "/services", "/solutions", "/spaces", "/projects", "/blog", "/contact",
]);

export function isServedByNewApp(c: Classified): boolean {
  return c.kind !== "static" || STATIC_ROUTES.has(c.path);
}

export function parseSitemap(xml: string): { urls: SitemapEntry[]; sitemaps: string[] } {
  const $ = cheerio.load(xml, { xml: true });
  const urls: SitemapEntry[] = [];
  $("url").each((_, el) => {
    const loc = $(el).find("loc").first().text().trim();
    const lastmod = $(el).find("lastmod").first().text().trim() || undefined;
    if (loc) urls.push({ loc, lastmod });
  });
  const sitemaps = $("sitemap > loc")
    .map((_, el) => $(el).text().trim())
    .get()
    .filter(Boolean);
  return { urls, sitemaps };
}

/** "/_next/image?url=%2Fimages%2Fa.jpg&w=640" => "https://autrix.in/images/a.jpg". */
export function resolveAssetUrl(raw: string, pageUrl: string): string | undefined {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith("data:") || trimmed.startsWith("blob:")) return undefined;
  let u: URL;
  try {
    u = new URL(trimmed, pageUrl);
  } catch {
    return undefined;
  }
  if (u.pathname === "/_next/image") {
    const inner = u.searchParams.get("url");
    return inner ? resolveAssetUrl(inner, pageUrl) : undefined;
  }
  u.hash = "";
  return u.toString();
}

function largestFromSrcset(srcset: string): string | undefined {
  let best: { url: string; w: number } | undefined;
  for (const part of srcset.split(",")) {
    const [url, descriptor] = part.trim().split(/\s+/);
    if (!url) continue;
    const w = descriptor ? parseFloat(descriptor) : 1;
    if (!best || w > best.w) best = { url, w };
  }
  return best?.url;
}

const text = (s: string) => s.replace(/\s+/g, " ").trim();

function flattenJsonLd(node: unknown, out: Record<string, unknown>[]): void {
  if (Array.isArray(node)) node.forEach((n) => flattenJsonLd(n, out));
  else if (node && typeof node === "object") {
    const obj = node as Record<string, unknown>;
    out.push(obj);
    if (obj["@graph"]) flattenJsonLd(obj["@graph"], out);
  }
}

function hasType(obj: Record<string, unknown>, type: string): boolean {
  const t = obj["@type"];
  return t === type || (Array.isArray(t) && t.includes(type));
}

export function extractFaqs(jsonLd: unknown[]): Array<{ q: string; a: string }> {
  const nodes: Record<string, unknown>[] = [];
  flattenJsonLd(jsonLd, nodes);
  const faqs: Array<{ q: string; a: string }> = [];
  for (const n of nodes.filter((n) => hasType(n, "FAQPage"))) {
    const main = Array.isArray(n.mainEntity) ? n.mainEntity : [n.mainEntity];
    for (const q of main as Array<Record<string, unknown> | undefined>) {
      const answer = q?.acceptedAnswer as Record<string, unknown> | undefined;
      if (typeof q?.name === "string" && typeof answer?.text === "string") {
        faqs.push({ q: text(q.name), a: text(answer.text) });
      }
    }
  }
  return faqs;
}

const DROP_TAGS = "script,style,noscript,svg,canvas,form,button,input,select,textarea,nav,header,footer,template,link,meta";
const KEEP_TAGS = new Set([
  "h1", "h2", "h3", "h4", "h5", "h6", "p", "br", "hr", "ul", "ol", "li", "a", "img", "strong", "b", "em", "i",
  "blockquote", "figure", "figcaption", "table", "thead", "tbody", "tr", "th", "td", "code", "pre",
]);
const KEEP_ATTRS: Record<string, string[]> = { a: ["href", "title"], img: ["src", "alt", "width", "height"] };

/**
 * Reduce a content region to clean semantic HTML: drop chrome/scripts, unwrap
 * layout wrappers (div/span/section...), strip classes & inline styles, and
 * rewrite asset/link URLs to absolute canonical form.
 */
export function sanitiseContent(html: string, pageUrl: string, siteOrigin: string): string {
  const $ = cheerio.load(`<div id="__root">${html}</div>`);
  const root = $("#__root");
  root.find(DROP_TAGS).remove();
  root.find("iframe").each((_, el) => {
    const src = $(el).attr("src") ?? "";
    if (/^https:\/\/(www\.)?(youtube(-nocookie)?\.com|player\.vimeo\.com)\//.test(src)) {
      $(el).replaceWith(`<p><a href="${src}">Watch video</a></p>`);
    } else $(el).remove();
  });
  // Unwrap deepest-first so nested wrappers collapse cleanly.
  root.find("*").get().reverse().forEach((el) => {
    const tag = el.tagName.toLowerCase();
    const $el = $(el);
    if (!KEEP_TAGS.has(tag)) {
      $el.replaceWith($el.contents());
      return;
    }
    const allowed = KEEP_ATTRS[tag] ?? [];
    for (const name of Object.keys(el.attribs)) {
      if (!allowed.includes(name)) $el.removeAttr(name);
    }
    if (tag === "img") {
      const original = $el.attr("src");
      const resolved = original ? resolveAssetUrl(original, pageUrl) : undefined;
      if (resolved) $el.attr("src", resolved);
      else $el.remove();
    }
    if (tag === "a") {
      const href = $el.attr("href");
      if (href && !href.startsWith("#") && !/^(mailto|tel):/.test(href)) {
        try {
          const u = new URL(href, pageUrl);
          if (u.origin === siteOrigin) $el.attr("href", normalisePath(u.pathname) + u.search);
          else $el.attr("href", u.toString());
        } catch {
          $el.removeAttr("href");
        }
      }
    }
  });
  // Drop empty paragraphs/headings left by animation wrappers.
  root.find("p,h2,h3,h4,h5,h6,li").each((_, el) => {
    const $el = $(el);
    if (!$el.text().trim() && $el.find("img").length === 0) $el.remove();
  });
  return (root.html() ?? "").replace(/\n{3,}/g, "\n\n").trim();
}

export function extractPage(params: {
  html: string;
  url: string;
  finalUrl: string;
  status: number;
  siteOrigin: string;
  lastmod?: string;
}): ExtractedPage {
  const { html, url, finalUrl, status, siteOrigin, lastmod } = params;
  const $ = cheerio.load(html);
  const classified = classifyPath(new URL(url).pathname);

  const meta = (sel: string) => $(sel).attr("content")?.trim() || undefined;
  const og: Record<string, string> = {};
  const twitter: Record<string, string> = {};
  $('meta[property^="og:"], meta[name^="og:"]').each((_, el) => {
    const key = ($(el).attr("property") ?? $(el).attr("name") ?? "").slice(3);
    const val = $(el).attr("content")?.trim();
    if (key && val && !(key in og)) og[key] = val;
  });
  $('meta[name^="twitter:"], meta[property^="twitter:"]').each((_, el) => {
    const key = ($(el).attr("name") ?? $(el).attr("property") ?? "").slice(8);
    const val = $(el).attr("content")?.trim();
    if (key && val && !(key in twitter)) twitter[key] = val;
  });

  const jsonLd: unknown[] = [];
  $('script[type="application/ld+json"]').each((_, el) => {
    const raw = $(el).contents().text().trim();
    if (!raw) return;
    try {
      jsonLd.push(JSON.parse(raw));
    } catch {
      jsonLd.push({ "@parseError": true, raw });
    }
  });

  const nodes: Record<string, unknown>[] = [];
  flattenJsonLd(jsonLd, nodes);
  const article = nodes.find((n) => hasType(n, "BlogPosting") || hasType(n, "Article") || hasType(n, "NewsArticle"));
  const str = (v: unknown) => (typeof v === "string" ? v : undefined);

  const images = new Map<string, string | undefined>();
  const addImage = (src: string | undefined, alt?: string) => {
    const resolved = src ? resolveAssetUrl(src, finalUrl) : undefined;
    if (resolved && !images.has(resolved)) images.set(resolved, alt?.trim() || undefined);
  };
  if (og.image) addImage(og.image);
  $("img").each((_, el) => {
    const $el = $(el);
    const srcset = $el.attr("srcset");
    addImage((srcset && largestFromSrcset(srcset)) || $el.attr("src"), $el.attr("alt"));
  });
  $("video[poster]").each((_, el) => addImage($(el).attr("poster")));
  $("source[srcset]").each((_, el) => addImage(largestFromSrcset($(el).attr("srcset") ?? "")));

  const internalLinks = new Set<string>();
  $("a[href]").each((_, el) => {
    try {
      const u = new URL($(el).attr("href") ?? "", finalUrl);
      if (u.origin === siteOrigin && !/\.(png|jpe?g|webp|avif|gif|svg|pdf|ico|xml|txt)$/i.test(u.pathname)) {
        internalLinks.add(normalisePath(u.pathname));
      }
    } catch {
      /* ignore malformed hrefs */
    }
  });

  const headings: Array<{ level: number; text: string }> = [];
  $("main h1, main h2, main h3, article h1, article h2, article h3").each((_, el) => {
    const t = text($(el).text());
    if (t) headings.push({ level: Number(el.tagName.slice(1)), text: t });
  });

  const contentRoot = $("article").first().length ? $("article").first() : $("main").first();
  const bodyHtml = contentRoot.length ? sanitiseContent(contentRoot.html() ?? "", finalUrl, siteOrigin) : undefined;
  const wordCount = bodyHtml ? text(cheerio.load(bodyHtml).text()).split(" ").filter(Boolean).length : 0;

  return {
    url,
    path: classified.path,
    kind: classified.kind,
    slug: classified.slug,
    status,
    finalUrl,
    lastmod,
    title: text($("head > title").first().text()) || undefined,
    metaDescription: meta('meta[name="description"]'),
    canonical: $('link[rel="canonical"]').attr("href")?.trim() || undefined,
    robots: meta('meta[name="robots"]'),
    h1s: $("h1").map((_, el) => text($(el).text())).get().filter(Boolean),
    headings,
    og,
    twitter,
    jsonLd,
    images: [...images].map(([src, alt]) => ({ src, alt })),
    internalLinks: [...internalLinks].sort(),
    bodyHtml,
    wordCount,
    datePublished: str(article?.datePublished) ?? meta('meta[property="article:published_time"]'),
    dateModified: str(article?.dateModified) ?? meta('meta[property="article:modified_time"]'),
    faqs: extractFaqs(jsonLd),
  };
}

export interface RedirectRule {
  source: string;
  destination: string;
  reason: string;
}

/**
 * Build 301 rules for legacy URLs that the legacy server already redirected
 * elsewhere, so the new app keeps sending link equity to the same target.
 */
export function buildRedirects(pages: ExtractedPage[], siteOrigin: string): RedirectRule[] {
  const rules = new Map<string, RedirectRule>();
  for (const p of pages) {
    const original = new URL(p.url);
    const final = new URL(p.finalUrl);
    const rawPath = decodeURIComponent(original.pathname);
    const target = final.origin === siteOrigin ? normalisePath(final.pathname) : final.toString();
    const add = (source: string, reason: string) => {
      if (source !== target && source !== "/" && !rules.has(source)) rules.set(source, { source, destination: target, reason });
    };
    // Only real path changes. Case/trailing-slash variants are NOT emitted:
    // Next matches redirect sources case-insensitively (a "/Blog/x" -> "/blog/x"
    // rule would loop) and already normalises trailing slashes itself.
    if (final.origin !== siteOrigin || normalisePath(final.pathname) !== normalisePath(rawPath)) {
      add(normalisePath(rawPath), "legacy server redirected");
    }
  }
  return [...rules.values()].sort((a, b) => a.source.localeCompare(b.source));
}
