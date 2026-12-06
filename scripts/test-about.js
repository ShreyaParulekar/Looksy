const puppeteer = require('puppeteer-core');
const BASE = 'http://localhost:3002';
let pass = 0, fail = 0;
const ok = (c, n) => { if (c) pass++; else { fail++; console.log('FAIL:', n); } };

const LEGACY = /Meridian Freight|Harlow & Pike|Corva Health|Atlas & Row|Northwind Grid|fewer manual exceptions|average loan review|on-shelf availability|forecast refresh|Case card|Case list|Spot a phishing link|UPI payment fraud|QR code scams|Securing your WhatsApp/i;

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new'
  });

  for (const vp of [{ width: 1440, height: 900, tag: 'desktop' }, { width: 834, height: 1112, tag: 'tablet' }, { width: 390, height: 844, tag: 'mobile' }]) {
    const page = await browser.newPage();
    await page.setViewport({ width: vp.width, height: vp.height });
    const errors = [];
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
    await page.goto(BASE + '/about', { waitUntil: 'networkidle0', timeout: 90000 });
    await new Promise(r => setTimeout(r, 9000)); // hydration + API fetch settle

    const d = await page.evaluate(() => {
      const sec = document.querySelector('.ab-si');
      const cards = [...document.querySelectorAll('.ab-si-card')];
      const core = document.querySelector('.ab-core');
      const coreCards = [...document.querySelectorAll('.ab-core-card')];
      const de = document.documentElement;
      // overlap check: any two cards' text blocks intersecting
      let overlaps = 0;
      for (let i = 0; i < cards.length; i++) for (let j = i + 1; j < cards.length; j++) {
        const a = cards[i].getBoundingClientRect(), b = cards[j].getBoundingClientRect();
        const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (ox > 4 && oy > 4) overlaps++;
      }
      // text clipped outside card?
      let clipped = 0;
      cards.forEach(c => {
        const cr = c.getBoundingClientRect();
        c.querySelectorAll('.ab-si-title,.ab-si-ex').forEach(t => {
          const tr = t.getBoundingClientRect();
          if (tr.right > cr.right + 2 || tr.left < cr.left - 2) clipped++;
        });
      });
      return {
        secExists: !!sec,
        secBg: sec ? getComputedStyle(sec).backgroundColor : '',
        cardCount: cards.length,
        hrefs: cards.map(c => c.getAttribute('href')),
        titles: cards.map(c => { const t = c.querySelector('.ab-si-title'); return t ? t.textContent : ''; }),
        cats: cards.map(c => { const t = c.querySelector('.ab-si-cat'); return t ? t.textContent : ''; }),
        dates: cards.map(c => { const t = c.querySelector('.ab-si-meta span'); return t ? t.textContent : ''; }),
        exs: cards.map(c => { const t = c.querySelector('.ab-si-ex'); return t ? t.textContent.length : 0; }),
        imgsOk: cards.map(c => { const i = c.querySelector('img'); if (!i) return false; const r = i.getBoundingClientRect(); return i.complete && r.width > 40 && r.height > 40; }),
        imgsSrc: cards.map(c => { const i = c.querySelector('img'); return i ? (i.getAttribute('src') || '').slice(-40) : ''; }),
        overlaps, clipped,
        coreExists: !!core,
        coreCards: coreCards.length,
        coreBg: core ? getComputedStyle(core).backgroundColor : '',
        wsBlack: core ? !!core.querySelector('.ab-core-card--ws') : null,
        wsCardBg: coreCards[3] ? getComputedStyle(coreCards[3]).backgroundColor : '',
        coreTop: core ? Math.round(core.getBoundingClientRect().top + scrollY) : -1,
        siTop: sec ? Math.round(sec.getBoundingClientRect().top + scrollY) : -1,
        legacyInDom: !!document.querySelector('[data-framer-name="Case card"],[data-framer-name="Case list"],[data-framer-name="Case studies"]'),
        hOverflow: de.scrollWidth > de.clientWidth + 1,
        scrollW: de.scrollWidth, clientW: de.clientWidth,
        emptyShown: !document.getElementById('abSiEmpty') ? 'missing' : !document.getElementById('abSiEmpty').hidden
      };
    });

    ok(d.secExists, `${vp.tag}: .ab-si section exists`);
    ok(d.secBg === 'rgb(231, 232, 233)', `${vp.tag}: SI section bg #E7E8E9 (got ${d.secBg})`);
    ok(d.cardCount === 3, `${vp.tag}: 3 article cards (got ${d.cardCount})`);
    ok(d.hrefs.every(h => /^\/security-insights\//.test(h)), `${vp.tag}: all cards link to articles (${d.hrefs[0]})`);
    ok(d.titles.every(t => t && t.length > 10), `${vp.tag}: real titles ("${(d.titles[0] || '').slice(0, 50)}")`);
    ok(d.cats.every(c => c && c.length > 2), `${vp.tag}: categories (${d.cats.join(' | ')})`);
    ok(d.dates.every(x => /\d{4}|\w{3} \d/.test(x)), `${vp.tag}: dates (${d.dates.join(' | ')})`);
    ok(d.exs.filter(Boolean).length >= 3, `${vp.tag}: excerpts present (${d.exs.join(',')})`);
    ok(!d.overlaps, `${vp.tag}: no overlapping cards (${d.overlaps})`);
    ok(d.clipped === 0, `${vp.tag}: no text clipped outside cards (${d.clipped})`);
    ok(d.coreExists && d.coreCards === 4, `${vp.tag}: core areas 4 cards`);
    ok(d.coreBg === 'rgb(231, 232, 233)', `${vp.tag}: core areas bg matches SI (${d.coreBg})`);
    ok(d.wsBlack === false, `${vp.tag}: no --ws black card class`);
    ok(d.wsCardBg === 'rgb(255, 255, 255)', `${vp.tag}: WS card white like others (${d.wsCardBg})`);
    ok(d.coreTop > 0 && d.siTop > d.coreTop, `${vp.tag}: core areas directly above SI (core@${d.coreTop} si@${d.siTop})`);
    ok(d.legacyInDom === false, `${vp.tag}: legacy Framer case-studies DOM gone`);
    const bodyHtml = await page.content();
    ok(!LEGACY.test(bodyHtml), `${vp.tag}: no legacy company names/content in DOM`);
    ok(!d.hOverflow, `${vp.tag}: no horizontal overflow (${d.scrollW} vs ${d.clientW})`);
    ok(d.emptyShown === false, `${vp.tag}: fallback notice hidden when API ok`);
    ok(errors.length === 0, `${vp.tag}: no page/console errors (${errors.slice(0, 2).join(' | ')})`);

    // images: scroll into view for lazy load
    await page.evaluate(async () => { for (const i of document.querySelectorAll('.ab-si-card img')) { i.scrollIntoView({ block: 'center' }); await new Promise(r => setTimeout(r, 300)); } });
    await new Promise(r => setTimeout(r, 2000));
    const imgs = await page.evaluate(() => [...document.querySelectorAll('.ab-si-card img')].map(i => i.complete && i.naturalWidth > 0));
    ok(imgs.every(Boolean), `${vp.tag}: all article images loaded (${imgs.filter(Boolean).length}/5)`);

    if (vp.tag === 'desktop') console.log('   titles:', d.titles.map(t => t.slice(0, 40)).join(' || '));
    await page.close();
  }

  // ---- API unavailable fallback ----
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });
    await page.setRequestInterception(true);
    page.on('request', r => { if (r.url().includes('/api/insights/articles')) r.abort(); else r.continue(); });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE + '/about', { waitUntil: 'networkidle0', timeout: 90000 });
    await new Promise(r => setTimeout(r, 9000));
    const d = await page.evaluate(() => ({
      cards: document.querySelectorAll('.ab-si-card').length,
      skels: document.querySelectorAll('.ab-si-skel').length,
      empty: document.getElementById('abSiEmpty') ? !document.getElementById('abSiEmpty').hidden : 'missing',
      emptyText: (document.getElementById('abSiEmpty') || {}).textContent || '',
      emptyLink: (document.querySelector('#abSiEmpty a') || {}).getAttribute ? document.querySelector('#abSiEmpty a').getAttribute('href') : ''
    }));
    ok(d.cards === 0 && d.skels === 0, `api-down: skeletons replaced, no cards (cards=${d.cards} skels=${d.skels})`);
    ok(d.empty === true, 'api-down: fallback notice shown');
    ok(/editorial review/i.test(d.emptyText), 'api-down: honest fallback copy');
    ok(d.emptyLink === '/security-insights', 'api-down: fallback links to insights');
    ok(errors.length === 0, `api-down: no page errors (${errors[0] || ''})`);
    await page.close();
  }

  await browser.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
