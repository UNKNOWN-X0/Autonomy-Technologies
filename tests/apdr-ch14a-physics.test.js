'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../js/apdr/ch14a-physics.js');
const runs = n => Array.from({ length: n.length }, (_, i) => ({ values: Array(n[i]).fill(0) }));

test('natural runs follow slide 34: ascending while <=, descending only on strict falls, reversed (practice 2, 14)', () => {
  assert.deepEqual(M.detectRuns([2, 5, 8, 4, 3, 6]).map(r => r.values), [[2, 5, 8], [3, 4], [6]]);
  assert.deepEqual(M.detectRuns([1, 2, 2, 5, 8]).length, 1);
  assert.deepEqual(M.detectRuns([2, 2, 1]).map(r => r.values), [[2, 2], [1]]);
  assert.equal(M.detectRuns([8, 7, 6, 5, 4, 3, 2, 1]).length, 1);
  assert.deepEqual(M.detectRuns([7, 5, 3, 4, 6]).map(r => r.values), [[3, 5, 7], [4, 6]]);
});

test('inversions, runs and entropy (practice 1, 3, 12, 18, 21; exam A)', () => {
  assert.equal(M.inversions([1, 3, 2, 5, 4]), 2);
  const near = M.analyze([1, 5, 2, 3, 4]);
  assert.deepEqual([near.inversions, near.runs.length], [3, 2]);
  assert.equal(M.entropy([4, 4, 4, 4]), 2);
  assert.ok(Math.abs(M.entropy([8, 2]) - 0.7219) < 1e-3);
  assert.equal(M.entropy([4, 2, 2]), 1.5);
  assert.equal(M.entropy([1000]), 0);
  const a = M.analyze([1, 4, 7, 2, 3, 8, 5, 6]);
  assert.deepEqual([a.sizes, a.inversions], [[3, 3, 2], 8]);
  assert.ok(Math.abs(a.entropy - 1.5613) < 1e-4);
});

test('minrun extension follows slide 53 (lab challenge runs-4)', () => {
  const e = M.extendRuns([1, 2, 3, 0, 4, 5, 6, 7, 8], 6);
  assert.deepEqual(e.runs.map(r => r.values.length), [6, 3]);
  assert.equal(e.runs[0].added, 3);
  assert.deepEqual(e.array.slice(0, 6), [0, 1, 2, 3, 4, 5]);
  assert.deepEqual(M.extendRuns([3, 1, 2], 3).array, [1, 2, 3]);
});

test('slide 66 and slide 94 powers (practice 5, 10, 13, 17)', () => {
  assert.equal(M.computePower(6, 4), 3);
  assert.equal(M.computePower(4, 4), 4);
  assert.equal(M.computePower(10, 12), 5);
  assert.equal(M.computePower(20, 12), 5);
  assert.equal(M.computePower(12, 8), 4);
  assert.equal(M.computePower(2, 5), 2);
  assert.equal(M.computePower(5, 5), 4);
  assert.equal(M.computePowerFast(4, 4), 5);
  assert.equal(M.computePowerFast(10, 12), 6);
  assert.equal(M.computePowerFast(1, 0), 0);
  assert.deepEqual(M.nodePowers(runs([4, 4, 4, 4])), [4, 4, 4]);
});

test('timsort rule of slide 52 (practice 11, exam A2) and the lab invariant challenge', () => {
  const t = M.mergePolicy([6, 7, 5].map(n => ({ values: Array.from({ length: n }, (_, i) => i) })), 'timsort');
  assert.deepEqual(t.events.map(e => e.left + '+' + e.right), ['7+5', '6+12']);
  const r = M.analyze([1, 4, 7, 2, 3, 8, 5, 6]);
  assert.deepEqual(r.timsort.events, [{ left: 3, right: 3, comparisons: 5 }, { left: 6, right: 2, comparisons: 6 }]);
  assert.equal(r.timsort.comparisons, 11);
  assert.equal(r.timsort.cost, 14);
  const c = M.analyze([11, 12, 13, 6, 7, 8, 9, 10, 1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(c.timsort.events.map(e => e.left + '+' + e.right), ['3+5', '8+8']);
});

test('power rule of slides 69 and 71 (practice 13, 17, exam A3 and B)', () => {
  const a = M.analyze([1, 4, 7, 2, 3, 8, 5, 6]);
  assert.deepEqual(a.powers, [3, 2]);
  assert.deepEqual(a.powersort.events, [{ left: 3, right: 2, comparisons: 4 }, { left: 3, right: 5, comparisons: 7 }]);
  assert.equal(a.powersort.cost, 13);
  const four = M.analyze([9, 10, 11, 12, 5, 6, 7, 8, 1, 2, 3, 4, -3, -2, -1, 0]);
  assert.deepEqual(four.sizes, [4, 4, 4, 4]);
  assert.deepEqual(four.powersort.events.map(e => e.left + '+' + e.right), ['4+4', '8+4', '12+4']);
  assert.equal(four.powersort.cost, 36);
  const three = M.analyze([8, 9, 1, 2, 3, 4, 5, 1, 2, 3, 4, 5]);
  assert.deepEqual([three.sizes, three.powers, three.powersort.pushes.map(p => p.merges)], [[2, 5, 5], [2, 4], [0, 0, 1]]);
});

test('every policy sorts and its comparisons equal the sum over its merges (practice 20)', () => {
  assert.equal(M.merge([1, 4, 7], [2, 3, 8]).comparisons, 5);
  let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let t = 0; t < 300; t++) {
    const a = Array.from({ length: 2 + Math.floor(rnd() * 15) }, () => Math.floor(rnd() * 12) - 3), r = M.analyze(a, t % 2 ? M.computePowerFast : M.computePower);
    for (const p of [r.left, r.timsort, r.powersort]) {
      assert.deepEqual(p.values, a.slice().sort((x, y) => x - y));
      assert.equal(p.comparisons, p.events.reduce((s, e) => s + e.comparisons, 0));
      assert.equal(p.events.length, r.runs.length - 1);
    }
  }
});

test('merge cost of the lab challenge: (2+2) first is 12, 2 then (2+4) is 14 (practice 8)', () => {
  const r = M.detectRuns([5, 6, 1, 2, 0, 1, 2, 3]).map(x => x.values);
  const ab = M.merge(r[0], r[1]).values, bc = M.merge(r[1], r[2]).values;
  assert.equal(ab.length + M.merge(ab, r[2]).values.length, 12);
  assert.equal(bc.length + M.merge(r[0], bc).values.length, 14);
});
