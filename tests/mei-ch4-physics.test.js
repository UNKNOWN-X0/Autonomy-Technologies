// MEI Chapter 4 lab answer keys and representative guide answers.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const P = require("../js/mei/ch4-physics.js");

function challenges(random) {
  const fake = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => "" : fake()), apply: () => fake(), set: () => true });
  const defs = [];
  const ctx = vm.createContext({ document: fake(), getComputedStyle: fake(), Lab: { experiment: d => defs.push(d), tween: () => Promise.resolve() }, MEI4: P, ...(random ? { Math: Object.assign(Object.create(Math), { random }) } : {}) });
  ctx.window = ctx;
  vm.runInContext(fs.readFileSync(path.join(__dirname, "../js/mei/ch4-lab.js"), "utf8"), ctx);
  return defs;
}
const close = (z, w) => assert.ok(P.near(z, w, 1e-9), JSON.stringify(z) + " ≠ " + JSON.stringify(w));
const PI = Math.PI;

test("five Chapter 4 experiments each register four solved challenges", () => {
  const defs = challenges();
  assert.deepEqual(defs.map(d => d.id), ["arith", "polar", "powers", "roots", "functions"]);
  for (const def of defs) {
    assert.equal(def.challenges.length, 4, def.id);
    for (const c of def.challenges) assert.equal(c.solve(), c.answer, c.id);
  }
});

test("arithmetic: practice 1, 7 and 22 and the four-operations worked example", () => {
  close(P.mul([2, -3], [4, 1]), [11, -10]); // practice 1
  close(P.div([1, 0], [3, 4]), [3 / 25, -4 / 25]); // practice 7
  close(P.div([1, 1], [1, -1]), [0, 1]); // practice 22
  close(P.mul([3, 1], [1, -2]), [5, -5]); // worked example
  close(P.div([3, 1], [1, -2]), [0.2, 1.4]);
});

test("polar form: practice 10 and 18, the exponential-form worked example", () => {
  assert.ok(Math.abs(P.arg([-2, -2]) - 5 * PI / 4) < 1e-12); // practice 10
  assert.ok(Math.abs(P.abs([-2, -2]) - 2 * Math.SQRT2) < 1e-12);
  close(P.mul(P.fromPolar(3, PI / 4), P.fromPolar(2, 3 * PI / 4)), [-6, 0]); // practice 18
  assert.ok(Math.abs(P.arg([-Math.sqrt(3), 1]) - 5 * PI / 6) < 1e-12); // worked example
  assert.equal(P.arg([0, 0]), null);
});

test("powers: practice 2, 9 and 21, exam 2 part 2, worked (1 − i)⁶", () => {
  close(P.pow([1, 1], 8), [16, 0]); // practice 2
  close(P.pow(P.fromPolar(2, PI / 6), 3), [0, 8]); // practice 9
  close(P.pow([0, 1], 2026), [-1, 0]); // practice 21
  close(P.pow([1, -1], 5), [-4, 4]); // exam 2
  close(P.pow([1, -1], 6), [0, 8]); // worked example
});

test("roots: practice 5, 16 and 24, worked cube roots of −8, exam 1", () => {
  const sq = P.roots([-9, 0], 2); close(sq[0], [0, 3]); close(sq[1], [0, -3]); // practice 5
  const four = P.roots([16, 0], 4); [[2, 0], [0, 2], [-2, 0], [0, -2]].forEach((w, k) => close(four[k], w)); // practice 16
  const cube = P.roots([0, 1], 3); close(cube[0], [Math.sqrt(3) / 2, 0.5]); close(cube[1], [-Math.sqrt(3) / 2, 0.5]); close(cube[2], [0, -1]); // practice 24
  const m8 = P.roots([-8, 0], 3); close(m8[0], [1, Math.sqrt(3)]); close(m8[1], [-2, 0]); close(m8[2], [1, -Math.sqrt(3)]); // worked example
  const e8 = P.roots([8, 0], 3); close(e8.reduce(P.mul, [1, 0]), [8, 0]); close(e8.reduce(P.add, [0, 0]), [0, 0]); // exam 1
  for (const w of e8) close(P.pow(w, 3), [8, 0]);
});

test("complex functions: practice 3, 6, 14 and 23, the worked factorisation, exam 2 part 4", () => {
  assert.deepEqual(P.pairQuadratic([3, -2]), [1, -6, 13]); // practice 3
  close(P.log([-2, 0]), [Math.log(2), PI]); // practice 6
  assert.ok(Math.abs(P.abs(P.exp([-1, 5])) - Math.exp(-1)) < 1e-12); // practice 14
  close(P.log([0, 1]), [0, PI / 2]); // practice 23
  for (const z of [[1, 0], [0, 2], [0, -2]]) close(P.poly([1, -1, 4, -4], z), [0, 0]); // worked factorisation
  close(P.exp(P.log([1, 1])), [1, 1]);
  const lz = P.log([1, -1]), lz2 = P.log(P.mul([1, -1], [1, -1])); // exam 2: ln(z²) and 2 ln z differ by 2πi
  close([2 * lz[0] - lz2[0], 2 * lz[1] - lz2[1]], [0, 2 * PI]);
  close(P.exp([0.3, PI / 4 + 2 * PI]), P.exp([0.3, PI / 4])); // period 2πi
});

