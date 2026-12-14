const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const P = require("../js/eei/ch5-physics.js");

function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-10, `expected ${expected}, got ${actual}`);
}

test("§5.1.1 worked sliding bar: 0.180 V, 30 mA, 3.375 mN drag and 5.40 mW", () => {
  const r = P.movingBar(0.45, 0.25, 1.6, 6);
  near(r.voltage, 0.18);
  near(r.current, 0.03);
  near(r.force, -0.003375);
  near(r.mechanical, 0.0054);
  near(r.electrical, 0.0054);

  const reverse = P.movingBar(0.45, 0.25, -1.6, 6);
  near(reverse.voltage, -0.18);
  near(reverse.current, -0.03);
  near(reverse.force, 0.003375);
  near(reverse.mechanical, 0.0054);
  near(reverse.electrical, 0.0054);
});

test("practice 1: the applied force is 4.2 mN rightward to maintain speed, delivering 6.30 mW", () => {
  const r = P.movingBar(0.35, 0.4, 1.5, 7);
  near(r.voltage, 0.21);
  near(r.current, 0.03);
  near(r.force, -0.0042);
  near(r.mechanical, 0.0063);
  near(r.electrical, 0.0063);
  near(P.movingBar(0.35, 0.4, 0, 7).voltage, 0);
});

test("§5.1.3 worked example and practice 6: Faraday voltage from a signed flux rate", () => {
  near(P.inducedVoltage(0.0072 / 0.3), -0.024);
  near(P.inducedVoltage(0.025 * (0.06 - 0.3) / 0.08), 0.075);
  near(P.inducedVoltage(0.02, 5), -0.1);
});

test("loop-crossing challenges: zero outside and inside, equal and opposite pulses", () => {
  const sample = (x, B = 0.5) => P.stripLoop(B, 0.2, 0.3, 0.4, x);
  const cases = [
    [-1.5, 0, 0, 0], [-1, 0, 0, -0.06], [-0.5, 0.5, 0.015, -0.06],
    [0, 1, 0.03, 0], [0.5, 1, 0.03, 0], [1, 1, 0.03, 0.06],
    [1.5, 0.5, 0.015, 0.06], [2, 0, 0, 0], [2.5, 0, 0, 0],
  ];
  for (const [position, overlap, flux, emf] of cases) {
    const actual = sample(position);
    near(actual.overlap, overlap);
    near(actual.flux, flux);
    near(actual.emf, emf);
  }
  near(sample(-0.5, -0.5).emf, 0.06);
  near(sample(1.5, -0.5).emf, -0.06);
  for (const x of [-0.5, 0.5, 1.5]) {
    // The central difference spans 0.002 loop widths, which takes 1 ms at 0.4 m/s.
    const delta = sample(x + 0.001).flux - sample(x - 0.001).flux;
    near(sample(x).emf, -delta / 0.001);
  }
});

test("§5.2.1 worked example and practice 3: passive voltage follows the signed current slope", () => {
  const steady = P.inductor(0.08, 0.3, 0);
  near(steady.voltage, 0);
  near(steady.linkage, 0.024);
  near(P.inductor(0.08, 0.3, 7.5).voltage, 0.6);
  near(P.inductor(0.15, 0.6, -8).voltage, -1.2);
});

test("energy challenge: the current reversal runs smoothly from +2.4 A to −2.4 A", () => {
  const first = P.currentReversal(-2.4, 0.2, 0);
  const middle = P.currentReversal(-2.4, 0.2, 0.5);
  const last = P.currentReversal(-2.4, 0.2, 1);
  near(first.current, 2.4);
  near(first.slope, 0);
  near(middle.current, 0);
  near(middle.slope, -2.4 * Math.PI / 0.2);
  near(last.current, -2.4);
  near(last.slope, 0);
  // The stored energy is symmetric about the reversal.
  near(P.inductor(0.075, first.current, 0).energy, P.inductor(0.075, last.current, 0).energy);
  const h = 1e-6, a = 0.3;
  const numeric = (P.currentReversal(-2.4, 0.2, a + h).current - P.currentReversal(-2.4, 0.2, a - h).current) / (2 * h * 0.2);
  assert.ok(Math.abs(P.currentReversal(-2.4, 0.2, a).slope - numeric) < 1e-6);
});

test("practice 5: 216 mJ is stored for either sign of 2.4 A", () => {
  near(P.inductor(0.075, -2.4, 0).energy, 0.216);
  near(P.inductor(0.075, 2.4, 0).energy, 0.216);
  near(P.inductor(0.075, 0, 0).energy, 0);
});

