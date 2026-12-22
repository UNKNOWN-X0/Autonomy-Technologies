const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../js/apdr/ch15a-physics.js');

const SIX = [[2, 3], [5, 4], [9, 6], [4, 7], [8, 1], [7, 2]];
const d2 = (a, b) => a.reduce((s, x, i) => s + (x - b[i]) ** 2, 0);

test('subtree sizes support one-indexed select and rank of values at most x', () => {
  const t = P.tree([8, 2, 5, 1, 9, 3]);
  assert.equal(t.size, 6);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(k => P.select(t, k)), [1, 2, 3, 5, 8, 9]);
  assert.equal(P.rank(t, 5), 4);
  assert.equal(P.rank(t, 4), 3);
  assert.equal(P.select(t, 0), null);
  assert.equal(P.select(t, 7), null);
});

test('duplicate keys are rejected because the lecture insert skips them', () => {
  assert.throws(() => P.tree([3, 1, 3]), /distinct/);
});

test('guide worked example 1.1: keys 2, 4, 7, 10, 15 (practice 1, 2, 17)', () => {
  const t = P.tree([2, 4, 7, 10, 15]);
  assert.equal(t.size, 5);
  assert.deepEqual([4, 2, 5].map(k => P.select(t, k)), [10, 4, 15]);
  assert.equal(P.rank(t, 7), 3);
  assert.equal(P.select(P.tree([1, 3, 5, 7, 9]), 4), 7);
});

test('select and rank agree with sorting on 400 random key sets', () => {
  for (let n = 0; n < 400; n++) {
    const len = 1 + (n % 15), pool = new Set();
    while (pool.size < len) pool.add(Math.floor(Math.random() * 40) - 10);
    const keys = [...pool], s = keys.slice().sort((a, b) => a - b), t = P.tree(keys);
    s.forEach((v, i) => assert.equal(P.select(t, i + 1), v));
    for (let x = -12; x < 32; x++) assert.equal(P.rank(t, x), s.filter(v => v <= x).length);
  }
});

test('range minimum, covered nodes and range add use inclusive intervals (guide 1.4, practice 7, 25, exam A)', () => {
  const a = [1, 3, 5, 7, 9, 11];
  assert.equal(P.rangeMin(a, 1, 4), 3);
  assert.deepEqual(P.rangeAdd(a, 1, 3, 10), [1, 13, 15, 17, 9, 11]);
  assert.equal(P.rangeMin(P.rangeAdd(a, 1, 3, 10), 1, 4), 9);
  // slide 59: eight leaves, query [2, 5] combines [2, 3] and [4, 5]
  const eight = [2, 4, 3, 5, 1, 6, 9, 5];
  assert.deepEqual(P.cover(eight, 2, 5).map(n => [n.lo, n.hi]), [[2, 3], [4, 5]]);
  assert.throws(() => P.rangeMin(a, 3, 9));
  assert.throws(() => P.rangeAdd(a, 4, 2, 1));
});

test('range minimum equals a scan and the covered nodes tile the interval, on 500 random arrays', () => {
  for (let n = 0; n < 500; n++) {
    const len = 1 + (n % 20), a = Array.from({ length: len }, () => Math.floor(Math.random() * 41) - 20);
    const l = Math.floor(Math.random() * len), r = l + Math.floor(Math.random() * (len - l));
    assert.equal(P.rangeMin(a, l, r), Math.min(...a.slice(l, r + 1)));
    const nodes = P.cover(a, l, r);
    assert.equal(nodes.reduce((s, x) => s + x.hi - x.lo + 1, 0), r - l + 1);
    assert.equal(Math.min(...nodes.map(x => x.min)), Math.min(...a.slice(l, r + 1)));
  }
});

test('Fenwick prefix and interval sums match the lecture example and a scan (practice 8, 19)', () => {
  const f = P.fenwick([1, 2, 3, 4, 5]);
  assert.equal(f.prefix(2), 6);
  assert.equal(f.range(1, 3), 9);
  assert.deepEqual(f.table, [1, 3, 3, 10, 5]);
  for (let n = 0; n < 300; n++) {
    const len = 1 + (n % 15), a = Array.from({ length: len }, () => Math.floor(Math.random() * 19) - 9), g = P.fenwick(a);
    for (let l = 0; l < len; l++) for (let r = l; r < len; r++) assert.equal(g.range(l, r), a.slice(l, r + 1).reduce((s, x) => s + x, 0));
  }
});

