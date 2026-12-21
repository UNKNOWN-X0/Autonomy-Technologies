#!/usr/bin/env node
// Capture each sheet card or section containing a diagram, in document order.
"use strict";
const fs = require("fs");
const os = require("os");
const path = require("path");
const browserTests = process.env.BROWSERTESTS || path.join(os.homedir(), "Developer", "BrowserTests");
const { chromium } = require(path.join(browserTests, "node_modules", "playwright"));
const args = process.argv.slice(2);
const page = args.find((x) => !x.startsWith("--"));
const outdir = page && args[args.indexOf(page) + 1];
const print = args.includes("--print");
const scaleArg = args.indexOf("--scale");
const scale = scaleArg >= 0 ? Number(args[scaleArg + 1]) : 4;
if (!page || !outdir || !fs.existsSync(page) || !Number.isFinite(scale) || scale <= 0) {
  console.error("usage: node tools/fig-shots.cjs <page> <outdir> [--print] [--scale 4]"); process.exit(2);
}
fs.mkdirSync(outdir, { recursive: true });
(async () => {
  const browser = await chromium.launch();
  try {
    const tab = await browser.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: scale, reducedMotion: "reduce" });
    await tab.goto("file://" + path.resolve(page), { waitUntil: "networkidle" });
    if (print) await tab.emulateMedia({ media: "print", colorScheme: "light" });
    await tab.evaluate(() => document.fonts.ready);
    const handles = await tab.$$("figure.viz");
    let count = 0;
    for (const figure of handles) {
      count++;
      const target = await figure.evaluateHandle((el) => el.closest(".sheet-card") || el.closest("section") || el.parentElement);
      await target.asElement().screenshot({ path: path.join(outdir, `fig${String(count).padStart(2, "0")}.png`) });
      await target.dispose();
    }
    console.log(`Wrote ${count} figure screenshots to ${path.resolve(outdir)}; contact.png skipped (no contact-sheet dependency added).`);
  } finally { await browser.close(); }
})().catch((e) => { console.error("FAIL " + e.message); process.exit(1); });
