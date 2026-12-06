const fs = require('fs');
const f = 'public/assets/js/toplevel-deps.DOiO0uIn-0f0e0916.js';
let s = fs.readFileSync(f, 'utf8');

const eg =
  '/*#__PURE__*/ u(R,{__fromCanvasComponent:!0,children:/*#__PURE__*/ u(i,{children:/*#__PURE__*/ u(B.p,{className:`framer-styles-preset-1qtq1tj`,"data-styles-preset":`D_8sUgzzP`,dir:`auto`,children:/*#__PURE__*/ u(O,{href:{webPageId:`YGbEgIvoZ`},motionChild:!0,nodeId:`izQONZ0Pw`,openInNewTab:!1,relValues:[],scopeId:`oTGD8v9UG`,smoothScroll:!1,children:/*#__PURE__*/ u(B.a,{children:`Emergency Guide`})})})}),className:`framer-clhebd`,"data-framer-name":`Link Customers`,fonts:[`Inter`],layoutDependency:N,layoutId:`izQONZ0Pw`,verticalAlignment:`top`,withExternalLayout:!0})';

const i = s.indexOf(eg);
if (i < 0) { console.error('nav EG link not found'); process.exit(1); }

const about = eg
  .split('webPageId:`YGbEgIvoZ`').join('webPageId:`VJApMTaQq`')
  .split('izQONZ0Pw').join('aB0utN4vD1x')
  .split('`Emergency Guide`').join('`About`')
  .split('`Link Customers`').join('`Link NavAbout`');

s = s.slice(0, i + eg.length) + ',' + about + s.slice(i + eg.length);

// Footer "Home" link wrongly uses the /about webPageId; point it at home.
const hi = s.indexOf('children:`Home`');
if (hi < 0) { console.error('Home label not found'); process.exit(1); }
const segStart = s.lastIndexOf('webPageId:`', hi);
const idEnd = s.indexOf('`', segStart + 'webPageId:`'.length);
const cur = s.slice(segStart + 'webPageId:`'.length, idEnd);
console.log('footer Home webPageId:', cur);
if (cur === 'VJApMTaQq') {
  s = s.slice(0, segStart) + 'webPageId:`augiA20Il`' + s.slice(idEnd + 1);
} else {
  console.error('unexpected id, aborting footer patch');
  process.exit(1);
}

fs.writeFileSync(f, s);
console.log('patched ok');
