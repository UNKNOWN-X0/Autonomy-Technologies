'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const H = require('../js/apdr/ch18-physics.js');

const ROOT = path.join(__dirname, '..');

// ---- Lecture 18 slides ----------------------------------------------------------------------

test('slide 13 and 14: remainders from the lecture', () => {
  assert.equal(H.index(9002, 10), 2);
  assert.equal(H.index(14, 4), 2);
  assert.equal(H.index(218, 5), 3);
  assert.equal(H.index(230857, 10), 7);
  assert.deepEqual([7, 42].map(k => H.index(k, 2)), [1, 0]);
  assert.deepEqual([8, 18].map(k => H.index(k, 12)), [8, 6]);
});

test('slide 12: the lecture’s three keys fit a five-bucket array under mod 5', () => {
  assert.deepEqual([504, 1, 9002].map(k => H.index(k, 5)), [4, 1, 2]);
});

test('slides 16 to 18: the ten-slot SimpleHashMap keys and the collision of key 20 with key 0', () => {
  assert.deepEqual([0, 8, 11, 23].map(k => H.index(k, 10)), [0, 8, 1, 3]);
  assert.equal(H.index(20, 10), 0);
  const t = H.buckets([0, 8, 11, 23, 20], 10);
  assert.deepEqual(t[0], [0, 20]);
  assert.deepEqual(t.map(c => c.length), [2, 1, 0, 1, 0, 0, 0, 0, 1, 0]);
});

test('slide 22: the chained map with keys 1, 21, 22, 4, 7, 77', () => {
  const t = H.buckets([1, 21, 22, 4, 7, 77], 10);
  assert.deepEqual(t[1], [1, 21]);
  assert.deepEqual(t[2], [22]);
  assert.deepEqual(t[4], [4]);
  assert.deepEqual(t[7], [7, 77]);
  assert.equal(H.count(t), 6);
  assert.deepEqual(H.lookup(t, 77), { bucket: 7, chain: [7, 77], found: true, comparisons: 2 });
  assert.deepEqual(H.lookup(t, 31), { bucket: 1, chain: [1, 21], found: false, comparisons: 2 });
  assert.deepEqual(H.lookup(t, 5), { bucket: 5, chain: [], found: false, comparisons: 0 });
});

test('slide 24: the worst case puts all six keys in bucket 1, and 51 is searched there, not in bucket 5', () => {
  const t = H.buckets([1, 21, 11, 91, 41, 51], 10);
  assert.deepEqual(t[1], [1, 21, 11, 91, 41, 51]);
  assert.equal(H.longestChain(t), 6);
  const l = H.lookup(t, 51);
  assert.equal(l.bucket, 1);
  assert.equal(l.comparisons, 6);
  assert.equal(H.index(51, 10), 1);
});

test('slide 25: the best case spreads the six keys, so get(22) compares one pair', () => {
  const t = H.buckets([60, 1, 22, 4, 85, 7], 10);
  assert.equal(H.longestChain(t), 1);
  assert.deepEqual(t.map(c => c.length), [1, 1, 1, 0, 1, 1, 0, 1, 0, 0]);
  assert.equal(H.lookup(t, 22).comparisons, 1);
});

test('slides 27 to 29: the eight-pair table at capacity 5 has load 1.6 and the same chains as the slide', () => {
  const keys = [1, 6, 22, 7, 77, 8, 53, 4];
  assert.deepEqual(H.buckets(keys, 5), [[], [1, 6], [22, 7, 77], [8, 53], [4]]);
  assert.equal(H.ratio(8, 5), '1.6');
  assert.equal(H.loadFactor(8, 5), 1.6);
});

