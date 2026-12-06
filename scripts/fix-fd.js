const fs = require("fs");
const p = "public/scanner-app.js";
const lines = fs.readFileSync(p, "utf8").split("\n");
lines[9] = `function fd(list){return '<div style="margin-top:16px">'+list.map(function(f){var c=f.severity==='critical'?'crit':f.severity==='warning'?'warn':'';var sev=f.severity==='critical'?'Critical':f.severity==='warning'?'Warning':'Note';var ic=f.severity==='info'?' info':'';return '<div class="ts-find '+c+'"><div class="l'+ic+'">'+sev+' \u00b7 '+esc(f.label)+'</div><p>'+esc(f.detail)+'</p></div>'}).join('')+'</div>'}`;
fs.writeFileSync(p, lines.join("\n"));
