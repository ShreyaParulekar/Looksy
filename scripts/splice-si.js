const fs = require('fs');
const path = 'C:/Users/darsh/OneDrive/looksy/public/about.html';
let html = fs.readFileSync(path, 'utf8');
const section = fs.readFileSync('C:/Users/darsh/AppData/Local/Temp/ab-si-section.html', 'utf8').trim();

// 1. Replace legacy Case studies section (bytes found earlier: tagStart -> matching </div>)
const start = html.indexOf('<div class="framer-12ficye hidden-1z0hbra hidden-1n8mwen" data-framer-name="Case studies">');
if (start < 0) throw new Error('section start not found');
// tag-balance walk for matching </div>
const tok = /<div\b[^>]*>|<\/div>|<!--[\s\S]*?-->/g;
tok.lastIndex = start;
let m, depth = 0, end = -1;
while ((m = tok.exec(html))) {
  const t = m[0];
  if (t.startsWith('<!--')) continue;
  if (t.startsWith('<div')) { if (!t.endsWith('/>')) depth++; }
  else if (t === '</div>') { depth--; if (depth === 0) { end = m.index + t.length; break; } }
}
if (end < 0) throw new Error('section end not found');
console.log('replacing', start, '->', end, '(' + (end - start) + ' chars)');
console.log('context before:', html.slice(start - 60, start).replace(/\s+/g, ' '));
console.log('context after :', html.slice(end, end + 80).replace(/\s+/g, ' '));
html = html.slice(0, start) + section + html.slice(end);

// 2. Remove the old fillSI observer script entirely
const marker = html.indexOf('var artsCache');
if (marker < 0) throw new Error('old script not found');
const siStart = html.lastIndexOf('<script>', marker);
if (siStart < 0) throw new Error('script tag not found');
const siEnd = html.indexOf('</script>', siStart) + '</script>'.length;
console.log('removing old script', siStart, '->', siEnd);
html = html.slice(0, siStart) + html.slice(siEnd);

fs.writeFileSync(path, html);
console.log('done, new length', html.length);
