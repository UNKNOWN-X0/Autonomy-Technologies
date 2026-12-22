/* Pure binary-tree and BST calculations for APDR Lecture 15. */
(function (root) {
  'use strict';

  function node(key, left, right) { return { key: key, left: left || null, right: right || null }; }
  function height(tree) { return tree ? 1 + Math.max(height(tree.left), height(tree.right)) : -1; }
  function count(tree) { return tree ? 1 + count(tree.left) + count(tree.right) : 0; }
  function leaves(tree) { return tree ? (tree.left || tree.right ? leaves(tree.left) + leaves(tree.right) : 1) : 0; }
  function parseLevel(text) {
    var parts = text.split(',').map(function (x) { return x.trim(); });
    if (!parts.length || parts.length > 31 || parts.some(function (x) { return !x || (x !== 'null' && !/^-?\d+$/.test(x)); })) throw new Error('Use 1–31 comma-separated integers or null.');
    var a = parts.map(function (x) { return x === 'null' ? null : Number(x); });
    for (var i = 1; i < a.length; i++) if (a[i] !== null && a[Math.floor((i - 1) / 2)] === null) throw new Error('A node cannot have a missing parent.');
    function build(i) { return i >= a.length || a[i] === null ? null : node(a[i], build(2 * i + 1), build(2 * i + 2)); }
    return build(0);
  }
  function insert(tree, key) {
    if (!tree) return { tree: node(key), path: [key], inserted: true };
    var path = [], cur = tree;
    while (cur) {
      path.push(cur.key);
      if (key === cur.key) return { tree: tree, path: path, inserted: false };
      var side = key < cur.key ? 'left' : 'right';
      if (!cur[side]) { cur[side] = node(key); path.push(key); return { tree: tree, path: path, inserted: true }; }
      cur = cur[side];
    }
  }
  function search(tree, key) {
    var path = [], cur = tree;
    while (cur) { path.push(cur.key); if (cur.key === key) return { found: true, path: path }; cur = key < cur.key ? cur.left : cur.right; }
    return { found: false, path: path };
  }
  function bst(values) { var t = null; values.forEach(function (x) { t = insert(t, x).tree; }); return t; }
  function balance(tree) { return tree ? height(tree.left) - height(tree.right) : 0; }
  function rotationCase(tree, inserted) {
    var p = tree, parent = null, side = null;
    while (p && p.key !== inserted) { parent = p; side = inserted < p.key ? 'left' : 'right'; p = p[side]; }
    var cur = tree, chain = [];
    while (cur && cur !== p) { chain.push(cur); cur = inserted < cur.key ? cur.left : cur.right; }
    for (var i = chain.length - 1; i >= 0; i--) {
      var n = chain[i], b = balance(n);
      if (Math.abs(b) > 1) {
        var leftHeavy = b > 1, child = leftHeavy ? n.left : n.right;
        var inner = leftHeavy ? inserted > child.key : inserted < child.key;
        return (leftHeavy ? (inner ? 'left-right' : 'right') : (inner ? 'right-left' : 'left')) + ' rotation';
      }
    }
    return 'no rotation needed';
  }
  var api = { node: node, height: height, count: count, leaves: leaves, parseLevel: parseLevel, insert: insert, search: search, bst: bst, balance: balance, rotationCase: rotationCase };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.APDR15 = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
