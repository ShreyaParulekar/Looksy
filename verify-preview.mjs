import puppeteer from 'puppeteer-core';
import path from 'path';
const R=(p)=>path.resolve(p);

const EXE = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const BASE = 'http://localhost:3000/threat-scanner';
const results = [];
const errors = [];

function ok(name, cond, extra = '') {
  results.push(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? ' — ' + extra : ''}`);
}

const browser = await puppeteer.launch({
  executablePath: EXE,
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu']
});
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900 });
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('requestfailed', r => { if (!r.url().includes('favicon')) errors.push('reqfail: ' + r.url()); });

await page.goto(BASE, { waitUntil: 'networkidle2', timeout: 30000 });
await page.click('.ts-tab[data-t="file"]');
await page.waitForSelector('#flF', { timeout: 5000 });

async function selectFile(path) {
  const input = await page.$('#flF');
  await input.uploadFile(path);
  // wait for the real info card (#flGo) or an error card
  await page.waitForFunction(() => {
    const i = document.getElementById('flInfo');
    if (!i || !i.innerHTML) return false;
    return !!i.querySelector('#flGo') || !!i.querySelector('#flPv') || i.innerText.includes('too large') || i.innerText.includes('empty') || i.innerText.includes('Could not');
  }, { timeout: 15000 }).catch(() => {});
  await new Promise(r => setTimeout(r, 300));
}

async function infoText() { return page.$eval('#flInfo', el => el.innerText).catch(() => ''); }
async function previewState() {
  return page.evaluate(() => {
    const ov = document.querySelector('.ts-pv-overlay');
    if (!ov) return { open: false };
    return {
      open: true,
      img: !!ov.querySelector('img.ts-pv-img'),
      iframe: !!ov.querySelector('iframe.ts-pv-frame'),
      audio: !!ov.querySelector('audio'),
      video: !!ov.querySelector('video'),
      pre: !!ov.querySelector('pre.ts-pv-text'),
      msg: ov.querySelector('.ts-pv-msg') ? ov.querySelector('.ts-pv-msg').innerText.slice(0, 120) : '',
      title: ov.querySelector('.ts-pv-title') ? ov.querySelector('.ts-pv-title').innerText : ''
    };
  });
}
async function openPreview() {
  await page.click('#flPv');
  await new Promise(r => setTimeout(r, 900));
}
async function closePreview() {
  await page.click('.ts-pv-x');
  await new Promise(r => setTimeout(r, 300));
}
async function blobUrls() {
  return page.evaluate(() => performance.getEntriesByType('resource').filter(r => r.name.startsWith('blob:')).length);
}

// 1. PNG
await selectFile(R('.tmp-test.png'));;
let t = await infoText();
ok('png info card', t.includes('test.png') && t.includes('PNG image') && t.includes('START SCAN'), t.replace(/\n/g, ' | ').slice(0, 140));
await openPreview();
let p = await previewState();
ok('png preview img', p.open && p.img, JSON.stringify(p));
await closePreview();
ok('png preview closes', (await previewState()).open === false);

// 2. JPEG
await selectFile(R('.tmp-test.jpg'));;
t = await infoText();
ok('jpg info card', t.includes('JPEG image'), t.replace(/\n/g, ' | ').slice(0, 120));
await openPreview();
p = await previewState();
ok('jpg preview img', p.open && p.img, JSON.stringify(p));
await closePreview();

// 3. PDF
await selectFile(R('.tmp-invoice.pdf'));;
t = await infoText();
ok('pdf info card', t.includes('PDF document'), t.replace(/\n/g, ' | ').slice(0, 120));
await openPreview();
p = await previewState();
ok('pdf preview iframe', p.open && p.iframe, JSON.stringify(p));
await closePreview();

// 4. text
await selectFile(R('.tmp-note.txt'));;
t = await infoText();
ok('txt info card', t.includes('txt') || t.includes('Unknown'), t.replace(/\n/g, ' | ').slice(0, 120));
await openPreview();
p = await previewState();
ok('txt preview pre', p.open && p.pre, JSON.stringify(p));
const txtContent = await page.$eval('.ts-pv-text', el => el.innerText).catch(() => '');
ok('txt content shown', txtContent.includes('LOOKSY test note'), txtContent.slice(0, 60));
await closePreview();

// 5. exe (MZ header)
await selectFile(R('.tmp-fake.exe'));;
t = await infoText();
ok('exe sniff detected', t.includes('Windows executable (PE)'), t.replace(/\n/g, ' | ').slice(0, 120));
await openPreview();
p = await previewState();
ok('exe preview blocked', p.open && !p.img && !p.iframe && p.msg.includes('Preview unavailable'), p.msg);
await closePreview();

// 6. unknown binary
await selectFile(R('.tmp-unknown.bin'));;
await openPreview();
p = await previewState();
ok('unknown preview blocked', p.open && p.msg.includes('Preview unavailable'), p.msg);
await closePreview();

// 7. html (active content)
await selectFile(R('.tmp-page.html'));;
await openPreview();
p = await previewState();
ok('html preview blocked', p.open && p.msg.includes('Preview unavailable') && !p.iframe, p.msg);
await closePreview();

// 8. corrupt png
await selectFile(R('.tmp-corrupt.png'));;
t = await infoText();
ok('corrupt png sniff', t.includes('PNG image'), t.replace(/\n/g, ' | ').slice(0, 100));
await openPreview();
await new Promise(r => setTimeout(r, 800));
p = await previewState();
ok('corrupt png graceful', p.open && (p.img || p.msg.includes('could not be rendered')), JSON.stringify(p).slice(0, 160));
await closePreview();

// 9. file change closes preview
await selectFile(R('.tmp-test.png'));;
await openPreview();
p = await previewState();
ok('preview reopened', p.open && p.img);
await selectFile(R('.tmp-note.txt'));; // change while preview open
p = await previewState();
ok('file change closes preview', p.open === false);

// 10. START SCAN → hash lookup → needs_upload consent
await selectFile(R('.tmp-note.txt'));;
await page.click('#flGo');
await page.waitForFunction(() => {
  const d = document.querySelector('.ts-detail');
  return d && (d.innerText.includes('UNVERIFIED') || d.innerText.includes('HARMLESS') || d.innerText.includes('MALICIOUS') || d.innerText.includes('PENDING'));
}, { timeout: 60000 }).catch(() => {});
await new Promise(r => setTimeout(r, 1000));
const report = await page.$eval('.ts-detail', el => el.innerText).catch(() => '');
ok('scan produces report', /UNVERIFIED|HARMLESS|MALICIOUS|SUSPICIOUS|PENDING/.test(report), report.slice(0, 100).replace(/\n/g, ' | '));
ok('no-report wording', report.includes('No existing VirusTotal report') || report.includes('unverified'), '');
const hasConsent = await page.$('#flUp') !== null;
ok('consent button present', hasConsent);
if (hasConsent) {
  const btn = await page.$eval('#flUp', el => el.innerText);
  ok('consent label', btn.includes('ANALYSE THIS FILE'), btn);
}
// cancel keeps unverified
if (hasConsent) {
  await page.click('#flNo');
  await new Promise(r => setTimeout(r, 500));
}

// 11. mobile
await page.setViewport({ width: 390, height: 844 });
await page.reload({ waitUntil: 'networkidle2' });
await page.click('.ts-tab[data-t="file"]');
await page.waitForSelector('#flF');
await selectFile(R('.tmp-test.png'));;
await openPreview();
p = await previewState();
const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
ok('mobile preview opens', p.open && p.img, JSON.stringify(p).slice(0, 100));
ok('mobile no h-overflow', !overflow);
await closePreview();

console.log(results.join('\n'));
console.log('\n--- console/page errors ---');
console.log(errors.length ? errors.join('\n') : 'none');
await browser.close();
