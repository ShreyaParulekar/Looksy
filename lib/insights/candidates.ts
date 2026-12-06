import { articleHash } from "./ingest";
import { editorialCategory, isEditoriallyRelevant } from "./feeds";
import type { CandidateRow } from "./store";
import type { InsightArticle } from "./types";

// ---------------------------------------------------------------------------
// Turn raw feed items into editorial review candidates.
// Discovery NEVER publishes: everything produced here lands as
// status='candidate' and waits for manual approval in Supabase Dashboard.
// ---------------------------------------------------------------------------

export interface CandidateStats {
  incoming: number;
  gated: number; // dropped by relevance/noise rules
  duplicates: number; // dropped by URL/title dedupe
  canonicalResolved: number;
  imagesFound: number;
}

interface DedupeKey {
  id: string;
  slug: string | null;
  canonical_url: string | null;
  title: string;
  status: string;
}

const GOOGLE_NEWS_HOST = /(^|\.)news\.google\.com$/i;
const FETCH_TIMEOUT = 8000;
const HTML_LIMIT = 400_000;
const ENRICH_CONCURRENCY = 4;
// Cap network enrichment per run — a weekly review queue does not need
// every feed item, and page fetches are the slowest step.
const MAX_CANDIDATES_PER_RUN = 80;

function slugify(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70);
}

function normalizeTitle(t: string): string {
  return t
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2)
    .join(" ");
}

function titleSimilarity(a: string, b: string): number {
  const wa = new Set(normalizeTitle(a).split(" "));
  const wb = new Set(normalizeTitle(b).split(" "));
  if (!wa.size || !wb.size) return 0;
  let inter = 0;
  for (const w of wa) if (wb.has(w)) inter++;
  return inter / Math.min(wa.size, wb.size);
}

/** Follow redirects; return the final publisher URL for Google News links. */
async function resolveCanonicalUrl(url: string): Promise<string> {
  if (!GOOGLE_NEWS_HOST.test(new URL(url).hostname)) return url;
  try {
    const res = await fetch(url, {
      redirect: "follow",
      signal: AbortSignal.timeout(FETCH_TIMEOUT),
      headers: { "User-Agent": "Mozilla/5.0 (compatible; LOOKSY-Bot/1.0)" },
    });
    const final = res.url;
    if (final && /^https?:\/\//i.test(final) && !GOOGLE_NEWS_HOST.test(new URL(final).hostname)) {
      return final;
    }
  } catch {
    // fall through — keep the feed URL
  }
  return url;
}

interface OgData {
  image?: string;
  alt?: string;
  site?: string;
}

/** Extract og:image / twitter:image + alt + site name from an article page. */
async function extractOgData(url: string): Promise<OgData> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT),
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; LOOKSY-Bot/1.0)",
        Accept: "text/html",
      },
    });
    if (!res.ok || !res.body) return {};
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    while (total < HTML_LIMIT) {
      const { done, value } = await reader.read();
      if (done || !value) break;
      chunks.push(value);
      total += value.length;
    }
    reader.cancel().catch(() => {});
    const html = new TextDecoder().decode(
      chunks.length === 1 ? chunks[0] : concatChunks(chunks, total)
    );
    const meta = (prop: string): string | undefined => {
      const m =
        html.match(
          new RegExp(`<meta[^>]+property=["']${prop}["'][^>]+content=["']([^"']+)["']`, "i")
        ) ??
        html.match(
          new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+property=["']${prop}["']`, "i")
        ) ??
        html.match(
          new RegExp(`<meta[^>]+name=["']${prop}["'][^>]+content=["']([^"']+)["']`, "i")
        );
      return m?.[1]?.trim();
    };
    const image = meta("og:image") ?? meta("twitter:image");
    const alt = meta("og:image:alt") ?? meta("twitter:image:alt");
    const site = meta("og:site_name");
    if (image && !/^https?:\/\//i.test(image)) return {};
    return { image, alt, site };
  } catch {
    return {};
  }
}

function concatChunks(chunks: Uint8Array[], total: number): Uint8Array {
  const out = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) {
    out.set(c, off);
    off += c.length;
  }
  return out;
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let idx = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (idx < items.length) {
        const i = idx++;
        out[i] = await fn(items[i]);
      }
    })
  );
  return out;
}

/**
 * Build candidate rows from fetched feed articles.
 * `existing` = dedupe keys of ALL stored rows (any status).
 */
