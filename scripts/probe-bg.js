const puppeteer = require('puppeteer-core');
(async () => {
  const b = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new' });
  const p = await b.newPage(); await p.setViewport({ width: 1440, height: 900 });
  await p.goto('http://localhost:3002/about', { waitUntil: 'networkidle0', timeout: 90000 });
  await new Promise(r => setTimeout(r, 8000));
  const d = await p.evaluate(() => {
    const out = {};
    const names = ['Page head', 'Principles', 'Team', 'Case studies', 'Book a demo'];
    out.secs = {};
    for (const n of names) {
      const el = document.querySelector(`[data-framer-name="${n}"]`);
      if (el) { const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); out.secs[n] = { bg: cs.backgroundColor, top: Math.round(r.top + scrollY), h: Math.round(r.height) }; }
    }
    const core = document.querySelector('.ab-core');
    if (core) { const cs = getComputedStyle(core); const r = core.getBoundingClientRect(); out.abCore = { bg: cs.backgroundColor, top: Math.round(r.top + scrollY), h: Math.round(r.height) }; }
    const body = getComputedStyle(document.body); out.bodyBg = body.backgroundColor;
    const page = document.querySelector('.framer-VqtiJ'); out.pageBg = page ? getComputedStyle(page).backgroundColor : null;
    // what's directly behind ab-core? parent chain
    if (core) { let a = core.parentElement, chain = []; for (let i = 0; i < 5 && a; i++) { chain.push(a.tagName + '.' + (a.className || '').toString().slice(0, 40) + ' bg=' + getComputedStyle(a).backgroundColor); a = a.parentElement; } out.coreChain = chain; }
    return out;
  });
  console.log(JSON.stringify(d, null, 1));
  await b.close();
})();