// The values below come from python3 (cmath, math), not from this module.
test("conventions: the argument lies in [0, 2π), zero has none, and wrap folds any angle into that range", () => {
  assert.ok(Math.abs(P.arg([-1, 0]) - PI) < 1e-15); // negative real axis
  assert.ok(Math.abs(P.arg([0, 1]) - PI / 2) < 1e-15);
  assert.ok(Math.abs(P.arg([0, -1]) - 3 * PI / 2) < 1e-15); // notes p. 49: ln(−i) = i·3π/2
  assert.ok(Math.abs(P.arg([1, -1]) - 7 * PI / 4) < 1e-15); // notes p. 35: (1, −1) has φ = 7π/4
  assert.equal(P.arg([2, 0]), 0);
  assert.equal(P.arg([0, 0]), null);
  assert.equal(P.log([0, 0]), null);
  assert.ok(Math.abs(P.wrap(-PI / 2) - 3 * PI / 2) < 1e-12);
  assert.equal(P.wrap(2 * PI), 0);
  assert.ok(Math.abs(P.wrap(5 * PI) - PI) < 1e-12);
});

test("division and powers at the edges", () => {
  close(P.div([2, 3], [4, -1]), [5 / 17, 14 / 17]); // (2+3i)/(4−i) = 0.29411764… + 0.82352941…i
  assert.ok(P.div([1, 1], [0, 0]).every(Number.isNaN)); // w = 0 gives NaN parts, which the lab reports as undefined
  close(P.pow([-1, 1], 5), [4, -4]); // (−1+i)⁵
  close(P.pow([0, 0], 3), [0, 0]);
  close(P.pow([3, 4], 1), [3, 4]);
  close(P.pow(P.fromPolar(1, PI / 3), 6), [1, 0]);
});

test("roots: counts, spacing and the special cases −1, 0 and 1", () => {
  const r = P.roots([1, 0], 5);
  assert.equal(r.length, 5);
  close(r[1], [0.30901699437494745, 0.9510565162951535]); // e^(2πi/5)
  close(r[2], [-0.8090169943749473, 0.5877852522924732]);
  const m1 = P.roots([-1, 0], 2); close(m1[0], [0, 1]); close(m1[1], [0, -1]);
  const z = P.roots([0, 0], 3); assert.equal(z.length, 3); z.forEach((w) => close(w, [0, 0])); // only 0 solves w³ = 0
  const one = P.roots([5, 0], 1); close(one[0], [5, 0]);
  for (const w of P.roots([-3, 4], 7)) close(P.pow(w, 7), [-3, 4]);
});

test("exp and log: e^(2+3i), ln(3−4i) with the notes' angle, ln(−i)", () => {
  close(P.exp([2, 3]), [-7.315110094901103, 1.0427436562359045]);
  close(P.exp([0, PI]), [-1, 0]);
  close(P.log([3, -4]), [Math.log(5), 5.355890089177974]); // angle 2π − arctan(4/3), not −0.9273
  close(P.log([0, -1]), [0, 3 * PI / 2]);
  close(P.log([-1, 0]), [0, PI]);
  close(P.exp(P.log([-3, 1])), [-3, 1]);
});

test("pairQuadratic and poly with real and complex coefficients", () => {
  assert.ok(P.pairQuadratic([0, 2]).every((v, i) => v === [1, 0, 4][i])); // zeros ±2i give z² + 4
  assert.deepEqual(P.pairQuadratic([-1, 1]), [1, 2, 2]);
  close(P.poly([2, 0, -1], [0, 1]), [-3, 0]); // 2z² − 1 at z = i
  close(P.poly([[1, 1], [0, 0]], [1, 1]), [0, 2]); // (1+i)z at z = 1+i is 2i
  close(P.poly([], [3, 4]), [0, 0]);
});

test("generated 'Length of the roots' feedback names the angle step exactly, 2π/5 and not 1.26 rad", () => {
  const roots = challenges(() => 0.7).find((d) => d.id === "roots"); // pair index 5 → w⁵, direction index 2 → i
  const c = roots.generate();
  assert.equal(c.prompt, "w⁵ = 32i has 5 solutions. How long is each of them?");
  assert.equal(c.options.find((o) => o[0] === c.answer)[1], "2");
  assert.ok(c.why.includes("they are 2π/5 apart"), c.why);
});
