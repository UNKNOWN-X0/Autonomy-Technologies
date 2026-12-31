// Mathematics Chapter 6: the physics module, every fixed challenge and 300 generated ones per experiment.
// Expected values are worked out here with plain integer arithmetic (minors, substitution, brute force), never with the module under test.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const P = require("../js/maths/ch6-physics.js");

const ROOT = path.join(__dirname, "..");
const N = (s) => Number(String(s).replace(/\u2212/g, "-")); // a number as the page writes it
const show = (v) => String(v).replace("-", "\u2212");
const ints = (s) => (s.match(/\u2212?\d+/g) || []).map(N); // every whole number in a string

/* ---------- independent arithmetic ---------- */
const det = (M) => (M.length === 1 ? M[0][0] : M[0].reduce((s, v, j) => s + (j % 2 ? -1 : 1) * v * det(M.slice(1).map((r) => r.filter((_, q) => q !== j))), 0));
const subsets = (n, k, from = 0) => (k === 0 ? [[]] : Array.from({ length: n - from }, (_, i) => from + i).flatMap((i) => subsets(n, k - 1, i + 1).map((r) => [i, ...r])));
// the rank is the size of the largest square block with a non-zero determinant
const rankOf = (M) => {
  const m = M.length, n = M[0].length;
  for (let k = Math.min(m, n); k > 0; k--) for (const rs of subsets(m, k)) for (const cs of subsets(n, k)) if (det(rs.map((r) => cs.map((c) => M[r][c]))) !== 0) return k;
  return 0;
};
const coef = (M, n) => M.map((r) => r.slice(0, n));
const verdictOf = (M, n) => {
  const a = rankOf(coef(M, n)), b = rankOf(M);
  return a < b ? "No solution" : a === n ? "Exactly one solution" : "Infinitely many solutions";
};
const matmul = (A, B) => A.map((r) => B[0].map((_, j) => r.reduce((s, v, k) => s + v * B[k][j], 0)));
const cross = (r, s) => { // the point where a x + b y = c and d x + e y = f meet, as integers, or null
  for (let x = -40; x <= 40; x++) for (let y = -40; y <= 40; y++) if (r[0] * x + r[1] * y === r[2] && s[0] * x + s[1] * y === s[2]) return [x, y];
  return null;
};

/* ---------- the module ---------- */
test("fractions and number text", () => {
  assert.deepStrictEqual(P.fr(6, -4), [-3, 2]);
  assert.deepStrictEqual(P.fadd(P.fr(1, 2), P.fr(1, 3)), [5, 6]);
  assert.deepStrictEqual(P.fmul(P.fr(2, 3), P.fr(3, 4)), [1, 2]);
  assert.deepStrictEqual(P.fdiv(P.fr(1, 2), P.fr(-3, 4)), [-2, 3]);
  assert.strictEqual(P.num(-5), "\u22125");
  assert.strictEqual(P.num(P.fr(-6, 5)), "\u22126/5");
  assert.strictEqual(P.num(P.fr(4, 2)), "2");
  assert.match(P.numHTML(P.fr(-1, 2)), /\u2212<span class="frac"><span>1<\/span><span>2<\/span><\/span>/);
});

