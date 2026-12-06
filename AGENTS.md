# LOOKSY

Digital safety site. Next.js 15 (App Router) serving the Uncage/Framer HTML
export as static pages, plus server-side API routes.

## Routes

- `/` → `public/index.html` (Home — do not redesign)
- `/about` → `public/about.html` (About — do not redesign)
- `/threat-scanner` → `public/threat-scanner.html` + `public/scanner-app.js`
- `/security-insights` → dynamic route handler `app/security-insights/route.ts`
  (renders latest 30 approved articles into the Framer shell)
- `/security-insights/[slug]` → `app/security-insights/[slug]/route.ts`
  (one approved article per slug)
- `/emergency-guide` → `public/emergency-guide.html` + `public/guides-data.js`
  + `public/emergency-app.js` (Emergency Response Centre: 12 cyber incident
  guides + standalone Women's Safety hub in `window.WS_DATA`; the FlexCarousel
  bundle `public/assets/js/emergency-carousel.*` is self-contained — do not
  modify it; carousel↔guide sync uses the `looksy:scenario` event, indices
  0–6 only)

Rewrites live in `next.config.ts`. Clean internal links only (`/about`, not
`./about.html`).

### Security Insights rendering

Article pages are server-rendered HTML route handlers, NOT React pages and
NOT static files. `lib/insights/render.ts` reads `public/about.html`, keeps
the head + the `<div id="overlay">` nav/footer tail byte-identical to
Home/About, strips the Framer JS runtime (it would wipe injected content),
and injects editorial markup between them. Article data comes live from
Supabase (`status='approved'`, newest 30). The old generated static files
(`public/security-insights.html`, `public/security-insights/*.html`) are
kept for rollback — do not delete until the dynamic version is signed off.
`outputFileTracingIncludes` in `next.config.ts` ships `about.html` inside
the function bundle.

Layout notes (verified against `/about` in headless Chrome):

- `.si-page` must stay `width:100%` — `.framer-VqtiJ` is a centered flex
  column, so an auto-width page shrink-wraps into a "boxed" look.
- `.si-wrap` uses the About measure: `max-width:1440px` + `padding:0 40px`
  (20px under 810px) = 1360px content column.
- `.si-page` background is `var(--token-89c923f3-…)` = rgb(231,232,233),
  the same light-grey canvas About's sections use — do not revert to #fff.
  `.si-section--soft` is the white band; cards are warm ivory #F8F7F4 with
  hairline borders, charcoal #171717 titles and signature red #FF2D16 accents.
- The stripped runtime never runs the footer's `em-srise`/`em-scard`
  scroll-reveal transforms — `render.ts` force-resets them or the LOOKSY
  masthead stays translated ~100px down, gets clipped by `overflow:clip`,
  and the copyright bar overlaps it.
- The shell's `./assets/...` URLs are relative — `render.ts` rewrites them
  root-absolute (`absolutizeAssets`) because article pages live one level
  deeper (`/security-insights/<slug>`) and relative refs 404 there.
- The shell only SSRs Desktop nav/footer variants. Under 810px `render.ts`
  CSS replicates the Framer Phone variant (stacked footer columns, 72px bar)
  and `NAV_SCRIPT` injects the hamburger + drawer markup (same Framer
  classes as the hydrated About nav) since those nodes don't exist in SSR.

## Editorial pipeline (single source of truth: Supabase)

Weekly cron `GET /api/insights/refresh` (Mon 00:00 UTC = 05:30 IST,
`vercel.json`) → `lib/insights/refresh.ts`:

1. `ingest.ts` fetches 6 RSS feeds (3 Google News queries + THN,
   BleepingComputer, SecurityWeek).
2. `feeds.ts` relevance gate (`isEditoriallyRelevant`) + maps items onto the
   7 editorial categories (`EDITORIAL_CATEGORIES` in `types.ts`).
3. `candidates.ts` dedupes (URL/canonical/title-similarity, incl. within-run),
   generates slugs, enriches non-Google-News items with og:image. Google News
   links can't be resolved server-side (JS decode) — they keep the GN URL.
4. `store.ts` `upsertCandidates` inserts `status='candidate'` rows only
   (ON CONFLICT DO NOTHING — approved rows are never touched).
5. `cleanupRejected` deletes `status='rejected'` rows older than 90 days.
   Approved articles are never auto-deleted; candidates are never auto-deleted.

