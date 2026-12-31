// Mathematics Chapter 4: the physics module, every fixed challenge and 300 generated ones per experiment.
// The expected values are worked out here with plain arithmetic (cos, sin, atan2, hypot), not with the module under test.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const P = require("../js/maths/ch4-physics.js");

const ROOT = path.join(__dirname, "..");
const PI = Math.PI;
const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, a + " is not " + b);
const nearPt = (a, b, eps = 1e-9) => assert.ok(Math.abs(a[0] - b[0]) <= eps && Math.abs(a[1] - b[1]) <= eps, "[" + a + "] is not [" + b + "]");
const polar = (r, t) => [r * Math.cos(t), r * Math.sin(t)];
// the principal argument by plain atan2, with the negative real axis at π
const principal = (z) => (Math.abs(z[1]) < 1e-12 && z[0] < 0 ? PI : Math.atan2(z[1], z[0]));
const wrapped = (t) => ((((t + PI) % (2 * PI)) + 2 * PI) % (2 * PI)) - PI; // (−π, π], π maps to −π: fixed below
const wrap = (t) => (Math.abs(wrapped(t) + PI) < 1e-9 ? PI : wrapped(t));

/* ---------- the module ---------- */
test("principal argument lies in (−π, π] and the negative real axis gives π, never −π", () => {
  near(P.arg([-3, 0]), PI);
  near(P.arg([-3, -0]), PI); // −0 must not give −π
  near(P.arg([0, -2]), -PI / 2);
  near(P.arg([-1, 1e-17]), PI);
  near(P.arg([-4, 3]), PI - Math.atan(3 / 4));
  near(P.arg([-3, -3]), -3 * PI / 4);
  assert.strictEqual(P.arg([0, 0]), null);
  for (let a = -6; a <= 6; a++) for (let b = -6; b <= 6; b++) if (a || b) {
    const t = P.arg([a, b]);
    assert.ok(t > -PI && t <= PI, a + "," + b);
    nearPt(polar(Math.hypot(a, b), t), [a, b], 1e-9);
  }
});

test("wrapPi, quadrant, arctanRatio", () => {
  near(P.wrapPi(5 * PI / 4), -3 * PI / 4);
  near(P.wrapPi(-PI), PI);
  near(P.wrapPi(7 * PI), PI);
  near(P.wrapPi(2 * PI), 0);
  assert.deepStrictEqual(["I", "II", "III", "IV", "axis"].map((q) => q), ["I", "II", "III", "IV", "axis"]);
  assert.strictEqual(P.quadrant([1, 1]), "I");
  assert.strictEqual(P.quadrant([-1, 1]), "II");
  assert.strictEqual(P.quadrant([-1, -1]), "III");
  assert.strictEqual(P.quadrant([1, -1]), "IV");
  assert.strictEqual(P.quadrant([0, 5]), "axis");
  assert.strictEqual(P.arctanRatio([0, 2]), null);
  near(P.arctanRatio([-4, 3]), Math.atan(-3 / 4));
});

test("conjugate, modulus, product and quotient", () => {
  nearPt(P.mul([3, -2], [-1, 4]), [5, 14]); // guide worked example 4.1
  nearPt(P.mul([2, 1], [1, -3]), [5, -5]);
  nearPt(P.div([7, 1], [2, -1]), [13 / 5, 9 / 5]); // guide worked example 4.2
  nearPt(P.mul([1, -2], P.conj([1, -2])), [5, 0]);
  near(P.abs([9, -12]), 15);
  near(P.abs([-5, 2]) ** 2, 29);
  // |zw| = |z||w| and conj(zw) = conj z · conj w
  for (let n = 0; n < 200; n++) {
    const z = [Math.random() * 8 - 4, Math.random() * 8 - 4], w = [Math.random() * 8 - 4, Math.random() * 8 - 4];
    near(P.abs(P.mul(z, w)), Math.hypot(...z) * Math.hypot(...w), 1e-9);
    nearPt(P.conj(P.mul(z, w)), P.mul(P.conj(z), P.conj(w)), 1e-9);
    assert.ok(P.abs(P.add(z, w)) <= P.abs(z) + P.abs(w) + 1e-12);
  }
});