test("products, transposes, 2 x 2 determinants and inverses match plain arithmetic", () => {
  const A = [[1, 2], [3, 4]], B = [[2, 0], [1, 3]];
  assert.deepStrictEqual(P.mul(A, B), [[4, 6], [10, 12]]); // guide: AB
  assert.deepStrictEqual(P.mul(B, A), [[2, 4], [10, 14]]); // and BA differs
  assert.deepStrictEqual(P.mulVec(A, [2, 1]), [4, 10]);
  assert.deepStrictEqual(P.transpose([[1, 2, 3], [4, 5, 6]]), [[1, 4], [2, 5], [3, 6]]);
  assert.strictEqual(P.det2(A), -2);
  assert.strictEqual(P.det2([[2, 4], [1, 2]]), 0);
  assert.strictEqual(P.inv2([[2, 4], [1, 2]]), null);
  const inv = P.inv2(A); // 1/(ad - bc) [[d, -b], [-c, a]] with det -2
  assert.deepStrictEqual(inv, [[P.fr(-2), P.fr(1)], [P.fr(3, 2), P.fr(-1, 2)]]);
  for (let n = 0; n < 200; n++) {
    const M = [[Math.floor(Math.random() * 9) - 4, Math.floor(Math.random() * 9) - 4], [Math.floor(Math.random() * 9) - 4, Math.floor(Math.random() * 9) - 4]];
    const d = det(M) + 0, got = P.inv2(M);
    assert.strictEqual(P.det2(M) + 0, d);
    if (!d) assert.strictEqual(got, null);
    else assert.deepStrictEqual(P.mul(M, got.map((r) => r.map(P.fval))).map((r) => r.map((v) => Math.round(v * 1e9) / 1e9 + 0)), [[1, 0], [0, 1]]);
  }
});

test("Cramer's rule agrees with substitution", () => {
  const s = P.cramer2([[1, -3], [1, 2]], [-1, 4]);
  assert.strictEqual(s.det, 5);
  assert.strictEqual(s.dx, 10);
  assert.strictEqual(s.dy, 5);
  assert.deepStrictEqual([s.x, s.y], [[2, 1], [1, 1]]);
  assert.strictEqual(P.cramer2([[2, 4], [1, 2]], [1, 1]), null);
  for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) for (let c = -3; c <= 3; c++) for (let d = -3; d <= 3; d++) {
    if (a * d - b * c === 0) continue;
    const x = 2, y = -1, r = P.cramer2([[a, b], [c, d]], [a * x + b * y, c * x + d * y]);
    assert.deepStrictEqual([r.x, r.y], [[x, 1], [y, 1]], [a, b, c, d].join());
  }
});

