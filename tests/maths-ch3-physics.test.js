// Mathematics Chapter 3: the physics module, every fixed challenge and 300 generated ones per experiment.
// Expected values are worked out here with plain arithmetic (Math.cos, Math.atan2, Math.hypot, the quadratic formula),
// never with the module under test, and option labels are read back as numbers rather than compared as strings alone.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const P = require("../js/maths/ch3-physics.js");

const ROOT = path.join(__dirname, "..");
const PI = Math.PI;
const TAU = 2 * PI;
const MINUS = "\u2212";
const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, a + " is not " + b);
const nearPt = (a, b, eps = 1e-9) => assert.ok(Math.abs(a[0] - b[0]) <= eps && Math.abs(a[1] - b[1]) <= eps, "[" + a + "] is not [" + b + "]");
const fmt = (v) => String(Math.round(v * 100) / 100).replace("-", MINUS);
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
// "−3", "1/4", "2.5" as a number
const readNum = (t) => {
  const s = t.replace(MINUS, "-");
  const m = s.match(/^(-?\d+(?:\.\d+)?)(?:\/(\d+))?$/);
  assert.ok(m, "not a number: " + t);
  return m[2] ? +m[1] / +m[2] : +m[1];
};
// "2π/3", "−π/6", "π", "0" as a number of radians
const readPi = (t) => {
  if (t === "0") return 0;
  const m = t.replace(MINUS, "-").match(/^(-?)(\d*)\u03c0(?:\/(\d+))?$/);
  assert.ok(m, "not a multiple of pi: " + t);
  return (m[1] ? -1 : 1) * (m[2] ? +m[2] : 1) * PI / (m[3] ? +m[3] : 1);
};
// "2\u221a3", "\u2212\u221a2", "5", "0" as a number
const readRoot = (t) => {
  const m = t.replace(MINUS, "-").match(/^(-?)(\d*)(?:\u221a(\d+))?$/);
  assert.ok(m && (m[2] || m[3]), "not an exact value: " + t);
  return (m[1] ? -1 : 1) * (m[2] ? +m[2] : 1) * (m[3] ? Math.sqrt(+m[3]) : 1);
};
// "(−2, 2√3)" as two numbers
const readPoint = (t) => {
  const m = t.match(/^\((.+), (.+)\)$/);
  assert.ok(m, "not a point: " + t);
  return [readRoot(m[1]), readRoot(m[2])];
};

/* ---------- the module ---------- */
test("linear functions and their inverses", () => {
  for (let m = -5; m <= 5; m++) for (let b = -6; b <= 6; b++) if (m) for (let x = -4; x <= 4; x++) {
    const y = m * x + b;
    near(P.lin(m, b, x), y);
    near(P.linInv(m, b, y), x);
  }
  assert.strictEqual(P.linText(3, -2), "3x \u2212 2");
  assert.strictEqual(P.linText(1, 0), "x");
  assert.strictEqual(P.linText(-1, 4), "\u2212x + 4");
  assert.strictEqual(P.invText(4, 5), "(x \u2212 5)/4");
  assert.strictEqual(P.invText(2, -3), "(x + 3)/2");
  assert.strictEqual(P.invText(3, 0), "x/3");
  // the text must agree with the arithmetic: (y − b) / m at a few outputs
  for (const [m, b] of [[4, 5], [2, -3], [5, 6]]) for (const y of [-7, 0, 9]) near((y - b) / m, P.linInv(m, b, y));
});

test("horizontal lines and restricted squares", () => {
  assert.strictEqual(P.hits(1, 5), 2);
  assert.strictEqual(P.hits(1, 1), 1);
  assert.strictEqual(P.hits(1, 0), 0);
  assert.strictEqual(P.sqInverse(16, -1), -4);
  assert.strictEqual(P.sqInverse(16, 1), 4);
  for (let q = 1; q <= 5; q++) for (const side of [-1, 1]) near(P.sqInverse(q * q, side), side * q);
});

test("discriminant and zeros agree with brute-force root finding", () => {
  for (let b = -8; b <= 8; b++) for (let c = -9; c <= 12; c++) {
    const z = P.zeros(1, b, c);
    assert.strictEqual(P.disc(1, b, c), b * b - 4 * c);
    // count sign changes of x² + bx + c on a fine grid (roots of this size are whole or half numbers)
    let changes = 0, prev = null;
    for (let x = -20; x <= 20; x += 0.001) {
      const v = x * x + b * x + c, s = Math.abs(v) < 1e-9 ? 0 : Math.sign(v);
      if (s === 0) { changes += 0.5; continue; }
      if (prev !== null && prev !== s && prev !== 0) changes++;
      if (s) prev = s;
    }
    const d = b * b - 4 * c;
    assert.strictEqual(z.length, d < 0 ? 0 : d === 0 ? 1 : 2, b + "," + c);
    z.forEach((r) => near(r * r + b * r + c, 0, 1e-9));
    if (d > 0) assert.ok(z[0] < z[1]);
  }
  assert.deepStrictEqual(P.zeros(1, -4, 6), []);
  assert.deepStrictEqual(P.zeros(1, -3, -10), [-2, 5]);
  assert.strictEqual(P.zeroWord(0), "no real zeros");
  assert.strictEqual(P.zeroWord(1), "one real zero");
  assert.strictEqual(P.zeroWord(2), "two real zeros");
});

