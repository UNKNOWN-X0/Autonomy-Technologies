"use strict";
// The home page's graph (assets/graph-orb.json, from tools/graph-orb.py; drawn by js/orb.js) shows every subject in its
// own colour: a subject missing from the tool or the drawing code would turn grey without any error.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const read = (p) => fs.readFileSync(path.join(__dirname, "..", p), "utf8");
const letters = { apdr: "a", eei: "e", maths: "m", shared: "s" };

test("every subject has dots and a colour in the home page graph", () => {
  const orb = JSON.parse(read("assets/graph-orb.json"));
  const js = read("js/orb.js");
  assert.equal(orb.subject.length, orb.nodes);
  for (const [name, letter] of Object.entries(letters)) {
    assert.ok(orb.subject.includes(letter), name + " has no dots");
    assert.match(js, new RegExp("\\b" + letter + ": token\\("), name + " has no colour");
  }
});