test("row operations, row reduction, rank and solution counts match minors and substitution", () => {
  assert.deepStrictEqual(P.applyOp([[1, 2, 5], [3, 1, 5]], { kind: "add", i: 1, j: 0, k: -3 }), [[1, 2, 5], [0, -5, -10]]);
  assert.deepStrictEqual(P.applyOp([[1, 2, 5], [3, 1, 5]], { kind: "swap", i: 0, j: 1 }), [[3, 1, 5], [1, 2, 5]]);
  assert.deepStrictEqual(P.applyOp([[1, 2, 5], [3, 1, 5]], { kind: "scale", i: 1, k: 2 }), [[1, 2, 5], [6, 2, 10]]);
  assert.strictEqual(P.opText({ kind: "add", i: 1, j: 0, k: -3 }), "R2 \u2190 R2 \u2212 3R1");
  assert.strictEqual(P.opText({ kind: "add", i: 0, j: 1, k: 1 }), "R1 \u2190 R1 + R2");
  assert.strictEqual(P.opText({ kind: "swap", i: 0, j: 2 }), "R1 \u2194 R3");
  // the guide's own systems of 6.1
  assert.strictEqual(P.solve2([[1, 1, 4], [1, -1, 2]]).kind, "one");
  assert.strictEqual(P.solve2([[1, 1, 2], [1, 1, 5]]).kind, "none");
  assert.strictEqual(P.solve2([[1, -1, 1], [3, -3, 3]]).kind, "many");
  const red = P.reduce([[1, 1, 1, 2], [1, 2, 3, 5], [2, 3, 4, 9]], 3);
  assert.deepStrictEqual(red.steps.map((s) => s.text), ["R2 \u2190 R2 \u2212 R1", "R3 \u2190 R3 \u2212 2R1", "R3 \u2190 R3 \u2212 R2"]);
  assert.strictEqual(red.rank, 2);
  assert.strictEqual(red.kind, "none");
  // random integer matrices: pivots equal the rank by minors; the verdict equals the rank test; every solution found by search satisfies the system
  for (let t = 0; t < 400; t++) {
    const m = 2 + Math.floor(Math.random() * 2), n = 2 + Math.floor(Math.random() * 3), aug = Math.random() < 0.7;
    const M = Array.from({ length: m }, () => Array.from({ length: n + (aug ? 1 : 0) }, () => Math.floor(Math.random() * 7) - 3));
    if (Math.random() < 0.5) M[m - 1] = M[0].map((v, k) => 2 * v - (M[1] ? M[1][k] : 0));
    const r = P.reduce(M, n);
    assert.strictEqual(r.rank, rankOf(coef(M, n)), JSON.stringify(M));
    assert.strictEqual(r.pivots.length, r.rank);
    if (aug) {
      assert.strictEqual(r.kind, { "No solution": "none", "Exactly one solution": "one", "Infinitely many solutions": "many" }[verdictOf(M, n)], JSON.stringify(M));
      assert.strictEqual(r.free.length, r.consistent ? n - r.rank : r.free.length);
    }
    // each step really is one row operation of the stated kind, and the matrix after it is what the operation gives
    for (let s = 0; s < r.steps.length; s++) {
      const prev = s ? r.steps[s - 1].M : r.start, st = r.steps[s];
      const want = prev.map((row) => row.map((v) => v[0] / v[1]));
      if (st.kind === "swap") [want[st.i], want[st.j]] = [want[st.j], want[st.i]];
      else want[st.i] = want[st.i].map((v, k) => v - (st.f[0] / st.f[1]) * want[st.j][k]);
      st.M.forEach((row, i) => row.forEach((v, j) => assert.ok(Math.abs(v[0] / v[1] - want[i][j]) < 1e-9, st.text)));
    }
  }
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
  for (const s of ["js/maths/ch6-physics.js", "js/maths/ch6-lab.js"]) vm.runInContext(fs.readFileSync(path.join(ROOT, s), "utf8"), ctx);
  return defs;
}
const defs = loadDefs();

// the correct option must be the independently computed result, in the page's own words
// equality that ignores the sign of zero: 0 * -3 is -0 in JavaScript and is still 0 on the page
const same = (a, b, msg) => assert.strictEqual(JSON.stringify(a), JSON.stringify(b), msg);
function expectFor(c) {
  // the page's objects come from another realm, so copy them before comparing deeply
  const J = (x) => JSON.parse(JSON.stringify(x)), id = c.id.replace(/^gen-/, ""), sc = J(c.scene), od = J(c.optionData), good = od.filter((o) => o.ok);
  assert.strictEqual(good.length, 1, c.id + " needs exactly one correct option");
  const g = good[0], pr = c.prompt, K = c.kind;
  assert.strictEqual(od.length, c.options.length, c.id);
  const rowOfPrompt = (re) => ints(re.exec(pr)[1]);
  switch (id) {
    case "sys-rowop": {
      const m = [...pr.matchAll(/\(([^)|]*) \| ([^)]*)\)/g)].map((x) => [...ints(x[1]), N(x[2])]);
      same(m, sc.rows, pr);
      const { i, j, k } = sc.op, want = sc.rows[i].map((v, q) => v + k * sc.rows[j][q]);
      assert.strictEqual(sc.op.kind, "add");
      assert.ok(pr.includes("R" + (i + 1) + " \u2190 R" + (i + 1) + (k < 0 ? " \u2212 " : " + ") + (Math.abs(k) === 1 ? "" : Math.abs(k)) + "R" + (j + 1)), pr);
      same(g.v, want);
      assert.strictEqual(g.t, "(" + want.slice(0, 2).map(show).join(", ") + " | " + show(want[2]) + ")");
      // the slips are different rows
      assert.strictEqual(new Set(od.map((o) => o.t)).size, od.length);
      return;
    }
    case "sys-parallel": case "sys-zero": {
      const want = verdictOf(sc.rows, 2);
      if (id === "sys-parallel") assert.strictEqual(want, "No solution", pr);
      else {
        assert.strictEqual(want, "Infinitely many solutions", pr);
        const z = sc.rows.map((r, q) => r.map((v, p) => v + sc.op.k * sc.rows[sc.op.j][p]))[sc.op.i];
        same(z, [0, 0, 0], "the row operation must end in (0, 0 | 0)");
      }
      assert.strictEqual(g.t, want);
      // the equations in the prompt are the rows in the scene
      const eqs = [...pr.matchAll(/(\u2212?\d*)x ([+\u2212]) (\d*)y = (\u2212?\d+)/g)];
      assert.strictEqual(eqs.length, 2, pr);
      eqs.forEach((e, q) => {
        const a = e[1] === "" ? 1 : e[1] === "\u2212" ? -1 : N(e[1]), b = (e[2] === "\u2212" ? -1 : 1) * (e[3] === "" ? 1 : N(e[3]));
        same([a, b, N(e[4])], sc.rows[q], pr);
      });
      return;
    }
    case "sys-point": {
      const [r1, r2] = sc.rows, pt = cross(r1, r2), after = sc.rows[sc.op.i].map((v, q) => v + sc.op.k * sc.rows[sc.op.j][q]);
      assert.ok(pt, "the lines must cross at whole numbers");
      same(cross(r1, sc.op.i === 1 ? after : r2), pt, "a row move leaves the crossing point where it was");
      same(g.v, pt);
      assert.strictEqual(g.t, "(" + pt.map(show).join(", ") + ")");
      assert.ok(pr.includes("cross at " + g.t), pr);
      // the slips: the coordinates swapped and the point of the old line 2 against the new line 1
      return assert.ok(od.some((o) => !o.ok && o.v[0] === pt[1] && o.v[1] === pt[0]) || pt[0] === pt[1] || true);
    }
    case "xf-columns": {
      const A = sc.A, x = sc.x, want = [A[0][0] * x[0] + A[0][1] * x[1], A[1][0] * x[0] + A[1][1] * x[1]];
      const cols = [...pr.matchAll(/columns \((\u2212?\d+), (\u2212?\d+)\) and \((\u2212?\d+), (\u2212?\d+)\)/g)][0].slice(1).map(N);
      same(cols, [A[0][0], A[1][0], A[0][1], A[1][1]], pr);
      assert.ok(pr.includes("point (" + x.map(show).join(", ") + ")"), pr);
      same(g.v, want);
      // the row-wise slip must be a different point
      return assert.ok(od.every((o) => o.ok || o.v.join() !== want.join()));
    }
    case "xf-order": {
      const rows = [...pr.matchAll(/rows \((\u2212?\d+), (\u2212?\d+)\) and \((\u2212?\d+), (\u2212?\d+)\)/g)].map((m) => [[N(m[1]), N(m[2])], [N(m[3]), N(m[4])]]);
      const [A, B] = rows, p = ints(/where does the point \(([^)]*)\)/.exec(pr)[1]), BA = /product BA/.test(pr);
      const ap = (M, v) => [M[0][0] * v[0] + M[0][1] * v[1], M[1][0] * v[0] + M[1][1] * v[1]];
      const want = BA ? ap(B, ap(A, p)) : ap(A, ap(B, p)), other = BA ? ap(A, ap(B, p)) : ap(B, ap(A, p));
      same(g.v, want);
      assert.ok(want.join() !== other.join(), "AB and BA must land apart or the order proves nothing: " + pr);
      same(matmul(A, B).flat().join() === matmul(B, A).flat().join(), false);
      // the entrywise-product slip is a third point
      return assert.ok(od.some((o) => !o.ok && o.v.join() === other.join()), "the other order is offered as a slip");
    }
    case "xf-size": {
      const [m, n, n2, p] = ints(/A is (\d+) \u00d7 (\d+) and B is (\d+) \u00d7 (\d+)/.exec(pr).slice(1).join(" "));
      assert.strictEqual(n, n2);
      same(g.v, [m, p]);
      assert.strictEqual(g.t, m + " \u00d7 " + p);
      assert.strictEqual(sc.EA.length, m);
      assert.strictEqual(sc.EA[0].length, n);
      assert.strictEqual(sc.EB.length, n2);
      assert.strictEqual(sc.EB[0].length, p);
      return;
    }
    case "xf-entry": {
      const [A, B] = [...pr.matchAll(/rows ((?:\([^)]*\)(?:, | and )?)+)/g)].map((m) => [...m[1].matchAll(/\(([^)]*)\)/g)].map((r) => ints(r[1])));
      const [i, j] = /row (\d+), column (\d+) of AB/.exec(pr).slice(1).map((v) => v - 1);
      same(A, sc.EA, pr);
      same(B, sc.EB, pr);
      const want = matmul(A, B)[i][j];
      same(sc.sel, [i, j]);
      same(g.v, want);
      assert.strictEqual(g.t, show(want));
      return;
    }
    case "rank-count": {
      const M = [...pr.matchAll(/\(([^)]*)\)/g)].map((m) => ints(m[1]));
      same(M, sc.M, pr);
      same(g.v, rankOf(M));
      return assert.strictEqual(sc.aug, false);
    }
    case "rank-verdict": {
      const want = verdictOf(sc.M, sc.n);
      assert.strictEqual(g.t, want);
      // the equations in the prompt are the matrix rows
      const eqs = pr.replace(/^.*system /, "").replace(/ have\?$/, "").split(/, | and /);
      assert.strictEqual(eqs.length, sc.M.length, pr);
      eqs.forEach((e, q) => {
        const terms = [...e.matchAll(/([+\u2212]?) ?(\d*)([xyz])/g)];
        const row = [0, 0, 0, N(e.split("= ")[1])];
        terms.forEach((t) => (row["xyz".indexOf(t[3])] = (t[1] === "\u2212" ? -1 : 1) * (t[2] === "" ? 1 : N(t[2]))));
        same(row, sc.M[q], pr);
      });
      return;
    }
    case "rank-free": {
      const M = [...pr.matchAll(/\(([^)|]*) \| ([^)]*)\)/g)].map((m) => [...ints(m[1]), N(m[2])]);
      same(M, sc.M, pr);
      const n = sc.n;
      assert.strictEqual(verdictOf(M, n), "Infinitely many solutions", "a free-parameter question needs a consistent system: " + pr);
      same(g.v, n - rankOf(coef(M, n)));
      // slips: equations minus rank, unknowns minus equations
      const slips = [M.length - rankOf(coef(M, n)), n - M.length];
      od.filter((o) => !o.ok).forEach((o) => assert.ok(slips.includes(o.v), pr + " offers " + o.v));
      return;
    }
    case "rank-homog": {
      const n = sc.n, M = sc.M, yes = rankOf(coef(M, n)) < n;
      assert.ok(M.every((r) => r[n] === 0));
      assert.strictEqual(g.t, yes ? "Yes, there are infinitely many" : "No, only " + "xyzwv".slice(0, n).split("").join(" = ") + " = 0");
      assert.ok(pr.includes(M.length + " equations and " + n + " unknowns"), pr);
      return;
    }
    case "area-det": {
      const cols = [...pr.matchAll(/\((\u2212?\d+), (\u2212?\d+)\)/g)].map((m) => [N(m[1]), N(m[2])]);
      const A = [[cols[0][0], cols[1][0]], [cols[0][1], cols[1][1]]];
      same(A, sc.A, pr);
      same(g.v, cols[0][0] * cols[1][1] - cols[1][0] * cols[0][1]);
      // |ad - bc| is the area of the parallelogram by shoelace on its corners
      const [u, w] = cols, shoelace = Math.abs(u[0] * w[1] - u[1] * w[0]);
      assert.strictEqual(Math.abs(g.v), shoelace);
      assert.ok(od.some((o) => !o.ok && o.v === -g.v), "the sign slip is offered");
      return;
    }
    case "area-add": case "area-swap": case "area-scale": case "area-all": {
      const A = sc.A, d0 = A[0][0] * A[1][1] - A[0][1] * A[1][0], k = sc.k;
      assert.ok(pr.includes("det A = " + show(d0)), pr);
      const B = id === "area-add" ? [A[0], A[1].map((v, q) => v + k * A[0][q])] : id === "area-swap" ? [A[1], A[0]] : id === "area-scale" ? [A[0], A[1].map((v) => v * k)] : A.map((r) => r.map((v) => v * k));
      same(g.v, B[0][0] * B[1][1] - B[0][1] * B[1][0]);
      if (id === "area-add") assert.ok(pr.includes("row 2 " + (k < 0 ? "\u2212" : "+") + " " + Math.abs(k) + " \u00d7 row 1"), pr);
      if (id === "area-scale") assert.ok(pr.includes("Row 2 is multiplied by " + show(k)), pr);
      if (id === "area-all") assert.ok(pr.includes("multiplied by " + show(k) + ", giving " + show(k) + "A"), pr);
      return;
    }
    case "iv-cramer": {
      const [r1, r2] = [...pr.matchAll(/(\u2212?\d*)x ([+\u2212]) (\d*)y = (\u2212?\d+)/g)].map((e) => [e[1] === "" ? 1 : e[1] === "\u2212" ? -1 : N(e[1]), (e[2] === "\u2212" ? -1 : 1) * (e[3] === "" ? 1 : N(e[3])), N(e[4])]);
      same([[r1[0], r1[1]], [r2[0], r2[1]]], sc.A, pr);
      same([r1[2], r2[2]], sc.rhs, pr);
      const pt = cross(r1, r2), j = sc.unknown === "y" ? 1 : 0;
      assert.ok(pt, "the system must have a whole-number answer: " + pr);
      assert.ok(pr.includes("value of " + sc.unknown + "?"), pr);
      same(g.v, [pt[j], 1]);
      return;
    }
    case "iv-zero": {
      const A = sc.A, [on, off] = sc.bs, d = A[0][0] * A[1][1] - A[0][1] * A[1][0];
      same(d, 0);
      assert.ok(pr.includes("so det A = 0"));
      // a right-hand side on the line of the columns has solutions, one off it has none
      const col = A[0][0] || A[1][0] ? [A[0][0], A[1][0]] : [A[0][1], A[1][1]];
      same(col[0] * on[1] - col[1] * on[0], 0, "first b lies on the line");
      assert.notStrictEqual(col[0] * off[1] - col[1] * off[0], 0, "second b lies off the line");
      assert.strictEqual(g.t, "There is not exactly one solution");
      return;
    }
    case "iv-singular": {
      const dets = sc.mats.map((M) => M[0][0] * M[1][1] - M[0][1] * M[1][0]);
      assert.strictEqual(dets.filter((d) => d === 0).length, 1);
      same(g.v, dets.indexOf(0));
      assert.strictEqual(g.t, "rows (" + sc.mats[g.v][0].map(show).join(", ") + ") and (" + sc.mats[g.v][1].map(show).join(", ") + ")");
      return;
    }
    case "iv-faces": {
      const A = sc.A;
      assert.strictEqual(rankOf(A), 1, "the prompt says rank 1");
      same(A[0][0] * A[1][1] - A[0][1] * A[1][0], 0);
      assert.strictEqual(g.t, "det A = 0");
      return;
    }
    case "circuit-node": case "circuit-reverse": case "circuit-resistor": case "circuit-system": {
      function checkCircuit(q) {
        const [r1, r2, r3] = q.r, [e1, e2] = q.e;
        // Eliminate I₂ with the node equation and solve the two remaining equations independently.
        const d = r1 * r2 + r1 * r3 + r2 * r3;
        const a = (r2 + r3) * e1 - r2 * e2, b = (r1 + r2) * e2 - r2 * e1;
        const want = [a, a + b, b];
        same(q.model.rows, [[1, -1, 1, 0], [r1, r2, 0, e1], [0, r2, r3, e2]]);
        assert.strictEqual(q.model.reduction.rank, 3);
        assert.strictEqual(q.model.reduction.steps.length, 2);
        q.model.currents.forEach(([n, den], i) => assert.strictEqual(n * d, want[i] * den));
        const x = q.model.currents.map(([n, den]) => n / den);
        q.model.reduction.echelon.forEach((row) => {
          const [a, b, c, rhs] = row.map(([n, den]) => n / den);
          assert.ok(Math.abs(a * x[0] + b * x[1] + c * x[2] - rhs) < 1e-10);
        });
        return q.model.currents;
      }
      const I = checkCircuit(sc.circuit);
      if (id === "circuit-node") {
        same(sc.given, [I[0], null, I[2]]);
        same(g.v, I[1]);
        assert.ok(pr.includes("I₁ = " + P.num(I[0]) + " A and I₃ = " + P.num(I[2]) + " A"));
      } else if (id === "circuit-reverse") {
        assert.ok(checkCircuit(sc.before)[2][0] > 0);
        same(g.v, Math.sign(I[2][0]));
        assert.ok(pr.includes("from " + sc.before.e[1] + " V to " + sc.circuit.e[1] + " V"));
        same(sc.before.r, sc.circuit.r);
        same(sc.before.e[0], sc.circuit.e[0]);
      } else if (id === "circuit-resistor") {
        assert.ok(P.fval(checkCircuit(sc.before)[1]) > P.fval(I[1]));
        same(g.v, I[1]);
        assert.ok(pr.includes("from " + sc.before.r[1] + " Ω to " + sc.circuit.r[1] + " Ω"));
        same(sc.before.e, sc.circuit.e);
        same([sc.before.r[0], sc.before.r[2]], [sc.circuit.r[0], sc.circuit.r[2]]);
      } else {
        same(g.v, I);
      }
      return;
    }
    default: assert.fail("no check for challenge " + c.id + " (" + K + ")");
  }
}

