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
const CLAIM_TABLE = {
  sq: { f: n => n * n < 2 ** n, l: n => n * n, r: n => 2 ** n, op: "<" },
  cube: { f: n => 2 ** n > n ** 3, l: n => 2 ** n, r: n => n ** 3, op: ">" },
  fact: { f: n => { let q = 1; for (let i = 2; i <= n; i++) q *= i; return q > 2 ** n; }, l: n => { let q = 1; for (let i = 2; i <= n; i++) q *= i; return q; }, r: n => 2 ** n, op: ">" },
  tri: { f: n => 3 ** n > 2 * n + 10, l: n => 3 ** n, r: n => 2 * n + 10, op: ">" },
};
const isPrime = n => { for (let q = 2; q * q <= n; q++) if (n % q === 0) return false; return n > 1; };
function independentInduction(x) {
  if (x.mode === "checked") {
    for (let n = 1; n <= x.reach; n++) assert.ok(isPrime(n * n + n + 41), `n = ${n}`);
    assert.equal(40 * 40 + 40 + 41, 41 * 41);
    return "No: five true cases never show that case k forces case k + 1.";
  }
  if (x.mode === "backwards") {
    for (let k = 1; k <= 30; k++) { assert.equal(k * k + (2 * k + 1), (k + 1) ** 2); assert.equal(2 * (k + 1) - 1, 2 * k + 1); }
    return "It assumes the case it needs to reach and runs from k + 1 down to k.";
  }
  if (!x.claim) {
    for (let k = 1; k <= 25; k++) { assert.equal(7n ** BigInt(k + 1) - 1n, 7n * (7n ** BigInt(k) - 1n) + 6n); assert.equal((7n ** BigInt(k) - 1n) % 6n, 0n); }
    assert.notEqual(14 % 6, 0);
    return "The hypothesis that 6 divides 7ᵏ − 1.";
  }
  const cl = CLAIM_TABLE[x.claim];
  let m = 41;
  for (let n = 40; n >= 1 && cl.f(n); n--) m = n;
  assert.equal(x.base, m, `${x.claim} starts at ${m}`);
  assert.equal(cl.f(m - 1), false, "the claim fails one step earlier");
  return `Check n = ${m}: ${cl.l(m)} ${cl.op} ${cl.r(m)}.`;
}
function independentlyCheck(d, c) {
  const x = c.data;
  if (d.id === "distance") return `(${String(x.a - x.r).replace("-", "−")}, ${String(x.a + x.r).replace("-", "−")})`;
  if (d.id === "sums") {
    let total = 0;
    for (let k = x.start; k <= x.end; k++) total += x.slope * k + x.offset;
    return String(total).replace("-", "−");
  }
  if (d.id === "induction") return independentInduction(x);
  if (d.id === "pascal") return String(independentChoose(x.n, x.k));
  let four = -1, five = -1;
  for (let f = Math.floor(x.n / 5); f >= 0; f--) {
    if ((x.n - 5 * f) % 4 === 0) { four = (x.n - 5 * f) / 4; five = f; break; }
  }
  assert.ok(four >= 0, `stamp amount ${x.n} must be representable`);
  const u = (n, w) => `${n} ${w}-stamp${n === 1 ? "" : "s"}`;
  return `${u(four, "four")} + ${u(five, "five")}`;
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

test("sum prompts list the real terms of the sum and give two distinct wrong totals", () => {
  const defs = definitions();
  const d = defs.find(x => x.id === "sums");
  const cases = [...d.challenges, ...Array.from({ length: 300 }, () => d.generate())];
  for (const c of cases) {
    const x = c.data, terms = [];
    for (let k = x.start; k <= x.end; k++) terms.push(x.slope * k + x.offset);
    assert.ok(terms.every(v => v >= 1), `${c.id} terms are positive`);
    const shown = terms.slice(0, 2).concat(terms.slice(-1)).map(v => String(v).replace("-", "−"));
    assert.ok(c.prompt.includes(`Add the ${terms.length} terms ${shown[0]}, ${shown[1]}, …, ${shown[2]} `), `${c.id}: ${c.prompt}`);
    const total = terms.reduce((a, b) => a + b, 0);
    const wrong = c.options.map(o => o[0]).filter(o => o !== c.answer);
    assert.equal(wrong.length, 2);
    assert.notEqual(wrong[0], wrong[1]);
    assert.ok(wrong.every(w => Number(w) !== total));
  }
});

test("lab helpers reproduce the guide's worked sums and Pascal rows", () => {
  assert.deepEqual(P.interval(1, 4), [-3, 5]);
  assert.equal(P.sumRange(2, 6, k => 3 * k - 4), 40);
  assert.equal(P.sumRange(1, 3, k => k * (k + 1)), 3 * 4 * 5 / 3);
  assert.deepEqual(P.pascalRow(4), [1, 4, 6, 4, 1]);
});

test("interval prompts write a negative centre as x + c", () => {
  const d = definitions().find(x => x.id === "distance");
  const c = d.challenges[1];
  assert.equal(c.data.a, -3);
  assert.ok(c.prompt.startsWith("For |x + 3| < 2,"), c.prompt);
  assert.equal(c.answer, "(−5, −1)");
  for (const g of Array.from({ length: 300 }, () => d.generate())) assert.ok(!g.prompt.includes("− ("), g.prompt);
});

test("the four fixed induction challenges each target a different misconception", () => {
  const d = definitions().find(x => x.id === "induction");
  const kinds = d.challenges.map(c => c.data.mode === "chain" ? (c.data.claim ? "base" : "hypothesis") : c.data.mode);
  assert.deepEqual(Array.from(kinds), ["checked", "base", "backwards", "hypothesis"]);
  assert.equal(new Set(d.challenges.map(c => c.prompt)).size, 4);
  assert.equal(new Set(d.challenges.map(c => c.options.findIndex(o => o[0] === c.answer))).size > 1, true, "answer positions vary");
});

test("claim starts and factorials come from the physics module", () => {
  assert.equal(P.claimStart(n => n * n < 2 ** n, 40), 5);
  assert.equal(P.claimStart(n => 2 ** n > n ** 3, 40), 10);
  assert.equal(P.claimStart(() => false, 40), null);
  assert.equal(P.factorial(5), 120);
});

test("the strong-induction experiment is titled for what it shows", () => {
  const d = definitions().find(x => x.id === "stamps");
  assert.equal(d.title, "2.6 Strong induction");
});
