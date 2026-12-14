// EEI Chapter 3 lab answer keys and representative guide answers.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const P = require("../js/eei/ch3-physics.js");

function challenges() {
  const fake = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => "" : fake()), apply: () => fake(), set: () => true });
  const defs = [];
  const ctx = vm.createContext({ document: fake(), getComputedStyle: fake(), Lab: { experiment: (d) => defs.push(d), tween: () => Promise.resolve() }, EEI3: P });
  ctx.window = ctx;
  vm.runInContext(fs.readFileSync(path.join(__dirname, "../js/eei/ch3-lab.js"), "utf8"), ctx);
  return defs;
}
const close = (actual, expected, rel = 0.005) => assert.ok(Math.abs(actual - expected) <= Math.max(1e-12, Math.abs(expected) * rel), `${actual} is not within ${rel * 100}% of ${expected}`);

test("the 20 fixed Chapter 3 answers agree with the worked circuits", () => {
  const expected = {
    sources: ["8", "6", "par", "i"],
    kirchhoff: ["3", "1", "6", "-6"],
    dividers: ["8", "6", "same", "20"],
    power: ["4", "9", "50", "trade"],
    nodal: ["6", "3", "9", "more"],
  };
  const defs = challenges();
  assert.deepEqual(defs.map((d) => d.id), Object.keys(expected));
  for (const def of defs) {
    assert.deepEqual(Array.from(def.challenges, (c) => c.answer), expected[def.id], def.id);
    assert.deepEqual(Array.from(def.challenges, (c) => c.solve()), expected[def.id], def.id);
  }
});

test("sources: the battery worked example and practice 2 and 7", () => {
  const r = P.realSource(12, 0.5, 5.5); // worked example: one battery, two models
  close(r.I, 2); close(r.U, 11); close(r.Ishort, 24);
  close(P.currentDivider(24, 5.5, 0.5), 2); // the current-source model gives the same load current
  assert.deepEqual(P.openLoss(12, 0.5), { voltageModel: 0, currentModel: 288 });
  assert.deepEqual(P.toCurrentSource(12, 0.5), { I0: 24, Ri: 0.5 });
  const p2 = P.realSource(9, 1.5, 3); close(p2.I, 2); close(p2.U, 6); close(p2.Ishort, 6); // practice 2
  close(P.toVoltageSource(0.05, 200).U0, 10); // practice 7
});

test("Kirchhoff: the mesh and node worked examples and practice 3 and 10", () => {
  close(P.kvlClose([[12, -1], [3, 1], [5, 1]], 1), 4); // worked example: U3 = 4 V
  close(P.kclOut([3, -0.8], [1.2]), 1.0); // worked example: I4 = 1.0 A
  close(P.kclOut([3, -0.5], [1.2]), 1.3); // practice 3
  close(P.kvlClose([[15, -1], [4, 1], [6, 1]], 1), 5); // practice 10
});

test("resistor networks: reduction, dividers and power from §3.5 and the practice", () => {
  close(P.series(6, P.par(12, 4)), 9); // worked example
  close(P.par(10, 20, 30), 5.4545); // practice 1
  close(P.divider(24, 3000, 9000), 18); // practice 6
  close(P.divider(12, 10000, 10000, 10000), 4); close(P.divider(12, 10000, 10000, 1e6), 5.97); // worked example, loaded divider
  close(P.divider(10, 1000, 1000, 1000), 3.333); close(P.divider(10, 1000, 1000, 100000), 4.975); // practice 11
  close(P.currentDivider(0.06, 2000, 3000), 0.036); // practice 22
  close(P.maxPower(6, 3), 3); close(P.efficiency(3, 3), 0.5); // practice 12
  close(P.loadPower(12, 2, 2), 18); close(P.loadPower(12, 2, 8), 11.52); close(P.efficiency(2, 8), 0.8); // worked example, matched versus efficient
  close(P.efficiency(0.1, 1.9), 0.95); // practice 19
});

test("open and short circuits follow the terminal line and load-power limits (slides 172–174, 224, 227)", () => {
  assert.deepEqual(P.realSource(12, 4, Infinity), { I: 0, U: 12, Ishort: 3 });
  assert.deepEqual(P.realSource(12, 4, 0), { I: 3, U: 0, Ishort: 3 });
  assert.strictEqual(P.par(8, Infinity), 8);
  assert.strictEqual(P.par(8, 0), 0);
  assert.strictEqual(P.loadPower(12, 4, Infinity), 0);
  assert.strictEqual(P.loadPower(12, 4, 0), 0);
  assert.strictEqual(P.totalPower(12, 4, Infinity), 0);
  assert.strictEqual(P.totalPower(12, 4, 0), 36);
  assert.strictEqual(P.totalPower(12, 4, 4), 18);
  assert.strictEqual(P.efficiency(4, Infinity), 1); // Limit from finite loads.
  assert.strictEqual(P.efficiency(4, 0), 0);
  assert.strictEqual(P.fmt(Infinity, "Ω"), "∞");
  assert.strictEqual(P.fmt(-0.0125, "A"), "−12.5 mA");
});

test("larger networks: superposition, the node-voltage example, practice 9, the bridge and both exam problems", () => {
  const s = P.superpose(10, 1, 2, 3); close(s.phi / 3, 2.4); close(s.P2, 17.28); close(s.P2wrong, 12.48); // worked superposition
  const [p2, p3] = P.cramer2(1.25, -0.5, -0.5, 0.7, 5, 0.5); close(p2, 6); close(p3, 5); // node-voltage worked example
  close(P.superpose(12, 0.5, 4, 12).phi, 10.5); // practice 9
  close(P.bridgeRx(150, 220, 330), 100); close(P.bridgeRx(100, 470, 1000), 47); // practice 14, worked bridge
  // exam 1: battery 12 V, 1 Ω; divider 5 Ω over 6 Ω; load 3 Ω across the 6 Ω
  const I = 12 / (1 + 5 + P.par(6, 3)); close(I, 1.5); close(I * P.par(6, 3), 3);
  const thev = P.toVoltageSource(P.toCurrentSource(12, 6).I0, P.par(6, 6)); close(thev.U0, 6); close(thev.Ri, 3); close(P.maxPower(6, 3), 3);
  // exam 2: 12 V through 3 Ω into n2, 6 Ω to ground, 1 A into n2
  const e2 = P.superpose(12, 1, 3, 6); close(e2.fromU, 8); close(e2.fromI, 2); close(e2.phi, 10); close(e2.P2, 16.667); close(e2.P2wrong, 11.333);
});

test("the slip on printed page 233: the superposition cross term needs R2", () => {
  const s = P.superpose(10, 1, 2, 3);
  close(s.P2 - s.P2wrong, 4.8); // 2 × 2 A × 0.4 A × 3 Ω.
  const opposed = P.superpose(10, -5, 2, 3);
  close(opposed.phi, 0);
  close(opposed.P2, 0);
  close(opposed.P2wrong, 24);
});