test('slide 28 to 30: doubling to 10 redistributes by the new length; only 6, 7, 77 and 8 move', () => {
  const r = H.resize([1, 6, 22, 7, 77, 8, 53, 4], 5, 1, 2);
  assert.equal(r.capacity, 10);
  assert.deepEqual(r.table, [[], [1], [22], [53], [4], [], [6], [7, 77], [8], []]);
  assert.deepEqual(r.moved, [{ key: 6, from: 1, to: 6 }, { key: 7, from: 2, to: 7 }, { key: 77, from: 2, to: 7 }, { key: 8, from: 3, to: 8 }]);
  assert.deepEqual(r.stayed, [1, 22, 53, 4]);
  assert.equal(r.before, '1.6');
  assert.equal(r.after, '0.8');
  // not redistributing would leave key 6 in bucket 1 while a lookup searches bucket 6
  assert.equal(H.lookup(r.table, 6).chain.indexOf(6), 0);
  assert.equal(H.lookup(H.buckets([1, 6, 22, 7, 77, 8, 53, 4], 5).concat([[], [], [], [], []]), 6).found, false);
});

test('slide 32: character-code sums and lengths of the lecture’s words', () => {
  const f = H.stringFeatures(['Santino', 'Joyce', 'Amanda', 'cat', 'CAT', 'dog', 'act'], 10);
  assert.deepEqual(f.map(x => x.length), [7, 5, 6, 3, 3, 3, 3]);
  assert.deepEqual(f.map(x => x.sum), [732, 506, 578, 312, 216, 314, 312]);
  assert.deepEqual(f.map(x => x.lengthBucket), [7, 5, 6, 3, 3, 3, 3]);
  assert.deepEqual(f.map(x => x.sumBucket), [2, 6, 8, 2, 6, 4, 2]);
});

test('slide 32, implementation 3: the prime-power product separates cat from act, sum and length do not', () => {
  const [cat, act, dog] = H.stringFeatures(['cat', 'act', 'dog'], 10);
  assert.equal(cat.sum, act.sum);
  assert.equal(cat.length, act.length);
  assert.notEqual(cat.product, act.product);
  // 2^99 · 3^97 · 5^116 has 158 digits; check one digit count without the module’s own multiplication
  const direct = (BigInt(2) ** BigInt(99)) * (BigInt(3) ** BigInt(97)) * (BigInt(5) ** BigInt(116));
  assert.equal(cat.product, direct.toString());
  assert.equal(cat.digits, 158);
  assert.equal(dog.digits, 156);
});

test('slides 5 and 6: ArrayMap and LinkedMap scans, replace, append, front and remove', () => {
  const a = ['a', 'b', 'c', 'd'];
  assert.deepEqual(H.listOp('array', 'put', a, 'b'), { keys: a, comparisons: 2, position: 1, found: true, action: 'replace' });
  const added = H.listOp('array', 'put', a, 'e');
  assert.deepEqual(added.keys, ['a', 'b', 'c', 'd', 'e']);
  assert.equal(added.comparisons, 4);
  assert.deepEqual(H.listOp('array', 'remove', ['a', 'b', 'c', 'd', 'e'], 'b').keys, ['a', 'e', 'c', 'd']);
  assert.deepEqual(H.listOp('array', 'remove', ['a', 'b', 'c'], 'c').keys, ['a', 'b']);
  assert.deepEqual(H.listOp('array', 'remove', ['a'], 'a').keys, []);
  assert.deepEqual(H.listOp('linked', 'put', a, 'z').keys, ['z', 'a', 'b', 'c', 'd']);
  assert.equal(H.listOp('linked', 'get', a, 'd').comparisons, 4);
  assert.equal(H.listOp('linked', 'get', a, 'a').comparisons, 1);
  assert.equal(H.listOp('linked', 'get', a, 'q').comparisons, 4);
  assert.deepEqual(H.listOp('linked', 'remove', a, 'b').keys, ['a', 'c', 'd']);
});

test('doubling schedule: capacity 5, threshold 1, growth 2 and 20 keys ends at 40 buckets after three resizes', () => {
  const keys = Array.from({ length: 20 }, (_, i) => i);
  const r = H.resize(keys, 5, 1, 2);
  assert.deepEqual(r.steps.map(s => [s.from, s.to]), [[5, 10], [10, 20], [20, 40]]);
  assert.equal(r.capacity, 40);
  assert.equal(r.after, '0.5');
  assert.equal(r.n, 20);
});

