const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const P = require("../js/maths/ch2-physics.js");

const ROOT = path.join(__dirname, "..");
function fake() {
  return new Proxy(function () {}, {
    get: (t, p) => (p === Symbol.toPrimitive ? () => "" : p === "forEach" ? () => {} : p === "length" ? 0 : fake()),
    apply: () => fake(), construct: () => fake(), set: () => true,
  });
}
function definitions() {
  const sections = Array.from({ length: 5 }, () => fake());
  const document = new Proxy(fake(), { get: (t, p) => p === "querySelector" ? () => fake() : p === "querySelectorAll" ? () => sections : t[p] });
  const defs = [];
  const w = { document, console, Math, getComputedStyle: fake(), requestAnimationFrame: () => {}, addEventListener: () => {}, Lab: { experiment: d => defs.push(d), tween: () => Promise.resolve(), reduce: true } };
  w.window = w;
  const ctx = vm.createContext(w);
  for (const file of ["js/maths/ch2-physics.js", "js/maths/ch2-lab.js"]) vm.runInContext(fs.readFileSync(path.join(ROOT, file), "utf8"), ctx);
  return defs;
}
function independentChoose(n, k) {
  let out = 1;
  for (let j = 1; j <= k; j++) out = (out * (n - j + 1)) / j;
  return Math.round(out);
}
function independentlyCheck(d, c) {
  const x = c.data;
  if (d.id === "distance") return `(${String(x.a - x.r).replace("-", "−")}, ${String(x.a + x.r).replace("-", "−")})`;
  if (d.id === "sums") {
    let total = 0;
    for (let k = x.start; k <= x.end; k++) total += x.slope * k + x.offset;
    return String(total).replace("-", "−");
  }
  if (d.id === "induction") return `Base n = ${x.base}; prove P(k) ⇒ P(k + 1).`;
  if (d.id === "pascal") return String(independentChoose(x.n, x.k));
  let four = -1, five = -1;
  for (let f = Math.floor(x.n / 5); f >= 0; f--) {
    if ((x.n - 5 * f) % 4 === 0) { four = (x.n - 5 * f) / 4; five = f; break; }
  }
  assert.ok(four >= 0, `stamp amount ${x.n} must be representable`);
  return `${four} four-stamps + ${five} five-stamps`;
}

test("Chapter 2 physics helpers match independent definitions", () => {
  assert.deepEqual(P.interval(2, 3), [-1, 5]);
  assert.equal(P.sumRange(1, 4, k => 2 * k + 1), 24);
  assert.deepEqual(P.pascalRow(5), [1, 5, 10, 10, 5, 1]);
  assert.deepEqual(P.stampRepresentation(29), { four: 1, five: 5 });
  assert.equal(P.inductionCovers(true, k => k + 1 > k, 8), true);
  assert.equal(P.inductionCovers(false, () => true, 8), false);
  for (let n = 12; n <= 120; n++) assert.equal(P.stampRepresentable(n), true, `4 and 5 stamps make ${n}`);
});

test("every fixed Chapter 2 lab answer recomputes from its challenge data and links to a guide rule", () => {
  const defs = definitions();
  const guide = fs.readFileSync(path.join(ROOT, "maths/ch2-numbers-and-induction.html"), "utf8");
  assert.deepEqual(defs.map(d => d.id), ["distance", "sums", "induction", "pascal", "stamps"]);
  for (const d of defs) {
    assert.equal(d.challenges.length, 4, `${d.id} has four fixed challenges`);
    for (const c of d.challenges) {
      assert.equal(c.answer, independentlyCheck(d, c), `${d.id}/${c.id}`);
      assert.ok(guide.includes(`id="${c.rule.href.slice(1)}"`), `${d.id}/${c.id} rule link exists`);
      assert.ok(c.rule.options.includes(c.rule.answer), `${d.id}/${c.id} names the guide rule`);
    }
  }
});

test("generated Chapter 2 answers recompute independently for 300 cases per experiment", () => {
  const defs = definitions();
  for (const d of defs) for (let i = 0; i < 300; i++) {
    const c = d.generate();
    assert.ok(c.id.startsWith("gen-"));
    assert.equal(c.answer, independentlyCheck(d, c), `${d.id}/${c.id} ${c.prompt}`);
    assert.equal(c.options.filter(o => o[0] === c.answer).length, 1);
    assert.ok(c.rule.href && c.rule.href.startsWith("#rule-"));
  }
});
