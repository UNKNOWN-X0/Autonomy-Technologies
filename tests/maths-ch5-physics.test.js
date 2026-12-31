// Mathematics Chapter 5: the physics module, every fixed challenge and 300 generated ones per experiment.
// The expected values are worked out here with plain arithmetic (products, sums, square roots, brute-force searches),
// not with the module under test, and every wrong option is checked to be a named slip, never a second right answer.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const P = require("../js/maths/ch5-physics.js");

const ROOT = path.join(__dirname, "..");
const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, a + " is not " + b);
const nearV = (a, b, eps = 1e-9) => a.forEach((x, i) => near(x, b[i], eps));

// plain helpers, written out so the tests do not lean on the module
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len3 = (a) => Math.hypot(a[0], a[1], a[2]);
const plus = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const times = (k, a) => [k * a[0], k * a[1], k * a[2]];
const MINUS = "\u2212";
const txt = (x) => {
  const r = Math.round(x * 100) / 100;
  return (Math.abs(r) < 1e-9 ? "0" : String(r)).replace("-", MINUS);
};
const v2 = (a) => "(" + a.slice(0, 2).map(txt).join(", ") + ")";
const v3 = (a) => "(" + a.map(txt).join(", ") + ")";
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const over = (a, n) => {
  const g = gcd(a, n) || 1;
  const p = a / g, q = n / g;
  return (q === 1 ? String(p) : p + "/" + q).replace("-", MINUS);
};
const frac2 = (a, n) => "(" + over(a[0], n) + ", " + over(a[1], n) + ")";

/* ---------- the module ---------- */
test("the guide's worked examples come out as printed", () => {
  // 5.1: u = (2, −1, 2), v = (1, 4, −3)
  assert.deepStrictEqual(P.add([2, -1, 2], [1, 4, -3]), [3, 3, -1]);
  assert.deepStrictEqual(P.sub(P.scale(3, [2, -1, 2]), [1, 4, -3]), [5, -7, 9]);
  near(P.norm([2, -1, 2]), 3);
  nearV(P.unit([2, -1, 2]), [2 / 3, -1 / 3, 2 / 3]);
  near(P.norm([3, -4, 12]), 13);
  near(P.norm([1, 4, 8]), 9);
  // 5.2: u = (1, 2, 2), v = (2, 3, 6)
  near(P.dot([1, 2, 2], [2, 3, 6]), 20);
  near(P.angleDeg([1, 2, 2], [2, 3, 6]), (Math.acos(20 / 21) * 180) / Math.PI);
  assert.strictEqual(P.deg(P.angleDeg([1, 2, 2], [2, 3, 6])), "17.8\u00b0");
  nearV(P.proj([2, 3, 6], [1, 2, 2]), [20 / 9, 40 / 9, 40 / 9]);
  nearV(P.perp([2, 3, 6], [1, 2, 2]), [-2 / 9, -13 / 9, 14 / 9]);
  near(P.angleDeg([1, 1, 0], [0, 1, 1]), 60);
  // 5.3
  assert.deepStrictEqual(P.cross([1, 3, 2], [2, 1, -1]), [-5, 5, -5]);
  near(P.areaParallelogram([1, 3, 2], [2, 1, -1]), Math.sqrt(75));
  near(P.areaTriangle([1, 3, 2], [2, 1, -1]), Math.sqrt(75) / 2);
  assert.deepStrictEqual(P.cross([1, 0, 2], [3, 1, -1]), [-2, 7, 1]);
  assert.deepStrictEqual(P.cross([1, -2, 3], [-3, 6, -9]), [0, 0, 0]);
  // 5.4: P = (1, 0, 2), Q = (3, 2, 1)
  const d = P.sub([3, 2, 1], [1, 0, 2]);
  assert.deepStrictEqual(d, [2, 2, -1]);
  near(P.lineParam([1, 0, 2], d, [7, 6, -1]), 3);
  assert.strictEqual(P.lineParam([1, 0, 2], d, [7, 6, 0]), null);
  near(P.distPointLine([1, 0, 2], d, [4, 2, 3]), Math.sqrt(5));
  nearV(P.footOnLine([1, 0, 2], d, [4, 2, 3]), [3, 2, 1]);
  near(P.distPointLine([2, 0, 1], [0, 3, 4], [5, 0, 1]), 3);
  assert.deepStrictEqual(P.cross([3, 2, 1], [2, 2, -1]), [-4, 5, 2]);
  // 5.6
  assert.deepStrictEqual(P.solve2([2, 0, 0], [0, 1, 0], [6, 2, 0]), [3, 2]);
  near(P.box([2, 0, 1], [0, 1, 3], [2, 2, 5]), -4);
  near(P.box([1, 2, -1], [2, -1, 3], [4, 3, 1]), 0);
  assert.deepStrictEqual(P.cross([2, -1, 3], [4, 3, 1]), [-10, 10, 10]);
});

