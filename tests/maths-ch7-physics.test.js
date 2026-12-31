// Mathematics Chapter 7: the calculation module, every fixed challenge and 300 generated ones per experiment.
// Expected values are worked out here with plain arithmetic (products, determinants, the quadratic formula,
// normal equations), never with the module under test. Prompts are parsed, so the numbers on the page are the numbers checked.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const P = require("../js/maths/ch7-physics.js");

const ROOT = path.join(__dirname, "..");
const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, a + " is not " + b);
const closeVec = (a, b, eps = 1e-9) => assert.ok(Math.abs(a[0] - b[0]) <= eps && Math.abs(a[1] - b[1]) <= eps, "[" + a + "] is not [" + b + "]");
// plain 2 × 2 arithmetic, written out entry by entry
const mv = (A, x) => [A[0][0] * x[0] + A[0][1] * x[1], A[1][0] * x[0] + A[1][1] * x[1]];
const mm = (A, B) => [
  [A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]],
  [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]],
];
const det2 = (A) => A[0][0] * A[1][1] - A[0][1] * A[1][0];
const dot2 = (p, q) => p[0] * q[0] + p[1] * q[1];
const same = (p, q) => Math.abs(p[0] - q[0]) < 1e-9 && Math.abs(p[1] - q[1]) < 1e-9;
const isId = (A) => same(A[0], [1, 0]) && same(A[1], [0, 1]);
// the numbers on the page use U+2212 for minus
const unminus = (s) => s.replace(/\u2212/g, "-");
const pairs = (s) => [...unminus(s).matchAll(/\((-?[\d.]+), (-?[\d.]+)\)/g)].map((m) => [Number(m[1]), Number(m[2])]);
const rowsOf = (label) => { const q = pairs(label); return [q[0], q[1]]; };
const fmt = (n) => String(Math.round(n * 100) / 100).replace("-", "\u2212");
const roots = (A) => { // quadratic formula for λ² − tr·λ + det
  const tr = A[0][0] + A[1][1], d = det2(A), disc = tr * tr - 4 * d;
  return disc < 0 ? null : [(tr + Math.sqrt(disc)) / 2, (tr - Math.sqrt(disc)) / 2];
};

/* ---------- the module ---------- */
test("matrix arithmetic: apply, mul, det, trace, transpose, inverse", () => {
  closeVec(P.apply([[2, 1], [0, 3]], [1, 2]), [4, 6]); // lab challenge matrix-apply
  closeVec(P.apply([[1, 2], [0, 3]], [1, 1]), [3, 3]); // guide §7.5 recall: eigenvalues 1 and 3
  assert.deepEqual(P.mul([[0, -1], [1, 0]], [[2, 0], [0, 1]]), [[0, -1], [2, 0]]); // S∘T, T first
  assert.equal(P.det([[2, 3], [4, 6]]), 0); // guide §7.3 near miss
  assert.equal(P.trace([[1, 3], [2, 2]]), 3);
  assert.deepEqual(P.transpose([[3, 1], [-2, 4]]), [[3, -2], [1, 4]]);
  const Q = [[0.6, -0.8], [0.8, 0.6]];
  assert.ok(P.nearMat(P.mul(Q, P.transpose(Q)), P.I)); // an orthogonal matrix: Q Qᵀ = I
  assert.ok(P.nearMat(P.mul(P.inverse([[2, 1], [1, 1]]), [[2, 1], [1, 1]]), P.I));
  assert.equal(P.inverse([[3, -3], [2, -2]]), null);
});

test("rank, kernel and image directions", () => {
  assert.equal(P.rank([[3, -3], [2, -2]]), 1);
  assert.equal(P.rank([[2, 1], [1, 1]]), 2);
  assert.equal(P.rank([[0, 0], [0, 0]]), 0);
  assert.equal(P.nullity([[1, -2], [-3, 6]]), 1);
  assert.deepEqual(P.kernelDir([[3, -3], [2, -2]]), [1, 1]);
  assert.deepEqual(P.kernelDir([[2, 3], [4, 6]]), [3, -2]); // guide §7.3: (3, −2) is in the kernel
  assert.deepEqual(P.imageDir([[3, -1], [-6, 2]]), [1, -2]);
  assert.equal(P.kernelDir([[2, 1], [1, 1]]), null);
  for (const A of [[[3, -3], [2, -2]], [[3, -1], [-6, 2]], [[2, -6], [-1, 3]], [[4, 6], [-2, -3]]]) closeVec(mv(A, P.kernelDir(A)), [0, 0]);
});

