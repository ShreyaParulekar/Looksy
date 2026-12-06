const puppeteer = require('puppeteer-core');
const BASE = 'http://localhost:3002';
let pass = 0, fail = 0;
const ok = (c, n) => { if (c) pass++; else { fail++; console.log('FAIL:', n); } };

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new'
  });

  for (const vp of [{ width: 1440, height: 900, tag: 'desktop' }, { width: 390, height: 844, tag: 'mobile' }]) {
    const page = await browser.newPage();
    await page.setViewport({ width: vp.width, height: vp.height });
    const errors = [];
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
    await page.goto(BASE + '/threat-scanner', { waitUntil: 'networkidle0', timeout: 60000 });
    await new Promise(r => setTimeout(r, 1200));

    const d = await page.evaluate(() => ({
      hero: !!document.querySelector('.ts-hero .ts-h1'),
      h1: (document.querySelector('.ts-hero .ts-h1') || {}).textContent || '',
      tools: document.querySelectorAll('.ts-tool').length,
      toolNote: !!document.querySelector('.ts-tool-note'),
      tabs: document.querySelectorAll('#tsTabs .ts-tab').length,
      panels: document.querySelectorAll('#tsPanels .ts-panel').length,
      urlForm: !!document.getElementById('fU'),
      privacyUrl: (document.body.innerHTML.match(/VirusTotal/g) || []).length,
      hOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      heroTop: document.querySelector('.ts-hero') ? document.querySelector('.ts-hero').getBoundingClientRect().top : -1
    }));

    ok(d.hero, `${vp.tag}: hero heading present`);
    ok(/check before you click/i.test(d.h1), `${vp.tag}: hero headline ("${d.h1}")`);
    ok(d.tools === 3, `${vp.tag}: 3 tool cards (got ${d.tools})`);
    ok(d.toolNote, `${vp.tag}: disclosure note present`);
    ok(d.tabs === 3, `${vp.tag}: 3 scanner tabs (got ${d.tabs})`);
    ok(d.panels === 1, `${vp.tag}: active panel rendered (got ${d.panels})`);
    ok(d.urlForm, `${vp.tag}: URL panel is default`);
    ok(d.privacyUrl >= 5, `${vp.tag}: VirusTotal disclosures present (${d.privacyUrl})`);
    ok(!d.hOverflow, `${vp.tag}: no horizontal overflow`);
    ok(d.heroTop < 140, `${vp.tag}: hero close to nav (top=${Math.round(d.heroTop)})`);

    // Tool card → tab navigation
    if (vp.tag === 'desktop') {
      await page.click('[data-scan-goto="email"]');
      await new Promise(r => setTimeout(r, 400));
      const t = await page.evaluate(() => ({
        active: (document.querySelector('#tsTabs .ts-tab.on, #tsTabs .ts-tab.active') || {}).textContent || '',
        emailVisible: !!document.getElementById('eGo')
      }));
      ok(/email/i.test(t.active), `desktop: email tab activated by card ("${t.active.trim()}")`);
      ok(t.emailVisible, 'desktop: email panel reachable after card click');
      await page.click('[data-scan-goto="file"]');
      await new Promise(r => setTimeout(r, 300));
      const f = await page.evaluate(() => !!document.getElementById('flD'));
      ok(f, 'desktop: file panel activated by card');
    }

    ok(errors.length === 0, `${vp.tag}: no page/console errors (${errors.slice(0, 2).join(' | ')})`);
    await page.close();
  }

  await browser.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