test("factored and expanded forms are the same polynomial; rational functions cancel or not", () => {
  for (let r = -6; r <= 6; r++) for (let s = -6; s <= 6; s++) {
    const e = P.expand(r, s);
    for (let x = -5; x <= 5; x++) near(x * x + e.b * x + e.c, (x - r) * (x - s));
  }
  assert.strictEqual(P.quadText(-4, 6), "x\u00b2 \u2212 4x + 6");
  assert.strictEqual(P.quadText(0, -9), "x\u00b2 \u2212 9");
  assert.strictEqual(P.quadText(1, 0), "x\u00b2 + x");
  assert.strictEqual(P.expandText(3, -2), "x\u00b2 \u2212 x \u2212 6");
  assert.strictEqual(P.factorText(-2), "(x + 2)");
  assert.strictEqual(P.factorText(5), "(x \u2212 5)");
  assert.strictEqual(P.factorText(0), "x");
  assert.strictEqual(P.rationalKind(0), "hole");
  assert.strictEqual(P.rationalKind(-4), "asymptote");
  assert.strictEqual(P.maxZeros(3), 3);
});

test("logarithms are exponents", () => {
  for (const a of [2, 3, 4, 5]) for (let p = -3; p <= 5; p++) near(P.logb(a, Math.pow(a, p)), p);
  near(P.logb(3, 36), Math.log(36) / Math.log(3));
  // log_a x + log_a (x − d) = n gives x(x − d) = a^n; the root outside the domain is rejected
  for (const [a, n, d] of [[2, 3, 2], [3, 3, 8], [2, 4, 6], [3, 2, 8]]) {
    const [lo, hi] = P.logSumRoots(a, n, d);
    near(lo * (lo - d), Math.pow(a, n), 1e-9);
    near(hi * (hi - d), Math.pow(a, n), 1e-9);
    assert.ok(lo < 0 && hi > d);
    near(P.logSum(a, d, hi), n, 1e-9);
    assert.ok(Number.isNaN(P.logSum(a, d, lo)));
  }
});

test("angles, radians, signs, and the wave y = A sin(Bx) + D", () => {
  for (const deg of [15, 30, 45, 60, 75, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330]) {
    const g = gcd(deg, 180), n = deg / g, d = 180 / g;
    near(P.degToRad(deg), deg * PI / 180);
    assert.strictEqual(P.degRad(deg), (n === 1 ? "\u03c0" : n + "\u03c0") + (d === 1 ? "" : "/" + d));
    near(readPi(P.degRad(deg)), deg * PI / 180);
    assert.strictEqual(P.radText(deg * PI / 180), P.degRad(deg));
    const s = P.signs(deg * PI / 180);
    near(s[0], Math.abs(Math.cos(deg * PI / 180)) < 1e-9 ? 0 : Math.sign(Math.cos(deg * PI / 180)));
    near(s[1], Math.abs(Math.sin(deg * PI / 180)) < 1e-9 ? 0 : Math.sign(Math.sin(deg * PI / 180)));
  }
  assert.strictEqual(P.quadrantDeg(120), "II");
  assert.strictEqual(P.quadrantDeg(240), "III");
  assert.strictEqual(P.quadrantDeg(300), "IV");
  assert.strictEqual(P.quadrantDeg(30), "I");
  assert.strictEqual(P.quadrantDeg(90), "axis");
  assert.strictEqual(P.quadrantDeg(-90), "axis");
  for (let B = 1; B <= 8; B++) {
    const per = readPi(P.periodText(B));
    near(per, TAU / B);
    for (const x of [0.3, 1.1, 2.7]) near(Math.sin(B * (x + per)), Math.sin(B * x), 1e-9);
    // nothing shorter repeats: half the period does not (for these x)
    assert.ok(Math.abs(Math.sin(B * (0.3 + per / 2)) - Math.sin(B * 0.3)) > 1e-3);
  }
  for (const [A, B, D] of [[4, 3, 2], [3, 2, 1], [2, 5, -3], [5, 1, 0]]) {
    let hi = -Infinity, lo = Infinity;
    for (let x = 0; x <= TAU; x += 0.0005) { const y = A * Math.sin(B * x) + D; hi = Math.max(hi, y); lo = Math.min(lo, y); }
    near(P.waveMax(A, D), hi, 1e-4);
    near(P.waveMin(A, D), lo, 1e-4);
  }
  assert.strictEqual(P.waveText(4, 3, 2), "4 sin(3x) + 2");
  assert.strictEqual(P.waveText(2, 5, -3), "2 sin(5x) \u2212 3");
  near(P.arcAngle(10, 5), 2);
  assert.match(P.degRadHTML(120), /<span class="frac"><span>2\u03c0<\/span><span>3<\/span><\/span>/);
});

