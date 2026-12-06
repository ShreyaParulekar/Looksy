const fs = require("fs");
const path = require("path");
const PUB = path.join(__dirname, "..");
const FILES = ["index", "about", "threat-scanner", "security-insights", "emergency-guide"];
const ext = new Set();
for (const f of FILES) {
  const s = fs.readFileSync(path.join(PUB, f + ".html"), "utf8");
  for (const m of s.matchAll(/https?:\/\/[^"' )<>\\]+/g)) ext.add(m[0].replace(/&amp;.*/, ""));
}
[...ext].sort().forEach((u) => console.log(u.slice(0, 120)));
