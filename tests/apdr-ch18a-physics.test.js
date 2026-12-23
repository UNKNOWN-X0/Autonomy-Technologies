'use strict';
// APDR Lecture 18a: the slide examples, every number the guide works, and the lab's challenges and sandboxes.
// The expected values were computed independently in Python (see docs/FACT-CHECK-LOG.md) and written in by hand.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const H = require('../js/apdr/ch18a-physics.js');

const items = (list) => list.map(([key, home]) => ({ key, home }));
const cells = (t) => t.map((s) => (s === null ? '.' : s.key + s.psl)).join(' ');

test('slide 63: the Carter-Wegman example, reduced mod p before mod m', () => {
  assert.equal(H.cwField(42, 123456789, 987654321, 1000000007), 172839417);
  assert.equal(H.cw(42, 123456789, 987654321, 1000000007, 1000000), 839417);
  assert.equal((123456789 * 42 + 987654321) % 1000000, 839459, 'reducing by m first gives a different number');
});
test('guide 18.3: p = 101, m = 10, a = 7, b = 4, x = 9 gives bucket 7 and a = 0 is degenerate', () => {
  assert.equal(H.cwField(9, 7, 4, 101), 67);
  assert.equal(H.cw(9, 7, 4, 101, 10), 7);
  assert.deepEqual([3, 50, 77].map((x) => H.cw(x, 0, 44, 101, 10, true)), [4, 4, 4]);
  assert.throws(() => H.cw(3, 0, 44, 101, 10), /a must be a whole number from 1/);
});
test('guide 18.1 and 18.3: exact collision counts for p = 7, m = 3 (slides 59 and 60 corrected)', () => {
  const c = H.cwCollisions(1, 2, 7, 3);
  assert.deepEqual(c, { count: 10, total: 42, fieldEqual: 0 });
  assert.equal(H.ratio(c.count, c.total), '5/21');
  assert.equal(H.cwCollisions(9, 31, 101, 10).fieldEqual, 0, 'a non-zero slope never makes g(x) = g(y)');
  assert.equal(H.cwCollisions(0, 1, 7, 4).count, 6);
});
test('the universal bound 1/m holds for every pair in four small families, and it is not pairwise independent', () => {
  for (const [p, m] of [[7, 3], [11, 4], [13, 5], [13, 3]]) {
    const worst = Math.ceil(p / m) - 1;
    for (let x = 0; x < p; x++) for (let y = x + 1; y < p; y++) {
      const c = H.cwCollisions(x, y, p, m);
      assert.ok(c.count * m <= c.total, p + ' ' + m + ' ' + x + ' ' + y);
      assert.ok(c.count <= p * worst, 'at most p(ceil(p/m) - 1) ordered residue pairs share a bucket');
    }
  }
  const c = H.cwCollisions(1, 2, 7, 3);
  assert.notEqual(c.count * 3, c.total, 'pairwise independence would need exactly 1/m');
});
test('slide 48: the matrix example gives output bits 1 and 0, integer 1, and the program prints 0b1', () => {
  assert.equal(H.parity(0b0101 & 0b1011), 1);
  assert.equal(H.parity(0b1110 & 0b1011), 0);
  assert.equal(H.matrix([0b0101, 0b1110], 0b1011, 4), 1);
  assert.equal('0b' + H.matrix([0b0101, 0b1110], 0b1011, 4).toString(2), '0b1');
});
test('guide 18.2: the 16 outputs of the slide matrix, four keys per output, and the collision of 1011 with 0110', () => {
  const rows = [0b0101, 0b1110], out = [];
  for (let k = 0; k < 16; k++) out.push(H.bitString(H.matrix(rows, k, 4), 2));
  assert.deepEqual(out, ['00', '01', '10', '11', '11', '10', '01', '00', '10', '11', '00', '01', '01', '00', '11', '10']);
  assert.equal(H.matrix(rows, 0b1011, 4), H.matrix(rows, 0b0110, 4));
  assert.equal(H.matrix(rows, 0b1011 ^ 0b0110, 4), 0);
  for (const [x, y] of [[0b1011, 0b0110], [3, 12], [5, 9]]) assert.equal(H.matrix(rows, x ^ y, 4), H.matrix(rows, x, 4) ^ H.matrix(rows, y, 4));
});
test('guide 18.2: for u = 3 and b = 2 every pair collides under exactly 16 of the 64 matrices (probability 1/2^b)', () => {
  const all = [];
  for (let r1 = 0; r1 < 8; r1++) for (let r2 = 0; r2 < 8; r2++) all.push([r1, r2]);
  for (let x = 0; x < 8; x++) for (let y = x + 1; y < 8; y++) {
    assert.equal(all.filter((rows) => H.matrix(rows, x, 3) === H.matrix(rows, y, 3)).length, 16);
  }
  assert.equal(H.matrixFamilySize(2, 3), 64);
  assert.equal(H.matrixFamilySize(3, 5), 32768);
  assert.equal(H.matrixFamilySize(6, 10), 1152921504606846976);
});
test('slide 72 and guide 18.4: B takes bucket 3 from A, who moves to bucket 4 with PSL 2', () => {
  const r = H.robinInsertAll(6, items([['C', 1], ['X', 1], ['A', 2], ['B', 1]]));
  assert.deepEqual(r.swaps, [{ index: 3, incoming: 'B', resident: 'A', incomingPsl: 2, residentPsl: 1 }]);
  assert.equal(cells(r.table), '. C0 X1 B2 A2 .');
  assert.equal(H.robinDecision(2, 1), true);
  assert.equal(H.robinDecision(1, 1), false);
});
test('guide 18.4: the eight-bucket trace, Robin Hood against linear probing, and both searches', () => {
  const list = items([['A', 2], ['B', 2], ['C', 2], ['D', 4], ['E', 3]]);
  const rh = H.robinInsertAll(8, list), lp = H.linearInsertAll(8, list);
  assert.equal(cells(rh.table), '. . A0 B1 C2 E2 D2 .');
  assert.equal(cells(lp.table), '. . A0 B1 C2 D1 E3 .');
  assert.deepEqual(rh.swaps, [{ index: 5, incoming: 'E', resident: 'D', incomingPsl: 2, residentPsl: 1 }]);
  assert.deepEqual(H.pslStats(rh.table), { total: 7, max: 2, n: 5 });
  assert.deepEqual(H.pslStats(lp.table), { total: 7, max: 3, n: 5 });
  assert.equal(H.robinFind(rh.table, 3, 'Z').probes, 4);
  assert.equal(H.linearFind(lp.table, 3, 'Z').probes, 5);
  assert.equal(H.robinFind(rh.table, 3, 'E').probes, 3);
  assert.equal(H.linearFind(lp.table, 3, 'E').probes, 4);
  assert.equal(H.robinFind(rh.table, 3, 'Z').reason, 'resident PSL 2 is below distance 3');
});
test('slide 79 is wrong: PSLs along a run are not non-decreasing (0, 1, 2, then 1)', () => {
  const r = H.robinInsertAll(8, items([['A', 2], ['B', 2], ['C', 2], ['X', 4]]));
  assert.equal(cells(r.table), '. . A0 B1 C2 X1 . .');
  assert.equal(H.robinFind(r.table, 4, 'Y').probes, 3, 'buckets 4 and 5 pass (PSL 2 at distance 0, PSL 1 at distance 1), bucket 6 is empty');
});
test('slide 69: circular PSL and the tie rule on equal distances', () => {
  assert.equal(H.psl(6, 1, 8), 3);
  assert.equal(H.psl(5, 1, 8), 4);
  assert.equal(H.psl(2, 2, 8), 0);
  const r = H.robinInsertAll(6, items([['R', 1], ['S', 1], ['T', 1]]));
  assert.equal(cells(r.table), '. R0 S1 T2 . .');
  assert.deepEqual(r.swaps, []);
});
test('Robin Hood keeps the occupied buckets and the total PSL of linear probing, only the spread changes', () => {
  let seed = 7; const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 2147483648 * n); };
  let smaller = 0;
  for (let t = 0; t < 300; t++) {
    const m = 6 + rnd(8), n = 2 + rnd(m - 3), list = [];
    for (let k = 0; k < n; k++) list.push({ key: 'K' + k, home: rnd(m) });
    const rh = H.robinInsertAll(m, list), lp = H.linearInsertAll(m, list);
    assert.deepEqual(rh.table.map((s) => s !== null), lp.table.map((s) => s !== null));
    assert.equal(H.pslStats(rh.table).total, H.pslStats(lp.table).total);
    assert.ok(H.pslStats(rh.table).max <= H.pslStats(lp.table).max);
    if (H.pslStats(rh.table).max < H.pslStats(lp.table).max) smaller++;
    for (const it of list) assert.equal(H.robinFind(rh.table, it.home, it.key).found, true);
  }
  assert.ok(smaller > 20);
});
test('guide 18.5: the Hopscotch example, the hop of B, the bitmaps and both lookups', () => {
  const s = H.hopInsertAll(10, 4, items([['A', 3], ['B', 4], ['C', 5], ['D', 6], ['E', 3]]));
  assert.equal(s.failed, null);
  assert.deepEqual(s.B, [null, null, null, 'A', 'E', 'C', 'D', 'B', null, null]);
  assert.deepEqual(s.hops, [{ key: 'B', from: 4, to: 7, home: 4 }]);
  assert.deepEqual(s.hop, [0, 0, 0, 3, 8, 1, 1, 0, 0, 0]);
  assert.deepEqual(H.hopFind(s, 3, 'E', 4), { found: true, index: 4, probes: 2 });
  assert.deepEqual(H.hopFind(s, 4, 'B', 4), { found: true, index: 7, probes: 1 });
  assert.equal(H.hopFind(s, 3, 'Q', 4).found, false);
});
test('slides 87 to 89: neighborhoods and bitmaps wrap around the end of the table', () => {
  assert.deepEqual(H.hopPositions(0b1111, 1, 4, 6), [1, 2, 3, 4]);
  assert.deepEqual(H.hopPositions(0b1111, 6, 4, 8), [6, 7, 0, 1]);
  assert.deepEqual(H.hopPositions(0b1011, 6, 4, 8), [6, 7, 1]);
  assert.deepEqual(H.hopPositions(0, 3, 4, 8), []);
  const w = H.hopInsertAll(8, 4, items([['A', 7], ['B', 7], ['C', 0], ['D', 6]]));
  assert.deepEqual(w.B, ['B', 'C', null, null, null, null, 'D', 'A']);
  assert.deepEqual(w.hop, [2, 0, 0, 0, 0, 0, 1, 3]);
});
test('Hopscotch reports when no key can hop and keeps every key inside its neighborhood', () => {
  const tight = H.hopInsertAll(8, 1, items([['A', 2], ['B', 2]]));
  assert.equal(tight.failed, 'B');
  let seed = 11; const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 2147483648 * n); };
  for (let t = 0; t < 300; t++) {
    const m = 8 + rnd(8), Hh = 2 + rnd(4), n = 1 + rnd(m - 3), list = [];
    for (let k = 0; k < n; k++) list.push({ key: 'K' + k, home: rnd(m) });
    const s = H.hopInsertAll(m, Hh, list);
    if (s.failed) continue;
    list.forEach((it) => {
      const f = H.hopFind(s, it.home, it.key, Hh);
      assert.ok(f.found && f.probes <= Hh);
      assert.ok((f.index - it.home + m) % m < Hh);
    });
  }
});
test('slides 110 and 111: hash32 values and Hamming distances used in the guide', () => {
  assert.equal(H.hash32(0), 0);
  assert.equal(H.hash32(1), 1753845952);
  assert.equal(H.hash32(42), 388445122);
  assert.equal(H.hash32(34), 2571818442);
  assert.equal(H.hash32(0xffffffff), 1734902346);
  assert.equal(H.avalanche('mixer', 0, 0).changed, 10);
  assert.equal(H.avalanche('mixer', 42, 3).flipped, 34);
  assert.equal(H.avalanche('mixer', 42, 3).changed, 15);
  assert.equal(H.hamming(H.hash32(42), H.hash32(50)), 14, 'the slide-free pair 42 and 50 differs in bits 3 and 4 of the input');
});
test('guide 18.6 and 18.7: the mixer flips about 16 bits, the multiply-only toy never changes a bit below the flipped one', () => {
  for (const bit of [0, 5, 16, 31]) {
    const v = H.avalancheAverage('mixer', 1000, bit, 2000);
    assert.ok(v.mean > 15.5 && v.mean < 16.5, 'bit ' + bit + ' mean ' + v.mean);
    assert.equal(v.lowest, 0);
  }
  for (const bit of [0, 8, 20, 31]) assert.equal(H.avalancheAverage('toy', 5, bit, 2000).lowest, bit);
  assert.equal(H.toy32(1), 0x9e3779b1);
  assert.equal(H.avalancheAverage('toy', 5, 8, 2000).neverFlipped, 8);
});
test('slides 112 to 114: hash_bytes ignores trailing zero bytes, so b"", b"\\x00" and b"\\x00\\x00" collide', () => {
  const hex = (b) => H.hashBytes(b).toString(16);
  assert.equal(hex([]), '90f8749fc00eac80');
  assert.equal(hex([0]), '90f8749fc00eac80');
  assert.equal(hex([0, 0]), '90f8749fc00eac80');
  assert.equal(hex([97]), '99af79eb2cf2f569');
  assert.equal(hex([97, 0]), '99af79eb2cf2f569');
  assert.equal(hex(Array(8).fill(97)), 'e6828c3030854684');
  assert.equal(hex([97, 97, 97, 97, 97, 97, 97, 98]), 'ba637a1e13f5bd93');
  assert.equal((H.hashBytes(Array(8).fill(97)) ^ H.hashBytes([97, 97, 97, 97, 97, 97, 97, 98])).toString(2).replace(/0/g, '').length, 35);
});
test('counts in the guide: sparse keys, permutations and avalanche test calls', () => {
  assert.equal(H.choose(32, 1), 32);
  assert.equal(H.choose(32, 2), 496);
  assert.equal(H.choose(32, 3), 4960);
  assert.equal(H.factorial(4), 24);
  assert.equal(H.factorial(8), 40320);
  assert.equal(H.avalancheCalls(5000, 32), 165000);
});
test('bad inputs are rejected with a message', () => {
  assert.throws(() => H.cw(7, 2, 1, 9, 4), /prime/);
  assert.throws(() => H.cw(7, 2, 1, 7, 8), /must not exceed p/);
  assert.throws(() => H.cw(7, 2, 1, 7, 4), /Key x must be below p/);
  assert.throws(() => H.cw(3, 7, 1, 7, 4), /a must be below p/);
  assert.throws(() => H.cwCollisions(3, 3, 7, 3), /different/);
  assert.throws(() => H.cwCollisions(1, 2, 1009, 3), /Prime p/);
  assert.throws(() => H.matrix([0b10000], 1, 4), /fit in 4 bits/);
  assert.throws(() => H.matrix([], 1, 4), /1 to 20 row masks/);
  assert.throws(() => H.robinInsertAll(4, items([['A', 1], ['A', 2]])), /twice/);
  assert.throws(() => H.robinInsertAll(3, items([['A', 1], ['B', 1], ['C', 2]])), /fewer keys/);
  assert.throws(() => H.robinInsertAll(4, items([['A', 5]])), /Home of A/);
  assert.throws(() => H.hopPositions(16, 0, 4, 8), /Bitmap/);
  assert.throws(() => H.hash32(2 ** 32), /Input/);
  assert.throws(() => H.psl(9, 1, 8), /Home/);
});

