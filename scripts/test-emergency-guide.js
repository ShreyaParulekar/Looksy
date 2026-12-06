const puppeteer = require('puppeteer-core');
const BASE = 'http://localhost:3002';
let pass = 0, fail = 0;
const ok = (c, n) => { if (c) pass++; else { fail++; console.log('FAIL:', n); } };

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new'
  });

  // ---------- Emergency Guide: tabs ----------
  for (const vp of [{ width: 1440, height: 900, tag: 'desktop' }, { width: 390, height: 844, tag: 'mobile' }]) {
    const page = await browser.newPage();
    await page.evaluateOnNewDocument(() => { try { localStorage.clear(); } catch (e) {} });
    await page.setViewport({ width: vp.width, height: vp.height });
    const errors = [];
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
    page.on('requestfailed', r => errors.push('reqfail: ' + r.url()));
    await page.goto(BASE + '/emergency-guide', { waitUntil: 'networkidle0', timeout: 60000 });
    await new Promise(r => setTimeout(r, 1500));

    const d = await page.evaluate(() => ({
      tabs: document.querySelectorAll('.eg-tab').length,
      incVisible: !document.getElementById('panel-incidents').hidden,
      safeHidden: document.getElementById('panel-safety').hidden,
      listBtns: document.querySelectorAll('#egList button').length,
      detailSteps: document.querySelectorAll('#egDetail .eg-step').length,
      risk: !!document.querySelector('#egRisk .erc-risk'),
      chan: document.querySelectorAll('#egChan > div').length,
      checkboxes: document.querySelectorAll('.erc-box, [role="checkbox"], .erc-progress').length,
      wsNav: document.querySelectorAll('#wsNav button').length,
      wsBodyKids: document.getElementById('wsBody').children.length,
      carouselKids: document.querySelectorAll('#eg-carousel-root > *').length,
      carouselCanvas: !!document.querySelector('#eg-carousel-root canvas'),
      hOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
    }));

    ok(d.tabs === 2, `${vp.tag}: 2 tabs (got ${d.tabs})`);
    ok(d.incVisible && d.safeHidden, `${vp.tag}: incidents tab active by default`);
    ok(d.listBtns === 12, `${vp.tag}: 12 incident buttons (got ${d.listBtns})`);
    ok(d.detailSteps === 6, `${vp.tag}: 6 response steps (got ${d.detailSteps})`);
    ok(d.risk, `${vp.tag}: risk panel in rail`);
    ok(d.chan === 6, `${vp.tag}: 6 resource channels (got ${d.chan})`);
    ok(d.checkboxes === 0, `${vp.tag}: zero checkboxes/progress bars (got ${d.checkboxes})`);
    ok(d.wsNav === 5, `${vp.tag}: 5 WS nav buttons rendered (got ${d.wsNav})`);
    ok(d.wsBodyKids > 0, `${vp.tag}: WS content pre-rendered`);
    ok(d.carouselKids > 0 || d.carouselCanvas, `${vp.tag}: carousel mounted`);
    ok(!d.hOverflow, `${vp.tag}: no horizontal overflow`);

    // Switch to Women's Safety tab
    await page.evaluate(() => document.querySelector('[data-tab="safety"]').click());
    await new Promise(r => setTimeout(r, 400));
    const t1 = await page.evaluate(() => ({
      incHidden: document.getElementById('panel-incidents').hidden,
      safeVisible: !document.getElementById('panel-safety').hidden,
      safeOn: document.querySelector('[data-tab="safety"]').classList.contains('on'),
      incOff: !document.querySelector('[data-tab="incidents"]').classList.contains('on'),
      wsTitle: (document.querySelector('#wsBody .ws-title') || {}).textContent || '',
      hash: location.hash
    }));
    ok(t1.incHidden && t1.safeVisible, `${vp.tag}: safety panel shown after tab click`);
    ok(t1.safeOn && t1.incOff, `${vp.tag}: tab active states swapped`);
    ok(t1.wsTitle.includes('Digital harassment'), `${vp.tag}: WS content visible (${t1.wsTitle})`);
    ok(t1.hash === '#women-safety', `${vp.tag}: hash updated (${t1.hash})`);

    // Switch back
    await page.evaluate(() => document.querySelector('[data-tab="incidents"]').click());
    await new Promise(r => setTimeout(r, 300));
    const t2 = await page.evaluate(() => ({
      inc: !document.getElementById('panel-incidents').hidden,
      safe: document.getElementById('panel-safety').hidden,
      steps: document.querySelectorAll('#egDetail .eg-step').length
    }));
    ok(t2.inc && t2.safe && t2.steps === 6, `${vp.tag}: back to incidents, content intact`);

    // WS subsection deep link
    await page.goto(BASE + '/emergency-guide?tab=women&ws=image-based-abuse', { waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 1200));
    const dl = await page.evaluate(() => ({
      safe: !document.getElementById('panel-safety').hidden,
      title: (document.querySelector('#wsBody .ws-title') || {}).textContent || '',
      urgent: !!document.querySelector('#wsBody .ws-urgent'),
      helplines: document.querySelectorAll('#wsBody .ws-fones__num').length
    }));
    ok(dl.safe, `${vp.tag}: ?tab=women opens safety tab`);
    ok(dl.title.includes('Image-based abuse'), `${vp.tag}: ?ws= deep-links subsection (got "${dl.title}")`);
    ok(dl.urgent, `${vp.tag}: image-based abuse urgent callout`);
    ok(dl.helplines === 0, `${vp.tag}: non-emergency section has no helpline grid`);

    // Emergency support section via deep link
    await page.goto(BASE + '/emergency-guide?tab=women&ws=emergency-support', { waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 1000));
    const es = await page.evaluate(() => [...document.querySelectorAll('#wsBody .ws-fones__num')].map(n => n.textContent));
    ok(es.join(',') === '112,181,1930,14416,1800-599-0019', `${vp.tag}: 5 helplines (got ${es})`);

    // Incident selector still works inside tab
    await page.goto(BASE + '/emergency-guide', { waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 1200));
    await page.evaluate(() => document.querySelectorAll('#egList button')[7].click());
    await new Promise(r => setTimeout(r, 200));
    const s7 = await page.evaluate(() => ({
      title: (document.querySelector('#egDetail h3') || {}).textContent || '',
      steps: document.querySelectorAll('#egDetail .eg-step').length,
      checkboxes: document.querySelectorAll('#egDetail [role="checkbox"], #egDetail .erc-box').length
    }));
    ok(s7.title.includes('Ransomware') && s7.steps === 6 && s7.checkboxes === 0, `${vp.tag}: scenario 7 ok, no checkboxes`);

    const realErrors = errors.filter(e => !/favicon|ERR_ABORTED|net::ERR/i.test(e));
    ok(realErrors.length === 0, `${vp.tag}: no console/page errors (${realErrors.slice(0, 3)})`);
    await page.close();
  }

  // ---------- Home page: Women's Safety band ----------
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });
    const errors = [];
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
    await page.goto(BASE + '/', { waitUntil: 'networkidle0', timeout: 60000 });
    await new Promise(r => setTimeout(r, 1800));
    const h = await page.evaluate(() => {
      const band = document.querySelector('.lk-ws');
      const r = band ? band.getBoundingClientRect() : null;
      return {
        band: !!band,
        topics: document.querySelectorAll('.lk-ws-topic').length,
        cta: (document.querySelector('.lk-ws-cta') || {}).getAttribute('href') || '',
        topicHrefs: [...document.querySelectorAll('.lk-ws-topic')].map(a => a.getAttribute('href')),
        beforeIntegrations: (() => { const i = document.querySelector('[data-framer-name="Integrations"]'); return band && i ? band.compareDocumentPosition(i) & Node.DOCUMENT_POSITION_FOLLOWING : false; })(),
        top: r ? Math.round(r.top) : -1
      };
    });
    ok(h.band, 'home: .lk-ws band rendered');
    ok(h.top > 0 && h.top < 14000, `home: band visible in page flow (top=${h.top})`);
    ok(h.topics === 5, `home: 5 topic links (got ${h.topics})`);
    ok(h.cta === '/emergency-guide?tab=women', `home: CTA links to safety tab (${h.cta})`);
    ok(h.topicHrefs.every(x => x && x.startsWith('/emergency-guide?tab=women')), 'home: topic links all target safety tab');
    ok(h.beforeIntegrations, 'home: band sits before Integrations section');
    const realErrors = errors.filter(e => !/favicon|ERR_ABORTED|net::ERR|Failed to load resource/i.test(e));
    ok(realErrors.length === 0, `home: no console errors (${realErrors.slice(0, 3)})`);
    await page.close();
  }

  // ---------- About page: core areas band ----------
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });
    const errors = [];
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
    await page.goto(BASE + '/about', { waitUntil: 'networkidle0', timeout: 60000 });
    await new Promise(r => setTimeout(r, 1500));
    const a = await page.evaluate(() => {
      const band = document.querySelector('.ab-core');
      const cards = [...document.querySelectorAll('.ab-core-card')];
      const cs = document.querySelector('[data-framer-name="Case studies"]');
      return {
        band: !!band,
        cards: cards.length,
        wsCard: cards.some(c => (c.getAttribute('href') || '').includes('tab=women')),
        hrefs: cards.map(c => c.getAttribute('href')),
        beforeCS: band && cs ? !!(band.compareDocumentPosition(cs) & Node.DOCUMENT_POSITION_FOLLOWING) : false,
        hOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
      };
    });
    ok(a.band, 'about: .ab-core band rendered');
    ok(a.cards === 4, `about: 4 core-area cards (got ${a.cards})`);
    ok(a.wsCard, 'about: Women\'s Safety card present');
    ok(a.hrefs.includes('/emergency-guide?tab=women'), 'about: WS card links to safety tab');
    ok(a.beforeCS, 'about: band sits before Case studies');
    ok(!a.hOverflow, 'about: no horizontal overflow');
    const realErrors = errors.filter(e => !/favicon|ERR_ABORTED|net::ERR|Failed to load resource/i.test(e));
    ok(realErrors.length === 0, `about: no console errors (${realErrors.slice(0, 3)})`);
    await page.close();
  }

  // About mobile check
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844 });
    await page.goto(BASE + '/about', { waitUntil: 'networkidle0', timeout: 60000 });
    await new Promise(r => setTimeout(r, 1200));
    const m = await page.evaluate(() => ({
      band: !!document.querySelector('.ab-core'),
      cards: document.querySelectorAll('.ab-core-card').length,
      hOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
    }));
    ok(m.band && m.cards === 4 && !m.hOverflow, `about mobile: band renders, no overflow (cards=${m.cards}, overflow=${m.hOverflow})`);
    await page.close();
  }

  await browser.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
