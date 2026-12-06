// Generates the static Security Insights pages by injecting editorial
// content into the real Framer page shell (public/about.html), so the
// shared navigation, footer, fonts, runtime and design tokens are
// literally the same markup Home/About use.
//
// Output:
//   public/security-insights.html          -> /security-insights
//   public/security-insights/<slug>.html   -> /security-insights/<slug>
//
// Run: npm run build:insights

import { ARTICLES, CATEGORIES } from "../content/insights/articles.mjs";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SHELL_PATH = join(ROOT, "public", "about.html");
const OUT_LISTING = join(ROOT, "public", "security-insights.html");
const OUT_DIR = join(ROOT, "public", "security-insights");

const shell = readFileSync(SHELL_PATH, "utf8");

// --- shell surgery -------------------------------------------------------
// Everything up to and including the opening <div data-framer-root ...>
// tag is the head + layout wrappers. Everything from <div id="overlay">
// onward is the shared nav/footer + Framer runtime scripts.
const rootIdx = shell.indexOf('data-framer-root=""');
if (rootIdx === -1) throw new Error("framer-root marker not found in shell");
const rootTagEnd = shell.indexOf(">", rootIdx) + 1;
const HEAD_PART = shell.slice(0, rootTagEnd);
const tailIdx = shell.indexOf('<div id="overlay"></div>');
if (tailIdx === -1) throw new Error("overlay marker not found in shell");
const TAIL_PART = shell.slice(tailIdx);

// The Framer runtime bundle (script_main) hydrates the route named in
// data-framer-hydrate-v2 and re-renders that page's component tree inside
// data-framer-root — it would wipe out any foreign content we inject.
// The shared nav/footer are pure SSR markup + CSS (no buttons, menus or
// JS-driven states), and the "LOOKSY nav guard" + nested-link scripts are
// self-contained, so the bundle is not needed on generated pages. Strip it
// plus the now-useless modulepreload hints; nav/footer markup stays
// byte-identical to Home/About.
const stripRuntime = (html) =>
  html
    .replace(/<link rel="modulepreload"[^>]*>/g, "")
    .replace(/<script[^>]*data-framer-bundle="main"[^>]*>\s*<\/script>/g, "")
    .replace(/<script data-uncage-runtime="">[\s\S]*?<\/script>/g, "");

// --- helpers -------------------------------------------------------------
const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const fmtDate = (iso) =>
  new Date(iso + "T00:00:00").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

const byNewest = (a, b) => (a.publishedAt < b.publishedAt ? 1 : a.publishedAt > b.publishedAt ? -1 : 0);
const sorted = [...ARTICLES].sort(byNewest);
const featured = sorted[0];
const rest = sorted.slice(1);

const meta = (a) =>
  `${fmtDate(a.publishedAt)}${a.updatedAt ? ` · Updated ${fmtDate(a.updatedAt)}` : ""} · ${a.readMinutes} min read · ${esc(a.author)}`;

const searchBlob = (a) =>
  [a.title, a.subtitle, a.excerpt, a.category, ...(a.tags || [])].join(" ").toLowerCase();

