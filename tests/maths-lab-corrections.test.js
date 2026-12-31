const assert = require("node:assert/strict");
const { test } = require("node:test");
const { loadExperiments } = require("../tools/lab-load.cjs");
const fourier = require("../js/maths/ch5-physics.js");

// The chapter physics suites recompute each answer. Check that the lab still presents
// those answers in the same challenge order, with intact number and unit pairs.
const answers = {
  "ch1-logic-and-sets": { gates: ["1", "0", "1", "P = 0, Q = 1"] },
  "ch2-numbers-and-induction": { binary: ["13", "(10000)₂", "(1100)₂", "p = 1, check = 0"] },
  "ch3-functions": { identities: ["2", "8.06", "6 sin(3x) cos(2x)", "π/6"] },
  "ch4-complex-numbers": { phasors: ["11.4 V", "−7i", "−10i Ω", "9 − 6i Ω"] },
  "ch5-vectors": { fourier: ["b₃ = −2", "0", "9", "34"] },
  "ch6-matrices": { circuit: ["3 A", "Away from A", "2 A", "(−1, 2, 3) A"] },
  "ch6a-moebius-maps": {
    ratio: ["line", "b", "−7 + 4i", "4"],
    pole: ["−3 + 2i", "∞", "3 − 2i", "×4"],
    steps: ["1 + 3i", "−0.25 − 0.25i", "3 + 3i", "−3 + i"],
    images: ["line", "0.5", "Outside the image circle", "−2 and 4"],
  },
  "ch7-linear-maps": { springs: ["Keeps its rest length", "6 rad/s", "(2, 3)", "3 and 7 rad/s"] },
};

for (const [chapter, experiments] of Object.entries(answers)) {
  const defs = loadExperiments("maths/" + chapter + "-lab.html");
  for (const [experiment, expected] of Object.entries(experiments)) {
    test("Chapter fix answers shown in " + experiment, () => {
      const { challenges } = defs.find((def) => def.id === experiment);
      const displayed = Array.from(challenges, (c) => c.options.find(([key]) => key === c.answer)[1]);
      assert.deepEqual(displayed, expected);
      for (const c of challenges) {
        for (const [key, label] of c.options) {
          assert.equal(label.replaceAll("\u00a0", " "), key);
        }
      }
    });
  }
}

test("§5.9 Fourier recall: the coefficient of sin 5x in 7 − 2 sin 5x is −2", () => {
  const coeffs = fourier.sineProjections((x) => 7 - 2 * Math.sin(5 * x), 5);
  assert.ok(Math.abs(coeffs[4] + 2) < 1e-12);
});
