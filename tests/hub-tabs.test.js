"use strict";
// The Mathematics card on the hub (index.html) is three part tabs: Guides (the chapter route, only the Study guide
// button per row), Labs and Practice (one link per chapter, joined to its chapter row by data-no). js/index.js,
// js/nav.js and js/whatsnew.js read this markup, so adding a chapter must be one chapter row plus one link per tab.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const hub = fs.readFileSync(path.join(ROOT, "index.html"), "utf8").replace(/<!--[\s\S]*?-->/g, "");
const maths = hub.slice(hub.indexOf('<li class="subject s-maths-1">'), hub.indexOf('<li class="subject s-matlab-1">'));
const tab = (name) => (maths.match(new RegExp('<li [^>]*data-tab="' + name + '"[^>]*>([\\s\\S]*?)</li>')) || [])[1] || "";
const links = (html) => [...html.matchAll(/<a [^>]*>/g)].map((m) => m[0]);
const attr = (tag, name) => (tag.match(new RegExp(name + '="([^"]*)"')) || [])[1];
const chapters = [...maths.matchAll(/<li class="chapter"[^>]*data-key="([^"]+)"[^>]*data-no="(\d+[a-z]?)"[^>]*>([\s\S]*?)<\/li>/g)].map((m) => ({ key: m[1], no: m[2], html: m[3], lab: m[0].slice(0, m[0].indexOf(">")).includes(" data-lab=") }));

test("the Mathematics card has Guides, Labs and Practice tabs, the first one the chapter route", () => {
  assert.match(maths, /<li [^>]*data-route[^>]*data-tab="Guides"/);
  assert.ok(tab("Labs") && tab("Practice"));
  assert.strictEqual((maths.match(/<li [^>]*data-route/g) || []).length, 1);
  assert.strictEqual(chapters.length, 8);
});

test("EEI and APDR keep their Lecture route", () => {
  assert.strictEqual((hub.match(/<li class="has" data-route>Lecture<\/li>/g) || []).length, 2);
});

test("each Guides row holds only the Study guide button", () => {
  for (const c of chapters) {
    const go = c.html.match(/<div class="go">([\s\S]*?)<\/div>/)[1];
    assert.deepStrictEqual(links(go).length, 1, "chapter " + c.no);
    assert.match(go, /Study guide/);
  }
});

test("every numbered chapter has a Lab link, and a Practice link where its practice page exists, joined by data-no", () => {
  for (const [name, suffix] of [["Labs", "-lab.html"], ["Practice", "-practice.html"]]) {
    const tags = links(tab(name));
    assert.ok(tags.length >= 6, name);
    for (const t of tags) {
      const no = attr(t, "data-no"),
        c = chapters.find((x) => x.no === no);
      assert.ok(c, name + " link for an unknown chapter: " + t);
      assert.ok(attr(t, "href").endsWith(suffix), t);
      assert.ok(fs.existsSync(path.join(ROOT, attr(t, "href"))), "missing page " + attr(t, "href"));
      assert.ok(attr(t, "data-title") && attr(t, "data-note") && /^\d{4}-\d\d-\d\d$/.test(attr(t, "data-added")), "title, note and date: " + t);
      assert.ok(c.html.includes(">" + attr(t, "data-title") + "<"), "title matches the chapter row: " + t);
      if (name === "Practice") {
        assert.strictEqual(attr(t, "data-key"), c.key + "-practice");
        assert.ok(+attr(t, "data-total") > 0);
      }
    }
    assert.strictEqual(new Set(tags.map((t) => attr(t, "data-no"))).size, tags.length, name + " has one row per chapter");
  }
  // Every chapter has a lab, the advanced "a" pages too.
  assert.deepStrictEqual(chapters.filter((c) => !c.lab).map((c) => c.no), []);
  assert.strictEqual(links(tab("Labs")).length, chapters.filter((c) => c.lab).length);
});
