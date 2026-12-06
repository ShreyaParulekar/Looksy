const puppeteer = require('puppeteer-core');
const BASE = 'http://localhost:3002';
let pass = 0, fail = 0;
const ok = (cond, name) => { if (cond) { pass++; } else { fail++; console.log('FAIL:', name); } };

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new'
  });

  // ---------- API feed ----------
  const apiRes = await fetch(BASE + '/api/insights/articles');
  const apiJson = await apiRes.json();
  const apiArticles = apiJson.articles || apiJson;
  ok(apiRes.status === 200, 'api status 200');
  ok(Array.isArray(apiArticles), 'api returns array');
  ok(apiArticles.length === 30, `api article count = ${apiArticles.length} (got ${apiArticles.length})`);
  ok(apiArticles.every(a => a.status === undefined || a.status === 'approved'), 'api only approved');

  // ---------- LISTING desktop ----------
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('requestfailed', r => errors.push('reqfail: ' + r.url() + ' ' + (r.failure() || {}).errorText));
  await page.goto(BASE + '/security-insights', { waitUntil: 'networkidle0', timeout: 60000 });
  await new Promise(r => setTimeout(r, 800));

  ok(await page.title() === 'Security Insights — LOOKSY', 'listing title');
  ok((await page.$('.si-next-update')) !== null, 'next-update pill exists');
  const pill = await page.$eval('.si-next-update', el => el.textContent.replace(/\s+/g, ' ').trim());
  ok(/Next feed refresh:/.test(pill) && /UTC/.test(pill), 'pill shows next feed refresh in UTC -> ' + pill);
  // next refresh must be a Monday 00:00 UTC (vercel.json cron "0 0 * * 1")
  const nextIso = await page.$eval('.si-next-update', el => el.getAttribute('data-next'));
  const nxt = new Date(nextIso);
  ok(nxt.getUTCDay() === 1 && nxt.getUTCHours() === 0 && nxt.getUTCMinutes() === 0, `next refresh is Monday 00:00 UTC -> ${nextIso}`);
  ok(nxt.getTime() > Date.now(), 'next refresh is in the future');
  ok(/reviewed by a human/.test(await page.$eval('.si-page', el => el.textContent)), 'pill note distinguishes refresh from approval');
  ok((await page.$('#si-q')) === null && (await page.$('.si-search')) === null, 'search input removed');
  ok((await page.$$('.si-featured')).length === 1, 'exactly one featured article');
  const cardCount = await page.$$eval('.si-card', els => els.length);
  ok(cardCount === 29, `29 regular cards (got ${cardCount})`);
  const chipCount = await page.$$eval('.si-chip', els => els.length);
  ok(chipCount === 8, `8 chips ALL+7 cats (got ${chipCount})`);
  const chipCats = await page.$$eval('.si-chip', els => els.map(e => e.getAttribute('data-cat')));
  ok(chipCats[0] === '__all', 'first chip is ALL');
  const countText = await page.$eval('#si-count', el => el.textContent);
  ok(/SHOWING 12 OF 29/.test(countText), 'initial shows 12 of 29 -> ' + countText);
  const visibleInitial = await page.$$eval('.si-card:not(.si-hide)', els => els.length);
  ok(visibleInitial === 12, `12 cards visible initially (got ${visibleInitial})`);

  // featured is newest approved
  const featHref = await page.$eval('.si-featured', el => el.getAttribute('href'));
  ok(/^\/security-insights\/[a-z0-9-]+$/.test(featHref), 'featured href clean -> ' + featHref);

  // LOAD MORE
  await page.click('#si-more');
  await new Promise(r => setTimeout(r, 300));
  const visibleAfter1 = await page.$$eval('.si-card:not(.si-hide)', els => els.length);
  ok(visibleAfter1 === 24, `24 after first load-more (got ${visibleAfter1})`);
  await page.click('#si-more');
  await new Promise(r => setTimeout(r, 300));
  const visibleAfter2 = await page.$$eval('.si-card:not(.si-hide)', els => els.length);
  ok(visibleAfter2 === 29, `29 after second load-more (got ${visibleAfter2})`);
  const moreVisible = await page.$eval('#si-more', el => el.style.display !== 'none' && getComputedStyle(el).display !== 'none');
  ok(!moreVisible, 'load-more hidden when all shown');

  // CATEGORY FILTERS — click each chip, verify visible cards match data-cat
  const cats = chipCats.slice(1);
  for (const cat of cats) {
    await page.evaluate(c => {
      document.querySelector('.si-chip[data-cat="' + c + '"]').click();
    }, cat);
    await new Promise(r => setTimeout(r, 200));
    const vis = await page.$$eval('.si-card:not(.si-hide)', els => els.map(e => e.getAttribute('data-cat')));
    const allMatch = vis.every(c => c === cat);
    ok(allMatch && vis.length > 0, `filter ${cat}: ${vis.length} cards all matching`);
  }
  // back to ALL
  await page.click('.si-chip[data-cat="__all"]');
  await new Promise(r => setTimeout(r, 200));

  // SEARCH REMOVED — no input, no filtering; category chips still work
  ok((await page.$('#si-q')) === null, 'no search input in DOM');
  ok((await page.$eval('#si-empty', el => el.classList.contains('is-visible'))) === false, 'empty state hidden normally');
  // empty-state reset button still returns to ALL
  await page.click('.si-chip[data-cat="Phishing & Scams"]');
  await new Promise(r => setTimeout(r, 200));
  const phishVis = await page.$$eval('.si-card:not(.si-hide)', els => els.length);
  ok(phishVis === 6, `phishing filter shows 6 (got ${phishVis})`);

  // images loaded + onerror fallback wired
  const imgs = await page.$$eval('.si-card-media img', els => els.map(e => ({ ok: e.complete && e.naturalWidth > 0, src: e.src.slice(0, 80), fb: e.getAttribute('onerror') || '' })));
  const badImgs = imgs.filter(i => !i.ok);
  ok(badImgs.length === 0, `all ${imgs.length} card images loaded (bad: ${JSON.stringify(badImgs.slice(0, 3))})`);
  ok(imgs.every(i => i.fb.includes('/assets/insights/fallback-')), 'every card image has topic-fallback onerror');
  const featImg = await page.$eval('.si-featured-media img', e => e.complete && e.naturalWidth > 0);
  ok(featImg, 'featured image loaded');
  // fallback assets exist
  for (const f of ['fallback-phishing','fallback-qr-scams','fallback-ransomware','fallback-data-breach','fallback-privacy','fallback-news','fallback-guide']) {
    const r = await fetch(BASE + '/assets/insights/' + f + '.svg');
    ok(r.status === 200, `fallback asset ${f}.svg -> ${r.status}`);
  }

  // overflow desktop
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  ok(overflow <= 0, `no horizontal overflow desktop (got ${overflow})`);

  // nav present & transparent
  const navBg = await page.$eval('nav.framer-V4e9w', el => getComputedStyle(el).backgroundColor);
  ok(navBg === 'rgba(0, 0, 0, 0)', 'nav transparent -> ' + navBg);

  console.log('page errors:', JSON.stringify(errors.slice(0, 10)));
  ok(errors.filter(e => !/favicon|ERR_|net::|404/.test(e)).length === 0, 'no JS errors');
  await page.close();

  // ---------- ARTICLE PAGE ----------
  const slug = featHref.split('/').pop();
  const ap = await browser.newPage();
  await ap.setViewport({ width: 1440, height: 900 });
  const aErrors = [];
  ap.on('pageerror', e => aErrors.push(e.message));
  ap.on('console', m => { if (m.type() === 'error') aErrors.push(m.text()); });
  const resp = await ap.goto(BASE + '/security-insights/' + slug, { waitUntil: 'networkidle0', timeout: 60000 });
  ok(resp.status() === 200, `article ${slug} 200`);
  ok((await ap.$('.si-article-head .si-title')) !== null, 'article title renders');
  ok((await ap.$$('.si-meta-row span')).length >= 3, 'meta row present');
  const bodyParas = await ap.$$eval('.si-body p, .si-body h2, .si-body li', els => els.length);
  ok(bodyParas > 3, `article body has content blocks (${bodyParas})`);
  const refs = await ap.$$eval('.si-refs a', els => els.map(e => ({ href: e.href, text: e.textContent.trim().slice(0, 40) })));
  ok(refs.length > 0 && refs.every(r => /^https?:/.test(r.href)), `references links valid (${refs.length})`);
  const shareHrefs = await ap.$$eval('.si-share a[data-share]', els => els.map(e => e.getAttribute('href')));
  ok(shareHrefs.every(h => /^https:\/\//.test(h)), 'share links populated -> ' + JSON.stringify(shareHrefs));
  ok((await ap.$('#si-copy')) !== null, 'copy link button exists');
  const related = await ap.$$eval('.si-related .si-card', els => els.length);
  ok(related === 3, `3 related articles (got ${related})`);
  const relatedHref = await ap.$eval('.si-related .si-card', el => el.getAttribute('href'));
  ok(relatedHref !== '/security-insights/' + slug, 'related excludes self');
  const aOverflow = await ap.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  ok(aOverflow <= 0, `no horizontal overflow article (got ${aOverflow})`);
  console.log('article errors:', JSON.stringify(aErrors.slice(0, 5)));
  await ap.close();

  // ---------- 404s ----------
  for (const bad of ['/security-insights/definitely-not-a-real-slug-xyz', '/security-insights/BAD SLUG!!', '/security-insights/' + 'a'.repeat(200)]) {
    const r = await fetch(BASE + bad);
    ok(r.status === 404, `${bad.slice(0, 50)} -> 404 (got ${r.status})`);
    const t = await r.text();
    ok(t.includes('ARTICLE NOT FOUND'), '404 page renders not-found content');
  }

  // ---------- MOBILE ----------
  const mp = await browser.newPage();
  await mp.setViewport({ width: 390, height: 844, isMobile: true });
  const mErrors = [];
  mp.on('pageerror', e => mErrors.push(e.message));
  await mp.goto(BASE + '/security-insights', { waitUntil: 'networkidle0', timeout: 60000 });
  await new Promise(r => setTimeout(r, 800));
  const burgerVisible = await mp.$eval('.si-burger', el => getComputedStyle(el).display !== 'none');
  ok(burgerVisible, 'mobile burger visible');
  const desktopLinksHidden = await mp.$eval('.framer-13ggln', el => getComputedStyle(el).display === 'none');
  ok(desktopLinksHidden, 'desktop links hidden on mobile');
  await mp.click('.si-burger');
  await new Promise(r => setTimeout(r, 300));
  const drawerOpen = await mp.$eval('nav.framer-V4e9w', el => el.classList.contains('si-open'));
  ok(drawerOpen, 'drawer opens on burger click');
  const drawerLinks = await mp.$$eval('.si-drawer a', els => els.length);
  ok(drawerLinks === 6, `drawer has 6 links incl CTA (got ${drawerLinks})`);
  await mp.keyboard.press('Escape');
  await new Promise(r => setTimeout(r, 200));
  const drawerClosed = await mp.$eval('nav.framer-V4e9w', el => !el.classList.contains('si-open'));
  ok(drawerClosed, 'Escape closes drawer');
  const mOverflow = await mp.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  ok(mOverflow <= 0, `no horizontal overflow mobile listing (got ${mOverflow})`);
  // mobile article page
  const ma = await browser.newPage();
  await ma.setViewport({ width: 390, height: 844, isMobile: true });
  await ma.goto(BASE + '/security-insights/' + slug, { waitUntil: 'networkidle0', timeout: 60000 });
  await new Promise(r => setTimeout(r, 600));
  const maOverflow = await ma.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  ok(maOverflow <= 0, `no horizontal overflow mobile article (got ${maOverflow})`);
  console.log('mobile errors:', JSON.stringify(mErrors.slice(0, 5)));
  await mp.close(); await ma.close();

  // ---------- TABLET ----------
  const tp = await browser.newPage();
  await tp.setViewport({ width: 834, height: 1112 });
  await tp.goto(BASE + '/security-insights', { waitUntil: 'networkidle0', timeout: 60000 });
  await new Promise(r => setTimeout(r, 600));
  const tOverflow = await tp.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  ok(tOverflow <= 0, `no horizontal overflow tablet (got ${tOverflow})`);
  const gridCols = await tp.$eval('.si-grid', el => getComputedStyle(el).gridTemplateColumns.split(' ').length);
  ok(gridCols === 2, `tablet grid 2 cols (got ${gridCols})`);
  await tp.close();

  console.log(`\n==== ${pass} passed, ${fail} failed ====`);
  await browser.close();
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('FATAL', e); process.exit(1); });