test('threshold 1 resizes when λ is exactly 1 and not when it is just below', () => {
  assert.equal(H.resize([1, 2, 3, 4, 5], 5, 1, 2).capacity, 10);
  assert.equal(H.resize([1, 2, 3, 4], 5, 1, 2).capacity, 5);
  assert.equal(H.resize([1, 2, 3, 4, 5, 6], 8, 0.75, 2).capacity, 16);
  assert.equal(H.resize([1, 2, 3, 4, 5], 8, 0.75, 2).capacity, 8);
});

test('rehash goes through the old table in bucket order', () => {
  const r = H.resize([1, 5, 9, 13, 6], 4, 1, 2);
  assert.deepEqual(r.table[1], [1, 9]);
  assert.deepEqual(r.table[5], [5, 13]);
  assert.deepEqual(r.table[6], [6]);
});

test('load factors round half up to six decimals the same way everywhere', () => {
  assert.equal(H.ratio(1, 128), '0.007813');
  assert.equal(H.ratio(1, 3), '0.333333');
  assert.equal(H.ratio(2, 3), '0.666667');
  assert.equal(H.ratio(9, 16), '0.5625');
  assert.equal(H.ratio(5, 4), '1.25');
  assert.equal(H.ratio(12, 12), '1');
  assert.equal(H.ratio(0, 7), '0');
});

test('bad input is rejected with a message', () => {
  assert.throws(() => H.index(2, 0), /Capacity/);
  assert.throws(() => H.index(2.5, 10), /Keys/);
  assert.throws(() => H.index(-3, 10), /Keys/);
  assert.throws(() => H.resize([1], 2, 0, 2), /threshold/);
  assert.throws(() => H.resize([1], 2, 1, 1), /Growth/);
  assert.throws(() => H.parseKeys('1, two', 5), /whole-number/);
  assert.throws(() => H.parseKeys('1, 1', 5), /once/);
  assert.throws(() => H.parseKeys('', 5), /Enter/);
  assert.throws(() => H.parseWhole('0', 1, 20, 'Capacity'), /Capacity/);
  assert.throws(() => H.parseTokens('a, b!', 5), /letters or digits/);
  assert.throws(() => H.parseWords('wo-rd', 5), /letters or digits/);
  assert.throws(() => H.parseThreshold('0.05'), /threshold/);
  assert.throws(() => H.parseThreshold('1.2345'), /threshold/);
  assert.equal(H.parseThreshold('0.75'), 0.75);
  assert.deepEqual(H.parseKeys(' 3 ,4;5 6', 5), [3, 4, 5, 6]);
});

// ---- The lab's challenges, read by running the real script against a stand-in page -----------

function fake() {
  return new Proxy(function () {}, {
    get: (t, p) => (p === Symbol.toPrimitive ? () => '' : p === 'forEach' ? () => {} : p === 'length' ? 0 : fake()),
    apply: () => fake(), construct: () => fake(), set: () => true
  });
}
function labDefs(random) {
  const defs = [], math = Object.create(Math);
  if (random) math.random = random;
  const w = { document: fake(), getComputedStyle: fake(), Math: math, console, Lab: { experiment: d => (defs.push(d), {}), tween: () => Promise.resolve() } };
  w.window = w;
  const ctx = vm.createContext(w);
  for (const f of ['js/apdr/ch18-physics.js', 'js/apdr/ch18-lab.js']) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx);
  return defs;
}

// Keyed answers worked out by hand from the slides, not read back from the lab.
const EXPECT = {
  'scan-1': '5 comparisons', 'scan-2': 'at the front after 4 comparisons', 'scan-3': 'a, e, c, d after 2 comparisons', 'scan-4': '1 and 6 comparisons',
  'mod-1': '2', 'mod-2': '3', 'mod-3': '8 and 6', 'mod-4': '0 and 20',
  'chain-1': '2 comparisons', 'chain-2': 'bucket 1, 6 comparisons', 'chain-3': '3 comparisons, returns null', 'chain-4': '3 comparisons',
  'load-1': '1.6', 'load-2': 'it resizes to 24 buckets', 'load-3': '6, 7, 77 and 8', 'load-4': '8 buckets, longest chain 2',
  'quality-1': 'yes: both have length 3', 'quality-2': 'yes: both sum to 312', 'quality-3': 'only the prime-power product', 'quality-4': 'none: buckets 7, 5 and 6'
};

