/* Mathematics Chapter 2 lab calculations. No DOM: browser global MATHS2 and node exports. */
(function (root) {
  "use strict";
  function interval(a, r) { return [a - r, a + r]; }
  function binaryPlaces(bits) {
    return Array.from(bits, function (bit, i) {
      var weight = Math.pow(2, bits.length - 1 - i);
      return { bit: +bit, weight: weight, value: +bit * weight };
    });
  }
  function binaryValue(bits) {
    return binaryPlaces(bits).reduce(function (total, place) { return total + place.value; }, 0);
  }
  // Positions here are zero-based from the left, as in the displayed bit rows.
  function flipBits(bits, positions) {
    return Array.from(bits, function (bit, i) {
      return positions.indexOf(i) === -1 ? bit : 1 - Number(bit);
    }).join("");
  }
  function addBits(left, right) {
    var width = Math.max(left.length, right.length);
    var aBits = left.padStart(width, "0"), bBits = right.padStart(width, "0");
    var columns = [], carry = 0, digits = "", xor = "", either = "";
    for (var i = width - 1; i >= 0; i--) {
      var a = +aBits[i], b = +bBits[i], total = a + b + carry;
      var s = total % 2, d = Math.floor(total / 2), noCarry = (a + b) % 2;
      columns.push({ a: a, b: b, c: carry, d: d, s: s, xor: noCarry });
      digits = s + digits;
      xor = noCarry + xor;
      either = Math.max(a, b) + either;
      carry = d;
    }
    return { columns: columns, sum: (carry + digits).replace(/^0+(?=[01])/, ""), digits: digits, xor: xor, either: either };
  }
  function parityTrace(bits) {
    var total = 0;
    return Array.from(bits, function (bit) {
      total = (total + Number(bit)) % 2;
      return total;
    });
  }
  function parityBit(bits) { return parityTrace(bits).pop() || 0; }
  function sumRange(start, end, term) {
    var total = 0;
    for (var k = start; k <= end; k++) total += term(k);
    return total;
  }
  // Build row n of Pascal's triangle by adding neighbours, as the guide does.
  function pascalRow(n) {
    var row = [1];
    for (var i = 1; i <= n; i++) {
      var next = [1];
      for (var j = 1; j < i; j++) next.push(row[j - 1] + row[j]);
      next.push(1);
      row = next;
    }
    return row;
  }
  function choose(n, k) { return k < 0 || k > n ? 0 : pascalRow(n)[k]; }
  // Return one exact construction, preferring more 5 stamps; null means impossible.
  function stampRepresentation(n) {
    for (var fives = Math.floor(n / 5); fives >= 0; fives--) {
      var rest = n - 5 * fives;
      if (rest >= 0 && rest % 4 === 0) return { four: rest / 4, five: fives };
    }
    return null;
  }
  function stampRepresentable(n) { return stampRepresentation(n) !== null; }
  // Smallest m <= cap such that holds(n) is true for every n from m to cap; null when holds(cap) fails.
  function claimStart(holds, cap) {
    var m = null;
    for (var n = cap; n >= 1 && holds(n); n--) m = n;
    return m;
  }
  function factorial(n) { var out = 1; for (var i = 2; i <= n; i++) out *= i; return out; }
  function inductionCovers(base, step, end) {
    if (!base) return false;
    for (var k = 1; k < end; k++) if (!step(k)) return false;
    return true;
  }
  var api = { interval: interval, sumRange: sumRange, choose: choose, pascalRow: pascalRow, stampRepresentation: stampRepresentation, stampRepresentable: stampRepresentable, inductionCovers: inductionCovers, claimStart: claimStart, factorial: factorial,
    binaryPlaces: binaryPlaces, binaryValue: binaryValue, flipBits: flipBits, addBits: addBits, parityTrace: parityTrace, parityBit: parityBit };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MATHS2 = api;
})(this);
