const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ offline: true, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    page.setDefaultTimeout(5000);
    await page.addInitScript(() => {
      // Simulate a browser that ignores scripted downloads, not real user clicks.
      HTMLAnchorElement.prototype.click = function () {};
    });
    await page.goto(pathToFileURL(resolve("index.html")).href);
    await page.click("#export");
    for (const format of ["svg", "png"]) {
      await page.click("#" + format);
      await page.click("#save");
      const dialog = page.locator("dialog[open]");
      assert.equal(await dialog.count(), 1, "Export dialog must remain open when automatic downloads are blocked");
      const download = dialog.locator('a[download][href^="blob:"]');
      const open = dialog.locator('a[target="_blank"][href^="blob:"]');
      await download.waitFor({ state: "visible" });
      await open.waitFor({ state: "visible" });
      assert.equal(await download.count(), 1);
      assert.equal(await open.count(), 1);
      assert((await download.getAttribute("download")).endsWith("." + format));
      const result = await download.evaluate(async (link) => {
        const response = await fetch(link.href);
        const blob = await response.blob();
        return { ok: response.ok, type: blob.type, size: blob.size };
      });
      assert(result.ok && result.size > 0);
      assert(result.type.startsWith(format === "svg" ? "image/svg+xml" : "image/png"));
      const [file] = await Promise.all([page.waitForEvent("download"), download.click()]);
      const bytes = fs.readFileSync(await file.path());
      assert(bytes.length > 0);
      if (format === "png") assert.equal(bytes.toString("ascii", 1, 4), "PNG");
      else assert(bytes.toString().includes("<svg"));
      const openResult = await open.evaluate(async (link) => (await fetch(link.href)).ok);
      assert(openResult, "Open-image recovery URL must remain usable");
    }
    for (const change of [
      () => page.selectOption("#background", "white"),
      () => page.locator("#crop").uncheck(),
      () => page.selectOption("#size", "1200"),
    ]) {
      const oldURL = await page.locator("#retryDownload").getAttribute("href");
      await change();
      assert.equal(await page.locator("#recovery").isVisible(), false);
      assert.equal(await page.evaluate(async (url) => { try { await fetch(url); return true; } catch { return false; } }, oldURL), false);
      await page.click("#save");
      await page.locator("#retryDownload[href^='blob:']").waitFor({ state: "visible" });
    }
    await page.evaluate(() => {
      window.originalDecode = HTMLImageElement.prototype.decode;
      window.originalCreateElement = document.createElement;
      window.originalToBlob = HTMLCanvasElement.prototype.toBlob;
      window.originalRevokeObjectURL = URL.revokeObjectURL;
      window.canvasCreations = 0;
      window.encodings = 0;
      document.createElement = function (name, ...args) {
        if (name.toLowerCase() === "canvas") window.canvasCreations++;
        return window.originalCreateElement.call(this, name, ...args);
      };
      HTMLCanvasElement.prototype.toBlob = function (...args) {
        window.encodings++;
        return window.originalToBlob.apply(this, args);
      };
      URL.revokeObjectURL = function (url) {
        window.renderCleanedUp = true;
        return window.originalRevokeObjectURL.call(this, url);
      };
      HTMLImageElement.prototype.decode = function () {
        return new Promise((resolve, reject) => { window.resumeDecode = () => window.originalDecode.call(this).then(resolve, reject); });
      };
    });
    for (const invalidate of [
      () => page.selectOption("#background", "cream"),
      () => page.click("#close"),
    ]) {
      await page.click("#save");
      assert.equal(await page.locator("#exportStatus").textContent(), "Đang tạo tệp…");
      await invalidate();
      await page.evaluate(() => { window.renderCleanedUp = false; window.resumeDecode(); });
      await page.waitForFunction(() => window.renderCleanedUp);
      assert.deepEqual(await page.evaluate(() => [window.canvasCreations, window.encodings]), [0, 0], "Invalidated decode must not allocate or encode a canvas");
      assert.equal(await page.locator("#recovery").isVisible(), false, "Stale render must not restore links");
    }
    await page.evaluate(() => {
      document.createElement = window.originalCreateElement;
      HTMLCanvasElement.prototype.toBlob = window.originalToBlob;
      URL.revokeObjectURL = window.originalRevokeObjectURL;
    });
    await page.click("#export");
    await page.evaluate(() => { HTMLImageElement.prototype.decode = () => Promise.reject(new Error("decode failed")); });
    await page.click("#save");
    await page.locator("#error:not(:empty)").waitFor();
    assert.equal(await page.locator("#save").isEnabled(), true);
    await page.evaluate(() => { HTMLImageElement.prototype.decode = window.originalDecode; });
    await page.click("#save");
    await page.locator("#retryDownload[href^='blob:']").waitFor({ state: "visible" });
    const lastURL = await page.locator("#retryDownload").getAttribute("href");
    await page.click("#close");
    await page.waitForFunction(() => !document.querySelector("#retryDownload").hasAttribute("href"));
    assert.equal(await page.evaluate(async (url) => { try { await fetch(url); return true; } catch { return false; } }, lastURL), false);
    console.log("PASS: mobile recovery links survive blocked scripted downloads for SVG and PNG");
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exitCode = 1; });