test('k-d nearest neighbor: slide demo, worked example and the pruning count (practice 20, exam B)', () => {
  const t = P.kd(SIX), r = P.nearest(t, [9, 2]);
  assert.deepEqual(r.point, [8, 1]);
  assert.equal(r.distanceSquared, 2);
  assert.deepEqual(r.visited, [[7, 2], [9, 6], [8, 1]]);
  assert.equal(r.skipped, 3);
  assert.deepEqual([t.p, t.left.p, t.right.p, t.left.left.p, t.left.right.p, t.right.left.p], [[7, 2], [5, 4], [9, 6], [2, 3], [4, 7], [8, 1]]);
  assert.deepEqual(P.nearest(P.kd(SIX), [6, 2]).point, [7, 2]);
});

test('k-d nearest distance equals brute force on 500 random point sets, and visited plus skipped never exceeds n', () => {
  for (let n = 0; n < 500; n++) {
    const k = 2 + (n % 2), len = 1 + (n % 14), pts = Array.from({ length: len }, () => Array.from({ length: k }, () => Math.floor(Math.random() * 10)));
    const q = Array.from({ length: k }, () => Math.floor(Math.random() * 10)), r = P.nearest(P.kd(pts), q);
    assert.equal(r.distanceSquared, Math.min(...pts.map(p => d2(p, q))));
    assert.equal(d2(r.point, q), r.distanceSquared);
    assert.ok(r.visited.length + r.skipped <= len + 0 && r.visited.length >= 1);
  }
  assert.throws(() => P.kd([]));
  assert.throws(() => P.kd([[1, 2], [3]]));
});

test('persistent BST by path copying: versions, membership, new nodes (guide 1.6, practice 12, 31, exam B)', () => {
  const p = P.persistent([10, 5, 15, 3]);
  assert.deepEqual(p.created, [1, 2, 2, 3]);
  assert.deepEqual([0, 1, 2, 3].map(v => p.inorder(v)), [[10], [5, 10], [5, 10, 15], [3, 5, 10, 15]]);
  assert.equal(p.contains(0, 5), false);
  assert.equal(p.contains(1, 5), true);
  assert.equal(p.contains(1, 15), false);
  assert.equal(p.contains(3, 3), true);
  assert.equal(p.contains(2, 3), false);
  // the slide shares the untouched right subtree: version 3 reuses node 15
  assert.equal(p.roots[3].right, p.roots[2].right);
  assert.notEqual(p.roots[3], p.roots[2]);
  assert.throws(() => p.contains(4, 1));
});

test('path copying does not balance: sorted inserts give a chain (slides 85-90 slip)', () => {
  const p = P.persistent([1, 2, 3, 4, 5, 6, 7, 8]);
  assert.equal(p.height(7), 8);
});

test('every older version is unchanged after later inserts, on 300 random sequences', () => {
  for (let n = 0; n < 300; n++) {
    const vals = Array.from({ length: 1 + (n % 12) }, () => Math.floor(Math.random() * 30)), p = P.persistent(vals);
    vals.forEach((v, i) => assert.deepEqual(p.inorder(i), [...new Set(vals.slice(0, i + 1))].sort((a, b) => a - b)));
  }
});

test('lab challenge data produce the stated order, range, spatial and version results', () => {
  assert.equal(P.select(P.tree([8, 2, 5, 1, 9, 3]), 4), 5);
  assert.equal(P.rank(P.tree([7, 2, 9, 4, 1]), 4), 3);
  assert.equal(P.select(P.tree([10, 15, 4, 2, 7]), 2), 4);
  assert.equal(P.rank(P.tree([6, 3, 8, 1, 5]), 8), 5);
  assert.deepEqual([P.rangeMin([1, 3, 5, 7, 9, 11], 1, 4), P.rangeAdd([1, 3, 5, 7, 9, 11], 1, 3, 10)[2]], [3, 15]);
  assert.deepEqual([P.fenwick([1, 2, 3, 4, 5]).prefix(2), P.fenwick([1, 2, 3, 4, 5]).range(1, 3)], [6, 9]);
  assert.deepEqual(P.nearest(P.kd([[0, 0], [4, 1], [2, 5], [6, 4]]), [5, 3]).point, [6, 4]);
  assert.deepEqual(P.nearest(P.kd([[1, 1], [3, 2], [5, 5], [8, 3]]), [4, 3]).point, [3, 2]);
});