// --- supplementary CSS (LOOKSY tokens, light editorial theme) ------------
const SI_CSS = `
<style id="si-styles">
.si-page{background:#fff;color:var(--token-5f1762ee-12cd-4d45-940c-c0934aa1437f);font-family:"Geist","Geist Placeholder",sans-serif;-webkit-font-smoothing:antialiased}
.si-wrap{max-width:1200px;margin:0 auto;padding:0 48px}
.si-section{padding:72px 0}
.si-section--soft{background:#F7F7F8}
.si-kicker{font-family:"Geist Mono","Geist Mono Placeholder",monospace;font-size:12px;font-weight:500;letter-spacing:.22em;text-transform:uppercase;color:var(--token-fe0b9368-fb29-4524-8f52-8222de5b9cd9);display:flex;align-items:center;gap:14px;margin-bottom:28px}
.si-kicker::before{content:"";width:10px;height:10px;background:var(--token-da2d6f59-5f3f-4e19-b515-2e22a5217b7f);flex:none}
.si-kicker--red{color:var(--token-da2d6f59-5f3f-4e19-b515-2e22a5217b7f)}
.si-h1{font-family:"Saira Extra Condensed","Saira Extra Condensed Placeholder",sans-serif;font-weight:400;text-transform:uppercase;letter-spacing:-.01em;line-height:.95;color:var(--token-5f1762ee-12cd-4d45-940c-c0934aa1437f)}
.si-lede{font-size:19px;line-height:1.65;color:var(--token-3d844bc2-fbc8-41e2-a737-b4e27b33e0aa);max-width:640px;margin-top:28px}
.si-eyebrow{font-family:"Geist Mono","Geist Mono Placeholder",monospace;font-size:11px;font-weight:500;letter-spacing:.18em;text-transform:uppercase;color:var(--token-da2d6f59-5f3f-4e19-b515-2e22a5217b7f);display:inline-flex;align-items:center;gap:8px}
.si-eyebrow::before{content:"";width:6px;height:6px;background:currentColor}
.si-title{font-family:"Saira Extra Condensed","Saira Extra Condensed Placeholder",sans-serif;font-weight:400;text-transform:uppercase;letter-spacing:-.005em;line-height:1.02;color:var(--token-5f1762ee-12cd-4d45-940c-c0934aa1437f)}
.si-card-title{font-family:"Saira Extra Condensed","Saira Extra Condensed Placeholder",sans-serif;font-weight:400;text-transform:uppercase;letter-spacing:-.005em;line-height:1.05;color:var(--token-5f1762ee-12cd-4d45-940c-c0934aa1437f);font-size:26px}
.si-excerpt{font-size:15px;line-height:1.65;color:var(--token-3d844bc2-fbc8-41e2-a737-b4e27b33e0aa)}
.si-meta{font-family:"Geist Mono","Geist Mono Placeholder",monospace;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--token-fe0b9368-fb29-4524-8f52-8222de5b9cd9)}
.si-link{color:var(--token-da2d6f59-5f3f-4e19-b515-2e22a5217b7f);text-decoration:none;border-bottom:1px solid transparent;transition:border-color .25s,color .25s}
.si-link:hover{border-bottom-color:var(--token-da2d6f59-5f3f-4e19-b515-2e22a5217b7f)}
/* featured */
.si-featured{display:grid;grid-template-columns:1.05fr .95fr;gap:0;border:1px solid var(--token-89c923f3-4ffe-4ff9-a99b-9a66665dd61e);background:#fff;position:relative}
.si-featured .si-featured-media{position:relative;overflow:hidden;min-height:380px}
.si-featured .si-featured-media img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:transform 1.1s cubic-bezier(.2,.8,.2,1)}
.si-featured:hover .si-featured-media img{transform:scale(1.03)}
.si-featured-body{padding:56px 52px;display:flex;flex-direction:column;justify-content:center;gap:22px}
.si-featured .si-title{font-size:clamp(34px,3.4vw,52px)}
.si-featured .si-excerpt{font-size:17px;max-width:520px}
.si-featured-meta{display:flex;gap:18px;flex-wrap:wrap}
@media(max-width:900px){.si-featured{grid-template-columns:1fr}.si-featured-media{min-height:260px}.si-featured-body{padding:36px 28px}}
/* controls */
.si-controls{display:flex;flex-wrap:wrap;gap:14px;align-items:center;justify-content:space-between;padding:36px 0 8px}
.si-search{position:relative;flex:1 1 320px;max-width:420px}
.si-search input{width:100%;background:transparent;border:none;border-bottom:1px solid var(--token-89c923f3-4ffe-4ff9-a99b-9a66665dd61e);padding:12px 34px 12px 4px;font-family:"Geist Mono","Geist Mono Placeholder",monospace;font-size:13px;letter-spacing:.06em;color:var(--token-5f1762ee-12cd-4d45-940c-c0934aa1437f);outline:none;transition:border-color .3s,box-shadow .3s}
.si-search input::placeholder{color:var(--token-3d844bc2-fbc8-41e2-a737-b4e27b33e0aa)}
.si-search input:focus{border-bottom-color:var(--token-da2d6f59-5f3f-4e19-b515-2e22a5217b7f);box-shadow:inset 0 -2px 0 var(--token-da2d6f59-5f3f-4e19-b515-2e22a5217b7f)}
.si-search svg{position:absolute;right:6px;top:50%;transform:translateY(-50%);width:16px;height:16px;stroke:var(--token-3d844bc2-fbc8-41e2-a737-b4e27b33e0aa)}
.si-chips{display:flex;flex-wrap:wrap;gap:8px}
.si-chip{font-family:"Geist Mono","Geist Mono Placeholder",monospace;font-size:11px;font-weight:500;letter-spacing:.14em;text-transform:uppercase;padding:9px 16px;border:1px solid var(--token-89c923f3-4ffe-4ff9-a99b-9a66665dd61e);background:#fff;color:var(--token-3d844bc2-fbc8-41e2-a737-b4e27b33e0aa);cursor:pointer;transition:all .25s}
.si-chip:hover{border-color:var(--token-5f1762ee-12cd-4d45-940c-c0934aa1437f);color:var(--token-5f1762ee-12cd-4d45-940c-c0934aa1437f)}
.si-chip.is-active{background:var(--token-5f1762ee-12cd-4d45-940c-c0934aa1437f);border-color:var(--token-5f1762ee-12cd-4d45-940c-c0934aa1437f);color:#fff}
.si-count{font-family:"Geist Mono","Geist Mono Placeholder",monospace;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--token-3d844bc2-fbc8-41e2-a737-b4e27b33e0aa);padding:0 0 20px}
/* grid */
.si-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:28px;padding-bottom:56px}
@media(max-width:1000px){.si-grid{grid-template-columns:repeat(2,1fr)}}
@media(max-width:640px){.si-grid{grid-template-columns:1fr}.si-wrap{padding:0 22px}}
.si-card{display:flex;flex-direction:column;background:#fff;border:1px solid var(--token-89c923f3-4ffe-4ff9-a99b-9a66665dd61e);position:relative;text-decoration:none;color:inherit;transition:translate .6s cubic-bezier(.2,.8,.2,1),border-color .4s}
.si-card::before{content:"";position:absolute;left:0;top:0;height:2px;width:100%;background:var(--token-da2d6f59-5f3f-4e19-b515-2e22a5217b7f);transform:scaleX(0);transform-origin:left;transition:transform .6s cubic-bezier(.65,0,.2,1);z-index:3;pointer-events:none}
.si-card:hover{translate:0 -8px;border-color:var(--token-5f1762ee-12cd-4d45-940c-c0934aa1437f)}
.si-card:hover::before{transform:scaleX(1)}
.si-card-media{position:relative;overflow:hidden;aspect-ratio:16/9;background:#0B0B0D}
.si-card-media img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:transform 1.1s cubic-bezier(.2,.8,.2,1)}
.si-card:hover .si-card-media img{transform:scale(1.04)}
.si-card-body{padding:24px 26px 28px;display:flex;flex-direction:column;gap:14px;flex:1}
.si-card .si-excerpt{flex:1}
.si-card-foot{display:flex;justify-content:space-between;align-items:center;gap:12px;padding-top:6px}
.si-hide{display:none!important}
.si-empty{padding:80px 0;text-align:center;display:none}
.si-empty.is-visible{display:block}
.si-empty h3{font-family:"Saira Extra Condensed",sans-serif;font-weight:400;text-transform:uppercase;font-size:34px;letter-spacing:-.005em;margin-bottom:14px}
.si-btn{display:inline-flex;align-items:center;gap:12px;font-family:"Geist Mono","Geist Mono Placeholder",monospace;font-size:12px;font-weight:500;letter-spacing:.2em;text-transform:uppercase;background:var(--token-5f1762ee-12cd-4d45-940c-c0934aa1437f);color:#fff;padding:18px 34px;border:none;cursor:pointer;text-decoration:none;transition:background .3s}
.si-btn:hover{background:var(--token-f2f00b1e-6f5d-4229-a626-a6209aac3c71)}
.si-btn--ghost{background:transparent;color:var(--token-5f1762ee-12cd-4d45-940c-c0934aa1437f);border:1px solid var(--token-89c923f3-4ffe-4ff9-a99b-9a66665dd61e)}
.si-btn--ghost:hover{border-color:var(--token-5f1762ee-12cd-4d45-940c-c0934aa1437f);background:transparent}
.si-btnrow{display:flex;justify-content:center;padding:0 0 72px}
/* article page */
.si-article-head{padding:56px 0 40px}
.si-back{display:inline-flex;align-items:center;gap:10px;font-family:"Geist Mono","Geist Mono Placeholder",monospace;font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:var(--token-3d844bc2-fbc8-41e2-a737-b4e27b33e0aa);text-decoration:none;margin-bottom:36px;transition:color .25s}
.si-back:hover{color:var(--token-da2d6f59-5f3f-4e19-b515-2e22a5217b7f)}
.si-article-head .si-title{font-size:clamp(38px,5.4vw,76px);max-width:900px}
.si-subtitle{font-size:21px;line-height:1.6;color:var(--token-3d844bc2-fbc8-41e2-a737-b4e27b33e0aa);max-width:760px;margin-top:26px}
.si-hero{padding:8px 0 0}
.si-hero figure{margin:0}
.si-hero img{width:100%;aspect-ratio:16/9;object-fit:cover;display:block;background:#0B0B0D}
.si-hero figcaption{font-family:"Geist Mono","Geist Mono Placeholder",monospace;font-size:11px;letter-spacing:.08em;color:var(--token-3d844bc2-fbc8-41e2-a737-b4e27b33e0aa);padding:14px 0 0;line-height:1.7}
.si-hero figcaption a{color:inherit}
.si-meta-row{display:flex;flex-wrap:wrap;gap:10px 28px;padding:26px 0 0;font-family:"Geist Mono","Geist Mono Placeholder",monospace;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--token-fe0b9368-fb29-4524-8f52-8222de5b9cd9)}
.si-meta-row strong{color:var(--token-5f1762ee-12cd-4d45-940c-c0934aa1437f);font-weight:500}
.si-body{max-width:760px;padding:48px 0 24px}
.si-body p{font-size:17px;line-height:1.78;color:#33363B;margin:0 0 24px}
.si-body h2{font-family:"Saira Extra Condensed","Saira Extra Condensed Placeholder",sans-serif;font-weight:400;text-transform:uppercase;letter-spacing:-.005em;line-height:1.05;font-size:clamp(28px,3.4vw,40px);color:var(--token-5f1762ee-12cd-4d45-940c-c0934aa1437f);margin:52px 0 20px}
.si-body ul,.si-body ol{margin:0 0 26px;padding-left:0;list-style:none}
.si-body li{font-size:17px;line-height:1.7;color:#33363B;padding-left:30px;position:relative;margin-bottom:12px}
.si-body ul li::before{content:"";position:absolute;left:4px;top:11px;width:8px;height:2px;background:var(--token-da2d6f59-5f3f-4e19-b515-2e22a5217b7f)}
.si-body ol{counter-reset:si-ol}
.si-body ol li{counter-increment:si-ol;padding-left:44px}
.si-body ol li::before{content:counter(si-ol,decimal-leading-zero);position:absolute;left:0;top:2px;font-family:"Geist Mono",monospace;font-size:12px;color:var(--token-da2d6f59-5f3f-4e19-b515-2e22a5217b7f);letter-spacing:.05em}
.si-callout{background:#FFF4F1;border-left:3px solid var(--token-da2d6f59-5f3f-4e19-b515-2e22a5217b7f);padding:26px 30px;margin:36px 0}
.si-callout .si-callout-title{font-family:"Geist Mono","Geist Mono Placeholder",monospace;font-size:11px;font-weight:500;letter-spacing:.18em;text-transform:uppercase;color:var(--token-da2d6f59-5f3f-4e19-b515-2e22a5217b7f);margin-bottom:12px}
.si-callout p{font-size:16px;line-height:1.7;color:#4A4038;margin:0}
.si-refs{border-top:1px solid var(--token-89c923f3-4ffe-4ff9-a99b-9a66665dd61e);margin-top:56px;padding-top:36px}
.si-refs h2{font-family:"Geist Mono","Geist Mono Placeholder",monospace;font-size:12px;font-weight:500;letter-spacing:.2em;text-transform:uppercase;color:var(--token-fe0b9368-fb29-4524-8f52-8222de5b9cd9);margin-bottom:20px}
.si-refs ol{list-style:none;margin:0;padding:0;counter-reset:si-ref}
.si-refs li{counter-increment:si-ref;padding:14px 0 14px 44px;position:relative;border-bottom:1px solid #F0F0F0;font-size:15px;line-height:1.6}
.si-refs li::before{content:counter(si-ref,decimal-leading-zero);position:absolute;left:0;top:15px;font-family:"Geist Mono",monospace;font-size:12px;color:var(--token-da2d6f59-5f3f-4e19-b515-2e22a5217b7f)}
.si-refs a{color:var(--token-5f1762ee-12cd-4d45-940c-c0934aa1437f);text-decoration:none;border-bottom:1px solid var(--token-89c923f3-4ffe-4ff9-a99b-9a66665dd61e);transition:border-color .25s}
.si-refs a:hover{border-bottom-color:var(--token-da2d6f59-5f3f-4e19-b515-2e22a5217b7f);color:var(--token-da2d6f59-5f3f-4e19-b515-2e22a5217b7f)}
.si-tags{display:flex;flex-wrap:wrap;gap:8px;padding:26px 0 0}
.si-tag{font-family:"Geist Mono","Geist Mono Placeholder",monospace;font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:var(--token-3d844bc2-fbc8-41e2-a737-b4e27b33e0aa);border:1px solid var(--token-89c923f3-4ffe-4ff9-a99b-9a66665dd61e);padding:6px 12px}
/* share + related */
.si-share{display:flex;flex-wrap:wrap;gap:12px;align-items:center;padding:34px 0;border-top:1px solid var(--token-89c923f3-4ffe-4ff9-a99b-9a66665dd61e);margin-top:48px}
.si-share-label{font-family:"Geist Mono","Geist Mono Placeholder",monospace;font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:var(--token-fe0b9368-fb29-4524-8f52-8222de5b9cd9);margin-right:6px}
.si-share a,.si-share button{font-family:"Geist Mono","Geist Mono Placeholder",monospace;font-size:11px;font-weight:500;letter-spacing:.14em;text-transform:uppercase;color:var(--token-5f1762ee-12cd-4d45-940c-c0934aa1437f);border:1px solid var(--token-89c923f3-4ffe-4ff9-a99b-9a66665dd61e);background:#fff;padding:10px 18px;cursor:pointer;text-decoration:none;transition:all .25s}
.si-share a:hover,.si-share button:hover{border-color:var(--token-5f1762ee-12cd-4d45-940c-c0934aa1437f);color:var(--token-da2d6f59-5f3f-4e19-b515-2e22a5217b7f)}
.si-related{padding:72px 0 96px}
.si-related h2{font-family:"Saira Extra Condensed",sans-serif;font-weight:400;text-transform:uppercase;font-size:clamp(30px,4vw,48px);letter-spacing:-.005em;margin-bottom:40px}
@media(max-width:900px){.si-wrap{padding:0 24px}.si-body{padding-top:36px}.si-article-head{padding-top:40px}}
@media(prefers-reduced-motion:reduce){.si-card,.si-card-media img,.si-featured-media img{transition:none!important;transform:none!important}}
</style>`;

