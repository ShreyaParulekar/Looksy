// Migrate the 30 curated Security Insights articles into Supabase as
// approved/published rows. Idempotent: upserts on insights_articles.id.
// Usage: node --env-file=.env.local scripts/migrate-curated-to-supabase.mjs
import { createClient } from "@supabase/supabase-js";
import { ARTICLES } from "../content/insights/articles.mjs";

const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false } });

const rows = ARTICLES.map((a) => ({
  id: `/security-insights/${a.slug}`,
  slug: a.slug,
  status: "approved",
  kind: a.kind ?? "guide",
  category: a.category,
  title: a.title,
  subtitle: a.subtitle ?? null,
  excerpt: a.excerpt ?? null,
  summary: a.excerpt ?? "",
  source: a.author ?? "LOOKSY",
  url: `/security-insights/${a.slug}`,
  canonical_url: `/security-insights/${a.slug}`,
  image: a.image?.src ?? null,
  image_alt: a.image?.alt ?? null,
  image_caption: a.image?.caption ?? null,
  image_credit: a.image?.credit ?? null,
  image_source: "curated",
  published_at: a.publishedAt,
  updated_at: a.updatedAt ?? null,
  approved_at: new Date().toISOString(),
  read_minutes: a.readMinutes ?? null,
  author: a.author ?? null,
  tags: a.tags ?? [],
  body: a.body ?? [],
  references: a.references ?? [],
  region: (a.tags ?? []).includes("India") ? "india" : "global",
  categories: [a.category],
  fetched_at: new Date().toISOString(),
}));

// Pre-flight: slug uniqueness inside the batch
const slugs = rows.map((r) => r.slug);
if (new Set(slugs).size !== slugs.length) {
  console.error("Duplicate slugs inside curated set — aborting");
  process.exit(1);
}

// Pre-flight: no slug collisions with existing non-curated rows
const { data: existing, error: exErr } = await db
  .from("insights_articles")
  .select("slug,id")
  .in("slug", slugs);
if (exErr) {
  console.error("Collision check failed:", exErr.message);
  process.exit(1);
}
const curatedIds = new Set(rows.map((r) => r.id));
const conflicts = (existing ?? []).filter((r) => !curatedIds.has(r.id));
if (conflicts.length) {
  console.error("Slug collisions with existing rows:", conflicts);
  process.exit(1);
}

const { error } = await db
  .from("insights_articles")
  .upsert(rows, { onConflict: "id" });
if (error) {
  console.error("Upsert failed:", error.message);
  process.exit(1);
}
console.log(`Upserted ${rows.length} curated articles as approved.`);
