const puppeteer = require('puppeteer-core');
(async () => {
  const b = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new' });
  for (const w of [1440, 834, 390]) {
    const p = await b.newPage(); await p.setViewport({ width: w, height: 844 });
    await p.goto('http://localhost:3002/about', { waitUntil: 'networkidle0', timeout: 90000 });
    await new Promise(r => setTimeout(r, 8000));
    const d = await p.evaluate(() => {
      const sec = document.querySelector('[data-framer-name="Case studies"]');
      const list = document.querySelector('[data-framer-name="Case list"]');
      const r = sec ? sec.getBoundingClientRect() : null;
      const cs = sec ? getComputedStyle(sec) : null;
      const lr = list ? list.getBoundingClientRect() : null;
      return {
        secRect: r ? { t: Math.round(r.top + scrollY), h: Math.round(r.height), w: Math.round(r.width) } : null,
        secDisplay: cs && cs.display, secVis: cs && cs.visibility,
        listRect: lr ? { t: Math.round(lr.top + scrollY), h: Math.round(lr.height) } : null,
        card0text: (document.querySelector('[data-framer-name="Case card"] p') || {}).textContent || '',
        bodyScrollW: document.documentElement.scrollWidth
      };
    });
    console.log(w, JSON.stringify(d));
    await p.close();
  }
  await b.close();
})();
