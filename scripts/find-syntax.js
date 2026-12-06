const fs = require("fs");
const lines = fs.readFileSync("public/scanner-app.js", "utf8").split("\n");
for (let n = 0; n < lines.length; n++) {
  const l = lines[n];
  try { new Function(l); } catch (e) {
    console.log("line", n + 1, "FAIL:", e.message);
    // scan for unterminated string: track quotes
    let instr = false, q = "", esc = false;
    for (let i = 0; i < l.length; i++) {
      const c = l[i];
      if (esc) { esc = false; continue; }
      if (c === "\\") { esc = true; continue; }
      if (instr) { if (c === q) instr = false; continue; }
      if (c === "'" || c === '"' || c === "`") { instr = true; q = c; }
    }
    console.log("  ends inside string:", instr, instr ? "quote=" + q : "");
    console.log("  tail:", JSON.stringify(l.slice(-120)));
  }
}