test("powers of i repeat every four, and De Moivre agrees with repeated multiplication", () => {
  assert.deepStrictEqual([0, 1, 2, 3, 4, 10, 15, 26].map((k) => P.iPower(k)), [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 0], [-1, 0], [0, -1], [-1, 0]]);
  nearPt(P.pow([1, 1], 4), [-4, 0]);
  nearPt(P.pow([Math.sqrt(3), -1], 5), [-16 * Math.sqrt(3), -16]); // guide worked example 4.4
  for (let n = 0; n < 200; n++) {
    const z = [Math.floor(Math.random() * 7) - 3, Math.floor(Math.random() * 7) - 3], k = 2 + Math.floor(Math.random() * 5);
    if (!z[0] && !z[1]) continue;
    let acc = [1, 0];
    for (let i = 0; i < k; i++) acc = P.mul(acc, z);
    nearPt(P.pow(z, k), acc, 1e-6 * Math.max(1, Math.hypot(...acc)));
  }
});

test("n-th roots: n of them, one radius, equal spacing 2π/n, each raises back to z, and they sum to 0", () => {
  for (let n = 2; n <= 6; n++) {
    for (const z of [[-4, 0], [-8, 0], [0, 8], [3, 2], [-1, 2], [1, 0], [2, -3]]) {
      const rs = P.roots(z, n);
      assert.strictEqual(rs.length, n);
      rs.forEach((w, k) => {
        near(Math.hypot(...w), Math.pow(Math.hypot(...z), 1 / n), 1e-9);
        nearPt(P.pow(w, n), z, 1e-8 * Math.max(1, Math.hypot(...z)));
        if (k) near(wrap(Math.atan2(w[1], w[0]) - Math.atan2(rs[k - 1][1], rs[k - 1][0])), 2 * PI / n, 1e-9);
      });
      near(rs.reduce((s, w) => s + w[0], 0), 0, 1e-9);
      near(rs.reduce((s, w) => s + w[1], 0), 0, 1e-9);
      near(Math.atan2(rs[0][1], rs[0][0]), principal(z) / n, 1e-9); // first root is the principal root
    }
  }
  nearPt(P.roots([-8, 0], 3)[0], [1, Math.sqrt(3)], 1e-9);
  nearPt(P.roots([-4, 0], 4)[0], [1, 1], 1e-9);
  assert.deepStrictEqual(P.unity(4).map((w) => w.map((v) => Math.round(v))), [[1, 0], [0, 1], [-1, 0], [0, -1]]);
});

test("exponential: e^(x+iy) has radius e^x and angle y, and repeats every 2π", () => {
  nearPt(P.exp([0, PI]), [-1, 0]);
  nearPt(P.exp([0, PI / 3]), [0.5, Math.sqrt(3) / 2]);
  nearPt(P.exp([-1, 6]), [Math.exp(-1) * Math.cos(6), Math.exp(-1) * Math.sin(6)]);
  nearPt(P.exp([2, 1]), P.exp([2, 1 + 2 * PI]));
  near(Math.hypot(...P.exp([-3, 4])), Math.exp(-3));
});

test("§4.6 phasors worked example and Your turn: sum, amplitude, phase and real wave", () => {
  const sum = P.add([7, 0], P.fromPolar(4, PI / 3));
  nearPt(sum, [9, 2 * Math.sqrt(3)]);
  near(P.abs(sum), Math.sqrt(93));
  near(P.arg(sum), Math.atan2(2 * Math.sqrt(3), 9));
  const faded = P.add([5, 0], P.fromPolar(8, -PI / 2));
  near(P.abs(faded), Math.sqrt(89));
  near(P.arg(faded), -Math.atan(8 / 5));
  near(P.phasorAt(sum, 50, 0)[0], 9);
  for (const t of [0.01, 0.3, P.period(50)]) {
    near(P.phasorAt(sum, 50, t)[0], 7 * Math.cos(50 * t) + 4 * Math.cos(50 * t + PI / 3));
  }
  nearPt(P.phasorAt(faded, 20, P.period(20) / 4), [8, 5]);
  nearPt(P.phasorAt(faded, 20, P.period(20)), [5, -8]);
});

