// Screenshot headless:  node tools/screenshot.mjs "<url>" <file.png> [larghezza] [altezza] [scala]
// Richiede puppeteer-core (npm i puppeteer-core) e Google Chrome.
import puppeteer from "puppeteer-core";
const [url, out, w = "1440", h = "900", scale = "1"] = process.argv.slice(2);
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || "/usr/bin/google-chrome",
  headless: "new",
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--disable-extensions"],
});
const page = await browser.newPage();
await page.setViewport({ width: +w, height: +h, deviceScaleFactor: +scale });
page.on("console", (m) => { const t = m.text(); if (!t.includes("[sand-")) console.log("[console]", t); });
page.on("pageerror", (e) => console.log("[pageerror]", e.message));
await page.goto(url, { waitUntil: "networkidle2", timeout: 60000 });
await page.waitForFunction("window.__READY === true", { timeout: 60000 });
await new Promise((r) => setTimeout(r, 1500));
await page.screenshot({ path: out });
await browser.close();
console.log("salvato", out);