export async function buildCandidates(
  incoming: InsightArticle[],
  existing: DedupeKey[]
): Promise<{ rows: CandidateRow[]; stats: CandidateStats }> {
  const stats: CandidateStats = {
    incoming: incoming.length,
    gated: 0,
    duplicates: 0,
    canonicalResolved: 0,
    imagesFound: 0,
  };

  const knownIds = new Set(existing.map((e) => e.id));
  const knownCanonicals = new Set(
    existing.map((e) => e.canonical_url).filter((u): u is string => Boolean(u))
  );
  const knownSlugs = new Set(existing.map((e) => e.slug).filter((s): s is string => Boolean(s)));
  const existingTitles = existing.map((e) => e.title);

  // Stage 1 — cheap gates (no network)
  const gated: InsightArticle[] = [];
  for (const a of incoming) {
    if (!isEditoriallyRelevant(a.title, a.summary)) {
      stats.gated++;
      continue;
    }
    const cat = editorialCategory(a.title, a.summary);
    if (!cat) {
      stats.gated++;
      continue;
    }
    (a as InsightArticle & { __cat?: string }).__cat = cat;
    gated.push(a);
  }

  // Newest first so the per-run cap keeps the freshest stories.
  gated.sort((a, b) => +new Date(b.publishedAt) - +new Date(a.publishedAt));

  // Stage 2 — dedupe by id/canonical/title (still no network)
  const seenThisRun = new Set<string>();
  const seenTitles: string[] = [];
  const toEnrich: (InsightArticle & { __cat: string })[] = [];
  for (const a of gated) {
    const normTitle = normalizeTitle(a.title);
    if (
      knownIds.has(a.id) ||
      knownCanonicals.has(a.id) ||
      seenThisRun.has(a.id) ||
      existingTitles.some((t) => titleSimilarity(t, a.title) >= 0.8) ||
      seenTitles.some((t) => titleSimilarity(t, a.title) >= 0.8)
    ) {
      stats.duplicates++;
      continue;
    }
    seenThisRun.add(a.id);
    seenTitles.push(normTitle);
    toEnrich.push(a as InsightArticle & { __cat: string });
  }
  toEnrich.length = Math.min(toEnrich.length, MAX_CANDIDATES_PER_RUN);

  // Stage 3 — network enrichment (canonical URL + og:image), bounded
  const rows = await mapLimit<InsightArticle & { __cat: string }, CandidateRow | null>(toEnrich, ENRICH_CONCURRENCY, async (a): Promise<CandidateRow | null> => {
    // Google News links require JS-based decoding we can't perform server-side;
    // skip canonical resolution and og:image scraping for them (the GN page
    // only exposes Google's own branding). The GN URL still works for readers.
    const isGoogleNews = GOOGLE_NEWS_HOST.test(new URL(a.url).hostname);
    const canonical = isGoogleNews ? a.url : await resolveCanonicalUrl(a.url);
    if (canonical !== a.url) stats.canonicalResolved++;
    if (knownCanonicals.has(canonical) || knownIds.has(canonical)) {
      stats.duplicates++;
      return null;
    }

    let image = a.image;
    let imageAlt: string | null = null;
    let imageSource: string | null = image ? "rss" : null;
    let siteName: string | null = null;
    if (!image && !isGoogleNews) {
      const og = await extractOgData(canonical);
      if (og.image && !/(^|\.)(google|gstatic|googleusercontent)\./i.test(og.image)) {
        image = og.image;
        imageAlt = og.alt ?? null;
        siteName = og.site ?? null;
        imageSource = "og";
        stats.imagesFound++;
      }
    } else if (image) {
      stats.imagesFound++;
    }

    const base = slugify(a.title) || "article";
    let slug = `${base}-${articleHash(canonical).slice(0, 6)}`;
    while (knownSlugs.has(slug)) slug = `${slug.slice(0, 60)}-${articleHash(slug + canonical).slice(0, 4)}`;
    knownSlugs.add(slug);

    const domain = (() => {
      try {
        return new URL(canonical).hostname.replace(/^www\./, "");
      } catch {
        return a.source;
      }
    })();

    return {
      id: canonical,
      slug,
      status: "candidate" as const,
      kind: "news" as const,
      category: a.__cat,
      title: a.title.slice(0, 300),
      subtitle: null,
      excerpt: a.summary.slice(0, 400) || null,
      summary: a.summary.slice(0, 400),
      source: (siteName ?? a.source).slice(0, 120),
      url: canonical,
      canonical_url: canonical,
      image: image ?? null,
      image_alt: imageAlt ?? a.title.slice(0, 200),
      image_credit: image ? domain : null,
      image_source: imageSource,
      published_at: a.publishedAt,
      read_minutes: Math.min(8, Math.max(3, Math.ceil(a.summary.split(/\s+/).length / 200))),
      author: null,
      tags: [...a.categories],
      region: a.region,
      categories: [a.__cat],
      fetched_at: new Date().toISOString(),
    } satisfies CandidateRow;
  });

  return { rows: rows.filter((r): r is CandidateRow => r !== null), stats };
}