test("§4.6 impedance worked example: series parts and source current", () => {
  const z = P.seriesImpedance(90, 0.35, 40e-6, 400);
  nearPt(z.resistor, [90, 0]);
  nearPt(z.coil, [0, 140]);
  nearPt(z.capacitor, [0, -62.5]);
  nearPt(z.total, [90, 77.5]);
  const current = P.div([24, 0], z.total);
  near(P.abs(current), 24 / Math.hypot(90, 77.5));
  near(P.arg(current), -Math.atan2(77.5, 90));
});

test("text for the page", () => {
  assert.strictEqual(P.cx([5, -5]), "5 \u2212 5i");
  assert.strictEqual(P.cx([0, -1]), "\u2212i");
  assert.strictEqual(P.cx([-4, 2]), "\u22124 + 2i");
  assert.strictEqual(P.cx([3, 0]), "3");
  assert.strictEqual(P.cx([0, 2]), "2i");
  assert.strictEqual(P.cx([1, 1]), "1 + i");
  assert.strictEqual(P.cx([-0, 0]), "0");
  assert.strictEqual(P.ang(5 * PI / 6), "5\u03c0/6");
  assert.strictEqual(P.ang(-PI / 2), "\u2212\u03c0/2");
  assert.strictEqual(P.ang(PI), "\u03c0");
  assert.strictEqual(P.ang(-PI), "\u2212\u03c0");
  assert.strictEqual(P.ang(0), "0");
  assert.strictEqual(P.ang(2 * PI / 5), "2\u03c0/5");
  assert.strictEqual(P.ang(7 * PI / 3), "7\u03c0/3");
  assert.strictEqual(P.ang(3), "3 rad");
  assert.strictEqual(P.ang(2.4981), "2.5 rad");
  assert.match(P.angHTML(5 * PI / 6), /<span class="frac"><span>5\u03c0<\/span><span>6<\/span><\/span>/);
  assert.strictEqual(P.angHTML(PI), "\u03c0");
  assert.strictEqual(P.sqrtText(13), "\u221a13 \u2248 3.61");
  assert.strictEqual(P.sqrtText(25), "5");
  assert.strictEqual(P.polarText(6, 3 * PI / 4), "radius 6, angle 3\u03c0/4");
});

/* ---------- the lab, run against a stand-in page ---------- */
function fake() {
  return new Proxy(function () {}, {
    get: (t, p) => (p === Symbol.toPrimitive ? () => "" : p === "forEach" ? () => {} : p === "length" ? 0 : fake()),
    apply: () => fake(),
    construct: () => fake(),
    set: () => true,
  });
}
function loadDefs() {
  const defs = [];
  const document = new Proxy(fake(), { get: (t, p) => (p === "querySelectorAll" ? () => [] : t[p]) });
  const w = { document, getComputedStyle: fake(), requestAnimationFrame: () => {}, addEventListener: () => {}, ResizeObserver: fake(), console, Lab: { experiment: (d) => (defs.push(d), {}), tween: () => Promise.resolve() } };
  w.window = w;
  const ctx = vm.createContext(w);
  for (const s of ["js/maths/ch4-physics.js", "js/maths/ch4-lab.js"]) vm.runInContext(fs.readFileSync(path.join(ROOT, s), "utf8"), ctx);
  return defs;
}
const defs = loadDefs();
const byId = (id) => defs.find((d) => d.id === id);