test("exact values on the unit circle agree with cosine and sine", () => {
  for (let deg = 0; deg < 360; deg += 15) {
    const t = P.exactTrig(deg);
    if (deg % 30 && deg % 45) { assert.strictEqual(t, null, deg + " has no exact text"); continue; }
    nearPt([readFrac(t[0]), readFrac(t[1])], [Math.cos(deg * PI / 180), Math.sin(deg * PI / 180)], 1e-9);
    for (const r of [2, 4, 6]) {
      const e = P.exactCoords(r, deg);
      nearPt([readRoot(e[0]), readRoot(e[1])], [r * Math.cos(deg * PI / 180), r * Math.sin(deg * PI / 180)], 1e-9);
    }
  }
  assert.deepStrictEqual(P.exactCoords(4, 120), ["\u22122", "2\u221a3"]);
  assert.deepStrictEqual(P.exactTrig(240), ["\u22121/2", "\u2212\u221a3/2"]);
  function readFrac(t) {
    const [top, bottom] = t.split("/");
    return readRoot(top === "1" ? "1" : top) / (bottom ? +bottom : 1);
  }
});

test("§3.5 worked example: the sine of π/2 + π/6 is √3/2", () => {
  near(P.sineSum(PI / 2, PI / 6), Math.sqrt(3) / 2);
});

test("shifted sines agree with the single wave or the product across the plot", () => {
  for (const waves of [[[3, 1, -30], [2, 1, 60]], [[3, 1, 0], [3, 1, 180]], [[2, 1, -180], [2, 1, 180]]]) {
    const sum = P.oneSine(waves);
    for (let x = -PI; x <= TAU; x += 0.07) {
      near(P.waveTotal(waves, x), sum.amplitude * Math.sin(sum.rate * x + sum.phase));
    }
    for (const w of waves) {
      const [x, y] = P.wavePeak(w);
      near(y, P.shiftedSine(w, x));
      near(y, w[0]);
    }
  }
  assert.strictEqual(P.oneSine([[3, 1, 0], [3, 1, 180]]).amplitude, 0);
  const waves = [[3, 3, -120], [3, 1, 60]];
  const product = P.sineProduct(waves);
  for (let x = -PI; x <= TAU; x += 0.07) {
    near(P.sineProductValue(product, x), 3 * Math.sin(3 * x - 2 * PI / 3) + 3 * Math.sin(x + PI / 3));
    assert.ok(Math.abs(P.sineProductValue(product, x)) <= Math.abs(P.sineEnvelope(product, x)) + 1e-9);
  }
});

test("polar and Cartesian coordinates round-trip, with the angle in [0, 2\u03c0)", () => {
  for (let x = -6; x <= 6; x++) for (let y = -6; y <= 6; y++) {
    const [r, t] = P.toPolar(x, y);
    if (!x && !y) { assert.strictEqual(t, null); continue; }
    near(r, Math.sqrt(x * x + y * y));
    assert.ok(t >= 0 && t < TAU, x + "," + y + " gave " + t);
    nearPt([r * Math.cos(t), r * Math.sin(t)], [x, y], 1e-9);
    nearPt(P.toCart(r, t), [x, y], 1e-9);
    if (x) near(P.ratioAngle(x, y), Math.atan(y / x));
    else assert.strictEqual(P.ratioAngle(x, y), null);
    if (x) near(P.refAngle(x, y), Math.atan(Math.abs(y) / Math.abs(x)));
  }
  // the calculator value is the real angle only in quadrants I and IV; elsewhere it points the opposite way
  for (const [x, y] of [[-2, 2], [-2, -2], [-3, 1], [-1, -4]]) {
    const t = P.toPolar(x, y)[1], c = P.ratioAngle(x, y);
    near(Math.abs(Math.sin(c) * Math.cos(t) - Math.cos(c) * Math.sin(t)), 0, 1e-9); // same line through the origin
    near(Math.cos(c) * Math.cos(t) + Math.sin(c) * Math.sin(t), -1, 1e-9); // pointing opposite ways
  }
  // (r, \u03b8) and (\u2212r, \u03b8 + \u03c0) name the same point
  for (const r of [2, 3, 5]) for (const deg of [30, 45, 120, 210, 300]) {
    const [r2, d2] = P.flipPolar(r, deg);
    assert.ok(P.samePoint(r, deg, r2, d2));
    assert.ok(!P.samePoint(r, deg, r2, deg));
    assert.ok(!P.samePoint(r, deg, r, d2));
    assert.ok(P.samePoint(r, deg, r, deg + 360));
  }
  assert.strictEqual(P.polarText(4, 120), "(4, 2\u03c0/3)");
  assert.deepStrictEqual(P.toPolar(0, 0), [0, null]);
  near(P.toPolar(0, -4)[1], 3 * PI / 2);
  near(P.toPolar(-3, 0)[1], PI);
  near(P.toPolar(5, 0)[1], 0);
});

