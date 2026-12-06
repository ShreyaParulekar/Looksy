import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import type {
  InsightsArticleRow,
  InsightsMeta,
  InsightArticle,
  PublishedArticle,
} from "./types";

const supabaseUrl = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const useSupabase = Boolean(supabaseUrl && serviceRoleKey);
// File cache is a LOCAL DEVELOPMENT fallback only — never production storage.
const fileCacheAllowed =
  process.env.NODE_ENV !== "production" ||
  process.env.INSIGHTS_FILE_CACHE === "1" ||
  process.env.INSIGHTS_FILE_CACHE === "true";
const useFileCache = !useSupabase && fileCacheAllowed;

export const insightsConfigured = useSupabase || useFileCache;
export const insightsBackend: "supabase" | "file" | "none" = useSupabase
  ? "supabase"
  : useFileCache
    ? "file"
    : "none";

let _client: SupabaseClient | null = null;
function db(): SupabaseClient {
  if (!_client) {
    _client = createClient(supabaseUrl as string, serviceRoleKey as string, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return _client;
}

const FILE = path.join(process.cwd(), "data", "insights.json");

interface FileStore {
  articles: InsightArticle[];
  meta: InsightsMeta;
}

async function readFileStore(): Promise<FileStore> {
  try {
    const raw = await readFile(FILE, "utf8");
    const parsed = JSON.parse(raw) as FileStore;
    return { articles: parsed.articles ?? [], meta: parsed.meta ?? {} };
  } catch {
    return { articles: [], meta: {} };
  }
}

async function writeFileStore(store: FileStore): Promise<void> {
  await mkdir(path.dirname(FILE), { recursive: true });
  await writeFile(FILE, JSON.stringify(store), "utf8");
}

export async function listArticles(
  region?: string,
  category?: string
): Promise<InsightArticle[]> {
  if (!insightsConfigured) return [];

  if (useSupabase) {
    let q = db()
      .from("insights_articles")
      .select("id,title,summary,source,url,image,published_at,region,categories")
      .order("published_at", { ascending: false })
      .limit(300);
    if (region === "india" || region === "global") q = q.eq("region", region);
    if (category) q = q.contains("categories", [category]);
    const { data, error } = await q;
    if (error) throw new Error(`Supabase query failed: ${error.message}`);
    return (data ?? []).map((r) => ({
      id: r.id,
      title: r.title,
      summary: r.summary ?? "",
      source: r.source ?? "",
      url: r.url,
      image: r.image ?? undefined,
      publishedAt: r.published_at,
      region: r.region as InsightArticle["region"],
      categories: (r.categories as InsightArticle["categories"]) ?? [],
    }));
  }

  const { articles } = await readFileStore();
  return articles.filter(
    (a) =>
      (!region || a.region === region) &&
      (!category || a.categories.includes(category as InsightArticle["categories"][number]))
  );
}

export async function getMeta(): Promise<InsightsMeta> {
  if (!insightsConfigured) return {};
  if (useSupabase) {
    const { data, error } = await db()
      .from("insights_meta")
      .select("value")
      .eq("key", "state")
      .maybeSingle();
    if (error) return {};
    return (data?.value as InsightsMeta) ?? {};
  }
  const { meta } = await readFileStore();
  return meta;
}

export async function saveArticles(articles: InsightArticle[]): Promise<void> {
  if (!insightsConfigured) return;
  if (useSupabase) {
    if (articles.length) {
      const rows = articles.map((a) => ({
        id: a.id,
        title: a.title,
        summary: a.summary,
        source: a.source,
        url: a.url,
        image: a.image ?? null,
        published_at: a.publishedAt,
        region: a.region,
        categories: a.categories,
        fetched_at: new Date().toISOString(),
      }));
      const { error } = await db()
        .from("insights_articles")
        .upsert(rows, { onConflict: "id" });
      if (error) throw new Error(`Supabase upsert failed: ${error.message}`);
    }
    // No automatic deletion here: approved articles are never pruned by age,
    // candidates are retained for editorial review, rejected cleanup is
    // handled explicitly by cleanupRejected().
    return;
  }
  const store = await readFileStore();
  store.articles = articles;
  await writeFileStore(store);
}

export async function saveAll(articles: InsightArticle[], meta: InsightsMeta): Promise<void> {
  if (useSupabase) {
    await saveArticles(articles);
    const { error } = await db()
      .from("insights_meta")
      .upsert({ key: "state", value: meta as never, updated_at: new Date().toISOString() }, { onConflict: "key" });
    if (error) throw new Error(`Supabase meta upsert failed: ${error.message}`);
    return;
  }
  const store = await readFileStore();
  store.articles = articles;
  store.meta = meta;
  await writeFileStore(store);
}

export async function updateMeta(patch: Partial<InsightsMeta>): Promise<void> {
  if (!insightsConfigured) return;
  const meta = { ...(await getMeta()), ...patch };
  if (useSupabase) {
    const { error } = await db()
      .from("insights_meta")
      .upsert({ key: "state", value: meta as never, updated_at: new Date().toISOString() }, { onConflict: "key" });
    if (error) throw new Error(`Supabase meta upsert failed: ${error.message}`);
    return;
  }
  const store = await readFileStore();
  store.meta = meta;
  await writeFileStore(store);
}

export interface RefreshRunRecord {
  ok: boolean;
  fetched: number;
  total: number;
  failures: string[];
  error?: string;
  detail?: Record<string, unknown>;
}

/** Record one refresh attempt in insights_refresh_runs (Supabase only, non-fatal). */
export async function logRefreshRun(run: RefreshRunRecord): Promise<void> {
  if (!useSupabase) return;
  try {
    const { error } = await db().from("insights_refresh_runs").insert({
      ok: run.ok,
      fetched: run.fetched,
      total: run.total,
      failures: run.failures,
      error: run.error ?? null,
      detail: run.detail ?? null,
    });
    if (error) console.error("insights refresh log failed:", error.message);
  } catch {
    // audit logging must never break a refresh
  }
}

// ---------------------------------------------------------------------------
// Editorial pipeline (approved articles are the only public dataset)
// ---------------------------------------------------------------------------

const PUBLISHED_SELECT =
  "id,slug,status,kind,category,title,subtitle,excerpt,summary,source,url," +
  "canonical_url,image,image_alt,image_caption,image_credit,image_source," +
  "published_at,updated_at,approved_at,read_minutes,author,tags,body," +
  '"references",region,categories';

const IMAGE_FALLBACK = "/assets/images/6sxXKL2mZtEUcXyAROQj9KvZkqg.png";

function excerptOf(text: string | null | undefined, max = 260): string {
  const t = (text ?? "").replace(/\s+/g, " ").trim();
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
}

/** Map a Supabase row to the normalized shape the HTML renderer consumes. */
export function rowToPublished(r: InsightsArticleRow): PublishedArticle {
  const excerpt = excerptOf(r.excerpt ?? r.summary);
  const subtitle = r.subtitle ?? excerpt;
  const refs =
    r.references && r.references.length
      ? r.references
      : [{ label: r.source || r.url, url: r.url }];
  return {
    slug: r.slug as string,
    title: r.title,
    subtitle,
    excerpt,
    category: r.category ?? "Cybersecurity News & Vulnerabilities",
    kind: r.kind ?? "news",
    publishedAt: r.published_at,
    updatedAt: r.updated_at ?? undefined,
    readMinutes: r.read_minutes ?? 4,
    author: r.author ?? r.source ?? "LOOKSY",
    image: {
      src: r.image || IMAGE_FALLBACK,
      alt: r.image_alt || r.title,
      caption: r.image_caption ?? undefined,
      credit: r.image_credit ?? undefined,
      generated: !r.image,
    },
    tags: r.tags ?? [],
    body: r.body ?? [],
    references: refs,
  };
}

/** Latest approved articles — the only publicly visible set (max 30). */
export async function listPublishedArticles(limit = 30): Promise<PublishedArticle[]> {
  if (!useSupabase) return [];
  const { data, error } = await db()
    .from("insights_articles")
    .select(PUBLISHED_SELECT)
    .eq("status", "approved")
    .order("published_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Supabase published query failed: ${error.message}`);
  return ((data ?? []) as unknown as InsightsArticleRow[]).map(rowToPublished);
}

/** Single approved article by LOOKSY slug. */
export async function getPublishedBySlug(slug: string): Promise<PublishedArticle | null> {
  if (!useSupabase) return null;
  const { data, error } = await db()
    .from("insights_articles")
    .select(PUBLISHED_SELECT)
    .eq("status", "approved")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error(`Supabase slug query failed: ${error.message}`);
  return data ? rowToPublished(data as unknown as InsightsArticleRow) : null;
}

/** Dedupe keys for all stored articles (any status). */
export async function listDedupeKeys(): Promise<
  { id: string; slug: string | null; canonical_url: string | null; title: string; status: string }[]
> {
  if (!useSupabase) return [];
  const rows: { id: string; slug: string | null; canonical_url: string | null; title: string; status: string }[] = [];
  const page = 1000;
  for (let from = 0; ; from += page) {
    const { data, error } = await db()
      .from("insights_articles")
      .select("id,slug,canonical_url,title,status")
      .range(from, from + page - 1);
    if (error) throw new Error(`Supabase dedupe query failed: ${error.message}`);
    rows.push(...(data ?? []));
    if (!data || data.length < page) break;
  }
  return rows;
}

export interface CandidateRow {
  id: string;
  slug: string;
  status: "candidate";
  kind: "news";
  category: string;
  title: string;
  subtitle: string | null;
  excerpt: string | null;
  summary: string;
  source: string;
  url: string;
  canonical_url: string;
  image: string | null;
  image_alt: string | null;
  image_credit: string | null;
  image_source: string | null;
  published_at: string;
  read_minutes: number;
  author: string | null;
  tags: string[];
  region: "india" | "global";
  categories: string[];
  fetched_at: string;
}

/**
 * Insert new candidates only — ON CONFLICT DO NOTHING so existing rows
 * (including approved articles) are never overwritten by the feed.
 */
export async function upsertCandidates(rows: CandidateRow[]): Promise<number> {
  if (!useSupabase || rows.length === 0) return 0;
  const { data, error } = await db()
    .from("insights_articles")
    .upsert(rows, { onConflict: "id", ignoreDuplicates: true })
    .select("id");
  if (error) throw new Error(`Supabase candidate upsert failed: ${error.message}`);
  return data?.length ?? 0;
}

/** Delete rejected articles older than the retention window (90 days). */
export async function cleanupRejected(days = 90): Promise<number> {
  if (!useSupabase) return 0;
  const cutoff = new Date(Date.now() - days * 24 * 3600 * 1000).toISOString();
  const { data, error } = await db()
    .from("insights_articles")
    .delete()
    .eq("status", "rejected")
    .lt("fetched_at", cutoff)
    .select("id");
  if (error) {
    console.error("insights rejected cleanup failed:", error.message);
    return 0;
  }
  return data?.length ?? 0;
}
