const puppeteer = require("puppeteer-core");
(async () => {
  const browser = await puppeteer.launch({
    executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
    headless: "new",
    args: ["--no-sandbox"],
    defaultViewport: { width: 1366, height: 900 },
  });
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.log("PAGEERROR:", String(e.stack || e).slice(0, 600), "\n---"));
  page.on("console", (m) => { if (m.type() === "error") console.log("CONSOLE:", m.text().slice(0, 300), "\n---"); });
  page.on("requestfailed", (r) => console.log("REQFAIL:", r.url().slice(0, 140)));
  page.on("response", (r) => { if (r.status() >= 400) console.log("HTTP", r.status(), r.url().slice(0, 140)); });

  await page.goto("http://localhost:3000/", { waitUntil: "networkidle2", timeout: 60000 });
  await new Promise((r) => setTimeout(r, 3000));

  const info = await page.evaluate(() => {
    const as = [...document.querySelectorAll("a")].slice(0, 30).map((a) => ({
      href: a.getAttribute("href"), text: a.textContent.trim().slice(0, 25), tag: a.tagName,
    }));
    return {
      anchorCount: document.querySelectorAll("a").length,
      anchors: as,
      hasRequire: typeof window.require,
      framerKeys: Object.keys(window).filter((k) => /framer/i.test(k)).slice(0, 20),
      scripts: [...document.scripts].map((s) => s.src || "inline").slice(0, 20),
    };
  });
  console.log(JSON.stringify(info, null, 1));
  await browser.close();
})();