test("coupled-coil dot challenges and practice 2: open secondary has only mutual voltage", () => {
  const same = P.coupledCoils(0.009, 0.016, 0.5, 1, 20, 0);
  const opposite = P.coupledCoils(0.009, 0.016, 0.5, -1, 20, 0);
  near(same.mutual, 0.006);
  near(same.voltage2, 0.12);
  near(opposite.mutual, -0.006);
  near(opposite.voltage2, -0.12);
  near(P.coupledCoils(0.004, 0.025, 0.6, 1, -15, 0).voltage2, -0.09);
  near(P.coupledCoils(0.004, 0.025, 0, 1, -15, 0).voltage2, 0);
});

test("§5.4.1 worked example: signed mutual terms add once to the own-winding terms", () => {
  const r = P.coupledCoils(0.009, 0.016, 0.5, -1, 20, -10);
  near(r.mutual, -0.006);
  near(r.mutual1, 0.06);
  near(r.mutual2, -0.12);
  near(r.voltage1, 0.24);
  near(r.voltage2, -0.28);
});

test("§5.4.3 worked step-down example: same flux slope in both windings and equal port power", () => {
  const r = P.transformer(150, 50, 36, 20, 1);
  near(r.ratio, 3);
  near(r.fluxRate, 0.24);
  near(r.voltage2, 12);
  near(r.current2, 0.6);
  near(r.current1, 0.2);
  near(r.power, 7.2);
  near(r.voltage2 * r.current2, 7.2);
  near(r.reflected, 180);
});

test("practice 7 and 10: negative port ratios and squared reflected resistance", () => {
  const r = P.transformer(200, 50, 48, 15, -1);
  near(r.voltage2, -12);
  near(r.current2, -0.8);
  near(r.current1, 0.2);
  near(r.reflected, 240);
  near(P.transformer(200, 50, 0, 15, -1).reflected, 240);
  near(P.transformer(50, 100, 12, 10, 1).reflected, 2.5);
});

test("§5.5.1 worked alternator: four quarter turns through the flux and voltage waveform", () => {
  const peak = 2.4 * Math.PI; // 40 turns × 0.00120 Wb × 50π rad/s.
  for (const [phase, flux, voltage] of [[0, 0.0012, 0], [0.25, 0, peak], [0.5, -0.0012, 0], [0.75, 0, -peak]]) {
    const r = P.alternator(40, 0.3, 0.004, 25, phase);
    near(r.peakFlux, 0.0012);
    near(r.flux, flux);
    near(r.voltage, voltage);
    near(r.peak, peak);
    near(r.period, 0.04);
    near(r.quarterPeriod, 0.01);
  }
});

test("practice 16: twice the angular speed and half the field preserve the peak", () => {
  const r = P.alternator(40, 0.15, 0.004, 50, 0.25);
  near(r.peak, 2.4 * Math.PI);
  near(r.peakFlux, 0.0006);
  near(r.period, 0.02);
  near(r.quarterPeriod, 0.005);
});

test("all 24 fixed lab keys match the hand-computed answers", () => {
  // Capture the real challenge definitions without starting the browser or animation.
  const canvas = { getContext: () => ({}), getAttribute: () => "" };
  const controls = { querySelectorAll: () => [], querySelector: () => ({}), addEventListener() {} };
  const root = { querySelector: (selector) => ({
    ".stage": { querySelector: () => canvas }, ".controls": controls, ".challenge": {},
  })[selector] };
  const definitions = {};
  const code = fs.readFileSync(path.join(__dirname, "../js/eei/ch5-lab.js"), "utf8");
  vm.runInNewContext(code, {
    window: { EEI5: P, matchMedia: () => ({}) },
    document: { querySelectorAll: () => [root] },
    ResizeObserver: class { observe() {} },
    Lab: { experiment: (def) => { definitions[def.id] = Array.from(def.challenges, ({ answer }) => answer); } },
  });
  assert.deepEqual(definitions, {
    "moving-bar": ["+180 mV", "Right", "3.38 mN", "+6.3 mW"],
    "loop-crossing": ["0 V", "−60 mV", "Clockwise", "Positive then negative"],
    "self-induction": ["0 V", "−1.2 V", "+600 mV", "+216 mJ"],
    "coupled-coils": ["+120 mV", "−120 mV", "−90 mV", "−280 mV"],
    "ideal-transformer": ["+12 V", "+200 mA", "−12 V", "+2.5 Ω"],
    "alternator": ["0 V", "+10 ms", "+7.54 V", "+7.54 V"],
  });
});
