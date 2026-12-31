const test = require("node:test");
const assert = require("node:assert/strict");
const P = require("../js/maths/ch6a-physics.js");
const { loadExperiments } = require("../tools/lab-load.cjs");

const challenges = Object.fromEntries(Object.values(P.fixed()).flat().map((c) => [c.id, c]));
const ratio = ({ a, b, k }) => P.geometry(P.ratioCurve(a, b, k));
const image = (s) => P.geometry(P.imageCurve(s.m, P.inputCurve(s)));
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, actual + " ≈ " + expected);
const point = (actual, expected) => actual.forEach((v, i) => close(v, expected[i]));
const eqAt = ([E, F, G, H], [x, y]) => E * (x * x + y * y) + F * x + G * y + H;

function challenge(id, answer, check) {
  test("lab challenge " + id, () => {
    const c = challenges[id];
    assert.equal(c.answer, answer);
    assert.equal(c.options.filter((opt) => opt === answer).length, 1);
    check(c.scene);
  });
}

challenge("equal-distances", "line", (s) => {
  const g = ratio(s);
  assert.equal(g.kind, "line");
  point(g.mid, [-0.4, -0.2]);
  point(P.ratioTrace(s, 0, 5), [-1, 1]);
  for (const t of [-1, 0, 0.8]) {
    const z = P.ratioTrace(s, t, 5);
    close(P.distance(z, s.a), P.distance(z, s.b));
  }
});
challenge("inside-mark", "b", (s) => {
  const g = ratio(s);
  point(g.mid, [3, 4]);
  close(P.distance(g.mid, s.b), Math.sqrt(5));
  close(g.r, 2 * Math.sqrt(5));
  close(P.distance(g.mid, s.a), 4 * Math.sqrt(5));
});
challenge("square-the-ratio", "−7 + 4i", (s) => {
  const g = ratio(s);
  point(g.mid, [-7, 4]);
  close(g.r, 2 * Math.sqrt(10));
  const z = P.ratioTrace(s, 0.4, 6);
  close(P.distance(z, s.a) / P.distance(z, s.b), 0.5);
});
challenge("radius-from-gap", "4", (s) => {
  const g = ratio(s);
  point(g.mid, [10, 0]);
  close(g.r, 4);
  close(P.distance([14, 0], s.a), 4 * P.distance([14, 0], s.b));
});

challenge("bottom-zero", "−3 + 2i", ({ m }) => {
  const coefficients = P.coefficients(m, 2);
  assert.deepEqual(coefficients, { a: [4, -2], b: [16, -10], c: [2, 0], d: [6, -4] });
  point(P.add(P.mul(coefficients.c, [-3, 2]), coefficients.d), [0, 0]);
  point(P.add(P.mul(coefficients.a, [-3, 2]), coefficients.b), [8, 4]);
  assert.equal(P.map(m, [-3, 2]), null);
});
challenge("at-the-pole", "∞", ({ m, end }) => {
  point(end, [1, 2]);
  assert.equal(P.map(m, end), null);
  point(P.map(m, [1.01, 2]), [298, 1]);
});
challenge("from-infinity", "3 − 2i", ({ m, end }) => {
  assert.equal(end, null);
  point(P.map(m, end), [3, -2]);
  point(P.map(m, [998, -1]), [2.998, -1.999]);
});
challenge("shrink-the-gap", "×4", ({ m, start, end }) => {
  close(P.distance(start, m.s), 3);
  close(P.distance(end, m.s), 0.75);
  point(P.map(m, start), [-1, 4]);
  point(P.map(m, end), [-1, 10]);
});

function at(s, step) {
  const f = P.stepFigure(s.m, s.curve, s.z, step);
  close(eqAt(f.curve, f.z), 0);
  return f.z;
}

challenge("first-shift", "1 + 3i", (s) => point(at(s, 1), [1, 3]));
challenge("take-reciprocal", "−0.25 − 0.25i", (s) => {
  point(at(s, 1), [-2, 2]);
  point(at(s, 2), [-0.25, -0.25]);
});
challenge("multiply-by-q", "3 + 3i", (s) => {
  point(at(s, 2), [0.5, -0.5]);
  point(at(s, 3), [3, 3]);
});
challenge("last-shift", "−3 + i", (s) => {
  point(at(s, 1), [2, 1]);
  point(at(s, 2), [0.4, -0.2]);
  point(at(s, 3), [-1, -2]);
  point(at(s, 4), [-3, 1]);
  point(P.map(s.m, s.z), [-3, 1]);
});

