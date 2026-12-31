/* Mathematics Chapter 6 (matrices): the calculations behind the lab, with no DOM. Matrices are arrays of rows.
   Exact work uses fractions [numerator, denominator] in lowest terms with a positive denominator, so row reduction
   never drifts. Conventions follow the guide: R_i ← R_i + c R_j adds a multiple, a pivot is the first non-zero
   entry of a row of the echelon form, rank is the number of pivots, and det [[a, b], [c, d]] = ad − bc.
   Browser global MATHS6; node: module.exports. */
(function (root) {
  "use strict";
  var MINUS = "\u2212";

  /* ---------- exact fractions ---------- */
  function gcd(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b) {
      var t = a % b;
      a = b;
      b = t;
    }
    return a || 1;
  }
  function fr(n, d) {
    d = d === undefined ? 1 : d;
    if (d < 0) {
      n = -n;
      d = -d;
    }
    var g = gcd(n, d);
    n = n / g;
    return [n === 0 ? 0 : n, d / g];
  }
  function lift(x) {
    return Array.isArray(x) ? x : fr(x);
  }
  function fadd(a, b) {
    return fr(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
  }
  function fsub(a, b) {
    return fr(a[0] * b[1] - b[0] * a[1], a[1] * b[1]);
  }
  function fmul(a, b) {
    return fr(a[0] * b[0], a[1] * b[1]);
  }
  // The caller keeps b ≠ 0.
  function fdiv(a, b) {
    return fr(a[0] * b[1], a[1] * b[0]);
  }
  function fneg(a) {
    return fr(-a[0], a[1]);
  }
  function fzero(a) {
    return a[0] === 0;
  }
  function fval(a) {
    return a[0] / a[1];
  }
  // Plain text for a number or a fraction: "−3", "5/2". Canvas and textContent only; HTML builds span.frac itself.
  function num(v) {
    if (Array.isArray(v)) return v[1] === 1 ? num(v[0]) : num(v[0]) + "/" + v[1];
    var s = String(Math.round(v * 100) / 100);
    if (s === "-0") s = "0";
    return s.replace("-", MINUS);
  }
  // A number in running HTML: a quotient is a stacked fraction (CORE-M1).
  function numHTML(v) {
    v = lift(v);
    if (v[1] === 1) return num(v[0]);
    return (v[0] < 0 ? MINUS : "") + '<span class="frac"><span>' + Math.abs(v[0]) + "</span><span>" + v[1] + "</span></span>";
  }

  /* ---------- matrices of numbers ---------- */
  function mul(A, B) {
    return A.map(function (row) {
      return B[0].map(function (_, j) {
        var s = 0;
        for (var k = 0; k < row.length; k++) s += row[k] * B[k][j];
        return s;
      });
    });
  }
  function mulVec(A, x) {
    return A.map(function (row) {
      var s = 0;
      for (var k = 0; k < row.length; k++) s += row[k] * x[k];
      return s;
    });
  }
  function transpose(A) {
    return A[0].map(function (_, j) {
      return A.map(function (row) {
        return row[j];
      });
    });
  }
  function det2(A) {
    return A[0][0] * A[1][1] - A[0][1] * A[1][0];
  }
  // The inverse of a 2 × 2 matrix as fractions, or null when det = 0 (guide: A⁻¹ = 1/(ad − bc) [[d, −b], [−c, a]])
  function inv2(A) {
    var d = det2(A);
    if (d === 0) return null;
    return [
      [fr(A[1][1], d), fr(-A[0][1], d)],
      [fr(-A[1][0], d), fr(A[0][0], d)],
    ];
  }
  // Cramer's rule for a x + b y = p, c x + d y = q, with A = [[a, b], [c, d]] and the right side [p, q]. null when det A = 0.
  function cramer2(A, rhs) {
    var d = det2(A);
    if (d === 0) return null;
    var dx = det2([[rhs[0], A[0][1]], [rhs[1], A[1][1]]]),
      dy = det2([[A[0][0], rhs[0]], [A[1][0], rhs[1]]]);
    return { det: d, dx: dx, dy: dy, x: fr(dx, d), y: fr(dy, d) };
  }

  /* ---------- two equations in two unknowns: rows [a, b, c] mean a x + b y = c ---------- */
  // "one" with the crossing point, "none" for parallel lines, "many" for the same line
  function solve2(rows) {
    var A = [[rows[0][0], rows[0][1]], [rows[1][0], rows[1][1]]],
      rhs = [rows[0][2], rows[1][2]],
      c = cramer2(A, rhs);
    if (c) return { kind: "one", x: c.x, y: c.y };
    // det = 0: the lines are parallel or equal. They are equal exactly when the right sides match the same multiple.
    var same = rows[0][0] * rows[1][2] - rows[1][0] * rows[0][2] === 0 && rows[0][1] * rows[1][2] - rows[1][1] * rows[0][2] === 0;
    if (rows[0][0] === 0 && rows[0][1] === 0 && rows[0][2] !== 0) same = false;
    if (rows[1][0] === 0 && rows[1][1] === 0 && rows[1][2] !== 0) same = false;
    return { kind: same ? "many" : "none" };
  }
  // A row operation on a list of integer rows: {kind: "swap", i, j} | {kind: "scale", i, k} | {kind: "add", i, j, k} (R_i ← R_i + k R_j)
  function applyOp(rows, op) {
    var out = rows.map(function (r) {
      return r.slice();
    });
    if (op.kind === "swap") {
      var t = out[op.i];
      out[op.i] = out[op.j];
      out[op.j] = t;
    } else if (op.kind === "scale") out[op.i] = out[op.i].map(function (x) { return x * op.k; });
    else out[op.i] = out[op.i].map(function (x, c) { return x + op.k * out[op.j][c]; });
    return out;
  }
  function coef(k, name) {
    var a = Math.abs(k);
    return (a === 1 ? "" : String(a)) + name;
  }
  // "R2 ← R2 − 3R1", "R1 ↔ R2", "R2 ← −2R2"
  function opText(op) {
    var Ri = "R" + (op.i + 1), Rj = "R" + (op.j + 1);
    if (op.kind === "swap") return Ri + " \u2194 " + Rj;
    if (op.kind === "scale") return Ri + " \u2190 " + (op.k < 0 ? MINUS : "") + coef(op.k, Ri);
    return Ri + " \u2190 " + Ri + (op.k < 0 ? " " + MINUS + " " : " + ") + coef(op.k, Rj);
  }

  /* ---------- row reduction to echelon form ---------- */
  // M: rows of numbers or fractions; n: the number of unknowns (columns before an optional right-hand column).
  // Steps are the moves made, in order: each has the move's text, the rows it touched and the matrix after it.
  function reduce(M, n) {
    var A = M.map(function (r) {
        return r.map(lift);
      }),
      m = A.length,
      r = 0,
      steps = [],
      pivots = [];
    function snap() {
      return A.map(function (row) {
        return row.slice();
      });
    }
    for (var c = 0; c < n && r < m; c++) {
      var p = -1;
      for (var i = r; i < m; i++)
        if (!fzero(A[i][c])) {
          p = i;
          break;
        }
      if (p < 0) continue;
      if (p !== r) {
        var t = A[r];
        A[r] = A[p];
        A[p] = t;
        steps.push({ kind: "swap", i: r, j: p, text: opText({ kind: "swap", i: r, j: p }), rows: [r, p], M: snap() });
      }
      for (i = r + 1; i < m; i++) {
        if (fzero(A[i][c])) continue;
        var f = fdiv(A[i][c], A[r][c]),
          pr = A[r];
        A[i] = A[i].map(function (x, k) {
          return fsub(x, fmul(f, pr[k]));
        });
        var mag = fr(Math.abs(f[0]), f[1]),
          txt = "R" + (i + 1) + " \u2190 R" + (i + 1) + (f[0] > 0 ? " " + MINUS + " " : " + ") + (mag[0] === 1 && mag[1] === 1 ? "" : num(mag)) + "R" + (r + 1);
        steps.push({ kind: "add", i: i, j: r, f: f, text: txt, rows: [i], M: snap() });
      }
      pivots.push([r, c]);
      r++;
    }
    var rhs = A.length && A[0].length > n,
      bad = false;
    A.forEach(function (row) {
      var zero = true;
      for (var k = 0; k < n; k++) if (!fzero(row[k])) zero = false;
      if (rhs && zero && !fzero(row[n])) bad = true;
    });
    var pivotCols = pivots.map(function (q) {
        return q[1];
      }),
      free = [];
    for (c = 0; c < n; c++) if (pivotCols.indexOf(c) < 0) free.push(c);
    return {
      start: M.map(function (r2) {
        return r2.map(lift);
      }),
      steps: steps,
      echelon: A,
      pivots: pivots,
      rank: pivots.length,
      consistent: !bad,
      free: free,
      unknowns: n,
      kind: bad ? "none" : free.length ? "many" : "one",
    };
  }

  /* ---------- the two-loop circuit in §6.4 ---------- */
  // r = [R₁, R₂, R₃], e = [E₁, E₂]. The outer currents point into A and I₂ points from A to B.
  function circuit(r, e) {
    var rows = [[1, -1, 1, 0], [r[0], r[1], 0, e[0]], [0, r[1], r[2], e[1]]],
      reduction = reduce(rows, r.length),
      currents = [];
    // Positive resistances give three pivots. Solve from the bottom as in the guide.
    for (var i = r.length - 1; i >= 0; i--) {
      var row = reduction.echelon[i], rhs = row[r.length];
      for (var j = i + 1; j < r.length; j++) rhs = fsub(rhs, fmul(row[j], currents[j]));
      currents[i] = fdiv(rhs, row[i]);
    }
    return { rows: rows, reduction: reduction, currents: currents };
  }
  // Build source voltages for a practice circuit with prescribed outer currents.
  function circuitVoltages(r, i1, i3) {
    var i2 = i1 + i3;
    return [r[0] * i1 + r[1] * i2, r[1] * i2 + r[2] * i3];
  }

  var api = {
    MINUS: MINUS,
    fr: fr, fadd: fadd, fsub: fsub, fmul: fmul, fdiv: fdiv, fneg: fneg, fzero: fzero, fval: fval, lift: lift,
    num: num, numHTML: numHTML,
    mul: mul, mulVec: mulVec, transpose: transpose, det2: det2, inv2: inv2, cramer2: cramer2,
    solve2: solve2, applyOp: applyOp, opText: opText, reduce: reduce, circuit: circuit, circuitVoltages: circuitVoltages,
  };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MATHS6 = api;
})(this);
