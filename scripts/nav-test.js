const puppeteer = require("puppeteer-core");

const BASE = "http://localhost:3000";
const PAGES = {
  "/": "LOOKSY",
  "/about": "About",
  "/threat-scanner": "Threat Scanner",
  "/security-insights": "Security Insights",
  "/emergency-guide": "Emergency Guide",
};
const MARKERS = {
  "/": "Look closer",
  "/about": "DIGITAL SAFETY SHOULD BE SIMPLE",
  "/threat-scanner": "Check before you click",
  "/security-insights": "insights worth knowing",
  "/emergency-guide": "know what to do",
};

(async () => {
  const browser = await puppeteer.launch({
    executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
    headless: "new",
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
    defaultViewport: { width: 1366, height: 900 },
  });
  const page = await browser.newPage();
  const errors = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`[${page.url()}] ${m.text().slice(0, 200)}`);
  });
  page.on("pageerror", (e) => errors.push(`[${page.url()}] PAGEERROR ${String(e).slice(0, 200)}`));
  page.on("requestfailed", (r) => errors.push(`[${page.url()}] REQFAIL ${r.url().slice(0, 120)} ${r.failure()?.errorText}`));

  // collect all internal nav links on home
  await page.goto(BASE + "/", { waitUntil: "networkidle2", timeout: 60000 });
  await new Promise((r) => setTimeout(r, 2500));
  const links = await page.evaluate(() =>
    [...document.querySelectorAll('a[href^="/"]')].map((a) => a.getAttribute("href"))
  );
  console.log("HOME LINKS:", JSON.stringify([...new Set(links)]));

  // direct-load each route, then click each nav link found on it
  for (const [path] of Object.entries(PAGES)) {
    await page.goto(BASE + path, { waitUntil: "networkidle2", timeout: 60000 });
    await new Promise((r) => setTimeout(r, 2000));
    const title = await page.title();
    const marker = await page.evaluate((mk) => document.body.innerText.includes(mk), MARKERS[path]);
    console.log(`LOAD ${path} -> title="${title}" marker=${marker}`);

    const navHrefs = await page.evaluate(() =>
      [...document.querySelectorAll('a[href^="/"]')].map((a) => ({ href: a.getAttribute("href"), text: a.textContent.trim().slice(0, 30) }))
    );
    const uniq = [...new Map(navHrefs.map((l) => [l.href, l])).values()];
    for (const l of uniq) {
      if (!PAGES[l.href]) continue;
      const before = errors.length;
      try {
        await Promise.all([
          page.waitForNavigation({ waitUntil: "networkidle2", timeout: 30000 }).catch(() => null),
          page.click(`a[href="${l.href}"]`).catch(async () => {
            await page.evaluate((h) => { const a = document.querySelector(`a[href="${h}"]`); a && a.click(); }, l.href);
          }),
        ]);
        await new Promise((r) => setTimeout(r, 2500));
        const url = new URL(page.url()).pathname;
        const marker = await page.evaluate((mk) => document.body.innerText.includes(mk), MARKERS[url] || "");
        const title = await page.title();
        const newErrs = errors.slice(before);
        console.log(`  CLICK ${l.href} ("${l.text}") -> url=${url} marker=${marker} title="${title}"${newErrs.length ? " ERRORS:" + newErrs.join(" | ") : ""}`);
      } catch (e) {
        console.log(`  CLICK ${l.href} -> EXCEPTION ${String(e).slice(0, 160)}`);
      }
      // go back to the page under test for next click
      await page.goto(BASE + path, { waitUntil: "networkidle2", timeout: 60000 }).catch(() => {});
      await new Promise((r) => setTimeout(r, 1200));
    }
  }

  console.log("\n=== CONSOLE/PAGE ERRORS ===");
  console.log(errors.length ? errors.slice(0, 40).join("\n") : "(none)");
  await browser.close();
})();
