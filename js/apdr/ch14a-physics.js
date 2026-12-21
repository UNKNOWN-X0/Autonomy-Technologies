/* Pure run, merge-policy, power and entropy calculations for APDR 14a, following Lecture 14a's code.
   Slide 34: natural runs. Slide 53: minrun extension. Slides 52-54: Timsort invariants. Slide 55: linear merge.
   Slide 66 and slide 94: the two size-based power routines. Slides 69 and 71: merge while top power <= new power. */
(function (root) {
  'use strict';
  function detectRuns(input) {
    const a = input.slice(), runs = [];
    let start = 0;
    while (start < a.length) {
      let end = start;
      if (end + 1 < a.length && a[end] > a[end + 1]) {
        while (end + 1 < a.length && a[end] > a[end + 1]) end++;
        runs.push({ start, end, values: a.slice(start, end + 1).reverse(), direction: 'descending (reversed)' });
      } else {
        while (end + 1 < a.length && a[end] <= a[end + 1]) end++;
        runs.push({ start, end, values: a.slice(start, end + 1), direction: 'nondecreasing' });
      }
      start = end + 1;
    }
    return runs;
  }
  /* Slide 53's sort loop: find a run at the position, extend it to minrun by insertion sort, continue after it. */
  function extendRuns(input, minrun) {
    const a = input.slice(), runs = [];
    let i = 0;
    while (i < a.length) {
      let lo = i, hi = i, reversed = false;
      if (i + 1 < a.length) {
        if (a[i] > a[i + 1]) { while (hi + 1 < a.length && a[hi] > a[hi + 1]) hi++; reversed = true; }
        else while (hi + 1 < a.length && a[hi] <= a[hi + 1]) hi++;
      }
      if (reversed) { const r = a.slice(lo, hi + 1).reverse(); for (let k = 0; k < r.length; k++) a[lo + k] = r[k]; }
      const natural = hi - lo + 1; let extended = false;
      if (natural < minrun) {
        hi = Math.min(lo + minrun - 1, a.length - 1); extended = hi - lo + 1 > natural;
        for (let k = lo + 1; k <= hi; k++) {
          const x = a[k]; let j = k - 1;
          while (j >= lo && a[j] > x) { a[j + 1] = a[j]; j--; }
          a[j + 1] = x;
        }
      }
      runs.push({ start: lo, end: hi, values: a.slice(lo, hi + 1), natural, added: hi - lo + 1 - natural, reversed, extended });
      i = hi + 1;
    }
    return { array: a, runs };
  }
  function merge(a, b) {
    let i = 0, j = 0, comparisons = 0; const values = [];
    while (i < a.length && j < b.length) {
      comparisons++;
      if (a[i] <= b[j]) values.push(a[i++]); else values.push(b[j++]);
    }
    return { values: values.concat(a.slice(i), b.slice(j)), comparisons };
  }
  function computePower(size1, size2) { /* slide 66 */
    const combined = size1 + size2; let power = 0, tmp = combined;
    while (tmp > 1) { tmp >>= 1; power++; }
    if (Math.min(size1, size2) / combined > 0.4) power++;
    return power;
  }
  function computePowerFast(size1, size2) { /* slide 94 */
    const combined = size1 + size2;
    if (combined <= 1) return 0;
    let power = 0, tmp = combined;
    while (tmp > 0) { tmp >>= 1; power++; } /* int.bit_length() */
    if (Math.min(size1, size2) * 2 > Math.max(size1, size2)) power++;
    return power;
  }
  function entropy(sizes) {
    const n = sizes.reduce((s, x) => s + x, 0); let h = 0;
    sizes.forEach(function (s) { if (s > 0) h -= (s / n) * Math.log2(s / n); });
    return h;
  }
  function mergePolicy(inputRuns, policy, powerFn) {
    const stack = [], events = [], pushes = []; let comparisons = 0, cost = 0;
    function combine(i) { /* merge stack[i] and stack[i + 1] */
      const left = stack[i], right = stack[i + 1], r = merge(left.values, right.values);
      comparisons += r.comparisons; cost += r.values.length;
      events.push({ left: left.values.length, right: right.values.length, comparisons: r.comparisons });
      stack.splice(i, 2, { values: r.values, power: left.power });
    }
    const len = function (k) { return stack[k].values.length; };
    inputRuns.forEach(function (run) {
      const size = run.values.length;
      if (policy === 'power') {
        const newPower = stack.length ? powerFn(len(stack.length - 1), size) : 0, before = events.length;
        while (stack.length >= 2 && stack[stack.length - 1].power <= newPower) combine(stack.length - 2);
        pushes.push({ size, power: newPower, merges: events.length - before });
        stack.push({ values: run.values.slice(), power: newPower });
        return;
      }
      stack.push({ values: run.values.slice() });
      if (policy === 'left') while (stack.length > 1) combine(stack.length - 2);
      if (policy === 'timsort') {
        while (stack.length >= 2) { /* slide 52 */
          const n = stack.length;
          if (n >= 3) {
            if (len(n - 1) <= len(n - 2) + len(n - 3)) { combine(len(n - 3) < len(n - 1) ? n - 3 : n - 2); continue; }
            if (len(n - 2) <= len(n - 3)) { combine(n - 3); continue; }
          }
          if (len(n - 1) <= len(n - 2)) { combine(n - 2); continue; }
          break;
        }
      }
    });
    while (stack.length > 1) combine(stack.length - 2);
    return { values: stack.length ? stack[0].values : [], comparisons, cost, events, pushes };
  }
  function nodePowers(runs, powerFn) {
    const f = powerFn || computePower, out = [];
    for (let i = 0; i + 1 < runs.length; i++) out.push(f(runs[i].values.length, runs[i + 1].values.length));
    return out;
  }
  function inversions(a) { let c = 0; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (a[i] > a[j]) c++; return c; }
  function analyze(input, powerFn) {
    const runs = detectRuns(input), sizes = runs.map(r => r.values.length), f = powerFn || computePower;
    return {
      runs, sizes, powers: nodePowers(runs, f), inversions: inversions(input), entropy: entropy(sizes),
      timsort: mergePolicy(runs, 'timsort'), powersort: mergePolicy(runs, 'power', f), left: mergePolicy(runs, 'left')
    };
  }
  const api = { detectRuns, extendRuns, merge, computePower, computePowerFast, entropy, mergePolicy, nodePowers, inversions, analyze };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.APDR14A = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
