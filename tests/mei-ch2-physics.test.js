// MEI Chapter 2 experiment math and representative guide claims.
const test = require("node:test");
const assert = require("node:assert/strict");
const P = require("../js/mei/ch2-physics.js");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

// Runs the real lab script with a stand-in DOM and returns its challenge data.
function labDefs() {
  const fake = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => "" : fake()), apply: () => fake(), set: () => true });
  const defs = [];
  const ctx = vm.createContext({ document: fake(), getComputedStyle: fake(), Lab: { experiment: (d) => defs.push(d), tween: () => Promise.resolve() }, MEI2: P });
  ctx.window = ctx;
  vm.runInContext(fs.readFileSync(path.join(__dirname, "../js/mei/ch2-lab.js"), "utf8"), ctx);
  return defs;
}
const labChallenges = () => labDefs().flatMap((d) => d.challenges);

test("the lab has 20 challenges", () => assert.equal(labChallenges().length, 20));
for (const c of labChallenges()) {
  test("lab challenge " + c.id + ": answer key is computed, not typed", () => assert.equal(c.solve(), c.answer));
}

test("practice 3 and 22: sum of squares and a telescoping sum", () => {
  for (let n = 1; n <= 30; n++) {
    let squares = 0, tele = 0;
    for (let k = 1; k <= n; k++) { squares += k * k; tele += 1 / (k * (k + 1)); }
    assert.equal(squares, n * (n + 1) * (2 * n + 1) / 6);
    assert.ok(Math.abs(tele - n / (n + 1)) < 1e-12);
  }
});

test("binary place values", () => {
  assert.equal(P.binaryValue("101101"), 45);
  assert.equal(P.binaryValue("00000"), 0);
});

test("rational bounds approach sqrt(2) from opposite sides", () => {
  for (let places = 0; places <= 6; places++) {
    const { lower, upper } = P.sqrt2Bounds(places);
    assert.ok(lower * lower < 2);
    assert.ok(upper * upper > 2);
    assert.ok(upper - lower <= 1);
  }
});

test("absolute value distance interval", () => {
  assert.deepEqual(P.distanceInterval(2, 3), [-1, 5]);
  assert.equal(Math.abs(-1 - 2), 3);
  assert.equal(Math.abs(5 - 2), 3);
});

test("binomial coefficients and Pascal rows", () => {
  assert.deepEqual(P.pascalRow(4), [1, 4, 6, 4, 1]);
  assert.equal(P.choose(5, 2), 10);
  assert.equal(P.choose(3, 1) * 2, 6); // coefficient of x² in (x+2)³
});

test("Bernoulli and sum induction examples", () => {
  assert.deepEqual(P.bernoulli(4, 0.5), { left: 5.0625, right: 3 });
  for (let n = 1; n <= 20; n++) {
    assert.equal(P.sumFormula(n), P.sumFormula(n - 1) + n);
    assert.equal(P.sumFormula(n), n * (n + 1) / 2);
  }
});

// Independent checks (digits and counts recomputed in python, not read back from the module).
test("sqrt(2) bounds are the exact decimal truncations and the next digit up", () => {
  const lower = ["1", "1.4", "1.41", "1.414", "1.4142", "1.41421", "1.414213", "1.4142135", "1.41421356"];
  const upper = ["2", "1.5", "1.42", "1.415", "1.4143", "1.41422", "1.414214", "1.4142136", "1.41421357"];
  lower.forEach((txt, places) => {
    const b = P.sqrt2Bounds(places);
    assert.equal(b.lower.toFixed(places), txt);
    assert.equal(b.upper.toFixed(places), upper[places]);
  });
});

test("distance interval has no floating-point noise for typed values", () => {
  assert.deepEqual(P.distanceInterval(0.1, 0.2), [-0.1, 0.3]);
  assert.deepEqual(P.distanceInterval(1.1, 2.2), [-1.1, 3.3]);
  assert.deepEqual(P.distanceInterval(-3, 5), [-8, 2]); // notes p. 17: |x+3|<=5 gives [-8,2]
});

test("binomial coefficients: notes values and symmetry up to n=12", () => {
  assert.equal(P.choose(5, 3), 10);
  assert.equal(P.choose(5, 0), 1);
  assert.equal(P.choose(5, 5), 1);
  assert.equal(P.choose(12, 6), 924);
  assert.equal(P.choose(12, 5), 792);
  for (let n = 0; n <= 12; n++) {
    const row = P.pascalRow(n);
    assert.equal(row.length, n + 1);
    assert.equal(row.reduce((a, b) => a + b, 0), 2 ** n);
    assert.deepEqual(row, [...row].reverse());
  }
  assert.deepEqual(P.pascalRow(6), [1, 6, 15, 20, 15, 6, 1]);
});

test("Bernoulli's inequality holds for x >= -1 and the notes' bound (1+pi/10)^100 >= 32.4", () => {
  for (let n = 1; n <= 10; n++) for (const x of [-1, -0.5, 0, 0.3, 2]) {
    const b = P.bernoulli(n, x);
    assert.ok(b.left >= b.right - 1e-12, n + " " + x);
  }
  assert.ok(P.bernoulli(100, Math.PI / 10).right > 32.4 && P.bernoulli(100, Math.PI / 10).right < 32.5);
});

test("generated practice: binomial and distance answers are recomputed", () => {
  const defs = labDefs();
  const binom = defs.find((d) => d.id === "binomial"), dist = defs.find((d) => d.id === "distance");
  const C = (n, k) => { let r = 1n; for (let i = 1n; i <= BigInt(k); i++) r = (r * (BigInt(n) - i + 1n)) / i; return Number(r); };
  for (let i = 0; i < 300; i++) {
    const c = binom.generate(), m = /How many (\d+)-element subsets can be chosen from (\d+)/.exec(c.prompt);
    assert.equal(c.answer, String(C(+m[2], +m[1])), c.prompt);
    const d = dist.generate(), q = /\|x−(\(−)?(\d+)\)?\|≤(\d+)/.exec(d.prompt), a = (q[1] ? -1 : 1) * +q[2], r = +q[3];
    assert.equal(d.answer.replace(/−/g, "-"), (a - r) + "≤x≤" + (a + r), d.prompt);
  }
});
