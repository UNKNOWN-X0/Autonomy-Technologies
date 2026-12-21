const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../js/mei/ch6-physics.js');

test('matrix multiplication checks dimensions and uses row-column products', () => {
  assert.deepEqual(P.multiply([[1, 2], [0, 1]], [[2, 1], [3, 0]]), [[8, 1], [3, 0]]);
  assert.throws(() => P.multiply([[1, 2]], [[1, 2]]), RangeError);
});
test('determinant, inverse and solve agree', () => {
  const A = [[2, 1], [1, 3]];
  assert.equal(P.determinant(A), 5);
  assert.ok(P.multiply(A, P.inverse(A)).every((row, i) => row.every((x, j) => Math.abs(x - (i === j ? 1 : 0)) < 1e-12)));
  assert.deepEqual(P.solve([[1, 1], [2, -1]], [3, 0]), [1, 2]);
  assert.equal(P.inverse([[1, 2], [2, 4]]), null);
});
test('map and symmetric eigenvalues', () => {
  assert.deepEqual(P.map([[0, -1], [1, 0]], [1, 2]), [-2, 1]);
  assert.deepEqual(P.eigenSym([[3, 1], [1, 3]]), [4, 2]);
});
test('Ohm least-squares fit satisfies normal equation', () => {
  const I = [1, 2, 3], U = [2, 5, 7], R = P.ohmFit(I, U);
  assert.equal(R, 33 / 14);
  assert.ok(Math.abs(I.reduce((s, x, i) => s + x * (R * x - U[i]), 0)) < 1e-12);
  assert.equal(P.ohmFit([0, 0], [1, 2]), null);
});
// Independent values (sympy / by hand), covering signs, zero pivots, degenerate and empty inputs.
test('notes examples: AB ≠ BA (p. 79) and the 3×4 · 4×2 product (p. 78)', () => {
  assert.deepEqual(P.multiply([[1, -1], [-1, 1]], [[1, 1], [2, 2]]), [[-1, -1], [1, 1]]);
  assert.deepEqual(P.multiply([[1, 1], [2, 2]], [[1, -1], [-1, 1]]), [[0, 0], [0, 0]]);
  assert.deepEqual(P.multiply([[1, 5, 0, -1], [0, 3, 2, 0], [-4, 0, 1, -1]], [[2, -1], [0, 3], [-4, 1], [1, 0]]), [[1, 14], [-8, 11], [-13, 5]]);
});
test('empty matrices are rejected', () => {
  assert.throws(() => P.multiply([], [[1]]), RangeError);
  assert.throws(() => P.multiply([[1]], [[]]), RangeError);
});
test('determinant sign, inverse of a nonsymmetric matrix, and the notes inverse example', () => {
  assert.equal(P.determinant([[2, -1], [4, 3]]), 10);
  assert.equal(P.determinant([[0, 1], [1, 0]]), -1); // a swap reverses orientation
  assert.deepEqual(P.inverse([[2, -1], [4, 3]]), [[0.3, 0.1], [-0.4, 0.2]]);
  assert.deepEqual(P.inverse([[-1, -2], [3, 5]]), [[5, 2], [-3, -1]]); // notes p. 86
  assert.equal(P.inverse([[0, 0], [0, 0]]), null);
});
test('solve needs a row swap when the first pivot is zero, and has no unique solution when singular', () => {
  assert.deepEqual(P.solve([[0, 1], [1, 0]], [2, 3]), [3, 2]);
  assert.deepEqual(P.solve([[1, 2], [4, 5]], [3, 6]), [-1, 2]); // notes p. 95, Cramer example
  assert.equal(P.solve([[1, 2], [2, 4]], [1, 2]), null);
});
test('typed decimals that make a singular matrix are singular, tiny real determinants are not', () => {
  assert.equal(P.determinant([[0.1, 0.3], [0.3, 0.9]]), 0); // 0.1·0.9 − 0.3·0.3 is 1.4e-17 in floating point
  assert.equal(P.inverse([[0.1, 0.3], [0.3, 0.9]]), null);
  assert.equal(P.solve([[0.1, 0.3], [0.3, 0.9]], [1, 1]), null);
  assert.ok(P.inverse([[1e-7, 0], [0, 1e-7]]) !== null);
  assert.ok(Math.abs(P.inverse([[1e-7, 0], [0, 1e-7]])[0][0] - 1e7) < 1e-3);
});
test('eigenvalues: repeated, negative and off-diagonal-only symmetric matrices', () => {
  assert.deepEqual(P.eigenSym([[5, 0], [0, 5]]), [5, 5]);
  assert.deepEqual(P.eigenSym([[0, 3], [3, 0]]), [3, -3]);
  assert.deepEqual(P.eigenSym([[-2, 1], [1, -2]]), [-1, -3]);
  assert.deepEqual(P.eigenSym([[1, 1], [1, 1]]), [2, 0]);
  assert.deepEqual(P.eigenSym([[3, 0], [0, 7]]), [7, 3]); // larger first even when it sits second on the diagonal
});
test('map with negative components and the least-squares fit with negative currents', () => {
  assert.deepEqual(P.map([[0, -1], [1, 0]], [3, -2]), [2, 3]); // quarter turn
  assert.equal(P.ohmFit([-1, 2, 3], [-2, 3, 7]), 29 / 14); // (2 + 6 + 21)/(1 + 4 + 9)
  assert.equal(P.ohmFit([1, 2], [2, 5]), 2.4); // lab case A: 12/5
  assert.equal(P.ohmFit([0, 0, 2], [1, 1, 4]), 2);
  assert.throws(() => P.ohmFit([], []), RangeError);
  assert.throws(() => P.ohmFit([1], [1, 2]), RangeError);
});
