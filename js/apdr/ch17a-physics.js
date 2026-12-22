/* APDR Lecture 17a: Bellman-Ford, currency arbitrage, topological sorting, minimum spanning trees, maximum flow and
 * bipartite matching, run on typed edge lists. No DOM.
 *
 * Edge syntax (one item per ";", "," or line): A>B directed, A-B undirected, optional ":weight", and a lone name for
 * an isolated vertex. Scan orders follow the lecture's code: vertices in the order they first appear and each
 * vertex's edges in the order typed (slides 29, 35, 60, 63, 74, 77). Ties: Prim's heap compares (weight, vertex,
 * parent) as the slide-74 tuples do, vertices counted in order of first appearance; Kruskal's sort is stable, so
 * equal weights keep the typed order (slide 77); Dijkstra settles the alphabetically first of equal distances. */
(function (root) {
  'use strict';
  var MAX_VERTICES = 12, MAX_EDGES = 40, ARB_EPS = 1e-9;

  function cmp(a, b) {
    var na = /^\d+$/.test(a), nb = /^\d+$/.test(b);
    if (na && nb) return Number(a) - Number(b);
    return a < b ? -1 : a > b ? 1 : 0;
  }

  // Builds {vertices, edges, adj} from edges [{a, b, w, directed}]; adj[v] lists arcs {to, w, edge} in typed order.
  function build(vertices, edges) {
    var adj = {}, seen = {};
    vertices.forEach(function (v) { adj[v] = []; });
    edges.forEach(function (e, i) {
      (e.directed || e.a === e.b ? [[e.a, e.b]] : [[e.a, e.b], [e.b, e.a]]).forEach(function (p) {
        var key = p[0] + '>' + p[1];
        if (seen[key]) throw new Error('The edge ' + p[0] + ' to ' + p[1] + ' is listed twice.');
        seen[key] = true;
        adj[p[0]].push({ to: p[1], w: e.w, edge: i });
      });
    });
    return { vertices: vertices, edges: edges, adj: adj };
  }

  // opt.weights: 'none' | 'required' | 'optional'; opt.negative: allow weights below zero;
  // opt.edges: 'directed' (only A>B) or 'undirected' (only A-B); anything else accepts both.
  function parse(text, opt) {
    opt = opt || {};
    var mode = opt.weights || 'none';
    var norm = String(text).replace(/\u2212/g, '-').replace(/\u2192/g, '>').replace(/->/g, '>');
    var items = norm.split(/[\n;,]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    var vertices = [], known = {}, edges = [];
    function add(v) { if (!known[v]) { known[v] = true; vertices.push(v); } }
    items.forEach(function (item) {
      var m = /^([A-Za-z0-9]{1,6})\s*([>-])\s*([A-Za-z0-9]{1,6})(?:\s*:\s*([-+]?\d+(?:\.\d+)?|\.\d+))?$/.exec(item);
      if (!m) {
        var lone = /^([A-Za-z0-9]{1,6})$/.exec(item);
        if (lone) { add(lone[1]); return; }
        throw new Error('Cannot read \u201c' + item + '\u201d. Write A>B for a directed edge or A-B for an undirected one' + (mode === 'none' ? '.' : ', then :weight, for example A>B:2.'));
      }
      var directed = m[2] === '>', w = 1;
      if (opt.edges === 'directed' && !directed) throw new Error('This experiment uses directed edges: write \u201c' + item.replace('-', '>') + '\u201d with an arrow >.');
      if (opt.edges === 'undirected' && directed) throw new Error('Spanning trees use undirected edges: write \u201c' + item.replace('>', '-') + '\u201d with a hyphen.');
      if (m[4] !== undefined) {
        if (mode === 'none') throw new Error('This experiment has no weights, so remove the weight from \u201c' + item + '\u201d.');
        w = Number(m[4]);
        if (!opt.negative && w < 0) throw new Error('Weights cannot be negative here; \u201c' + item + '\u201d is.');
      } else if (mode === 'required') {
        throw new Error('Give \u201c' + item + '\u201d a weight, for example ' + item + ':2.');
      }
      add(m[1]); add(m[3]);
      edges.push({ a: m[1], b: m[3], w: w, directed: directed });
    });
    if (!vertices.length) throw new Error('Enter at least one edge, for example A>B.');
    if (vertices.length > MAX_VERTICES) throw new Error('Use at most ' + MAX_VERTICES + ' vertices.');
    if (edges.length > MAX_EDGES) throw new Error('Use at most ' + MAX_EDGES + ' edges.');
    return build(vertices, edges);
  }

  function need(g, v, what) {
    if (!/^[A-Za-z0-9]{1,6}$/.test(v)) throw new Error('Enter one vertex name for the ' + what + '.');
    if (!(v in g.adj)) throw new Error('The ' + what + ' \u201c' + v + '\u201d is not in the edge list.');
  }

  // The same graph with every weight changed by f (slide 17: add a constant C to every edge).
  function mapWeights(g, f) {
    return build(g.vertices, g.edges.map(function (e) { return { a: e.a, b: e.b, w: f(e.w), directed: e.directed }; }));
  }

  // The path source to t by following predecessors, or null when t was never reached.
  function pathTo(pred, source, t) {
    var p = [], v = t, guard = 0;
    while (v !== null && v !== undefined && guard++ < 100) { p.unshift(v); v = pred[v]; }
    return p[0] === source ? p : null;
  }

  // ---- Bellman-Ford (slides 25-38) ----
  // Scan order of slide 29: for u in graph, for v in graph[u]. eps > 0 ignores improvements below it (slide 51).
  function scanList(g) {
    var list = [];
    g.vertices.forEach(function (u) { g.adj[u].forEach(function (e) { list.push({ from: u, to: e.to, w: e.w }); }); });
    return list;
  }

  function bellmanFord(g, source, eps) {
    eps = eps || 0;
    if (!(source in g.adj)) throw new Error('Start vertex is not in the graph.');
    var d = {}, pred = {}, scan = scanList(g), passes = [], limit = g.vertices.length - 1, i;
    g.vertices.forEach(function (v) { d[v] = Infinity; pred[v] = null; });
    d[source] = 0;
    function relax(e) { return d[e.from] !== Infinity && d[e.from] + e.w < d[e.to] - eps; }
    for (i = 0; i < limit; i++) {
      var changes = [];
      scan.forEach(function (e) {
        if (relax(e)) { changes.push({ from: e.from, to: e.to, old: d[e.to], dist: d[e.from] + e.w }); d[e.to] = d[e.from] + e.w; pred[e.to] = e.from; }
      });
      var snap = {}; g.vertices.forEach(function (v) { snap[v] = d[v]; });
      passes.push({ changes: changes, dist: snap });
      if (!changes.length) break;
    }
    var bad = scan.filter(relax)[0] || null, cycle = null, negativeCycle = !!bad;
    if (bad) {
      // Relax the improving edge once more, then walk the predecessors back: they must now run into the cycle.
      var dd = {}, pp = {}; g.vertices.forEach(function (v) { dd[v] = d[v]; pp[v] = pred[v]; });
      dd[bad.to] = dd[bad.from] + bad.w; pp[bad.to] = bad.from;
      var x = bad.to, k;
      for (k = 0; k < g.vertices.length; k++) x = pp[x];
      var seq = [x], y = pp[x];
      while (y !== x) { seq.push(y); y = pp[y]; }
      cycle = seq.reverse();
    }
    return { dist: d, pred: pred, passes: passes, negativeCycle: negativeCycle, cycle: cycle,
      stoppedEarly: passes.length > 0 && !passes[passes.length - 1].changes.length,
      changingPasses: passes.filter(function (p) { return p.changes.length; }).length };
  }

  // Dijkstra as written on the lecture 17 slides (settle the closest unknown vertex, relax edges to unknown
  // vertices only), run on any weights, so it can be compared with Bellman-Ford on negative edges (slides 13-23).
  function dijkstra(g, source) {
    if (!(source in g.adj)) throw new Error('Start vertex is not in the graph.');
    var d = {}, known = {}, order = [], pred = {};
    g.vertices.forEach(function (v) { d[v] = Infinity; pred[v] = null; });
    d[source] = 0;
    for (;;) {
      var u = null;
      g.vertices.forEach(function (v) {
        if (!known[v] && d[v] !== Infinity && (u === null || d[v] < d[u] || (d[v] === d[u] && cmp(v, u) < 0))) u = v;
      });
      if (u === null) break;
      known[u] = true; order.push(u);
      g.adj[u].forEach(function (e) { if (!known[e.to] && d[u] + e.w < d[e.to]) { d[e.to] = d[u] + e.w; pred[e.to] = u; } });
    }
    return { dist: d, settled: order, pred: pred };
  }

  // ---- currency arbitrage (slides 40-55): edge weight -ln(rate - fee), then a negative-cycle test ----
  function arbitrage(g, source, fee) {
    fee = fee || 0;
    if (!(fee >= 0)) throw new Error('The fee cannot be negative.');
    need(g, source, 'start currency');
    var rates = g.edges.map(function (e) {
      var r = e.w - fee;
      if (!(e.w > 0)) throw new Error('Exchange rates must be above 0; ' + e.a + '>' + e.b + ' is not.');
      if (!(r > 0)) throw new Error('Rate minus fee must stay above 0; ' + e.a + '>' + e.b + ' does not.');
      return r;
    });
    var lengths = build(g.vertices, g.edges.map(function (e, i) { return { a: e.a, b: e.b, w: -Math.log(rates[i]), directed: true }; }));
    var r = bellmanFord(lengths, source, ARB_EPS), out = { weights: lengths.edges.map(function (e) { return e.w; }), rates: rates, exists: r.negativeCycle, cycle: r.cycle, product: null, sum: null };
    if (r.cycle) {
      var prod = 1, sum = 0;
      r.cycle.forEach(function (v, i) {
        var nxt = r.cycle[(i + 1) % r.cycle.length], idx = -1;
        g.edges.forEach(function (e, k) { if (e.a === v && e.b === nxt && (idx < 0 || rates[k] > rates[idx])) idx = k; });
        prod *= rates[idx]; sum += -Math.log(rates[idx]);
      });
      out.product = prod; out.sum = sum;
    }
    return out;
  }

  // ---- topological sorting (slides 57-70) ----
  function kahn(g) {
    var indeg = {}, q = [], out = [], steps = [];
    g.vertices.forEach(function (v) { indeg[v] = 0; });
    g.edges.forEach(function (e) { indeg[e.b]++; });
    var start = {}; g.vertices.forEach(function (v) { start[v] = indeg[v]; });
    g.vertices.forEach(function (v) { if (indeg[v] === 0) q.push(v); });
    var first = q.slice();
    while (q.length) {
      var v = q.shift(), upd = [];
      out.push(v);
      g.adj[v].forEach(function (e) { indeg[e.to]--; upd.push({ to: e.to, indeg: indeg[e.to] }); if (indeg[e.to] === 0) q.push(e.to); });
      steps.push({ vertex: v, updates: upd });
    }
    var done = {}; out.forEach(function (v) { done[v] = true; });
    return { order: out, cycle: out.length !== g.vertices.length, indegrees: start, first: first, steps: steps,
      stuck: g.vertices.filter(function (v) { return !done[v]; }) };
  }

  function dfsTopo(g) {
    var visited = {}, temp = {}, finish = [], cyc = false;
    function dfs(v) {
      if (temp[v]) return false;
      if (visited[v]) return true;
      temp[v] = true;
      for (var i = 0; i < g.adj[v].length; i++) if (!dfs(g.adj[v][i].to)) return false;
      delete temp[v]; visited[v] = true; finish.push(v); return true;
    }
    for (var i = 0; i < g.vertices.length && !cyc; i++) if (!visited[g.vertices[i]] && !dfs(g.vertices[i])) cyc = true;
    return { order: cyc ? null : finish.slice().reverse(), finish: cyc ? null : finish, cycle: cyc };
  }

  function isTopological(g, order) {
    if (order.length !== g.vertices.length) return false;
    var pos = {}, ok = true;
    order.forEach(function (v, i) { pos[v] = i; });
    g.vertices.forEach(function (v) { if (!(v in pos)) ok = false; });
    return ok && g.edges.every(function (e) { return pos[e.a] < pos[e.b]; });
  }

  // How many different topological orders exist (0 when there is a cycle): count linear extensions over subsets.
  function countOrders(g) {
    var n = g.vertices.length, idx = {}, need = [], ways = {}, mask;
    g.vertices.forEach(function (v, i) { idx[v] = i; need.push(0); });
    g.edges.forEach(function (e) { need[idx[e.b]] |= 1 << idx[e.a]; });
    ways[0] = 1;
    for (mask = 0; mask < (1 << n); mask++) {
      if (!ways[mask]) continue;
      for (var i = 0; i < n; i++) if (!(mask & (1 << i)) && (need[i] & mask) === need[i]) ways[mask | (1 << i)] = (ways[mask | (1 << i)] || 0) + ways[mask];
    }
    return ways[(1 << n) - 1] || 0;
  }

  // ---- minimum spanning trees (slides 72-85) ----
  function idxMap(g) { var m = {}; g.vertices.forEach(function (v, i) { m[v] = i; }); return m; }

  function prim(g, start) {
    need(g, start, 'start vertex');
    var idx = idxMap(g), seen = {}, tree = [], total = 0, skipped = 0, pq = [{ w: 0, v: idx[start], p: -1 }];
    while (pq.length) {
      pq.sort(function (x, y) { return x.w - y.w || x.v - y.v || x.p - y.p; });
      var t = pq.shift(), v = g.vertices[t.v];
      if (seen[v]) { skipped++; continue; }
      seen[v] = true;
      if (t.p !== -1) { tree.push({ a: g.vertices[t.p], b: v, w: t.w }); total += t.w; }
      g.adj[v].forEach(function (e) { if (!seen[e.to]) pq.push({ w: e.w, v: idx[e.to], p: t.v }); });
    }
    return { edges: tree, total: total, skipped: skipped, spans: tree.length === g.vertices.length - 1 };
  }

  function kruskal(g) {
    var parent = {}, rank = {}, tree = [], rejected = [], total = 0;
    g.vertices.forEach(function (v) { parent[v] = v; rank[v] = 0; });
    function find(x) { if (parent[x] !== x) parent[x] = find(parent[x]); return parent[x]; }
    function union(x, y) {
      var px = find(x), py = find(y), t;
      if (px === py) return false;
      if (rank[px] < rank[py]) { t = px; px = py; py = t; }
      parent[py] = px; if (rank[px] === rank[py]) rank[px]++;
      return true;
    }
    var order = g.edges.map(function (e, i) { return { a: e.a, b: e.b, w: e.w, i: i }; })
      .sort(function (x, y) { return x.w - y.w || x.i - y.i; });
    order.forEach(function (e) {
      if (union(e.a, e.b)) { tree.push({ a: e.a, b: e.b, w: e.w }); total += e.w; } else rejected.push({ a: e.a, b: e.b, w: e.w });
    });
    return { edges: tree, rejected: rejected, sorted: order, total: total, spans: tree.length === g.vertices.length - 1 };
  }

  function sameEdges(x, y) {
    function key(l) { return l.map(function (e) { return cmp(e.a, e.b) <= 0 ? e.a + '-' + e.b : e.b + '-' + e.a; }).sort().join(' '); }
    return key(x) === key(y);
  }

  // ---- maximum flow and minimum cut (slides 87-95): Ford-Fulkerson with the shortest augmenting path ----
  function maxFlow(g, source, sink) {
    if (!(source in g.adj)) throw new Error('The source \u201c' + source + '\u201d is not in the network.');
    if (!(sink in g.adj)) throw new Error('The sink \u201c' + sink + '\u201d is not in the network.');
    if (source === sink) throw new Error('Choose a sink different from the source.');
    var arcs = [], adj = {};
    g.vertices.forEach(function (v) { adj[v] = []; });
    g.edges.forEach(function (e) {
      if (e.w < 0) throw new Error('Capacities cannot be negative.');
      adj[e.a].push(arcs.length); arcs.push({ from: e.a, to: e.b, cap: e.w });
      adj[e.b].push(arcs.length); arcs.push({ from: e.b, to: e.a, cap: 0 });
    });
    var value = 0, paths = [];
    for (;;) {
      var via = {}, q = [source], i, found = false;
      via[source] = -1;
      for (i = 0; i < q.length && !found; i++) {
        adj[q[i]].forEach(function (ai) {
          var a = arcs[ai];
          if (a.cap > 0 && !(a.to in via)) { via[a.to] = ai; q.push(a.to); if (a.to === sink) found = true; }
        });
      }
      if (!(sink in via)) break;
      var f = Infinity, v = sink, p = [sink];
      while (via[v] !== -1) { f = Math.min(f, arcs[via[v]].cap); v = arcs[via[v]].from; p.unshift(v); }
      v = sink;
      while (via[v] !== -1) { arcs[via[v]].cap -= f; arcs[via[v] ^ 1].cap += f; v = arcs[via[v]].from; }
      value += f; paths.push({ path: p, bottleneck: f });
    }
    var reach = {}, order = [source], k;
    reach[source] = true;
    for (k = 0; k < order.length; k++) adj[order[k]].forEach(function (ai) {
      var a = arcs[ai]; if (a.cap > 0 && !reach[a.to]) { reach[a.to] = true; order.push(a.to); }
    });
    var cutEdges = g.edges.filter(function (e) { return reach[e.a] && !reach[e.b]; });
    return { value: value, paths: paths, sourceSide: order, sinkSide: g.vertices.filter(function (v) { return !reach[v]; }),
      cutEdges: cutEdges, cutCapacity: cutEdges.reduce(function (s, e) { return s + e.w; }, 0),
      flows: g.edges.map(function (e, i) { return arcs[2 * i + 1].cap; }) };
  }

  // Capacity of the cut (S, T): only edges from S to T count (slide 88).
  function cutCapacity(g, S, source, sink) {
    var inS = {};
    S.forEach(function (v) { if (!(v in g.adj)) throw new Error('The vertex \u201c' + v + '\u201d in S is not in the network.'); inS[v] = true; });
    if (!inS[source]) throw new Error('S must contain the source ' + source + '.');
    if (inS[sink]) throw new Error('S must not contain the sink ' + sink + '.');
    var forward = g.edges.filter(function (e) { return inS[e.a] && !inS[e.b]; }),
      backward = g.edges.filter(function (e) { return !inS[e.a] && inS[e.b]; });
    return { capacity: forward.reduce(function (s, e) { return s + e.w; }, 0), forward: forward, backward: backward,
      ignored: backward.reduce(function (s, e) { return s + e.w; }, 0) };
  }

  // ---- bipartite matching as a flow network (slides 98-101) ----
  function matching(text) {
    var g = parse(text, { edges: 'directed' }), left = {}, right = {};
    g.edges.forEach(function (e) { left[e.a] = true; right[e.b] = true; });
    g.vertices.forEach(function (v) {
      if (left[v] && right[v]) throw new Error('\u201c' + v + '\u201d is both a start and an end of an edge. Write every edge from a vertex of U to a vertex of V.');
    });
    var U = g.vertices.filter(function (v) { return left[v]; }), V = g.vertices.filter(function (v) { return right[v]; });
    var edges = U.map(function (u) { return { a: '#s', b: u, w: 1, directed: true }; })
      .concat(g.edges.map(function (e) { return { a: e.a, b: e.b, w: 1, directed: true }; }))
      .concat(V.map(function (v) { return { a: v, b: '#t', w: 1, directed: true }; }));
    var net = build(['#s'].concat(U, V, ['#t']), edges), f = maxFlow(net, '#s', '#t'), off = U.length, pairs = [];
    g.edges.forEach(function (e, i) { if (f.flows[off + i] === 1) pairs.push({ a: e.a, b: e.b }); });
    var usedU = {}, usedV = {};
    pairs.forEach(function (p) { usedU[p.a] = true; usedV[p.b] = true; });
    return { U: U, V: V, networkVertices: net.vertices.length, networkEdges: edges.length, size: f.value, pairs: pairs,
      unmatchedU: U.filter(function (u) { return !usedU[u]; }), unmatchedV: V.filter(function (v) { return !usedV[v]; }) };
  }

  var api = { parse: parse, build: build, need: need, mapWeights: mapWeights, pathTo: pathTo, bellmanFord: bellmanFord, dijkstra: dijkstra,
    arbitrage: arbitrage, kahn: kahn, dfsTopo: dfsTopo, isTopological: isTopological, countOrders: countOrders, prim: prim, kruskal: kruskal,
    sameEdges: sameEdges, maxFlow: maxFlow, cutCapacity: cutCapacity, matching: matching };
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.APDR17A = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
