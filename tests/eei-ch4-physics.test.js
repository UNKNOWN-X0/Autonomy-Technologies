// EEI Chapter 4 worked examples and independent answer keys for the 24 lab challenges.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const P = require("../js/eei/ch4-physics.js");

function close(actual, expected) {
  assert.ok(Math.abs(actual - expected) <= Math.max(1e-14, Math.abs(expected) * 1e-4), `Expected ${expected}, got ${actual}`);
}

test("§4.2 oblique wire: 0.4 sin 30° = 0.2 T and 3 · 0.25 · 0.2 = 0.15 N", () => {
  const result = P.wireForce(3, 0.25, 0.4, 30);
  close(result.perpendicular, 0.2);
  close(result.Fz, 0.15);
  assert.equal(P.wireForce(3, 0.25, 0.4, 0).Fz, 0);
  assert.equal(P.wireForce(3, 0.25, 0.4, 180).Fz, 0);
  close(P.wireForce(-3, 0.25, 0.4, 90).Fz, -0.3);
  close(P.wireForce(-3, 0.25, 0.4, -150).Fz, 0.15);
});

test("§4.3 round wire: area fraction inside, full 6 A outside, division by circumference", () => {
  assert.deepEqual(P.wireField(6, 0.002, 0), { enclosed: 0, H: 0 });
  const inside = P.wireField(6, 0.002, 0.001);
  assert.equal(inside.enclosed, 1.5);
  close(inside.H, 238.7324); // 1.5 A divided by 6.283 mm
  const surface = P.wireField(6, 0.002, 0.002);
  assert.equal(surface.enclosed, 6);
  close(surface.H, 477.4648);
  const outside = P.wireField(6, 0.002, 0.006);
  assert.equal(outside.enclosed, 6);
  close(outside.H, 159.1549); // 6 A divided by 37.699 mm
  close(P.wireField(6, 0.002, 0.002000001).H, 477.4646); // 6 A just outside the surface
  close(P.wireField(-6, 0.002, 0.006).H, -159.1549);
});

test("§4.3 slim toroid: zero crossings in the hole, 120 A in the core, signed cancellation outside", () => {
  const at = (r) => P.toroidField(300, 0.4, 0.04, 0.044, r);
  assert.deepEqual(at(0.03), { enclosed: 0, H: 0 });
  assert.equal(at(0.042).enclosed, 120);
  close(at(0.042).H, 454.7284); // 120 A divided by 263.894 mm
  close(at(0.04).H, 477.4648);
  close(at(0.043999999).H, 434.0589);
  assert.deepEqual(at(0.044), { enclosed: 0, H: 0 });
  assert.deepEqual(at(0.05), { enclosed: 0, H: 0 });
  close(P.toroidField(300, -0.4, 0.04, 0.044, 0.042).H, -454.7284);
});

test("§4.4 core to air: Bn = μ₀ · 4 · 25, Ht = 50 and α₂ = arctan(0.5)", () => {
  close(P.MU0, 1.25663706e-6);
  const r = P.interfaceFields(4, 1, 25, 50);
  assert.equal(r.Hn2, 100);
  assert.equal(r.Ht, 50);
  close(r.Bn, 125.6637e-6);
  close(r.Bt1, 251.3274e-6);
  close(r.Bt2, 62.83185e-6);
  close(r.alpha1, 63.43495);
  close(r.alpha2, 26.56505);
  assert.equal(P.interfaceFields(4, 1, 25, 0).alpha2, 0);
  assert.equal(P.interfaceFields(4, 1, 0, 50).alpha2, 90);
});

test("§4.6 rectangular core: integrate ln(5/3), compare the mean path, and count the linked turns", () => {
  const at = (turns, current) => P.toroidInductance(turns, current, 80, 0.03, 0.05, 0.01);
  const r = at(120, 0.4);
  close(r.L, 0.0011769422); // 80 · 120² · 0.010 · 2e−7 · 0.5108256
  close(r.mean, 0.001152); // mean path 0.08π m with area 200 mm²
  close(r.linkage, 470.7769e-6);
  close(r.flux, 3.923141e-6);
  close(r.energy, 94.15538e-6);
  close(at(240, 0.4).L, 0.0047077689);
  close(at(120, 0.2).energy, 23.53884e-6);
  assert.equal(at(120, 0).energy, 0);
  assert.equal(at(120, 0).flux, 0);
});

