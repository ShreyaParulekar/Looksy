const puppeteer = require('puppeteer-core');
const fs = require('fs');
const OUT = process.env.TEMP + '/looksy-verify';
fs.mkdirSync(OUT, { recursive: true });

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: 'new', args: ['--no-sandbox'],
  });
  const problems = [];

  for (const [w, tag] of [[1440, 'desktop'], [390, 'mobile']]) {
    const page = await browser.newPage();
    const cdp = await page.createCDPSession();
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true }); // hard refresh
    await page.setViewport({ width: w, height: 900 });
    const apiStatus = [];
    const badResponses = [];
    page.on('response', r => {
      if (r.url().includes('/api/insights/articles')) apiStatus.push(r.status());
      else if (r.status() >= 400 && !r.url().includes('framerSiteId')) badResponses.push(r.status() + ' ' + r.url());
    });
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

    await page.goto('http://localhost:3002/about', { waitUntil: 'networkidle0', timeout: 90000 });
    // wait for real cards (API may cold-compile)
    await page.waitForFunction(() => document.querySelectorAll('.ab-si-card').length >= 5, { timeout: 60000 }).catch(() => {});
    // scroll the section into view so images fetch, then let them settle
    await page.evaluate(() => { const el = document.querySelector('.ab-si'); if (el) el.scrollIntoView({ block: 'center' }); });
    await new Promise(r => setTimeout(r, 3500));

    const data = await page.evaluate(() => {
      const si = document.querySelector('.ab-si');
      const core = document.querySelector('.ab-core');
      const cards = [...document.querySelectorAll('.ab-si-card')];
      const cardInfo = cards.map(c => {
        const r = c.getBoundingClientRect();
        const img = c.querySelector('.ab-si-media img');
        const title = c.querySelector('.ab-si-title');
        const ex = c.querySelector('.ab-si-ex');
        const meta = c.querySelector('.ab-si-meta');
        const tr = title ? title.getBoundingClientRect() : null;
        const er = ex ? ex.getBoundingClientRect() : null;
        const cr = c.getBoundingClientRect();
        return {
          href: c.getAttribute('href'),
          imgSrc: img ? img.getAttribute('src') : null,
          imgOk: img ? (img.complete && !!img.currentSrc) : false,
          imgBox: img ? (() => { const b = img.getBoundingClientRect(); return { w: Math.round(b.width), h: Math.round(b.height) }; })() : null,
          date: meta ? meta.children[0].textContent.trim() : null,
          cat: meta ? (meta.querySelector('.ab-si-cat') || {}).textContent : null,
          title: title ? title.textContent.trim() : null,
          excerpt: ex ? ex.textContent.trim().slice(0, 60) : null,
          titleInside: tr ? (tr.left >= cr.left - 1 && tr.right <= cr.right + 1 && tr.top >= cr.top - 1 && tr.bottom <= cr.bottom + 1) : null,
          exInside: er ? (er.left >= cr.left - 1 && er.right <= cr.right + 1 && er.top >= cr.top - 1 && er.bottom <= cr.bottom + 1) : null,
          cardBox: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
        };
      });
      // overlap check between cards
      const overlaps = [];
      for (let i = 0; i < cardInfo.length; i++) for (let j = i + 1; j < cardInfo.length; j++) {
        const a = cardInfo[i].cardBox, b = cardInfo[j].cardBox;
        const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
        const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
        if (ox > 2 && oy > 2) overlaps.push([i, j, ox, oy]);
      }
      // bg comparison: .ab-core/.ab-si vs nearest framer sibling section
      const framerSib = (() => { let n = si && si.previousElementSibling; while (n && !(n.getAttribute && n.getAttribute('data-framer-name'))) n = n.previousElementSibling; return n; })();
      const nextF = (() => { let n = si && si.nextElementSibling; while (n && n.classList && n.classList.contains('ab-si')) n = n.nextElementSibling; return n; })();
      return {
        cardCount: cards.length,
        emptyShown: (() => { const e = document.getElementById('abSiEmpty'); return e ? !e.hidden : null; })(),
        siBg: si ? getComputedStyle(si).backgroundColor : null,
        coreBg: core ? getComputedStyle(core).backgroundColor : null,
        pageBg: getComputedStyle(document.querySelector('.framer-s2EMP') || document.body).backgroundColor,
        neighborBg: framerSib ? getComputedStyle(framerSib).backgroundColor : null,
        demoBg: nextF ? getComputedStyle(nextF).backgroundColor : null,
        coreCards: document.querySelectorAll('.ab-core-card').length,
        coreCardBg: (() => { const c = document.querySelector('.ab-core-card'); return c ? getComputedStyle(c).backgroundColor : null; })(),
        sub: (() => { const s = document.querySelector('.ab-si-sub'); return s ? s.textContent.trim() : null; })(),
        h2: (() => { const h = document.querySelector('.ab-si-h'); return h ? h.textContent.trim() : null; })(),
        cardInfo, overlaps,
        overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth,
      };
    });

    console.log(`\n===== ${tag} (${w}px) =====`);
    console.log('API status:', apiStatus, '| cards:', data.cardCount, '| emptyShown:', data.emptyShown);
    console.log('bgs -> si:', data.siBg, '| core:', data.coreBg, '| neighbor:', data.neighborBg, '| page:', data.pageBg);
    console.log('coreCards:', data.coreCards, '| coreCardBg:', data.coreCardBg, '| sub:', JSON.stringify(data.sub));
    console.log('h2:', JSON.stringify(data.h2), '| overflowX:', data.overflowX, data.scrollW + '>' + data.clientW);
    console.log('card overlaps:', JSON.stringify(data.overlaps));
    data.cardInfo.forEach((c, i) => {
      const flags = [c.imgOk ? 'imgOK' : 'IMG-BAD', c.titleInside ? '' : 'TITLE-OUT', c.exInside === false ? 'EX-OUT' : ''].filter(Boolean).join(' ');
      console.log(` card${i}: ${c.titleInside ? 'in' : 'OUT'} ${flags} | ${c.date} | ${c.cat} | ${c.href} | img ${c.imgSrc && c.imgSrc.split('/').pop()} ${c.imgBox ? c.imgBox.w + 'x' + c.imgBox.h : '-'}`);
      if (!c.imgOk) problems.push(`${tag} card${i} image not loaded: ${c.imgSrc}`);
      if (c.titleInside === false) problems.push(`${tag} card${i} title outside card`);
      if (!c.href || !c.href.startsWith('/security-insights/')) problems.push(`${tag} card${i} bad href ${c.href}`);
      if (!c.date || !c.cat || !c.title) problems.push(`${tag} card${i} missing field`);
    });
    if (data.cardCount !== 3) problems.push(`${tag}: expected 3 cards, got ${data.cardCount}`);
    if (data.emptyShown) problems.push(`${tag}: empty fallback visible despite API data`);
    if (data.siBg !== 'rgb(231, 232, 233)') problems.push(`${tag}: si bg ${data.siBg}`);
    if (data.coreBg !== 'rgb(231, 232, 233)') problems.push(`${tag}: core bg ${data.coreBg}`);
    if (data.overflowX) problems.push(`${tag}: horizontal overflow`);
    if (data.overlaps.length) problems.push(`${tag}: card overlaps ${JSON.stringify(data.overlaps)}`);
    if (badResponses.length) problems.push(`${tag}: failed requests ${JSON.stringify(badResponses.slice(0, 5))}`);
    const realErrors = errors.filter(e => !/Failed to load resource/.test(e));
    if (realErrors.length) problems.push(`${tag}: console errors ${JSON.stringify(realErrors.slice(0, 3))}`);

    // screenshots: SI section + core areas
    const si = await page.$('.ab-si');
    if (si) {
      const box = await si.boundingBox();
      const y = Math.max(0, box.y - 60);
      await page.screenshot({ path: `${OUT}/si-${tag}.png`, clip: { x: 0, y, width: w, height: Math.min(box.height + 120, 1600) } });
    }
    const core = await page.$('.ab-core');
    if (core) {
      const box = await core.boundingBox();
      await page.screenshot({ path: `${OUT}/core-${tag}.png`, clip: { x: 0, y: Math.max(0, box.y - 40), width: w, height: Math.min(box.height + 80, 1200) } });
    }
    await page.close();
  }
  await browser.close();
  console.log('\nSCREENSHOTS:', OUT);
  console.log(problems.length ? 'PROBLEMS:\n- ' + problems.join('\n- ') : 'ALL CHECKS PASSED');
  process.exit(problems.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
