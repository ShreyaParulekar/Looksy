// One-off cleanup: localize CDN assets, strip Framer editor chrome, fix routes.
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const PUB = path.join(ROOT, "public");
const FILES = ["index", "about", "threat-scanner", "security-insights", "emergency-guide"];

// ---- Build remote->local asset map ----
const assetMap = JSON.parse(fs.readFileSync(path.join(ROOT, "asset-map.json"), "utf8"));
// remoteBase -> localPath ; remoteBase is URL up to '?' (query-insensitive)
const byBase = new Map();
for (const [remote, local] of Object.entries(assetMap)) {
  const base = remote.split("?")[0];
  if (!byBase.has(base)) byBase.set(base, local);
}
// additionally downloaded assets
const extra = [
  ["https://framerusercontent.com/images/ChEUUndYfGebpadGlOB6t1norU.png", "/assets/images/ChEUUndYfGebpadGlOB6t1norU.png"],
  ["https://framerusercontent.com/images/6sxXKL2mZtEUcXyAROQj9KvZkqg.png", "/assets/images/6sxXKL2mZtEUcXyAROQj9KvZkqg.png"],
  ["https://framerusercontent.com/images/5WTGEPnbc6N3eoBcNly6Sj4PSg.jpg", "/assets/images/5WTGEPnbc6N3eoBcNly6Sj4PSg.jpg"],
  ["https://framerusercontent.com/images/KmWeNyUrK0mn1Xh48iuDu4OHik.webp", "/assets/images/KmWeNyUrK0mn1Xh48iuDu4OHik.webp"],
  ["https://framerusercontent.com/images/tENSN0gsHC43unha0DV1f5DkJM.webp", "/assets/images/tENSN0gsHC43unha0DV1f5DkJM.webp"],
  ["https://framerusercontent.com/assets/aWsDpABDz5snh2RhA9fy9KluuHY.mp4", "/assets/videos/aWsDpABDz5snh2RhA9fy9KluuHY.mp4"],
  ["https://framerusercontent.com./assets/aWsDpABDz5snh2RhA9fy9KluuHY.mp4", "/assets/videos/aWsDpABDz5snh2RhA9fy9KluuHY.mp4"],
];
for (const f of fs.readdirSync(path.join(PUB, "assets/fonts"))) {
  if (!assetMap[[...byBase.keys()].find((k) => k.endsWith("/" + f))]) {
    // fonts already in map are skipped automatically below via byBase check
  }
}
for (const f of ["5vvr9Vy74if2I6bQbJvbw7SY1pQ", "EOr0mi4hNtlgWNn9if640EZzXCo", "Y9k9QrlZAqio88Klkmbd8VoMQc", "OYrD2tBIBPvoJXiIHnLoOXnY9M", "JeYwfuaPfZHQhEG8U5gtPDZ7WQ", "b6Y37FthZeALduNqHicBT6FutY"]) {
  extra.push([`https://framerusercontent.com/assets/${f}.woff2`, `/assets/fonts/${f}.woff2`]);
}
extra.push(
  ["https://framerusercontent.com/sites/68CBZHYYpnuajHuGmIv5xQ/searchIndex-mJldyZSfJRkD.json", "/assets/data/searchIndex-mJldyZSfJRkD.json"],
  ["https://framerusercontent.com/sites/68CBZHYYpnuajHuGmIv5xQ/searchIndex-Uqkl8obeW4zj.json", "/assets/data/searchIndex-Uqkl8obeW4zj.json"]
);
for (const [r, l] of extra) if (!byBase.has(r)) byBase.set(r, l);

// escape regex
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// build one regex per remote base: match base + optional ?query (query may contain &amp;)
const rules = [...byBase.entries()].map(([base, local]) => ({
  re: new RegExp(escRe(base) + "(?:\\?(?:[^\"'<>\\s)]|&(?!quot;|lt;|gt;))*)?", "g"),
  local,
}));
// sort longest base first so specific URLs win
rules.sort((a, b) => b.re.source.length - a.re.source.length);

function localize(s) {
  for (const { re, local } of rules) s = s.replace(re, local);
  return s;
}

// ---- Transformations ----
const NAV = [
  ['href="./index.html"', 'href="/"'],
  ['href="./about.html"', 'href="/about"'],
  ['href="./threat-scanner.html"', 'href="/threat-scanner"'],
  ['href="./security-insights.html"', 'href="/security-insights"'],
  ['href="./emergency-guide.html"', 'href="/emergency-guide"'],
  ['href="./"', 'href="/"'],
];

function clean(s, name) {
  let n = s;
  const before = n.length;

  // 1. localize framerusercontent + fonts.gstatic asset URLs
  n = localize(n);

  // 2. remove Framer analytics script tag
  n = n.replace(/<script async="" src="\.\/assets\/js\/script-81ba3be1\.js"[^>]*><\/script>/g, "");

  // 3. remove editorbar preload script
  n = n.replace(/<script>try\{if\(localStorage\.getItem\("__framer_force_showing_editorbar_since"\)\)[\s\S]*?<\/script>/g, "");

  // 4. remove badge container element
  n = n.replace(/<div id="__framer-badge-container">[\s\S]*?<\/div>/g, "");

  // 5. remove editorbar <style> block(s)
  n = n.replace(/<style[^>]*>(?:(?!<\/style>)[\s\S])*?#__framer-editorbar(?:(?!<\/style>)[\s\S])*?<\/style>/g, "");

  // 6. remove badge CSS rules + supports blocks inside remaining styles
  n = n.replace(/@supports \(z-index:calc\(infinity\)\)\{#__framer-badge-container\{[^}]*\}\}/g, "");
  n = n.replace(/#__framer-badge-container\{[^{}]*\}/g, "");

  // 7. nav routes
  for (const [a, b] of NAV) n = n.split(a).join(b);

  fs.writeFileSync(path.join(PUB, name + ".html"), n);
  console.log(name, before, "->", n.length);
}

for (const f of FILES) clean(fs.readFileSync(path.join(PUB, f + ".html"), "utf8"), f);
