/* Calculations for APDR Lecture 15a: augmentation, ranges, k-d search and path copying. No DOM. */
(function (root) {
  'use strict';
  var RANGE_MSG = 'Use an in-range interval with left ≤ right.';

  /* Subtree-size augmentation (slides 3-12): size = left + right + 1. Keys must be distinct, as the slide code skips duplicates. */
  function tree(values) {
    var a = values.slice().sort(function (x, y) { return x - y; });
    for (var i = 1; i < a.length; i++) if (a[i] === a[i - 1]) throw new Error('Keys must be distinct; the lecture’s insert skips duplicates.');
    function build(lo, hi) {
      if (lo >= hi) return null;
      var mid = (lo + hi) >> 1;
      return { value: a[mid], size: hi - lo, left: build(lo, mid), right: build(mid + 1, hi) };
    }
    return build(0, a.length);
  }
  function select(t, k) {
    if (!t || k < 1 || k > t.size) return null;
    var left = t.left ? t.left.size : 0;
    return k === left + 1 ? t.value : k <= left ? select(t.left, k) : select(t.right, k - left - 1);
  }
  /* Number of stored keys <= x (slide 12). */
  function rank(t, x) {
    if (!t) return 0;
    if (x < t.value) return rank(t.left, x);
    return (t.left ? t.left.size : 0) + 1 + rank(t.right, x);
  }

  /* Segment tree over [0, n-1] split at mid = (lo + hi) >> 1, as on slides 13-16 and 59. */
  function checkRange(n, l, r) { if (!n || l < 0 || r >= n || l > r) throw new Error(RANGE_MSG); }
  function rangeMin(a, l, r) {
    checkRange(a.length, l, r);
    function query(lo, hi) {
      if (l <= lo && hi <= r) { var m = Infinity; for (var i = lo; i <= hi; i++) m = Math.min(m, a[i]); return m; }
      var mid = (lo + hi) >> 1, out = Infinity;
      if (l <= mid) out = Math.min(out, query(lo, mid));
      if (r > mid) out = Math.min(out, query(mid + 1, hi));
      return out;
    }
    return query(0, a.length - 1);
  }
  /* The fully covered segment-tree nodes a query combines, left to right, each with its stored minimum. */
  function cover(a, l, r) {
    checkRange(a.length, l, r);
    var out = [];
    (function walk(lo, hi) {
      if (r < lo || hi < l) return;
      if (l <= lo && hi <= r) { var m = Infinity; for (var i = lo; i <= hi; i++) m = Math.min(m, a[i]); out.push({ lo: lo, hi: hi, min: m }); return; }
      var mid = (lo + hi) >> 1; walk(lo, mid); walk(mid + 1, hi);
    })(0, a.length - 1);
    return out;
  }
  function rangeAdd(a, l, r, d) {
    checkRange(a.length, l, r);
    var b = a.slice();
    for (var i = l; i <= r; i++) b[i] += d;
    return b;
  }

  /* Fenwick tree (slide 63): one-based table, entry i covers [i - lowbit(i) + 1, i]. */
  function fenwick(a) {
    var bit = Array(a.length + 1).fill(0);
    function add(i, d) { for (i++; i < bit.length; i += i & -i) bit[i] += d; }
    function prefix(i) { var s = 0; for (i++; i > 0; i -= i & -i) s += bit[i]; return s; }
    a.forEach(function (x, i) { add(i, x); });
    return {
      table: bit.slice(1),
      prefix: prefix,
      range: function (l, r) { checkRange(a.length, l, r); return prefix(r) - (l ? prefix(l - 1) : 0); }
    };
  }

  /* k-d tree (slides 74-78): median split on the current axis, axes in turn, nearest neighbour with the far-side test. */
  function kd(points) {
    if (!points.length || !points[0].length || points.some(function (p) { return p.length !== points[0].length; })) throw new Error('Enter points with the same positive number of coordinates.');
    var k = points[0].length;
    function build(ps, axis) {
      if (!ps.length) return null;
      ps.sort(function (a, b) { return a[axis] - b[axis]; });
      var m = ps.length >> 1;
      return { p: ps[m], axis: axis, left: build(ps.slice(0, m), (axis + 1) % k), right: build(ps.slice(m + 1), (axis + 1) % k) };
    }
    return build(points.map(function (p) { return p.slice(); }), 0);
  }
  function count(t) { return t ? 1 + count(t.left) + count(t.right) : 0; }
  /* Returns the nearest point, its squared distance, the points inspected in order, and how many far sides were skipped. */
  function nearest(t, q) {
    var best = null, d2 = Infinity, visited = [], pruned = 0;
    function walk(n) {
      if (!n) return;
      visited.push(n.p);
      var d = n.p.reduce(function (s, x, i) { return s + (x - q[i]) * (x - q[i]); }, 0);
      if (d < d2) { best = n.p; d2 = d; }
      var delta = q[n.axis] - n.p[n.axis], near = delta < 0 ? n.left : n.right, far = delta < 0 ? n.right : n.left;
      walk(near);
      if (delta * delta < d2) walk(far); else if (far) pruned += count(far);
    }
    walk(t);
    return { point: best, distanceSquared: d2, visited: visited, skipped: pruned };
  }

  /* Persistent BST by path copying (slides 85-88): each insert returns a new root and copies only the search path. */
  function persistent(values) {
    var roots = [], created = [];
    function insert(node, v, made) {
      if (!node) { made.n++; return { value: v, left: null, right: null }; }
      if (v < node.value) { made.n++; return { value: node.value, left: insert(node.left, v, made), right: node.right }; }
      if (v > node.value) { made.n++; return { value: node.value, left: node.left, right: insert(node.right, v, made) }; }
      return node; // already present: shared
    }
    values.forEach(function (v, i) {
      var made = { n: 0 };
      roots.push(i === 0 ? insert(null, v, made) : insert(roots[i - 1], v, made));
      created.push(made.n);
    });
    function contains(version, key) {
      if (version < 0 || version >= roots.length) throw new Error('Use an existing version.');
      var n = roots[version];
      while (n) { if (key === n.value) return true; n = key < n.value ? n.left : n.right; }
      return false;
    }
    function inorder(version) {
      var out = [];
      (function walk(n) { if (n) { walk(n.left); out.push(n.value); walk(n.right); } })(roots[version]);
      return out;
    }
    function height(version) { return (function h(n) { return n ? 1 + Math.max(h(n.left), h(n.right)) : 0; })(roots[version]); }
    return { roots: roots, created: created, contains: contains, inorder: inorder, height: height };
  }

  var api = { tree: tree, select: select, rank: rank, rangeMin: rangeMin, cover: cover, rangeAdd: rangeAdd, fenwick: fenwick, kd: kd, nearest: nearest, persistent: persistent };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.APDR15A = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