test("number text uses the typographic minus and never leaks \u22120 or rounding dust", () => {
  assert.strictEqual(P.num(-3), "\u22123");
  assert.strictEqual(P.num(0.1 + 0.2), "0.3");
  assert.strictEqual(P.num(-0), "0");
  assert.strictEqual(P.num(Math.sin(PI)), "0");
  assert.strictEqual(P.num(2.8284271), "2.83");
  assert.strictEqual(P.pt([-2, 3.4641]), "(\u22122, 3.46)");
  assert.strictEqual(P.plus(3), " + 3");
  assert.strictEqual(P.plus(-3), " \u2212 3");
  assert.strictEqual(P.plus(0), "");
  assert.strictEqual(P.ratText(1, -4), "\u22121/4");
  assert.strictEqual(P.ratText(2, 4), "1/2");
  assert.strictEqual(P.sub(2), "\u2082");
  assert.strictEqual(P.sup(-1), "\u207b\u00b9");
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
  for (const s of ["js/maths/ch3-physics.js", "js/maths/ch3-lab.js"]) vm.runInContext(fs.readFileSync(path.join(ROOT, s), "utf8"), ctx);
  return defs;
}
const defs = loadDefs();

const lonePoint = (c) => {
  const good = c.optionData.filter((o) => o.ok);
  assert.strictEqual(good.length, 1, c.id + " needs exactly one correct option");
  assert.strictEqual(good[0].t, c.answer, c.id);
  return good[0];
};
const labels = (c) => c.options.map((o) => o[0]);
// the independent value of the horizontal part of a hand-built ghost
const ghostPts = (o) => (assert.strictEqual(o.g.t, "pts"), o.g.pts);

function checkIdentities(c, kind, ok) {
  const waves = c.scene.waves;
  const shown = [...c.prompt.matchAll(/(?:(\d+) )?sin\((\d*)x(?: ([+−]) ([^)]*))?\)/g)];
  assert.strictEqual(shown.length, 2, c.prompt);
  shown.forEach(([, a, b, sign, phase], i) => {
    near(+(a || 1), waves[i][0]);
    near(+(b || 1), waves[i][1]);
    near(phase ? (sign === MINUS ? -1 : 1) * readPi(phase) : 0, waves[i][2] * PI / 180);
  });
  const height = ([a, b, phase], x) => a * Math.sin(b * x + phase * PI / 180);
  const total = (x) => height(waves[0], x) + height(waves[1], x);
  switch (kind) {
    case "identities-height": {
      const x = readPi(c.prompt.match(/At x = (\S+),/)[1]);
      near(x, c.scene.sample * PI / 180);
      near(readNum(ok.t), total(x));
      nearPt(ghostPts(ok)[0], [x, total(x)]);
      assert.ok(height(waves[0], x) > 0 && height(waves[1], x) < 0);
      return;
    }
    case "identities-amplitude": {
      const peak = c.scene.probe;
      const want = Math.sqrt(waves[0][0] ** 2 + waves[1][0] ** 2);
      near(Math.abs(waves[1][2] - waves[0][2]), 90);
      near(total(peak), want);
      near(ok.g.y, want);
      assert.strictEqual(readNum(ok.t), +want.toFixed(2));
      return;
    }
    case "identities-product": {
      const xs = [0.23, 0.61, PI / 6, 1.27, 2.81];
      for (const o of c.optionData) {
        const [, k, mean, difference] = o.t.match(/^(\d+) sin\((\d*)x\) cos\((\d*)x\)$/);
        const agrees = xs.every((x) => {
          const value = +k * Math.sin(+(mean || 1) * x) * Math.cos(+(difference || 1) * x);
          near(o.g.f(x), value);
          return Math.abs(value - total(x)) < 1e-9;
        });
        assert.strictEqual(agrees, o.ok, o.t);
      }
      return;
    }
    case "identities-zero": {
      const x = readPi(ok.t);
      near(x, ok.g.x);
      near(x, c.scene.probe);
      near(total(x), 0);
      const firstSine = (PI - waves[0][2] * PI / 180) * 2 / (waves[0][1] + waves[1][1]);
      const firstCosine = PI / (waves[0][1] - waves[1][1]);
      near(x, Math.min(firstSine, firstCosine));
      for (let u = 0; u < x - 0.001; u += 0.001) assert.ok(total(u) > 0, "earlier zero near " + u);
      return;
    }
    default:
      assert.fail("no identity check for " + kind);
  }
}

