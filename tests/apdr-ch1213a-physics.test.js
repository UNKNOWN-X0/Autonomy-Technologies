const test = require("node:test");
const assert = require("node:assert/strict");
const P = require("../js/apdr/ch1213a-physics.js");

test("amortised doubling: guide practice 1 and 11 (15 copies before capacity 16)", () => {
  const a = P.amortised(16);
  assert.equal(a.copies, 15);          // 1 + 2 + 4 + 8
  assert.equal(a.resizes, 4);
  assert.equal(a.capacity, 16);
  assert.equal(a.operations, 31);      // 16 inserts + 15 copies
  assert.equal(P.amortised(17).copies, 31); // the 17th append copies 16 more
  assert.equal(P.amortised(1).copies, 0);
  assert.equal(P.amortised(2).copies, 1);
});

test("amortised doubling: copies stay below 2n and operations below 3n for every n up to 1024", () => {
  for (let n = 1; n <= 1024; n++) {
    const a = P.amortised(n);
    assert.ok(a.copies < 2 * n, "copies < 2n at n=" + n);
    assert.ok(a.operations < 3 * n, "operations < 3n at n=" + n); // the accounting charge of 3 per append
  }
});

test("growth ratio: n log n against n^1.5 (guide 12.3)", () => {
  const b = P.bounds(1000);
  assert.equal(Math.round(b.f), 9966);
  assert.equal(Math.round(b.g), 31623);
  assert.ok(Math.abs(b.ratio - 0.3152) < 1e-4);
  assert.ok(P.bounds(1e6).ratio < P.bounds(1000).ratio && P.bounds(1e6).ratio < 0.02);
});

test("recursion tree: each level costs N and the total is N times L", () => {
  assert.deepEqual(P.recursionTree(6), { levels: 6, size: 64, perLevel: 64, total: 384 });
  assert.equal(P.recursionTree(10).total, 1024 * 10); // guide recall 12.4: about 10 240 units
  for (let L = 1; L <= 20; L++) {
    const t = P.recursionTree(L);
    assert.equal(t.total, t.size * L);
  }
});

test("GIL model: n CPU-bound threads add up, I/O waits overlap (slides 69-71)", () => {
  const g = P.gil(4);
  assert.equal(g.iterations, 40000000);
  assert.equal(g.gilTime, 4);
  assert.equal(g.idealTime, 1);
  assert.equal(g.gilSpeedup, 1);
  assert.equal(g.ioSequential, 4);
  assert.equal(g.ioOverlapped, 1);
});

test("Amdahl: lab challenges and guide practice 10, 23 and exam B", () => {
  assert.equal(Number(P.amdahl(0.01, 100).toFixed(2)), 50.25);
  assert.equal(Number(P.amdahl(0.02, 8).toFixed(2)), 7.02);
  assert.equal(Number(P.amdahl(0.1, 4).toFixed(2)), 3.08);  // guide recall 13.5
  assert.ok(Math.abs(P.amdahl(0.05, 1e9) - 20) < 1e-6);    // limit 1/s
  assert.equal(P.amdahl(0.3, 1), 1);
});

test("Gustafson: practice 20 and guide recall 13.5", () => {
  assert.equal(Number(P.gustafson(0.99, 100).toFixed(2)), 99.01);
  assert.equal(Number(P.gustafson(0.9, 4).toFixed(2)), 3.7);
});

test("100 n log2 n exceeds 2 n^2 until n reaches 439 (guide 12.3)", () => {
  const big = (n) => 100 * n * Math.log2(n) > 2 * n * n;
  assert.ok(big(438) && !big(439));
});