test("eigenvalues, eigenvectors and the stretch factor", () => {
  const ev = P.eigenvalues([[1, 3], [2, 2]]);
  close(ev[0], 4);
  close(ev[1], -1);
  assert.equal(P.eigenvalues([[0, -1], [1, 0]]), null); // no real eigenvalue
  const A = [[4, 2], [1, 3]];
  close(P.eigenvalues(A)[0], 5);
  assert.ok(P.keepsLine(A, [2, 1]));
  close(P.factor(A, [2, 1]), 5);
  assert.ok(!P.keepsLine(A, [1, 1]));
  assert.deepEqual(P.eigenvectorInt([[3, 1], [0, 2]], 3), [1, 0]);
  assert.deepEqual(P.eigenvectorInt([[5, 2], [2, 2]], 6), [2, 1]);
  const u = P.eigenvector([[5, 2], [2, 2]], 6);
  close(Math.hypot(u[0], u[1]), 1);
  assert.ok(P.isSymmetric([[5, 2], [2, 2]]));
  assert.ok(!P.isSymmetric([[1, 2], [0, 3]]));
  close(P.quadratic([[1, 3], [3, 1]], [1, -1]), -4);
});

test("guide §7.7 coupled springs worked answer: stiffness matrix, frequencies, shapes and motion", () => {
  const { K, modes } = P.springModes(3, [18, 6, 9]);
  assert.deepEqual(K, [[8, -2], [-2, 5]]);
  closeVec(modes.map((mode) => mode.lambda), [4, 9]);
  closeVec(modes.map((mode) => mode.omega), [2, 3]);
  closeVec(P.springRelease(modes[0], 0.02), [0.01, 0.02]);
  closeVec(P.springRelease(modes[1], 0.02), [0.02, -0.01]);
  close(modes[0].period, Math.PI);
  const motion = P.springMotion(modes, [0.01, 0.02]);
  closeVec(motion.position(Math.PI / 4), [0, 0]);
  closeVec(motion.position(Math.PI / 2), [-0.01, -0.02]);
});

test("lab springs: symmetric release keeps the middle spring at its rest length", () => {
  const { modes } = P.springModes(2, [6, 4, 6]);
  const motion = P.springMotion(modes, [0.02, 0.02]);
  for (const t of [0, 0.3, 0.8, 2]) close(P.springExtension(motion.position(t)), 0);
});

test("lab springs: a mixed release has both cosine terms and satisfies x″ = −Kx", () => {
  const { K, modes } = P.springModes(1, [25, 16, 1]);
  const motion = P.springMotion(modes, [0.03, 0]);
  closeVec(modes.map((mode) => mode.omega), [3, 7]);
  closeVec(motion.parts[0], [0.006, 0.012]);
  closeVec(motion.parts[1], [0.024, -0.012]);
  closeVec(motion.position(0), [0.03, 0]);
  closeVec(motion.position(Math.PI / 3), [0.006, -0.018]);
  const t = 0.4, dt = 1e-4, x = motion.position(t);
  const before = motion.position(t - dt), after = motion.position(t + dt);
  closeVec(x.map((v, i) => (before[i] - 2 * v + after[i]) / dt ** 2), mv(K, x).map((v) => -v), 1e-7);
});

test("projection, residual and the least-squares line", () => {
  closeVec(P.project([3, 4], [1, 0]), [3, 0]); // guide §7.8 recall check
  closeVec(P.project([3, 1], [1, 1]), [2, 2]);
  closeVec(P.residual([3, 1], [1, 1]), [1, -1]);
  const L = P.fitLine([[1, 2], [2, 3], [3, 7]]); // guide exam problem B: c = −1, m = 5/2
  close(L.c, -1);
  close(L.m, 2.5);
  const M = P.fitLine([[0, 1], [1, 3], [2, 2]]);
  close(M.c, 1.5);
  close(M.m, 0.5);
  const R = P.lineThrough([1, 2], [3, 7]);
  close(R.c, -0.5);
  close(R.m, 2.5);
});

