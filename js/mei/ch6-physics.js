/* MEI Chapter 6 pure matrix and least-squares calculations. */
(function (root) {
  'use strict';
  function shape(A) { return [A.length, A[0].length]; }
  function multiply(A, B) {
    var a = shape(A), b = shape(B);
    if (a[1] !== b[0]) throw new RangeError('matrix dimensions do not match');
    return A.map(function (row) { return B[0].map(function (_, j) { return row.reduce(function (s, x, k) { return s + x * B[k][j]; }, 0); }); });
  }
  function determinant(A) { return A[0][0] * A[1][1] - A[0][1] * A[1][0]; }
  function inverse(A) {
    var d = determinant(A);
    if (Math.abs(d) < 1e-12) return null;
    return [[A[1][1] / d, -A[0][1] / d], [-A[1][0] / d, A[0][0] / d]];
  }
  function solve(A, b) { var inv = inverse(A); return inv && multiply(inv, b.map(function (x) { return [x]; })).map(function (r) { return r[0]; }); }
  function map(A, v) { return multiply(A, v.map(function (x) { return [x]; })).map(function (r) { return r[0]; }); }
  function eigenSym(A) {
    var tr = A[0][0] + A[1][1], delta = Math.sqrt((A[0][0] - A[1][1]) ** 2 + 4 * A[0][1] * A[1][0]);
    return [(tr + delta) / 2, (tr - delta) / 2];
  }
  function ohmFit(currents, volts) {
    if (currents.length !== volts.length || !currents.length) throw new RangeError('measurement arrays must match');
    var numerator = currents.reduce(function (s, x, i) { return s + x * volts[i]; }, 0);
    var denominator = currents.reduce(function (s, x) { return s + x * x; }, 0);
    return denominator === 0 ? null : numerator / denominator;
  }
  var api = { shape: shape, multiply: multiply, determinant: determinant, inverse: inverse, solve: solve, map: map, eigenSym: eigenSym, ohmFit: ohmFit };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.MEI6 = api;
})(typeof window !== 'undefined' ? window : globalThis);