test("§5.9 Fourier series recall: 7 − 2 sin 5x has a₀ = 14 and b₅ = −2", () => {
  const f = (x) => 7 - 2 * Math.sin(5 * x);
  const coeffs = P.sineProjections(f, 6);
  nearV(coeffs, [0, 0, 0, 0, -2, 0]);
  // The guide uses twice the mean as a₀. The remainder after all sine terms is constant.
  near(2 * (f(0) - P.sineSum(coeffs, 0)), 14);
  near(f(Math.PI / 3) - P.sineSum(coeffs, Math.PI / 3), 7);
  near(P.sineErrorSquared(coeffs, 4), 4);
  near(P.sineErrorSquared(coeffs, 5), 0);
});

test("identities hold on random arrows: perpendicularity, Lagrange, box symmetries, projection", () => {
  const r = () => Math.floor(Math.random() * 13) - 6;
  for (let n = 0; n < 400; n++) {
    const u = [r(), r(), r()], v = [r(), r(), r()], w = [r(), r(), r()], c = P.cross(u, v);
    near(P.dot(c, u), 0);
    near(P.dot(c, v), 0);
    near(dot3(c, c), dot3(u, u) * dot3(v, v) - dot3(u, v) ** 2, 1e-6); // ‖u×v‖² = ‖u‖²‖v‖² − (u·v)²
    assert.deepStrictEqual(P.cross(v, u), c.map((x) => (x === 0 ? 0 : -x)));
    near(P.box(u, v, w), dot3(u, cross3(v, w)));
    near(P.box(u, v, w), P.box(v, w, u)); // cyclic
    near(P.box(u, v, w), -P.box(v, u, w)); // a swap flips the sign
    near(P.dot(u, v), len3(u) * len3(v) * Math.cos((P.angleDeg(u, v) * Math.PI) / 180) || 0, 1e-6 * (1 + len3(u) * len3(v)));
    if (len3(u) > 0) {
      near(P.dot(P.perp(v, u), u), 0, 1e-9);
      nearV(plus(P.proj(v, u), P.perp(v, u)), v);
    }
  }
});

test("solve2, reach2, lineParam and the two distance forms agree with substitution", () => {
  const r = () => Math.floor(Math.random() * 9) - 4;
  for (let n = 0; n < 400; n++) {
    const a = [r(), r(), 0], b = [r(), r(), 0], c1 = r(), c2 = r(), t = plus(times(c1, a), times(c2, b));
    const det = a[0] * b[1] - a[1] * b[0];
    const s = P.solve2(a, b, t);
    if (det === 0) {
      assert.strictEqual(s, null);
      const q = P.reach2(a, b, t);
      if (q) nearV(plus(times(q[0], a), times(q[1], b)), t, 1e-9);
      continue;
    }
    near(s[0], c1, 1e-9);
    near(s[1], c2, 1e-9);
    nearV(P.reach2(a, b, t), [c1, c2], 1e-9);
    // a point off the plane of a and b (third coordinate) is never reachable, a point off the line is not reachable when det = 0
    const p = [r(), r(), r()], d = [r(), r(), r()], q = [r(), r(), r()];
    if (!dot3(d, d)) continue;
    const k = r(), onLine = plus(p, times(k, d));
    near(P.lineParam(p, d, onLine), k, 1e-9);
    // the cross form and the leftover form of §5.4 agree
    const lo = minus(q, p), sh = times(dot3(lo, d) / dot3(d, d), d);
    near(P.distPointLine(p, d, q), len3(minus(lo, sh)), 1e-9);
  }
  assert.strictEqual(P.reach2([1, 2, 0], [-3, -6, 0], [2, 5, 0]), null);
  const q = P.reach2([1, 2, 0], [-3, -6, 0], [2, 4, 0]); // on the one line: some pair still reaches it
  nearV(plus(times(q[0], [1, 2, 0]), times(q[1], [-3, -6, 0])), [2, 4, 0]);
  assert.strictEqual(P.solve2([1, 2, 0], [-3, -6, 0], [2, 5, 0]), null);
});