// --- shared fragments -----------------------------------------------------
const kicker = (text, red = false) =>
  `<p class="si-kicker${red ? " si-kicker--red" : ""}">${esc(text)}</p>`;

const cardHTML = (a) => `
<a class="si-card" href="/security-insights/${a.slug}" data-cat="${esc(a.category)}" data-search="${esc(searchBlob(a))}">
  <div class="si-card-media" data-framer-name="Cover"><img src="${esc(a.image.src)}" alt="${esc(a.image.alt)}" loading="lazy"></div>
  <div class="si-card-body">
    <span class="si-eyebrow">${esc(a.category)}</span>
    <h3 class="si-card-title">${esc(a.title)}</h3>
    <p class="si-excerpt">${esc(a.excerpt)}</p>
    <div class="si-card-foot"><span class="si-meta">${fmtDate(a.publishedAt)}</span><span class="si-meta">${a.readMinutes} MIN</span></div>
  </div>
</a>`;

const blockHTML = (b) => {
  switch (b.type) {
    case "h2": return `<h2>${esc(b.text)}</h2>`;
    case "p": return `<p>${esc(b.text)}</p>`;
    case "ul": return `<ul>${b.items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>`;
    case "ol": return `<ol>${b.items.map((i) => `<li>${esc(i)}</li>`).join("")}</ol>`;
    case "callout": return `<div class="si-callout"><div class="si-callout-title">${esc(b.title)}</div><p>${esc(b.text)}</p></div>`;
    default: return "";
  }
};

