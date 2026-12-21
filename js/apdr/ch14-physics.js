/* Pure sorting and searching calculations for APDR Lecture 14. */
(function (root) {
  "use strict";

  function linearSearch(values, target) {
    let comparisons = 0;
    for (let i = 0; i < values.length; i++) {
      comparisons++;
      if (values[i] === target) return { found: true, index: i, comparisons };
    }
    return { found: false, index: -1, comparisons };
  }

  function binarySearch(values, target) {
    let low = 0, high = values.length - 1, comparisons = 0;
    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      comparisons++;
      if (values[mid] === target) return { found: true, index: mid, comparisons };
      if (values[mid] < target) low = mid + 1;
      else high = mid - 1;
    }
    return { found: false, index: -1, comparisons };
  }

  function bubbleSort(input) {
    const values = input.slice(), passes = [], n = values.length;
    let comparisons = 0, swaps = 0;
    /* Slide 16: repeat until a whole pass makes no swap, so a worst case takes n passes. */
    for (;;) {
      let changed = false;
      for (let j = 0; j < n - 1; j++) {
        comparisons++;
        if (values[j] > values[j + 1]) {
          [values[j], values[j + 1]] = [values[j + 1], values[j]];
          swaps++; changed = true;
        }
      }
      passes.push({ values: values.slice(), comparisons, swaps });
      if (!changed) break;
    }
    return { values, passes, comparisons, swaps };
  }

  function selectionSort(input) {
    const values = input.slice(), passes = [], n = values.length;
    let comparisons = 0, swaps = 0;
    for (let start = 0; start < n; start++) {
      for (let j = start; j < n; j++) {
        comparisons++;
        if (values[j] < values[start]) {
          [values[start], values[j]] = [values[j], values[start]];
          swaps++;
        }
      }
      passes.push({ values: values.slice(), comparisons, swaps, minIndex: start });
    }
    return { values, passes, comparisons, swaps };
  }

  /* Slide 27: one comparison per loop step while both lists have items, then copy the rest. */
  function mergeLists(left, right) {
    const out = []; let i = 0, j = 0, comparisons = 0;
    while (i < left.length && j < right.length) {
      comparisons++;
      /* Slide 27 uses a strict <, so on equal values the right item is taken first. */
      if (left[i] < right[j]) out.push(left[i++]); else out.push(right[j++]);
    }
    return { values: out.concat(left.slice(i), right.slice(j)), comparisons };
  }

  function mergeSort(input) {
    let comparisons = 0, merges = 0;
    function sort(a) {
      if (a.length < 2) return a.slice();
      const middle = Math.floor(a.length / 2);
      const m = mergeLists(sort(a.slice(0, middle)), sort(a.slice(middle)));
      merges++; comparisons += m.comparisons;
      return m.values;
    }
    return { values: sort(input), comparisons, merges };
  }

  /* Lecture's quicksort v1: choose the first value, partition into new arrays. */
  function quickSort(input) {
    let comparisons = 0, partitions = 0;
    function sort(a) {
      if (a.length < 2) return a.slice();
      const pivot = a[0], lower = [], upper = [];
      partitions++;
      for (let i = 1; i < a.length; i++) {
        comparisons++;
        if (a[i] < pivot) lower.push(a[i]); else upper.push(a[i]);
      }
      return sort(lower).concat([pivot], sort(upper));
    }
    return { values: sort(input), comparisons, partitions };
  }

  const api = { linearSearch, binarySearch, bubbleSort, selectionSort, mergeLists, mergeSort, quickSort };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.APDR14 = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
