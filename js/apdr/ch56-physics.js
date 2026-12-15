/* APDR Chapter 34a calculations reused by the combined lab and its tests. */
(function (root) {
  var I = root.APDR3, F = root.APDR4;
  if (typeof module === "object" && module.exports) {
    I = require("./ch3-physics.js");
    F = require("./ch4-physics.js");
  }

  // Column-by-column addition of equal-width patterns. Index 0 is the leftmost bit; carries[i] is the carry into column i.
  function addColumns(left, right) {
    var a = String(left), b = String(right), n = a.length;
    if (!n || b.length !== n || !/^[01]+$/.test(a + b)) throw new RangeError("operands must be bit patterns of equal width");
    var sum = new Array(n), carries = new Array(n), carry = 0;
    for (var i = n - 1; i >= 0; i--) {
      carries[i] = carry;
      var t = Number(a[i]) + Number(b[i]) + carry;
      sum[i] = String(t % 2); carry = t > 1 ? 1 : 0;
    }
    return { a: a, b: b, sum: sum, carries: carries, carryOut: carry };
  }

  var api = {
    decodeInteger: function (bits, encoding, bias) { return I.decodeInteger(bits, encoding, bias); },
    convert: function (value, from, to) { return I.convert(value, from, to); },
    encodeBcd: function (value) { return I.encodeBcd(value); },
    unsignedArithmetic: function (a, b, op) { return I.unsignedArithmetic(a, b, op); },
    twosArithmetic: function (a, b, op) { return I.twosArithmetic(a, b, op); },
    fractionValue: function (bits) { return F.fractionValue(bits); },
    fractionBits: function (value, limit) { return F.fractionBits(value, limit); },
    spacing: function (exponent, precision) { return F.spacing(exponent, precision); },
    decodeSingle: function (hex) { return F.decodeSingle(hex); },
    addColumns: addColumns,
    cancellation: F.cancellation,
    stableQuadratic: F.stableQuadratic,
    subtractExactBySterbenz: F.subtractExactBySterbenz,
    averageAccessTime: function (hit, miss, lower) {
      hit = Number(hit); miss = Number(miss); lower = Number(lower);
      if (![hit, miss, lower].every(Number.isFinite) || hit < 0 || lower < 0 || miss < 0 || miss > 1) throw new RangeError("times must be non-negative and miss rate must be from 0 to 1");
      return hit + miss * lower;
    },
    cacheSet: function (address, lineSize, sets) {
      address = Number(address); lineSize = Number(lineSize); sets = Number(sets);
      if (![address, lineSize, sets].every(Number.isSafeInteger) || address < 0 || lineSize < 1 || sets < 1) throw new RangeError("use a non-negative safe address and positive integer cache sizes");
      return Math.floor(address / lineSize) % sets;
    },
    mesiRead: function (state, otherCacheHasCopy = false) {
      if (!["M", "E", "S", "I"].includes(state)) throw new RangeError("state must be M, E, S, or I");
      return state === "I" ? (otherCacheHasCopy ? "S" : "E") : state;
    },
    storeBufferingAllowsZero: function (model) {
      if (!["SC", "TSO", "weak"].includes(model)) throw new RangeError("model must be SC, TSO, or weak");
      return model !== "SC";
    },
  };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.APDR56 = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
