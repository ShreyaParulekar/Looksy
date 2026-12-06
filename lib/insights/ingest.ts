import { XMLParser } from "fast-xml-parser";
import { createHash } from "crypto";
import { categorize, FEEDS, RETENTION_DAYS, type FeedDef } from "./feeds";
import type { InsightArticle, InsightRegion } from "./types";

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  processEntities: true,
  htmlEntities: true,
});

function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function decodeEntities(s: string): string {
  return stripHtml(s).replace(/&[a-z#0-9]+;/gi, " ");
}

function asArray<T>(v: T | T[] | undefined): T[] {
  if (v === undefined || v === null) return [];
  return Array.isArray(v) ? v : [v];
}

function parseDate(value: unknown): string | null {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const d = new Date(value);
  if (isNaN(d.getTime())) return null;
  return d.toISOString();
}

export function articleHash(url: string): string {
  return createHash("sha256").update(url).digest("hex").slice(0, 20);
}

/** Fetch + parse one feed into normalized articles. Never throws. */
export async function fetchFeedArticles(feed: FeedDef): Promise<InsightArticle[]> {
  try {
    const res = await fetch(feed.url, {
      headers: { "User-Agent": "LOOKSY-Bot/1.0 (+https://looksy.example)" },
      signal: AbortSignal.timeout(15000),
      cache: "no-store",
    });
    if (!res.ok) return [];
    const xml = await res.text();
    const doc = parser.parse(xml);
    const channel = doc?.rss?.channel ?? doc?.feed;
    const items = asArray(channel?.item ?? channel?.entry);
    const out: InsightArticle[] = [];

    for (const item of items) {
      const title = decodeEntities(String(item.title ?? "")).trim();
      const link = String(item.link ?? item.id ?? "").trim();
      const guid = String(item.guid ?? link).trim();
      const url = link || guid;
      if (!title || !url || !/^https?:\/\//i.test(url)) continue;

      const rawDesc = String(item.description ?? item.summary ?? item["content:encoded"] ?? "");
      const summary = decodeEntities(rawDesc).slice(0, 400);
      const publishedAt =
        parseDate(item.pubDate ?? item.published ?? item.updated ?? item["dc:date"]) ??
        new Date().toISOString();

      // Source: Google News uses <source url="..">Name</source>
      const src = item.source;
      const sourceName =
        feed.sourceName ??
        (typeof src === "string" ? src : src?.["#text"] ?? src?.["@_url"]) ??
        feed.name;

      // image: media:content / media:thumbnail / enclosure
      let image: string | undefined;
      const media = item["media:content"] ?? item["media:thumbnail"];
      const mediaArr = asArray(media);
      for (const m of mediaArr) {
        const u = typeof m === "string" ? m : m?.["@_url"];
        if (u && /^https?:\/\//i.test(u)) { image = u; break; }
      }
      if (!image && item.enclosure?.["@_url"]) {
        const u = String(item.enclosure["@_url"]);
        if (/\.(jpe?g|png|webp|gif)/i.test(u)) image = u;
      }

      const categories = categorize(title, summary);
      if (feed.region === "india" && !categories.includes("India")) categories.push("India");

      out.push({
        id: url,
        title: title.slice(0, 300),
        summary,
        source: String(sourceName).slice(0, 120),
        url,
        image,
        publishedAt,
        region: feed.region as InsightRegion,
        categories,
      });
    }
    return out;
  } catch {
    return [];
  }
}

export async function fetchAllFeeds(): Promise<{ articles: InsightArticle[]; failures: string[] }> {
  const results = await Promise.allSettled(FEEDS.map((f) => fetchFeedArticles(f)));
  const articles: InsightArticle[] = [];
  const failures: string[] = [];
  results.forEach((r, i) => {
    if (r.status === "fulfilled") {
      if (r.value.length === 0) failures.push(FEEDS[i].name);
      articles.push(...r.value);
    } else {
      failures.push(FEEDS[i].name);
    }
  });
  return { articles, failures };
}

/** Dedupe by canonical URL, sort newest first, prune older than retention. */
export function normalizeArticles(
  incoming: InsightArticle[],
  existing: InsightArticle[] = []
): InsightArticle[] {
  const byId = new Map<string, InsightArticle>();
  for (const a of [...existing, ...incoming]) {
    const prev = byId.get(a.id);
    if (!prev || new Date(a.publishedAt) > new Date(prev.publishedAt)) {
      byId.set(a.id, a);
    }
  }
  const cutoff = Date.now() - RETENTION_DAYS * 24 * 3600 * 1000;
  return [...byId.values()]
    .filter((a) => new Date(a.publishedAt).getTime() >= cutoff || new Date(a.publishedAt).getTime() > cutoff - 86400000)
    .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
    .slice(0, 400);
}
