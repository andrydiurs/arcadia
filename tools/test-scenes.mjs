// Prova dei pulsanti rapidi + zoom continuo con la rotella: node tools/test-scenes.mjs [url] [mobile]   (richiede puppeteer-core + Chrome)
import puppeteer from "puppeteer-core";
const url = process.argv[2] || "http://127.0.0.1:8765/index.html";
const mobile = process.argv[3] === "mobile";
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", headless: "new",
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await browser.newPage();
if (mobile) await page.emulate({ viewport: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148" });
else await page.setViewport({ width: 1440, height: 900 });
const errs = [];
page.on("pageerror", (e) => errs.push("pageerror: " + e.message));
page.on("console", (m) => { if (m.type() === "error" && !m.text().includes("404")) errs.push("console: " + m.text()); });
await page.goto(url + "?shot=1" + (Q => Q)(""), { waitUntil: "networkidle2" });
await page.waitForFunction("window.__READY === true", { timeout: 60000 });
const tabs = await page.$$eval(".bodies button", (b) => b.map((x) => x.textContent));
console.log("pulsanti:", tabs.join(" | "), "| perf:", JSON.stringify(await page.evaluate(() => window.__perf)));
const idle = "!window.__state().transitioning && !window.__state().anim";
for (const id of ["moon", "mars", "l2", "sistema", "earth"]) {
  const t0 = Date.now();
  await page.click(`.bodies button[data-body=${id}]`);
  await new Promise((r) => setTimeout(r, 300));
  await page.waitForFunction(idle, { timeout: 60000 });
  const st = await page.evaluate(() => window.__state());
  console.log(id, "ok", Date.now() - t0, "ms", JSON.stringify(st), "lista:", await page.$eval("#list-title", (e) => e.textContent), "| perf:", JSON.stringify(await page.evaluate(() => window.__perf)));
}
// zoom out continuo dalla Terra (rotella) fino al Sistema completo
if (!mobile) {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await page.mouse.move(500, 450); let last = (await page.evaluate(() => window.__state())).focus; const t0 = Date.now();
  for (let i = 0; i < 160; i++) {
    await page.mouse.wheel({ deltaY: 240 }); await sleep(90);
    const s = await page.evaluate(() => window.__state());
    if (s.focus !== last) { console.log(`zoom out: ${last} → ${s.focus} (dist ${s.dist})`); last = s.focus; }
    if (s.focus === "completo" && !s.transitioning && s.dist > 700) break;
  }
  console.log("zoom out completato in", Date.now() - t0, "ms");
  // rotella in avanti sopra Giove → volo verso Giove
  const j = await page.evaluate(() => window.__screenOf("jupiter")); await page.mouse.move(j.x, j.y);
  for (let i = 0; i < 6; i++) { await page.mouse.wheel({ deltaY: -200 }); await sleep(100); }
  await sleep(4500); console.log("zoom verso Giove:", JSON.stringify(await page.evaluate(() => window.__state())));
}
console.log(errs.length ? "ERRORI:\n" + errs.join("\n") : "nessun errore JS");
await browser.close();