Human approval = set `status='approved'` (+ optional `approved_at`,
`reviewed_at`, image fields) in the Supabase Dashboard. Only approved rows
are publicly visible (RLS policy `status='approved'` + queries filter).

### Key tables

- `insights_articles` — full article rows. `id` = canonical/publisher URL
  (feed) or `/security-insights/<slug>` (curated); `slug` = unique route slug;
  `url` = original publisher URL; `status` candidate|approved|rejected;
  `body`/`references` jsonb hold full content; `image*` metadata columns.
- `insights_meta` — refresh state (service-role only).
- `insights_refresh_runs` — run log incl. `detail` jsonb stats.

Migrations: `supabase/migrations/0003_insights_editorial.sql`,
`0004_insights_article_meta.sql`. Apply with
`npx supabase db query --linked --yes --file supabase/migrations/<file>.sql`
(read-only checks: add `--read-only`).

### Scripts

- `scripts/backup-insights.mjs` — dump all insights tables to `backups/`
  (`node --env-file=.env.local scripts/backup-insights.mjs`)
- `scripts/migrate-curated-to-supabase.mjs` — idempotent upsert of the 30
  curated articles from `content/insights/articles*.mjs` as approved rows
- `scripts/build-insights.mjs` (`npm run build:insights`) — legacy static
  generator, kept for rollback reference only

## API routes (all POST unless noted, rate-limited via `lib/rate-limit.ts`)

- `POST /api/scan/url` — VirusTotal v3 (`lib/virustotal.ts`), cached in
  Supabase `url_reputation_cache` (24h TTL, `lib/scan-cache.ts`)
- `POST /api/scan/email` — heuristic phishing analysis (no external calls)
- `POST /api/scan/receipt` — suspicious-indicator analysis of OCR text
- `POST /api/scan/file` — SHA-256 hash lookup against VirusTotal first;
  multipart upload requires `consent=yes` and re-verifies the hash before
  submitting to VT (`lib/virustotal.ts` `lookupFileHash`/`uploadAndScanFile`)
- `GET /api/insights/articles` — approved articles JSON feed
- `GET /api/insights/refresh` — weekly refresh (requires
  `Authorization: Bearer $CRON_SECRET`)

Client-side: receipt OCR via
`tesseract.js` fully self-hosted under `public/assets/tesseract-core/` and
`public/assets/tessdata/` (paths set in `public/scanner-app.js`).

## Env (`.env.local`, gitignored)

`VIRUSTOTAL_API_KEY`, `SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_URL`,
`SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`, `INSIGHTS_FILE_CACHE`.
Server-only keys never reach client code. The VirusTotal free public API
is licensed for non-commercial use only — LOOKSY must stay a
personal/hobby project while it depends on it.

## Verify

- `npm run build` — must pass clean
- `npm run dev` then check `/`, `/about`, `/threat-scanner`,
  `/security-insights`, `/security-insights/<slug>`, `/emergency-guide`,
  `/api/insights/articles`
- `.next` is shared by every `next dev`/`next build` in this folder: never
  run two dev servers at once (a stray `npm run dev` on :3000 will corrupt
  the :3002 server's manifests — EBUSY/500s), and `npm run build` while dev
  is live breaks dev routes until `.next` is wiped and dev is restarted.
- `vercel.json` schedules the insights refresh weekly Mon 00:00 UTC
  (05:30 IST). Vercel Cron only fires on a deployed project with
  `CRON_SECRET` set — verify via `insights_refresh_runs` rows, not config.
- Regression tests: `node scripts/test-emergency-app.js`,
  `scripts/test-emergency-guide.js`, `scripts/test-insights-page.js`,
  `scripts/test-threat-scanner.js` (need dev server on :3002).
- `scripts/test-about.js` — About page regression test (needs dev server).
- About page "Security Insights" section: the legacy Framer "Case studies"
  component was surgically removed from the page bundle
  `public/assets/js/DG-F0lIhzMtKNxQFloHGW6VDV_h2RrLWn9WWAc6TsuM.Sf4ps0YB-32ca3a6f.js`
  (+ `.mjs` twin) — all 3 breakpoint variant trees — because Framer hydration
  re-renders it from JS and wipes any DOM patch. If assets are ever
  re-exported from Framer the patch is lost and must be re-applied
  (`scripts/patch-bundle.js`, `scripts/patch-bundle2.js`). The replacement
  `.ab-si` editorial section is injected by the tail script in `about.html`
  (same MutationObserver re-injection pattern as `.ab-core`) and fetches
  `/api/insights/articles` client-side.