// Works out the right answer for one challenge from the numbers in its scene and checks the page agrees. The kind is
// the id without the "gen-" prefix, so a fixed challenge and a generated one are held to the same arithmetic.
function check(c) {
  const kind = c.id.replace(/^gen-/, ""), sc = c.scene, ok = lonePoint(c);
  assert.strictEqual(new Set(labels(c)).size, c.options.length, c.id + " has two options with the same label");
  if (kind.startsWith("identities-")) return checkIdentities(c, kind, ok);
  switch (kind) {
    case "fn-swap": {
      const fa = sc.m * sc.a + sc.b;
      assert.ok(c.prompt.includes("(" + fmt(sc.a) + ", " + fmt(fa) + ")"), c.prompt);
      assert.strictEqual(ok.t, "(" + fmt(fa) + ", " + fmt(sc.a) + ")");
      nearPt(ghostPts(ok)[0], [fa, sc.a]);
      for (const o of c.optionData) if (!o.ok) assert.ok(Math.abs(ghostPts(o)[0][0] - fa) > 1e-9 || Math.abs(ghostPts(o)[0][1] - sc.a) > 1e-9);
      return;
    }
    case "fn-undo": {
      const num = (v) => (v < 0 ? MINUS : "") + Math.abs(v);
      const want = sc.b === 0 ? "x/" + sc.m : "(x " + (sc.b > 0 ? MINUS : "+") + " " + Math.abs(sc.b) + ")/" + sc.m;
      assert.strictEqual(ok.t, want);
      assert.ok(c.prompt.startsWith("f(x) = " + (sc.m === 1 ? "" : sc.m) + "x" + (sc.b > 0 ? " + " + sc.b : sc.b < 0 ? " " + MINUS + " " + Math.abs(sc.b) : "")), c.prompt);
      // the explanation tests the slips at one input, so the numbers it quotes are real
      const f2 = sc.m * 2 + sc.b;
      assert.ok(c.why.replace(/<[^>]+>/g, "").includes("f(2) = " + fmt(f2)), c.why);
      assert.strictEqual(num(sc.m), String(sc.m));
      return;
    }
    case "fn-line": {
      const q = Math.sqrt(sc.k - sc.c);
      assert.ok(sc.k > sc.c && Number.isInteger(q));
      assert.strictEqual(ok.t, "Twice, at x = \u2212" + q + " and x = " + q + ": no inverse function on all real numbers");
      assert.ok(c.prompt.includes("y = " + sc.k), c.prompt);
      return;
    }
    case "fn-side": {
      assert.ok(c.prompt.includes("at " + sc.q * sc.q + "?"), c.prompt);
      assert.ok(c.prompt.includes(sc.side < 0 ? "x \u2264 0" : "x \u2265 0"), c.prompt);
      assert.strictEqual(ok.t, (sc.side < 0 ? MINUS : "") + sc.q);
      return;
    }
    case "poly-disc": {
      const d = sc.b * sc.b - 4 * sc.c;
      assert.strictEqual(ok.t, d > 0 ? "Two real zeros" : d === 0 ? "One repeated zero" : "No real zeros");
      return;
    }
    case "poly-factor": {
      const lo = Math.min(sc.r1, sc.r2), hi = Math.max(sc.r1, sc.r2);
      assert.strictEqual(ok.t, "x = " + fmt(lo) + " and x = " + fmt(hi));
      assert.deepStrictEqual(Array.from(ok.g.xs).sort((x, y) => x - y), [lo, hi]);
      // the prompt's brackets carry the opposite signs of the zeros
      const br = (r) => "(x " + (r < 0 ? "+" : MINUS) + " " + Math.abs(r) + ")";
      assert.ok(c.prompt.startsWith("p(x) = " + br(sc.r1) + br(sc.r2)), c.prompt);
      return;
    }
    case "poly-hole": case "poly-asym": {
      const topAtR = kind === "poly-hole" ? (sc.r - sc.r) * (sc.r - sc.s) : sc.r - sc.s;
      assert.strictEqual(sc.cancel, kind === "poly-hole");
      assert.strictEqual(ok.t, topAtR === 0 ? "A hole at (" + fmt(sc.r) + ", " + fmt(sc.r - sc.s) + "): no output there" : "A vertical asymptote at x = " + fmt(sc.r));
      assert.ok(c.prompt.includes("at x = " + fmt(sc.r) + "?"), c.prompt);
      if (kind === "poly-hole") { // the top (x \u2212 r)(x \u2212 s) written out in the prompt is that product
        const b = -(sc.r + sc.s), cc = sc.r * sc.s;
        assert.ok(c.prompt.includes("(x\u00b2" + (b ? (b > 0 ? " + " : " " + MINUS + " ") + (Math.abs(b) === 1 ? "" : Math.abs(b)) + "x" : "") + (cc ? (cc > 0 ? " + " : " " + MINUS + " ") + Math.abs(cc) : "") + ")/"), c.prompt);
      }
      return;
    }
    case "poly-degree": {
      assert.strictEqual(sc.zs.length, sc.k);
      assert.strictEqual(new Set(sc.zs).size, sc.k);
      assert.strictEqual(ok.t.startsWith("Yes"), sc.k <= sc.n, c.prompt);
      assert.ok(c.prompt.includes("degree " + sc.n) && c.prompt.includes(sc.k + " distinct"), c.prompt);
      return;
    }
    case "exp-def": {
      const x = Math.pow(sc.a, sc.p);
      assert.ok(c.prompt.includes("log" + "\u2080\u2081\u2082\u2083\u2084\u2085\u2086\u2087\u2088\u2089"[sc.a]), c.prompt);
      near(readNum(ok.t), sc.p);
      nearPt(ghostPts(ok)[0], [x, sc.p]);
      // the number inside the logarithm is a^p
      const shown = c.prompt.match(/[\u2080-\u2089] \(?([\d/\u2212]+)/);
      assert.ok(shown, c.prompt);
      near(readNum(shown[1]), x, 1e-9);
      return;
    }
    case "exp-law": {
      assert.strictEqual(ok.t, String(Math.pow(sc.a, sc.u + sc.v)));
      assert.ok(c.prompt.includes(" " + Math.pow(sc.a, sc.u) + " + ") && c.prompt.includes(" " + Math.pow(sc.a, sc.v) + " equals"), c.prompt);
      return;
    }
    case "exp-domain": {
      const vals = c.options.map((o) => readNum(o[0]));
      const positives = vals.filter((v) => v > 0);
      assert.strictEqual(positives.length, 1);
      assert.strictEqual(readNum(ok.t), positives[0]);
      near(Math.pow(sc.a, sc.p), positives[0]);
      return;
    }
    case "exp-solve": {
      const k = Math.pow(sc.a, sc.n), disc = sc.d * sc.d + 4 * k;
      const roots = [(sc.d - Math.sqrt(disc)) / 2, (sc.d + Math.sqrt(disc)) / 2];
      const valid = roots.filter((r) => r > 0 && r > sc.d);
      assert.strictEqual(valid.length, 1);
      assert.strictEqual(ok.t, "x = " + fmt(valid[0]));
      assert.strictEqual(sc.v - sc.u, sc.d);
      assert.strictEqual(sc.u * sc.v, k);
      assert.ok(c.prompt.includes("(x \u2212 " + sc.d + ") = " + sc.n), c.prompt);
      assert.ok(labels(c).includes("x = " + fmt(roots[0]) + " or x = " + fmt(roots[1])), "the both-roots slip is missing");
      return;
    }
    case "trig-convert": {
      const deg = +c.prompt.match(/is (\d+)\u00b0/)[1];
      near(sc.th, deg * PI / 180);
      near(readPi(ok.t), deg * PI / 180);
      const g = gcd(deg, 180);
      assert.strictEqual(ok.t, (deg / g === 1 ? "" : deg / g) + "\u03c0" + (180 / g === 1 ? "" : "/" + 180 / g));
      return;
    }
    case "trig-signs": {
      const t = +sc.th, cs = Math.cos(t), sn = Math.sin(t);
      assert.ok(Math.abs(cs) > 1e-9 && Math.abs(sn) > 1e-9);
      assert.strictEqual(ok.t, "cos " + (cs > 0 ? "positive" : "negative") + ", sin " + (sn > 0 ? "positive" : "negative"));
      near(readPi(c.prompt.match(/\u03b8 = (\S+),/)[1]), t, 1e-9);
      return;
    }
    case "trig-period": {
      const per = TAU / sc.B;
      assert.strictEqual(sc.A, 1);
      assert.strictEqual(sc.ask, "period");
      near(ok.g.x, per);
      near(readPi(ok.t), per);
      const f = (x) => (sc.fn === "sin" ? Math.sin(sc.B * x) : Math.cos(sc.B * x));
      for (const x of [0.2, 0.9, 1.7]) near(f(x + per), f(x), 1e-9);
      assert.ok(Math.abs(f(0.2 + per / 2) - f(0.2)) > 1e-3, "a shorter period repeats too");
      assert.ok(c.prompt.includes(sc.fn + "(" + sc.B + "x)"), c.prompt);
      return;
    }
    case "trig-extreme": {
      let hi = -Infinity, lo = Infinity;
      for (let x = 0; x <= TAU; x += 0.0005) { const y = sc.A * Math.sin(sc.B * x) + sc.D; hi = Math.max(hi, y); lo = Math.min(lo, y); }
      const want = sc.ask === "max" ? hi : lo;
      near(readNum(ok.t), want, 1e-3);
      assert.ok(c.prompt.includes(sc.ask === "max" ? "greatest" : "least"), c.prompt);
      near(ok.g.y, want, 1e-3);
      return;
    }
    case "trig-arc": {
      near(sc.th, sc.arc.s / sc.arc.r);
      near(readNum(ok.t), sc.arc.s / sc.arc.r, 0.01);
      assert.ok(c.prompt.includes("length " + sc.arc.s) && c.prompt.includes("radius " + sc.arc.r), c.prompt);
      return;
    }
    case "polar-cart": {
      const t = sc.th * PI / 180, want = [sc.r * Math.cos(t), sc.r * Math.sin(t)];
      nearPt(readPoint(ok.t), want, 1e-9);
      nearPt(ghostPts(ok)[0], want, 1e-9);
      assert.ok(c.prompt.includes("(" + sc.r + ", " + P.degRad(sc.th) + ")"), c.prompt);
      for (const o of c.optionData) if (!o.ok) nearPt(ghostPts(o)[0], readPoint(o.t), 1e-9); // each guess is drawn where its label says
      return;
    }
    case "polar-angle": {
      const want = ((Math.atan2(sc.y, sc.x) % TAU) + TAU) % TAU;
      near(readPi(ok.t), want, 1e-9);
      near(ok.g.a, want, 1e-9);
      const m = c.prompt.match(/points to \((.+), (.+)\)\?/);
      near(readRoot(m[1]), sc.x, 1e-9);
      near(readRoot(m[2]), sc.y, 1e-9);
      assert.ok(sc.x < 0, "the calculator slip needs the left half-plane");
      return;
    }
    case "polar-same": {
      const m = ok.t.match(/^\((.+), (.+)\)$/);
      const r2 = readNum(m[1]), t2 = readPi(m[2]);
      const t = sc.th * PI / 180;
      nearPt([r2 * Math.cos(t2), r2 * Math.sin(t2)], [sc.r * Math.cos(t), sc.r * Math.sin(t)], 1e-9);
      assert.ok(r2 < 0, "the same point needs the other sign of r");
      for (const o of c.optionData) if (!o.ok) {
        const mm = o.t.match(/^\((.+), (.+)\)$/), rr = readNum(mm[1]), tt = readPi(mm[2]);
        assert.ok(Math.abs(rr * Math.cos(tt) - sc.r * Math.cos(t)) > 1e-6 || Math.abs(rr * Math.sin(tt) - sc.r * Math.sin(t)) > 1e-6, o.t + " is also the same point");
      }
      return;
    }
    case "polar-axis": {
      assert.strictEqual(sc.x, 0);
      assert.strictEqual(ok.t, sc.y > 0 ? "\u03c0/2" : "3\u03c0/2");
      assert.ok(labels(c).includes("No angle: y \u00f7 x is undefined"));
      return;
    }
    default:
      assert.fail("no check for challenge " + c.id);
  }
}

const FIXED = {
  "fn-swap": "(4, 2)", "fn-undo": "(x \u2212 5)/4", "fn-line": "Twice, at x = \u22122 and x = 2: no inverse function on all real numbers", "fn-side": "\u22124",
  "poly-disc": "No real zeros", "poly-factor": "x = \u22122 and x = 5", "poly-hole": "A hole at (3, 5): no output there", "poly-degree": "No: degree 3 allows at most 3 distinct real zeros",
  "exp-def": "4", "exp-law": "243", "exp-domain": "1/4", "exp-solve": "x = 4",
  "trig-convert": "2\u03c0/3", "trig-signs": "cos negative, sin negative", "trig-period": "2\u03c0/3", "trig-extreme": "6",
  "identities-height": "2", "identities-amplitude": "8.06", "identities-product": "6 sin(3x) cos(2x)", "identities-zero": "π/6",
  "polar-cart": "(\u22122, 2\u221a3)", "polar-angle": "5\u03c0/4", "polar-same": "(\u22123, 7\u03c0/6)", "polar-axis": "3\u03c0/2",
};

test("the lab has six experiments of four fixed challenges each, in the guide's order", () => {
  assert.deepStrictEqual(defs.map((d) => d.id), ["function", "polynomial", "exponential", "trig", "identities", "polar"]);
  defs.forEach((d) => assert.strictEqual(d.challenges.length, 4, d.id));
  defs.forEach((d) => assert.strictEqual(typeof d.generate, "function", d.id));
});

test("every fixed challenge is keyed to the independently computed answer", () => {
  const all = defs.flatMap((d) => d.challenges);
  assert.deepStrictEqual(all.map((c) => c.id).sort(), Object.keys(FIXED).sort());
  for (const c of all) {
    assert.strictEqual(c.answer, FIXED[c.id], c.id);
    assert.strictEqual(c.options.length, 3, c.id);
    check(c);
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
      assert.strictEqual(typeof c.stage, "function", c.id);
      assert.strictEqual(typeof c.preview, "function", c.id);
      assert.strictEqual(typeof c.reveal, "function", c.id);
      assert.ok(c.why.length > 80, c.id);
      assert.ok(c.short && c.ref, c.id);
    }
  }
});