challenge("circle-through-pole", "line", (s) => {
  assert.equal(image(s).kind, "line");
  close(eqAt(P.inputCurve(s), s.m.s), 0);
  const eq = P.imageCurve(s.m, P.inputCurve(s));
  close(eqAt(eq, [1 / 3, 1]), 0);
  close(eqAt(eq, [1 / 3, 2 / 3]), 0);
});
challenge("line-to-circle", "0.5", (s) => {
  const g = image(s);
  assert.equal(g.kind, "circle");
  point(g.mid, [1.5, 0]);
  close(g.r, 0.5);
  point(P.map(s.m, null), [1, 0]);
  point(P.map(s.m, [3, 0]), [2, 0]);
});
challenge("inside-to-outside", "Outside the image circle", (s) => {
  const g = image(s);
  point(g.mid, [-4, 0]);
  close(g.r, 4);
  point(P.map(s.m, [2, 0]), [4, 0]);
  assert.ok(P.distance([4, 0], g.mid) > g.r);
  assert.equal(P.map(s.m, [1, 0]), null);
});
challenge("two-fixed-points", "−2 and 4", (s) => {
  assert.deepEqual(P.fixedPoints(s.m), [[-2, 0], [4, 0]]);
  P.fixedPoints(s.m).forEach((z) => point(P.map(s.m, z), z));
});

test("guide §6.8 worked example has centre −2 − i and radius 2√5", () => {
  const g = ratio({ a: [2, 7], b: [-1, 1], k: 2 });
  point(g.mid, [-2, -1]);
  close(g.r, 2 * Math.sqrt(5));
});

test("guide §6.9 worked example sends ∞ to 2 and the pole −i/2 to ∞", () => {
  const m = P.split({ a: [4, 0], b: [-7, 0], c: [2, 0], d: [0, 1] });
  point(m.s, [0, -0.5]);
  assert.equal(P.map(m, m.s), null);
  point(P.map(m, null), [2, 0]);
  point(P.map(m, [1.2, 0.6]), [0, 1]);
});

test("guide §6.10 worked example takes i to 4 + i in four steps", () => {
  const m = P.split({ a: [2, -1], b: [2, 3], c: [1, 0], d: [1, 0] });
  assert.deepEqual(m, { p: [2, -1], q: [0, 4], s: [-1, 0] });
  const scene = { m, z: [0, 1], curve: P.circle([1, 1], 1) };
  [[1, 1], [0.5, -0.5], [2, 2], [4, 1]].forEach((z, i) => point(at(scene, i + 1), z));
});

test("guide §§6.11 and 6.12 worked images and fixed points", () => {
  const m = P.split({ a: [4, 0], b: [2, 0], c: [1, 0], d: [-4, 0] });
  const g = P.geometry(P.imageCurve(m, P.circle([0, 0], 2)));
  point(g.mid, [-2, 0]);
  close(g.r, 3);
  for (const z of [[-2, 0], [2, 0], [0, 2]]) close(P.distance(P.map(m, z), g.mid), 3);
  const fixed = P.split({ a: [6, 0], b: [-2, 0], c: [1, 0], d: [3, 0] });
  assert.deepEqual(P.fixedPoints(fixed), [[1, 0], [2, 0]]);
});

test("curve and pole edge cases preserve the extended-plane rules", () => {
  const m = { p: [1, 2], q: [0, 2], s: [-2, 1] };
  const curve = P.circle([-1.75, 1], 0.25);
  assert.equal(P.geometry(P.imageCurve(m, curve)).kind, "line");
  assert.equal(P.stepFigure(m, curve, m.s, 2).z, null);
  for (const step of [1, 2, 3, 4]) {
    const previous = P.stepFigure(m, curve, [-1.5, 1], step - 1);
    const expected = P.stepFigure(m, curve, [-1.5, 1], step);
    const last = P.stepTransition(m, previous, step, 1);
    point(last.z, expected.z);
    last.curve.forEach((v, i) => close(v, expected.curve[i]));
  }
  const nearlyEqual = { a: [-4, -1], b: [3, 2], k: 1 + Number.EPSILON };
  const z = P.ratioTrace(nearlyEqual, 0.7, 8);
  close(P.distance(z, nearlyEqual.a) / P.distance(z, nearlyEqual.b), nearlyEqual.k);
});

test("Chapter 6a registers each computed answer with a linked rule question", () => {
  const defs = loadExperiments("maths/ch6a-moebius-maps-lab.html");
  assert.deepEqual(defs.map((d) => d.id), ["ratio", "pole", "steps", "images"]);
  for (const d of defs) {
    for (const c of d.challenges) {
      assert.equal(c.answer, challenges[c.id].answer);
      assert.equal(c.rule.options.filter((name) => name === c.rule.answer).length, 1);
      assert.match(c.rule.href, /^#rule-/);
    }
    for (const sample of [0, 0.51, 0.999]) {
      const q = P.generated(d.id, () => sample);
      assert.match(q.id, /^gen-/);
      assert.equal(new Set(q.options).size, q.options.length);
      assert.equal(q.options.filter((option) => option === q.answer).length, 1);
    }
  }
});