test('lab: five experiments with four distinct challenges each, keyed to the hand-worked answers', () => {
  const defs = labDefs();
  assert.deepEqual(defs.map(d => d.id), ['scan', 'mod', 'chain', 'load', 'quality']);
  const seenPrompts = new Set();
  let first = 0;
  for (const d of defs) {
    assert.equal(d.challenges.length, 4, d.id);
    for (const c of d.challenges) {
      const label = Object.fromEntries(c.options);
      assert.equal(label[c.answer], EXPECT[c.id], c.id + ' keyed answer');
      assert.equal(c.options.filter(o => o[1] === EXPECT[c.id]).length, 1, c.id + ' exactly one correct option');
      assert.ok(c.options.length >= 2 && c.options.length <= 4);
      assert.ok(!seenPrompts.has(c.prompt), c.id + ' repeats a prompt');
      seenPrompts.add(c.prompt);
      if (c.options[0][0] === c.answer) first++;
      assert.match(c.ref, /^18\.[1-6]$/);
      assert.ok(c.why.length > 120, c.id + ' explanation');
    }
  }
  assert.ok(first <= 6, 'the correct option is first in ' + first + ' of 20');
});

test('lab: each challenge’s data produces the situation its prompt describes', () => {
  for (const d of labDefs()) for (const c of d.challenges) {
    const x = c.data, p = c.prompt;
    if (d.id === 'scan') { assert.ok(p.includes(x.keys.join(', ')), c.id); assert.ok(p.includes('‘' + x.target + '’'), c.id + ' target'); assert.ok(p.includes(x.kind === 'array' ? 'ArrayMap' : 'LinkedMap'), c.id + ' kind'); }
    if (d.id === 'mod') { assert.ok(p.includes(String(x.cap)), c.id + ' capacity'); x.keys.forEach(k => assert.ok(p.includes(String(k)), c.id + ' key ' + k)); }
    if (d.id === 'chain') { assert.ok(p.includes(x.keys.join(', ')), c.id); assert.ok(p.includes(String(x.cap)), c.id); assert.ok(p.includes('get(' + x.target + ')'), c.id); }
    if (d.id === 'load') { assert.ok(p.includes(String(x.cap)), c.id + ' capacity'); assert.ok(p.includes(x.keys.length + ' pairs') || p.includes(x.keys.join(', ')) || p.includes('12th'), c.id + ' pairs'); }
    if (d.id === 'quality') x.words.forEach(w => assert.ok(p.includes(w), c.id + ' ' + w));
  }
});

test('lab: generated challenges have one right option, computed from the prompt’s own numbers', () => {
  for (const d of labDefs().filter(x => typeof x.generate === 'function')) {
    for (let n = 0; n < 300; n++) {
      const c = d.generate(), label = Object.fromEntries(c.options), ans = label[c.answer];
      assert.equal(c.options.filter(o => o[1] === ans).length, 1, c.prompt);
      assert.equal(new Set(c.options.map(o => o[1])).size, c.options.length, c.prompt);
      const nums = (c.prompt.match(/\d+/g) || []).map(Number);
      if (d.id === 'mod') { const [cap, key] = nums; assert.equal(ans, String(key % cap), c.prompt); }
      if (d.id === 'load') { const [n1, c1] = nums; assert.equal(ans, H.ratio(n1, c1), c.prompt); }
      if (d.id === 'chain') {
        const cap = nums[0], tail = nums.slice(1), target = tail[tail.length - 1], keys = tail.slice(0, -1);
        const chain = keys.filter(k => k % cap === target % cap);
        assert.equal(ans, chain.length && chain.indexOf(target) === 0 ? '1 comparison' : (chain.indexOf(target) + 1) + ' comparisons', c.prompt);
      }
    }
  }
});

test('lab: generated challenges that use random numbers still hold for extreme random values', () => {
  for (const r of [() => 0, () => 0.9999999, () => 0.5]) {
    for (const d of labDefs(r).filter(x => typeof x.generate === 'function')) {
      for (let n = 0; n < 5; n++) {
        const c = d.generate();
        assert.equal(c.options.filter(o => o[0] === c.answer).length, 1);
      }
    }
  }
});
