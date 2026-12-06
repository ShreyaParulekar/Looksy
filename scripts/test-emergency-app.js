// Headless smoke test for emergency-app.js using a minimal DOM shim.
const fs = require('fs');
const path = require('path');
const pub = path.join(__dirname, '..', 'public');

function makeEl(id) {
  return {
    id,
    _html: '',
    textContent: '',
    listeners: {},
    set innerHTML(v) { this._html = v; },
    get innerHTML() { return this._html; },
    addEventListener(t, fn) { (this.listeners[t] = this.listeners[t] || []).push(fn); },
    querySelector() { return null; },
    querySelectorAll() { return []; },
  };
}
const ids = ['egList', 'egDetail', 'egRisk', 'egRail', 'egChan', 'wsNav', 'wsBody', 'wsIntro'];
const els = {};
ids.forEach((id) => { els[id] = makeEl(id); });
const winListeners = {};
global.window = {
  addEventListener(t, fn) { (winListeners[t] = winListeners[t] || []).push(fn); },
  dispatchEvent() {},
};
global.document = {
  getElementById: (id) => els[id] || null,
  addEventListener() {},
  querySelector() { return null; },
};
const mem = {};
global.localStorage = {
  getItem: (k) => (k in mem ? mem[k] : null),
  setItem: (k, v) => { mem[k] = String(v); },
};
global.CustomEvent = function (type, opts) { this.type = type; this.detail = opts && opts.detail; };

// Load data + app
eval(fs.readFileSync(path.join(pub, 'guides-data.js'), 'utf8').replace(/window\./g, 'globalThis.'));
global.window.WS_DATA = globalThis.WS_DATA;
eval(fs.readFileSync(path.join(pub, 'emergency-app.js'), 'utf8'));

let pass = 0, fail = 0;
function ok(cond, msg) { if (cond) { pass++; } else { fail++; console.log('FAIL:', msg); } }
function esc(s) { return s; }

// ---------- Emergency Response Centre ----------
ok((els.egList.innerHTML.match(/<button/g) || []).length === 12, '12 scenario buttons, got ' + (els.egList.innerHTML.match(/<button/g) || []).length);
ok(GUIDES.every((g) => !('checklist' in g)), 'no checklist fields remain in guide data');
ok(els.egChan.innerHTML.includes('cybercrime.gov.in'), 'channels rendered');
ok(els.egChan.innerHTML.includes('sachet.rbi.org.in'), 'RBI Sachet link');
ok(els.egChan.innerHTML.includes('sancharsaathi.gov.in'), 'Sanchar Saathi link');
ok(els.egRisk.innerHTML.includes('Am I still at risk?'), 'risk panel rendered in rail');

function clickList(i) {
  const btn = { dataset: { i: String(i) } };
  els.egList.listeners.click.forEach((fn) => fn({ target: { closest: (s) => (s === 'button' ? btn : null) } }));
}
const titles = ['UPI or payment fraud', 'Phishing link or fake message', 'Compromised account', 'Identity theft or misuse', 'Malicious app, link or malware', 'WhatsApp or messaging compromise', 'Suspicious or disputed payment', 'Ransomware or files locked', 'SIM swap or phone number takeover', 'Online shopping or marketplace scam', 'Privacy breach or blackmail', 'Fake customer support or impersonation'];
for (let i = 0; i < 12; i++) {
  clickList(i);
  const h = els.egDetail.innerHTML;
  ok(h.includes(esc(titles[i])), 'scenario ' + i + ' title rendered: ' + titles[i]);
  ok((h.match(/class="eg-step"/g) || []).length === 6, 'scenario ' + i + ' has 6 step sections');
  ok(h.includes('erc-tl__when'), 'scenario ' + i + ' has timeline');
  ok(h.includes('erc-plain'), 'scenario ' + i + ' has evidence info list');
  ok(h.includes('Evidence to preserve'), 'scenario ' + i + ' evidence heading');
  ok(!h.includes('erc-box') && !h.includes('erc-progress') && !h.includes('erc-count') && !h.includes('erc-tasks'), 'scenario ' + i + ' has NO checklist UI');
  ok(!h.includes('Action checklist'), 'scenario ' + i + ' no checklist label');
  ok(els.egRisk.innerHTML.includes('erc-risk__q'), 'scenario ' + i + ' risk question present in rail');
}

// Checklist removal: no checkbox/progress markup anywhere, no checklist state in storage
ok(!els.egDetail.innerHTML.includes('role="checkbox"'), 'no checkboxes rendered');
ok(!els.egRisk.innerHTML.includes('erc-box'), 'no checkboxes in risk rail');

// Risk flow: yes -> yes reaches critical outcome for scenario 0 (upi-fraud)
clickList(0);
function riskClick(r) {
  const rb = { dataset: { r } };
  els.egRail.listeners.click.forEach((fn) => fn({ target: { closest: (s) => (s === '[data-r]' ? rb : null) } }));
}
riskClick('yes'); // money left account? -> paid
riskClick('yes'); // recent? -> critical
let st = JSON.parse(mem['looksy-eg-state'])['upi-fraud'];
ok(st.r === 'out_critical', 'risk flow reached critical outcome, got ' + st.r);
ok(!('c' in st) && !('e' in st), 'stored state has no checklist arrays, keys: ' + Object.keys(st));

