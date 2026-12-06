const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");
const PUB = path.join(ROOT, "public");
const FILES = ["index", "about", "threat-scanner", "security-insights", "emergency-guide"];

const fonts = fs.readdirSync(path.join(PUB, "assets/fonts")).filter((f) => f.endsWith(".woff2"));
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

for (const f of FILES) {
  const p = path.join(PUB, f + ".html");
  let s = fs.readFileSync(p, "utf8");
  let replaced = 0;
  for (const fn of fonts) {
    const re = new RegExp("https://fonts\\.gstatic\\.com/s/[^\"' )<>]*" + escRe(fn), "g");
    const next = s.replace(re, "/assets/fonts/" + fn);
    if (next !== s) replaced++;
    s = next;
  }
  // also localize preconnect links to gstatic (no longer needed)
  s = s.replace(/<link href="https:\/\/fonts\.gstatic\.com" rel="preconnect"[^>]*>/g, "");
  fs.writeFileSync(p, s);
  console.log(f, "font-files-replaced:", replaced, "remaining gstatic:", (s.match(/fonts\.gstatic\.com/g) || []).length);
}
