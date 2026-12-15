/* APDR Chapter 4 floating-point calculations, shared by the lab and tests. */
(function (root) {
  // Round a positive rational at the target binary precision, including the subnormal grid.
  function roundBinary(n, d, precision, minExponent, maxExponent) {
    if (n === 0n) return 0;
    var e = n.toString(2).length - d.toString(2).length;
    if (e >= 0 ? n < (d << BigInt(e)) : (n << BigInt(-e)) < d) e--;
    if (e > maxExponent) return Infinity;
    var unit = Math.max(e, minExponent) - precision + 1;
    if (unit < 0) n <<= BigInt(-unit);
    else d <<= BigInt(unit);
    var q = n / d, twice = 2n * (n % d);
    if (twice > d || (twice === d && q % 2n !== 0n)) q++;
    if (e === maxExponent && q === (1n << BigInt(precision))) return Infinity;
    return Number(q) * 2 ** unit;
  }

  function binaryValue(text) {
    var bits = String(text).trim();
    if (!/^(?:[01]+(?:\.[01]+)?|\.[01]+)$/.test(bits)) throw new RangeError("enter a binary numeral");
    var parts = bits.split(".");
    return roundBinary(BigInt("0b" + parts.join("")), 1n << BigInt((parts[1] || "").length), 53, -1022, 1023);
  }

  function fractionValue(text) {
    var bits = String(text).trim();
    if (!/^[01]*\.[01]+$/.test(bits)) throw new RangeError("enter a binary fraction such as 0.101");
    return binaryValue(bits);
  }

  function fractionBits(value, limit) {
    var n = Number(value), max = Number(limit == null ? 24 : limit);
    if (!String(value).trim() || !Number.isInteger(max) || max < 1 || max > 64) {
      throw new RangeError("fraction must be from 0 up to 1 and bit limit from 1 to 64");
    }
    if (typeof value === "string") {
      var r = decimalParts(value), divisor = 10n ** BigInt(Math.max(0, -r.power)), remainder = r.coefficient;
      if (remainder < 0n || remainder >= divisor) throw new RangeError("fraction must be from 0 up to 1");
      var out = "";
      for (var j = 0; j < max && remainder !== 0n; j++) {
        remainder *= 2n;
        out += String(remainder / divisor);
        remainder %= divisor;
      }
      return { bits: out, exact: remainder === 0n, remainder: roundBinary(remainder, divisor, 53, -1022, 1023) };
    }
    if (!Number.isFinite(n) || n < 0 || n >= 1) throw new RangeError("fraction must be from 0 up to 1");
    var bits = "", rest = n;
    for (var i = 0; i < max && rest !== 0; i++) {
      rest *= 2;
      var bit = Math.floor(rest);
      bits += bit;
      rest -= bit;
    }
    return { bits: bits, exact: rest === 0, remainder: rest };
  }

  // Long division by 2 for numerator/denominator in (0, 1): stops at zero or when a remainder returns.
  function remainderSteps(numerator, denominator) {
    if (!Number.isSafeInteger(numerator) || !Number.isSafeInteger(denominator) || numerator < 0 || denominator <= numerator) throw new RangeError("use whole numbers with 0 ≤ numerator < denominator");
    var seen = new Map(), steps = [], r = BigInt(numerator), d = BigInt(denominator);
    while (r !== 0n && !seen.has(r)) {
      if (steps.length === 10000) throw new RangeError("this lab shows at most 10 000 remainder steps");
      seen.set(r, steps.length);
      var doubled = r * 2n, bit = doubled >= d ? 1 : 0;
      steps.push({ remainder: Number(r) / denominator, bit: bit });
      r = doubled - BigInt(bit) * d;
    }
    return { steps: steps, repeatsFrom: r === 0n ? null : seen.get(r), next: Number(r) / denominator };
  }

  function spacing(exponent, precision) {
    var e = Number(exponent), p = Number(precision);
    if (!Number.isInteger(e) || !Number.isInteger(p) || p < 1 || p > 53) throw new RangeError("use an integer exponent and precision from 1 to 53");
    return Math.pow(2, e - p + 1);
  }

  function scientificParts(value) {
    if (value === 0) return { significand: 0, exponent: 0, text: "0" };
    var text = Number(value).toExponential(), pieces = text.split("e");
    return { significand: Number(pieces[0]), exponent: Number(pieces[1]), text: text };
  }

  var DECIMAL = /^([+-]?)(\d*\.?\d+|\d+\.)(?:e([+-]?\d+))?$/i;
  function decimalParts(value) {
    var m = DECIMAL.exec(String(value).trim());
    if (!m) throw new RangeError("enter a finite decimal number");
    var parts = m[2].split("."), power = Number(m[3] || 0) - (parts[1] || "").length;
    var coefficient = BigInt(m[1] + parts.join(""));
    if (coefficient !== 0n && Math.abs(power) > 10000) throw new RangeError("decimal scale is outside the lab's range");
    return { coefficient: coefficient, power: coefficient === 0n ? 0 : power };
  }
  function decimalSum(a, b) {
    var power = Math.min(a.power, b.power);
    return { coefficient: a.coefficient * 10n ** BigInt(a.power - power) + b.coefficient * 10n ** BigInt(b.power - power), power: power };
  }
  function decimalRound(a, precision) {
    var sign = a.coefficient < 0n ? -1n : 1n, n = a.coefficient * sign;
    var drop = n.toString().length - precision;
    if (drop <= 0) return a;
    var divisor = 10n ** BigInt(drop);
    return { coefficient: sign * ((n + divisor / 2n) / divisor), power: a.power + drop };
  }
  function decimalScientific(a) {
    if (a.coefficient === 0n) return scientificParts(0);
    var sign = a.coefficient < 0n ? "-" : "", digits = String(a.coefficient).replace(/^-/, "");
    var exponent = a.power + digits.length - 1, tail = digits.slice(1).replace(/0+$/, "");
    var mantissa = sign + digits[0] + (tail ? "." + tail : "");
    return { significand: Number(mantissa), exponent: exponent, text: mantissa + "e" + (exponent >= 0 ? "+" : "") + exponent };
  }

  function scientificOperation(m1, e1, m2, e2, operation, precision) {
    var a = Number(m1), b = Number(m2), x = Number(e1), y = Number(e2), p = Number(precision);
    if (![a, b, x, y, p].every(Number.isFinite) || a < 0 || b < 0 || !String(e1).trim() || !String(e2).trim() || !Number.isInteger(x) || !Number.isInteger(y) || !Number.isInteger(p) || p < 1 || p > 15) {
      throw new RangeError("use non-negative significands, integer exponents, and 1 to 15 significant digits");
    }
    if (operation !== "add" && operation !== "multiply") throw new RangeError("operation must be add or multiply");
    if (Math.abs(x) > 1000 || Math.abs(y) > 1000) throw new RangeError("use exponents from −1000 to 1000");
    var left = decimalParts(m1), right = decimalParts(m2), exact, aligned = null, exponent = null;
    if (left.coefficient < 0n || right.coefficient < 0n) throw new RangeError("use non-negative significands");
    left.power += x; right.power += y;
    if (operation === "add") {
      exponent = Math.max(x, y);
      aligned = [left, right].map(function (v) { return Number(v.coefficient + "e" + (v.power - exponent)); });
      exact = decimalSum(left, right);
    } else {
      exact = { coefficient: left.coefficient * right.coefficient, power: left.power + right.power };
    }
    var exactScientific = decimalScientific(exact), roundedScientific = decimalScientific(decimalRound(exact, p));
    return { exact: Number(exactScientific.text), rounded: Number(roundedScientific.text), exactScientific: exactScientific, roundedScientific: roundedScientific, aligned: aligned, exponent: exponent };
  }

  function parseDecimal(text) {
    var s = String(text).trim();
    if (/^[+-]?nan$/i.test(s)) return NaN;
    if (!DECIMAL.test(s) && !/^[+-]?Infinity$/i.test(s)) throw new RangeError("enter a decimal number");
    return Number(s.replace(/infinity/i, "Infinity"));
  }

  function float32(value) {
    var n = typeof value === "string" ? parseDecimal(value) : Number(value);
    if (typeof value === "string" && Number.isFinite(n) && Math.abs(n) >= 2 ** -151 && Math.abs(n) <= 2 ** 129) {
      var r = decimalParts(value), sign = r.coefficient < 0n ? -1 : 1;
      var numerator = BigInt(sign) * r.coefficient * 10n ** BigInt(Math.max(0, r.power));
      n = sign * roundBinary(numerator, 10n ** BigInt(Math.max(0, -r.power)), 24, -126, 127);
    }
    var buffer = new ArrayBuffer(4), view = new DataView(buffer);
    view.setFloat32(0, n, false);
    return decodeSingle(view.getUint32(0, false).toString(16).padStart(8, "0"));
  }

  function classifySingle(sign, exponent, fraction) {
    var s = Number(sign), e = typeof exponent === "string" ? parseInt(exponent, 2) : Number(exponent), f;
    if (typeof exponent === "string" && !/^[01]{8}$/.test(exponent)) throw new RangeError("exponent must be eight bits");
    if (typeof fraction === "string") {
      if (!/^[01]{23}$/.test(fraction)) throw new RangeError("fraction must be 23 bits");
      f = parseInt(fraction, 2);
    } else f = Number(fraction);
    if ((s !== 0 && s !== 1) || !Number.isInteger(e) || e < 0 || e > 255 || !Number.isInteger(f) || f < 0 || f > 0x7fffff) {
      throw new RangeError("invalid single-precision fields");
    }
    if (e === 0) return f === 0 ? (s ? "negative zero" : "positive zero") : "denormalised";
    if (e === 255) return f === 0 ? (s ? "negative infinity" : "positive infinity") : "NaN";
    return "normalised";
  }

  function decodeSingle(hex) {
    var h = String(hex).trim().replace(/^0x/i, "");
    if (!/^[0-9a-f]{8}$/i.test(h)) throw new RangeError("enter exactly eight hexadecimal digits");
    var word = parseInt(h, 16), sign = word >>> 31, exponent = (word >>> 23) & 255, fraction = word & 0x7fffff,
      buffer = new ArrayBuffer(4), view = new DataView(buffer);
    view.setUint32(0, word, false);
    return {
      value: view.getFloat32(0, false),
      hex: h.toUpperCase(),
      sign: String(sign),
      exponent: exponent.toString(2).padStart(8, "0"),
      fraction: fraction.toString(2).padStart(23, "0"),
      significand: exponent === 255 ? null : (exponent === 0 ? "0." : "1.") + fraction.toString(2).padStart(23, "0"),
      classification: classifySingle(sign, exponent, fraction),
    };
  }

  function normalizedBinary(value, limit) {
    var n = Number(value), max = Number(limit == null ? 24 : limit);
    if (!Number.isFinite(n) || n <= 0 || !Number.isInteger(max) || max < 1 || max > 64) throw new RangeError("use a positive finite number and a bit limit from 1 to 64");
    var exponent = Math.min(1023, Math.floor(Math.log2(n))), significand = n / Math.pow(2, exponent);
    if (significand < 1) { exponent--; significand *= 2; }
    var fraction = fractionBits(significand - 1, max);
    return { significand: "1." + (fraction.bits || "0"), exponent: exponent, exact: fraction.exact };
  }

  function singleAdd(left, right) {
    var a = float32(left), b = float32(right);
    if (a.classification !== "normalised" || b.classification !== "normalised" || a.sign !== "0" || b.sign !== "0") {
      throw new RangeError("IEEE addition sandbox needs positive normalised single-precision operands");
    }
    var ea = parseInt(a.exponent, 2) - 127, eb = parseInt(b.exponent, 2) - 127,
      ma = binaryValue("1." + a.fraction), mb = binaryValue("1." + b.fraction), exponent = Math.max(ea, eb),
      aligned = [ma * Math.pow(2, ea - exponent), mb * Math.pow(2, eb - exponent)],
      sum = aligned[0] + aligned[1], normalized = normalizedBinary(sum, 24), result = float32(a.value + b.value);
    var leftLarger = a.value >= b.value, short = function (word) { return word.significand.replace(/0+$/, "").replace(/\.$/, ".0"); };
    return { left: a, right: b, exponentDifference: Math.abs(ea - eb), exponent: exponent, aligned: aligned, sum: sum,
      larger: { value: (leftLarger ? a : b).value, significand: short(leftLarger ? a : b) },
      smaller: { value: (leftLarger ? b : a).value, significand: short(leftLarger ? b : a) },
      significand: normalized.significand, resultExponent: exponent + normalized.exponent, result: result, exactSum: a.value + b.value };
  }

  function cancellation(x = "0.123456789", y = "0.123451234") {
    var a = decimalParts(x), b = decimalParts(y);
    var roundedA = decimalRound(a, 5), roundedB = decimalRound(b, 5);
    var exact = decimalSum(a, { coefficient: -b.coefficient, power: b.power });
    var stored = decimalSum(roundedA, { coefficient: -roundedB.coefficient, power: roundedB.power });
    if (exact.coefficient === 0n) throw new RangeError("use distinct finite values");
    var error = decimalSum(stored, { coefficient: -exact.coefficient, power: exact.power });
    var magnitude = function (n) { return n < 0n ? -n : n; };
    var scale = error.power - exact.power;
    var numerator = magnitude(error.coefficient) * 10n ** BigInt(Math.max(0, scale));
    var denominator = magnitude(exact.coefficient) * 10n ** BigInt(Math.max(0, -scale));
    return { exact: Number(decimalScientific(exact).text), stored: Number(decimalScientific(stored).text),
      relativeError: roundBinary(numerator, denominator, 53, -1022, 1023),
      roundedInputs: [decimalScientific(roundedA).text, decimalScientific(roundedB).text] };
  }

  // Every finite binary64 value is an integer multiple of 2^-1074.
  function doubleUnits(value) {
    var v = new DataView(new ArrayBuffer(8));
    v.setFloat64(0, value);
    var bits = v.getBigUint64(0), e = Number((bits >> 52n) & 2047n), f = bits & ((1n << 52n) - 1n);
    var units = e === 0 ? f : ((1n << 52n) | f) << BigInt(e - 1);
    return bits >> 63n ? -units : units;
  }
  function dyadic(n, exponent) {
    var sign = n < 0n ? -1 : 1;
    var numerator = n * BigInt(sign) << BigInt(Math.max(0, exponent));
    return sign * roundBinary(numerator, 1n << BigInt(Math.max(0, -exponent)), 53, -1022, 1023);
  }
  function stableQuadratic(a, b, c) {
    if ([a, b, c].some(function (v) { return typeof v === "string" && !v.trim(); })) throw new RangeError("enter all three coefficients");
    a = Number(a); b = Number(b); c = Number(c);
    if (![a, b, c].every(Number.isFinite) || a === 0) throw new RangeError("use finite coefficients with a non-zero a");
    if (b === 0 && c === 0) return { discriminant: 0, q: 0, roots: [0, 0] };
    var A = doubleUnits(a), B = doubleUnits(b), C = doubleUnits(c);
    var D = B * B - 4n * A * C;
    if (D < 0n) throw new RangeError("this lab requires real roots");
    var exponent = function (n) { return (n < 0n ? -n : n).toString(2).length - 1; };
    // Scale q, a and c separately so a rounded zero or infinity cannot spoil either division.
    var de = exponent(D), qe = Math.max(exponent(B), Math.floor(de / 2));
    var q = -0.5 * (dyadic(B, -qe) + (b < 0 ? -1 : 1) * Math.sqrt(dyadic(D, -2 * qe)));
    var ae = exponent(A), ce = exponent(C);
    var first = dyadic(doubleUnits(q / dyadic(A, -ae)), qe - ae - 1074);
    var second = c === 0 ? 0 : dyadic(doubleUnits(dyadic(C, -ce) / q), ce - qe - 1074);
    var discriminant = dyadic(D, -2148);
    if (D !== 0n && (!Number.isFinite(discriminant) || discriminant === 0)) {
      discriminant = dyadic(D, -de).toPrecision(7) + " × 2^" + (de - 2148);
    }
    return { discriminant: discriminant, q: dyadic(doubleUnits(q), qe - 2148), roots: [first, second] };
  }
  function subtractExactBySterbenz(x, y) {
    x = Number(x); y = Number(y);
    if (![x, y].every(Number.isFinite) || !(x > 0 && y > 0 && y <= 2 * x && x <= 2 * y)) throw new RangeError("positive finite inputs must satisfy y/2 ≤ x ≤ 2y");
    return x - y;
  }

  var api = {
    binaryValue: binaryValue,
    fractionValue: fractionValue,
    fractionBits: fractionBits,
    remainderSteps: remainderSteps,
    parseDecimal: parseDecimal,
    spacing: spacing,
    scientificParts: scientificParts,
    scientificOperation: scientificOperation,
    float32: float32,
    decodeSingle: decodeSingle,
    classifySingle: classifySingle,
    normalizedBinary: normalizedBinary,
    singleAdd: singleAdd,
    cancellation: cancellation,
    stableQuadratic: stableQuadratic,
    subtractExactBySterbenz: subtractExactBySterbenz,
  };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.APDR4 = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
