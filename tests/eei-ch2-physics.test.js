// Chapter 2 lab arithmetic and answer data cross-checks against the guide's worked examples.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const P = require("../js/eei/ch2-physics.js");

const close = (actual, expected, rel = 0.005) => assert.ok(Math.abs(actual - expected) <= Math.max(1e-12, Math.abs(expected) * rel), `${actual} is not within ${rel * 100}% of ${expected}`);

test("current, surface projection, drift, conductivity, wire, and tolerance match Chapter 2 examples", () => {
  close(P.current(3.6, 9), 0.4);
  close(P.throughSurface(8, 2, 60), 8);
  close(P.drift(4.12e-3, 0.2), -8.24e-4);
  close(P.conductivity(8.5e28, 4.12e-3, 0, 3.9e-3), 56.10204e6);
  close(P.conductivity(8.5e28, 4.12e-3, 100, 3.9e-3), 40.36118e6);
  close(P.wire(56e6, 8, Math.PI * 1e-6), 0.04547284);
  close(12 / P.wire(56e6, 2, 0.001488e-6), 0.499968); // Wire lab's rounded cross-sectional area.
  close(P.tolerance(100, 0.1).low, 90);
  close(P.tolerance(100, 0.1).high, 110);
});

test("conductivity-interface worked values and resistor power/energy agree", () => {
  const v = P.interface(2, 8, 4, 3);
  close(v.Jn1, 4);
  close(v.Jn2, 4);
  close(v.Et1, 3);
  close(v.Et2, 3);
  close(v.Jt1, 6);
  close(v.Jt2, 24);
  close(v.En1, 2);
  close(v.En2, 0.5);
  close(v.alpha1, 0.9827937);
  close(v.alpha2, 1.4056476);
  const p = P.power(12, 0.5, 24);
  close(p.P, 6);
  close(p.fromU, 6);
  close(p.fromI, 6);
  close(P.energy(6, 180), 1080);
  const density = P.powerDensity(6, 100, 0.01);
  close(density.density, 600);
  close(density.total, 6);
});

test("oriented current and drift keep their signs, and reversed resistor fields still dissipate power", () => {
  close(P.current(-3.6, 9), -0.4);
  close(P.throughSurface(8, 2, 120), -8);
  close(P.throughSurface(8, 2, 90), 0);
  close(P.drift(4.12e-3, -0.2), 8.24e-4);
  assert.deepEqual(P.power(-12, -0.5, 24), { P: 6, fromU: 6, fromI: 6 });
  assert.deepEqual(P.powerDensity(-6, -100, 0.01), { density: 600, total: 6 });
});

function fake() {
  return new Proxy(function () {}, {
    get: (t, p) => (p === Symbol.toPrimitive ? () => "" : p === "forEach" ? () => {} : p === "length" ? 0 : fake()),
    apply: () => fake(), construct: () => fake(), set: () => true,
  });
}
function definitions(wire = fake(), tween = () => Promise.resolve()) {
  const root = path.join(__dirname, "..");
  const doc = {
    querySelectorAll(selector) {
      if (selector === '[data-experiment="wire"]') return [wire];
      return selector.includes("data-experiment=") ? [fake()] : [];
    },
  };
  const defs = [], window = { document: doc, EEI2: P, getComputedStyle: fake(), matchMedia: fake(), requestAnimationFrame() {}, addEventListener() {}, ResizeObserver: fake(), console, Lab: { experiment: (d) => (defs.push(d), {}), tween, reduce: true } };
  window.window = window;
  const html = fs.readFileSync(path.join(root, "eei/ch2-stationary-currents-lab.html"), "utf8");
  const src = [...html.matchAll(/<script src="\.\.\/(js\/[^\"]+)"/g)].map((m) => m[1]).filter((s) => s === "js/eei/ch2-lab.js");
  const context = vm.createContext(window);
  src.forEach((file) => vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), context));
  return defs;
}

test("the length and diameter reveals animate to the keyed resistance ratios", async () => {
  const readout = { textContent: "" };
  const wire = {
    querySelector: (selector) => selector === '[data-out="R"]' ? readout : fake(),
    querySelectorAll: () => [],
  };
  const frames = [];
  const tween = async (_duration, draw) => {
    for (const progress of [0, 0.5, 1]) {
      draw(progress);
      frames.push(Number.parseFloat(readout.textContent));
    }
  };
  const experiment = definitions(wire, tween).find((def) => def.id === "wire");
  for (const id of ["wire-length", "wire-area"]) {
    const challenge = experiment.challenges.find((item) => item.id === id);
    frames.length = 0;
    experiment.setup(challenge);
    await challenge.reveal();
    const [start, middle, end] = frames;
    close(end / start, challenge.guesses[challenge.answer]);
    assert.ok(middle > Math.min(start, end) && middle < Math.max(start, end), id);
  }
});

test("all 24 fixed answer keys match independently worked challenge values", () => {
  const expected = {
    "current-rate": 12, "surface-angle": 8, "electron-sign": 1, "stationary-balance": 3,
    "drift-direction": -1, "drift-speed": -8.24e-4, conductivity: 2, "temperature-response": 1.39,
    "wire-length": 2, "wire-area": 0.25, "wire-ohm": 0.5, "drive-condition": 0.5,
    "tolerance-band": 110, "series-precision": 0.05, "inside-band": 1, "overlap-bands": 1,
    "normal-current": 4, "tangent-field": 3, "component-ratios": 4, "current-angle": 80.53768,
    "power-voltage": 6, "power-current": 6, "energy-time": 1080, "power-density": 6,
  };
  const defs = definitions();
  const challenges = defs.flatMap((d) => d.challenges);
  assert.deepEqual(challenges.map((c) => c.id).sort(), Object.keys(expected).sort());
  for (const c of challenges) {
    assert.ok(c.options.some((o) => o[0] === c.answer), `${c.id} answer option exists`);
    close(c.expected, expected[c.id]);
    close(c.guesses[c.answer], expected[c.id]);
  }
});

test("generated answer labels agree with arithmetic from the challenge inputs", () => {
  const answer = {
    current: ({ q, rate }) => q * rate,
    drift: ({ mu, E }) => -(mu * E) / 1000,
    wire: ({ kappa, length, area }) => (length / area) / kappa, // MS/m and mm² cancel.
    tolerance: ({ nominal, tau }) => nominal + nominal * tau,
    interface: ({ k1, k2 }) => k2 / k1,
    power: ({ source, R }) => (source / R) * source,
  };
  for (const d of definitions()) {
    assert.equal(typeof d.generate, "function", `${d.id} offers fresh numerical practice`);
    for (let i = 0; i < 300; i++) {
      const c = d.generate();
      assert.ok(c.id.startsWith("gen-"));
      assert.equal(c.options.filter((o) => o[0] === c.answer).length, 1);
      const label = c.options.find((o) => o[0] === c.answer)[1].replace("−", "-");
      const actual = Number.parseFloat(label.match(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/i)[0]);
      const expected = answer[d.id](c.state);
      close(c.expected, expected);
      close(actual, expected, 0.006);
    }
  }
});