test("§4.6 radial slices add up to the exact flux as the sweep reaches the outer edge", () => {
  const N = 120, I = 0.4, mu = 80, a = 0.03, b = 0.05, h = 0.01;
  const count = 1000, width = (b - a) / count;
  let flux = 0;
  for (let i = 0; i < count; i++) {
    const rho = a + (i + 0.5) * width;
    flux += P.MU0 * mu * P.toroidField(N, I, a, b, rho).H * h * width;
  }
  close(flux, 3.923141e-6); // μ · 120 · 0.4 · 0.010 · ln(5/3) divided by 2π
  assert.equal(P.toroidInductance(N, I, mu, a, a, h).flux, 0);
});

test("§4.7 fixed turns: 0.05 mm equivalent core air length plus 1 mm gap", () => {
  const r = P.airGap(0.1, 1e-4, 2000, 0.001, 200, 0.25);
  close(r.coreR, 397887.36);
  close(r.gapR, 7957747.15);
  close(r.R, 8355634.51);
  close(r.AL, 119.67972e-9); // reciprocal of the total
  assert.equal(r.turns, 200);
  close(r.flux, 5.983986e-6); // 50 A divided by the total
  close(r.B, 0.05983986);
  close(r.L, 4.787189e-3);
});

test("§4.7 fixed target: 0.500 mH at 0.400 A requires more turns and less B with a wider gap", () => {
  const at = (d) => P.airGap(0.03 * Math.PI, 1e-4, 1000, d, 200, 0.4, 0.0005);
  const small = at(0.0005), large = at(0.002);
  close(small.R, 4728874);
  close(small.turns, 48.62547);
  close(small.B, 0.0411307);
  close(large.R, 16665494);
  close(large.turns, 91.28388);
  close(large.B, 0.02190967);
  close(large.L, 0.0005);
  close(at(0).turns, Math.sqrt(375)); // core reluctance alone is 750,000 A/Wb
  assert.equal(at(0).gapR, 0);
  assert.equal(P.airGap(0.1, 1e-4, 2000, 0.001, 200, 0, 0.0005).B, 0);
});

test("Chapter 4 fixed lab keys match the independently worked results", () => {
  function fake() {
    return new Proxy(function () {}, {
      get: (target, key) => key === "length" ? 0 : key === Symbol.toPrimitive ? () => "" : fake(),
      apply: () => fake(),
      set: () => true,
    });
  }
  const defs = [];
  const ctx = { EEI4: P, document: { querySelectorAll: () => [fake()] }, ResizeObserver: fake(),
    matchMedia: () => ({}), Lab: { experiment: (def) => defs.push(def) } };
  ctx.window = ctx;
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../js/eei/ch4-lab.js"), "utf8"), ctx);

  const expected = {
    "wire-force": { parallel: "Zero force", oblique: "150 mN", "reverse-current": "Away from you (−z)", "reverse-both": "Towards you (+z)" },
    "wire-field": { "interior-current": "1.5 A", "interior-field": "239 A/m", "exterior-field": "159 A/m", "field-peak": "2 mm" },
    "toroid-field": { hole: "0 A", "mean-radius": "455 A/m", outside: "0 A", "inner-radius": "477 A/m" },
    "field-refraction": { "normal-h": "100 A/m", "tangent-h": "50 A/m", "tangent-b": "62.8 µT", "refracted-angle": "26.6°" },
    "toroid-inductance": { "integrate-core": "1.18 mH", "double-turns": "4", "flux-per-turn": "3.92 µWb", "half-current-energy": "23.5 µJ" },
    "air-gap": { "reluctance-split": "20", "al-factor": "120 nH", "target-turns": "91.3 turns", "fixed-l-density": "21.9 mT" },
  };
  assert.deepEqual(Object.fromEntries(defs.map((d) => [d.id, Object.fromEntries(d.challenges.map((c) => [c.id, c.answer]))])), expected);
});
