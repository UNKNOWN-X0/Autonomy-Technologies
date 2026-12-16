#!/usr/bin/env node
// Inspect A4 exam-sheet column layout in Chromium print media.
"use strict";
const fs = require("fs");
const os = require("os");
const path = require("path");
const browserTests = process.env.BROWSERTESTS || path.join(os.homedir(), "Developer", "BrowserTests");
const { chromium } = require(path.join(browserTests, "node_modules", "playwright"));
const args = process.argv.slice(2);
const page = args.find((x) => !x.startsWith("--"));
const sideArg = args.indexOf("--side");
const ptArg = args.indexOf("--pt");
const sideFilter = sideArg >= 0 ? args[sideArg + 1] : null;
const pt = ptArg >= 0 ? Number(args[ptArg + 1]) : null;
const json = args.includes("--json");
if (!page || !fs.existsSync(page) || (pt !== null && (!Number.isFinite(pt) || pt <= 0))) {
  console.error("usage: node tools/sheet-diag.cjs <page> [--side <section-id>] [--pt <n>] [--json]"); process.exit(2);
}
(async () => {
  const browser = await chromium.launch();
  try {
    const tab = await browser.newPage({ viewport: { width: 794, height: 1123 }, reducedMotion: "reduce" });
    await tab.goto("file://" + path.resolve(page), { waitUntil: "networkidle" });
    await tab.emulateMedia({ media: "print", colorScheme: "light" });
    const result = await tab.evaluate(async ({ sideFilter, pt }) => {
      const all = [...document.querySelectorAll("main[data-print='sheet'] section.sheet-side")];
      const sides = sideFilter ? all.filter((s) => s.id === sideFilter) : all;
      if (!sides.length) throw new Error(sideFilter ? `no sheet side ${sideFilter}` : "no section.sheet-side found");
      const out = [];
      for (const side of sides) {
        const face = getComputedStyle(side).getPropertyValue("--f-sheet").split(",")[0].trim();
        if (face) await Promise.all(["400", "700", "italic 400"].map((w) => document.fonts.load(`${w} 10px ${face}`)));
        await document.fonts.ready;
        if (pt !== null) side.style.setProperty("--pt", `${pt}pt`);
        void side.offsetHeight;
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const box = side.querySelector(".sheet-cards");
        const bounds = box.getBoundingClientRect();
        // the sheet is a CSS multi-column box: column-count columns, column-gap apart
        const cs = getComputedStyle(box);
        const cols = parseInt(cs.columnCount, 10) || 1;
        const colWidth = (bounds.width + (parseFloat(cs.columnGap) || 0)) / cols;
        const cards = [...box.children].map((card) => {
          const r = card.getBoundingClientRect();
          const col = Math.max(0, Math.floor((r.left - bounds.left) / colWidth + 0.01));
          return { column: col + 1, top: Math.round(r.top - bounds.top), height: Math.round(r.height), right: r.right, title: (card.querySelector("strong") || card).textContent.trim().slice(0, 80), tag: card.matches(".sheet-quote, blockquote") ? "quote" : "card" };
        });
        const bottoms = Array.from({ length: cols }, (_, i) => cards.filter((c) => c.column === i + 1).reduce((n, c) => Math.max(n, c.top + c.height), 0));
        const extras = cards.filter((c) => c.column > cols || c.right > bounds.right + 1).map((c) => ({ column: c.column, top: c.top, height: c.height, title: c.title, tag: c.tag, overflow: Math.max(0, Math.round(c.right - bounds.right)) }));
        cards.forEach((c) => { delete c.right; });
        out.push({ id: side.id, pt: getComputedStyle(side).getPropertyValue("--pt").trim(), columns: cols, cards, columnBottoms: bottoms, extras });
      }
      return out;
    }, { sideFilter, pt });
    if (json) console.log(JSON.stringify(result, null, 2));
    else for (const s of result) {
      console.log(`${s.id} (${s.pt})`);
      s.cards.forEach((c) => console.log(`  column ${c.column}: top ${c.top}px, height ${c.height}px — ${c.tag}: ${c.title}`));
      s.columnBottoms.forEach((bottom, i) => console.log(`  column ${i + 1} bottom: ${bottom}px`));
      console.log(s.extras.length ? `  extra column overflow: ${s.extras.map((x) => `${x.overflow}px — ${x.title}`).join("; ")}` : "  extra column overflow: none");
    }
  } finally { await browser.close(); }
})().catch((e) => { console.error("FAIL " + e.message); process.exit(1); });
