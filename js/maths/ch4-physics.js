/* Mathematics Chapter 4 (complex numbers): the calculations behind the lab, with no DOM. A complex number is a
   pair [re, im]. Conventions follow the guide: the principal argument lies in (−π, π], and De Moivre, the roots
   and the exponential use the formulas of §4.3 to §4.6. Browser global MATHS4; node: module.exports. */
(function (root) {
  var TAU = 2 * Math.PI,
    EPS = 1e-9;

  // Values that are zero up to rounding (for example sin π) are snapped to 0, so −0 and 1e-16 never leak out.
  function clean(v) {
    return Math.abs(v) < 1e-12 ? 0 : v;
  }
  function pt(re, im) {
    return [clean(re), clean(im)];
  }
  function add(z, w) {
    return pt(z[0] + w[0], z[1] + w[1]);
  }
  function sub(z, w) {
    return pt(z[0] - w[0], z[1] - w[1]);
  }
  function mul(z, w) {
    return pt(z[0] * w[0] - z[1] * w[1], z[0] * w[1] + z[1] * w[0]);
  }
  function conj(z) {
    return pt(z[0], -z[1]);
  }
  function abs(z) {
    return Math.hypot(z[0], z[1]);
  }
  // z ÷ w = z w̄ ÷ |w|²; the caller keeps w ≠ 0
  function div(z, w) {
    var d = w[0] * w[0] + w[1] * w[1],
      t = mul(z, conj(w));
    return pt(t[0] / d, t[1] / d);
  }
  function fromPolar(r, t) {
    return pt(r * Math.cos(t), r * Math.sin(t));
  }
  // Brings an angle into (−π, π]
  function wrapPi(t) {
    var w = t % TAU;
    if (w > Math.PI + EPS) w -= TAU;
    else if (w <= -Math.PI + EPS) w += TAU;
    return Math.abs(w - Math.PI) < EPS ? Math.PI : w;
  }
  // Principal argument in (−π, π]; z = 0 has none (null). A negative real number gives π, never −π.
  function arg(z) {
    var a = clean(z[0]),
      b = clean(z[1]);
    if (a === 0 && b === 0) return null;
    if (b === 0) return a > 0 ? 0 : Math.PI;
    return Math.atan2(b, a);
  }
  // arctan(b ÷ a) on its own, the value a calculator gives before the quadrant is read; null when a = 0
  function arctanRatio(z) {
    return clean(z[0]) === 0 ? null : Math.atan(z[1] / z[0]);
  }
  // "I", "II", "III", "IV" with the guide's rule for the axes: a > 0 and b = 0 is I, a < 0 and b = 0 is II,
  // a = 0 is "axis" (the imaginary-axis rule)
  function quadrant(z) {
    var a = clean(z[0]),
      b = clean(z[1]);
    if (a === 0) return "axis";
    if (a > 0) return b >= 0 ? "I" : "IV";
    return b >= 0 ? "II" : "III";
  }
  // z^n by De Moivre's formula, n a whole number
  function pow(z, n) {
    var r = abs(z);
    return r === 0 ? [0, 0] : fromPolar(Math.pow(r, n), n * arg(z));
  }
  // The n roots of z (z ≠ 0), principal root first, counterclockwise: w_k = r^(1/n) e^{i(θ + 2πk)/n}
  function roots(z, n) {
    var r = Math.pow(abs(z), 1 / n),
      t = arg(z),
      out = [];
    for (var k = 0; k < n; k++) out.push(fromPolar(r, (t + TAU * k) / n));
    return out;
  }
  // The n-th roots of unity ω_k = e^{2πik/n}
  function unity(n) {
    var out = [];
    for (var k = 0; k < n; k++) out.push(fromPolar(1, (TAU * k) / n));
    return out;
  }
  // e^{x+iy} = e^x (cos y + i sin y)
  function exp(z) {
    return fromPolar(Math.exp(z[0]), z[1]);
  }
  // W is fixed. Multiplying it by e^(iωt) turns the arrow, and its real part is the wave at time t.
  function phasorAt(w, omega, t) {
    return mul(w, fromPolar(1, omega * t));
  }
  function period(omega) {
    return TAU / omega;
  }
  // Series RLC in ohms, with ω in rad/s, L in H and C in F. The caller keeps ω and C positive.
  function seriesImpedance(r, l, c, omega) {
    var resistor = [r, 0],
      coil = [0, omega * l],
      capacitor = [0, -1 / (omega * c)];
    return { resistor: resistor, coil: coil, capacitor: capacitor, total: add(add(resistor, coil), capacitor) };
  }
  // i^k for a whole number k ≥ 0: divide the exponent by 4 and keep the remainder
  function iPower(k) {
    return [[1, 0], [0, 1], [-1, 0], [0, -1]][((k % 4) + 4) % 4];
  }
  function near(z, w, eps) {
    return Math.abs(z[0] - w[0]) <= (eps || 1e-6) && Math.abs(z[1] - w[1]) <= (eps || 1e-6);
  }

  /* ---------- Text for the lab: all numbers on the page go through these ---------- */
  var MINUS = "\u2212";
  // A real number to two decimals, trailing zeros dropped, with the typographic minus
  function num(v) {
    var s = String(Math.round(v * 100) / 100);
    if (s === "-0") s = "0";
    return s.replace("-", MINUS);
  }
  // a + bi written as the guide writes it: "5 − 5i", "−i", "3", "2i"
  function cx(z) {
    var a = Math.round(clean(z[0]) * 100) / 100,
      b = Math.round(clean(z[1]) * 100) / 100;
    function im(v) {
      var m = Math.abs(v);
      return (m === 1 ? "" : num(m)) + "i";
    }
    if (b === 0) return num(a);
    if (a === 0) return (b < 0 ? MINUS : "") + im(b);
    return num(a) + (b < 0 ? " " + MINUS + " " : " + ") + im(b);
  }
  // An angle as a fraction of π when it is one, otherwise decimal radians: [sign, numerator, denominator] or null
  function fraction(t) {
    var qs = [1, 2, 3, 4, 5, 6, 8, 10, 12];
    for (var i = 0; i < qs.length; i++) {
      var p = (t / Math.PI) * qs[i];
      if (Math.abs(p - Math.round(p)) < 1e-9) {
        var n = Math.round(p),
          d = qs[i],
          g = gcd(Math.abs(n), d);
        return [n < 0 ? -1 : 1, Math.abs(n) / g, d / g];
      }
    }
    return null;
  }
  function gcd(a, b) {
    return b === 0 ? Math.max(a, 1) : gcd(b, a % b);
  }
  function piTerm(n) {
    return n === 1 ? "π" : n + "π";
  }
  // Plain text: "5π/6", "−π/2", "π", "0", "2.5 rad"
  function ang(t) {
    var f = fraction(t);
    if (!f) return num(t) + " rad";
    if (f[1] === 0) return "0";
    return (f[0] < 0 ? MINUS : "") + piTerm(f[1]) + (f[2] === 1 ? "" : "/" + f[2]);
  }
  // The same for HTML, where a quotient is a stacked fraction (CORE-M1)
  function angHTML(t) {
    var f = fraction(t);
    if (!f) return num(t) + " rad";
    if (f[1] === 0) return "0";
    return (f[0] < 0 ? MINUS : "") + (f[2] === 1 ? piTerm(f[1]) : '<span class="frac"><span>' + piTerm(f[1]) + "</span><span>" + f[2] + "</span></span>");
  }
  // Radius and angle, in words
  function polarText(r, t) {
    return "radius " + num(r) + ", angle " + ang(t);
  }
  // sqrt text for a modulus: exact when the square is a whole number, "√13 ≈ 3.61"; plain "5" when it is whole
  function sqrtText(sq) {
    var s = Math.sqrt(sq);
    if (Math.abs(s - Math.round(s)) < 1e-9) return String(Math.round(s));
    return "\u221a" + Math.round(sq) + " \u2248 " + num(s);
  }

  var api = {
    TAU: TAU, add: add, sub: sub, mul: mul, div: div, conj: conj, abs: abs, arg: arg, arctanRatio: arctanRatio, quadrant: quadrant,
    fromPolar: fromPolar, wrapPi: wrapPi, pow: pow, roots: roots, unity: unity, exp: exp, iPower: iPower, near: near,
    phasorAt: phasorAt, period: period, seriesImpedance: seriesImpedance,
    num: num, cx: cx, ang: ang, angHTML: angHTML, polarText: polarText, sqrtText: sqrtText,
  };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MATHS4 = api;
})(this);
