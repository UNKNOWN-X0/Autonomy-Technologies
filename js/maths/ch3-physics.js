/* Mathematics Chapter 3 (functions): the calculations and the text behind the lab, with no DOM. Conventions follow the
   guide: the inverse swaps input and output (§3.1), Δ = b² − 4ac decides the real zeros (§3.2), a logarithm is an
   exponent (§3.3), the unit circle gives (cos θ, sin θ) and a wave y = A sin(Bx) + D has period 2π ÷ |B| (§3.4), and
   polar coordinates use x = r cos θ, y = r sin θ with θ turned counterclockwise from the positive horizontal axis (§3.6).
   Browser global MATHS3; node: module.exports. */
(function (root) {
  "use strict";
  var PI = Math.PI,
    TAU = 2 * PI,
    MINUS = "\u2212",
    SUP = ["\u2070", "\u00b9", "\u00b2", "\u00b3", "\u2074", "\u2075", "\u2076", "\u2077", "\u2078", "\u2079"],
    SUB = ["\u2080", "\u2081", "\u2082", "\u2083", "\u2084", "\u2085", "\u2086", "\u2087", "\u2088", "\u2089"];

  /* ---------- plain helpers ---------- */
  // Values that are zero up to rounding (sin π, −0) are snapped to 0, so −0 and 1e-16 never leak out.
  function clean(v) {
    return Math.abs(v) < 1e-12 ? 0 : v;
  }
  function near(a, b, eps) {
    return Math.abs(a - b) <= (eps || 1e-9);
  }
  function gcd(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    return b === 0 ? a : gcd(b, a % b);
  }
  // A real number to two decimals, trailing zeros dropped, with the typographic minus
  function num(v) {
    var s = String(Math.round(clean(v) * 100) / 100);
    if (s === "-0") s = "0";
    return s.replace("-", MINUS);
  }
  function sup(n) {
    return String(n)
      .split("")
      .map(function (d) {
        return d === "-" ? "\u207b" : SUP[+d];
      })
      .join("");
  }
  function sub(n) {
    return String(n)
      .split("")
      .map(function (d) {
        return SUB[+d];
      })
      .join("");
  }
  // "a + b", "a − b" for a term b that may be negative (b = 0 leaves it out)
  function plus(b) {
    return b === 0 ? "" : b > 0 ? " + " + b : " " + MINUS + " " + Math.abs(b);
  }
  function pt(p) {
    return "(" + num(p[0]) + ", " + num(p[1]) + ")";
  }

  /* ---------- §3.1 functions and inverses ---------- */
  function lin(m, b, x) {
    return m * x + b;
  }
  // The inverse of y = m x + b, for m ≠ 0
  function linInv(m, b, y) {
    var undone = y - b;
    return undone / m;
  }
  // "2x + 1", "−3x − 4", "x + 2", "−x"
  function linText(m, b) {
    return (m === 1 ? "" : m === -1 ? MINUS : num(m)) + "x" + plus(b);
  }
  // The inverse written the way the guide's worked example ends: "(x − 1)/2" (m > 0) or "(1 − x)/2" (m < 0)
  function invText(m, b) {
    var k = Math.abs(m);
    if (m > 0) return (b === 0 ? "x" : "(x" + plus(-b) + ")") + "/" + k;
    return b === 0 ? MINUS + "x/" + k : "(" + b + " " + MINUS + " x)/" + k;
  }
  // Slip: the sign of b is kept while undoing "+ b", so "(x + b)/m" instead of "(x − b)/m" (m > 0)
  function invSlipSign(m, b) {
    return "(x" + plus(b) + ")/" + m;
  }
  // Slip: every step is undone, but in the order the function applied them: "x/m − b" instead of "(x − b)/m" (m > 0)
  function invSlipOrder(m, b) {
    return "x/" + m + plus(-b);
  }
  // Slip: the inverse read as a reciprocal, "1/(m x + b)"
  function invSlipRecip(m, b) {
    return "1/(" + linText(m, b) + ")";
  }
  // What f does to x, in order, and what undoing it does, in the reverse order: ["×4", "+5"], ["−5", "÷4"]
  function steps(m, b) {
    return [m < 0 ? "\u00d7(" + MINUS + Math.abs(m) + ")" : "\u00d7" + m, (b < 0 ? MINUS : "+") + Math.abs(b)];
  }
  function undoSteps(m, b) {
    return [(b < 0 ? "+" : MINUS) + Math.abs(b), "\u00f7" + (m < 0 ? "(" + MINUS + Math.abs(m) + ")" : m)];
  }
  // 1/n written for a plain-text label ("1/3")
  function ratText(n, d) {
    var g = gcd(n, d) || 1;
    n /= g;
    d /= g;
    if (d < 0) {
      n = -n;
      d = -d;
    }
    return d === 1 ? num(n) : num(n) + "/" + d;
  }
  // The inverse of x² on one side: the branch x ≥ 0 gives the positive root, x ≤ 0 the negative one
  function sqInverse(v, side) {
    return side >= 0 ? Math.sqrt(v) : -Math.sqrt(v);
  }
  // How many times the horizontal line y = k meets y = x² + c
  function hits(c, k) {
    return k > c ? 2 : k === c ? 1 : 0;
  }

  /* ---------- §3.2 polynomials and rational functions ---------- */
  function disc(a, b, c) {
    return Math.pow(b, 2) - 4 * (a * c);
  }
  // The real zeros of a x² + b x + c, in increasing order
  function zeros(a, b, c) {
    var d = disc(a, b, c);
    if (d < 0) return [];
    if (d === 0) return [clean(-b / (2 * a))];
    var s = Math.sqrt(d),
      r = [(-b - s) / (2 * a), (-b + s) / (2 * a)].map(clean);
    return r[0] <= r[1] ? r : [r[1], r[0]];
  }
  // " + 3x", " − x" for a term k·v that may be negative (k = 0 leaves it out)
  function term(k, v) {
    return k === 0 ? "" : (k > 0 ? " + " : " " + MINUS + " ") + (Math.abs(k) === 1 ? "" : Math.abs(k)) + v;
  }
  // x² − 4x + 6
  function quadText(b, c) {
    return "x" + sup(2) + term(b, "x") + plus(c);
  }
  // (x − r) for r > 0, (x + 2) for r = −2, x for r = 0
  function factorText(r) {
    return r === 0 ? "x" : "(x" + plus(-r) + ")";
  }
  // The product (x − r)(x − s) as x² + bx + c: b = −(r + s), c = r s
  function expand(r, s) {
    return { b: -(r + s), c: r * s };
  }
  // (x − r)(x − s) written out as x² + bx + c
  function expandText(r, s) {
    var e = expand(r, s);
    return quadText(e.b, e.c);
  }
  // R(x) = p(x) ÷ q(x) at the excluded input r: top (x − r)(x − s) with bottom (x − r) cancels completely: a hole.
  // Top (x + k) with bottom (x − r) and r + k ≠ 0 keeps a bottom factor: a vertical asymptote.
  function rationalKind(topAtR) {
    return topAtR === 0 ? "hole" : "asymptote";
  }
  // The most real zeros a polynomial of degree n can have
  function maxZeros(n) {
    return n;
  }
  function zeroWord(n) {
    return ["no real zeros", "one real zero", "two real zeros"][n];
  }

  /* ---------- §3.3 exponentials and logarithms ---------- */
  // log_a x, snapped when it is a whole number
  function logb(a, x) {
    var v = Math.log(x) / Math.log(a);
    return Math.abs(v - Math.round(v)) < 1e-9 ? Math.round(v) : v;
  }
  function pow(a, p) {
    return Math.pow(a, p);
  }
  function logText(a, x) {
    return "log" + sub(a) + " " + x;
  }
  // a^p as plain text: "2³", "5⁻²"
  function powText(a, p) {
    return a + sup(p);
  }
  // The two roots of x(x − d) = a^n, that is x² − d x − a^n = 0: [negative, positive]
  function logSumRoots(a, n, d) {
    var k = Math.pow(a, n),
      s = Math.sqrt(d * d + 4 * k);
    return [clean((d - s) / 2), clean((d + s) / 2)];
  }
  // log_a x + log_a (x − d), defined only for x > d (and x > 0)
  function logSum(a, d, x) {
    return x > Math.max(d, 0) ? logb(a, x) + logb(a, x - d) : NaN;
  }

  /* ---------- §3.4 angles and trigonometric functions ---------- */
  // Degrees as a fraction of π: [numerator, denominator] in lowest terms ([0, 1] for 0°)
  function degFrac(deg) {
    if (deg === 0) return [0, 1];
    var g = gcd(deg, 180);
    return [deg / g, 180 / g];
  }
  // n π ÷ d in lowest terms as plain text: "π", "2π/3", "−π/6", "0"
  function piText(n, d) {
    var g = gcd(n, d) || 1;
    n /= g;
    d /= g;
    if (n === 0) return "0";
    var top = Math.abs(n) === 1 ? "\u03c0" : Math.abs(n) + "\u03c0";
    return (n < 0 ? MINUS : "") + top + (d === 1 ? "" : "/" + d);
  }
  // The same for HTML, where a quotient is a stacked fraction (CORE-M1)
  function piHTML(n, d) {
    var g = gcd(n, d) || 1;
    n /= g;
    d /= g;
    if (n === 0) return "0";
    var top = Math.abs(n) === 1 ? "\u03c0" : Math.abs(n) + "\u03c0";
    return (n < 0 ? MINUS : "") + (d === 1 ? top : '<span class="frac"><span>' + top + "</span><span>" + d + "</span></span>");
  }
  // An angle in degrees as a multiple of π: 120 gives "2π/3"
  function degRad(deg) {
    return piText(deg, 180);
  }
  function degRadHTML(deg) {
    return piHTML(deg, 180);
  }
  // An angle in radians (a multiple of 15°) as plain text, "7π/6", else decimal radians
  function radText(t) {
    var deg = (t * 180) / PI;
    return Math.abs(deg - Math.round(deg)) < 1e-9 && Math.round(deg) % 15 === 0 ? degRad(Math.round(deg)) : num(t) + " rad";
  }
  function degToRad(deg) {
    return (deg * PI) / 180;
  }
  // 1 = positive, −1 = negative, 0 = zero, for (cos θ, sin θ)
  function signs(t) {
    var c = clean(Math.cos(t)),
      s = clean(Math.sin(t));
    return [c > 0 ? 1 : c < 0 ? -1 : 0, s > 0 ? 1 : s < 0 ? -1 : 0];
  }
  function signWord(s) {
    return s > 0 ? "positive" : s < 0 ? "negative" : "zero";
  }
  // Quadrant of an angle in degrees: "I" to "IV", "axis" when it lies on an axis
  function quadrantDeg(deg) {
    var d = ((deg % 360) + 360) % 360;
    if (d % 90 === 0) return "axis";
    return d < 90 ? "I" : d < 180 ? "II" : d < 270 ? "III" : "IV";
  }
  // The period of y = A sin(Bx): 2π ÷ |B|, as a multiple of π: [numerator, denominator]
  function periodFrac(B) {
    var k = Math.abs(B),
      g = gcd(2, k);
    return [2 / g, k / g];
  }
  function periodText(B) {
    var f = periodFrac(B),
      top = f[0] === 1 ? "\u03c0" : f[0] + "\u03c0";
    return top + (f[1] === 1 ? "" : "/" + f[1]);
  }
  function periodTextHTML(B) {
    var f = periodFrac(B),
      top = f[0] === 1 ? "\u03c0" : f[0] + "\u03c0";
    return f[1] === 1 ? top : '<span class="frac"><span>' + top + "</span><span>" + f[1] + "</span></span>";
  }
  function waveMax(A, D) {
    return Math.abs(A) + D;
  }
  function waveMin(A, D) {
    return D - Math.abs(A);
  }
  // "4 sin(3x) + 2"
  function waveText(A, B, D) {
    return (A === 1 ? "" : A === -1 ? MINUS : num(A) + " ") + "sin(" + (B === 1 ? "" : B) + "x)" + plus(D);
  }
  // An arc of length s along a circle with radius r turns through s ÷ r radians
  function arcAngle(s, r) {
    return s / r;
  }

  /* ---------- §3.5 trigonometric identities ---------- */
  // A wave is [amplitude, frequency multiplier, phase in degrees]. Plot inputs are in radians.
  function sineSum(alpha, beta) {
    return clean(Math.sin(alpha) * Math.cos(beta) + Math.cos(alpha) * Math.sin(beta));
  }
  function shiftedSine(wave, x) {
    return wave[0] * sineSum(wave[1] * x, degToRad(wave[2]));
  }
  function waveTotal(waves, x) {
    return clean(shiftedSine(waves[0], x) + shiftedSine(waves[1], x));
  }
  function heightPredictions(waves, x) {
    var a = shiftedSine(waves[0], x), b = shiftedSine(waves[1], x);
    return { a: a, b: b, total: clean(a + b), slips: [a, a + Math.abs(b)] };
  }
  function wavePeak(wave) {
    return [(PI / 2 - degToRad(wave[2])) / wave[1], wave[0]];
  }
  // For a shared multiplier B, collect the coefficients of sin(Bx) and cos(Bx).
  function oneSine(waves) {
    var p = clean(waves[0][0] * Math.cos(degToRad(waves[0][2])) + waves[1][0] * Math.cos(degToRad(waves[1][2]))),
      q = clean(waves[0][0] * Math.sin(degToRad(waves[0][2])) + waves[1][0] * Math.sin(degToRad(waves[1][2])));
    var phase = Math.atan2(q, p), rate = waves[0][1];
    return { p: p, q: q, amplitude: Math.hypot(p, q), rate: rate, phase: phase, peak: (PI / 2 - phase) / rate };
  }
  function amplitudeSlips(waves) {
    return [waves[0][0] + waves[1][0], Math.max(waves[0][0], waves[1][0])];
  }
  function oneSineText(sum) {
    if (!sum.amplitude) return "0";
    var rate = sum.rate === 1 ? "" : sum.rate,
      phase = radText(Math.abs(sum.phase)).replace(/ rad$/, ""),
      shift = phase === "0" ? "" : (sum.phase < 0 ? " " + MINUS + " " : " + ") + phase;
    return num(sum.amplitude) + " sin(" + rate + "x" + shift + ")";
  }
  // Sine plus for equal amplitudes: k sin(mean angle) cos(half difference).
  function sineProduct(waves) {
    var a = waves[0], b = waves[1];
    return {
      k: 2 * a[0],
      mean: [(a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
      difference: [(a[1] - b[1]) / 2, (a[2] - b[2]) / 2],
    };
  }
  function sineProductSlips(product) {
    return [
      { k: product.k, mean: product.difference, difference: product.mean },
      { k: product.k / 2, mean: product.mean, difference: product.difference },
    ];
  }
  function sineEnvelope(product, x) {
    return clean(product.k * Math.cos(product.difference[0] * x + degToRad(product.difference[1])));
  }
  function sineProductValue(product, x) {
    return shiftedSine([1, product.mean[0], product.mean[1]], x) * sineEnvelope(product, x);
  }
  // First positive zero of each factor when both rates are positive, as [numerator, denominator] times π.
  function firstFactorZeros(product) {
    function first(angle, period, factor) {
      var d = ((angle - factor[1]) % period + period) % period || period;
      return [2 * d, 360 * factor[0]];
    }
    var sine = first(0, 180, product.mean), cosine = first(90, 180, product.difference);
    return { sine: sine, cosine: cosine, slip: first(180, 360, product.difference) };
  }
  function piValue(fraction) {
    return PI * fraction[0] / fraction[1];
  }
  function waveAngle(rate, phase, html) {
    var x = html ? "<var>x</var>" : "x",
      phaseText = (html ? degRadHTML : degRad)(Math.abs(phase));
    return (rate === 1 ? "" : rate) + x + (phase === 0 ? "" : (phase < 0 ? " " + MINUS + " " : " + ") + phaseText);
  }
  function sineText(wave, html) {
    return (wave[0] === 1 ? "" : num(wave[0]) + " ") + "sin(" + waveAngle(wave[1], wave[2], html) + ")";
  }
  function sineProductText(product, html) {
    return num(product.k) + " sin(" + waveAngle(product.mean[0], product.mean[1], html) + ") cos(" +
      waveAngle(product.difference[0], product.difference[1], html) + ")";
  }

  /* ---------- §3.6 polar coordinates ---------- */
  function toCart(r, t) {
    return [clean(r * Math.cos(t)), clean(r * Math.sin(t))];
  }
  // [r, θ] with r ≥ 0 and θ in [0, 2π); the origin has no direction (θ = null)
  function toPolar(x, y) {
    x = clean(x);
    y = clean(y);
    if (x === 0 && y === 0) return [0, null];
    var t = Math.atan2(y, x);
    t = t < 0 ? t + TAU : t;
    return [Math.hypot(x, y), clean(TAU - t < 1e-12 ? 0 : t)];
  }
  // The acute angle between the ray and the horizontal axis, and the value a calculator gives for arctan(y ÷ x)
  function refAngle(x, y) {
    return Math.atan(Math.abs(y) / Math.abs(x));
  }
  function ratioAngle(x, y) {
    return x === 0 ? null : Math.atan(y / x);
  }
  // The same point with the radius sign flipped: (−r, θ + π)
  function flipPolar(r, deg) {
    return [-r, (deg + 180) % 360];
  }
  function samePoint(r1, deg1, r2, deg2) {
    var a = toCart(r1, degToRad(deg1)),
      b = toCart(r2, degToRad(deg2));
    return near(a[0], b[0], 1e-9) && near(a[1], b[1], 1e-9);
  }
  // Exact (cos, sin) for multiples of 30° and 45°, as components {s, n, q, d}: value = s · n · √q ÷ d
  var EXACT = {
    0: [[1, 1, 1, 1], [0, 0, 1, 1]], 30: [[1, 1, 3, 2], [1, 1, 1, 2]], 45: [[1, 1, 2, 2], [1, 1, 2, 2]], 60: [[1, 1, 1, 2], [1, 1, 3, 2]],
    90: [[0, 0, 1, 1], [1, 1, 1, 1]], 120: [[-1, 1, 1, 2], [1, 1, 3, 2]], 135: [[-1, 1, 2, 2], [1, 1, 2, 2]], 150: [[-1, 1, 3, 2], [1, 1, 1, 2]],
    180: [[-1, 1, 1, 1], [0, 0, 1, 1]], 210: [[-1, 1, 3, 2], [-1, 1, 1, 2]], 225: [[-1, 1, 2, 2], [-1, 1, 2, 2]], 240: [[-1, 1, 1, 2], [-1, 1, 3, 2]],
    270: [[0, 0, 1, 1], [-1, 1, 1, 1]], 300: [[1, 1, 1, 2], [-1, 1, 3, 2]], 315: [[1, 1, 2, 2], [-1, 1, 2, 2]], 330: [[1, 1, 3, 2], [-1, 1, 1, 2]],
  };
  // r cos θ and r sin θ as exact text for whole r when the angle is a multiple of 30° or 45° ("−2", "2√3"), else null.
  // r must make each coefficient whole (an even r for the halves), which the lab's numbers guarantee.
  function exactCoords(r, deg) {
    var e = EXACT[((deg % 360) + 360) % 360];
    if (!e) return null;
    var out = e.map(function (c) {
      if (c[0] === 0) return "0";
      var k = (Math.abs(r) * c[1]) / c[3];
      if (Math.abs(k - Math.round(k)) > 1e-9) return null;
      k = Math.round(k);
      var s = (c[0] * (r < 0 ? -1 : 1) < 0 ? MINUS : "") + (c[2] > 1 ? (k === 1 ? "" : k) + "\u221a" + c[2] : k);
      return s;
    });
    return out[0] === null || out[1] === null ? null : out;
  }
  // (cos, sin) of a multiple of 30 or 45 degrees as exact text: ["\u22121/2", "\u221a3/2"]; null for any other angle
  function exactTrig(deg) {
    var e = EXACT[((deg % 360) + 360) % 360];
    if (!e) return null;
    return e.map(function (c) {
      if (c[0] === 0) return "0";
      var body = c[2] > 1 ? "\u221a" + c[2] : "1";
      return (c[0] < 0 ? MINUS : "") + body + (c[3] > 1 ? "/" + c[3] : "");
    });
  }
  function polarText(r, deg) {
    return "(" + num(r) + ", " + degRad(deg) + ")";
  }

  var api = {
    PI: PI, TAU: TAU, clean: clean, near: near, gcd: gcd, num: num, sup: sup, sub: sub, plus: plus, pt: pt,
    lin: lin, linInv: linInv, linText: linText, invText: invText, invSlipSign: invSlipSign, invSlipOrder: invSlipOrder, invSlipRecip: invSlipRecip,
    steps: steps, undoSteps: undoSteps, ratText: ratText, sqInverse: sqInverse, hits: hits,
    disc: disc, zeros: zeros, quadText: quadText, factorText: factorText, expand: expand, expandText: expandText, rationalKind: rationalKind,
    maxZeros: maxZeros, zeroWord: zeroWord,
    logb: logb, pow: pow, logText: logText, powText: powText, logSumRoots: logSumRoots, logSum: logSum,
    degFrac: degFrac, piText: piText, piHTML: piHTML, degRad: degRad, degRadHTML: degRadHTML, radText: radText, degToRad: degToRad, signs: signs, signWord: signWord,
    quadrantDeg: quadrantDeg, periodFrac: periodFrac, periodText: periodText, periodTextHTML: periodTextHTML, waveMax: waveMax, waveMin: waveMin,
    waveText: waveText, arcAngle: arcAngle,
    sineSum: sineSum, shiftedSine: shiftedSine, waveTotal: waveTotal, wavePeak: wavePeak, oneSine: oneSine, oneSineText: oneSineText,
    sineProduct: sineProduct, sineEnvelope: sineEnvelope, sineProductValue: sineProductValue, firstFactorZeros: firstFactorZeros, piValue: piValue,
    heightPredictions: heightPredictions, amplitudeSlips: amplitudeSlips, sineProductSlips: sineProductSlips,
    sineText: sineText, sineProductText: sineProductText,
    toCart: toCart, toPolar: toPolar, refAngle: refAngle, ratioAngle: ratioAngle, flipPolar: flipPolar, samePoint: samePoint, exactCoords: exactCoords, exactTrig: exactTrig, polarText: polarText,
  };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MATHS3 = api;
})(this);
