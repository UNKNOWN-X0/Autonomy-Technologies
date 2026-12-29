const assert = require("node:assert/strict");
const test = require("node:test");
const { bySection } = require("../js/practice.js");

const q = (id, label) => ({ id, label });

test("a question appears under each section its label names, grouped by level in page order", () => {
  const found = bySection([
    q("p-l1-1", "L1.1 · §1.3"),
    q("p-l1-2", "L1.2 · §1.1"),
    q("p-l1-3", "L1.3 · §1.3"),
    q("p-l2-1", "L2.1 · §1.1, §1.3"),
    q("p-l3-1", "L3.1 · §1.3, §1.4"),
  ]);
  assert.deepEqual(Object.keys(found).sort(), ["1.1", "1.3", "1.4"]);
  assert.deepEqual(found["1.3"].map((level) => level.map((x) => x.name)), [["L1.1", "L1.3"], ["L2.1"], ["L3.1"]]);
  assert.deepEqual(found["1.3"][1], [{ id: "p-l2-1", name: "L2.1" }]);
  // no Level 1 or 2 question: the empty levels are left out
  assert.deepEqual(found["1.4"], [[{ id: "p-l3-1", name: "L3.1" }]]);
});

test("a heading that is not a question label adds nothing", () => {
  assert.deepEqual(bySection([q("x", "What you used"), q("y", "§1.1 Statements")]), {});
});
