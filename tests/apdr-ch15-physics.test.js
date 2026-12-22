const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../js/apdr/ch15-physics.js');

test('tree height counts edges and handles the lecture empty-tree convention', () => {
  assert.equal(P.height(null), -1);
  assert.equal(P.height(P.parseLevel('7')), 0);
  assert.equal(P.height(P.parseLevel('4, 2, 6, 1, 3')), 2);
});
test('tree counts and leaves follow the typed shape', () => {
  const t = P.parseLevel('8, 4, 10, 2, 6');
  assert.equal(P.count(t), 5); assert.equal(P.leaves(t), 3);
  assert.equal(P.leaves(P.parseLevel('7')), 1); assert.equal(P.leaves(null), 0);
});
test('level-order parser rejects children without parents', () => {
  assert.throws(() => P.parseLevel('1, null, null, 4'), /missing parent/);
});
test('BST insert and search paths respect recursive ordering', () => {
  const t = P.bst([9,3,10,1,5,14]);
  assert.deepEqual(P.search(t, 5), { found: true, path: [9,3,5] });
  assert.deepEqual(P.search(t, 6), { found: false, path: [9,3,5] });
  const result = P.insert(t, 4);
  assert.deepEqual(result.path, [9,3,5,4]); assert.equal(result.inserted, true);
  assert.equal(P.search(result.tree, 4).found, true);
});
test('BST duplicate insert leaves the tree unchanged and reports its path', () => {
  const t = P.bst([3,1,5]); const r = P.insert(t, 3);
  assert.equal(r.inserted, false); assert.deepEqual(r.path, [3]); assert.equal(P.count(r.tree), 3);
});
test('height and path expose balanced versus degenerate insertion orders', () => {
  const balanced = P.bst([8,4,12,2,6,10,14]), chain = P.bst([1,2,3,4,5,6]);
  assert.equal(P.height(balanced), 2); assert.equal(P.search(balanced, 14).path.length, 3);
  assert.equal(P.height(chain), 5); assert.equal(P.search(chain, 6).path.length, 6);
});
test('all four AVL insertion cases match Lecture 15 slide 35', () => {
  assert.equal(P.rotationCase(P.bst([1,2,3]), 3), 'left rotation');
  assert.equal(P.rotationCase(P.bst([3,2,1]), 1), 'right rotation');
  assert.equal(P.rotationCase(P.bst([1,5,3]), 3), 'right-left rotation');
  assert.equal(P.rotationCase(P.bst([5,1,3]), 3), 'left-right rotation');
});
test('guide practice 6, 8, 12 and exam A and B answers', () => {
  assert.deepEqual(P.search(P.bst([8,3,10,1,5,9,14]), 14), { found: true, path: [8,10,14] });
  const exam = P.bst([9,3,10,1,5,14]);
  assert.equal(P.height(exam), 2); assert.deepEqual(P.search(exam, 6).path, [9,3,5]);
  assert.equal(P.height(P.bst([1,2,3,4,5,6])), 5);
  assert.equal(P.rotationCase(P.bst([1,5,3]), 3), 'right-left rotation');
});
test('guide practice 5, 15 and 23: perfect trees hold 2^(h+1) - 1 nodes and 2^h leaves', () => {
  const perfect = (h, lo = 0) => { const hi = lo + 2 ** (h + 1) - 2, mid = (lo + hi) / 2; return h < 0 ? null : P.node(mid, perfect(h - 1, lo), perfect(h - 1, mid + 1)); };
  [[2, 7, 4], [3, 15, 8], [5, 63, 32]].forEach(([h, nodes, leaves]) => {
    const t = perfect(h);
    assert.equal(P.height(t), h); assert.equal(P.count(t), nodes); assert.equal(P.leaves(t), leaves);
  });
});