test("text for the page", () => {
  assert.equal(P.num(-0.5), "\u22120.5");
  assert.equal(P.num(1 / 3), "0.33");
  assert.equal(P.num(-0), "0");
  assert.equal(P.vec([2, -1]), "(2, \u22121)");
  assert.equal(P.rows([[3, 1], [-2, 4]]), "rows (3, 1) and (\u22122, 4)");
  assert.equal(P.lineText({ c: -1, m: 2.5 }), "y = \u22121 + 2.5x");
  assert.equal(P.lineText({ c: 1, m: 1 }), "y = 1 + x");
  assert.equal(P.lineText({ c: 0, m: 0.5 }), "y = 0.5x");
  assert.equal(P.lineText({ c: 3, m: -2 }), "y = 3 \u2212 2x");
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
  const defs = [], errors = [];
  const document = new Proxy(fake(), { get: (t, p) => (p === "querySelectorAll" ? () => [] : t[p]) });
  const w = { document, getComputedStyle: fake(), requestAnimationFrame: () => {}, addEventListener: () => {}, ResizeObserver: fake(), console: { error: (m) => errors.push(m) }, Lab: { experiment: (d) => (defs.push(d), {}), tween: () => Promise.resolve(), reduce: true } };
  w.window = w;
  const ctx = vm.createContext(w);
  for (const s of ["js/maths/ch7-physics.js", "js/maths/ch7-lab.js"]) vm.runInContext(fs.readFileSync(path.join(ROOT, s), "utf8"), ctx);
  return { defs, errors };
}
const { defs, errors } = loadDefs();

// the words the prompts use for each map, as plain functions
const DO = {
  "doubles every x-coordinate": ([x, y]) => [2 * x, y],
  "doubles every y-coordinate": ([x, y]) => [x, 2 * y],
  "adds the y-coordinate to the x-coordinate": ([x, y]) => [x + y, y],
  "turns the plane a quarter turn counterclockwise": ([x, y]) => [-y, x],
  "reflects the plane across the x-axis": ([x, y]) => [x, -y],
  "swaps the two coordinates": ([x, y]) => [y, x],
  "flattens the plane onto the x-axis": ([x, y]) => [x, 0],
  "flattens the plane onto the y-axis": ([x, y]) => [0, y],
};
const STEP = {
  "double every x-coordinate": ([x, y]) => [2 * x, y],
  "halve every x-coordinate": ([x, y]) => [x / 2, y],
  "double every y-coordinate": ([x, y]) => [x, 2 * y],
  "halve every y-coordinate": ([x, y]) => [x, y / 2],
  "add the y-coordinate to x": ([x, y]) => [x + y, y],
  "subtract the y-coordinate from x": ([x, y]) => [x - y, y],
  "turn a quarter turn counterclockwise": ([x, y]) => [-y, x],
  "turn a quarter turn clockwise": ([x, y]) => [y, -x],
  "reflect across the x-axis": ([x, y]) => [x, -y],
  "swap the two coordinates": ([x, y]) => [y, x],
};
const word = (prompt, who) => { const m = new RegExp("(?:^|\\. )" + who + " ((?:doubles|adds|turns|reflects|swaps|flattens)[^.,]*)").exec(prompt); assert.ok(m, prompt); assert.ok(DO[m[1]], "unknown map: " + m[1]); return DO[m[1]]; };
const step = (text) => { const k = text.toLowerCase(); assert.ok(STEP[k], "unknown step: " + k); return STEP[k]; };

function springTruth(c, kind, only) {
  const [m, k1, k2, k3] = /m = ([\d.]+) kg.* are \(([\d.]+), ([\d.]+), ([\d.]+)\) N\/m/.exec(c.prompt).slice(1).map(Number);
  const K = [[(k1 + k2) / m, -k2 / m], [-k2 / m, (k2 + k3) / m]];
  const x = pairs(c.prompt)[0]?.map((v) => v / 100);
  const along = (v, w) => Math.abs(v[0] * w[1] - v[1] * w[0]) < 1e-9;
  assert.equal(c.scene.m, m);
  assert.deepEqual(Array.from(c.scene.k), [k1, k2, k3]);
  if (x) closeVec(c.scene.x, x);
  if (kind === "middle") {
    const holds = x[0] === x[1] && same(mv(K, x), [k1 * x[0] / m, k1 * x[1] / m]);
    return only((label) => label === (holds ? "Keeps its rest length" : "Stretches and squashes"));
  }
  if (kind === "frequency") {
    const w = mv(K, x);
    assert.ok(along(w, x));
    const lambda = w[0] / x[0];
    assert.deepEqual(Array.from(c.options, ([label]) => label.match(/[\d.]+/)[0]).sort(),
      [fmt(lambda), fmt(Math.sqrt(lambda)), fmt(Math.sqrt(k1 / m))].sort());
    return only((label) => label.match(/[\d.]+/)[0] === fmt(Math.sqrt(lambda)));
  }
  if (kind === "shape") {
    const answer = only((label) => {
      const [v] = pairs(label);
      return along(mv(K, v), v);
    });
    closeVec(c.scene.x, pairs(answer)[0].map((v) => v / 100));
    return answer;
  }
  assert.equal(kind, "mixed");
  assert.ok(!along(mv(K, x), x), "both modes are needed");
  assert.match(c.why, x[0] > x[1] ? /pushes it/ : /pulls it/);
  const omegas = roots(K).reverse().map((lambda) => fmt(Math.sqrt(lambda)));
  return only((label) => (label.match(/[\d.]+/g) || []).join(",") === omegas.join(","));
}

// For each kind of challenge: recompute every option from the numbers in the prompt and return the one correct label
function truth(c) {
  const kind = c.id.replace(/^gen-/, "").replace(/^[a-z]+-/, "");
  const q = pairs(c.prompt), labels = c.options.map((o) => o[0]);
  const A = q.length >= 2 ? [q[0], q[1]] : null;
  const only = (test) => { const good = labels.filter(test); assert.equal(good.length, 1, c.id + ": " + good.length + " options pass the independent check: " + labels); return good[0]; };
  if (c.id.includes("springs-")) return springTruth(c, kind, only);
  switch (kind) {
    case "cols": { // q: (1,0), T(e1), (0,1), T(e2)
      const [a, b] = [q[1], q[3]];
      return only((l) => { const M = rowsOf(l); return same(mv(M, [1, 0]), a) && same(mv(M, [0, 1]), b); });
    }
    case "apply": return only((l) => same(pairs(l)[0], mv(A, q[2])));
    case "scale": { // q: T(e1), T(e2), x   (T(e₁) is written without a pair)
      const [t1, t2, x] = q;
      return only((l) => same(pairs(l)[0], [x[0] * t1[0] + x[1] * t2[0], x[0] * t1[1] + x[1] * t2[1]]));
    }
    case "subtract": { // q: (1,0), T(1,0), (1,1), T(1,1), (0,1)
      const t10 = q[1], t11 = q[3];
      return only((l) => same(pairs(l)[0], [t11[0] - t10[0], t11[1] - t10[1]]));
    }
    case "vector": return only((l) => same(mv(A, pairs(l)[0]), [0, 0]));
    case "rank": {
      const r = det2(A) !== 0 ? 2 : A.flat().every((v) => v === 0) ? 0 : 1;
      return only((l) => { const m = /rank (\d), nullity (\d)/.exec(l); return Number(m[1]) === r && Number(m[2]) === 2 - r; });
    }
    case "fibre": {
      assert.ok(same(mv(A, q[2]), q[3]), "A x must give the output printed");
      const many = det2(A) === 0;
      return only((l) => (many ? l.startsWith("a whole line") : l.startsWith("exactly one")));
    }
    case "zerocol": {
      assert.equal(det2(A), 0);
      assert.ok(A[0][0] !== 0 || A[1][0] !== 0);
      assert.ok(A[0][1] !== 0 || A[1][1] !== 0);
      return only((l) => (l.includes("only") ? false : same(mv(A, pairs(l)[0]), [0, 0])));
    }
    case "order": {
      const T = word(c.prompt, "T"), S = word(c.prompt, "S");
      return only((l) => same(pairs(l)[0], S(T(q[0]))));
    }
    case "inverse": {
      const T = word(c.prompt, "T"), S = word(c.prompt, "S");
      return only((l) => { const [first, second] = l.split(", then "); const f = step(first), s2 = step(second); return [[1, 0], [0, 1], [2, 3]].every((p) => same(s2(f(S(T(p)))), p)); });
    }
    case "orth": {
      const Q = [q[0], q[1]];
      close(Q[0][0] * Q[0][0] + Q[1][0] * Q[1][0], 1);
      return only((l) => isId(mm(rowsOf(l), Q)) && isId(mm(Q, rowsOf(l))));
    }
    case "collapse": {
      const T = word(c.prompt, "T"), S = word(c.prompt, "S"), comp = (p) => S(T(p));
      // the prompt prints T's matrix; check it agrees with the words
      assert.ok(same(T([1, 0]), mv(A, [1, 0])) && same(T([0, 1]), mv(A, [0, 1])), c.prompt);
      return only((l) => {
        if (!l.startsWith("No:")) return false;
        const [k, k2] = pairs(l);
        assert.ok(!same(k, [0, 0]) && same(k2, [2 * k[0], 2 * k[1]]));
        return same(comp(k), comp(k2)); // two different inputs, one output
      });
    }
    case "which": return only((l) => { const v = pairs(l)[0], w = mv(A, v); return Math.abs(w[0] * v[1] - w[1] * v[0]) < 1e-9; });
    case "ratio": {
      const [v, M1, M2] = q, M = [M1, M2], w = mv(M, v), lam = dot2(w, v) / dot2(v, v);
      assert.ok(same(w, [lam * v[0], lam * v[1]]), "v must be an eigenvector");
      return only((l) => Math.abs(Number(unminus(l)) - lam) < 1e-9);
    }
    case "none": {
      const a = q[0][0], b = q[1][0];
      assert.equal(q[0][1], -b);
      assert.equal(q[1][1], a);
      assert.ok(roots(A) === null && b !== 0);
      return only((l) => l === "none");
    }
    case "values": {
      const r = roots(A);
      return only((l) => { const m = unminus(l).match(/^(-?[\d.]+) and (-?[\d.]+)$/); return m && Math.abs(Number(m[1]) - r[0]) < 1e-9 && Math.abs(Number(m[2]) - r[1]) < 1e-9; });
    }
    case "axis": {
      const r = roots(A), big = Math.abs(r[0]) > Math.abs(r[1]) ? r[0] : r[1];
      assert.notEqual(Math.abs(r[0]), Math.abs(r[1]));
      return only((l) => { const v = pairs(l)[0], w = mv(A, v); return Math.abs(w[0] - big * v[0]) < 1e-9 && Math.abs(w[1] - big * v[1]) < 1e-9; });
    }
    case "angle": {
      const [M1, M2, e1, e2] = q, M = [M1, M2];
      for (const v of [e1, e2]) { const w = mv(M, v); assert.ok(Math.abs(w[0] * v[1] - w[1] * v[0]) < 1e-9, "eigenvector"); }
      assert.notEqual(M[0][1], M[1][0]); // not symmetric
      const deg = (Math.acos(dot2(e1, e2) / Math.hypot(...e1) / Math.hypot(...e2)) * 180) / Math.PI;
      return only((l) => Math.abs(Number(unminus(l).replace("\u00b0", "")) - deg) < 0.01);
    }
    case "qdqt": {
      const m = /entries (-?\d+) and (-?\d+)/.exec(unminus(c.prompt)), l1 = Number(m[1]), l2 = Number(m[2]), s = 1 / Math.sqrt(5);
      const u = [s, 2 * s], w = [-2 * s, s];
      const T = [[l1 * u[0] * u[0] + l2 * w[0] * w[0], l1 * u[0] * u[1] + l2 * w[0] * w[1]], [l1 * u[1] * u[0] + l2 * w[1] * w[0], l1 * u[1] * u[1] + l2 * w[1] * w[1]]];
      return only((l) => { const M = rowsOf(l); return same(M[0], T[0]) && same(M[1], T[1]); });
    }
    case "definite": {
      assert.equal(A[0][1], A[1][0]);
      const r = roots(A), pd = r[1] > 0;
      return only((l) => {
        if (l.startsWith("Yes")) return pd;
        const v = pairs(l)[0], val = mv(A, v), qv = dot2(v, val);
        assert.ok(Math.abs(qv - Number(unminus(l).match(/= (-?[\d.]+)$/)[1])) < 1e-9, "the printed q value is wrong: " + l);
        return !pd && qv <= 0;
      });
    }
    case "proj": {
      const [b, u] = q, k = dot2(b, u) / dot2(u, u), p = [k * u[0], k * u[1]];
      assert.ok(Math.abs(dot2([b[0] - p[0], b[1] - p[1]], u)) < 1e-9);
      return only((l) => same(pairs(l)[0], p));
    }
    case "fit": {
      const pts = q.slice(0, 3), n = 3, sx = pts.reduce((a, p) => a + p[0], 0), sy = pts.reduce((a, p) => a + p[1], 0), sxx = pts.reduce((a, p) => a + p[0] * p[0], 0), sxy = pts.reduce((a, p) => a + p[0] * p[1], 0);
      // normal equations [n sx; sx sxx] [c m]ᵀ = [sy sxy]ᵀ, solved by Cramer's rule
      const d = n * sxx - sx * sx, cc = (sy * sxx - sx * sxy) / d, mm_ = (n * sxy - sx * sy) / d;
      return only((l) => { const e = unminus(l).replace(/^y = /, "").replace(/ /g, "").replace(/(\d)x/g, "$1*x"); const f = new Function("x", "return " + e); return Math.abs(f(0) - cc) < 1e-9 && Math.abs(f(1) - (cc + mm_)) < 1e-9; });
    }
    case "unique": {
      const [u1, u2, b, p] = q;
      assert.ok(same(u1, u2));
      const k = dot2(b, u1) / dot2(u1, u1);
      assert.ok(same(p, [k * u1[0], k * u1[1]]));
      return only((l) => l.startsWith("infinitely many") && Math.abs(Number(unminus(l).match(/c \+ m = (-?[\d.]+)/)[1]) - k) < 1e-9);
    }
    case "sum": {
      const pts = q.slice(0, 3);
      const n = 3, sx = pts.reduce((a, p) => a + p[0], 0), sy = pts.reduce((a, p) => a + p[1], 0), sxx = pts.reduce((a, p) => a + p[0] * p[0], 0), sxy = pts.reduce((a, p) => a + p[0] * p[1], 0);
      const d = n * sxx - sx * sx, cc = (sy * sxx - sx * sxy) / d, mm_ = (n * sxy - sx * sy) / d;
      const gaps = pts.map((p) => p[1] - (cc + mm_ * p[0])), total = gaps[0] + gaps[1] + gaps[2];
      return only((l) => Math.abs(Number(unminus(l)) - total) < 1e-9);
    }
    default: assert.fail("no independent check for challenge " + c.id);
  }
}

const FIXED = {
  "matrix-cols": "rows (3, 1) and (\u22122, 4)", "matrix-apply": "(4, 6)", "matrix-scale": "(\u22121, 5)", "matrix-subtract": "(2, 3)",
  "kernel-vector": "(1, 1)", "kernel-rank": "rank 1, nullity 1", "kernel-fibre": "a whole line of inputs", "kernel-zerocol": "The kernel is the line through (3, 1)",
  "compose-order": "(\u22121, 2)", "compose-inverse": "Turn a quarter turn clockwise, then halve every x-coordinate", "compose-orth": "rows (0.6, 0.8) and (\u22120.8, 0.6)", "compose-collapse": "No: inputs such as (0, 1) and (0, 2) land on the same output",
  "eigen-which": "(1, 0)", "eigen-ratio": "2", "eigen-none": "none", "eigen-values": "4 and \u22121",
  "symmetric-axis": "Along (2, 1)", "symmetric-angle": "45\u00b0", "symmetric-qdqt": "rows (3, 2) and (2, 6)", "symmetric-definite": "No: q(1, \u22121) = \u22124",
  "springs-middle": "Keeps its rest length", "springs-frequency": "6 rad/s", "springs-shape": "(2, 3)", "springs-mixed": "3 and 7 rad/s",
  "least-proj": "(2, 2)", "least-fit": "y = \u22121 + 2.5x", "least-unique": "infinitely many: every pair with c + m = 2", "least-sum": "0",
};

test("the lab has seven experiments of four fixed challenges each, in the guide's order", () => {
  assert.deepEqual(errors, []);
  assert.deepEqual(defs.map((d) => d.id), ["matrix", "kernel", "compose", "eigen", "symmetric", "springs", "least"]);
  defs.forEach((d) => assert.equal(d.challenges.length, 4, d.id));
});

test("every fixed challenge is keyed to the independently computed answer, and only that option passes", () => {
  const all = defs.flatMap((d) => d.challenges);
  assert.deepEqual(all.map((c) => c.id).sort(), Object.keys(FIXED).sort());
  for (const c of all) {
    assert.equal(c.answer, FIXED[c.id], c.id);
    assert.equal(truth(c), c.answer, c.id);
  }
});

test("fixed challenges: hand-ordered answers, distinct misconceptions, every guess can be drawn", () => {
  const all = defs.flatMap((d) => d.challenges);
  const first = all.filter((c) => c.options[0][0] === c.answer).length;
  assert.ok(first <= all.length / 3, "option 1 is right in " + first + " of " + all.length);
  for (const d of defs) {
    const spots = d.challenges.map((c) => c.options.findIndex((o) => o[0] === c.answer));
    assert.ok(new Set(spots).size >= 2, d.id + " has its answer always in the same place: " + spots);
    assert.equal(new Set(d.challenges.map((c) => c.short)).size, 4, d.id + " repeats a misconception");
    assert.equal(new Set(d.challenges.map((c) => c.prompt)).size, 4, d.id + " repeats a prompt");
    for (const c of d.challenges) {
      assert.equal(typeof c.stage, "function", c.id);
      assert.equal(typeof c.preview, "function", c.id);
      assert.ok(c.why.length > 80, c.id);
      assert.ok(c.optionData.every((o) => o.g), c.id + ": an option has no drawn guess");
      assert.ok(c.options.length >= 2 && c.options.length <= 4, c.id);
      assert.equal(new Set(c.options.map((o) => o[0])).size, c.options.length, c.id);
    }
  }
});

test("prompts do not give the answer away", () => {
  for (const d of defs) for (const c of d.challenges) {
    assert.ok(!c.prompt.includes(c.answer) || c.answer.length < 3 || c.id === "kernel-fibre", c.id + " prompt contains its answer");
    assert.ok(!/is the answer|the correct|obviously|trivially/i.test(c.prompt), c.id);
  }
});

test("generated challenges recompute their answers from the numbers they print", () => {
  for (const d of defs) {
    assert.equal(typeof d.generate, "function", d.id);
    const kinds = new Set(), prompts = new Set();
    for (let n = 0; n < 300; n++) {
      const c = d.generate();
      assert.ok(c.id.startsWith("gen-" + d.id + "-"), c.id);
      assert.ok(c.options.length >= 2 && c.options.length <= 4, c.prompt);
      assert.equal(new Set(c.options.map((o) => o[0])).size, c.options.length, c.prompt);
      assert.equal(c.options.filter((o) => o[0] === c.answer).length, 1, c.prompt);
      assert.equal(truth(c), c.answer, c.prompt);
      assert.ok(c.why.length > 60 && !/NaN|undefined|Infinity/.test(c.why + c.prompt + c.options.join()), c.prompt);
      kinds.add(c.id);
      prompts.add(c.prompt);
    }
    assert.ok(kinds.size >= 4, d.id + " generates only " + [...kinds]);
    assert.ok(prompts.size >= 20, d.id + " repeats its numbers: " + prompts.size + " different prompts in 300");
  }
});

test("generated answers are spread over the positions", () => {
  for (const d of defs) {
    const spots = [0, 0, 0];
    for (let n = 0; n < 300; n++) { const c = d.generate(); spots[c.options.findIndex((o) => o[0] === c.answer)]++; }
    assert.ok(spots.every((s) => s > 20 || s === 0), d.id + " answer positions " + spots);
    assert.ok(spots.filter((s) => s > 0).length >= 2, d.id + " " + spots);
  }
});

test("every challenge names its rule with the guide's own words and a card that exists", () => {
  const guide = fs.readFileSync(path.join(ROOT, "maths/ch7-linear-maps.html"), "utf8");
  const cards = {};
  for (const m of guide.matchAll(/<div class="eq" id="(rule-[^"]+)"><strong>([^<]+)<\/strong>/g)) cards[m[2]] = m[1];
  const run = [];
  for (const d of defs) {
    for (let n = 0; n < 60; n++) run.push(d.generate());
    run.push(...d.challenges);
  }
  for (const c of run) {
    assert.ok(c.rule && c.rule.options.length >= 2 && c.rule.options.length <= 4, c.id);
    assert.equal(c.rule.options.filter((o) => o === c.rule.answer).length, 1, c.id);
    for (const o of c.rule.options) assert.ok(cards[o], c.id + ": \u201c" + o + "\u201d is not a rule card in the guide");
    assert.equal(c.rule.href, "#" + cards[c.rule.answer], c.id);
  }
  for (const d of defs) assert.ok(new Set(d.challenges.map((c) => c.rule.options.indexOf(c.rule.answer))).size >= 2, d.id + " rule answer always in the same place");
});

test("the guide links every section to its experiment, and the lab links back", () => {
  const guide = fs.readFileSync(path.join(ROOT, "maths/ch7-linear-maps.html"), "utf8");
  const lab = fs.readFileSync(path.join(ROOT, "maths/ch7-linear-maps-lab.html"), "utf8");
  const section = (id) => guide.slice(guide.indexOf('<section id="' + id + '"'), guide.indexOf("</section>", guide.indexOf('<section id="' + id + '"')));
  const want = { "sec-71": "matrix", "sec-72": "kernel", "sec-73": "compose", "sec-75": "eigen", "sec-77": "symmetric", "sec-78": "least" };
  for (const [sec, id] of Object.entries(want)) assert.ok(section(sec).includes("ch7-linear-maps-lab.html#exp-" + id), sec + " -> " + id);
  assert.ok(section("sec-77").includes("ch7-linear-maps-lab.html#exp-springs"));
  for (const d of defs) {
    const exp = lab.slice(lab.indexOf('id="exp-' + d.id + '"'), lab.indexOf("</section>", lab.indexOf('id="exp-' + d.id + '"')));
    assert.match(exp, /You need: <a href="ch7-linear-maps\.html#sec-7\d">/, d.id);
    assert.match(exp, /Step 1:/, d.id);
    assert.equal((exp.match(/<canvas/g) || []).length, 1, d.id);
    assert.equal((exp.match(/class="challenge"/g) || []).length, 1, d.id);
  }
  assert.match(lab, /data-key="maths1-ch7"/);
  assert.match(lab, /data-skills="20"/);
  assert.ok(!/<style/.test(lab), "no inline style in the lab page");
});

test("the lab stylesheet scopes the chapter's rules and keeps its braces balanced", () => {
  const css = fs.readFileSync(path.join(ROOT, "css/lab.css"), "utf8");
  assert.equal((css.match(/\{/g) || []).length, (css.match(/\}/g) || []).length, "css/lab.css braces");
  for (const block of css.split("}").filter((b) => b.includes("maths1-ch7"))) assert.ok(/body\[data-key="maths1-ch7"\]/.test(block));
});
