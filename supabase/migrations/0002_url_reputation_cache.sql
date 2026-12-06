-- LOOKSY URL reputation cache (VirusTotal scan results)
-- Additive only. Written/read exclusively by server-side API routes via the
-- service role. No anon/authenticated policies: the table is never exposed
-- to the browser.

create table if not exists public.url_reputation_cache (
  url_hash text primary key,            -- sha256 of normalized URL
  stats jsonb not null,                 -- {malicious,suspicious,harmless,undetected,totalEngines}
  severity text not null default 'unknown',
  categories text[] not null default '{}',
  created_at timestamptz not null default now()
);

create index if not exists url_reputation_cache_created_idx
  on public.url_reputation_cache (created_at desc);

alter table public.url_reputation_cache enable row level security;
-- No policies: service-role only (bypasses RLS). anon/authenticated get nothing.