/* ---------- the lab, run against a stand-in page ---------- */
const NAMES = ['universal', 'matrix', 'robin', 'hop', 'quality'];
const DEFAULTS = {
  universal: { p: '101', m: '10', a: '7', b: '4', x: '9', y: '31' },
  matrix: { x: '1011', y: '0110', rows: '0101, 1110' },
  robin: { m: '8', items: 'A:2, B:2, C:2, D:4, E:3', target: 'Z:3' },
  hop: { m: '10', H: '4', items: 'A:3, B:4, C:5, D:6, E:3', target: 'E:3' },
  quality: { hash: 'lecture mixer', x: '42', bit: '3', samples: '500' }
};
function load(random) {
  const defs = {}, canvases = {}, sections = {}, forms = {}, fields = {}, msgs = {};
  NAMES.forEach((name) => {
    const ctx = new Proxy({}, { get: () => () => {}, set: () => true });
    canvases[name] = { clientWidth: 560, clientHeight: 336, attrs: {}, getContext() { return ctx; }, setAttribute(k, v) { this.attrs[k] = v; } };
    fields[name] = {};
    Object.keys(DEFAULTS[name]).forEach((k) => { fields[name][k] = { value: DEFAULTS[name][k], getAttribute() { return k; } }; });
    msgs[name] = { textContent: '' };
    const listeners = {};
    forms[name] = { listeners, querySelectorAll(sel) { return sel === '[data-own]' ? Object.values(fields[name]) : []; }, addEventListener(t, f) { (listeners[t] = listeners[t] || []).push(f); } };
    sections[name] = { querySelector(sel) { if (sel === 'form') return forms[name]; if (sel === 'canvas') return canvases[name]; if (sel === '[data-own-msg]') return msgs[name]; if (sel === 'h2') return { textContent: name }; if (sel === '.challenge') return {}; return null; } };
  });
  const math = Object.create(Math); if (random) math.random = random;
  const window = { APDR18A: H, Lab: { experiment(def) { defs[def.id] = def; }, tween(_ms, fn) { fn(1); return Promise.resolve(); } } };
  const context = { window, document: { querySelector(sel) { const m = sel.match(/data-experiment="([^"]+)/); return m && sections[m[1]]; } }, getComputedStyle() { return { getPropertyValue() { return ''; } }; }, console, Promise, Set, Math: math, Number, BigInt, String, Array, Object };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/apdr/ch18a-lab.js'), 'utf8'), context);
  return { defs, canvases, forms, fields, msgs };
}
const norm = (s) => s.replace(/ /g, '');
const EXPECT = {
  universal: ['839417', 'both in bucket 4', '10 of 42', '7'],
  matrix: ['1', 'yes: both hash to 01', '00', '32768'],
  robin: ['B in 3, A in 4', 'bucket 3', 'bucket 5, PSL 2', '4'],
  hop: ['6, 7, 0, 1', '6, 7, 1', 'B hops from 4 to 7, E takes 4', '2'],
  quality: ['10', 'only bits 8 to 31', '496', '165000']
};
// numbers that the prompt names and the stage must show too (spaces in long numbers are ignored)
const SHOWN = {
  universal: [['1000000007', '1000000', '123456789', '987654321', '42'], ['101', '10', '44', '9', '31'], ['7', '3', '1', '2'], ['101', '10', '7', '4', '9']],
  matrix: [['0101', '1110', '1011'], ['1011', '0110'], ['1011', '0110'], ['3', '5']],
  robin: [['C', 'X', 'A', 'B'], ['R', 'S', 'T'], ['A', 'B', 'C', 'D', 'E'], ['Z', '3']],
  hop: [['6', '4', '8'], ['1011', '6', '4', '8'], ['A', 'B', 'C', 'D', 'E', '10', '4'], ['E', '3']],
  quality: [['x = 1', '0'], ['8', '5'], ['32', '2'], ['32', '5000']]
};
test('every fixed challenge: four per experiment, three distinct options, keyed to the independent answer, answers not mostly first', () => {
  const { defs } = load();
  let first = 0, total = 0;
  NAMES.forEach((name) => {
    const d = defs[name]; assert.ok(d, name); assert.equal(d.challenges.length, 4, name);
    assert.equal(typeof d.lock, 'function'); assert.equal(typeof d.sandbox, 'function'); assert.equal(typeof d.setup, 'function');
    const prompts = new Set(d.challenges.map((c) => c.prompt)); assert.equal(prompts.size, 4);
    d.challenges.forEach((c, i) => {
      assert.ok(c.options.length >= 3 && c.options.length <= 4);
      assert.equal(new Set(c.options.map((o) => o[1])).size, c.options.length, c.id);
      assert.equal(c.options.filter((o) => o[0] === c.answer).length, 1);
      assert.equal(c.options.find((o) => o[0] === c.answer)[1], EXPECT[name][i], c.id);
      if (c.options[0][0] === c.answer) first++; total++;
      assert.ok(/^[a-d]$/.test(c.answer));
      assert.ok(c.why.length > 120 && /slide/.test(c.why), c.id + ' needs a real explanation with a slide');
      assert.ok(/^18\.\d$/.test(c.ref), c.id);
    });
  });
  assert.ok(first <= total * 0.3, 'answer is option 1 in ' + first + ' of ' + total);
});
test('stage shows only the input before Reveal, the guess after a pick, and result plus guess after Reveal', async () => {
  const { defs, canvases } = load();
  for (const name of NAMES) {
    for (const [i, c] of defs[name].challenges.entries()) {
      const label = canvases[name].attrs;
      c.stage();
      const staged = norm(label['aria-label']);
      assert.ok(!/Prediction/.test(label['aria-label']));
      SHOWN[name][i].forEach((s) => { assert.ok(staged.includes(norm(s)), c.id + ': stage must show ' + s + ' in ' + label['aria-label']); assert.ok(norm(c.prompt).includes(norm(s)), c.id + ': prompt must name ' + s); });
      assert.ok(!/PSL = |then mod \d+ = bucket|marked buckets|hash_fn calls|number of keys|family size|swap in bucket|changed output bits|lowest output bit|collide in|do not collide|functions that put/.test(label['aria-label']), c.id + ' leaks the result before Reveal');
      const wrong = c.options.find((o) => o[0] !== c.answer);
      c.preview(wrong[0]);
      assert.ok(label['aria-label'].endsWith('Prediction: ' + wrong[1]));
      await c.reveal(wrong[0]);
      assert.ok(/Prediction: /.test(label['aria-label']));
      assert.ok(label['aria-label'].length > staged.length + 20, c.id + ' reveal adds the result');
    }
  }
});
test('the revealed result states the keyed answer', async () => {
  const { defs, canvases } = load();
  const states = {
    'universal-1': '= bucket 839417', 'universal-2': 'collide in bucket 4', 'universal-3': '10 of 42', 'universal-4': 'bucket 7',
    'matrix-1': 'integer 1', 'matrix-2': 'x and y collide', 'matrix-3': 'M z = 00', 'matrix-4': '= 32768',
    'robin-1': 'swap in bucket 3: B (PSL 2) takes it from A (PSL 1)', 'robin-2': 'no swap happened. Robin Hood: total PSL 3', 'robin-3': '5=E 2', 'robin-4': 'reads 4 buckets',
    'hop-1': 'buckets = 6, 7, 0, 1', 'hop-2': 'buckets = 6, 7, 1', 'hop-3': 'B (home 4) moves from bucket 4 to 7', 'hop-4': '2 buckets compared',
    'quality-1': 'changed output bits: 10 of 32', 'quality-2': 'lowest output bit ever changed: 8', 'quality-3': '= 496', 'quality-4': '= 165000'
  };
  for (const name of NAMES) for (const c of defs[name].challenges) {
    await c.reveal(c.answer);
    const text = canvases[name].attrs['aria-label'];
    assert.ok(text.includes(states[c.id]) || text.includes(states[c.id].replace('= bucket', 'bucket')), c.id + ': ' + text);
  }
});
test('generated challenges: 300 per kind, one correct option among distinct ones, answer worked in the explanation', () => {
  const { defs } = load();
  for (const name of ['universal', 'matrix', 'robin', 'hop']) {
    assert.equal(typeof defs[name].generate, 'function');
    for (let n = 0; n < 300; n++) {
      const c = defs[name].generate();
      assert.ok(/^gen-/.test(c.id));
      assert.ok(c.options.length >= 3 && c.options.length <= 4, c.prompt);
      assert.equal(new Set(c.options.map((o) => o[1])).size, c.options.length, c.prompt);
      assert.equal(c.options.filter((o) => o[0] === c.answer).length, 1);
      const right = c.options.find((o) => o[0] === c.answer)[1];
      assert.ok(c.why.includes(right.split(' ')[0].replace(',', '')), c.prompt + ' -> ' + right + ' not in ' + c.why);
    }
  }
  assert.equal(defs.quality.generate, undefined);
});
test('generated answers equal an independent computation', () => {
  const { defs } = load();
  const par = (n) => { let p = 0; while (n) { p ^= n & 1; n >>= 1; } return p; };
  for (let n = 0; n < 200; n++) {
    let c = defs.universal.generate(), t = c.prompt.match(/p = (\d+), m = (\d+), a = (\d+) and b = (\d+), which bucket does x = (\d+)/);
    assert.equal(c.options.find((o) => o[0] === c.answer)[1], String((((+t[3]) * (+t[5]) + (+t[4])) % (+t[1])) % (+t[2])));
    c = defs.robin.generate(); t = c.prompt.match(/A table has (\d+) buckets. A key with home bucket (\d+) is stored in bucket (\d+)/);
    assert.equal(c.options.find((o) => o[0] === c.answer)[1], String(((+t[3]) - (+t[2]) + (+t[1])) % (+t[1])));
    c = defs.matrix.generate(); t = c.prompt.match(/rows ([01]+)(?: and ([01]+))?(?: and ([01]+))? \(row 1.*key x = ([01]+)\./);
    const rows = [t[1], t[2], t[3]].filter(Boolean).map((r) => parseInt(r, 2)), x = parseInt(t[4], 2);
    assert.equal(c.options.find((o) => o[0] === c.answer)[1], String(rows.reduce((h, r, i) => h | (par(r & x) << i), 0)));
    c = defs.hop.generate(); t = c.prompt.match(/home bucket (\d+) is ([01]+) .*H = (\d+) and the table has (\d+) buckets/);
    const want = []; for (let k = 0; k < +t[3]; k++) if ((parseInt(t[2], 2) >> k) & 1) want.push(((+t[1]) + k) % (+t[4]));
    assert.equal(c.options.find((o) => o[0] === c.answer)[1], want.join(', '));
  }
});
test('sandboxes compute the typed input: defaults run, input and change recalculate, bad input is rejected and recovers', () => {
  const { defs, canvases, fields, msgs, forms } = load();
  const text = (n) => canvases[n].attrs['aria-label'];
  defs.universal.sandbox(); assert.ok(text('universal').includes('x: (7 × 9 + 4) mod 101 = 67, then mod 10 = bucket 7'));
  assert.ok(text('universal').includes('y: (7 × 31 + 4) mod 101 = 19, then mod 10 = bucket 9'));
  assert.ok(text('universal').includes('All 10100 functions (a, b): 920 put x and y together = 46/505'));
  assert.equal(msgs.universal.textContent, 'Computed from your input.');
  fields.universal.x.value = '12'; defs.universal.sandbox(); assert.ok(text('universal').includes('x: (7 × 12 + 4) mod 101 = 88, then mod 10 = bucket 8'));
  Object.assign(fields.universal, {}); fields.universal.p.value = '1000000007'; fields.universal.m.value = '1000000'; fields.universal.a.value = '123456789'; fields.universal.b.value = '987654321'; fields.universal.x.value = '42'; fields.universal.y.value = '';
  defs.universal.sandbox(); assert.ok(text('universal').includes('= 172839417, then mod 1000000 = bucket 839417'));
  assert.ok(!text('universal').includes('All '));
  Object.assign(Object.fromEntries(Object.entries({ p: '101', m: '10', a: '7', b: '4', x: '9', y: '31' }).map(([k, v]) => [k, v])), {});
  for (const [k, v] of Object.entries({ p: '101', m: '10', a: '7', b: '4', x: '9', y: '31' })) fields.universal[k].value = v;
  for (const [k, val, re] of [['p', '100', /prime/], ['m', '0', /Table size m/], ['a', '0', /a must be from 1/], ['x', '5000000000', /Key x/]]) {
    const keep = fields.universal[k].value; fields.universal[k].value = val; defs.universal.sandbox();
    assert.match(msgs.universal.textContent, re); assert.equal(text('universal'), 'Input needs attention.'); fields.universal[k].value = keep; defs.universal.sandbox(); assert.equal(msgs.universal.textContent, 'Computed from your input.');
  }
  fields.universal.p.value = '101'; fields.universal.m.value = '10'; fields.universal.a.value = '7'; fields.universal.b.value = '4'; fields.universal.x.value = '9'; fields.universal.y.value = '9'; defs.universal.sandbox();
  assert.match(msgs.universal.textContent, /different/);

  defs.matrix.sandbox();
  assert.ok(text('matrix').includes('h(x) = 01') && text('matrix').includes('x and y collide') && text('matrix').includes('M z = 00 (zero: collision)'));
  fields.matrix.x.value = '1111'; defs.matrix.sandbox(); assert.ok(text('matrix').includes('h(x) = 10   (y2 … y1) = integer 2'));
  fields.matrix.rows.value = '0101, 111'; defs.matrix.sandbox(); assert.match(msgs.matrix.textContent, /Each row/);
  fields.matrix.rows.value = '0101'; fields.matrix.y.value = '01'; defs.matrix.sandbox(); assert.match(msgs.matrix.textContent, /y must be 4 binary/);
  fields.matrix.x.value = '1a11'; defs.matrix.sandbox(); assert.match(msgs.matrix.textContent, /x must be/);

  defs.robin.sandbox(); assert.ok(text('robin').includes('swap in bucket 5: E (PSL 2) takes it from D (PSL 1)') && text('robin').includes('Robin Hood reads 4 buckets') && text('robin').includes('linear probing reads 5 buckets'));
  assert.ok(text('robin').includes('Robin Hood (key PSL): 0=· 1=· 2=A 0 3=B 1 4=C 2 5=E 2 6=D 2 7=·'));
  fields.robin.items.value = 'A:2, B:9'; defs.robin.sandbox(); assert.match(msgs.robin.textContent, /Home bucket of B/);
  fields.robin.items.value = 'A:2, A:3'; defs.robin.sandbox(); assert.match(msgs.robin.textContent, /twice/);
  fields.robin.items.value = 'A 2'; defs.robin.sandbox(); assert.match(msgs.robin.textContent, /look like A:2/);
  fields.robin.items.value = 'A:1, B:1'; fields.robin.target.value = 'B:1'; fields.robin.m.value = '3'; defs.robin.sandbox(); assert.ok(text('robin').includes('found in 2'));

  defs.hop.sandbox(); assert.ok(text('hop').includes('hop: B (home 4) moves from bucket 4 to 7') && text('hop').includes('2 buckets compared, found in bucket 4') && text('hop').includes('bitmaps: 3 → 0011, 4 → 1000, 5 → 0001, 6 → 0001'));
  fields.hop.H.value = '1'; defs.hop.sandbox(); assert.ok(text('hop').includes('fails'));
  fields.hop.H.value = '9'; defs.hop.sandbox(); assert.match(msgs.hop.textContent, /Neighborhood H/);

  defs.quality.sandbox(); assert.ok(text('quality').includes('changed output bits: 15 of 32') && text('quality').includes('flipped = 34'));
  fields.quality.hash.value = 'toy multiply'; fields.quality.x.value = '5'; fields.quality.bit.value = '8'; fields.quality.samples.value = '2000'; defs.quality.sandbox();
  assert.ok(text('quality').includes('lowest output bit ever changed: 8, output bits that never changed: 8'));
  fields.quality.bit.value = '32'; defs.quality.sandbox(); assert.match(msgs.quality.textContent, /Input bit/);
  fields.quality.bit.value = '3'; fields.quality.samples.value = '0'; defs.quality.sandbox(); assert.match(msgs.quality.textContent, /Samples/);

  // input and change both recalculate, Enter and submit do nothing
  NAMES.forEach((n) => { assert.ok(forms[n].listeners.input && forms[n].listeners.change && forms[n].listeners.submit && forms[n].listeners.keydown, n); });
  let prevented = 0; forms.hop.listeners.keydown.forEach((f) => f({ key: 'Enter', preventDefault() { prevented++; } })); forms.hop.listeners.submit.forEach((f) => f({ preventDefault() { prevented++; } }));
  assert.equal(prevented, 2);
});
