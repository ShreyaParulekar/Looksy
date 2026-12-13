const puppeteer = require('puppeteer-core');
const BASE = process.argv[2] || 'https://looksy-umber.vercel.app';
const MOBILE = process.argv[3] === 'mobile';

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new'
  });
  const page = await browser.newPage();
  await page.setViewport(MOBILE
    ? { width: 390, height: 844, isMobile: true, hasTouch: true }
    : { width: 1440, height: 900 });
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('requestfailed', r => errors.push('reqfail: ' + r.url()));
  page.on('response', r => { if (r.status() >= 400) errors.push('http' + r.status() + ': ' + r.url()); });
  await page.goto(BASE + '/', { waitUntil: 'networkidle0', timeout: 60000 });
  await new Promise(r => setTimeout(r, 4000)); // let Framer hydrate

  const info = await page.evaluate(() => {
    const els = [...document.querySelectorAll('a[href]')];
    const a = els.find(x => /scan something suspicious/i.test(x.textContent || ''));
    if (!a) return { found: false };
    const r = a.getBoundingClientRect();
    return {
      found: true,
      href: a.getAttribute('href'),
      text: (a.textContent || '').trim(),
      visible: r.width > 0 && r.height > 0,
      rect: { x: r.x, y: r.y, w: r.width, h: r.height }
    };
  });
  console.log(JSON.stringify(info));
  if (!info.found || !info.visible) { console.log('ERRORS:', errors); await browser.close(); process.exit(1); }

  const handle = await page.evaluateHandle(() =>
    [...document.querySelectorAll('a[href]')].find(x => /scan something suspicious/i.test(x.textContent || ''))
  );
  await handle.asElement().click();
  await page.waitForNavigation({ waitUntil: 'networkidle0', timeout: 20000 }).catch(() => {});
  await new Promise(r => setTimeout(r, 1500));
  console.log('FINAL URL:', page.url());
  console.log('TITLE:', await page.title());
  console.log('ERRORS:', errors.slice(0, 10));
  await browser.close();
})();