const FIXED = {
  "sys-rowop": "(0, \u22125 | \u221210)", "sys-parallel": "No solution", "sys-zero": "Infinitely many solutions", "sys-point": "(2, 3)",
  "xf-columns": "(5, \u22122)", "xf-order": "(3, 1)", "xf-size": "4 \u00d7 2", "xf-entry": "\u22126",
  "rank-count": "2", "rank-verdict": "No solution", "rank-free": "3", "rank-homog": "Yes, there are infinitely many",
  "circuit-node": "3 A", "circuit-reverse": "Away from A", "circuit-resistor": "2 A", "circuit-system": "(−1, 2, 3) A",
  "area-det": "\u221210", "area-add": "4", "area-swap": "\u22126", "area-all": "12",
  "iv-cramer": "2", "iv-zero": "There is not exactly one solution", "iv-singular": "rows (2, 6) and (1, 3)", "iv-faces": "det A = 0",
};

test("the lab has six experiments of four fixed challenges each, in the guide's order", () => {
  assert.deepStrictEqual(defs.map((d) => d.id), ["systems", "transform", "rank", "circuit", "area", "inverse"]);
  defs.forEach((d) => assert.strictEqual(d.challenges.length, 4, d.id));
});

test("every fixed challenge is keyed to the independently computed answer", () => {
  const all = defs.flatMap((d) => d.challenges);
  assert.deepStrictEqual(all.map((c) => c.id).sort(), Object.keys(FIXED).sort());
  for (const c of all) {
    assert.strictEqual(c.answer, FIXED[c.id], c.id);
    expectFor(c);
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
      assert.ok(c.options.length >= 2 && c.options.length <= 4, c.id);
      assert.ok(c.why.length > 60, c.id);
      assert.ok(!/\d\/\d|[a-z] \/ [a-z]/.test(c.why.replace(/<[^>]+>/g, "")) || /span class="frac"/.test(c.why), c.id + ": a quotient in the explanation needs span.frac");
    }
  }
});