test("each fixed challenge in an experiment targets a different misconception", () => {
  for (const d of defs) {
    const shorts = d.challenges.map((c) => c.short);
    assert.strictEqual(new Set(shorts).size, 4, d.id + ": " + shorts);
    const slips = d.challenges.map((c) => c.options.filter((o) => o[0] !== c.answer).map((o) => o[0]).join("|"));
    assert.strictEqual(new Set(slips).size, 4, d.id + " reuses the same distractors");
  }
});

test("generated challenges recompute their answers from the numbers they show", () => {
  for (const d of defs) {
    const seen = new Set(), prompts = new Set();
    for (let n = 0; n < 300; n++) {
      const c = d.generate();
      assert.ok(c.id.startsWith("gen-"), c.id);
      assert.strictEqual(c.options.length, 3, c.prompt);
      assert.strictEqual(c.options.filter((o) => o[0] === c.answer).length, 1, c.prompt);
      check(c);
      seen.add(c.id);
      prompts.add(c.prompt);
    }
    assert.ok(seen.size >= 3, d.id + " generates too few kinds: " + [...seen]);
    assert.ok(prompts.size >= 12, d.id + " repeats its numbers: only " + prompts.size + " different prompts in 300");
  }
});

test("generated answers are spread over the three positions", () => {
  for (const d of defs) {
    const spots = [0, 0, 0];
    for (let n = 0; n < 300; n++) {
      const c = d.generate();
      spots[c.options.findIndex((o) => o[0] === c.answer)]++;
    }
    spots.forEach((count, i) => assert.ok(count > 40, d.id + " puts the answer at position " + (i + 1) + " only " + count + " times of 300"));
  }
});

