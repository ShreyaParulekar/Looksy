import { fetchAllFeeds } from "./ingest";
import { buildCandidates } from "./candidates";
import {
  cleanupRejected,
  getMeta,
  insightsConfigured,
  listDedupeKeys,
  listPublishedArticles,
  logRefreshRun,
  updateMeta,
  upsertCandidates,
} from "./store";
import {
  REJECTED_RETENTION_DAYS,
  SCHEDULE_UTC_DAY,
  SCHEDULE_UTC_HOUR,
  SCHEDULE_UTC_MINUTE,
} from "./feeds";
import { EDITORIAL_CATEGORIES, type InsightsMeta } from "./types";

/** Next Monday 00:00 UTC (= 05:30 IST) strictly after `from`. */
export function nextRefreshAt(from: Date = new Date()): Date {
  const d = new Date(from.getTime());
  d.setUTCHours(SCHEDULE_UTC_HOUR, SCHEDULE_UTC_MINUTE, 0, 0);
  const daysUntilMonday = (SCHEDULE_UTC_DAY - d.getUTCDay() + 7) % 7 || 7;
  d.setUTCDate(d.getUTCDate() + daysUntilMonday);
  return d;
}

async function safeMeta(patch: Parameters<typeof updateMeta>[0]) {
  try {
    await updateMeta(patch);
  } catch {
    // meta writes must never fail a refresh
  }
}

async function finish(result: RefreshResult): Promise<RefreshResult> {
  await logRefreshRun(result);
  return result;
}

export interface RefreshResult {
  ok: boolean;
  fetched: number;
  total: number;
  failures: string[];
  error?: string;
  detail?: Record<string, unknown>;
}

/**
 * Weekly discovery refresh: fetch feeds → relevance gate → dedupe →
 * canonical URL + image enrichment → insert as candidates ONLY.
 * Nothing is auto-published; approved articles are never modified.
 */
export async function runRefresh(): Promise<RefreshResult> {
  const attemptAt = new Date().toISOString();
  const nextAt = nextRefreshAt().toISOString();

  if (!insightsConfigured) {
    await safeMeta({
      lastAttemptAt: attemptAt,
      lastError: "Insights storage is not configured (Supabase credentials missing).",
      nextRefreshAt: nextAt,
    });
    return finish({ ok: false, fetched: 0, total: 0, failures: [], error: "not_configured" });
  }

  try {
    const [{ articles: incoming, failures }, existing] = await Promise.all([
      fetchAllFeeds(),
      listDedupeKeys(),
    ]);

    if (incoming.length === 0) {
      const msg = `All feeds failed or returned no articles (${failures.join(", ") || "unknown"})`;
      await safeMeta({
        lastAttemptAt: attemptAt,
        lastError: msg,
        nextRefreshAt: nextAt,
      });
      return finish({ ok: false, fetched: 0, total: 0, failures, error: msg });
    }

    const { rows, stats } = await buildCandidates(incoming, existing);
    const inserted = await upsertCandidates(rows);
    const rejectedCleaned = await cleanupRejected(REJECTED_RETENTION_DAYS).catch(() => 0);

    const approvedCount = existing.filter((e) => e.status === "approved").length;
    const candidateCount =
      existing.filter((e) => e.status === "candidate").length + inserted;

    const meta: InsightsMeta = {
      lastSuccessAt: new Date().toISOString(),
      lastAttemptAt: attemptAt,
      lastError: failures.length ? `Partial refresh: ${failures.join(", ")} returned no items` : undefined,
      nextRefreshAt: nextAt,
    };
    await safeMeta(meta);

    const detail = {
      ...stats,
      inserted,
      approved: approvedCount,
      candidates_total: candidateCount,
      rejected_cleaned: rejectedCleaned,
    };
    return finish({
      ok: true,
      fetched: incoming.length,
      total: approvedCount + candidateCount,
      failures,
      detail,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown refresh error";
    await safeMeta({
      lastAttemptAt: attemptAt,
      lastError: msg,
      nextRefreshAt: nextAt,
    });
    return finish({ ok: false, fetched: 0, total: 0, failures: [], error: msg });
  }
}

/** Public feed state: approved articles only. */
export async function getFeedState() {
  const [articles, meta] = await Promise.all([listPublishedArticles(30), getMeta()]);
  return {
    configured: insightsConfigured,
    articles: articles.map((a) => ({
      slug: a.slug,
      title: a.title,
      excerpt: a.excerpt,
      category: a.category,
      image: a.image.src,
      publishedAt: a.publishedAt,
      url: `/security-insights/${a.slug}`,
    })),
    meta,
    categories: [...EDITORIAL_CATEGORIES],
  };
}