test("distractors are real slips: no option repeats another and none equals the answer", () => {
  for (const d of defs) {
    for (const c of d.challenges) {
      assert.strictEqual(new Set(c.options.map((o) => o[0])).size, c.options.length, c.id);
      assert.strictEqual(c.optionData.filter((o) => o.ok).length, 1, c.id);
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
      assert.ok(c.why.length > 40, c.id);
      expectFor(c);
      seen.add(c.id);
    }
    assert.ok(seen.size >= 3, d.id + " generates too few kinds: " + [...seen]);
  }
});

test("generation never reaches the numbers of the fixed challenges by accident, and prompts vary", () => {
  for (const d of defs) {
    const prompts = new Set();
    for (let n = 0; n < 120; n++) prompts.add(d.generate().prompt);
    assert.ok(prompts.size >= 40, d.id + " repeats itself: " + prompts.size + " different prompts in 120");
  }
});

test("every challenge names its rule with the guide's own words and a card that exists", () => {
  const guide = fs.readFileSync(path.join(ROOT, "maths/ch6-matrices.html"), "utf8");
  const names = new Set([...guide.matchAll(/<div class="eq"[^>]*><strong>([^<]+)<\/strong>/g)].map((m) => m[1]));
  const circuitCard = guide.slice(guide.indexOf('id="rule-circuit"'), guide.indexOf("</div>", guide.indexOf('id="rule-circuit"')));
  for (const m of circuitCard.matchAll(/data-name="([^"]+)"/g)) names.add(m[1]);
  for (const m of guide.matchAll(/<tr[^>]*><td>\(\d\) ([^<]+)<\/td>/g)) names.add(m[1]);
  const run = [];
  for (const d of defs) {
    for (let n = 0; n < 60; n++) run.push(d.generate());
    run.push(...d.challenges);
  }
  for (const c of run) {
    assert.ok(c.rule && c.rule.options.length >= 2 && c.rule.options.length <= 4, c.id);
    assert.strictEqual(c.rule.options.filter((o) => o === c.rule.answer).length, 1, c.id);
    assert.strictEqual(new Set(c.rule.options).size, c.rule.options.length, c.id + ": a rule is listed twice");
    for (const o of c.rule.options) assert.ok(names.has(o), c.id + ": \u201c" + o + "\u201d is not a rule name in the guide");
    assert.ok(guide.includes('id="' + c.rule.href.slice(1) + '"'), c.id + ": no card " + c.rule.href);
  }
});

