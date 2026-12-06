const fs = require('fs');

const files = [
  'C:/Users/darsh/OneDrive/looksy/public/assets/js/DG-F0lIhzMtKNxQFloHGW6VDV_h2RrLWn9WWAc6TsuM.Sf4ps0YB-32ca3a6f.js',
  'C:/Users/darsh/OneDrive/looksy/public/assets/js/DG-F0lIhzMtKNxQFloHGW6VDV_h2RrLWn9WWAc6TsuM.Sf4ps0YB.mjs',
];

const A = 're()&&/*#__PURE__*/ m(z.div,{className:`framer-12ficye hidden-1z0hbra hidden-1n8mwen`,"data-framer-name":`Case studies`';
const B = 're()&&/*#__PURE__*/ m(z.div,{className:`framer-fw9pmq hidden-1z0hbra hidden-1n8mwen`,"data-framer-name":`Book a demo`';

for (const f of files) {
  let s = fs.readFileSync(f, 'utf8');
  const a = s.indexOf(A);
  if (a < 0) { console.log(f, 'ANCHOR A NOT FOUND'); continue; }
  const b = s.indexOf(B, a);
  if (b < 0) { console.log(f, 'ANCHOR B NOT FOUND'); continue; }
  // a = start of 're()&&' for Case studies; element ends right before the ',' that precedes B's 're()&&'
  // verify separators
  console.log(f.split('/').pop(), 'a@', a, 'prev=', JSON.stringify(s.slice(a - 3, a)), 'b@', b, 'prevB=', JSON.stringify(s.slice(b - 3, b)));
  // find the comma before b (separator between the two elements)
  const commaB = s.lastIndexOf(',', b);
  // sanity: between a and commaB should be exactly the Case studies element expression
  const between = s.slice(a, commaB);
  console.log('  element length:', between.length, 'starts:', between.slice(0, 60), 'ends:', between.slice(-60));
  // remove ',reA' : from the comma before a through commaB (exclusive)
  const commaA = s.lastIndexOf(',', a);
  if (commaA < 0) { console.log('  no comma before A'); continue; }
  const ns = s.slice(0, commaA) + s.slice(commaB);
  fs.writeFileSync(f, ns);
  console.log('  removed', commaB - commaA, 'chars; new len', ns.length);
}
