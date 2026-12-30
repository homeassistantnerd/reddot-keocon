const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { pathToFileURL } = require("node:url");
const { resolve } = require("node:path");
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({
      offline: true,
      viewport: { width: 682, height: 850 },
    });
    p.setDefaultTimeout(3000);
    await p.goto(pathToFileURL(resolve("index.html")).href);
    await p.click("#export");
    assert.equal(
      await p.locator("#background").count(),
      1,
      "Export background selector is required",
    );
    for (const crop of [true, false])
      for (const [value, rgba, label] of [
        ["transparent", [0, 0, 0, 0], "Nền trong suốt"],
        ["white", [255, 255, 255, 255], "Nền trắng"],
        ["cream", [255, 241, 209, 255], "Nền kem"],
      ]) {
        await p.selectOption("#background", value);
        await p.locator("#crop").setChecked(crop);
        assert((await p.locator("#dim").textContent()).includes(label));
        for (const mode of ["svg", "png"]) {
          await p.click("#" + mode);
          const [download] = await Promise.all([
            p.waitForEvent("download"),
            p.click("#save"),
          ]);
          const data = fs.readFileSync(await download.path());
          const pixels = await p.evaluate(
            async ({ bytes, mime }) => {
              let blob = new Blob([new Uint8Array(bytes)], { type: mime }),
                url = URL.createObjectURL(blob),
                im = new Image();
              im.src = url;
              await im.decode();
              let c = document.createElement("canvas");
              c.width = im.width;
              c.height = im.height;
              URL.revokeObjectURL(url);
              const ctx = c.getContext("2d");
              ctx.drawImage(im, 0, 0);
              return [
                Array.from(ctx.getImageData(0, 0, 1, 1).data),
                Array.from(
                  ctx.getImageData(c.width - 1, c.height - 1, 1, 1).data,
                ),
              ];
            },
            {
              bytes: [...data],
              mime: mode === "svg" ? "image/svg+xml" : "image/png",
            },
          );
          assert.deepEqual(
            pixels,
            [rgba, rgba],
            `${mode} ${value} crop ${crop}`,
          );
          assert.equal(await p.locator("dialog[open]").count(), 1, "Export dialog stays open");
        }
      }
    await p.selectOption("#background", "cream");
    if (process.argv.includes("--screenshots"))
      await p.screenshot({ path: "docs/export.png" });
    await p.setViewportSize({ width: 390, height: 844 });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    console.log(
      "PASS: SVG/PNG actual corner pixels for white, cream, transparent, cropped and full canvas",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