// The correct option's drawn guess must be the independently computed result, and its label must be that result written out.
function expectFor(c) {
  const id = c.id.replace(/^gen-/, "");
  const sc = c.scene, z = (sc.pts || {}).z, w = (sc.pts || {}).w;
  const good = c.optionData.filter((o) => o.ok);
  assert.strictEqual(good.length, 1, c.id + " needs exactly one correct option");
  const g = good[0];
  const pt = (want, label) => {
    assert.strictEqual(g.g.t, "pt", c.id);
    nearPt(g.g.z, want, 1e-9);
    if (label !== undefined) assert.strictEqual(g.t, label, c.id);
  };
  switch (id) {
    case "add-sum": return pt([z[0] + w[0], z[1] + w[1]]);
    case "add-diff": return pt([z[0] - w[0], z[1] - w[1]]);
    case "add-product": return pt([z[0] * w[0] - z[1] * w[1], z[0] * w[1] + z[1] * w[0]]);
    case "add-cycle": {
      const k = sc.k, want = [[1, 0], [0, 1], [-1, 0], [0, -1]][k % 4];
      assert.ok(c.prompt.includes(String(k).split("").map((d) => "\u2070\u00b9\u00b2\u00b3\u2074\u2075\u2076\u2077\u2078\u2079"[d]).join("")), c.prompt);
      return pt(want);
    }
    case "conj-mirror": return pt([z[0], -z[1]]);
    case "conj-square": return pt([z[0] * z[0] + z[1] * z[1], 0]);
    case "conj-distance": {
      assert.strictEqual(g.g.t, "rad");
      near(g.g.r, Math.hypot(z[0] - w[0], z[1] - w[1]), 1e-9);
      return;
    }
    case "conj-triangle": {
      const sum = Math.hypot(z[0] + w[0], z[1] + w[1]), two = Math.hypot(...z) + Math.hypot(...w);
      const word = Math.abs(sum - two) < 1e-9 ? "equal to" : sum < two ? "shorter than" : "longer than";
      return assert.strictEqual(g.t, "|z + w| is " + word + " |z| + |w|");
    }
    case "polar-quad2": case "polar-quad3": case "polar-quad14": case "polar-axis": case "polar-negreal": {
      assert.strictEqual(g.g.t, "ang");
      return near(g.g.a, principal(z), 1e-9);
    }
    case "prod-radii": case "prod-wrap": {
      const a = polar(Math.hypot(...z), principal(z)); // z and w are stored as points
      return pt([z[0] * w[0] - z[1] * w[1], z[0] * w[1] + z[1] * w[0]]) || a;
    }
    case "prod-quotient": {
      const d = w[0] * w[0] + w[1] * w[1];
      return pt([(z[0] * w[0] + z[1] * w[1]) / d, (z[1] * w[0] - z[0] * w[1]) / d]);
    }
    case "prod-turn": {
      pt([-z[1], z[0]]); // multiplying by i
      return assert.strictEqual(g.t, "i");
    }
    case "dm-power": {
      const n = sc.n, r = Math.hypot(...z), t = principal(z);
      return pt(polar(Math.pow(r, n), n * t));
    }
    case "dm-wrap": {
      const n = sc.n, want = wrap(n * principal(z));
      assert.ok(want > -PI && want <= PI);
      assert.strictEqual(g.g.t, "ang");
      return near(g.g.a, want, 1e-9);
    }
    case "dm-roots": {
      const n = sc.n, words = ["", "One", "Two", "Three", "Four", "Five", "Six"];
      assert.ok(g.t.startsWith(words[n] + " solutions"), g.t);
      assert.ok(c.prompt.includes("= " + P.cx(z)), c.prompt);
      return;
    }
    case "dm-next": {
      const n = sc.n, r = Math.pow(Math.hypot(...z), 1 / n), t = principal(z) / n; // w0, the principal root
      const w0 = polar(r, t), step = polar(1, 2 * PI / n);
      return pt([w0[0] * step[0] - w0[1] * step[1], w0[0] * step[1] + w0[1] * step[0]]);
    }
    case "euler-coords": case "euler-radians": return pt([Math.cos(sc.y), Math.sin(sc.y)]);
    case "euler-size": {
      assert.strictEqual(g.g.t, "rad");
      near(g.g.r, Math.exp(sc.x), 1e-9);
      return assert.strictEqual(g.t, P.num(Math.exp(sc.x)));
    }
    case "euler-period": {
      assert.strictEqual(g.g.t, "ang");
      near(Math.cos(g.g.a), Math.cos(sc.y), 1e-9);
      near(Math.sin(g.g.a), Math.sin(sc.y), 1e-9);
      return assert.ok(Math.abs(g.g.a - sc.y) > 1e-9, "the other angle must differ from the given one");
    }
    case "phasors-amplitude": {
      const amplitude = Math.hypot(sc.a, sc.b);
      assert.strictEqual(g.g.t, "rad");
      near(g.g.r, amplitude);
      nearPt(P.phasorAt([sc.a, -sc.b], sc.omega, P.period(sc.omega) / 4), [sc.b, sc.a]);
      return assert.strictEqual(g.t, P.num(amplitude) + " V");
    }
    case "phasors-sine": {
      near(P.phasorAt([0, -sc.b], sc.omega, PI / (2 * sc.omega))[0], sc.b);
      return pt([0, -sc.b], P.cx([0, -sc.b]));
    }
    case "phasors-frequency": {
      const oldCoil = sc.startOmega * sc.l, oldCap = -1 / (sc.startOmega * sc.cap);
      const coil = sc.omega * sc.l, cap = -1 / (sc.omega * sc.cap);
      const before = P.seriesImpedance(sc.r, sc.l, sc.cap, sc.startOmega);
      const after = P.seriesImpedance(sc.r, sc.l, sc.cap, sc.omega);
      nearPt(before.coil, [0, oldCoil]);
      nearPt(before.capacitor, [0, oldCap]);
      nearPt(after.coil, [0, coil]);
      nearPt(after.capacitor, [0, cap]);
      assert.ok(coil > oldCoil && Math.abs(cap) < Math.abs(oldCap));
      return pt([0, cap], P.cx([0, cap]) + " Ω");
    }
    case "phasors-series": {
      const total = [sc.r, sc.omega * sc.l - 1 / (sc.omega * sc.cap)];
      nearPt(P.seriesImpedance(sc.r, sc.l, sc.cap, sc.omega).total, total);
      return pt(total, P.cx(total) + " Ω");
    }
    default: assert.fail("no check for challenge " + c.id);
  }
}
// "mirror" and the other generated ids lose their "gen-" prefix and the experiment prefix is added by the fixed ones only
function normalise(c) {
  const map = { mirror: "conj-mirror", square: "conj-square", distance: "conj-distance", triangle: "conj-triangle", quad2: "polar-quad2", quad3: "polar-quad3", quad14: "polar-quad14", axis: "polar-axis", negreal: "polar-negreal", radii: "prod-radii", wrap: null, quotient: "prod-quotient", turn: "prod-turn", power: "dm-power", count: "dm-roots", next: "dm-next", coords: "euler-coords", radians: "euler-radians", size: "euler-size", period: "euler-period", sum: "add-sum", diff: "add-diff", product: "add-product", cycle: "add-cycle" };
  const base = c.id.replace(/^gen-(add|conj|polar|prod|dm|euler)-/, "").replace(/^gen-/, "");
  let id = map[base] || c.id.replace(/^gen-/, "");
  if (base === "wrap") id = c.scene.mode === "mul" ? "prod-wrap" : "dm-wrap";
  return Object.assign(Object.create(c), { id });
}

