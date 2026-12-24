/* Mathematics Chapter 2 lab calculations. No DOM: browser global MATHS2 and node exports. */
(function (root) {
  "use strict";
  function interval(a, r) { return [a - r, a + r]; }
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
  var api = { interval: interval, sumRange: sumRange, choose: choose, pascalRow: pascalRow, stampRepresentation: stampRepresentation, stampRepresentable: stampRepresentable, inductionCovers: inductionCovers, claimStart: claimStart, factorial: factorial };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MATHS2 = api;
})(this);
