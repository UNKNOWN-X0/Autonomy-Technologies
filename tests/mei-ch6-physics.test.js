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