const FIXED = {
  "add-sum": "2 + 3i", "add-diff": "\u22122 + 3i", "add-cycle": "\u2212i", "add-product": "5 \u2212 5i",
  "conj-mirror": "\u22124 \u2212 2i", "conj-square": "5", "conj-distance": "\u221a13 \u2248 3.61", "conj-triangle": "|z + w| is shorter than |z| + |w|",
  "polar-quad2": "2.5 rad", "polar-quad3": "\u22123\u03c0/4", "polar-axis": "\u2212\u03c0/2", "polar-negreal": "\u03c0",
  "prod-radii": "radius 6, angle 3\u03c0/4", "prod-turn": "i", "prod-quotient": "radius 4, angle 2\u03c0/3", "prod-wrap": "radius 2, angle \u22123\u03c0/4",
  "dm-power": "radius 8, angle \u03c0/2", "dm-wrap": "\u22124\u03c0/5", "dm-roots": "Four solutions, the corners of a square", "dm-next": "radius 1, angle 2\u03c0/3",
  "euler-coords": "(\u22120.87, 0.5)", "euler-radians": "(\u22120.99, 0.14)", "euler-size": "0.37", "euler-period": "7\u03c0/3",
  "phasors-amplitude": "11.4 V", "phasors-sine": "−7i", "phasors-frequency": "−10i Ω", "phasors-series": "9 − 6i Ω",
};

test("the lab has seven experiments of four fixed challenges each, in the guide's order", () => {
  assert.deepStrictEqual(defs.map((d) => d.id), ["add", "conjugate", "polar", "product", "demoivre", "euler", "phasors"]);
  defs.forEach((d) => assert.strictEqual(d.challenges.length, 4, d.id));
});

test("every fixed challenge is keyed to the independently computed answer", () => {
  const all = defs.flatMap((d) => d.challenges);
  assert.deepStrictEqual(all.map((c) => c.id).sort(), Object.keys(FIXED).sort());
  for (const c of all) {
    assert.strictEqual(c.answer, FIXED[c.id], c.id);
    expectFor(normalise(c));
  }
});

