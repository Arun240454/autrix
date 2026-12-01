#!/usr/bin/env tsx
/**
 * autrix.in SEO & content migration.
 *
 * Crawls the live site's sitemap(s) + navigation, extracts SEO metadata
 * (title, meta description, canonical, robots, OG/Twitter, H1s, JSON-LD),
 * clean article HTML, FAQs and image URLs, then writes:
 *
 *   content/migration/seo-manifest.json   every legacy URL + extracted SEO (parity tests read this)
 *   content/migration/static-pages.json   SEO for fixed routes (/, /about, ...)
 *   content/migration/images.json         every image URL found (+ local path if downloaded)
 *   content/migration/report.json         issues: non-200s, missing/duplicate titles, unmapped URLs
 *   content/migration/raw/<path>.html     raw HTML snapshots (git-ignored)
 *   src/config/legacy-redirects.json      301 rules consumed by next.config.ts
 *
 * Usage:
 *   npm run migrate:seo                          # crawl + write files
 *   npm run migrate:seo -- --import              # also upsert CMS rows into Postgres
 *   npm run migrate:seo -- --download-images     # also download images locally
 *   Options: --base https://autrix.in --concurrency 3 --delay 300 --max-pages 500 --no-discover
 */
import "dotenv/config";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import {
  type ExtractedPage,
  SOLUTION_SLUG_MAP,
  buildRedirects,
  classifyPath,
  extractPage,
  isServedByNewApp,
  normalisePath,
  parseSitemap,
  type SitemapEntry,
} from "./lib/seo-extract";

const { values: args } = parseArgs({
  options: {
    base: { type: "string", default: "https://autrix.in" },
    out: { type: "string", default: "content/migration" },
    concurrency: { type: "string", default: "3" },
    delay: { type: "string", default: "300" },
    "max-pages": { type: "string", default: "500" },
    "no-discover": { type: "boolean", default: false },
    import: { type: "boolean", default: false },
    "download-images": { type: "boolean", default: false },
  },
});

const BASE = new URL(args.base);
const ORIGIN = BASE.origin;
const ALT_HOSTS = new Set([BASE.host, `www.${BASE.host}`]);
const OUT = path.resolve(args.out);
const CONCURRENCY = Math.max(1, Number(args.concurrency));
const DELAY_MS = Math.max(0, Number(args.delay));
const MAX_PAGES = Math.max(1, Number(args["max-pages"]));
const USER_AGENT = "Mozilla/5.0 (compatible; AutrixMigrationBot/1.0; +https://autrix.in)";