const relatedFor = (a, n = 3) => {
  const same = sorted.filter((x) => x.slug !== a.slug && x.category === a.category);
  const others = sorted.filter((x) => x.slug !== a.slug && x.category !== a.category);
  return [...same, ...others].slice(0, n);
};

// --- listing page ---------------------------------------------------------
function listingHTML() {
  const f = featured;
  const chips = [`<button class="si-chip is-active" data-cat="__all">ALL</button>`,
    ...CATEGORIES.map((c) => `<button class="si-chip" data-cat="${esc(c)}">${esc(c)}</button>`)].join("");
  const cards = rest.map(cardHTML).join("\n");
  const listingScript = `
<script>
(function(){
  var cards=Array.prototype.slice.call(document.querySelectorAll('.si-card'));
  var chips=Array.prototype.slice.call(document.querySelectorAll('.si-chip'));
  var input=document.getElementById('si-q');
  var count=document.getElementById('si-count');
  var empty=document.getElementById('si-empty');
  var more=document.getElementById('si-more');
  var PAGE=12, shown=PAGE, cat='__all', q='';
  function apply(){
    var nq=q.trim().toLowerCase(), visible=[];
    cards.forEach(function(c){
      var ok=(cat==='__all'||c.getAttribute('data-cat')===cat)&&(!nq||c.getAttribute('data-search').indexOf(nq)>-1);
      c.classList.toggle('si-hide',!ok);
      if(ok)visible.push(c);
    });
    var filtering = cat!=='__all'||nq;
    var limit = filtering ? visible.length : Math.min(shown,visible.length);
    visible.forEach(function(c,i){c.classList.toggle('si-hide',i>=limit);});
    var shownCount=Math.min(limit,visible.length);
    count.textContent='SHOWING '+shownCount+' OF '+visible.length+' ARTICLES'+(filtering?' (FILTERED)':'')+' · ${ARTICLES.length} TOTAL';
    empty.classList.toggle('is-visible',visible.length===0);
    if(more)more.style.display=(visible.length>limit)?'':'none';
  }
  chips.forEach(function(ch){ch.addEventListener('click',function(){
    chips.forEach(function(x){x.classList.remove('is-active')});ch.classList.add('is-active');
    cat=ch.getAttribute('data-cat');apply();
  })});
  if(input)input.addEventListener('input',function(){q=input.value;shown=PAGE;apply();});
  if(more)more.addEventListener('click',function(){shown+=PAGE;apply();more.scrollIntoView({behavior:'smooth',block:'nearest'});});
  apply();
})();
</script>`;
  return `
<div class="si-page">
<section class="si-article-head" style="padding-bottom:0">
  <div class="si-wrap">
    ${kicker("LOOKSY / SECURITY INSIGHTS")}
    <h1 class="si-h1" style="font-size:clamp(52px,7.5vw,110px)">SECURITY<br>INSIGHTS</h1>
    <p class="si-lede">Verified cybersecurity news and practical safety guides — reported and explained for everyday readers, with sources you can check.</p>
  </div>
</section>
<section class="si-section" style="padding-top:56px">
  <div class="si-wrap">
    <a class="si-featured em-lift" href="/security-insights/${f.slug}" style="text-decoration:none;color:inherit">
      <div class="si-featured-media" data-framer-name="Cover"><img src="${esc(f.image.src)}" alt="${esc(f.image.alt)}"></div>
      <div class="si-featured-body">
        <span class="si-eyebrow">${esc(f.category)} · LATEST</span>
        <h2 class="si-title">${esc(f.title)}</h2>
        <p class="si-excerpt">${esc(f.excerpt)}</p>
        <div class="si-featured-meta"><span class="si-meta">${fmtDate(f.publishedAt)}</span><span class="si-meta">${f.readMinutes} MIN READ</span><span class="si-meta">${esc(f.author)}</span></div>
      </div>
    </a>
  </div>
</section>
<section class="si-section si-section--soft" style="padding-top:0">
  <div class="si-wrap">
    <div class="si-controls">
      <div class="si-search">
        <input id="si-q" type="text" placeholder="SEARCH ARTICLES, TAGS, TOPICS" autocomplete="off" aria-label="Search articles">
        <svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><line x1="16.5" y1="16.5" x2="21" y2="21"/></svg>
      </div>
      <div class="si-chips">${chips}</div>
    </div>
    <p class="si-count" id="si-count"></p>
    <div class="si-grid" id="si-grid">
${cards}
    </div>
    <div class="si-empty" id="si-empty">
      <h3>No articles found</h3>
      <p class="si-excerpt" style="margin:0 auto 28px;max-width:420px">Try a different search term or category — or clear the filters to see all ${ARTICLES.length} articles.</p>
      <button class="si-btn si-btn--ghost" id="si-clear" type="button">CLEAR SEARCH &amp; FILTERS</button>
    </div>
    <div class="si-btnrow"><button class="si-btn" id="si-more" type="button">LOAD MORE ARTICLES</button></div>
  </div>
</section>
<script>
(function(){var b=document.getElementById('si-clear');if(b)b.addEventListener('click',function(){var i=document.getElementById('si-q');if(i)i.value='';document.querySelectorAll('.si-chip').forEach(function(c){c.classList.toggle('is-active',c.getAttribute('data-cat')==='__all')});document.querySelector('.si-chip[data-cat="__all"]').click();});})();
</script>
${listingScript}
</div>`;
}