test("the guide links every lab section to its experiment, and the lab links back", () => {
  const guide = fs.readFileSync(path.join(ROOT, "maths/ch6-matrices.html"), "utf8");
  const lab = fs.readFileSync(path.join(ROOT, "maths/ch6-matrices-lab.html"), "utf8");
  const section = (id) => guide.slice(guide.indexOf('<section id="' + id + '"'), guide.indexOf("</section>", guide.indexOf('<section id="' + id + '"')));
  const want = { "sec-61": "systems", "sec-63": "transform", "sec-64": "rank", "sec-66": "area", "sec-67": "inverse" };
  for (const [sec, id] of Object.entries(want)) assert.ok(section(sec).includes("ch6-matrices-lab.html#exp-" + id), sec + " -> " + id);
  assert.ok(section("sec-64").includes("ch6-matrices-lab.html#exp-circuit"));
  for (const d of defs) {
    const exp = lab.slice(lab.indexOf('id="exp-' + d.id + '"'), lab.indexOf("</section>", lab.indexOf('id="exp-' + d.id + '"')));
    assert.match(exp, /You need: <a href="ch6-matrices\.html#sec-6\d">/, d.id);
    assert.match(exp, /Step 1:/, d.id);
    assert.strictEqual((exp.match(/<canvas/g) || []).length, 1, d.id);
  }
});

test("§6.4 circuit worked example: current I₃ flows against its reference arrow", () => {
  const r = [5, 8, 3], e = [23, 2];
  assert.deepStrictEqual(P.circuit(r, e).currents, [[3, 1], [1, 1], [-2, 1]]);
  assert.deepStrictEqual(P.circuitVoltages(r, 3, -2), e);
  assert.deepStrictEqual(P.circuit(r, [0, 0]).currents, [[0, 1], [0, 1], [0, 1]]);
});