/** Live navigation entry points (crawled even if missing from the sitemap). */
const SEED_PATHS = ["/", "/about", "/services", "/solutions", "/spaces", "/projects", "/blog", "/contact"];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function fetchWithRetry(url: string, attempts = 3): Promise<Response> {
  let lastError: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": USER_AGENT, Accept: "text/html,application/xml;q=0.9,*/*;q=0.8" },
        redirect: "follow",
        signal: AbortSignal.timeout(20_000),
      });
      if (res.status === 429 || res.status >= 500) throw new Error(`HTTP ${res.status}`);
      return res;
    } catch (err) {
      lastError = err;
      await sleep(1000 * 2 ** i);
    }
  }
  throw new Error(`fetch failed for ${url}: ${String(lastError)}`);
}

function toCanonicalUrl(raw: string): string | undefined {
  try {
    const u = new URL(raw, ORIGIN);
    if (!ALT_HOSTS.has(u.host)) return undefined;
    return `${ORIGIN}${normalisePath(u.pathname)}`;
  } catch {
    return undefined;
  }
}

async function collectSitemap(url: string, seen = new Set<string>()): Promise<SitemapEntry[]> {
  if (seen.has(url)) return [];
  seen.add(url);
  const res = await fetchWithRetry(url);
  if (!res.ok) {
    console.warn(`! sitemap ${url} -> HTTP ${res.status}`);
    return [];
  }
  const { urls, sitemaps } = parseSitemap(await res.text());
  const nested = await Promise.all(sitemaps.map((s) => collectSitemap(s, seen)));
  return [...urls, ...nested.flat()];
}

async function sitemapsFromRobots(): Promise<string[]> {
  try {
    const res = await fetchWithRetry(`${ORIGIN}/robots.txt`);
    if (!res.ok) return [];
    return (await res.text())
      .split("\n")
      .map((l) => /^\s*sitemap:\s*(\S+)/i.exec(l)?.[1])
      .filter((s): s is string => Boolean(s));
  } catch {
    return [];
  }
}

async function crawl(): Promise<{ pages: ExtractedPage[]; failures: Array<{ url: string; error: string }> }> {
  const sitemapUrls = new Set([`${ORIGIN}/sitemap.xml`, ...(await sitemapsFromRobots())]);
  const lastmods = new Map<string, string | undefined>();
  for (const sm of sitemapUrls) {
    for (const entry of await collectSitemap(sm).catch(() => [])) {
      const canonical = toCanonicalUrl(entry.loc);
      if (canonical) lastmods.set(canonical, entry.lastmod);
    }
  }
  console.log(`• sitemap: ${lastmods.size} URLs`);

  const queue: string[] = [];
  const queued = new Set<string>();
  const enqueue = (u: string | undefined) => {
    if (u && !queued.has(u) && queued.size < MAX_PAGES) {
      queued.add(u);
      queue.push(u);
    }
  };
  [...lastmods.keys()].forEach(enqueue);
  SEED_PATHS.forEach((p) => enqueue(toCanonicalUrl(p)));

  const pages: ExtractedPage[] = [];
  const failures: Array<{ url: string; error: string }> = [];

  async function worker(): Promise<void> {
    for (let url = queue.shift(); url; url = queue.shift()) {
      try {
        const res = await fetchWithRetry(url);
        const type = res.headers.get("content-type") ?? "";
        const html = type.includes("html") ? await res.text() : "";
        const page = extractPage({ html, url, finalUrl: res.url || url, status: res.status, siteOrigin: ORIGIN, lastmod: lastmods.get(url) });
        pages.push(page);
        await saveRaw(page.path, html);
        if (!args["no-discover"]) page.internalLinks.forEach((p) => enqueue(toCanonicalUrl(p)));
        console.log(`  ${res.status} ${page.path} [${page.kind}] ${page.title ?? "(no title)"}`);
      } catch (err) {
        failures.push({ url, error: String(err) });
        console.warn(`  ✗ ${url}: ${String(err)}`);
      }
      await sleep(DELAY_MS);
    }
  }
  // Workers drain the queue; discovered links extend it while running.
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  pages.sort((a, b) => a.path.localeCompare(b.path));
  return { pages, failures };
}

async function saveRaw(pagePath: string, html: string): Promise<void> {
  if (!html) return;
  const file = path.join(OUT, "raw", `${pagePath === "/" ? "index" : pagePath.slice(1)}.html`);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, html, "utf8");
}

async function writeJson(file: string, data: unknown): Promise<void> {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify(data, null, 2)}\n`, "utf8");
}

async function downloadImages(urls: string[]): Promise<Record<string, string>> {
  const dir = path.join(OUT, "images");
  await mkdir(dir, { recursive: true });
  const map: Record<string, string> = {};
  for (const url of urls) {
    try {
      const res = await fetchWithRetry(url);
      if (!res.ok) continue;
      const hash = createHash("sha1").update(url).digest("hex").slice(0, 10);
      const base = path.basename(new URL(url).pathname).replace(/[^a-zA-Z0-9._-]/g, "_") || "image";
      const file = path.join(dir, `${hash}-${base}`);
      await writeFile(file, Buffer.from(await res.arrayBuffer()));
      map[url] = path.relative(process.cwd(), file).split(path.sep).join("/");
      await sleep(DELAY_MS);
    } catch (err) {
      console.warn(`  ✗ image ${url}: ${String(err)}`);
    }
  }
  return map;
}

function buildReport(pages: ExtractedPage[], failures: Array<{ url: string; error: string }>) {
  const titles = new Map<string, string[]>();
  for (const p of pages) if (p.title) titles.set(p.title, [...(titles.get(p.title) ?? []), p.path]);
  return {
    generatedAt: new Date().toISOString(),
    totals: {
      pages: pages.length,
      byKind: pages.reduce<Record<string, number>>((acc, p) => ({ ...acc, [p.kind]: (acc[p.kind] ?? 0) + 1 }), {}),
      images: new Set(pages.flatMap((p) => p.images.map((i) => i.src))).size,
    },
    failures,
    non200: pages.filter((p) => p.status !== 200).map((p) => ({ path: p.path, status: p.status })),
    missingTitle: pages.filter((p) => !p.title).map((p) => p.path),
    missingDescription: pages.filter((p) => !p.metaDescription).map((p) => p.path),
    missingH1: pages.filter((p) => p.h1s.length === 0).map((p) => p.path),
    multipleH1: pages.filter((p) => p.h1s.length > 1).map((p) => ({ path: p.path, h1s: p.h1s })),
    duplicateTitles: [...titles].filter(([, paths]) => paths.length > 1).map(([title, paths]) => ({ title, paths })),
    /** Legacy URLs with no route in the new app — need a manual redirect target. */
    unmapped: pages.filter((p) => !isServedByNewApp(classifyPath(p.path))).map((p) => p.path),
  };
}

