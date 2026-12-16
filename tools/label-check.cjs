#!/usr/bin/env node
// Apply the BrowserTests diagram-label geometry rule to one course page in both engines.
"use strict";
const os = require("os");
const path = require("path");
const browserTests = process.env.BROWSERTESTS || path.join(os.homedir(), "Developer", "BrowserTests");
const { chromium, webkit } = require(path.join(browserTests, "node_modules", "playwright"));
const page = process.argv[2];
if (!page) { console.error("usage: node tools/label-check.cjs <page>"); process.exit(2); }
const source = path.resolve(page);
(async () => {
  let failed = false;
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch();
    try {
      const tab = await browser.newPage();
      await tab.goto("file://" + source, { waitUntil: "networkidle" });
      const problems = await tab.evaluate(() => {
        const out = [];
        document.querySelectorAll("figure.viz svg:not(.vz-narrow)").forEach((svg, f) => {
          const vb = svg.viewBox.baseVal;
          const box = (t) => { const b = t.getBBox(); return { x: b.x + 1, y: b.y + 3, w: b.width - 2, h: b.height - 5 }; };
          const texts = [...svg.querySelectorAll("text")].filter((t) => t.textContent.trim() && !t.matches(".vz-on"));
          const lines = [...svg.querySelectorAll("line, polyline, path:not(.vz-head), circle")].filter((s) => s.getTotalLength && !s.matches(".vz-charge, .vz-cell, .vz-fill, .vz-bg, .vz-dot"));
          const name = `${location.pathname.split("/").pop()} figure ${f + 1}`;
          texts.forEach((t, i) => {
            const a = box(t);
            if (a.x < vb.x - 1 || a.y < vb.y - 1 || a.x + a.w > vb.x + vb.width + 1 || a.y + a.h > vb.y + vb.height + 1) out.push(`${name}: "${t.textContent}" runs outside the picture`);
            texts.slice(i + 1).forEach((u) => { const c = box(u); if (a.x < c.x + c.w && c.x < a.x + a.w && a.y < c.y + c.h && c.y < a.y + a.h) out.push(`${name}: "${t.textContent}" overlaps "${u.textContent}"`); });
            // stricter than the BrowserTests smoke test: a halo lets a label cross a line, nothing more; it must still
            // stay inside the picture and clear of other labels
            if (!t.matches(".vz-halo")) for (const s of lines) { const L = s.getTotalLength(); for (let d = 0; d <= L; d += 1) { const q = s.getPointAtLength(d); if (q.x > a.x && q.x < a.x + a.w && q.y > a.y && q.y < a.y + a.h) { out.push(`${name}: "${t.textContent}" sits on a ${s.tagName}`); break; } } }
          });
        });
        return out;
      });
      if (problems.length) { failed = true; console.error(`FAIL ${engine.name()}:\n  ${problems.join("\n  ")}`); }
      else console.log(`PASS ${engine.name()}: labels clear`);
    } finally { await browser.close(); }
  }
  if (failed) process.exitCode = 1;
})().catch((e) => { console.error("FAIL " + e.message); process.exit(1); });