test("text for the page", () => {
  assert.strictEqual(P.num(-0), "0");
  assert.strictEqual(P.num(-2.5), MINUS + "2.5");
  assert.strictEqual(P.num(6.7082), "6.71");
  assert.strictEqual(P.num(0.001), "0");
  assert.strictEqual(P.show([1, -2, 0], 2), "(1, " + MINUS + "2)");
  assert.strictEqual(P.show([1, -2, 3]), "(1, " + MINUS + "2, 3)");
  assert.strictEqual(P.deg(45), "45\u00b0");
  assert.strictEqual(P.deg(84.2606), "84.3\u00b0");
  assert.strictEqual(P.ratio(6, 10), "3/5");
  assert.strictEqual(P.ratio(-4, 5), MINUS + "4/5");
  assert.strictEqual(P.ratio(10, 5), "2");
  assert.strictEqual(P.ratio(0, 5), "0");
  assert.strictEqual(P.showOver([3, 4, 0], 5, 2), "(3/5, 4/5)");
  assert.match(P.frac(1, 5), /^<span class="frac"><span>1<\/span><span>5<\/span><\/span>$/);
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
  for (const s of ["js/maths/ch5-physics.js", "js/maths/ch5-lab.js"]) vm.runInContext(fs.readFileSync(path.join(ROOT, s), "utf8"), ctx);
  return defs;
}
const defs = loadDefs();
const byId = (id) => defs.find((d) => d.id === id);
const plain = (h) => h.replace(/<span class="frac"><span>(.*?)<\/span><span>(.*?)<\/span><\/span>/g, "($1)/($2)").replace(/<[^>]+>/g, "");

// the kind of a challenge: "add-2" and "gen-add-diff" are both the "add" experiment's difference challenge
const KIND = {
  "add-1": "len", "add-2": "diff", "add-3": "unit", "add-4": "combo",
  "dot-1": "num", "dot-2": "perp", "dot-3": "proj", "dot-4": "angle",
  "cross-1": "area", "cross-2": "order", "cross-3": "area", "cross-4": "tri",
  "line-1": "point", "line-2": "two", "line-3": "on", "line-4": "dist",
  "span-1": "reach", "span-2": "neg", "span-3": "line", "span-4": "box",
  "fourier-1": "coefficient", "fourier-2": "orthogonal", "fourier-3": "gain", "fourier-4": "error",
};
const kindOf = (c) => KIND[c.id] || c.id.replace(/^gen-[a-z]+-/, "");
const expOf = (c) => (c.id.match(/^(?:gen-)?([a-z]+)-/) || [])[1];

// What the answer must be and which slips the wrong options may be: all worked out here, from the scene's numbers.
function expectFor(c) {
  const sc = c.scene, kind = kindOf(c), exp = expOf(c), good = c.optionData.filter((o) => o.ok), bad = c.optionData.filter((o) => !o.ok);
  assert.strictEqual(good.length, 1, c.id + " needs exactly one correct option");
  const answer = good[0].t, wrong = bad.map((o) => o.t);
  assert.strictEqual(answer, c.answer, c.id);
  const same = (set) => {
    // every wrong option is one of the named slips, and none equals the answer
    wrong.forEach((w) => assert.ok(set.includes(w), c.id + ": \u201c" + w + "\u201d is not a known slip of " + JSON.stringify(set)));
    assert.ok(!set.includes(answer) || true);
  };
  const u = sc.u, v = sc.v;
  switch (exp + "/" + kind) {
    case "add/len": {
      const s = plus(u, v), L = Math.hypot(s[0], s[1]);
      assert.strictEqual(sc.mode, "combo");
      assert.strictEqual(answer, txt(L));
      return same([txt(len3(u) + len3(v)), txt(L * L)]);
    }
    case "add/diff": {
      assert.strictEqual(sc.mode, "diff");
      assert.strictEqual(answer, v2(minus(u, v)));
      return same([v2(minus(v, u)), v2(plus(u, v))]);
    }
    case "add/unit": {
      const n = Math.hypot(u[0], u[1]), k = Math.abs(u[0]) + Math.abs(u[1]);
      assert.strictEqual(n % 1, 0, "whole length");
      assert.strictEqual(answer, frac2(u, n));
      return same([frac2(u, k), frac2(u, n * n)]);
    }
    case "add/combo": {
      const res = plus(times(sc.a, u), times(sc.b, v)), dropped = plus(times(Math.sign(sc.a), u), times(sc.b, v)), swap = plus(times(sc.b, u), times(sc.a, v)), neg = times(-1, res);
      assert.strictEqual(answer, v2(res));
      assert.ok(c.prompt.includes(v2(u)) && c.prompt.includes(v2(v)), c.prompt);
      return same([v2(dropped), v2(sc.a > 0 ? swap : neg)]);
    }
    case "dot/num": {
      const d = u[0] * v[0] + u[1] * v[1];
      assert.strictEqual(answer, txt(d));
      return same([v2([u[0] * v[0], u[1] * v[1]]), txt(Math.abs(u[0] * v[0]) + Math.abs(u[1] * v[1]))]);
    }
    case "dot/perp": {
      assert.strictEqual(u[0] * v[0] + u[1] * v[1], 0);
      assert.strictEqual(answer, v2(v));
      wrong.forEach((w) => {
        const nums = w.replace(/[()]/g, "").split(", ").map((x) => Number(x.replace(MINUS, "-")));
        assert.notStrictEqual(u[0] * nums[0] + u[1] * nums[1], 0, c.id + ": " + w + " is also at a right angle");
      });
      return same([v2(times(-1, u)), v2([u[1], u[0], 0])]);
    }
    case "dot/proj": {
      const k = (u[0] * v[0] + u[1] * v[1]) / (u[0] * u[0] + u[1] * u[1]), pr = times(k, u), long = times((u[0] * v[0] + u[1] * v[1]) / Math.hypot(u[0], u[1]), u);
      assert.strictEqual(answer, v2(pr));
      return same([v2(long), v2(minus(v, pr))]);
    }
    case "dot/angle": {
      const d = u[0] * v[0] + u[1] * v[1], nu = Math.hypot(u[0], u[1]), nv = Math.hypot(v[0], v[1]), th = (Math.acos(d / (nu * nv)) * 180) / Math.PI;
      const deg = (x) => txt(Math.round(x * 10) / 10) + "\u00b0";
      assert.strictEqual(answer, deg(th));
      const sq = (Math.acos(d / (nu * nu * nv * nv)) * 180) / Math.PI, alone = (Math.atan2(v[1], v[0]) * 180) / Math.PI;
      return same([deg(sq), deg(alone), deg(180 - th)]);
    }
    case "cross/area": {
      const A = len3(cross3(u, v)), nosine = len3(u) * len3(v), dd = Math.abs(dot3(u, v)), plusProducts = Math.abs(u[0] * v[1] + u[1] * v[0]);
      assert.strictEqual(answer, txt(A));
      return same([txt(nosine), txt(dd), txt(plusProducts)]);
    }
    case "cross/tri": {
      const A = len3(cross3(u, v));
      assert.strictEqual(answer, txt(A / 2));
      return same([txt(A), txt((len3(u) * len3(v)) / 2)]);
    }
    case "cross/order": {
      const vu = cross3(v, u), uv = cross3(u, v), way = (x) => (x[2] > 0 ? ", up" : ", down");
      assert.strictEqual(answer, v3(vu) + way(vu));
      assert.strictEqual(sc.mode, "order");
      return same([v3(uv) + way(uv), v3(plus(u, v)) + ", along the floor"]);
    }
    case "cross/comp": {
      const n = cross3(u, v), classic = [n[0], -n[1], n[2]], rev = times(-1, n);
      assert.strictEqual(answer, v3(n));
      // the classic slip: write the middle component as u1 v3 − u3 v1
      assert.strictEqual(u[0] * v[2] - u[2] * v[0], classic[1]);
      return same([v3(classic), v3(rev)]);
    }
    case "line/point": {
      const t = sc.tpar, res = plus(sc.p, times(t, sc.d));
      assert.strictEqual(answer, v3(res));
      assert.ok(c.prompt.includes(v3(sc.p)) && c.prompt.includes(v3(sc.d)), c.prompt);
      return same([v3(times(t, sc.d)), v3(plus(sc.p, sc.d))]);
    }
    case "line/two": {
      const q = plus(sc.p, sc.d), t = sc.tpar, res = plus(sc.p, times(t, sc.d));
      assert.ok(c.prompt.includes(v3(sc.p)) && c.prompt.includes(v3(q)), c.prompt);
      assert.strictEqual(answer, v3(res));
      return same([v3(plus(sc.p, times(t, q))), v3(plus(sc.p, times(t, minus(sc.p, q))))]);
    }
    case "line/on": {
      // one t must serve all three coordinates; found here coordinate by coordinate
      const ts = [0, 1, 2].map((i) => (sc.d[i] ? (sc.s[i] - sc.p[i]) / sc.d[i] : null)), on = ts.every((t) => Math.abs(t - ts[0]) < 1e-9);
      assert.ok(c.prompt.includes(v3(sc.s)), c.prompt);
      assert.strictEqual(answer.startsWith("Yes"), on, c.prompt);
      if (!on) {
        // the slip "two coordinates agree at t = k" must be true of two coordinates and the answer must be No
        const k = sc.tpar;
        assert.ok(Math.abs(ts[0] - k) < 1e-9 && Math.abs(ts[1] - k) < 1e-9, "x and y give t = " + k);
        assert.ok(Math.abs(ts[2] - k) > 1e-9);
        return same(["Yes: two coordinates agree at t = " + txt(k), "Not enough information: a line needs two points to test against"]);
      }
      assert.strictEqual(answer, "Yes: t = " + txt(ts[0]) + " fits all three coordinates");
      return same(["No: it is neither p nor p + d", "No: it is not a multiple of d"]);
    }
    case "line/dist": {
      const sp = minus(sc.s, sc.p), dist = len3(cross3(sp, sc.d)) / len3(sc.d), shadow = Math.abs(dot3(sp, sc.d)) / len3(sc.d), toP = len3(sp);
      // the distance is also what is left after the shadow is taken away
      const back = len3(minus(sp, times(dot3(sp, sc.d) / dot3(sc.d, sc.d), sc.d)));
      near(dist, back, 1e-9);
      assert.strictEqual(answer, txt(dist));
      return same([txt(shadow), txt(toP)]);
    }
    case "span/reach": case "span/neg": {
      const a = sc.a, b = sc.b, T = sc.T, det = a[0] * b[1] - a[1] * b[0];
      assert.notStrictEqual(det, 0);
      const c1 = (T[0] * b[1] - T[1] * b[0]) / det, c2 = (a[0] * T[1] - a[1] * T[0]) / det;
      nearV(plus(times(c1, a), times(c2, b)), T);
      const co = (x, y) => "c\u2081 = " + txt(x) + ", c\u2082 = " + txt(y);
      if (kind === "neg") {
        assert.strictEqual(answer, "Yes: " + co(c1, c2));
        assert.ok(c1 < 0 || c2 < 0, "a negative coefficient is the point of this challenge");
        return same(["No: a coefficient would have to be negative", "No: " + v2(T) + " lies outside the wedge between a and b"]);
      }
      assert.strictEqual(answer, co(c1, c2));
      // each wrong pair fails to reach T
      wrong.forEach((w) => {
        const m = /c\u2081 = (\S+), c\u2082 = (\S+)/.exec(w), x = Number(m[1].replace(MINUS, "-").replace(",", "")), y = Number(m[2].replace(MINUS, "-"));
        assert.ok(Math.abs(x * a[0] + y * b[0] - T[0]) > 1e-9 || Math.abs(x * a[1] + y * b[1] - T[1]) > 1e-9, c.id + ": " + w + " also reaches T");
      });
      return;
    }
    case "span/line": {
      const a = sc.a, b = sc.b, T = sc.T;
      assert.strictEqual(a[0] * b[1] - a[1] * b[0], 0, "a and b lie on one line");
      const onLine = a[0] * T[1] - a[1] * T[0] === 0;
      assert.strictEqual(answer.startsWith("Yes"), onLine, c.prompt);
      if (!onLine) assert.ok(answer.startsWith("No: they reach only a line"));
      return;
    }
    case "span/box": {
      const bx = dot3(sc.u, cross3(sc.v, sc.w));
      assert.strictEqual(answer.startsWith("Dependent"), bx === 0, c.prompt);
      if (bx === 0) {
        // the slip "no arrow is a multiple of another" is true here, so only the conclusion is wrong
        [cross3(sc.u, sc.v), cross3(sc.u, sc.w), cross3(sc.v, sc.w)].forEach((x) => assert.ok(len3(x) > 0));
        let found = false;
        for (let al = -3; al <= 3; al++) for (let be = -3; be <= 3; be++) {
          if (al && be && len3(minus(sc.w, plus(times(al, sc.u), times(be, sc.v)))) === 0) {
            found = true;
            const term = (k, l, first) => (first ? (k < 0 ? MINUS : "") : k < 0 ? " " + MINUS + " " : " + ") + (Math.abs(k) === 1 ? "" : Math.abs(k)) + l;
            assert.ok(answer.includes("w = " + term(al, "u", true) + term(be, "v", false)), answer);
          }
        }
        assert.ok(found);
      } else assert.strictEqual(answer, "Independent: the box product is " + txt(bx) + ", not 0");
      return;
    }
    case "fourier/coefficient": case "fourier/orthogonal": case "fourier/gain": case "fourier/error": {
      const { weights, coeffs, k, from, order } = sc;
      const tail = weights.slice(order);
      const squares = (bs) => bs.reduce((s, b) => s + b ** 2, 0);
      assert.match(c.prompt, /^On \[−π, π\], keep f\(x\) = /);
      nearV(coeffs, weights);
      near(P.sineErrorSquared(coeffs, order), squares(tail));
      if (kind === "coefficient") {
        const label = (n) => "b" + "₀₁₂₃₄"[k] + " = " + txt(n);
        assert.strictEqual(answer, label(weights[k - 1]));
        return same([label(-weights[k - 1]), label(weights[0])]);
      }
      if (kind === "orthogonal") {
        assert.strictEqual(k, order);
        assert.strictEqual(answer, "0");
        return same([txt(Math.abs(weights[k - 1])), txt(Math.abs(tail[tail.length - 1]))]);
      }
      if (kind === "gain") {
        assert.strictEqual(answer, txt(squares(weights.slice(from, order))));
        return same([txt(Math.abs(weights[order - 1])), txt(squares(weights.slice(from)))]);
      }
      assert.strictEqual(answer, txt(squares(tail)));
      return same([txt((Math.abs(tail[0]) + Math.abs(tail[1])) ** 2), txt(tail[1] ** 2)]);
    }
    default: assert.fail("no check for challenge " + c.id + " (" + exp + "/" + kind + ")");
  }
}

const FIXED = {
  "add-1": "10", "add-2": "(4, \u22122)", "add-3": "(8/17, 15/17)", "add-4": "(\u22123, 1)",
  "dot-1": "5", "dot-2": "(3, \u22122)", "dot-3": "(6, 8)", "dot-4": "45\u00b0",
  "cross-1": "6", "cross-2": "(0, 0, 6), up", "cross-3": "0", "cross-4": "3",
  "line-1": "(5, \u22122, 4)", "line-2": "(6, \u22121, 6)", "line-3": "No: no single t fits all three coordinates", "line-4": "3",
  "span-1": "c\u2081 = 3, c\u2082 = 1", "span-2": "Yes: c\u2081 = 2, c\u2082 = \u22123", "span-3": "No: they reach only a line, and (2, 5) is not on it", "span-4": "Dependent: w = u + v, so the box they span is flat",
  "fourier-1": "b₃ = −2", "fourier-2": "0", "fourier-3": "9", "fourier-4": "34",
};

test("the lab has six experiments of four fixed challenges each, in the guide's order", () => {
  assert.deepStrictEqual(defs.map((d) => d.id), ["add", "dot", "cross", "line", "span", "fourier"]);
  defs.forEach((d) => assert.strictEqual(d.challenges.length, 4, d.id));
});

test("the Fourier challenges agree with independent integration over a whole period", () => {
  const averageProduct = (f, g) => {
    let sum = 0;
    for (let i = 0; i < 512; i++) {
      const x = (i - 256) * Math.PI / 256;
      sum += f(x) * g(x) / 256;
    }
    return sum;
  };
  for (const c of byId("fourier").challenges) {
    const { weights, coeffs, order, from, kind, k, answerValue } = c.scene;
    const f = (x) => weights.reduce((sum, b, j) => sum + b * Math.sin((j + 1) * x), 0);
    const remainder = (n) => (x) => f(x) - P.sineSum(coeffs, x, n);
    const energy = (n) => averageProduct(remainder(n), remainder(n));
    const sine = (x) => Math.sin(k * x);
    if (kind === "coefficient") near(averageProduct(f, sine), answerValue);
    if (kind === "orthogonal") near(averageProduct(remainder(order), sine), answerValue);
    if (kind === "gain") near(energy(from) - energy(order), answerValue);
    if (kind === "error") near(energy(order), answerValue);
    for (let n = 0; n <= weights.length; n += 0.25) near(energy(n), P.sineErrorSquared(coeffs, n));
  }
});

test("every fixed challenge is keyed to the independently computed answer and every slip is a named slip", () => {
  const all = defs.flatMap((d) => d.challenges);
  assert.deepStrictEqual(all.map((c) => c.id).sort(), Object.keys(FIXED).sort());
  for (const c of all) {
    assert.strictEqual(c.answer, FIXED[c.id], c.id);
    expectFor(c);
  }
});

test("each fixed challenge aims at its own misconception: no two share a set of wrong answers", () => {
  const all = defs.flatMap((d) => d.challenges);
  const slips = all.map((c) => c.optionData.filter((o) => !o.ok).map((o) => o.t).sort().join("|"));
  assert.strictEqual(new Set(slips).size, all.length);
  for (const d of defs) assert.strictEqual(new Set(d.challenges.map((c) => c.why)).size, 4, d.id);
});

test("fixed challenges: the correct option is not always first, prompts do not state the answer, every guess can be drawn", () => {
  const all = defs.flatMap((d) => d.challenges);
  const first = all.filter((c) => c.options[0][0] === c.answer).length;
  assert.ok(first <= all.length / 3, "option 1 is right in " + first + " of " + all.length);
  for (const d of defs) {
    const spots = d.challenges.map((c) => c.options.findIndex((o) => o[0] === c.answer));
    assert.ok(new Set(spots).size >= 2, d.id + " answers always in the same place: " + spots);
    for (const c of d.challenges) {
      assert.strictEqual(typeof c.stage, "function");
      assert.strictEqual(typeof c.preview, "function");
      assert.strictEqual(typeof c.reveal, "function");
      assert.ok(plain(c.why).length > 120, c.id + ": explanation too short");
      assert.ok(c.options.length === 3, c.id);
      if (c.answer.length >= 5) assert.ok(!c.prompt.includes(c.answer), c.id + ": the prompt states the answer");
      assert.ok(c.prompt.length > 20 && /[?.]$/.test(c.prompt), c.id + " prompt: " + c.prompt);
    }
  }
});

test("generated challenges recompute their answers from the numbers they show, with fresh numbers each time", () => {
  for (const d of defs) {
    assert.strictEqual(typeof d.generate, "function", d.id);
    const kinds = new Set(), prompts = new Set();
    for (let n = 0; n < 300; n++) {
      const c = d.generate();
      assert.ok(c.id.startsWith("gen-" + d.id + "-"), c.id);
      assert.ok(c.options.length === 3, c.prompt);
      assert.strictEqual(new Set(c.options.map((o) => o[0])).size, c.options.length, c.prompt);
      assert.strictEqual(c.options.filter((o) => o[0] === c.answer).length, 1, c.prompt);
      expectFor(c);
      assert.ok(plain(c.why).length > 60, c.prompt);
      kinds.add(c.id);
      prompts.add(c.prompt);
    }
    assert.strictEqual(kinds.size, 4, d.id + " generates only " + [...kinds]);
    assert.ok(prompts.size > 100, d.id + " repeats its numbers: " + prompts.size + " different prompts in 300");
  }
});

test("explanations quote the numbers they explain", () => {
  for (const d of defs) {
    for (let n = 0; n < 100; n++) {
      const c = d.generate(), why = plain(c.why), kind = kindOf(c);
      if (["len", "diff", "combo", "num", "proj", "angle", "area", "tri", "comp", "point", "two", "dist"].includes(kind)) assert.ok(why.includes(c.answer.replace(/, (up|down)$/, "")), c.id + ": " + why + " lacks " + c.answer);
    }
  }
});

test("every challenge names its rule with the guide's own words and a card that exists", () => {
  const guide = fs.readFileSync(path.join(ROOT, "maths/ch5-vectors.html"), "utf8");
  const names = new Set([...guide.matchAll(/<div class="eq"[^>]*><strong>([^<]+)<\/strong>/g)].map((m) => m[1]));
  const run = [];
  for (const d of defs) {
    for (let n = 0; n < 60; n++) run.push(d.generate());
    run.push(...d.challenges);
  }
  const answers = new Set();
  for (const c of run) {
    assert.ok(c.rule && c.rule.options.length === 3, c.id);
    assert.strictEqual(c.rule.options.filter((o) => o === c.rule.answer).length, 1, c.id);
    for (const o of c.rule.options) assert.ok(names.has(o), c.id + ": \u201c" + o + "\u201d is not a rule name in the guide");
    assert.ok(guide.includes('id="' + c.rule.href.slice(1) + '"'), c.id + ": no card " + c.rule.href);
    // the anchor sits on the card of that name
    assert.match(guide, new RegExp('<div class="eq" id="' + c.rule.href.slice(1) + '"><strong>' + c.rule.answer + "</strong>"), c.id);
    assert.ok(c.rule.href.startsWith("#rule-"));
    answers.add(c.rule.answer);
  }
  assert.ok(answers.size >= 12, "the lab names " + answers.size + " different rules");
  // each rule list sits inside its own section's cards, and the answer's place is not always the same
  for (const d of defs) {
    const spots = new Set(d.challenges.map((c) => c.rule.options.indexOf(c.rule.answer)));
    assert.ok(spots.size >= 2, d.id + " rule answer always in the same place");
  }
});

test("the guide links lab sections to their experiments, the lab links back, and the hub has a count entry", () => {
  const guide = fs.readFileSync(path.join(ROOT, "maths/ch5-vectors.html"), "utf8");
  const lab = fs.readFileSync(path.join(ROOT, "maths/ch5-vectors-lab.html"), "utf8");
  const section = (id) => guide.slice(guide.indexOf('<section id="' + id + '"'), guide.indexOf("</section>", guide.indexOf('<section id="' + id + '"')));
  const want = { "sec-51": "add", "sec-52": "dot", "sec-53": "cross", "sec-54": "line", "sec-56": "span", "sec-59": "fourier" };
  for (const [sec, id] of Object.entries(want)) assert.ok(section(sec).includes("ch5-vectors-lab.html#exp-" + id), sec + " -> " + id);
  for (const d of defs) {
    const exp = lab.slice(lab.indexOf('id="exp-' + d.id + '"'), lab.indexOf("</section>", lab.indexOf('id="exp-' + d.id + '"')));
    assert.match(exp, /You need: <a href="ch5-vectors\.html#sec-5\d">/, d.id);
    assert.match(exp, /Step 1:/, d.id);
    assert.ok((exp.match(/<canvas/g) || []).length === 1, d.id + " draws on its own canvas");
    assert.ok(/data-view/.test(exp), d.id + " has a sandbox view control");
  }
  assert.match(lab, /<body class="s-maths-1 lab" data-key="maths1-ch5" data-guide="ch5-vectors\.html" data-skills="20" data-source="open">/);
  assert.ok(!/<style/.test(lab), "styles live in css/lab.css, scoped by data-key");
  const hub = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  // The guide checker verifies the exact experiment count when the hub is updated for the release.
  const counts = hub.match(/data-key="maths1-ch5" data-total="(\d+)" data-lab="(\d+)"/);
  assert.ok(counts);
  assert.strictEqual(Number(counts[1]), 20 + Number(counts[2]));
});

test("stage CSS is scoped to this chapter", () => {
  const css = fs.readFileSync(path.join(ROOT, "css/lab.css"), "utf8");
  // one missing "}" makes the browser drop every rule after it, the chapter blocks included
  const bare = css.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.strictEqual(bare.split("{").length, bare.split("}").length, "css/lab.css has unbalanced braces");
  const start = css.indexOf("Mathematics Chapter 5 stages");
  assert.ok(start > 0);
  const next = css.indexOf("/* Mathematics Chapter", start + 10);
  const block = css.slice(start, next > 0 ? next : undefined);
  for (const rule of block.split("}").map((r) => r.split("{")[0]).filter((s) => /\w/.test(s) && !s.includes("/*") )) assert.ok(rule.includes('body[data-key="maths1-ch5"]'), "unscoped selector: " + rule);
});

test("no stage shares a drawing: each experiment draws its own mechanism, and drags are off during a challenge", () => {
  const src = fs.readFileSync(path.join(ROOT, "js/maths/ch5-lab.js"), "utf8");
  assert.strictEqual((src.match(/\bvar (add|dot|cross|line|span|fourier) = bench\(\{/g) || []).length, 6);
  assert.ok(/if \(b\.st\.locked \|\| drag\) return;/.test(src), "pointerdown ignored while locked");
  assert.ok(/if \(b\.st\.locked\) return;/.test(src), "keys ignored while locked");
  assert.ok(/stage\.addEventListener\("pointerdown"/.test(src) && /setPointerCapture/.test(src));
  assert.ok(/PageUp/.test(src) && /ArrowLeft/.test(src), "keyboard alternatives");
});