function seoFields(p: ExtractedPage) {
  return {
    metaTitle: p.title ?? null,
    metaDescription: p.metaDescription ?? null,
    canonicalUrl: p.canonical ?? null,
    ogTitle: p.og.title ?? null,
    ogDescription: p.og.description ?? null,
    ogImageUrl: p.og.image ?? null,
    h1: p.h1s[0] ?? null,
    jsonLd: p.jsonLd.length ? (JSON.parse(JSON.stringify(p.jsonLd)) as object) : undefined,
    legacyUrl: p.url,
    noindex: /noindex/i.test(p.robots ?? ""),
  };
}

const cleanTitle = (p: ExtractedPage) => (p.h1s[0] ?? p.title ?? p.slug ?? "").replace(/\s*\|\s*Autrix\s*$/i, "").trim();
const parseDate = (s?: string) => {
  const d = s ? new Date(s) : undefined;
  return d && !Number.isNaN(d.getTime()) ? d : undefined;
};

async function importToDatabase(pages: ExtractedPage[]): Promise<void> {
  const { createPrismaClient } = await import("../src/lib/prisma-factory");
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("--import requires DATABASE_URL");
  const prisma = createPrismaClient(connectionString);
  let count = 0;
  try {
    for (const p of pages) {
      if (p.status !== 200 || !p.slug) continue;
      const body = p.bodyHtml ?? "";
      const seo = seoFields(p);
      const title = cleanTitle(p);
      const summary = p.metaDescription ?? null;
      const heroImage = p.og.image ?? p.images[0]?.src ?? null;

      if (p.kind === "blogPost") {
        const publishedAt = parseDate(p.datePublished) ?? parseDate(p.lastmod) ?? new Date();
        const data = {
          title, excerpt: summary, body, format: "HTML" as const, coverImageUrl: heroImage,
          status: "PUBLISHED" as const, publishedAt, readingMinutes: Math.max(1, Math.round(p.wordCount / 200)), ...seo,
        };
        await prisma.blogPost.upsert({ where: { slug: p.slug }, create: { slug: p.slug, ...data }, update: data });
      } else if (p.kind === "solution" || p.kind === "service") {
        const section = p.kind === "solution" ? ("SOLUTIONS" as const) : ("SERVICES" as const);
        const solution = (SOLUTION_SLUG_MAP[p.slug] ?? null) as Parameters<typeof prisma.servicePage.create>[0]["data"]["solution"];
        const data = {
          title, solution, summary, body, format: "HTML" as const, heroImageUrl: heroImage,
          faqs: p.faqs.length ? p.faqs : undefined, status: "PUBLISHED" as const, ...seo,
        };
        await prisma.servicePage.upsert({
          where: { section_slug: { section, slug: p.slug } },
          create: { section, slug: p.slug, ...data },
          update: data,
        });
      } else if (p.kind === "space") {
        const data = {
          title, summary, body, format: "HTML" as const, heroImageUrl: heroImage, gallery: p.images.map((i) => i.src),
          faqs: p.faqs.length ? p.faqs : undefined, status: "PUBLISHED" as const, ...seo,
        };
        await prisma.spacePage.upsert({ where: { slug: p.slug }, create: { slug: p.slug, ...data }, update: data });
      } else if (p.kind === "caseStudy") {
        const data = {
          title, summary, body, format: "HTML" as const, coverImageUrl: heroImage, gallery: p.images.map((i) => i.src),
          status: "PUBLISHED" as const, publishedAt: parseDate(p.lastmod) ?? new Date(), ...seo,
        };
        await prisma.caseStudy.upsert({ where: { slug: p.slug }, create: { slug: p.slug, ...data }, update: data });
      } else continue;
      count++;
    }
  } finally {
    await prisma.$disconnect();
  }
  console.log(`• imported ${count} CMS rows`);
}

