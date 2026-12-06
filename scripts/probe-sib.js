const puppeteer = require('puppeteer-core');
(async () => {
  const b = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new' });
  const p = await b.newPage(); await p.setViewport({ width: 1440, height: 900 });
  await p.goto('http://localhost:3002/about', { waitUntil: 'networkidle0', timeout: 90000 });
  await new Promise(r => setTimeout(r, 8000));
  const d = await p.evaluate(() => {
    const core = document.querySelector('.ab-core');
    const out = { coreTop: Math.round(core.getBoundingClientRect().top + scrollY) };
    const info = el => { const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return { name: el.getAttribute('data-framer-name') || (el.className || '').toString().slice(0, 30), bg: cs.backgroundColor, top: Math.round(r.top + scrollY), h: Math.round(r.height) }; };
    out.prev = []; let n = core.previousElementSibling;
    for (let i = 0; i < 3 && n; i++) { out.prev.push(info(n)); n = n.previousElementSibling; }
    out.next = []; n = core.nextElementSibling;
    for (let i = 0; i < 3 && n; i++) { out.next.push(info(n)); n = n.nextElementSibling; }
    return out;
  });
  console.log(JSON.stringify(d, null, 1));
  await b.close();
})();
