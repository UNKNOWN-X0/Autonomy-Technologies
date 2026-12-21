const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../js/apdr/ch14-physics.js');

test('linear search finds an item and counts each checked position', () => {
  assert.deepEqual(P.linearSearch([2, 4, 6, 8, 10], 8), { found: true, index: 3, comparisons: 4 });
  assert.deepEqual(P.linearSearch([2, 4, 6, 8, 10], 7), { found: false, index: -1, comparisons: 5 });
});

test('binary search halves a sorted range and reports its comparisons', () => {
  assert.deepEqual(P.binarySearch([2, 4, 6, 8, 10], 8), { found: true, index: 3, comparisons: 2 });
  assert.deepEqual(P.binarySearch([2, 4, 6, 8, 10], 7), { found: false, index: -1, comparisons: 2 });
});

test('lab search challenge counts match the typed target examples', () => {
  assert.equal(P.binarySearch([2, 4, 6, 8, 10, 12], 8).comparisons, 3);
  assert.equal(P.linearSearch([1, 4, 7, 9, 12], 9).comparisons, 4);
  assert.equal(P.binarySearch([1, 3, 7, 9, 11], 5).comparisons, 3);
});

test('bubble sort trace and totals match the lecture algorithm', () => {
  const r = P.bubbleSort([5, 1, 4, 2, 8]);
  assert.deepEqual(r.values, [1, 2, 4, 5, 8]);
  assert.deepEqual(r.passes.map(x => x.values), [[1, 4, 2, 5, 8], [1, 2, 4, 5, 8], [1, 2, 4, 5, 8]]);
  assert.equal(r.comparisons, 12); assert.equal(r.swaps, 4);
});

test('selection sort minimum choices and totals match the lecture algorithm', () => {
  const r = P.selectionSort([5, 1, 4, 2, 8]);
  assert.deepEqual(r.values, [1, 2, 4, 5, 8]);
  assert.deepEqual(r.passes.map(x => x.values), [[1,5,4,2,8],[1,2,5,4,8],[1,2,4,5,8],[1,2,4,5,8],[1,2,4,5,8]]);
  assert.equal(r.comparisons, 15); assert.equal(r.swaps, 4);
});

test('merge sort returns sorted values and counts merge work', () => {
  assert.deepEqual(P.mergeSort([5, 1, 4, 2, 8]), { values: [1, 2, 4, 5, 8], comparisons: 8, merges: 4 });
  assert.equal(P.mergeSort([9, 1, 5, 2, 8, 4]).comparisons, 10);
});

test('first-pivot quicksort returns sorted values and its partition count', () => {
  assert.deepEqual(P.quickSort([5, 1, 4, 2, 8]), { values: [1, 2, 4, 5, 8], comparisons: 7, partitions: 3 });
});

test('already sorted input exposes first-pivot quicksort quadratic comparisons', () => {
  const n = 8, r = P.quickSort([1, 2, 3, 4, 5, 6, 7, 8]);
  assert.equal(r.comparisons, n * (n - 1) / 2);
  assert.deepEqual(r.values, [1, 2, 3, 4, 5, 6, 7, 8]);
});

test('bubble sort follows slide 16: a reversed list needs n passes (guide practice 2)', () => {
  const r = P.bubbleSort([6, 5, 4, 3, 2, 1]);
  assert.equal(r.passes.length, 6);
  assert.equal(r.comparisons, 30);
  assert.deepEqual(r.values, [1, 2, 3, 4, 5, 6]);
  assert.equal(P.bubbleSort([9, 6, 3, -2]).comparisons, 12);
  assert.equal(P.bubbleSort([1, 2, 3, 4, 5]).comparisons, 4);
});

test('guide practice 7 and exam B1: bubble passes on [4, 2, 5, 1] and [6, 2, 5, 1]', () => {
  assert.deepEqual(P.bubbleSort([4, 2, 5, 1]).passes[0].values, [2, 4, 1, 5]);
  const b = P.bubbleSort([6, 2, 5, 1]).passes;
  assert.deepEqual(b[0].values, [2, 5, 1, 6]);
  assert.deepEqual(b[1].values, [2, 1, 5, 6]);
});

test('guide practice 12 and 16: selection sort on [7, 3, 5, 1] and the count for 5 items', () => {
  assert.equal(P.selectionSort([7, 3, 5, 1]).passes[0].values[0], 1);
  assert.equal(P.selectionSort([5, 4, 3, 2, 1]).comparisons, 15);
});

test('merge follows slide 27: strict < takes the right item on ties; slide 26 example', () => {
  assert.deepEqual(P.mergeLists([1, 5, 12, 18, 19, 20], [2, 3, 4, 17]),
    { values: [1, 2, 3, 4, 5, 12, 17, 18, 19, 20], comparisons: 7 });
  assert.deepEqual(P.mergeLists([2, 6, 9], [1, 4, 8]), { values: [1, 2, 4, 6, 8, 9], comparisons: 5 });
  assert.equal(P.mergeLists([1], [1, 1]).comparisons, 2);
  assert.equal(P.mergeSort([2, 2, 1]).comparisons, 3);
});

test('merge sort on the slides 30-47 list makes 7 merges and 16 comparisons', () => {
  assert.deepEqual(P.mergeSort([8, 4, 1, 6, 5, 9, 2, 0]), { values: [0, 1, 2, 4, 5, 6, 8, 9], comparisons: 16, merges: 7 });
});

test('guide practice 4: first-pivot quicksort on [1, 2, 3, 4] compares 3 + 2 + 1 = 6 times', () => {
  assert.equal(P.quickSort([1, 2, 3, 4]).comparisons, 6);
});

test('guide practice 1, 6, 11 and exam A1: search counts and the unsorted trap', () => {
  assert.equal(P.linearSearch([2, 5, 9, 12], 9).comparisons, 3);
  assert.deepEqual(P.binarySearch([1, 3, 5, 7, 9, 11, 13], 7), { found: true, index: 3, comparisons: 1 });
  assert.equal(P.binarySearch([4, 1, 8, 2], 8).found, true);
  assert.equal(P.binarySearch([4, 1, 8, 2], 4).found, false);
  assert.equal(P.binarySearch([8, 2, 6, 1], 1).found, false);
  const big = Array.from({ length: 1024 }, (_, i) => i);
  let worst = 0;
  for (let t = -1; t <= 1024; t++) worst = Math.max(worst, P.binarySearch(big, t).comparisons);
  assert.equal(worst, 11);
});

test('binary search counts match a port of the recursive slide 8 code', () => {
  function bisect(L, e) {
    let count = 0;
    function helper(low, high) {
      count++;
      if (high === low) return L[low] === e;
      const mid = Math.floor((low + high) / 2);
      if (L[mid] === e) return true;
      if (L[mid] > e) return low === mid ? false : helper(low, mid - 1);
      return helper(mid + 1, high);
    }
    return { found: helper(0, L.length - 1), count };
  }
  for (let n = 1; n <= 40; n++) {
    const L = Array.from({ length: n }, (_, i) => 2 * i);
    for (let t = -1; t <= 2 * n; t++) {
      const a = bisect(L, t), b = P.binarySearch(L, t);
      assert.equal(b.found, a.found); assert.equal(b.comparisons, a.count);
    }
  }
});
