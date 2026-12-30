const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      offline: true,
      viewport: { width: 1440, height: 930 },
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(8000);
    await page.goto(pathToFileURL(resolve("index.html")).href);
    assert.equal(
      await page.locator("[data-font],#faces,#dots,#flair").count(),
      0,
      "No font switcher or decorations",
    );
    const red = () =>
      page
        .locator("#art [data-i]")
        .evaluateAll((nodes) =>
          nodes
            .filter(
              (n) => n.querySelector("path").getAttribute("fill") === "#c90737",
            )
            .map((n) => Number(n.dataset.i)),
        );
    assert.deepEqual(await red(), [2]);
    const shot = async (name) => {
      if (process.argv.includes("--screenshots")) {
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({ path: `docs/${name}.png` });
      }
    };
    await shot("desktop");
    await page.fill("#words", "kẹo con nhỏ bé");
    await page.click('[data-pick="5"]');
    assert.deepEqual(await red(), [5]);
    await page.click('[data-pick="4"]');
    assert.deepEqual(await red(), [4, 5]);
    await page.click("#undo");
    assert.deepEqual(await red(), [5]);
    await page.click("#redo");
    await page.click('[data-pick="4"]');
    await page.click('#art [data-i="5"]');
    await shot("character");
    await page.click("#singleCandy");
    assert.deepEqual(await red(), []);
    await page.click("#singleCandy");
    await page.click("#all");
    for (const type of ["svg", "png"]) {
      if (!(await page.locator("dialog[open]").count())) await page.click("#export");
      await page.click("#" + type);
      if (type === "png") await shot("export");
      const [file] = await Promise.all([
        page.waitForEvent("download", { timeout: 20000 }),
        page.click("#save"),
      ]);
      const data = fs.readFileSync(await file.path());
      if (type === "svg") {
        const source = data.toString();
        assert.equal(source.split("#c90737").length - 1, 1);
        assert.equal(source.split("#080808").length - 1, 10);
        assert(!/<image|<text|<circle|selection/.test(source));
      } else {
        assert.equal(data.toString("ascii", 1, 4), "PNG");
        assert.equal(data.readUInt32BE(16), 4096);
        assert.equal(data[25], 6);
      }
      assert.equal(await page.locator("dialog[open]").count(), 1, "Export dialog stays open");
    }
    await page.click("#close");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator("aside").evaluate((e) => (e.scrollTop = 0));
    await shot("mobile");
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.fill("#words", "AẮâBCdĐeẾgOộơpq069");
    await page.selectOption("#candy", "round");
    const paths = () =>
      page
        .locator("#art [data-i] path")
        .evaluateAll((a) => a.map((x) => x.getAttribute("d")));
    const full = await paths();
    assert.equal((await red()).length, full.length);
    await page.selectOption("#candy", "off");
    const plain = await paths();
    assert(full.every((x, i) => x !== plain[i]));
    await page.fill("#words", "");
    assert(await page.isDisabled("#export"));
    assert.deepEqual(errors, []);
    console.log(
      "PASS: offline desktop, mobile, candy variants, character editing, undo/redo and exports",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
