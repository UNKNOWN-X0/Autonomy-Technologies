/* Mathematics Chapter 5 (vectors): the calculations behind the lab, with no DOM. A vector is a list [x, y, z]; a
   picture in the plane uses z = 0. Conventions follow the guide: the length, dot and cross products of §5.1 to §5.3,
   the line r(t) = p + t d of §5.4, span and the box product of §5.6, and the Fourier scalar product of §5.9. Browser global MATHS5; node:
   module.exports. */
(function (root) {
  "use strict";
  var MINUS = "\u2212",
    EPS = 1e-9;

  // Values that are zero up to rounding are snapped to 0, so −0 and 1e-16 never reach the page.
  function clean(v) {
    return Math.abs(v) < 1e-12 ? 0 : v;
  }
  function vec(x, y, z) {
    return [clean(x), clean(y), clean(z || 0)];
  }
  function add(a, b) {
    return vec(a[0] + b[0], a[1] + b[1], a[2] + b[2]);
  }
  function sub(a, b) {
    return vec(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  }
  function scale(k, a) {
    return vec(k * a[0], k * a[1], k * a[2]);
  }
  function dot(a, b) {
    return clean(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]);
  }
  // u × v = (u2 v3 − u3 v2, u3 v1 − u1 v3, u1 v2 − u2 v1)
  function cross(a, b) {
    return vec(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]);
  }
  function norm(a) {
    return Math.sqrt(dot(a, a));
  }
  function unit(a) {
    var n = norm(a);
    return n < EPS ? null : scale(1 / n, a);
  }
  // proj_u v = (v · u ÷ ‖u‖²) u; u is not the zero arrow
  function proj(v, u) {
    return scale(dot(v, u) / dot(u, u), u);
  }
  function perp(v, u) {
    return sub(v, proj(v, u));
  }
  // the angle between two non-zero arrows, 0 to 180 degrees
  function angleDeg(u, v) {
    var c = dot(u, v) / (norm(u) * norm(v));
    return (Math.acos(Math.max(-1, Math.min(1, c))) * 180) / Math.PI;
  }
  function areaParallelogram(u, v) {
    return norm(cross(u, v));
  }
  function areaTriangle(u, v) {
    return norm(cross(u, v)) / 2;
  }
  // the box product u · (v × w): the signed volume of the box on three arrows
  function box(u, v, w) {
    return dot(u, cross(v, w));
  }
  function lineAt(p, d, t) {
    return add(p, scale(t, d));
  }
  // The one t with p + t d = s, or null when no single t fits all three coordinates.
  function lineParam(p, d, s) {
    var k = 0, i, t;
    for (i = 1; i < 3; i++) if (Math.abs(d[i]) > Math.abs(d[k])) k = i;
    if (Math.abs(d[k]) < EPS) return null;
    t = (s[k] - p[k]) / d[k];
    return norm(sub(lineAt(p, d, t), s)) < 1e-9 ? t : null;
  }
  // distance from s to the line p + t d by the cross-product form of §5.4
  function distPointLine(p, d, s) {
    return norm(cross(sub(s, p), d)) / norm(d);
  }
  // the foot of the perpendicular from s: p plus the shadow of s − p on d
  function footOnLine(p, d, s) {
    return add(p, proj(sub(s, p), d));
  }
  function det2(a, b) {
    return a[0] * b[1] - a[1] * b[0];
  }
  // Solves c1 a + c2 b = t in the plane (first two entries). Null when the pair a, b lies on one line.
  function solve2(a, b, t) {
    var d = det2(a, b);
    if (Math.abs(d) < EPS) return null;
    return [clean(det2(t, b) / d), clean(det2(a, t) / d)];
  }
  // Is t in the span of a and b, in the plane? Returns the coefficients [c1, c2] (any valid pair) or null.
  function reach2(a, b, t) {
    var c = solve2(a, b, t), n;
    if (c) return c;
    // one line: a and b are multiples of each other, so t is reachable only if it lies on that line
    n = norm(a) >= norm(b) ? a : b;
    if (norm(n) < EPS) return norm(t) < EPS ? [0, 0] : null;
    if (Math.abs(det2(n, t)) > 1e-9) return null;
    var k = dot(t, n) / dot(n, n);
    return n === a ? [clean(k), 0] : [0, clean(k)];
  }

  // Sine weights start at k = 1. Between integer orders the reveal fades in the next term.
  function sineAt(k, x) {
    return Math.sin(k * x);
  }
  function sineWeight(order, i) {
    return Math.max(0, Math.min(1, order - i));
  }
  function sineSum(weights, x, order) {
    if (order === undefined) order = weights.length;
    return weights.reduce(function (sum, b, i) {
      return sum + sineWeight(order, i) * b * sineAt(i + 1, x);
    }, 0);
  }
  // Project a trigonometric polynomial of degree at most count. Uniform midpoint samples
  // integrate the products exactly up to round-off: each nonconstant mode has frequency at most 2 * count.
  function sineProjections(f, count) {
    var steps = 2 * count + 1;
    return Array.from({ length: count }, function (_, i) {
      var sum = 0;
      for (var j = 0; j < steps; j++) {
        var x = Math.PI * (2 * (j + 0.5) / steps - 1);
        sum += f(x) * sineAt(i + 1, x);
      }
      return clean(2 * sum / steps);
    });
  }
  function sineResidual(coeffs, order) {
    return coeffs.map(function (b, i) { return b * (1 - sineWeight(order, i)); });
  }
  function sineEnergy(coeffs) {
    return coeffs.reduce(function (sum, b) { return sum + b * b; }, 0);
  }
  function sineErrorSquared(coeffs, order) {
    return sineEnergy(sineResidual(coeffs, order));
  }

  /* ---------- text for the page ---------- */
  function num(x) {
    var r = Math.round(x * 100) / 100;
    if (Math.abs(r) < 1e-9) return "0";
    return String(r).replace("-", MINUS);
  }
  function show(v, dim) {
    var n = dim || 3;
    return "(" + v.slice(0, n).map(num).join(", ") + ")";
  }
  function deg(x) {
    return num(Math.round(x * 10) / 10) + "\u00b0";
  }
  // a stacked fraction for explanations (CORE-M1): the lab sets these through innerHTML
  function frac(top, bottom) {
    return '<span class="frac"><span>' + top + "</span><span>" + bottom + "</span></span>";
  }
  function gcd(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    return b ? gcd(b, a % b) : a || 1;
  }
  // an exact fraction a ÷ b as plain text, in lowest terms: "3/5", "−4", "0"
  function ratio(a, b) {
    var g = gcd(a, b), p = a / g, q = b / g;
    if (q < 0) {
      p = -p;
      q = -q;
    }
    return q === 1 ? String(p).replace("-", MINUS) : String(p).replace("-", MINUS) + "/" + q;
  }
  // the vector v ÷ n written component by component as exact fractions, for integer v and n
  function showOver(v, n, dim) {
    return "(" + v.slice(0, dim || 3).map(function (c) { return ratio(c, n); }).join(", ") + ")";
  }

  var api = {
    add: add, sub: sub, scale: scale, dot: dot, cross: cross, norm: norm, unit: unit, proj: proj, perp: perp,
    angleDeg: angleDeg, areaParallelogram: areaParallelogram, areaTriangle: areaTriangle, box: box,
    lineAt: lineAt, lineParam: lineParam, distPointLine: distPointLine, footOnLine: footOnLine,
    det2: det2, solve2: solve2, reach2: reach2,
    sineAt: sineAt, sineSum: sineSum, sineProjections: sineProjections, sineResidual: sineResidual,
    sineEnergy: sineEnergy, sineErrorSquared: sineErrorSquared,
    num: num, show: show, deg: deg, frac: frac, gcd: gcd, ratio: ratio, showOver: showOver,
  };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MATHS5 = api;
})(this);
