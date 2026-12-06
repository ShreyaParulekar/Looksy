-- LOOKSY Security Insights editorial pipeline (additive only)
-- Adds approval state + full-article fields to insights_articles.
-- Existing rows default to status='candidate'; no data is modified or deleted.
-- `url` keeps its meaning: the original publisher URL.
-- `slug` is the unique LOOKSY route slug for /security-insights/<slug>.

alter table public.insights_articles
  add column if not exists slug text,
  add column if not exists status text not null default 'candidate'
    check (status in ('candidate','approved','rejected')),
  add column if not exists kind text not null default 'news',
  add column if not exists category text,
  add column if not exists subtitle text,
  add column if not exists excerpt text,
  add column if not exists read_minutes integer,
  add column if not exists author text,
  add column if not exists tags text[],
  add column if not exists body jsonb,
  add column if not exists "references" jsonb,
  add column if not exists canonical_url text,
  add column if not exists image_alt text,
  add column if not exists image_credit text,
  add column if not exists image_source text,
  add column if not exists reviewed_at timestamptz,
  add column if not exists approved_at timestamptz;

create unique index if not exists insights_articles_slug_key
  on public.insights_articles (slug) where slug is not null;

create index if not exists insights_articles_approved_idx
  on public.insights_articles (status, published_at desc);

create index if not exists insights_articles_canonical_idx
  on public.insights_articles (canonical_url) where canonical_url is not null;

-- run-log detail for candidates/duplicates/images counts
alter table public.insights_refresh_runs
  add column if not exists detail jsonb;

-- tighten public read to approved articles only (policy change, no data change)
drop policy if exists "public read insights articles" on public.insights_articles;
create policy "public read approved insights articles"
  on public.insights_articles for select
  using (status = 'approved');
