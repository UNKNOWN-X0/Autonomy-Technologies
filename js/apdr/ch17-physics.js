/* APDR Lecture 17: graph storage, BFS, DFS and Dijkstra on typed edge lists. No DOM.
 *
 * Edge syntax (one item per ";" or line): A>B directed, A-B undirected (both directions), optional ":weight",
 * and a lone name for an isolated vertex. Neighbours are kept in the order the edges are typed, which is the
 * order every traversal below uses. The code follows the lecture's pseudocode: BFS marks a vertex when it is
 * queued (slides 15-17), recursive DFS marks it on entry (slides 11-12), the stack version marks it when it is
 * pushed (slide 18), and Dijkstra relaxes edges to unknown vertices only (slide 38). */
(function (root) {
  'use strict';
  var MAX_VERTICES = 12, MAX_EDGES = 40;

  function cmp(a, b) {
    var na = /^\d+$/.test(a), nb = /^\d+$/.test(b);
    if (na && nb) return Number(a) - Number(b);
    return a < b ? -1 : a > b ? 1 : 0;
  }

  // opt.weights: 'none' (no weights allowed), 'required', or 'optional'; opt.negative: allow weights below zero.
  function parse(text, opt) {
    opt = opt || {};
    var mode = opt.weights || 'none';
    var norm = String(text).replace(/\u2212/g, '-').replace(/\u2192/g, '>').replace(/->/g, '>');
    var items = norm.split(/[\n;,]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    var vertices = [], adj = {}, edges = [], seen = {};
    function add(v) { if (!(v in adj)) { adj[v] = []; vertices.push(v); } }
    items.forEach(function (item) {
      var m = /^([A-Za-z0-9]{1,6})\s*([>-])\s*([A-Za-z0-9]{1,6})(?:\s*:\s*([-+]?\d+(?:\.\d+)?|\.\d+))?$/.exec(item);
      if (!m) {
        var lone = /^([A-Za-z0-9]{1,6})$/.exec(item);
        if (lone) { add(lone[1]); return; }
        throw new Error('Cannot read “' + item + '”. Write A>B for a directed edge or A-B for an undirected one' + (mode === 'none' ? '.' : ', then :weight, for example A>B:2.'));
      }
      var a = m[1], dir = m[2] === '>', b = m[3], w = 1;
      if (m[4] !== undefined) {
        if (mode === 'none') throw new Error('This experiment counts edges, so remove the weight from “' + item + '”.');
        w = Number(m[4]);
        if (!opt.negative && w < 0) throw new Error('Dijkstra needs non-negative weights; “' + item + '” is negative. The next experiment explores negative edges.');
      } else if (mode === 'required') {
        throw new Error('Give “' + item + '” a weight, for example ' + item + ':2.');
      }
      add(a); add(b);
      var pairs = dir || a === b ? [[a, b]] : [[a, b], [b, a]];
      pairs.forEach(function (p) {
        var key = p[0] + '>' + p[1];
        if (seen[key]) throw new Error('The edge ' + p[0] + ' to ' + p[1] + ' is listed twice.');
        seen[key] = true;
        adj[p[0]].push({ to: p[1], w: w });
      });
      edges.push({ a: a, b: b, w: w, directed: dir });
    });
    if (!vertices.length) throw new Error('Enter at least one edge, for example A>B or A-B.');
    if (vertices.length > MAX_VERTICES) throw new Error('Use at most ' + MAX_VERTICES + ' vertices.');
    if (edges.length > MAX_EDGES) throw new Error('Use at most ' + MAX_EDGES + ' edges.');
    return { vertices: vertices, adj: adj, edges: edges };
  }

  function need(g, v, what) {
    if (!/^[A-Za-z0-9]{1,6}$/.test(v)) throw new Error('Enter one vertex name for the ' + what + '.');
    if (!(v in g.adj)) throw new Error('The ' + what + ' “' + v + '” is not in the edge list.');
  }

  function outNeighbours(g, v) { return g.adj[v].map(function (e) { return e.to; }); }
  function inNeighbours(g, v) {
    return g.vertices.filter(function (u) { return g.adj[u].some(function (e) { return e.to === v; }); });
  }

  // Slides 5-7: matrix cells, list entries and the stated costs of two neighbour queries.
  function storage(g, query) {
    var n = g.vertices.length, matrix = g.vertices.map(function (u) {
      return g.vertices.map(function (v) { return g.adj[u].some(function (e) { return e.to === v; }) ? 1 : 0; });
    });
    var entries = 0;
    g.vertices.forEach(function (u) { entries += g.adj[u].length; });
    var out = { vertices: g.vertices.slice(), n: n, m: entries, matrix: matrix, cells: n * n, entries: entries,
      listSteps: n + entries };
    if (query) {
      out.query = query;
      out.out = outNeighbours(g, query);
      out.in = inNeighbours(g, query);
      out.outCells = n;                       // row scan
      out.outListSteps = g.adj[query].length; // one list
      out.inCells = n;                        // column scan
      out.inListSteps = n + entries;          // every list
    }
    return out;
  }

  function pathTo(edgeTo, target) {
    if (!(target in edgeTo)) return null;
    var p = [], v = target, guard = 0;
    while (v !== null && v !== undefined && guard++ < 1000) { p.push(v); v = edgeTo[v]; }
    return p.reverse();
  }

  // Slides 15-17 and 22-24.
  function bfs(g, start) {
    var queue = [start], seen = {}, order = [], dist = {}, edgeTo = {};
    seen[start] = true; dist[start] = 0; edgeTo[start] = null;
    while (queue.length) {
      var u = queue.shift(); order.push(u);
      g.adj[u].forEach(function (e) {
        if (!seen[e.to]) { seen[e.to] = true; edgeTo[e.to] = u; dist[e.to] = dist[u] + 1; queue.push(e.to); }
      });
    }
    return { order: order, dist: dist, edgeTo: edgeTo, unreachable: g.vertices.filter(function (v) { return !seen[v]; }) };
  }

  // Slides 11-12: visit on entry, try the neighbours in listed order, backtrack.
  function dfsRecursive(g, start) {
    var seen = {}, order = [], edgeTo = {};
    edgeTo[start] = null;
    (function go(u) {
      seen[u] = true; order.push(u);
      g.adj[u].forEach(function (e) { if (!seen[e.to]) { edgeTo[e.to] = u; go(e.to); } });
    })(start);
    return { order: order, edgeTo: edgeTo, unreachable: g.vertices.filter(function (v) { return !seen[v]; }) };
  }

  // Can the recursive DFS of slides 11-12 produce this order for some neighbour order? Each next vertex must be an
  // unvisited neighbour of the deepest vertex on the recursion stack that still has one, and nothing reachable may be left out.
  function isDfsOrder(g, start, order) {
    if (!order.length || order[0] !== start) return false;
    var seen = {}, stack = [start], i;
    seen[start] = true;
    function fresh(u) { return g.adj[u].filter(function (e) { return !seen[e.to]; }); }
    for (i = 1; i < order.length; i++) {
      while (stack.length && !fresh(stack[stack.length - 1]).length) stack.pop();
      if (!stack.length) return false;
      var x = order[i];
      if (seen[x] || !fresh(stack[stack.length - 1]).some(function (e) { return e.to === x; })) return false;
      seen[x] = true; stack.push(x);
    }
    return !stack.some(function (u) { return fresh(u).length > 0; });
  }

  // Slide 18: the queue replaced by a stack, vertices marked when pushed.
  function dfsStack(g, start) {
    var stack = [start], seen = {}, order = [], edgeTo = {};
    seen[start] = true; edgeTo[start] = null;
    while (stack.length) {
      var u = stack.pop(); order.push(u);
      g.adj[u].forEach(function (e) { if (!seen[e.to]) { seen[e.to] = true; edgeTo[e.to] = u; stack.push(e.to); } });
    }
    return { order: order, edgeTo: edgeTo, unreachable: g.vertices.filter(function (v) { return !seen[v]; }) };
  }

  // Slide 38. opt.tie 'first' (default) settles the alphabetically first of equally close vertices, as the
  // slides' tables do; 'last' settles the other end. The slides only say ties are resolved "somehow".
  function dijkstra(g, start, opt) {
    var tieLast = opt && opt.tie === 'last';
    var dist = {}, edgeTo = {}, known = {}, settled = [], steps = [];
    g.vertices.forEach(function (v) { dist[v] = Infinity; });
    dist[start] = 0; edgeTo[start] = null;
    for (;;) {
      var u = null;
      g.vertices.forEach(function (v) {
        if (known[v] || dist[v] === Infinity) return;
        if (u === null || dist[v] < dist[u] || (dist[v] === dist[u] && (tieLast ? cmp(v, u) > 0 : cmp(v, u) < 0))) u = v;
      });
      if (u === null) break;
      known[u] = true; settled.push(u);
      var updates = [];
      g.adj[u].forEach(function (e) {
        if (known[e.to]) return;
        var d = dist[u] + e.w;
        if (d < dist[e.to]) { updates.push({ to: e.to, from: dist[e.to], dist: d }); dist[e.to] = d; edgeTo[e.to] = u; }
      });
      steps.push({ vertex: u, dist: dist[u], updates: updates });
    }
    var out = {};
    g.vertices.forEach(function (v) { out[v] = dist[v] === Infinity ? null : dist[v]; });
    return { settled: settled, dist: out, edgeTo: edgeTo, steps: steps };
  }

  // Reference answer that does not depend on the order of settling (Bellman-Ford).
  function trueDistances(g, start) {
    var dist = {}, n = g.vertices.length, i, changed = true;
    g.vertices.forEach(function (v) { dist[v] = Infinity; });
    dist[start] = 0;
    for (i = 0; i < n && changed; i++) {
      changed = false;
      g.vertices.forEach(function (u) {
        if (dist[u] === Infinity) return;
        g.adj[u].forEach(function (e) { if (dist[u] + e.w < dist[e.to]) { dist[e.to] = dist[u] + e.w; changed = true; } });
      });
    }
    var out = {}, cycle = changed;
    g.vertices.forEach(function (v) { out[v] = dist[v] === Infinity ? null : dist[v]; });
    return { dist: out, negativeCycle: cycle };
  }

  var api = { parse: parse, need: need, outNeighbours: outNeighbours, inNeighbours: inNeighbours, storage: storage,
    pathTo: pathTo, bfs: bfs, dfsRecursive: dfsRecursive, isDfsOrder: isDfsOrder, dfsStack: dfsStack, dijkstra: dijkstra,
    trueDistances: trueDistances, cmp: cmp };
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.APDR17 = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
