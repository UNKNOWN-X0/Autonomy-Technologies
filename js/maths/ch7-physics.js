/* Mathematics Chapter 7 lab: 2 × 2 linear algebra and the text the lab prints. No DOM.
   Browser global MATHS7; node: module.exports. A matrix is [[a, b], [c, d]] (rows); a vector is [x, y]. */
(function (root) {
  "use strict";
  var EPS = 1e-9,
    MINUS = "\u2212";

  function near(a, b, e) {
    return Math.abs(a - b) <= (e || 1e-9);
  }
  function nearVec(p, q, e) {
    return near(p[0], q[0], e) && near(p[1], q[1], e);
  }
  function nearMat(A, B, e) {
    return nearVec(A[0], B[0], e) && nearVec(A[1], B[1], e);
  }
  function apply(A, x) {
    return [A[0][0] * x[0] + A[0][1] * x[1], A[1][0] * x[0] + A[1][1] * x[1]];
  }
  // mul(A, B) is the matrix of "B first, then A"
  function mul(A, B) {
    return [
      [A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]],
      [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]],
    ];
  }
  function det(A) {
    return A[0][0] * A[1][1] - A[0][1] * A[1][0];
  }
  function trace(A) {
    return A[0][0] + A[1][1];
  }
  function transpose(A) {
    return [[A[0][0], A[1][0]], [A[0][1], A[1][1]]];
  }
  function neg(A) {
    return [[-A[0][0], -A[0][1]], [-A[1][0], -A[1][1]]];
  }
  function inverse(A) {
    var d = det(A);
    if (Math.abs(d) < EPS) return null;
    return [[A[1][1] / d, -A[0][1] / d], [-A[1][0] / d, A[0][0] / d]];
  }
  function lerpMat(A, B, t) {
    return [
      [A[0][0] + (B[0][0] - A[0][0]) * t, A[0][1] + (B[0][1] - A[0][1]) * t],
      [A[1][0] + (B[1][0] - A[1][0]) * t, A[1][1] + (B[1][1] - A[1][1]) * t],
    ];
  }
  var I = [[1, 0], [0, 1]];
  function isZero(A) {
    return Math.abs(A[0][0]) + Math.abs(A[0][1]) + Math.abs(A[1][0]) + Math.abs(A[1][1]) < EPS;
  }
  function rank(A) {
    return isZero(A) ? 0 : Math.abs(det(A)) < EPS ? 1 : 2;
  }
  function nullity(A) {
    return 2 - rank(A);
  }
  function cross(p, q) {
    return p[0] * q[1] - p[1] * q[0];
  }
  function dot(p, q) {
    return p[0] * q[0] + p[1] * q[1];
  }
  function gcd(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b) {
      var t = a % b;
      a = b;
      b = t;
    }
    return a;
  }
  // The shortest whole-number vector on the same line, first non-zero entry positive
  function primitive(v) {
    var g = gcd(Math.round(v[0]), Math.round(v[1])) || 1,
      w = [Math.round(v[0]) / g, Math.round(v[1]) / g];
    if (w[0] < 0 || (w[0] === 0 && w[1] < 0)) w = [-w[0] + 0, -w[1] + 0];
    return w;
  }
  // A non-zero vector of the kernel of a singular A (null when A is invertible or zero)
  function kernelDir(A) {
    if (rank(A) !== 1) return null;
    var r = Math.abs(A[0][0]) + Math.abs(A[0][1]) > EPS ? A[0] : A[1];
    return primitive([-r[1], r[0]]);
  }
  // The direction the image of a rank-1 matrix lies along
  function imageDir(A) {
    if (rank(A) !== 1) return null;
    var c = Math.abs(A[0][0]) + Math.abs(A[1][0]) > EPS ? [A[0][0], A[1][0]] : [A[0][1], A[1][1]];
    return primitive(c);
  }
  // Real eigenvalues, larger first; null when they are not real
  function eigenvalues(A) {
    var tr = trace(A),
      d = det(A),
      disc = tr * tr - 4 * d;
    if (disc < -EPS) return null;
    var s = Math.sqrt(Math.max(0, disc));
    return [(tr + s) / 2, (tr - s) / 2];
  }
  // For whole-number A and whole-number lam: the shortest whole-number eigenvector
  function eigenvectorInt(A, lam) {
    var B = [[A[0][0] - lam, A[0][1]], [A[1][0], A[1][1] - lam]];
    if (isZero(B)) return [1, 0];
    var r = Math.abs(B[0][0]) + Math.abs(B[0][1]) > 1e-7 ? B[0] : B[1];
    return primitive([-r[1], r[0]]);
  }
  function eigenvector(A, lam) {
    var B = [[A[0][0] - lam, A[0][1]], [A[1][0], A[1][1] - lam]];
    if (isZero(B)) return [1, 0];
    var r = Math.abs(B[0][0]) + Math.abs(B[0][1]) > 1e-7 ? B[0] : B[1];
    return normalise([-r[1], r[0]]);
  }
  function normalise(v) {
    var n = Math.hypot(v[0], v[1]) || 1;
    return [v[0] / n, v[1] / n];
  }
  // Does A keep v on its own line?
  function keepsLine(A, v) {
    var w = apply(A, v);
    return Math.hypot(v[0], v[1]) > EPS && Math.abs(cross(w, v)) < 1e-7;
  }
  // The factor v is stretched by when A keeps it on its line
  function factor(A, v) {
    var w = apply(A, v);
    return dot(w, v) / dot(v, v);
  }
  function isSymmetric(A) {
    return near(A[0][1], A[1][0]);
  }
  function quadratic(A, x) {
    return dot(x, apply(A, x));
  }
  // Equal masses, no friction. k contains the three stiffnesses in wall-to-wall order.
  function springModes(m, k) {
    var K = [[(k[0] + k[1]) / m, -k[1] / m], [-k[1] / m, (k[1] + k[2]) / m]];
    var modes = eigenvalues(K).reverse().map(function (lambda) {
      var omega = Math.sqrt(lambda);
      return { lambda: lambda, omega: omega, v: eigenvector(K, lambda), period: 2 * Math.PI / omega };
    });
    return { K: K, modes: modes };
  }
  function springRelease(mode, shift) {
    var v = mode.v,
      scale = shift / Math.max(Math.abs(v[0]), Math.abs(v[1]));
    return [scale * v[0], scale * v[1]];
  }
  // Each projection starts from rest and oscillates along its own eigenvector.
  function springMotion(modes, x) {
    var parts = modes.map(function (mode) { return project(x, mode.v); });
    return {
      parts: parts,
      position: function (t) {
        var a = Math.cos(modes[0].omega * t), b = Math.cos(modes[1].omega * t);
        return [a * parts[0][0] + b * parts[1][0], a * parts[0][1] + b * parts[1][1]];
      },
    };
  }
  function springExtension(x) {
    return x[1] - x[0];
  }
  // The point of the line along u nearest to b, and the gap left over
  function project(b, u) {
    var k = dot(b, u) / dot(u, u);
    return [k * u[0], k * u[1]];
  }
  function residual(b, u) {
    var p = project(b, u);
    return [b[0] - p[0], b[1] - p[1]];
  }
  // Least-squares line y = c + m x through the points, by the normal equations AᵀA x = Aᵀb
  function fitLine(pts) {
    var n = pts.length,
      sx = 0,
      sxx = 0,
      sy = 0,
      sxy = 0;
    pts.forEach(function (p) {
      sx += p[0];
      sxx += p[0] * p[0];
      sy += p[1];
      sxy += p[0] * p[1];
    });
    var d = n * sxx - sx * sx;
    return { c: (sxx * sy - sx * sxy) / d, m: (n * sxy - sx * sy) / d };
  }
  function lineThrough(p, q) {
    var m = (q[1] - p[1]) / (q[0] - p[0]);
    return { c: p[1] - m * p[0], m: m };
  }
  function onLine(L, p) {
    return L.c + L.m * p[0];
  }
  // ----- text -----
  function num(v) {
    var r = Math.round(v * 100) / 100;
    if (Math.abs(r) < 1e-9) r = 0;
    return String(r).replace("-", MINUS);
  }
  function vec(v) {
    return "(" + num(v[0]) + ", " + num(v[1]) + ")";
  }
  function rows(A) {
    return "rows " + vec(A[0]) + " and " + vec(A[1]);
  }
  function lineText(L) {
    var m = Math.round(L.m * 100) / 100,
      c = Math.round(L.c * 100) / 100,
      k = Math.abs(m),
      mx = (k === 1 ? "" : num(k)) + "x";
    if (m === 0) return "y = " + num(c);
    if (c === 0) return "y = " + (m < 0 ? MINUS : "") + mx;
    return "y = " + num(c) + (m < 0 ? " " + MINUS + " " : " + ") + mx;
  }
  var api = {
    near: near, nearVec: nearVec, nearMat: nearMat, apply: apply, mul: mul, det: det, trace: trace, transpose: transpose, neg: neg, inverse: inverse,
    lerpMat: lerpMat, I: I, isZero: isZero, rank: rank, nullity: nullity, cross: cross, dot: dot, gcd: gcd, primitive: primitive, kernelDir: kernelDir,
    imageDir: imageDir, eigenvalues: eigenvalues, eigenvector: eigenvector, eigenvectorInt: eigenvectorInt, normalise: normalise, keepsLine: keepsLine, factor: factor,
    isSymmetric: isSymmetric, quadratic: quadratic, springModes: springModes, springRelease: springRelease, springMotion: springMotion, springExtension: springExtension,
    project: project, residual: residual, fitLine: fitLine, lineThrough: lineThrough, onLine: onLine,
    num: num, vec: vec, rows: rows, lineText: lineText, MINUS: MINUS,
  };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MATHS7 = api;
})(this);