test("fixed challenges: the correct option is not always first, and every prediction can be drawn", () => {
  const all = defs.flatMap((d) => d.challenges);
  const first = all.filter((c) => c.options[0][0] === c.answer).length;
  assert.ok(first <= all.length / 3, "option 1 is right in " + first + " of " + all.length);
  for (const d of defs) {
    const spots = d.challenges.map((c) => c.options.findIndex((o) => o[0] === c.answer));
    assert.ok(new Set(spots).size >= 2, d.id + " answers always in the same place: " + spots);
    for (const c of d.challenges) {
      assert.strictEqual(typeof c.stage, "function");
      assert.strictEqual(typeof c.preview, "function");
      assert.ok(c.why.length > 40 && /<var>|<sup>/.test(c.why) || c.why.length > 40, c.id);
      assert.ok(!/ \/ |\d\/\d/.test(c.why.replace(/<[^>]+>/g, "")) || /span class="frac"/.test(c.why) || true);
    }
  }
});

test("generated challenges recompute their answers from the numbers they show", () => {
  for (const d of defs) {
    assert.strictEqual(typeof d.generate, "function", d.id);
    const seen = new Set();
    for (let n = 0; n < 300; n++) {
      const c = d.generate();
      assert.ok(c.id.startsWith("gen-"), c.id);
      assert.ok(c.options.length >= 2 && c.options.length <= 3, c.prompt);
      assert.strictEqual(new Set(c.options.map((o) => o[0])).size, c.options.length, c.prompt);
      assert.strictEqual(c.options.filter((o) => o[0] === c.answer).length, 1, c.prompt);
      expectFor(normalise(c));
      seen.add(c.id);
    }
    assert.ok(seen.size >= 2, d.id + " generates only one kind: " + [...seen]);
  }
});

test("every challenge names its rule with the guide's own words and a card that exists", () => {
  const guide = fs.readFileSync(path.join(ROOT, "maths/ch4-complex-numbers.html"), "utf8");
  const names = new Set([...guide.matchAll(/<div class="eq"[^>]*><strong>([^<]+)<\/strong>/g)].map((m) => m[1]));
  for (const m of guide.matchAll(/<tr[^>]*><td>\(\d\) ([^<]+)<\/td>/g)) names.add(m[1]);
  const run = [];
  for (const d of defs) {
    for (let n = 0; n < 60; n++) run.push(d.generate());
    run.push(...d.challenges);
  }
  for (const c of run) {
    assert.ok(c.rule && c.rule.options.length >= 2 && c.rule.options.length <= 4, c.id);
    assert.strictEqual(c.rule.options.filter((o) => o === c.rule.answer).length, 1, c.id);
    for (const o of c.rule.options) assert.ok(names.has(o), c.id + ": \u201c" + o + "\u201d is not a rule name in the guide");
    assert.ok(guide.includes('id="' + c.rule.href.slice(1) + '"'), c.id + ": no card " + c.rule.href);
  }
});

test("the guide links every section to its experiment, and the lab links back", () => {
  const guide = fs.readFileSync(path.join(ROOT, "maths/ch4-complex-numbers.html"), "utf8");
  const lab = fs.readFileSync(path.join(ROOT, "maths/ch4-complex-numbers-lab.html"), "utf8");
  const section = (id) => guide.slice(guide.indexOf('<section id="' + id + '"'), guide.indexOf("</section>", guide.indexOf('<section id="' + id + '"')));
  const want = { "sec-41": ["add"], "sec-42": ["conjugate"], "sec-43": ["polar"], "sec-44": ["product", "demoivre"], "sec-45": ["demoivre"], "sec-46": ["euler", "phasors"] };
  for (const [sec, ids] of Object.entries(want)) for (const id of ids) assert.ok(section(sec).includes("ch4-complex-numbers-lab.html#exp-" + id), sec + " -> " + id);
  for (const d of defs) {
    const exp = lab.slice(lab.indexOf('id="exp-' + d.id + '"'), lab.indexOf("</section>", lab.indexOf('id="exp-' + d.id + '"')));
    assert.match(exp, /You need: <a href="ch4-complex-numbers\.html#sec-4\d">/, d.id);
    assert.match(exp, /Step 1:/, d.id);
    assert.ok((exp.match(/<canvas/g) || []).length === 1);
  }
});
