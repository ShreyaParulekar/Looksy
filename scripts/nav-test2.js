const puppeteer = require("puppeteer-core");
const BASE = "http://localhost:3000";
const ROUTES = ["/", "/about", "/threat-scanner", "/security-insights", "/emergency-guide"];
const MARKERS = {
  "/": "Look closer",
  "/about": "DIGITAL SAFETY SHOULD BE SIMPLE",
  "/threat-scanner": "Check before you click",
  "/security-insights": "insights worth knowing",
  "/emergency-guide": "know what to do",
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const browser = await puppeteer.launch({
    executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
    headless: "new",
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
    defaultViewport: { width: 1366, height: 900 },
  });
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(`[${new URL(page.url()).pathname}] ${String(e).slice(0, 140)}`));

  for (const path of ROUTES) {
    await page.goto(BASE + path, { waitUntil: "networkidle2", timeout: 60000 }).catch((e) => console.log("GOTO FAIL", path, e.message));
    await sleep(2500);
    // collect candidate nav links: anchors whose href resolves to one of our routes
    const links = await page.evaluate((routes) => {
      const out = [];
      for (const a of document.querySelectorAll("a[href]")) {
        try {
          const u = new URL(a.getAttribute("href"), location.href);
          if (u.origin === location.origin && routes.includes(u.pathname)) {
            out.push({ sel: null, href: a.getAttribute("href"), path: u.pathname, text: a.textContent.trim().slice(0, 28) });
          }
        } catch {}
      }
      // dedupe by resolved path+text
      const seen = new Set();
      return out.filter((l) => {
        const k = l.path + "|" + l.text;
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
    }, ROUTES);
    console.log(`\n=== ON ${path} — ${links.length} unique internal links ===`);
    for (const l of links.slice(0, 12)) {
      const idx = await page.evaluate((href, text) => {
        const as = [...document.querySelectorAll("a[href]")];
        const a = as.find((x) => x.getAttribute("href") === href && x.textContent.trim().slice(0, 28) === text);
        if (!a) return -1;
        a.setAttribute("data-test-link", "1");
        return 1;
      }, l.href, l.text);
      if (idx < 0) { console.log(`  SKIP ${l.href} "${l.text}" (not found)`); continue; }
      const before = errors.length;
      const urlBefore = page.url();
      try {
        await Promise.all([
          page.waitForNavigation({ waitUntil: "networkidle2", timeout: 15000 }).catch(() => null),
          page.click("[data-test-link]").catch(() => page.evaluate(() => document.querySelector("[data-test-link]").click())),
        ]);
        await sleep(2000);
        const url = new URL(page.url()).pathname;
        const marker = await page.evaluate((mk) => document.body.innerText.includes(mk), MARKERS[url] || "");
        const title = await page.title();
        const changed = url !== new URL(urlBefore).pathname || marker;
        console.log(`  CLICK "${l.text}" [${l.href}] -> ${url} marker=${marker} "${title.slice(0, 40)}"${changed ? "" : "  <<< NO EFFECT"}`);
      } catch (e) {
        console.log(`  CLICK "${l.text}" -> EXC ${String(e).slice(0, 120)}`);
      }
      const newErrs = errors.slice(before);
      if (newErrs.length) console.log(`      errors: ${newErrs.slice(0, 3).join(" || ")}`);
      // return to the page under test
      await page.goto(BASE + path, { waitUntil: "networkidle2", timeout: 60000 }).catch(() => {});
      await sleep(1500);
    }
  }
  console.log("\n=== UNIQUE PAGE ERRORS ===");
  console.log([...new Set(errors)].slice(0, 25).join("\n") || "(none)");
  await browser.close();
})();
