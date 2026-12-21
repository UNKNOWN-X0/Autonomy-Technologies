/* Pure maths for the APDR 1213a lab: amortised doubling costs, growth ratios, recursion-tree totals,
   the GIL model and the speedup laws. No DOM; loaded by the lab page and by node. */
(function (root) {
  "use strict";

  /* Doubling array that starts at capacity 1 (guide 12.1): the append that finds the array full copies every entry. */
  function amortised(n) {
    let cap = 1, copies = 0, resizes = 0;
    for (let i = 0; i < n; i++) {
      if (i === cap) { copies += cap; cap *= 2; resizes++; }
    }
    return { appends: n, capacity: cap, resizes, copies, operations: n + copies };
  }

  /* n log2 n against n^1.5 (guide 12.3): the ratio tends to 0, so n log n is in o(n^1.5). */
  function bounds(n) {
    const f = n * Math.log2(n), g = Math.pow(n, 1.5);
    return { f, g, ratio: f / g };
  }

  /* Mergesort tree with L levels and N = 2^L entries (guide 12.4): every level does N work. */
  function recursionTree(levels) {
    const size = Math.pow(2, levels);
    let total = 0;
    for (let level = 0; level < levels; level++) total += Math.pow(2, level) * (size / Math.pow(2, level));
    return { levels, size, perLevel: size, total };
  }

  /* n threads each run the lecture's cpu_work (10,000,000 loop iterations, slide 70), guide 13.2.
     Times are in units of one thread's run. With the GIL one thread runs bytecode at a time, so the runs add up;
     n cores running in parallel would need one unit. Blocking I/O waits can overlap (slide 69). */
  const CPU_WORK_ITERATIONS = 10000000;
  function gil(n) {
    return {
      threads: n,
      iterations: n * CPU_WORK_ITERATIONS,
      gilTime: n,
      idealTime: 1,
      gilSpeedup: 1,
      ioSequential: n,
      ioOverlapped: 1
    };
  }

  /* Amdahl: serial fraction s, N workers, fixed problem size (guide 13.5). */
  function amdahl(s, N) { return 1 / (s + (1 - s) / N); }
  /* Gustafson: parallel fraction p of the scaled run, N workers. */
  function gustafson(p, N) { return 1 - p + p * N; }

  const api = { amortised, bounds, recursionTree, gil, amdahl, gustafson, CPU_WORK_ITERATIONS };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.APDR1213A = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
