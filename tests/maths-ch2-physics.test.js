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
  const sections = Array.from({ length: 6 }, () => fake());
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
  if (d.id === "binary") {
    const decimal = bits => parseInt(bits, 2);
    if (x.mode === "value") {
      const weight = 2 ** (x.bits.length - 1 - x.index);
      return String(decimal(x.bits) + weight);
    }
    if (x.mode === "sum") return `(${(decimal(x.left) + decimal(x.right)).toString(2)})₂`;
    if (x.mode === "xor") return `(${(decimal(x.left) ^ decimal(x.right)).toString(2).padStart(x.left.length, "0")})₂`;
    const parity = bits => (bits.match(/1/g) || []).length % 2;
    const p = parity(x.bits);
    const flipMask = x.flips.reduce((mask, i) => mask | 1 << (x.bits.length - i), 0);
    const received = decimal(x.bits + p) ^ flipMask;
    return `p = ${p}, check = ${parity(received.toString(2))}`;
  }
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
  assert.deepEqual(defs.map(d => d.id), ["binary", "distance", "sums", "induction", "pascal", "stamps"]);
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

test("binary challenges use the computed flip, carry chain, XOR and received parity", () => {
  const [value, sum, xor, parity] = definitions().find(d => d.id === "binary").challenges;
  assert.equal(value.data.changed, "1101");
  assert.deepEqual(P.binaryPlaces(value.data.changed).map(place => place.value), [8, 4, 0, 1]);
  assert.equal(value.answer, "13");
  assert.deepEqual(Array.from(sum.data.trace.columns, ({ c, d, s }) => [c, d, s]), [
    [0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 1, 0],
  ]);
  assert.equal(sum.answer, "(10000)₂");
  assert.equal(xor.data.trace.sum, "10010");
  assert.equal(xor.answer, "(1100)₂");
  assert.equal(parity.data.sent, "11101");
  assert.equal(parity.data.received, "10111");
  assert.deepEqual(P.parityTrace(parity.data.received), [1, 1, 0, 1, 0]);
  assert.equal(parity.answer, "p = 1, check = 0");
  assert.deepEqual(Array.from([value, sum, xor, parity], c => c.options.findIndex(o => o[0] === c.answer)), [1, 0, 2, 1]);
});

test("§2.1 worked examples: 157 plus 107 in binary and the received parity check", () => {
  assert.equal(P.binaryValue("10011101"), 157);
  assert.equal(P.addBits("10011101", "1101011").sum, "100001000");
  assert.equal(P.binaryValue("100001000"), 264);
  assert.equal(P.parityBit("1101011"), 1);
  assert.equal(P.parityBit("11000111"), 1);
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
