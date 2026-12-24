/* Mathematics Chapter 2 lab calculations. No DOM: browser global MATHS2 and node exports. */
(function (root) {
  "use strict";
  function interval(a, r) { return [a - r, a + r]; }
  function sumRange(start, end, term) {
    var total = 0;
    for (var k = start; k <= end; k++) total += term(k);
    return total;
  }
  function choose(n, k) {
    if (k < 0 || k > n) return 0;
    k = Math.min(k, n - k);
    var out = 1;
    for (var i = 1; i <= k; i++) out = (out * (n - k + i)) / i;
    return Math.round(out);
  }
  function pascalRow(n) {
    var row = [];
    for (var k = 0; k <= n; k++) row.push(choose(n, k));
    return row;
  }
  // Return one exact construction, preferring more 5 stamps; null means impossible.
  function stampRepresentation(n) {
    for (var fives = Math.floor(n / 5); fives >= 0; fives--) {
      var rest = n - 5 * fives;
      if (rest >= 0 && rest % 4 === 0) return { four: rest / 4, five: fives };
    }
    return null;
  }
  function stampRepresentable(n) { return stampRepresentation(n) !== null; }
  function inductionCovers(base, step, end) {
    if (!base) return false;
    for (var k = 1; k < end; k++) if (!step(k)) return false;
    return true;
  }
  var api = { interval: interval, sumRange: sumRange, choose: choose, pascalRow: pascalRow, stampRepresentation: stampRepresentation, stampRepresentable: stampRepresentable, inductionCovers: inductionCovers };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MATHS2 = api;
})(this);
