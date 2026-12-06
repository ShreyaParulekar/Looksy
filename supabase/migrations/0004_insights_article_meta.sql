-- LOOKSY insights: article-level updated_at + image caption (additive only)
alter table public.insights_articles
  add column if not exists updated_at timestamptz,
  add column if not exists image_caption text;
