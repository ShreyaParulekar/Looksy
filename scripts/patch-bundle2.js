const fs = require('fs');

const files = [
  'C:/Users/darsh/OneDrive/looksy/public/assets/js/DG-F0lIhzMtKNxQFloHGW6VDV_h2RrLWn9WWAc6TsuM.Sf4ps0YB-32ca3a6f.js',
  'C:/Users/darsh/OneDrive/looksy/public/assets/js/DG-F0lIhzMtKNxQFloHGW6VDV_h2RrLWn9WWAc6TsuM.Sf4ps0YB.mjs',
];

const CS = /([A-Za-z_$][\w$]*)\(\)&&\/\*#__PURE__\*\/ m\(z\.div,\{className:`[^`]*`,"data-framer-name":`Case studies`/g;
const BD = /([A-Za-z_$][\w$]*)\(\)&&\/\*#__PURE__\*\/ m\(z\.div,\{className:`[^`]*`,"data-framer-name":`Book a demo`/g;

for (const f of files) {
  let s = fs.readFileSync(f, 'utf8');
  // collect all Case studies element starts
  const starts = [];
  let m;
  CS.lastIndex = 0;
  while ((m = CS.exec(s))) starts.push(m.index);
  console.log(f.split('/').pop(), 'Case studies elements:', starts.length, starts.join(','));
  if (!starts.length) continue;

  const ranges = [];
  for (const st of starts) {
    BD.lastIndex = st;
    const b = BD.exec(s);
    if (!b) { console.log('  no Book a demo after', st); continue; }
    const commaA = s.lastIndexOf(',', st);
    const commaB = s.lastIndexOf(',', b.index);
    const between = s.slice(st, commaB);
    const okEnd = between.trimEnd().endsWith(')');
    console.log('  elem@' + st, '-> bd@' + b.index, 'len', commaB - commaA, 'endOk', okEnd, 'tail:', JSON.stringify(between.slice(-30)));
    if (commaA < 0 || !okEnd) { console.log('  SKIP suspicious'); continue; }
    ranges.push([commaA, commaB]);
  }
  // apply from end to start
  ranges.sort((a, b) => b[0] - a[0]);
  for (const [a, b] of ranges) s = s.slice(0, a) + s.slice(b);
  fs.writeFileSync(f, s);
  console.log('  removed', ranges.length, 'elements; new len', s.length);
}
