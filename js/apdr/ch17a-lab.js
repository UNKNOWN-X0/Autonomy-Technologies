/* APDR 17a lab: Bellman-Ford, arbitrage, topological sorting, spanning trees, max flow and matching,
 * computed from the edge list you type. The challenge stage shows only its input until Reveal. */
(function () {
  'use strict';
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  var P = window.APDR17A, Lab = window.Lab;
  if (!P || !Lab) return;

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]); }); }
  function list(a) { return a.length ? a.join(', ') : 'none'; }
  function arrow(a) { return a.join(' \u2192 '); }
  function num(x) { return x === Infinity ? '\u221e' : String(Math.round(x * 1e6) / 1e6).replace('-', '\u2212'); }
  function dists(g, d) { return g.vertices.map(function (v) { return v + ' = ' + num(d[v]); }).join(' \u00b7 '); }
  function edgeName(e) { return e.a + (e.directed ? '\u2192' : '\u2013') + e.b; }
  function more(lines, keep, label) { return lines.length > keep ? lines.slice(0, keep).concat(['\u2026 and ' + (lines.length - keep) + ' more ' + label]) : lines; }

  // ---- drawing: wrapped monospaced lines on the canvas; the canvas label carries the same text ----
  function paint(canvas, lines, guess, upto) {
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d'); if (!ctx) return;
    var w = canvas.width = Math.max(320, canvas.clientWidth || 600), h = canvas.height = Math.max(336, canvas.clientHeight || 336);
    var css = getComputedStyle(document.body), size = 14, rows, step;
    ctx.fillStyle = css.getPropertyValue('--paper').trim() || '#fff'; ctx.fillRect(0, 0, w, h);
    function layout() {
      ctx.font = '600 ' + size + 'px ui-monospace, monospace'; rows = [];
      lines.forEach(function (line, k) {
        if (upto !== undefined && k >= upto) return;
        var words = String(line).split(' '), cur = '', first = true;
        words.forEach(function (word) {
          var t = cur ? cur + ' ' + word : word;
          if (cur && ctx.measureText(t).width > w - 32) { rows.push({ t: cur, indent: !first }); first = false; cur = word; } else cur = t;
        });
        rows.push({ t: cur, indent: !first });
      });
      step = Math.round(size * 1.35);
    }
    layout();
    var room = h - 60;
    while (rows.length * step > room && size > 10) { size--; layout(); }
    ctx.fillStyle = css.getPropertyValue('--ink').trim() || '#10243d';
    rows.forEach(function (r, i) { ctx.fillText(r.t, 16 + (r.indent ? 16 : 0), 24 + size + i * step, w - 32 - (r.indent ? 16 : 0)); });
    if (guess) {
      ctx.fillStyle = css.getPropertyValue('--fau-mark').trim() || '#04316A';
      ctx.font = '600 ' + size + 'px ui-monospace, monospace';
      ctx.fillText('Prediction: ' + guess, 16, h - 18, w - 32);
    }
    canvas.setAttribute('aria-label', lines.slice(0, upto === undefined ? lines.length : upto).map(function (l) { return String(l).replace(/\.\s*$/, ''); }).join('. ') + (guess ? '. Prediction: ' + guess : ''));
  }

  // ---- what each experiment computes; the challenges and the sandbox both call these ----
  function constant(v) {
    var t = String(v.add === undefined ? '0' : v.add).trim().replace(/\u2212/g, '-');
    if (t === '') return 0;
    if (!/^[-+]?(\d+(\.\d+)?|\.\d+)$/.test(t)) throw new Error('The constant added to every edge must be a number, for example 10 or \u22122.');
    return Number(t);
  }
  var run = {
    bf: function (v) {
      var g0 = P.parse(v.edges, { weights: 'required', negative: true }), s = v.start.trim(), c = constant(v);
      P.need(g0, s, 'start vertex');
      var g = c ? P.mapWeights(g0, function (w) { return w + c; }) : g0, r = P.bellmanFord(g, s), d = P.dijkstra(g, s), lines = [];
      if (c) lines.push('Every weight raised by ' + num(c) + ': ' + g.edges.map(function (e) { return e.a + (e.directed ? '>' : '-') + e.b + ':' + num(e.w); }).join('; '));
      lines.push('Dijkstra (settle the closest, never reopen) settles: ' + d.settled.join(', '));
      lines.push('Dijkstra distances: ' + dists(g, d.dist));
      var pl = r.passes.map(function (p, i) {
        return 'pass ' + (i + 1) + ': ' + (p.changes.length ? p.changes.map(function (x) { return x.to + ' ' + num(x.old) + ' \u2192 ' + num(x.dist); }).join(', ') : 'no change');
      });
      more(pl, 7, 'passes').forEach(function (l) { lines.push(l); });
      if (r.stoppedEarly) lines.push('A pass without change: stop early (slide 35). ' + r.changingPasses + ' of ' + (g.vertices.length - 1) + ' allowed passes changed something.');
      else if (!r.negativeCycle && g.vertices.length < 2) lines.push('One vertex: |V| \u2212 1 = 0 passes are needed, and the extra scan finds no improvement.');
      else if (!r.negativeCycle) lines.push('All ' + (g.vertices.length - 1) + ' passes (|V| \u2212 1) changed something; the extra scan finds no further improvement.');
      if (r.negativeCycle) {
        lines.push('Extra scan: an edge still improves. A negative cycle is reachable from ' + s + ': ' + arrow(r.cycle.concat([r.cycle[0]])) + '. No shortest distances exist.');
      } else {
        lines.push('Bellman\u2013Ford distances: ' + dists(g, r.dist));
        var wrong = g.vertices.filter(function (x) { return d.dist[x] !== r.dist[x]; });
        lines.push(wrong.length ? 'Dijkstra is wrong at: ' + wrong.map(function (x) { return x + ' (reports ' + num(d.dist[x]) + ', true ' + num(r.dist[x]) + ')'; }).join(', ') : 'Dijkstra agrees with Bellman\u2013Ford on every vertex here.');
      }
      var t = (v.target || '').trim();
      if (t) {
        P.need(g, t, 'target vertex');
        var pb = P.pathTo(r.pred, s, t), pd = P.pathTo(d.pred, s, t);
        if (r.negativeCycle) lines.push('Dijkstra path to ' + t + ': ' + (pd ? arrow(pd) + ' (' + num(d.dist[t]) + ')' : 'none'));
        else lines.push('Shortest path to ' + t + ': ' + (pb ? arrow(pb) + ', weight ' + num(r.dist[t]) : 'none, ' + t + ' is not reachable') + '. Dijkstra\u2019s: ' + (pd ? arrow(pd) + ' (' + num(d.dist[t]) + ')' : 'none') + '.');
      }
      return lines;
    },
    arb: function (v) {
      var g = P.parse(v.edges, { weights: 'required', edges: 'directed' }), s = v.start.trim(), fee = Number(String(v.fee || '0').trim() || 0);
      if (!isFinite(fee) || fee < 0) throw new Error('The fee must be a number from 0 up, for example 0 or 0.01.');
      P.need(g, s, 'start currency');
      var a = P.arbitrage(g, s, fee), lines = ['Edge weight \u2212ln(rate' + (fee ? ' \u2212 ' + num(fee) : '') + '): ' + g.edges.map(function (e, i) { return e.a + '>' + e.b + ' ' + num(a.weights[i]); }).join(' \u00b7 ')];
      lines.push('Bellman\u2013Ford from ' + s + ': ' + (a.exists ? 'a negative cycle is reachable.' : 'no negative cycle is reachable.'));
      if (a.exists) {
        lines.push('Cycle: ' + arrow(a.cycle.concat([a.cycle[0]])));
        lines.push('Product of the rates: ' + num(a.product) + ' (above 1). Sum of \u2212ln(rate): ' + num(a.sum) + ' (below 0).');
        lines.push('1 unit of ' + a.cycle[0] + ' comes back as ' + num(a.product) + ' units before other costs.');
      } else lines.push('No arbitrage starts from ' + s + ' (a cycle with product exactly 1 is only break-even).');
      lines.push('Only cycles reachable from the start currency are found (slide 45).');
      return lines;
    },
    topo: function (v) {
      var g = P.parse(v.edges, { edges: 'directed' }), k = P.kahn(g), d = P.dfsTopo(g), lines = [];
      lines.push('In-degrees: ' + g.vertices.map(function (x) { return x + ' = ' + k.indegrees[x]; }).join(' \u00b7 '));
      lines.push('Kahn starts with in-degree 0 in the queue: ' + list(k.first));
      more(k.steps.map(function (st) { return 'remove ' + st.vertex + (st.updates.length ? ': ' + st.updates.map(function (u) { return u.to + ' now ' + u.indeg; }).join(', ') : ': no outgoing edges'); }), 6, 'removals').forEach(function (l) { lines.push(l); });
      if (k.cycle) lines.push('Kahn outputs ' + k.order.length + ' of ' + g.vertices.length + ' vertices (' + list(k.order) + ') and stops: ' + list(k.stuck) + ' never reach in-degree 0, so a cycle exists.');
      else lines.push('Kahn order: ' + k.order.join(', '));
      if (d.cycle) lines.push('DFS (slide 63) meets a vertex still in progress: cycle, no order.');
      else lines.push('DFS finishing order: ' + d.finish.join(', ') + '. Reversed (slide 63): ' + d.order.join(', '));
      if (!k.cycle) lines.push((k.order.join() === d.order.join() ? 'Both methods give the same order here. ' : 'The two valid orders differ: a DAG can have several. ') + 'Number of valid orders: ' + P.countOrders(g) + '.');
      else lines.push('Number of valid orders: 0.');
      return lines;
    },
    mst: function (v) {
      var g = P.parse(v.edges, { weights: 'required', negative: true, edges: 'undirected' }), s = v.start.trim();
      P.need(g, s, 'start vertex');
      var p = P.prim(g, s), k = P.kruskal(g), same = P.sameEdges(p.edges, k.edges);
      function ed(e) { return e.a + '\u2013' + e.b + ' (' + num(e.w) + ')'; }
      var lines = ['Prim from ' + s + ' takes: ' + list(p.edges.map(ed)) + '. Total ' + num(p.total) + '.'];
      lines.push('Kruskal sorts: ' + k.sorted.map(ed).join(', '));
      lines.push('Kruskal accepts: ' + list(k.edges.map(ed)) + '. Total ' + num(k.total) + '.');
      lines.push('Kruskal rejects (they would close a cycle): ' + list(k.rejected.map(ed)));
      lines.push(same ? 'Same edge set.' : 'Different edge sets, ' + (p.total === k.total ? 'same total weight.' : 'different totals: the graph is disconnected, so Prim covers only the component of ' + s + '.'));
      lines.push(k.spans ? 'The graph is connected: a spanning tree has |V| \u2212 1 = ' + (g.vertices.length - 1) + ' edges.' : 'The graph is not connected, so Kruskal returns a forest of ' + k.edges.length + ' edges.');
      lines.push('Ties: Prim\u2019s heap breaks them by vertex order, Kruskal keeps the typed order.');
      return lines;
    },
    flow: function (v) {
      var g = P.parse(v.edges, { weights: 'required', edges: 'directed' }), s = v.source.trim(), t = v.sink.trim();
      P.need(g, s, 'source'); P.need(g, t, 'sink');
      var f = P.maxFlow(g, s, t), lines = [];
      more(f.paths.map(function (x) { return 'augment ' + num(x.bottleneck) + ' along ' + arrow(x.path); }), 6, 'augmenting paths').forEach(function (l) { lines.push(l); });
      lines.push('Maximum flow: ' + num(f.value) + '. Flow on each edge: ' + g.edges.map(function (e, i) { return e.a + '>' + e.b + ' ' + num(f.flows[i]) + '/' + num(e.w); }).join(' \u00b7 '));
      lines.push('Source side S (reachable in the residual graph): ' + f.sourceSide.join(', ') + '. Sink side T: ' + list(f.sinkSide) + '.');
      lines.push('Edges from S to T: ' + list(f.cutEdges.map(function (e) { return e.a + '>' + e.b + ' (' + num(e.w) + ')'; })) + '. Cut capacity ' + num(f.cutCapacity) + (f.cutCapacity === f.value ? ' = maximum flow.' : '.'));
      var mine = (v.cut || '').trim();
      if (mine) {
        var S = mine.split(/[\s,;]+/).filter(Boolean), c = P.cutCapacity(g, S, s, t);
        lines.push('Your cut S = {' + S.join(', ') + '}: edges from S to T ' + list(c.forward.map(function (e) { return e.a + '>' + e.b + ' (' + num(e.w) + ')'; })) + ', capacity ' + num(c.capacity) + (c.capacity < f.value ? '. This is below the maximum flow, which is impossible: check the edges.' : c.capacity === f.value ? '. This is also a minimum cut.' : '. Larger than the maximum flow, so not a minimum cut.') + ' Edges from T back to S are ignored: ' + (c.backward.length ? c.backward.map(function (e) { return e.a + '>' + e.b + ' (' + num(e.w) + ')'; }).join(', ') : 'none') + '.');
      }
      return lines;
    },
    match: function (v) {
      var m = P.matching(v.edges);
      var lines = ['U (starts of the edges): ' + m.U.join(', ') + ' \u00b7 V (ends): ' + m.V.join(', ')];
      lines.push('Network: source, ' + m.U.length + ' U vertices, ' + m.V.length + ' V vertices, sink = ' + m.networkVertices + ' vertices; ' + m.networkEdges + ' edges, every capacity 1.');
      lines.push('Maximum flow = maximum matching = ' + m.size + '.');
      lines.push('Matched pairs: ' + list(m.pairs.map(function (p) { return p.a + '\u2013' + p.b; })));
      lines.push('Left unmatched: U ' + list(m.unmatchedU) + ' \u00b7 V ' + list(m.unmatchedV));
      return lines;
    }
  };

  // ---- the challenges: every one states its own input; the reveal runs the same function as the sandbox ----
  var RATES42 = 'USD>EUR:0.95; EUR>GBP:0.90; GBP>USD:1.20', MST = 'A-B:4; A-C:2; B-C:1; B-D:5; C-D:8; C-E:10; D-E:2', NET = 's>a:3; s>b:2; a>b:1; a>t:2; b>t:3';
  var SPECS = {
    bf: { ref: '17.2', rule: 'Bellman\u2013Ford scans every edge in each pass and keeps any improvement, so a distance is not final until the passes are over; Dijkstra finalises a vertex as soon as it is the closest, which is safe only without negative edges.', rows: [
      { ref: '17.1', short: 'Greedy settles B early', input: { edges: 'A>B:5; A>C:6; C>B:-3', start: 'A', target: 'B', add: '0' },
        prompt: 'On slide 16\u2019s graph (A\u2192B costs 5, A\u2192C costs 6, C\u2192B costs \u22123) Dijkstra starts at A. What distance does it report for B, and what is the true shortest distance?',
        options: [['ok', '3, found through C'], ['bad', '5, although the true distance is 3'], ['hang', 'None: it never finishes because of the negative edge']], answer: 'bad',
        why: 'Dijkstra settles B at 5 before it settles C (6). The edge C\u2192B then leads to a settled vertex and is never tried. The route A\u2192C\u2192B costs 6 + (\u22123) = 3, so the greedy answer is 5 and the true one is 3; Bellman\u2013Ford, which keeps relaxing, finds 3.' },
      { ref: '17.1', short: 'Adding a constant', input: { edges: 'S>X:2; X>T:2; S>A:2; A>B:-2; B>C:2; C>D:-1; D>T:2', start: 'S', target: 'T', add: '10' },
        prompt: 'Two routes lead from S to T: S\u2192X\u2192T (2 edges, total 4) and S\u2192A\u2192B\u2192C\u2192D\u2192T (5 edges, total 3). To remove the negative edges every weight is raised by 10 and Dijkstra runs. Which route does it pick now?',
        options: [['same', 'Both cost the same, since every edge rose by 10'], ['long', 'The 5-edge route, now 53'], ['short', 'The 2-edge route, now 24']], answer: 'short',
        why: 'A path with k edges gains 10k: the 2-edge route goes from 4 to 24 and the 5-edge route from 3 to 53, so the cheaper route flips (slide 17). The constant keeps the ranking only when the routes have the same number of edges.' },
      { ref: '17.2', short: 'Passes on a chain', input: { edges: 'D>E:1; C>D:1; B>C:1; A>B:1; S>A:1', start: 'S', target: 'E', add: '0' },
        prompt: 'The chain S\u2192A\u2192B\u2192C\u2192D\u2192E has weight 1 on every edge, listed from the far end: D>E, C>D, B>C, A>B, S>A. Bellman\u2013Ford scans the vertices in the order they first appear (D, E, C, B, A, S). In how many passes does at least one distance change?',
        options: [['five', '5 passes, one for each edge of the chain'], ['one', '1 pass: every vertex is reached at once'], ['six', '6 passes, one more than |V| \u2212 1']], answer: 'five',
        why: 'S is scanned last in every pass, so each pass moves the finished part of the chain one edge further: A in pass 1, B in pass 2, up to E in pass 5. That is the worst case behind |V| \u2212 1 = 5 passes. Listed from the start, the first pass would set everything and the second would show no change.' },
      { ref: '17.2', short: 'Unreachable negative cycle', input: { edges: 'S>T:4; A>B:-2; B>A:1', start: 'S', target: 'T', add: '0' },
        prompt: 'The graph has S\u2192T (4), A\u2192B (\u22122) and B\u2192A (1). The cycle A\u2192B\u2192A weighs \u22121. Bellman\u2013Ford runs from S. Does the extra scan after the |V| \u2212 1 passes report a negative cycle?',
        options: [['yes', 'Yes: any negative cycle in the graph is reported'], ['no', 'No: A and B cannot be reached from S, so nothing improves'], ['half', 'Yes, but only for B']], answer: 'no',
        why: 'Only vertices reachable from the start get a finite distance, so edges out of A and B never improve anything and the scan finds no change. Slide 30 says no shortest paths exist \u201cif reachable from source\u201d; a negative cycle elsewhere is simply not seen.' }
    ] },
    arb: { ref: '17.3', rule: 'An exchange cycle is profitable when the product of its rates is above 1, which is the same as the sum of \u2212ln(rate) being below 0, so Bellman\u2013Ford can look for it as a negative cycle.', rows: [
      { short: 'Slide 42 cycle', input: { edges: RATES42, start: 'USD', fee: '0' },
        prompt: 'Slide 42 starts with $1.00 and trades USD\u2192EUR (0.95), EUR\u2192GBP (0.90) and GBP\u2192USD (1.20). What happens to the dollar, and what sign does the sum of \u2212ln(rate) have?',
        options: [['loss', 'It shrinks to about $0.974; the sum is positive'], ['even', 'It stays at $1.00; the sum is zero'], ['gain', 'It grows to $1.026; the sum is negative']], answer: 'gain',
        why: 'The rates multiply to 0.95 \u00d7 0.90 \u00d7 1.20 = 1.026, so $1.00 returns as $1.026. Because ln of a product is the sum of the logs, the sum of \u2212ln(rate) is \u2212ln 1.026 \u2248 \u22120.0257, a negative cycle.' },
      { short: 'Five rates (slide 48)', input: { edges: 'USD>EUR:0.85; EUR>GBP:0.88; GBP>CHF:1.21; CHF>CAD:1.35; CAD>USD:0.75', start: 'USD', fee: '0' },
        prompt: 'The slide-48 example goes round USD\u2192EUR (0.85), EUR\u2192GBP (0.88), GBP\u2192CHF (1.21), CHF\u2192CAD (1.35) and CAD\u2192USD (0.75). Two of the five rates are above 1. Is there an arbitrage?',
        options: [['yes', 'Yes: the two large rates outweigh the others'], ['no', 'No: the product is about 0.916, below 1'], ['maybe', 'Only if you start from CHF']], answer: 'no',
        why: 'The product is 0.85 \u00d7 0.88 \u00d7 1.21 \u00d7 1.35 \u00d7 0.75 = 0.9163935, so a unit loses about 8.4 per cent and the sum of \u2212ln(rate) is +0.0873. Having some rates above 1 proves nothing; the whole product decides. Starting elsewhere on the same cycle gives the same product.' },
      { short: 'A fee removes it', input: { edges: RATES42, start: 'USD', fee: '0.01' },
        prompt: 'The slide-42 cycle again, but every trade now costs a fee of 0.01, so each rate is replaced by rate \u2212 0.01, as slide 50 writes \u2212log(rate \u2212 fee). Does the arbitrage survive?',
        options: [['grow', 'Yes, and it grows'], ['yes', 'Yes: the product is still above 1'], ['no', 'No: the product falls to about 0.9956']], answer: 'no',
        why: 'The rates become 0.94, 0.89 and 1.19, and 0.94 \u00d7 0.89 \u00d7 1.19 = 0.995554, just below 1. The 2.6 per cent margin was smaller than the cost of three trades, which is why slide 50 lists fees as a real-world limit.' },
      { short: 'Cycle out of reach', input: { edges: 'X>A:1; B>C:0.95; C>B:1.2', start: 'X', fee: '0' },
        prompt: 'X\u2192A has rate 1, and B\u2192C (0.95) with C\u2192B (1.2) form a cycle with product 1.14. The slide-45 test runs Bellman\u2013Ford from the first currency, here X. Does it report an arbitrage?',
        options: [['yes', 'Yes: the cycle B, C, B has product 1.14'], ['late', 'Only after |V| passes instead of |V| \u2212 1'], ['no', 'No: the cycle cannot be reached from X']], answer: 'no',
        why: 'The product 0.95 \u00d7 1.2 = 1.14 is above 1, but no path leads from X to B or C, so their distances stay infinite and nothing improves. The code\u2019s comment \u201cstart from any vertex\u201d only holds when every currency can be reached from it; slide 54 suggests trying several start currencies.' }
    ] },
    topo: { ref: '17.4', rule: 'A topological order lists every vertex after all of its prerequisites. Kahn\u2019s algorithm repeatedly removes a vertex of in-degree 0; the DFS method appends vertices as they finish and reverses the list. A cycle leaves vertices that never reach in-degree 0.', rows: [
      { short: 'Starting queue', input: { edges: 'C>D; A>C; B>C; B>E; E>D' },
        prompt: 'A build graph has the edges C\u2192D, A\u2192C, B\u2192C, B\u2192E and E\u2192D, where an arrow means \u201cmust come before\u201d. Which vertices does Kahn\u2019s algorithm put in the queue first?',
        options: [['d', 'D, the last task'], ['ab', 'A and B, which have no prerequisites'], ['c', 'C, because it has two prerequisites']], answer: 'ab',
        why: 'The queue starts with every vertex whose in-degree is 0: A and B, in the order they appear. C has in-degree 2 and D has 2, so they wait until their prerequisites are removed. The result is A, B, C, E, D.' },
      { short: 'A cycle stops Kahn', input: { edges: 's>a; a>b; b>c; c>a; c>t' },
        prompt: 'Slide 58\u2019s cycle a\u2192b\u2192c\u2192a has an entry s\u2192a and an exit c\u2192t. How many of the 5 vertices does Kahn\u2019s algorithm output before the queue runs empty?',
        options: [['five', 'All 5'], ['three', '3: a, b and c'], ['one', '1: only s']], answer: 'one',
        why: 'Only s starts with in-degree 0. Removing it lowers a from 2 to 1, not 0, so nothing else is ever queued. The output has 1 vertex of 5, and the shortfall is how Kahn\u2019s algorithm reports the cycle.' },
      { short: 'Several valid orders', input: { edges: 'A>B; A>C; B>D; C>D' },
        prompt: 'How many different topological orders does the graph A\u2192B, A\u2192C, B\u2192D, C\u2192D have?',
        options: [['two', '2'], ['one', '1'], ['four', '4']], answer: 'two',
        why: 'A must come first and D last; B and C may appear in either order, giving A, B, C, D and A, C, B, D. The reveal shows Kahn and the DFS method returning one each. Slide 58 says a DAG has at least one order and may have several.' },
      { short: 'DFS reverses finishing order', input: { edges: 'M>N; M>P; N>Q; P>Q; Q>R' },
        prompt: 'Slide 63\u2019s DFS code visits M\u2019s neighbours in the typed order (N, then P) and appends each vertex when it is finished. What does it return after the final reversal?',
        options: [['kahn', 'M, N, P, Q, R'], ['dfs', 'M, P, N, Q, R'], ['fin', 'R, Q, N, P, M']], answer: 'dfs',
        why: 'DFS goes M, N, Q, R and finishes R, Q, N; then P finishes, then M, giving R, Q, N, P, M. Reversed that is M, P, N, Q, R, which is valid. The unreversed list is the wrong way round, and M, N, P, Q, R is what Kahn\u2019s algorithm returns.' }
    ] },
    mst: { ref: '17.5', rule: 'Prim grows one tree by taking the cheapest edge that leaves it; Kruskal sorts every edge and accepts it unless its ends are already connected. Both build a minimum spanning tree with |V| \u2212 1 edges.', rows: [
      { short: 'Total tree weight', input: { edges: MST, start: 'A' },
        prompt: 'The undirected graph has the edges A\u2013B 4, A\u2013C 2, B\u2013C 1, B\u2013D 5, C\u2013D 8, C\u2013E 10 and D\u2013E 2. What is the total weight of a minimum spanning tree?',
        options: [['nine', '9: the four lightest edges'], ['ten', '10'], ['eleven', '11']], answer: 'ten',
        why: 'A tree on 5 vertices has 4 edges. The four lightest edges (1, 2, 2, 4) include A\u2013B, which would close the cycle A\u2013B\u2013C, so Kruskal skips it and takes B\u2013D (5) instead: 1 + 2 + 2 + 5 = 10.' },
      { short: 'First rejected edge', input: { edges: 'P-Q:3; P-R:6; Q-R:2; Q-S:7; R-S:4; R-T:5; S-T:1', start: 'P' },
        prompt: 'Kruskal sorts the edges (S\u2013T 1, Q\u2013R 2, P\u2013Q 3, R\u2013S 4, R\u2013T 5, P\u2013R 6, Q\u2013S 7) and accepts or rejects each in turn. Which edge is the first it rejects?',
        options: [['pr', 'P\u2013R (6)'], ['rt', 'R\u2013T (5)'], ['rs', 'R\u2013S (4)']], answer: 'rt',
        why: 'S\u2013T, Q\u2013R, P\u2013Q and R\u2013S are accepted: they join all five vertices with 4 edges. R\u2013T (5) is next, but R and T are already connected through S, so adding it would make a cycle and Union-Find rejects it. Every edge after it is rejected too.' },
      { short: 'Prim\u2019s crossing edge', input: { edges: 'A-B:1; A-D:3; B-C:6; D-E:4; C-E:2', start: 'A' },
        prompt: 'Prim starts at A and has taken A\u2013B (1). The cheapest unused edge anywhere is C\u2013E (2). Which edge does Prim take next?',
        options: [['ce', 'C\u2013E (2), the cheapest of all'], ['bc', 'B\u2013C (6), the only edge at B'], ['ad', 'A\u2013D (3), the cheapest edge leaving the tree']], answer: 'ad',
        why: 'Prim may only take an edge from the current tree {A, B} to a new vertex. C\u2013E touches neither A nor B. The crossing edges are A\u2013D (3) and B\u2013C (6), so A\u2013D wins; C\u2013E is taken later, once C or E has joined the tree.' },
      { short: 'Equal weights', input: { edges: 'A-B:1; B-C:1; A-C:1', start: 'A' },
        prompt: 'All three edges of a triangle weigh 1. Which statement about Prim and Kruskal on it is guaranteed?',
        options: [['total', 'Both trees weigh 2, even if they choose different edges'], ['same', 'They return exactly the same two edges'], ['prim', 'Prim\u2019s tree is lighter because it grows from one vertex']], answer: 'total',
        why: 'Any two of the three edges form a minimum spanning tree of weight 2, so which two are chosen depends on tie-breaking. Here Prim from A takes A\u2013B and A\u2013C, while Kruskal takes A\u2013B and B\u2013C. Slide 84\u2019s \u201csame result\u201d holds for the total weight, and for the edges only when no weights tie.' }
    ] },
    flow: { ref: '17.6', rule: 'A feasible flow respects every capacity and conserves flow at the vertices between s and t; its value can never exceed the capacity of any cut, and the largest flow equals the smallest cut.', rows: [
      { short: 'Maximum flow value', input: { source: 's', sink: 't', edges: NET, cut: '' },
        prompt: 'The network has the edges s\u2192a 3, s\u2192b 2, a\u2192b 1, a\u2192t 2 and b\u2192t 3. What is the maximum flow from s to t?',
        options: [['three', '3: only the best single path'], ['five', '5'], ['six', '6: every edge helps']], answer: 'five',
        why: 'Both edges leaving s can be filled: 2 along s\u2192a\u2192t, 2 along s\u2192b\u2192t and 1 along s\u2192a\u2192b\u2192t gives 5. No more is possible because the cut S = {s} has capacity 3 + 2 = 5; the edge a\u2192b adds a route but no capacity at the bottleneck.' },
      { short: 'Cut direction', input: { source: 's', sink: 't', edges: NET, cut: 's, b' },
        prompt: 'For the cut S = {s, b}, T = {a, t} of the same network, what is the capacity?',
        options: [['five', '5, the minimum cut'], ['seven', '7, counting every edge between S and T'], ['six', '6, counting only edges from S to T']], answer: 'six',
        why: 'The edges from S to T are s\u2192a (3) and b\u2192t (3), so the capacity is 6. The edge a\u2192b (1) runs from T back to S, so it does not count (slide 91: only forward edges). This cut is not minimum; the minimum is 5.' },
      { short: 'A bottleneck chain', input: { source: 's', sink: 't', edges: 's>a:10; a>b:1; b>t:10', cut: '' },
        prompt: 'A chain has the edges s\u2192a (10), a\u2192b (1) and b\u2192t (10). What is the maximum flow, and which edge forms the minimum cut?',
        options: [['ten', '10, the larger capacity'], ['one', '1, and the cut is the edge a\u2192b'], ['all', '21, the sum of all capacities']], answer: 'one',
        why: 'Every unit must pass through a\u2192b, which carries at most 1, so the flow is 1. The cut with S = {s, a} contains only that edge and has capacity 1, equal to the flow: the narrowest cross-section limits the pipe (slide 90).' },
      { short: 'The source side S', input: { source: 's', sink: 't', edges: 's>a:2; a>t:1; s>b:1; b>t:2', cut: '' },
        prompt: 'The network has s\u2192a 2, a\u2192t 1, s\u2192b 1 and b\u2192t 2. After the maximum flow (value 2) is found, which vertices does the residual-reachability rule of slide 93 put in S?',
        options: [['s', 's only'], ['sab', 's, a and b'], ['sa', 's and a']], answer: 'sa',
        why: 'The flow fills a\u2192t and s\u2192b. From s the edge s\u2192a still has 1 spare capacity, so a is reachable; s\u2192b is full and a\u2192t is full, so b and t are not. S = {s, a}, and the edges from S to T are a\u2192t (1) and s\u2192b (1), total 2 = the flow.' }
    ] },
    match: { ref: '17.7', rule: 'Add a source with capacity-1 edges to every vertex of U and capacity-1 edges from every vertex of V to a sink, keep the allowed pairs with capacity 1, and the maximum flow value is the size of a maximum matching.', rows: [
      { short: 'Maximum matching', input: { edges: 'S1>A; S1>B; S2>A; S3>B; S3>C' },
        prompt: 'S1 likes projects A and B, S2 likes A, and S3 likes B and C. What is the largest number of students who can each get a different project they like?',
        options: [['two', '2'], ['three', '3'], ['one', '1']], answer: 'three',
        why: 'S2 can only take A, so S1 takes B and S3 takes C: three pairs. The flow finds this even though S1 and S3 both like B, because the augmenting path may reroute an earlier choice.' },
      { short: 'Not enough projects', input: { edges: 'S1>A; S2>A; S3>A; S3>B' },
        prompt: 'S1, S2 and S3 all like project A, and S3 also likes B. What is the maximum flow value in the matching network?',
        options: [['three', '3'], ['one', '1'], ['two', '2']], answer: 'two',
        why: 'Project A can go to only one student, and B only to S3, so at most 2 students are matched even though there are 3. Every unit of flow into A or B passes a capacity-1 edge to the sink, which is the bottleneck cut.' },
      { short: 'Size of the network', input: { edges: 'S1>A; S1>B; S2>B; S3>B; S3>C; S4>C' },
        prompt: 'The reduction adds a source and a sink. With 4 students, 3 projects and these 6 preference edges, how many edges does the flow network have?',
        options: [['six', '6'], ['thirteen', '13'], ['ten', '10']], answer: 'thirteen',
        why: 'There are 4 source edges (one per student), the 6 preference edges, and 3 sink edges (one per project): 4 + 6 + 3 = 13, all of capacity 1. Ten forgets the three project-to-sink edges.' },
      { short: 'A greedy pick undone', input: { edges: 'S1>A; S1>B; S2>A' },
        prompt: 'S1 likes A and B; S2 likes only A. A greedy pass gives S1 project A first. What is the maximum matching, and how does flow reach it?',
        options: [['one', '1: S1 keeps A, so S2 gets nothing'], ['two', '2: an augmenting path undoes S1\u2192A'], ['three', '3: both students can share A']], answer: 'two',
        why: 'The path s\u2192S2\u2192A\u2192S1\u2192B\u2192t uses the reverse residual edge A\u2192S1 to take A away from S1 and give B to S1 instead. The result is S1\u2013B and S2\u2013A, size 2; the reverse edge is what lets the algorithm repair a greedy choice.' }
    ] }
  };

  function stageLines(id, row) {
    var i = row.input, o;
    if (id === 'bf') { o = ['Directed weighted edges: ' + i.edges, 'Start: ' + i.start + ' \u00b7 Target: ' + i.target]; if (i.add && i.add !== '0') o.push('Raised by ' + i.add + ' on every edge before running.'); }
    else if (id === 'arb') { o = ['Rates: ' + i.edges, 'Start currency: ' + i.start]; if (i.fee && Number(i.fee)) o.push('Fee subtracted from every rate: ' + i.fee); }
    else if (id === 'topo') o = ['Edges (A>B means A before B): ' + i.edges];
    else if (id === 'mst') o = ['Undirected weighted edges: ' + i.edges, 'Prim starts at ' + i.start + '.'];
    else if (id === 'flow') { o = ['Capacities: ' + i.edges, 'Source ' + i.source + ' \u00b7 Sink ' + i.sink]; if (i.cut) o.push('Cut to test: S = {' + i.cut + '}'); }
    else o = ['Preferences (student>project): ' + i.edges];
    o.push('Make your prediction on the card.');
    return o;
  }

  function mount(id) {
    var section = document.querySelector('[data-experiment="' + id + '"]'); if (!section) return;
    var spec = SPECS[id], form = section.querySelector('form'), canvas = section.querySelector('canvas'), msg = section.querySelector('[data-own-msg]'), fields = {};
    form.querySelectorAll('[data-own]').forEach(function (x) { fields[x.getAttribute('data-own')] = x; });
    function values() { var v = {}; Object.keys(fields).forEach(function (k) { v[k] = fields[k].value; }); return v; }
    function calc() {
      try { paint(canvas, run[id](values())); msg.textContent = 'Live result computed from your current input.'; }
      catch (e) { msg.textContent = e.message; paint(canvas, ['Correct the typed input to see a result.']); }
    }
    function label(row, key) { for (var i = 0; i < row.options.length; i++) if (row.options[i][0] === key) return row.options[i][1]; return ''; }
    var no = 0;
    var challenges = spec.rows.map(function (row) {
      no++;
      return { id: id + '-' + no, short: row.short, ref: row.ref || spec.ref, prompt: row.prompt, options: row.options, answer: row.answer, input: row.input,
        why: '<p>' + esc(row.why) + '</p><p>' + esc(spec.rule) + '</p>',
        stage: function () { paint(canvas, stageLines(id, row)); },
        preview: function (choice) { paint(canvas, stageLines(id, row).slice(0, -1).concat(['Prediction locked in.']), label(row, choice)); },
        reveal: function (choice) {
          var lines = run[id](row.input), g = label(row, choice);
          return Lab.tween(1400, function (e) { paint(canvas, lines, g, Math.max(1, Math.ceil(lines.length * e))); });
        } };
    });
    Lab.experiment({ id: id, title: section.querySelector('h2').textContent, card: section.querySelector('.challenge'), challenges: challenges,
      setup: function (c) { c.stage(); }, sandbox: calc,
      lock: function (on) { form.querySelectorAll('input, select, button').forEach(function (e) { e.disabled = on; }); } });
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    form.addEventListener('keydown', function (e) { if (e.key === 'Enter') e.preventDefault(); });
    ['input', 'change'].forEach(function (ev) { form.addEventListener(ev, function () { if (!section.querySelector('.challenge .ch-go')) calc(); }); });
  }
  Object.keys(SPECS).forEach(mount);
}());