async function main(): Promise<void> {
  console.log(`Migrating SEO from ${ORIGIN} -> ${OUT}`);
  const { pages, failures } = await crawl();

  const manifest = {
    source: ORIGIN,
    generatedAt: new Date().toISOString(),
    pages: pages.map(({ bodyHtml, ...rest }) => ({ ...rest, hasBody: Boolean(bodyHtml) })),
  };
  await writeJson(path.join(OUT, "seo-manifest.json"), manifest);

  const contentDir = path.join(OUT, "content");
  for (const p of pages.filter((p) => p.slug && p.bodyHtml)) {
    await writeJson(path.join(contentDir, p.kind, `${p.slug}.json`), {
      path: p.path, title: cleanTitle(p), faqs: p.faqs, images: p.images, bodyHtml: p.bodyHtml,
    });
  }

  const staticPages = Object.fromEntries(
    pages.filter((p) => p.kind === "home" || p.kind === "static").map((p) => [p.path, { ...seoFields(p), h1s: p.h1s, jsonLd: p.jsonLd }]),
  );
  await writeJson(path.join(OUT, "static-pages.json"), staticPages);

  const imageUrls = [...new Set(pages.flatMap((p) => p.images.map((i) => i.src)))].sort();
  const localImages = args["download-images"] ? await downloadImages(imageUrls) : {};
  await writeJson(
    path.join(OUT, "images.json"),
    imageUrls.map((src) => ({ src, local: localImages[src] ?? null })),
  );

  // Merge auto-detected redirects with any hand-maintained overrides.
  const overridesFile = path.join(OUT, "redirect-overrides.json");
  const overrides: Array<{ source: string; destination: string }> = JSON.parse(
    await readFile(overridesFile, "utf8").catch(() => "[]"),
  );
  const redirects = new Map<string, { source: string; destination: string }>();
  for (const r of buildRedirects(pages, ORIGIN)) redirects.set(r.source, { source: r.source, destination: r.destination });
  for (const r of overrides) redirects.set(r.source, r);
  await writeJson(path.resolve("src/config/legacy-redirects.json"), [...redirects.values()]);

  const report = buildReport(pages, failures);
  await writeJson(path.join(OUT, "report.json"), report);

  if (args.import) await importToDatabase(pages);

  console.log(`\n✔ ${pages.length} pages, ${imageUrls.length} images, ${redirects.size} redirects, ${failures.length} failures`);
  if (report.unmapped.length) console.log(`! unmapped legacy URLs (add to redirect-overrides.json): ${report.unmapped.join(", ")}`);
  if (failures.length || report.non200.length) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
