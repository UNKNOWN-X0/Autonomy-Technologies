const test = require("node:test");
const assert = require("node:assert/strict");
const P = require("../js/maths/ch1-physics.js");

test("Chapter 1 logic: conditional and connectives", () => {
  assert.deepEqual([[true,true],[true,false],[false,true],[false,false]].map(([p,q]) => P.conditional(p,q)), [true,false,true,true]);
  assert.deepEqual([[true,true],[true,false],[false,true],[false,false]].map(([p,q]) => P.connective("and",p,q)), [true,false,false,false]);
  assert.deepEqual([[true,true],[true,false],[false,true],[false,false]].map(([p,q]) => P.connective("or",p,q)), [true,true,true,false]);
  assert.deepEqual([[true,true],[true,false],[false,true],[false,false]].map(([p,q]) => P.connective("iff",p,q)), [true,false,false,true]);
});

test("Chapter 1 truth table and equivalence", () => {
  const rows = P.truthTable();
  assert.equal(rows.length, 4);
  assert.ok(P.equivalent(rows.map(r => r.conditional), rows.map(r => !r.p || r.q)));
  assert.ok(P.equivalent(rows.map(r => r.conditional), rows.map(r => !r.q || r.p)) === false);
});

test("Chapter 1 quantifiers expose witnesses and counterexamples", () => {
  assert.deepEqual(P.quantify([true,true,true]), {all:true,some:true,witness:0,counterexample:-1});
  assert.deepEqual(P.quantify([false,true,false]), {all:false,some:true,witness:1,counterexample:0});
  assert.deepEqual(P.quantify([false,false,false]), {all:false,some:false,witness:-1,counterexample:0});
});

test("Chapter 1 set operations and De Morgan regions", () => {
  const r = P.setOps([1,2,3,4,5], [1,2,4], [2,3]);
  assert.deepEqual(r.union, [1,2,3,4]);
  assert.deepEqual(r.intersection, [2]);
  assert.deepEqual(r.difference, [1,4]);
  assert.deepEqual(r.complement, [3,5]);
  assert.deepEqual(r.demorganUnion, [5]);
  assert.deepEqual(r.demorganIntersection, [1,3,4,5]);
});

test("Chapter 1 power-set and product counts", () => {
  assert.deepEqual(P.counts(2,3), {subsets:4,pairs:6});
  assert.deepEqual(P.counts(3,4), {subsets:8,pairs:12});
});

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
function fake() {
  return new Proxy(function () {}, { get: (t,p) => p === Symbol.toPrimitive ? () => "" : p === "length" ? 0 : fake(), apply: () => fake(), set: () => true });
}
function labDefinitions() {
  const root = path.join(__dirname, "..");
  const html = fs.readFileSync(path.join(root, "maths/ch1-logic-and-sets-lab.html"), "utf8");
  const scripts = [...html.matchAll(/<script src="\.\.\/(js\/[^\"]+)"/g)].map(m => m[1]).filter(x => !["js/lab.js", "js/tooltip.js", "js/settings.js", "js/progress.js", "js/nav.js"].includes(x));
  const document = new Proxy(fake(), { get: (t,p) => p === "querySelector" ? () => fake() : Reflect.get(t,p) || fake() });
  const defs = [], w = { document, Math, window: null, Lab: { experiment: d => defs.push(d), tween: () => Promise.resolve(), reduce: true }, console, getComputedStyle: fake, ResizeObserver: fake };
  w.window = w;
  const ctx = vm.createContext(w);
  for (const file of scripts) vm.runInContext(fs.readFileSync(path.join(root,file),"utf8"),ctx);
  return defs;
}
function independentlyCompute(def, c) {
  const x = c.data;
  if (def.id === "logic") return (!x.p || x.q) ? "True" : "False";
  if (def.id === "equivalent") {
    if (c.id === "negated-and") return !(x.p && x.q) ? "True" : "False";
    if (c.id === "contrapositive") return (x.q || !x.p) ? "True" : "False";
    return (!x.p || x.q) ? "True" : "False";
  }
  if (def.id === "quantifiers") return (x.kind === "all" || c.id === "all-true" || c.id === "counterexample" ? x.values.every(Boolean) : x.values.some(Boolean)) ? "True" : "False";
  if (def.id === "sets") {
    const selected = x.u.filter(v => x.op === "union" ? x.a.includes(v) || x.b.includes(v) : x.op === "intersection" ? x.a.includes(v) && x.b.includes(v) : x.op === "difference" ? x.a.includes(v) && !x.b.includes(v) : x.op === "demorganUnion" ? !x.a.includes(v) && !x.b.includes(v) : !x.a.includes(v));
    return "{" + selected.join(",") + "}";
  }
  return String(x.kind === "subsets" ? 2 ** x.a : x.a * x.b);
}
test("Chapter 1 lab: independently recompute every fixed and generated answer", () => {
  const defs = labDefinitions();
  assert.deepEqual(defs.map(d => d.id), ["logic","equivalent","quantifiers","sets","counting"]);
  for (const d of defs) {
    assert.equal(d.challenges.length, 4, d.id + " fixed challenge count");
    for (const c of d.challenges) assert.equal(c.answer, independentlyCompute(d,c), d.id + "/" + c.id);
    for (let i = 0; i < 300; i++) {
      const c = d.generate();
      assert.equal(c.answer, independentlyCompute(d,c), d.id + " generator " + i + ": " + c.prompt);
    }
  }
});