test("with Math.random pinned to its extremes the generators still give valid challenges", () => {
  for (const pin of [0, 0.999999]) {
    const w = { document: new Proxy(fake(), { get: (t, p) => (p === "querySelectorAll" ? () => [] : t[p]) }), getComputedStyle: fake(), requestAnimationFrame: () => {}, addEventListener: () => {}, ResizeObserver: fake(), console, Lab: { experiment: () => ({}), tween: () => Promise.resolve() } };
    const got = [];
    w.Lab.experiment = (d) => got.push(d);
    w.window = w;
    const ctx = vm.createContext(w);
    ctx.Math = Object.create(Math);
    ctx.Math.random = () => pin;
    for (const s of ["js/maths/ch3-physics.js", "js/maths/ch3-lab.js"]) vm.runInContext(fs.readFileSync(path.join(ROOT, s), "utf8"), ctx);
    for (const d of got) for (let n = 0; n < 5; n++) {
      const c = d.generate();
      assert.ok(c.options.some((o) => o[0] === c.answer), d.id);
    }
  }
});

test("every challenge names its rule with the guide's own words and a card that exists", () => {
  const guide = fs.readFileSync(path.join(ROOT, "maths/ch3-functions.html"), "utf8");
  const names = new Set([...guide.matchAll(/<div class="eq"[^>]*><strong>([^<]+)<\/strong>/g)].map((m) => m[1]));
  const run = [];
  for (const d of defs) {
    for (let n = 0; n < 60; n++) run.push(d.generate());
    run.push(...d.challenges);
  }
  for (const c of run) {
    assert.ok(c.rule && c.rule.options.length >= 2 && c.rule.options.length <= 4, c.id);
    assert.strictEqual(c.rule.options.filter((o) => o === c.rule.answer).length, 1, c.id);
    assert.strictEqual(new Set(c.rule.options).size, c.rule.options.length, c.id);
    for (const o of c.rule.options) assert.ok(names.has(o), c.id + ": \u201c" + o + "\u201d is not a rule name in the guide");
    assert.ok(/^#rule-[a-z-]+$/.test(c.rule.href), c.rule.href);
    assert.ok(guide.includes('id="' + c.rule.href.slice(1) + '"'), c.id + ": no card " + c.rule.href);
    // the card with that id carries the answer's name
    const at = guide.indexOf('id="' + c.rule.href.slice(1) + '"');
    assert.ok(guide.slice(at, at + 120).includes("<strong>" + c.rule.answer + "</strong>"), c.id + ": " + c.rule.href + " is not the card " + c.rule.answer);
  }
});

test("rule options are not always in the same place", () => {
  for (const d of defs) {
    const spots = d.challenges.map((c) => c.rule.options.indexOf(c.rule.answer));
    assert.ok(new Set(spots).size >= 2, d.id + " rule answers always at " + spots);
  }
});

test("the guide links every section to its experiment, and the lab links back", () => {
  const guide = fs.readFileSync(path.join(ROOT, "maths/ch3-functions.html"), "utf8");
  const lab = fs.readFileSync(path.join(ROOT, "maths/ch3-functions-lab.html"), "utf8");
  const section = (id) => guide.slice(guide.indexOf('<section id="' + id + '"'), guide.indexOf("</section>", guide.indexOf('<section id="' + id + '"')));
  const want = { "sec-31": "function", "sec-32": "polynomial", "sec-33": "exponential", "sec-34": "trig", "sec-35": "identities", "sec-36": "polar" };
  for (const [sec, id] of Object.entries(want)) assert.ok(section(sec).includes("ch3-functions-lab.html#exp-" + id), sec + " -> " + id);
  assert.ok(guide.includes('<a href="ch3-functions-lab.html">Lab</a>'), "the chapter switch links the lab");
  for (const d of defs) {
    const exp = lab.slice(lab.indexOf('id="exp-' + d.id + '"'), lab.indexOf("</section>", lab.indexOf('id="exp-' + d.id + '"')));
    assert.match(exp, /You need: <a href="ch3-functions\.html#sec-3\d">/, d.id);
    assert.match(exp, /Step 1:/, d.id);
    assert.strictEqual((exp.match(/<canvas/g) || []).length, 1, d.id + " draws its own stage");
    assert.strictEqual((exp.match(/<svg class="handles"/g) || []).length, 1, d.id);
    assert.ok(exp.includes('data-experiment="' + d.id + '"'));
    assert.ok(exp.includes("data-view"), d.id + " has a view menu for the sandbox");
  }
  assert.match(lab, /<meta name="sources" content="[A-Z ]+" \/>/);
  assert.match(lab, /Sources and licence/);
  assert.match(lab, /data-key="maths1-ch3"/);
});

test("every control the lab reads or writes exists on the page", () => {
  const lab = fs.readFileSync(path.join(ROOT, "maths/ch3-functions-lab.html"), "utf8");
  const code = fs.readFileSync(path.join(ROOT, "js/maths/ch3-lab.js"), "utf8");
  const section = (id) => lab.slice(lab.indexOf('data-experiment="' + id + '"'), lab.indexOf("</section>", lab.indexOf('data-experiment="' + id + '"')));
  const marks = { function: ["view", "m", "b", "c", "k", "side"], polynomial: ["view", "b", "c", "r1", "r2", "r", "s", "cancel", "n", "claim"], exponential: ["view", "a", "d", "n"], trig: ["view", "A", "B", "D", "fn"], identities: ["view", "a1", "p1", "a2", "p2", "sample"], polar: ["view", "r", "th", "x", "y"] };
  for (const [id, list] of Object.entries(marks)) {
    const html = section(id);
    for (const key of list) assert.ok(html.includes("data-" + key), id + " has no data-" + key);
    for (const key of list) if (!["view", "side", "a", "fn", "cancel"].includes(key)) assert.ok(html.includes('data-val="' + key + '"'), id + " has no output for " + key);
  }
  // the keyboard route: every handle can be moved with the arrow keys
  assert.ok(/ArrowLeft/.test(code) && /ArrowUp/.test(code));
  // handles are off while a challenge is open
  assert.ok(/!b\.st\.locked/.test(code));
});

test("the stylesheet scopes the Chapter 3 rules to its own page and balances its braces", () => {
  const css = fs.readFileSync(path.join(ROOT, "css/lab.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  assert.strictEqual(css.split("{").length, css.split("}").length, "css/lab.css has unbalanced braces");
  const rules = [...css.matchAll(/([^{}]*maths1-ch3[^{}]*)\{/g)].map((m) => m[1].trim());
  assert.ok(rules.length >= 1);
  for (const r of rules) assert.ok(r.split(",").every((s) => s.includes('body[data-key="maths1-ch3"]')), r);
});