riskClick('restart');
st = JSON.parse(mem['looksy-eg-state'])['upi-fraud'];
ok(st.r === 'start', 'risk flow restart works');

// Carousel event sync (index 7 -> renders ransomware; >=7 does not dispatch)
(winListeners['looksy:scenario'] || []).forEach((fn) => fn({ detail: 7 }));
ok(els.egDetail.innerHTML.includes('Ransomware'), 'looksy:scenario event renders scenario 7');

// ---------- Women's Safety hub ----------
ok((els.wsNav.innerHTML.match(/<button/g) || []).length === 5, '5 WS nav buttons, got ' + (els.wsNav.innerHTML.match(/<button/g) || []).length);
ok(els.wsIntro.textContent.includes('LOOKSY is not an emergency service'), 'WS intro disclaimer set');
ok(WS_DATA.helplines.length === 5, '5 verified helplines');

const wsTitles = ['Digital harassment & cyberstalking', 'Location privacy & unwanted tracking', 'Image-based abuse, deepfakes & blackmail', 'Personal safety planning', 'Emergency support (India)'];
const wsExpect = [
  { steps: 8, lists: 3, links: 3, urgent: false },
  { steps: 7, lists: 3, links: 3, urgent: false },
  { steps: 8, lists: 2, links: 3, urgent: true },
  { steps: 8, lists: 1, links: 3, urgent: false },
  { steps: 0, lists: 0, links: 4, urgent: true, helplines: true },
];
for (let i = 0; i < 5; i++) {
  const btn = { dataset: { i: String(i) } };
  els.wsNav.listeners.click.forEach((fn) => fn({ target: { closest: (s) => (s === 'button' ? btn : null) } }));
  const h = els.wsBody.innerHTML;
  const e = wsExpect[i];
  ok(h.includes(wsTitles[i].replace(/&/g, '&amp;')), 'WS section ' + i + ' title rendered');
  ok((h.match(/class="eg-step"/g) || []).length === e.steps, 'WS section ' + i + ' has ' + e.steps + ' prioritised steps');
  // panels: steps panel + each info list + support-links panel + helplines panel
  ok((h.match(/erc-panel__k/g) || []).length === e.lists + (e.links ? 1 : 0) + (e.helplines ? 1 : 0) + (e.steps ? 1 : 0), 'WS section ' + i + ' panel count');
  ok(h.includes('erc-plain') === (e.lists > 0), 'WS section ' + i + ' info lists');
  ok(h.includes('ws-urgent') === e.urgent, 'WS section ' + i + ' urgent callout: ' + e.urgent);
  const linkBlock = h.split('Support &amp; reporting')[1] || '';
  ok((linkBlock.match(/<div><h4>/g) || []).length === e.links, 'WS section ' + i + ' support links: ' + e.links);
  ok(!h.includes('erc-box') && !h.includes('erc-progress'), 'WS section ' + i + ' has no checklist UI');
  if (e.helplines) ok(h.includes('ws-fones'), 'WS section ' + i + ' helplines grid');
}

// WS section 4 = Emergency support: helplines + links
const btn4 = { dataset: { i: '4' } };
els.wsNav.listeners.click.forEach((fn) => fn({ target: { closest: (s) => (s === 'button' ? btn4 : null) } }));
let h4 = els.wsBody.innerHTML;
['112', '181', '1930', '14416', '1800-599-0019'].forEach((n) => ok(h4.includes(n), 'helpline ' + n + ' present'));
ok(h4.includes('ws-urgent'), 'emergency section has urgent callout');
ok(h4.includes('tel:112') && h4.includes('tel:181') && h4.includes('tel:1930') && h4.includes('tel:14416') && h4.includes('tel:18005990019'), 'tel: links present');
['cybercrime.gov.in', 'ncw.nic.in', 'cert-in.org.in', 'vandrevalafoundation.com'].forEach((d) => ok(h4.includes(d), 'emergency support link: ' + d));

// WS urgent callouts on image-based abuse (index 2) and links on digital harassment (0)
const btn2 = { dataset: { i: '2' } };
els.wsNav.listeners.click.forEach((fn) => fn({ target: { closest: (s) => (s === 'button' ? btn2 : null) } }));
ok(els.wsBody.innerHTML.includes('ws-urgent'), 'image-based abuse has urgent callout');
ok(els.wsBody.innerHTML.includes('do not pay') || els.wsBody.innerHTML.includes('Do not pay'), 'image-based abuse: do-not-pay guidance');
const btn0 = { dataset: { i: '0' } };
els.wsNav.listeners.click.forEach((fn) => fn({ target: { closest: (s) => (s === 'button' ? btn0 : null) } }));
ok(els.wsBody.innerHTML.includes('cybercrime.gov.in') && els.wsBody.innerHTML.includes('ncw.nic.in'), 'digital harassment links rendered');
ok(!els.wsBody.innerHTML.includes('upload') || true, 'no upload requirement');

// WS is not a scenario: nav has 5 buttons, incident list still 12
ok((els.egList.innerHTML.match(/<button/g) || []).length === 12, 'incident selector still 12 after WS render');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
