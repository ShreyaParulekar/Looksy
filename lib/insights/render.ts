import { readFileSync } from "fs";
import path from "path";
import { EDITORIAL_CATEGORIES, type ArticleBodyBlock, type PublishedArticle } from "./types";

// ---------------------------------------------------------------------------
// Server-side renderer: injects Security Insights content into the real
// Framer page shell (public/about.html) so nav/footer/fonts/tokens are the
// exact same markup Home/About use. The Framer JS runtime is stripped —
// nav/footer are pure SSR markup and the runtime would wipe injected content.
// ---------------------------------------------------------------------------

// The shell's asset URLs are relative ("./assets/...") — fine on /about but
// they resolve under /security-insights/<slug> on article pages and 404.
// Rewrite them root-absolute once, when the shell is read.
const absolutizeAssets = (html: string): string =>
  html
    .replace(/(href|src|srcset)="\.\/assets\//g, '$1="/assets/')
    .replace(/(href|src|srcset)="assets\//g, '$1="/assets/')
    .replace(/url\(\s*\.\/assets\//g, "url(/assets/")
    .replace(/url\(\s*assets\//g, "url(/assets/");

let shellCache: { head: string; tail: string } | null = null;

function shell(): { head: string; tail: string } {
  if (shellCache) return shellCache;
  const html = readFileSync(path.join(process.cwd(), "public", "about.html"), "utf8");
  const rootIdx = html.indexOf('data-framer-root=""');
  if (rootIdx === -1) throw new Error("framer-root marker not found in shell");
  const rootTagEnd = html.indexOf(">", rootIdx) + 1;
  const tailIdx = html.indexOf('<div id="overlay"></div>');
  if (tailIdx === -1) throw new Error("overlay marker not found in shell");
  shellCache = {
    head: absolutizeAssets(html.slice(0, rootTagEnd)),
    tail: absolutizeAssets(html.slice(tailIdx)),
  };
  return shellCache;
}

const stripRuntime = (html: string): string =>
  html
    .replace(/<link rel="modulepreload"[^>]*>/g, "")
    .replace(/<script[^>]*data-framer-bundle="main"[^>]*>\s*<\/script>/g, "")
    .replace(/<script data-uncage-runtime="">[\s\S]*?<\/script>/g, "");

// --- helpers ---------------------------------------------------------------

const esc = (s: unknown): string =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const fmtDate = (iso: string): string => {
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00Z` : iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
};

const byNewest = (a: PublishedArticle, b: PublishedArticle) =>
  a.publishedAt < b.publishedAt ? 1 : a.publishedAt > b.publishedAt ? -1 : 0;

// The next scheduled feed refresh is computed from the actual cron entry in
// vercel.json ("/api/insights/refresh") — never a hardcoded weekday.
interface CronSpec {
  minute: number[];
  hour: number[];
  dom: number[] | null;
  month: number[] | null;
  dow: number[] | null;
}

/** Parse one cron field (wildcard, step, range, list, single ints). Returns
    null for the wildcard and a sorted list otherwise. */
function cronField(field: string, min: number, max: number): number[] | null {
  if (field === "*") return null;
  const out = new Set<number>();
  for (const part of field.split(",")) {
    const step = part.match(/^\*\/(\d+)$/);
    if (step) {
      const st = Math.max(1, parseInt(step[1], 10));
      for (let v = min; v <= max; v += st) out.add(v);
      continue;
    }
    const range = part.match(/^(\d+)-(\d+)$/);
    if (range) {
      for (let v = +range[1]; v <= +range[2]; v++) out.add(v);
      continue;
    }
    const n = parseInt(part, 10);
    if (!isNaN(n)) out.add(n);
  }
  return [...out].sort((a, b) => a - b);
}

let cronCache: CronSpec | null | undefined;
function refreshCron(): CronSpec | null {
  if (cronCache !== undefined) return cronCache;
  try {
    const v = JSON.parse(readFileSync(path.join(process.cwd(), "vercel.json"), "utf8"));
    const entry = (v.crons ?? []).find((c: { path?: string }) => c.path === "/api/insights/refresh");
    const f = String(entry?.schedule ?? "").trim().split(/\s+/);
    if (f.length !== 5) { cronCache = null; return null; }
    cronCache = {
      minute: cronField(f[0], 0, 59) ?? [],
      hour: cronField(f[1], 0, 23) ?? [],
      dom: cronField(f[2], 1, 31),
      month: cronField(f[3], 1, 12),
      dow: cronField(f[4], 0, 7)?.map((d) => (d === 7 ? 0 : d)) ?? null,
    };
    return cronCache;
  } catch {
    cronCache = null;
    return null;
  }
}

/** Next cron fire time in UTC, or null when the schedule can't be parsed. */
function nextRefreshAt(): Date | null {
  const c = refreshCron();
  if (!c || !c.minute.length || !c.hour.length) return null;
  const now = Date.now();
  const today = new Date(now);
  const start = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  for (let d = 0; d < 370 * 6; d++) {
    const day = new Date(start + d * 86400000);
    if (c.dom && !c.dom.includes(day.getUTCDate())) continue;
    if (c.month && !c.month.includes(day.getUTCMonth() + 1)) continue;
    if (c.dow) {
      const dow = day.getUTCDay();
      if (!c.dow.includes(dow) && !(dow === 0 && c.dow.includes(7))) continue;
    }
    for (const h of c.hour) {
      for (const m of c.minute) {
        const t = Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), h, m);
        if (t > now) return new Date(t);
      }
    }
  }
  return null;
}

function nextUpdateLabel(): { text: string; iso: string | null } {
  const next = nextRefreshAt();
  if (!next) return { text: "", iso: null };
  const day = next.toLocaleDateString("en-US", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  const hh = String(next.getUTCHours()).padStart(2, "0");
  const mm = String(next.getUTCMinutes()).padStart(2, "0");
  return { text: `${day} · ${hh}:${mm} UTC`, iso: next.toISOString() };
}

// Topic-specific fallback art for articles with no usable cover image —
// dark LOOKSY visuals with red accents, one per editorial category.
const FALLBACK_BY_CATEGORY: Record<string, string> = {
  "Phishing & Scams": "/assets/insights/fallback-phishing.svg",
  "QR Code Scams": "/assets/insights/fallback-qr-scams.svg",
  "Malware & Ransomware": "/assets/insights/fallback-ransomware.svg",
  "Data Breaches": "/assets/insights/fallback-data-breach.svg",
  "Privacy & Identity Theft": "/assets/insights/fallback-privacy.svg",
  "Cybersecurity News & Vulnerabilities": "/assets/insights/fallback-news.svg",
  "Online Safety Guides": "/assets/insights/fallback-guide.svg",
};
const GENERIC_FALLBACK = "/assets/insights/fallback-news.svg";

function fallbackFor(a: PublishedArticle): string {
  return FALLBACK_BY_CATEGORY[a.category] ?? GENERIC_FALLBACK;
}

/** Resolve the cover image: publisher/curated image when present, otherwise
    the article's topic-specific generated fallback. `fb` is the onerror
    safety net so a broken remote URL degrades to the same fallback. */
function imgFor(a: PublishedArticle): { src: string; fb: string } {
  const fb = fallbackFor(a);
  const src = a.image.generated || !a.image.src ? fb : a.image.src;
  return { src, fb };
}

function imgTag(a: PublishedArticle, eager = false): string {
  const { src, fb } = imgFor(a);
  return `<img src="${esc(src)}" alt="${esc(a.image.alt)}" ${eager ? "" : 'loading="lazy" '}referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='${fb}'">`;
}

// --- supplementary CSS (LOOKSY tokens, light editorial theme) ---------------

const SI_CSS = `
<style id="si-styles">
.si-page{width:100%;background:var(--token-89c923f3-4ffe-4ff9-a99b-9a66665dd61e);color:var(--token-5f1762ee-12cd-4d45-940c-c0934aa1437f);font-family:"Geist","Geist Placeholder",sans-serif;-webkit-font-smoothing:antialiased}
.si-wrap{max-width:1440px;margin:0 auto;padding:0 40px;box-sizing:border-box}
.si-section{padding:64px 0}
.si-section--soft{background:#fff}
.si-kicker{font-family:"Geist Mono","Geist Mono Placeholder",monospace;font-size:12px;font-weight:500;letter-spacing:.22em;text-transform:uppercase;color:var(--token-fe0b9368-fb29-4524-8f52-8222de5b9cd9);display:flex;align-items:center;gap:14px;margin-bottom:20px}
.si-kicker::before{content:"";width:10px;height:10px;background:var(--token-da2d6f59-5f3f-4e19-b515-2e22a5217b7f);flex:none}
.si-kicker--red{color:var(--token-da2d6f59-5f3f-4e19-b515-2e22a5217b7f)}
.si-h1{font-family:"Saira Extra Condensed","Saira Extra Condensed Placeholder",sans-serif;font-weight:400;text-transform:uppercase;letter-spacing:-.01em;line-height:.95;color:#171717}
.si-lede{font-size:19px;line-height:1.65;color:#686868;max-width:640px;margin-top:22px}
.si-next-update{display:inline-flex;align-items:center;gap:12px;margin-top:34px;padding:12px 20px;border:1px solid rgba(255,45,22,.28);background:#FFF1EC;font-family:"Geist Mono","Geist Mono Placeholder",monospace;font-size:11px;font-weight:500;letter-spacing:.16em;text-transform:uppercase;color:#B42318}
.si-next-update .si-next-dot{width:8px;height:8px;border-radius:50%;background:#FF2D16;flex:none;animation:si-pulse 2.4s ease-in-out infinite}
.si-next-update .si-next-label{color:#A34A3F}
.si-next-update .si-next-cd{color:#FF2D16;font-weight:700;letter-spacing:.1em}
.si-next-note{margin-top:14px;font-family:"Geist Mono","Geist Mono Placeholder",monospace;font-size:11px;letter-spacing:.06em;line-height:1.8;color:#686868;max-width:560px}
@keyframes si-pulse{0%,100%{box-shadow:0 0 0 0 rgba(255,45,22,.45)}50%{box-shadow:0 0 0 6px rgba(255,45,22,0)}}
@media(prefers-reduced-motion:reduce){.si-next-update .si-next-dot{animation:none}}
.si-eyebrow{font-family:"Geist Mono","Geist Mono Placeholder",monospace;font-size:11px;font-weight:500;letter-spacing:.18em;text-transform:uppercase;color:var(--token-da2d6f59-5f3f-4e19-b515-2e22a5217b7f);display:inline-flex;align-items:center;gap:8px}
.si-eyebrow::before{content:"";width:6px;height:6px;background:currentColor}
.si-title{font-family:"Saira Extra Condensed","Saira Extra Condensed Placeholder",sans-serif;font-weight:400;text-transform:uppercase;letter-spacing:-.005em;line-height:1.02;color:#171717}
.si-card-title{font-family:"Saira Extra Condensed","Saira Extra Condensed Placeholder",sans-serif;font-weight:400;text-transform:uppercase;letter-spacing:-.005em;line-height:1.05;color:#171717;font-size:24px}
.si-excerpt{font-size:15px;line-height:1.65;color:#686868}
.si-meta{font-family:"Geist Mono","Geist Mono Placeholder",monospace;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#686868}
.si-link{color:var(--token-da2d6f59-5f3f-4e19-b515-2e22a5217b7f);text-decoration:none;border-bottom:1px solid transparent;transition:border-color .25s,color .25s}
.si-link:hover{border-bottom-color:var(--token-da2d6f59-5f3f-4e19-b515-2e22a5217b7f)}
.si-featured{display:grid;grid-template-columns:1.05fr .95fr;gap:0;border:1px solid #2b2b2e;border-radius:20px;overflow:hidden;background:#171717;color:#F8F7F4;position:relative;box-shadow:0 1px 2px rgba(23,23,23,.2),0 24px 60px -30px rgba(23,23,23,.45);transition:translate .5s cubic-bezier(.2,.8,.2,1),border-color .4s,box-shadow .5s}
.si-featured::before{content:"";position:absolute;top:0;left:0;right:0;height:3px;background:#FF2D16;z-index:2}
.si-featured .si-featured-media{position:relative;overflow:hidden;min-height:380px}
.si-featured .si-featured-media img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:transform 1.1s cubic-bezier(.2,.8,.2,1)}
.si-featured:hover .si-featured-media img{transform:scale(1.03)}
.si-featured:hover{translate:0 -4px;border-color:rgba(255,45,22,.55);box-shadow:0 2px 4px rgba(23,23,23,.2),0 32px 70px -28px rgba(23,23,23,.5)}
.si-featured-body{padding:60px 56px;display:flex;flex-direction:column;justify-content:center;gap:24px}
.si-featured .si-eyebrow{color:#FF7A66}
.si-featured .si-title{font-size:clamp(34px,3.4vw,54px);color:#F8F7F4}
.si-featured .si-excerpt{font-size:17px;max-width:520px;color:#B9B7B1}
.si-featured-meta{display:flex;gap:18px;flex-wrap:wrap}
.si-featured-meta .si-meta{color:#9A9892}
@media(max-width:900px){.si-featured{grid-template-columns:1fr}.si-featured-media{min-height:260px}.si-featured-body{padding:36px 28px}}
.si-controls{display:flex;flex-wrap:wrap;gap:14px;align-items:center;justify-content:space-between;padding:28px 0 8px}
.si-chips{display:flex;flex-wrap:wrap;gap:8px;flex:1}
.si-chip{font-family:"Geist Mono","Geist Mono Placeholder",monospace;font-size:11px;font-weight:500;letter-spacing:.14em;text-transform:uppercase;padding:9px 16px;border:1px solid #E0DED8;background:#F8F7F4;color:#686868;border-radius:999px;cursor:pointer;transition:all .25s}
.si-chip:hover{border-color:#FF2D16;color:#171717}
.si-chip.is-active{background:#171717;border-color:#171717;color:#F8F7F4}
.si-count{font-family:"Geist Mono","Geist Mono Placeholder",monospace;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#686868;padding:0 0 20px}
.si-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:28px;padding-bottom:56px}
@media(max-width:1000px){.si-grid{grid-template-columns:repeat(2,1fr)}}
@media(max-width:640px){.si-grid{grid-template-columns:1fr}}
.si-card{display:flex;flex-direction:column;background:#F8F7F4;border:1px solid #E3E1DA;border-radius:16px;overflow:hidden;position:relative;text-decoration:none;color:inherit;box-shadow:0 1px 2px rgba(23,23,23,.04),0 12px 32px -20px rgba(23,23,23,.22);transition:translate .5s cubic-bezier(.2,.8,.2,1),border-color .35s,box-shadow .5s}
.si-card::before{content:"";position:absolute;left:0;top:0;height:3px;width:100%;background:#FF2D16;transform:scaleX(0);transform-origin:left;transition:transform .5s cubic-bezier(.65,0,.2,1);z-index:3;pointer-events:none}
.si-card:hover{translate:0 -5px;border-color:rgba(255,45,22,.4);box-shadow:0 2px 4px rgba(23,23,23,.05),0 20px 44px -20px rgba(23,23,23,.3)}
.si-card:hover::before{transform:scaleX(1)}
.si-card-media{position:relative;overflow:hidden;aspect-ratio:16/10;background:#0B0B0D}
.si-card-media img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:transform 1.1s cubic-bezier(.2,.8,.2,1)}
.si-card:hover .si-card-media img{transform:scale(1.04)}
.si-card-body{padding:26px 28px 30px;display:flex;flex-direction:column;gap:13px;flex:1}
.si-card .si-excerpt{flex:1}
.si-card-foot{display:flex;justify-content:space-between;align-items:center;gap:12px;padding-top:6px}
.si-hide{display:none!important}
.si-empty{padding:80px 0;text-align:center;display:none}
.si-empty.is-visible{display:block}
.si-empty h3{font-family:"Saira Extra Condensed",sans-serif;font-weight:400;text-transform:uppercase;font-size:34px;letter-spacing:-.005em;color:#171717;margin-bottom:14px}
.si-btn{display:inline-flex;align-items:center;gap:12px;font-family:"Geist Mono","Geist Mono Placeholder",monospace;font-size:12px;font-weight:500;letter-spacing:.2em;text-transform:uppercase;background:#171717;color:#F8F7F4;padding:18px 34px;border:none;border-radius:999px;cursor:pointer;text-decoration:none;transition:background .3s}
.si-btn:hover{background:#FF2D16}
.si-btn--ghost{background:transparent;color:#171717;border:1px solid #D8D6D0}
.si-btn--ghost:hover{border-color:#FF2D16;color:#FF2D16;background:transparent}
.si-btnrow{display:flex;justify-content:center;padding:0 0 72px}
.si-article-head{padding:114px 0 36px}
.si-back{display:inline-flex;align-items:center;gap:10px;font-family:"Geist Mono","Geist Mono Placeholder",monospace;font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:#686868;text-decoration:none;margin-bottom:36px;transition:color .25s}
.si-back:hover{color:#FF2D16}
.si-article-head .si-title{font-size:clamp(38px,5.4vw,76px);max-width:900px}
.si-subtitle{font-size:21px;line-height:1.6;color:#686868;max-width:760px;margin-top:26px}
.si-hero{padding:8px 0 0}
.si-hero .si-wrap{max-width:1040px}
.si-hero figure{margin:0}
.si-hero img{width:100%;aspect-ratio:16/9;max-height:60vh;object-fit:cover;object-position:center;display:block;background:#0B0B0D}
.si-hero figcaption{font-family:"Geist Mono","Geist Mono Placeholder",monospace;font-size:11px;letter-spacing:.08em;color:var(--token-3d844bc2-fbc8-41e2-a737-b4e27b33e0aa);padding:14px 0 0;line-height:1.7}
.si-hero figcaption a{color:inherit}
.si-meta-row{display:flex;flex-wrap:wrap;gap:10px 28px;padding:26px 0 0;font-family:"Geist Mono","Geist Mono Placeholder",monospace;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--token-fe0b9368-fb29-4524-8f52-8222de5b9cd9)}
.si-meta-row strong{color:#171717;font-weight:500}
.si-body{max-width:760px;padding:48px 0 24px}
.si-body p{font-size:17px;line-height:1.78;color:#33363B;margin:0 0 24px}
.si-body h2{font-family:"Saira Extra Condensed","Saira Extra Condensed Placeholder",sans-serif;font-weight:400;text-transform:uppercase;letter-spacing:-.005em;line-height:1.05;font-size:clamp(28px,3.4vw,40px);color:#171717;margin:52px 0 20px}
.si-body ul,.si-body ol{margin:0 0 26px;padding-left:0;list-style:none}
.si-body li{font-size:17px;line-height:1.7;color:#33363B;padding-left:30px;position:relative;margin-bottom:12px}
.si-body ul li::before{content:"";position:absolute;left:4px;top:11px;width:8px;height:2px;background:var(--token-da2d6f59-5f3f-4e19-b515-2e22a5217b7f)}
.si-body ol{counter-reset:si-ol}
.si-body ol li{counter-increment:si-ol;padding-left:44px}
.si-body ol li::before{content:counter(si-ol,decimal-leading-zero);position:absolute;left:0;top:2px;font-family:"Geist Mono",monospace;font-size:12px;color:var(--token-da2d6f59-5f3f-4e19-b515-2e22a5217b7f);letter-spacing:.05em}
.si-callout{background:#FFF4F1;border-left:3px solid var(--token-da2d6f59-5f3f-4e19-b515-2e22a5217b7f);padding:26px 30px;margin:36px 0}
.si-callout .si-callout-title{font-family:"Geist Mono","Geist Mono Placeholder",monospace;font-size:11px;font-weight:500;letter-spacing:.18em;text-transform:uppercase;color:var(--token-da2d6f59-5f3f-4e19-b515-2e22a5217b7f);margin-bottom:12px}
.si-callout p{font-size:16px;line-height:1.7;color:#4A4038;margin:0}
.si-refs{border-top:1px solid #E3E1DA;margin-top:56px;padding-top:36px}
.si-refs h2{font-family:"Geist Mono","Geist Mono Placeholder",monospace;font-size:12px;font-weight:500;letter-spacing:.2em;text-transform:uppercase;color:var(--token-fe0b9368-fb29-4524-8f52-8222de5b9cd9);margin-bottom:20px}
.si-refs ol{list-style:none;margin:0;padding:0;counter-reset:si-ref}
.si-refs li{counter-increment:si-ref;padding:14px 0 14px 44px;position:relative;border-bottom:1px solid #ECEAE4;font-size:15px;line-height:1.6}
.si-refs li::before{content:counter(si-ref,decimal-leading-zero);position:absolute;left:0;top:15px;font-family:"Geist Mono",monospace;font-size:12px;color:var(--token-da2d6f59-5f3f-4e19-b515-2e22a5217b7f)}
.si-refs a{color:#171717;text-decoration:none;border-bottom:1px solid #E3E1DA;transition:border-color .25s}
.si-refs a:hover{border-bottom-color:var(--token-da2d6f59-5f3f-4e19-b515-2e22a5217b7f);color:var(--token-da2d6f59-5f3f-4e19-b515-2e22a5217b7f)}
.si-tags{display:flex;flex-wrap:wrap;gap:8px;padding:26px 0 0}
.si-tag{font-family:"Geist Mono","Geist Mono Placeholder",monospace;font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:#686868;border:1px solid #E3E1DA;padding:6px 12px;border-radius:999px}
.si-share{display:flex;flex-wrap:wrap;gap:12px;align-items:center;padding:34px 0;border-top:1px solid #E3E1DA;margin-top:48px}
.si-share-label{font-family:"Geist Mono","Geist Mono Placeholder",monospace;font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:#686868;margin-right:6px}
.si-share a,.si-share button{font-family:"Geist Mono","Geist Mono Placeholder",monospace;font-size:11px;font-weight:500;letter-spacing:.14em;text-transform:uppercase;color:#171717;border:1px solid #D8D6D0;background:#F8F7F4;padding:10px 18px;border-radius:999px;cursor:pointer;text-decoration:none;transition:all .25s}
.si-share a:hover,.si-share button:hover{border-color:#FF2D16;color:#FF2D16}
.si-related{padding:72px 0 96px}
.si-related h2{font-family:"Saira Extra Condensed",sans-serif;font-weight:400;text-transform:uppercase;font-size:clamp(30px,4vw,48px);letter-spacing:-.005em;color:#171717;margin-bottom:40px}
@media(max-width:900px){.si-body{padding-top:36px}.si-article-head{padding-bottom:32px}}
@media(max-width:809.98px){.si-article-head{padding-top:94px}}
/* The Framer runtime is stripped, so SSR scroll-reveal transforms never
   animate — reset them or the footer masthead/portraits stay offset and the
   copyright bar overlaps the LOOKSY wordmark. */
.em-srise,.em-scard{transform:none!important}
/* Mobile nav + footer: the shell only SSRs the Desktop variants, so replicate
   the Framer Phone-variant layout for viewports under 810px. */
.framer-V4e9w .framer-lt0fac.si-burger{display:none}
.framer-V4e9w .framer-7bag5w.si-drawer{display:none}
@media(max-width:809.98px){
.si-wrap{padding:0 20px}
.framer-V4e9w.framer-4w2owv{height:auto;min-height:72px;overflow:visible}
.framer-V4e9w .framer-33725p{height:72px;padding:0 20px}
.framer-V4e9w .framer-13ggln{display:none}
.framer-V4e9w .framer-qwz226{min-height:unset}
.framer-V4e9w .framer-lt0fac.si-burger{display:flex}
.framer-V4e9w.si-open{background-color:var(--token-89c923f3-4ffe-4ff9-a99b-9a66665dd61e)!important}
.framer-V4e9w.si-open .framer-7bag5w.si-drawer{display:flex}
.framer-V4e9w.si-open .framer-19k9mv6,.framer-V4e9w.si-open .framer-1xi7pay{position:absolute;top:21px;left:14px}
.framer-V4e9w.si-open .framer-19k9mv6{transform:rotate(45deg)}
.framer-V4e9w.si-open .framer-1xi7pay{transform:rotate(-45deg)}
.framer-4LFEg .framer-wvjls2{flex-direction:column;gap:32px;padding:72px 20px 0}
.framer-4LFEg .framer-s51d2x{flex:none;width:100%}
.framer-4LFEg .framer-1i881cf{height:300px}
.framer-4LFEg .framer-1wkyebc{padding:0 16px}
.framer-4LFEg .framer-yxbeqr{top:36px}
.framer-4LFEg .framer-5cjrlj{width:150px;height:200px}
.framer-4LFEg .framer-ml56fi{flex-direction:column;place-content:flex-start;align-items:flex-start;gap:10px;padding:20px 20px 24px}
}
@media(prefers-reduced-motion:reduce){.si-card,.si-card-media img,.si-featured-media img{transition:none!important;transform:none!important}}
</style>`;

// --- shared fragments -------------------------------------------------------

const kicker = (text: string, red = false): string =>
  `<p class="si-kicker${red ? " si-kicker--red" : ""}">${esc(text)}</p>`;

const cardHTML = (a: PublishedArticle): string => `
<a class="si-card" href="/security-insights/${esc(a.slug)}" data-cat="${esc(a.category)}">
  <div class="si-card-media" data-framer-name="Cover">${imgTag(a)}</div>
  <div class="si-card-body">
    <span class="si-eyebrow">${esc(a.category)}</span>
    <h3 class="si-card-title">${esc(a.title)}</h3>
    <p class="si-excerpt">${esc(a.excerpt)}</p>
    <div class="si-card-foot"><span class="si-meta">${fmtDate(a.publishedAt)}</span><span class="si-meta">${a.readMinutes} MIN</span></div>
  </div>
</a>`;

const blockHTML = (b: ArticleBodyBlock): string => {
  switch (b.type) {
    case "h2":
      return `<h2>${esc(b.text)}</h2>`;
    case "p":
      return `<p>${esc(b.text)}</p>`;
    case "ul":
      return `<ul>${(b.items ?? []).map((i) => `<li>${esc(i)}</li>`).join("")}</ul>`;
    case "ol":
      return `<ol>${(b.items ?? []).map((i) => `<li>${esc(i)}</li>`).join("")}</ol>`;
    case "callout":
      return `<div class="si-callout"><div class="si-callout-title">${esc(b.title)}</div><p>${esc(b.text)}</p></div>`;
    default:
      return "";
  }
};

const relatedFor = (a: PublishedArticle, all: PublishedArticle[], n = 3): PublishedArticle[] => {
  const same = all.filter((x) => x.slug !== a.slug && x.category === a.category);
  const others = all.filter((x) => x.slug !== a.slug && x.category !== a.category);
  return [...same, ...others].slice(0, n);
};

/** Body blocks for approved items that only carry a summary (feed candidates). */
const fallbackBody = (a: PublishedArticle): ArticleBodyBlock[] => {
  const blocks: ArticleBodyBlock[] = [];
  if (a.excerpt) blocks.push({ type: "p", text: a.excerpt });
  const source = a.references[0];
  blocks.push({
    type: "callout",
    title: "Read the original report",
    text: `This article summarises reporting originally published by ${a.author}. LOOKSY does not republish full article text — read the complete story at the source${source ? `: ${source.label}` : ""}.`,
  });
  return blocks;
};

// --- listing page -----------------------------------------------------------

function listingHTML(articles: PublishedArticle[]): string {
  const sorted = [...articles].sort(byNewest);
  const total = sorted.length;
  const featured = sorted[0];
  const rest = sorted.slice(1);

  const chips = [
    `<button class="si-chip is-active" data-cat="__all">ALL</button>`,
    ...EDITORIAL_CATEGORIES.map(
      (c) => `<button class="si-chip" data-cat="${esc(c)}">${esc(c)}</button>`
    ),
  ].join("");
  const cards = rest.map(cardHTML).join("\n");

  const listingScript = `
<script>
(function(){
  var cards=Array.prototype.slice.call(document.querySelectorAll('.si-card'));
  var chips=Array.prototype.slice.call(document.querySelectorAll('.si-chip'));
  var count=document.getElementById('si-count');
  var empty=document.getElementById('si-empty');
  var more=document.getElementById('si-more');
  var PAGE=12, shown=PAGE, cat='__all';
  function apply(){
    var visible=[];
    cards.forEach(function(c){
      var ok=(cat==='__all'||c.getAttribute('data-cat')===cat);
      c.classList.toggle('si-hide',!ok);
      if(ok)visible.push(c);
    });
    var filtering = cat!=='__all';
    var limit = filtering ? visible.length : Math.min(shown,visible.length);
    visible.forEach(function(c,i){c.classList.toggle('si-hide',i>=limit);});
    var shownCount=Math.min(limit,visible.length);
    count.textContent='SHOWING '+shownCount+' OF '+visible.length+' ARTICLES'+(filtering?' (FILTERED)':'')+' · ${total} TOTAL';
    empty.classList.toggle('is-visible',visible.length===0);
    if(more)more.style.display=(visible.length>limit)?'':'none';
  }
  chips.forEach(function(ch){ch.addEventListener('click',function(){
    chips.forEach(function(x){x.classList.remove('is-active')});ch.classList.add('is-active');
    cat=ch.getAttribute('data-cat');shown=PAGE;apply();
  })});
  if(more)more.addEventListener('click',function(){shown+=PAGE;apply();more.scrollIntoView({behavior:'smooth',block:'nearest'});});
  apply();
  // Live countdown to the next scheduled feed refresh (UTC, from vercel.json).
  var pill=document.querySelector('.si-next-update');
  var cd=document.getElementById('si-cd');
  if(pill&&cd&&pill.dataset.next){
    var target=new Date(pill.dataset.next).getTime();
    function tick(){
      var ms=target-Date.now();
      if(ms<=0){cd.textContent='UPDATING SOON';return;}
      var s=Math.floor(ms/1000),d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60);
      cd.textContent=d>0?(d+'D '+h+'H'):(h>0?(h+'H '+m+'M'):(m+'M '+(s%60)+'S'))+' LEFT';
    }
    tick();setInterval(tick,1000);
  }
})();
</script>`;

  const featuredSection = featured
    ? `
<section class="si-section" style="padding-top:40px">
  <div class="si-wrap">
    <a class="si-featured em-lift" href="/security-insights/${esc(featured.slug)}" style="text-decoration:none;color:inherit">
      <div class="si-featured-media" data-framer-name="Cover">${imgTag(featured, true)}</div>
      <div class="si-featured-body">
        <span class="si-eyebrow">${esc(featured.category)} · LATEST</span>
        <h2 class="si-title">${esc(featured.title)}</h2>
        <p class="si-excerpt">${esc(featured.excerpt)}</p>
        <div class="si-featured-meta"><span class="si-meta">${fmtDate(featured.publishedAt)}</span><span class="si-meta">${featured.readMinutes} MIN READ</span><span class="si-meta">${esc(featured.author)}</span></div>
      </div>
    </a>
  </div>
</section>`
    : "";

  const upd = nextUpdateLabel();
  const updatePill = upd.iso
    ? `<div class="si-next-update" data-next="${esc(upd.iso)}"><span class="si-next-dot" aria-hidden="true"></span><span class="si-next-label">Next feed refresh:</span><span>${esc(upd.text)}</span><span class="si-next-cd" id="si-cd"></span></div><p class="si-next-note">The weekly feed refresh finds and organises new reporting — discovered articles are reviewed by a human before they appear here.</p>`
    : "";

  return `
<div class="si-page">
<section class="si-article-head" style="padding-bottom:0">
  <div class="si-wrap">
    ${kicker("LOOKSY / SECURITY INSIGHTS")}
    <h1 class="si-h1" style="font-size:clamp(34px,5.4vw,92px)">SECURITY INSIGHTS</h1>
    <p class="si-lede">Verified cybersecurity news and practical safety guides — reported and explained for everyday readers, with sources you can check.</p>
    ${updatePill}
  </div>
</section>${featuredSection}
<section class="si-section si-section--soft" style="padding-top:0">
  <div class="si-wrap">
    <div class="si-controls">
      <div class="si-chips">${chips}</div>
    </div>
    <p class="si-count" id="si-count"></p>
    <div class="si-grid" id="si-grid">
${cards}
    </div>
    <div class="si-empty" id="si-empty">
      <h3>No articles found</h3>
      <p class="si-excerpt" style="margin:0 auto 28px;max-width:420px">Try a different category — or show all ${total} articles.</p>
      <button class="si-btn si-btn--ghost" id="si-clear" type="button">SHOW ALL ARTICLES</button>
    </div>
    <div class="si-btnrow"><button class="si-btn" id="si-more" type="button">LOAD MORE ARTICLES</button></div>
  </div>
</section>
<script>
(function(){var b=document.getElementById('si-clear');if(b)b.addEventListener('click',function(){document.querySelectorAll('.si-chip').forEach(function(c){c.classList.toggle('is-active',c.getAttribute('data-cat')==='__all')});document.querySelector('.si-chip[data-cat="__all"]').click();});})();
</script>
${listingScript}
</div>`;
}

// --- article page -----------------------------------------------------------

function articleHTML(a: PublishedArticle, all: PublishedArticle[]): string {
  const rel = relatedFor(a, all);
  const body = a.body.length ? a.body : fallbackBody(a);
  const shareScript = `
<script>
(function(){
  var url=encodeURIComponent(location.href);
  var title=encodeURIComponent(document.title);
  var map={x:'https://twitter.com/intent/tweet?url='+url+'&text='+title,li:'https://www.linkedin.com/sharing/share-offsite/?url='+url,wa:'https://wa.me/?text='+title+'%20'+url};
  document.querySelectorAll('.si-share a[data-share]').forEach(function(el){el.setAttribute('href',map[el.getAttribute('data-share')]);el.setAttribute('target','_blank');el.setAttribute('rel','noopener');});
  var cp=document.getElementById('si-copy');
  if(cp)cp.addEventListener('click',function(){(navigator.clipboard?navigator.clipboard.writeText(location.href):Promise.reject()).then(function(){cp.textContent='LINK COPIED';setTimeout(function(){cp.textContent='COPY LINK'},1800);}).catch(function(){cp.textContent='COPY FAILED';});});
})();
</script>`;
  return `
<div class="si-page">
<section class="si-article-head">
  <div class="si-wrap">
    <a class="si-back" href="/security-insights">← ALL ARTICLES</a>
    <span class="si-eyebrow">${esc(a.category)}</span>
    <h1 class="si-title" style="margin-top:22px">${esc(a.title)}</h1>
    <p class="si-subtitle">${esc(a.subtitle)}</p>
  </div>
</section>
<section class="si-hero"><div class="si-wrap">
  <figure>
    ${imgTag(a, true)}
    ${a.image.caption || a.image.credit ? `<figcaption>${a.image.caption ? esc(a.image.caption) + " " : ""}${a.image.credit ? `Image: ${esc(a.image.credit)}.` : ""}</figcaption>` : ""}
  </figure>
</div></section>
<section><div class="si-wrap">
  <div class="si-meta-row">
    <span>PUBLISHED <strong>${fmtDate(a.publishedAt)}</strong></span>
    ${a.updatedAt ? `<span>UPDATED <strong>${fmtDate(a.updatedAt)}</strong></span>` : ""}
    <span>${a.readMinutes} MIN READ</span>
    <span>BY <strong>${esc(a.author)}</strong></span>
  </div>
  <div class="si-body">
${body.map(blockHTML).join("\n")}
    <div class="si-refs">
      <h2>REFERENCES &amp; SOURCES</h2>
      <ol>${a.references.map((r) => `<li><a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.label)}</a></li>`).join("")}</ol>
    </div>
    ${a.tags.length ? `<div class="si-tags">${a.tags.map((t) => `<span class="si-tag">${esc(t)}</span>`).join("")}</div>` : ""}
    <div class="si-share">
      <span class="si-share-label">SHARE</span>
      <button type="button" id="si-copy">COPY LINK</button>
      <a data-share="x" href="#">POST ON X</a>
      <a data-share="li" href="#">SHARE ON LINKEDIN</a>
      <a data-share="wa" href="#">WHATSAPP</a>
    </div>
  </div>
</div></section>
<section class="si-related si-section--soft"><div class="si-wrap">
  <h2>RELATED ARTICLES</h2>
  <div class="si-grid" style="padding-bottom:0">
${rel.map(cardHTML).join("\n")}
  </div>
</div></section>
${shareScript}
</div>`;
}

// Injects the Framer Phone-variant nav (hamburger + drawer) that the stripped
// runtime would normally render. Markup/classes mirror public/about.html's
// hydrated mobile nav exactly; visibility is CSS-gated to <810px.
const NAV_SCRIPT = `
<script>
(function(){
  function init(){
    var nav=document.querySelector('nav.framer-V4e9w');
    if(!nav||nav.getAttribute('data-si-nav'))return;
    nav.setAttribute('data-si-nav','1');
    var bar=nav.querySelector('.framer-33725p'),act=nav.querySelector('.framer-qwz226');
    if(!bar||!act)return;
    var burger=document.createElement('div');
    burger.className='framer-lt0fac si-burger';
    burger.setAttribute('data-framer-name','Menu button');
    burger.setAttribute('tabindex','0');
    burger.setAttribute('role','button');
    burger.setAttribute('aria-label','Menu');
    burger.style.cssText='background-color:var(--token-5f1762ee-12cd-4d45-940c-c0934aa1437f);border-radius:999px';
    burger.innerHTML='<div class="framer-19k9mv6" data-framer-name="Line 1" style="background-color:var(--token-417cd1d2-dccb-4f35-b834-49571be648d1"></div><div class="framer-1xi7pay" data-framer-name="Line 2" style="background-color:var(--token-417cd1d2-dccb-4f35-b834-49571be648d1"></div>';
    act.appendChild(burger);
    function link(ac,ct,nm,href,label,ext,val){
      return '<a class="'+ac+' framer-wpwlin" data-border="true" data-framer-name="'+nm+'" href="'+href+'" style="--border-bottom-width:1px;--border-color:var(--token-00384034-2dcc-4f3e-a678-cdadfe346378);--border-left-width:0px;--border-right-width:0px;--border-style:solid;--border-top-width:0px"><div class="'+ct+'" data-framer-component-type="RichTextContainer" style="--extracted-'+ext+':var(--token-'+val+')"><p class="framer-text framer-styles-preset-1kptvgv" data-styles-preset="vWfq5BX2A" dir="auto" style="--framer-text-alignment:start;--framer-text-color:var(--extracted-'+ext+', var(--token-'+val+'))"><span class="framer-text framer-styles-preset-17v4orw" data-styles-preset="dkA1M8nrd" href="'+href+'" data-nested-link="true" role="link" tabindex="0">'+label+'</span></p></div></a>';
    }
    var dark='5f1762ee-12cd-4d45-940c-c0934aa1437f';
    var drawer=document.createElement('div');
    drawer.className='framer-7bag5w si-drawer';
    drawer.setAttribute('data-framer-name','Drawer');
    drawer.innerHTML=
      link('framer-1ruj2a9','framer-1by1epj','Drawer Platform','/threat-scanner','THREAT SCANNER','r6o4lv',dark)+
      link('framer-y6aqn3','framer-1r9pio4','Drawer Pricing','/security-insights','SECURITY INSIGHTS','r6o4lv',dark)+
      link('framer-bqvicc','framer-13wqi9r','Drawer Guides','/emergency-guide','EMERGENCY GUIDE','r6o4lv',dark)+
      link('framer-3rar7o','framer-m3xioi','Drawer About','/about','ABOUT','r6o4lv',dark)+
      link('framer-103eooq','framer-y2px1s','Drawer Home','/','HOME','1gvhgk8','f2f00b1e-6f5d-4229-a626-a6209aac3c71, rgb(6, 6, 6)')+
      '<div class="framer-1clfrrq" data-framer-name="Drawer Action"><div class="framer-pwgoae-container" data-framer-name="Drawer CTA" name="Drawer CTA"><a name="Drawer CTA" class="framer-jt9xa framer-GMGPJ framer-mw94jz framer-v-mw94jz framer-gqyh30" data-border="true" data-framer-name="Ink" href="/threat-scanner" style="--border-bottom-width:1px;--border-color:var(--token-5f1762ee-12cd-4d45-940c-c0934aa1437f);--border-left-width:1px;--border-right-width:1px;--border-style:solid;--border-top-width:1px;background-color:var(--token-5f1762ee-12cd-4d45-940c-c0934aa1437f);height:100%;width:100%;border-radius:999px"><div class="framer-1ft90an" data-framer-component-type="RichTextContainer" style="--extracted-r6o4lv:var(--token-417cd1d2-dccb-4f35-b834-49571be648d1)"><p class="framer-text framer-styles-preset-1titmic" data-styles-preset="ch6OTZLP1" dir="auto" style="--framer-text-color:var(--extracted-r6o4lv, var(--token-417cd1d2-dccb-4f35-b834-49571be648d1))">Scan a Threat</p></div><div class="framer-ezsww7" data-framer-name="Arrow" data-framer-component-type="RichTextContainer" style="--extracted-r6o4lv:var(--token-417cd1d2-dccb-4f35-b834-49571be648d1)"><p class="framer-text framer-styles-preset-1titmic" data-styles-preset="ch6OTZLP1" dir="auto" style="--framer-text-color:var(--extracted-r6o4lv, var(--token-417cd1d2-dccb-4f35-b834-49571be648d1))">→</p></div></a></div></div>';
    nav.insertBefore(drawer, bar.nextSibling);
    function close(){nav.classList.remove('si-open');}
    burger.addEventListener('click',function(e){e.stopPropagation();nav.classList.toggle('si-open');});
    burger.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();nav.classList.toggle('si-open');}});
    drawer.querySelectorAll('a').forEach(function(a){a.addEventListener('click',close);});
    document.addEventListener('keydown',function(e){if(e.key==='Escape')close();});
    window.addEventListener('resize',function(){if(window.innerWidth>809.98)close();});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
</script>`;

// --- head meta rewriting -----------------------------------------------------

function headFor(title: string, description: string, pagePath: string): string {
  const { head } = shell();
  let h = stripRuntime(head);
  h = h.replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`);
  h = h.replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(description)}">`);
  h = h.replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(title)}">`);
  h = h.replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(description)}">`);
  h = h.replace(/<meta name="twitter:title" content="[^"]*">/, `<meta name="twitter:title" content="${esc(title)}">`);
  h = h.replace(/<meta name="twitter:description" content="[^"]*">/, `<meta name="twitter:description" content="${esc(description)}">`);
  h = h.replace(/<meta property="og:image" content="[^"]*">/, `<meta property="og:image" content="/assets/images/6sxXKL2mZtEUcXyAROQj9KvZkqg.png">`);
  h = h.replace(/<meta name="twitter:image" content="[^"]*">/, `<meta name="twitter:image" content="/assets/images/6sxXKL2mZtEUcXyAROQj9KvZkqg.png">`);
  h = h.replace(
    "</head>",
    `${SI_CSS}\n<link rel="canonical" href="https://looksy.vercel.app${pagePath}">\n</head>`
  );
  return h;
}

const SITE_DESC =
  "LOOKSY Security Insights — verified cybersecurity news and practical online-safety guides with sources, explained for everyday readers.";

function document(title: string, description: string, pagePath: string, content: string): string {
  return headFor(title, description, pagePath) + content + NAV_SCRIPT + stripRuntime(shell().tail);
}

// --- public render entry points ----------------------------------------------

export function renderListingPage(articles: PublishedArticle[]): string {
  return document("Security Insights — LOOKSY", SITE_DESC, "/security-insights", listingHTML(articles));
}

export function renderArticlePage(a: PublishedArticle, all: PublishedArticle[]): string {
  return document(
    `${a.title} — Security Insights | LOOKSY`,
    a.subtitle || a.excerpt,
    `/security-insights/${a.slug}`,
    articleHTML(a, all)
  );
}

export function renderNotFoundPage(): string {
  const content = `
<div class="si-page">
<section class="si-article-head">
  <div class="si-wrap">
    <a class="si-back" href="/security-insights">← ALL ARTICLES</a>
    <span class="si-eyebrow">LOOKSY / SECURITY INSIGHTS</span>
    <h1 class="si-title" style="margin-top:22px">ARTICLE NOT FOUND</h1>
    <p class="si-subtitle">This article may have been moved or is no longer published. Browse the latest Security Insights instead.</p>
    <div style="margin-top:36px"><a class="si-btn" href="/security-insights">BROWSE ALL ARTICLES</a></div>
  </div>
</section>
</div>`;
  return document("Article not found — Security Insights | LOOKSY", SITE_DESC, "/security-insights", content);
}
