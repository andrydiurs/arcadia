// Prova di interazione:  node tools/test-ui.mjs   (server su 127.0.0.1:8765, puppeteer-core)
import puppeteer from "puppeteer-core";
const URL_ = process.env.URL || "http://127.0.0.1:8765/";
const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: "new",
  args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-extensions"] });
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900 });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => { if (m.type() === "error" && !m.text().includes("404")) errors.push(m.text()); });
await page.goto(URL_ + "?shot=1", { waitUntil: "networkidle2" });
await page.waitForFunction("window.__READY === true");
const q = (s) => page.$$eval(s, (els) => els.length);
const log = (k, v) => console.log(k.padEnd(46), v);
log("voci in lista (tutte)", await q(".news-item"));
log("filtri categoria", await q(".chip"));
// 1) filtro: clic su "Lanci" = solo quella categoria
await page.click('.chip[data-cat="lancio"]');
const cats = await page.$$eval(".news-item .cat", (e) => [...new Set(e.map((x) => x.textContent.trim()))]);
log("dopo filtro Lanci, categorie in lista", JSON.stringify(cats));
await page.click("#f-all");
// 2) solo scelte da Andrea
await page.click("#f-curated");
log("solo scelte: voci", await q(".news-item"));
await page.click("#f-curated");
// 3) apri la prima voce curata dalla lista
await page.click(".news-item.curated");
await new Promise((r) => setTimeout(r, 1300));
log("scheda aperta", await page.$eval("#card", (e) => e.classList.contains("open")));
log("badge 'Scelta da Andrea' nella scheda", await page.$eval("#card", (e) => e.textContent.includes("Scelta da Andrea")));
await page.screenshot({ path: "/workspace/space-news-map-proto/screenshots/globe-earth-v2-scheda.png" });
// 4) hover su un marcatore: tooltip
const pos = await page.evaluate(() => { const l = [...document.querySelectorAll(".label3d")].find((e) => e.textContent.includes("Cape")); const r = l.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y - 26 }; });
let tipShown = false;
for (let dy = 0; dy < 70 && !tipShown; dy += 6) {
  await page.mouse.move(pos.x, pos.y - dy + 20);
  tipShown = await page.$eval("#tip", (e) => e.style.display === "block");
}
log("tooltip al passaggio del mouse", tipShown);
if (tipShown) log("  testo tooltip", (await page.$eval("#tip", (e) => e.innerText)).replace(/\n/g, " | ").slice(0, 120));
await page.screenshot({ path: "/tmp/hover.png" });
// 5) mobile
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
await new Promise((r) => setTimeout(r, 800));
await page.screenshot({ path: "/workspace/space-news-map-proto/screenshots/globe-earth-v2-mobile.png" });
log("errori JS", errors.length ? JSON.stringify(errors) : "nessuno");
await browser.close();