// --- article page ---------------------------------------------------------
function articleHTML(a) {
  const rel = relatedFor(a);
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
    <img src="${esc(a.image.src)}" alt="${esc(a.image.alt)}">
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
${a.body.map(blockHTML).join("\n")}
    <div class="si-refs">
      <h2>REFERENCES &amp; SOURCES</h2>
      <ol>${a.references.map((r) => `<li><a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.label)}</a></li>`).join("")}</ol>
    </div>
    <div class="si-tags">${a.tags.map((t) => `<span class="si-tag">${esc(t)}</span>`).join("")}</div>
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

// --- head meta rewriting ---------------------------------------------------
function headFor(title, description, pagePath) {
  let h = stripRuntime(HEAD_PART);
  h = h.replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`);
  h = h.replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(description)}">`);
  h = h.replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(title)}">`);
  h = h.replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(description)}">`);
  h = h.replace(/<meta name="twitter:title" content="[^"]*">/, `<meta name="twitter:title" content="${esc(title)}">`);
  h = h.replace(/<meta name="twitter:description" content="[^"]*">/, `<meta name="twitter:description" content="${esc(description)}">`);
  h = h.replace(/<meta property="og:image" content="[^"]*">/, `<meta property="og:image" content="/assets/images/6sxXKL2mZtEUcXyAROQj9KvZkqg.png">`);
  h = h.replace(/<meta name="twitter:image" content="[^"]*">/, `<meta name="twitter:image" content="/assets/images/6sxXKL2mZtEUcXyAROQj9KvZkqg.png">`);
  h = h.replace("</head>", `${SI_CSS}\n<link rel="canonical" href="https://looksy.vercel.app${pagePath}">\n</head>`);
  return h;
}

const SITE_DESC =
  "LOOKSY Security Insights — verified cybersecurity news and practical online-safety guides with sources, explained for everyday readers.";

// --- emit ------------------------------------------------------------------
mkdirSync(OUT_DIR, { recursive: true });

const TAIL = stripRuntime(TAIL_PART);

writeFileSync(
  OUT_LISTING,
  headFor("Security Insights — LOOKSY", SITE_DESC, "/security-insights") + listingHTML() + TAIL,
  "utf8"
);

for (const a of ARTICLES) {
  writeFileSync(
    join(OUT_DIR, `${a.slug}.html`),
    headFor(`${a.title} — Security Insights | LOOKSY`, a.subtitle, `/security-insights/${a.slug}`) +
      articleHTML(a) +
      TAIL,
    "utf8"
  );
}

console.log(`Wrote listing + ${ARTICLES.length} article pages.`);
