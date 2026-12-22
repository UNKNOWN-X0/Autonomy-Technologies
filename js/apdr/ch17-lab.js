/* APDR 17 lab: graph storage, BFS, DFS and Dijkstra computed from the edge list you type. */
(function () {
  'use strict';
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  var P = window.APDR17, Lab = window.Lab;
  if (!P || !Lab) return;

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]); }); }
  function list(a) { return a.length ? a.join(', ') : 'none'; }
  function arrow(a) { return a.join(' \u2192 '); }
  function num(x) { return x === null ? '\u221e' : String(Math.round(x * 1e6) / 1e6).replace('-', '\u2212'); }
  function dists(g, d) { return g.vertices.map(function (v) { return v + ' = ' + num(d[v]); }).join(' \u00b7 '); }

  // ---- drawing: wrapped monospaced lines on the canvas, the same text as the canvas label ----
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
          if (cur && ctx.measureText(t).width > w - 32) { rows.push({ t: cur, indent: !first, k: k }); first = false; cur = word; } else cur = t;
        });
        rows.push({ t: cur, indent: !first, k: k });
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
    canvas.setAttribute('aria-label', lines.slice(0, upto === undefined ? lines.length : upto).join('. ') + (guess ? '. Prediction: ' + guess : ''));
  }

  // ---- what each experiment computes ----
  function layers(r) {
    var by = {}, max = 0;
    r.order.forEach(function (v) { var d = r.dist[v]; (by[d] = by[d] || []).push(v); if (d > max) max = d; });
    var out = []; for (var d = 0; d <= max; d++) out.push('layer ' + d + ': ' + by[d].join(' '));
    return out.join(' | ');
  }
  function targetLine(prev, t, g, start, label) {
    if (!t) return null;
    P.need(g, t, 'target vertex');
    var p = P.pathTo(prev, t);
    return p ? label + t + ': ' + arrow(p) + ' (' + (p.length - 1) + ' edge' + (p.length === 2 ? '' : 's') + ')' : t + ' is not reachable from ' + start + '.';
  }
  var run = {
    repr: function (v) {
      var g = P.parse(v.edges, { weights: 'none' });
      if (g.vertices.length > 7) throw new Error('Use at most 7 vertices here so the matrix fits.');
      var q = v.query.trim(); P.need(g, q, 'query vertex');
      var s = P.storage(g, q), w = Math.max.apply(null, g.vertices.map(function (x) { return x.length; })) + 1;
      function pad(x) { x = String(x); while (x.length < w) x += ' '; return x; }
      var lines = ['Matrix (row = origin, column = destination):', pad('') + g.vertices.map(pad).join('')];
      s.matrix.forEach(function (row, i) { lines.push(pad(g.vertices[i]) + row.map(pad).join('')); });
      lines.push('List: ' + g.vertices.map(function (u) { return u + ': ' + (P.outNeighbours(g, u).join(' ') || '\u2013'); }).join(' \u00b7 '));
      lines.push('n = ' + s.n + ' vertices. Matrix cells: n\u00b2 = ' + s.cells + '. List entries stored: ' + s.entries + '.');
      lines.push('Out-neighbours of ' + q + ': ' + list(s.out) + '. Matrix: scan a row of ' + s.outCells + ' cells. List: read ' + s.outListSteps + ' entr' + (s.outListSteps === 1 ? 'y' : 'ies') + '.');
      lines.push('In-neighbours of ' + q + ': ' + list(s.in) + '. Matrix: scan a column of ' + s.inCells + ' cells. List: ' + s.n + ' keys + ' + s.entries + ' entries = ' + s.inListSteps + ' places.');
      return lines;
    },
    bfs: function (v) {
      var g = P.parse(v.edges, { weights: 'none' }); P.need(g, v.start.trim(), 'start vertex');
      var s = v.start.trim(), r = P.bfs(g, s), lines = ['BFS order from ' + s + ': ' + r.order.join(', '), layers(r),
        'distTo: ' + r.order.map(function (x) { return x + ' = ' + r.dist[x]; }).join(' \u00b7 '),
        'edgeTo: ' + r.order.slice(1).map(function (x) { return x + ' \u2190 ' + r.edgeTo[x]; }).join(' \u00b7 ')];
      var t = targetLine(r.edgeTo, v.target.trim(), g, s, 'Path to ');
      if (t) lines.push(t);
      lines.push('Not reached: ' + list(r.unreachable));
      return lines;
    },
    dfs: function (v) {
      var g = P.parse(v.edges, { weights: 'none' }), s = v.start.trim(); P.need(g, s, 'start vertex');
      var a = P.dfsRecursive(g, s), b = P.dfsStack(g, s), same = a.order.join() === b.order.join();
      var lines = ['Recursive DFS (slides 11\u201312): ' + a.order.join(', '), 'Stack code (slide 18): ' + b.order.join(', '),
        same ? 'On this graph the two orders agree.' : 'The two orders differ: the stack code marks vertices when pushed, so it is not a depth-first visiting order here.'];
      var t = targetLine(a.edgeTo, v.target.trim(), g, s, 'Recursive DFS path to ');
      if (t) { lines.push(t); var tt = v.target.trim(), bf = P.bfs(g, s); if (tt in bf.dist) lines.push('Fewest edges (BFS): ' + bf.dist[tt]); }
      var chk = (v.order || '').trim();
      if (chk) {
        var seq = chk.replace(/[{}]/g, '').split(/[\s,]+/).filter(Boolean);
        seq.forEach(function (x) { P.need(g, x, 'vertex in the order'); });
        if (seq[0] !== s) throw new Error('The order to test must start at ' + s + '.');
        lines.push('Is ' + seq.join(', ') + ' a recursive DFS order for some neighbour order? ' + (P.isDfsOrder(g, s, seq) ? 'Yes.' : 'No.'));
      }
      lines.push('Not reached: ' + list(a.unreachable));
      return lines;
    },
    dijkstra: function (v) {
      var g = P.parse(v.edges, { weights: 'required' }), s = v.start.trim(); P.need(g, s, 'start vertex');
      var r = P.dijkstra(g, s), lines = ['Settled order from ' + s + ': ' + r.settled.join(', '), 'distTo: ' + dists(g, r.dist)];
      r.steps.forEach(function (st) {
        lines.push('settle ' + st.vertex + ' (' + num(st.dist) + ')' + (st.updates.length ? ': ' + st.updates.map(function (u) { return u.to + ' ' + num(u.from === Infinity ? null : u.from) + ' \u2192 ' + num(u.dist); }).join(', ') : ': no update'));
      });
      var t = v.target.trim();
      if (t) { P.need(g, t, 'target vertex'); var p = P.pathTo(r.edgeTo, t); lines.push(p ? 'Path to ' + t + ': ' + arrow(p) + ', weight ' + num(r.dist[t]) : t + ' is not reachable from ' + s + '.'); }
      lines.push('Ties go to the alphabetically first vertex, as in the slide tables.');
      return lines;
    },
    negative: function (v) {
      var g = P.parse(v.edges, { weights: 'required', negative: true }), s = v.start.trim(); P.need(g, s, 'start vertex');
      var r = P.dijkstra(g, s), t = P.trueDistances(g, s);
      if (t.negativeCycle) return ['A negative cycle is reachable from ' + s + ': going round it keeps lowering the distance, so no shortest distance exists.', 'Dijkstra still runs and settles: ' + r.settled.join(', '), 'Its distTo: ' + dists(g, r.dist)];
      var wrong = g.vertices.filter(function (x) { return r.dist[x] !== t.dist[x]; });
      var lines = ['Dijkstra (slide 38) settles: ' + r.settled.join(', '), 'Dijkstra distTo: ' + dists(g, r.dist), 'True shortest:   ' + dists(g, t.dist),
        wrong.length ? 'Wrong: ' + wrong.map(function (x) { return x + ' (reports ' + num(r.dist[x]) + ', true ' + num(t.dist[x]) + ')'; }).join(', ') : 'On this graph every distance is correct, even with negative edges.'];
      var tg = v.target.trim();
      if (tg) { P.need(g, tg, 'target vertex'); lines.push('Target ' + tg + ': Dijkstra ' + num(r.dist[tg]) + ', true ' + num(t.dist[tg]) + '.'); }
      return lines;
    }
  };

  // ---- the challenges: each states its input; the result lines come from the same functions as the sandbox ----
  var G16 = '1-2; 1-4; 2-5; 4-3; 4-5; 5-6; 5-8; 6-9; 6-7', G9 = '0-1; 1-4; 1-2; 4-3; 4-5; 2-5; 5-6; 5-8; 6-9; 6-7';
  var EX1 = 'A>B:2; A>C:1; A>D:4; B>F:2; B>C:5; B>E:10; C>A:9; C>E:11; D>C:2; E>D:7; E>G:1; G>E:3; G>F:2; F>H:3; H>G:1';
  var EX2 = 'B>A:2; E>B:1; A>C:2; A>D:1; D>B:5; D>E:1; C>D:1; D>G:5; G>E:3; C>F:2; D>F:6; F>G:10';
  var SPECS = {
    repr: { ref: '17.1', rule: 'The matrix has a row per origin and a column per destination, so a directed edge fills one cell; checking one edge is a single lookup in the matrix but a walk along u\u2019s list in the adjacency list.', rows: [
      { short: 'Directed matrix cell', input: { edges: 'A>B; A>C; C>B; C>D; D>B; E', query: 'B' }, prompt: 'A directed graph has the edges A\u2192B, A\u2192C, C\u2192B, C\u2192D and D\u2192B, plus an isolated vertex E. Where does the adjacency matrix hold a 1 for the edge C\u2192D?',
        options: [['dc', 'Row D, column C'], ['cd', 'Row C, column D'], ['both', 'Both (C, D) and (D, C)']], answer: 'cd', why: 'Rows are origins and columns are destinations, so C\u2192D is the cell in row C, column D. The matrix is not symmetric: (D, C) stays 0 because no edge D\u2192C was typed. Treating it as symmetric is the undirected rule.' },
      { short: 'Undirected list entries', input: { edges: 'A-B; A-C; C-B; C-D; D-B; E', query: 'B' }, prompt: 'The same five connections are now undirected edges, written A-B, A-C, C-B, C-D and D-B. How many destination entries do the adjacency lists store in total?',
        options: [['five', '5'], ['ten', '10'], ['quad', '25']], answer: 'ten', why: 'An undirected edge is stored in both directions, so each of the 5 edges appears twice and the lists hold 10 entries (the matrix becomes symmetric). The 25 is the number of matrix cells, 5 \u00d7 5, not list entries.' },
      { short: 'Cheap edge check', input: { edges: 'A>B; A>C; C>B; C>D; D>B; E', query: 'B' }, prompt: 'Which of these questions does the adjacency matrix answer in constant time, while the adjacency list must walk a list?',
        options: [['out', 'Which vertices does C point to?'], ['in', 'Which vertices point to B?'], ['edge', 'Is there an edge from C to D?']], answer: 'edge', why: 'The matrix goes straight to row C, column D: O(1). The list must read along C\u2019s entries, O(deg(C)). Finding all out-neighbours scans a row of n cells in the matrix, and finding all in-neighbours scans a column, so neither is constant.' },
      { short: 'Sparse graph space', input: null, nums: { n: 1000, m: 3000 }, prompt: 'A directed graph has n = 1,000 vertices and m = 3,000 edges. Compare the matrix cells with the list\u2019s n + m measure.',
        options: [['a', '1,000,000 cells against 4,000'], ['b', '3,000 cells against 4,000'], ['c', '1,000 cells against 3,000']], answer: 'a', why: 'The matrix has a cell for every possible edge, n\u00b2 = 1,000,000, whatever m is. The list needs O(n + m) = 4,000. A sparse graph is exactly where the matrix wastes space; the lecture says a dense one (m close to n\u00b2) brings the two closer.' }
    ]},
    bfs: { ref: '17.2', rule: 'BFS enqueues each vertex once, when it is first discovered, and the queue finishes one layer before the next, so the first path found uses the fewest edges.', rows: [
      { short: 'Queue order', input: { edges: G16, start: '1', target: '9' }, prompt: 'The undirected graph 1-2, 1-4, 2-5, 4-3, 4-5, 5-6, 5-8, 6-9, 6-7 is searched by BFS from 1, taking neighbours in the order listed. In what order are vertices dequeued?',
        options: [['dfs', '1, 2, 5, 6, 9, 7, 8, 4, 3'], ['num', '1, 2, 4, 3, 5, 6, 8, 7, 9'], ['bfs', '1, 2, 4, 5, 3, 6, 8, 9, 7']], answer: 'bfs', why: 'The queue holds 2, 4 after 1; processing 2 adds 5, then processing 4 adds 3 (5 is already visited). So the queue order is 2, 4, 5, 3, not sorted by number. The first list dives down one branch, which is DFS.' },
      { short: 'Distance in edges', ref: '17.3', input: { edges: G16, start: '1', target: '9' }, prompt: 'On the same graph, BFS from 1 records distTo for every vertex. What is distTo[9]?',
        options: [['five', '5'], ['three', '3'], ['four', '4']], answer: 'four', why: 'Layers: 1 is at 0; 2 and 4 at 1; 3 and 5 at 2; 6 and 8 at 3; 7 and 9 at 4. So distTo[9] = 4 edges, the path 1\u21922\u21925\u21926\u21929. Counting the five vertices on the path overcounts by one.' },
      { short: 'Fewest edges, not cheapest', ref: '17.4', input: { edges: 'A-B; A-D; B-C; D-E; E-F; F-C', start: 'A', target: 'C' }, prompt: 'A ring has the edges A-B, A-D, B-C, D-E, E-F and F-C, all counted as one edge each. BFS from A finds a path to C. Which one?',
        options: [['long', 'A \u2192 D \u2192 E \u2192 F \u2192 C (4 edges)'], ['short', 'A \u2192 B \u2192 C (2 edges)'], ['both', 'Both, since BFS keeps every shortest-looking path']], answer: 'short', why: 'C is first discovered from B in layer 2. BFS cannot know that on slide 31 the edge weights make the other way round cheaper; it counts only edges. That mismatch is why a weighted graph needs Dijkstra.' },
      { short: 'Unreachable vertices', input: { edges: '1-2; 2-3; 4-5', start: '1', target: '5' }, prompt: 'The undirected graph has the edges 1-2, 2-3 and 4-5. BFS starts at 1. Which vertices does it never reach?',
        options: [['none', 'None: BFS reaches every vertex'], ['two', '4 and 5'], ['three', '3, 4 and 5']], answer: 'two', why: 'BFS only follows edges, so it reaches the connected component of 1, which is 1, 2, 3. Vertices 4 and 5 are in a different component, so the s-t answer for t = 5 is False.' }
    ]},
    dfs: { ref: '17.2', rule: 'Recursive DFS follows one neighbour all the way down and only backtracks when a vertex has no unvisited neighbours left; the stack version of slide 18 pushes every neighbour first, so its order can differ.', rows: [
      { short: 'Recursive DFS order', input: { edges: G9, start: '0', target: '7', order: '' }, prompt: 'The undirected graph 0-1, 1-4, 1-2, 4-3, 4-5, 2-5, 5-6, 5-8, 6-9, 6-7 is searched by the recursive code of slides 11 and 12 from 0, neighbours in the order listed. What is the visiting order?',
        options: [['bfs', '0, 1, 4, 2, 3, 5, 6, 8, 9, 7'], ['rec', '0, 1, 4, 3, 5, 2, 6, 9, 7, 8'], ['stack', '0, 1, 2, 5, 8, 6, 7, 9, 4, 3']], answer: 'rec', why: 'From 0 go to 1, then 4, then 3. Vertex 3 is a dead end, so backtrack to 4 and take its next unvisited neighbour 5; from 5 go to 2, then back to 5 to try 6 (then 9, 7) and finally 8. The first list is BFS; the last is the stack code.' },
      { short: 'Is slide 12\u2019s order possible?', input: { edges: G9, start: '0', target: '', order: '0 1 4 3 2 5 8 6 7 9' }, prompt: 'Slide 12 lists 0, 1, 4, 3, 2, 5, 8, 6, 7, 9 as a possible DFS order. On this graph, which includes the edge 4-5, can the recursive code produce it for some neighbour order?',
        options: [['any', 'Yes: any order that goes deep first is a DFS order'], ['no', 'No: after 3 it must return to 4 and try 5 before reaching 2'], ['sorted', 'No: DFS must visit neighbours in increasing order']], answer: 'no', why: 'After the dead end 3, control returns to 4, whose neighbour 5 is still unvisited, so 5 must come next; 2 can only follow 5 (2 is not a neighbour of 4). The slide\u2019s picture omits 4-5 (and vertex 0), which is why that order looks possible there.' },
      { short: 'Stack code order', input: { edges: 'A-B; A-C; A-D; B-D', start: 'A', target: '', order: '' }, prompt: 'The graph has the edges A-B, A-C, A-D and B-D. Slide 18\u2019s stack code starts at A, neighbours in the order listed, and marks a vertex when it is pushed. In what order does it pop vertices?',
        options: [['rec', 'A, B, D, C'], ['bfs', 'A, B, C, D'], ['stack', 'A, D, C, B']], answer: 'stack', why: 'A pushes B, C, D in that order, so D is on top and pops next, then C, then B. The recursive version would go A, B, D, C because it reaches D from B before returning to A. The same code, with a stack instead of a queue, does not always match a recursive DFS.' },
      { short: 'DFS path length', input: { edges: 'A-B; B-C; C-D; A-D', start: 'A', target: 'D', order: '' }, prompt: 'A square has the edges A-B, B-C, C-D and A-D, listed in that order. Recursive DFS from A reaches D. By which path, following the vertices it recursed through?',
        options: [['one', 'A \u2192 D (1 edge)'], ['two', 'A \u2192 B \u2192 D (2 edges)'], ['three', 'A \u2192 B \u2192 C \u2192 D (3 edges)']], answer: 'three', why: 'A\u2019s first neighbour is B, so DFS dives A \u2192 B \u2192 C \u2192 D before it ever tries the direct edge A-D. DFS finds a path, not the one with fewest edges; BFS would report A \u2192 D.' }
    ]},
    dijkstra: { ref: '17.5', rule: 'Dijkstra settles the closest unknown vertex, then relaxes its outgoing edges to unknown vertices, keeping the smaller of the old distance and distTo[u] + w. Edge directions are read as drawn.', rows: [
      { short: 'First vertex settled', input: { edges: EX1, start: 'A', target: 'E' }, prompt: 'On the directed graph of lecture example 1, Dijkstra starts at A. After A is known, the tentative distances are B = 2, C = 1 and D = 4. Which vertex is settled next?',
        options: [['b', 'B, at distance 2 (the first one reached)'], ['c', 'C, at distance 1'], ['d', 'D, at distance 4']], answer: 'c', why: 'Dijkstra always settles the closest unknown vertex, not the first one discovered or the one with the lowest letter. C (1) is closer than B (2), so C goes first, then B.' },
      { short: 'Why E improves', input: { edges: EX1, start: 'A', target: 'E' }, prompt: 'In example 1, E first gets distance 12 from C (1 + 11). The algorithm later lowers it. To what, and through which vertex?',
        options: [['b', '10, through B'], ['d', '7, through D'], ['g', '11, through G']], answer: 'g', why: 'G is settled at 8 (A\u2192B\u2192F\u2192H\u2192G), and the edge G\u2192E costs 3, so 8 + 3 = 11 < 12. The edge B\u2192E weighs 10, but B is at 2, so it only offers 12, no improvement. The edge between D and E points from E to D, so it cannot be used to reach E.' },
      { short: 'Direction of an edge', input: { edges: EX2, start: 'A', target: 'B' }, prompt: 'In lecture example 2 the only edge written between A and B points from B to A. What distance does Dijkstra finally give B from A?',
        options: [['inf', '\u221e, because there is no edge from A to B'], ['six', '6, straight from D'], ['three', '3, along A \u2192 D \u2192 E \u2192 B']], answer: 'three', why: 'B is not reachable by one edge from A, but A\u2192D (1), D\u2192E (1), E\u2192B (1) gives 3. D\u2192B on its own gives 1 + 5 = 6, which is replaced once E is settled at 2. Reading the arrow B\u2192A as a way into B is the directed-edge trap.' },
      { short: 'Ties', input: { edges: EX2, start: 'A', target: 'G' }, prompt: 'In example 2, once D is known both C and E have distance 2. Suppose E were settled before C. What changes in the final distTo table?',
        options: [['b', 'B ends at 6 instead of 3'], ['none', 'Nothing: only the order added to the known set differs'], ['f', 'F ends at 7 instead of 4']], answer: 'none', why: 'Slide 49 says the order added to the known set is an implementation detail and ties are resolved somehow. Either order gives B = 3 (through E) and F = 4 (through C), because the other tied vertex is settled at the same distance a step later.' }
    ]},
    negative: { ref: '17.5', rule: 'The settling rule is safe only if no later vertex can undercut a settled distance, which needs non-negative weights. A negative edge can make a longer-looking route cheaper after the vertex was already settled.', rows: [
      { short: 'Which settles first', input: { edges: 'S>K:5; K>X:3; K>A:6; A>X:-5', start: 'S', target: 'X' }, prompt: 'Slide 60 has a known vertex at distance 5 with edges of weight 3 to X and 6 to A, and an edge A\u2192X of weight \u22125. Here S is at 0, K at 5. After K is settled, which of X and A does Dijkstra settle next?',
        options: [['a', 'A, at 11, because the \u22125 edge looks promising'], ['x', 'X, at 8, because 8 < 11']], answer: 'x', why: 'Dijkstra only looks at the tentative distances: X is 5 + 3 = 8 and A is 5 + 6 = 11, so X is settled first. It cannot see the \u22125 edge behind A. This is the step that goes wrong.' },
      { short: 'Reported distance', input: { edges: 'S>K:5; K>X:3; K>A:6; A>X:-5', start: 'S', target: 'X' }, prompt: 'The algorithm finishes on the same graph. What does it report for X, and is it the true shortest distance?',
        options: [['ok', '8, and it is the shortest'], ['six', '6, found by relaxing the edge A\u2192X'], ['bad', '8, but the true shortest distance is 6']], answer: 'bad', why: 'X was settled at 8. A is settled later, but the edge A\u2192X goes to a known vertex, which is never relaxed. The route S\u2192K\u2192A\u2192X costs 5 + 6 \u2212 5 = 6, so the program runs and gives a wrong answer, as slide 61 says.' },
      { short: 'Zero instead of \u22125', input: { edges: 'S>K:5; K>X:3; K>A:6; A>X:0', start: 'S', target: 'X' }, prompt: 'Change the \u22125 to 0 and keep everything else. Is Dijkstra\u2019s answer for X now the true shortest distance?',
        options: [['no', 'No: any edge out of A can still beat 8'], ['yes', 'Yes: no weight is negative, so settling X at 8 is safe'], ['order', 'Only if A is settled before X']], answer: 'yes', why: 'With non-negative weights no later vertex can lower a settled distance: A is already at 11 and 11 + 0 > 8. The route through A costs 11, so X = 8 is correct. Non-negative is the condition the lecture\u2019s invariant needs.' },
      { short: 'Negative but harmless', input: { edges: 'S>A:1; A>B:-1; B>C:2', start: 'S', target: 'C' }, prompt: 'The directed path S\u2192A (1), A\u2192B (\u22121), B\u2192C (2) has one negative edge. Does Dijkstra give the correct distances here?',
        options: [['yes', 'Yes, here: the negative edge is not hidden behind a settled vertex'], ['no', 'No: a negative edge always breaks it'], ['cycle', 'It never finishes']], answer: 'yes', why: 'Slide 61 says Dijkstra is not guaranteed to work, not that it always fails. Here A is settled at 1, then relaxing A\u2192B gives B = 0 and C = 2, which are the true distances. It is fooled only when a negative edge hides behind a larger weight.' }
    ]}
  };

  function resultFor(id, row) {
    if (row.nums) {
      var n = row.nums.n, m = row.nums.m;
      return ['n = ' + n + ' vertices, m = ' + m + ' edges (directed)', 'Matrix cells: n\u00b2 = ' + (n * n).toLocaleString('en-US'), 'Adjacency list: n + m = ' + (n + m).toLocaleString('en-US'), 'The matrix size does not depend on m; the list grows with m.'];
    }
    return run[id](Object.assign({ target: '', order: '', query: '' }, row.input));
  }
  function stageLines(id, row) {
    if (row.nums) return ['n = ' + row.nums.n + ' vertices, m = ' + row.nums.m + ' edges (directed)', 'Make your prediction on the card.'];
    var o = ['Edges: ' + row.input.edges];
    if (row.input.start) o.push('Start: ' + row.input.start + (row.input.target ? ' \u00b7 Target: ' + row.input.target : ''));
    if (row.input.query) o.push('Query vertex: ' + row.input.query);
    if (row.input.order) o.push('Order to test: ' + row.input.order);
    o.push('Make your prediction on the card.');
    return o;
  }

  function mount(id) {
    var section = document.querySelector('[data-experiment="' + id + '"]'); if (!section) return;
    var spec = SPECS[id], form = section.querySelector('form'), canvas = section.querySelector('canvas'), msg = section.querySelector('[data-own-msg]'), fields = {};
    form.querySelectorAll('[data-own]').forEach(function (x) { fields[x.getAttribute('data-own')] = x; });
    function values() {
      var v = {}; Object.keys(fields).forEach(function (k) { v[k] = fields[k].value; });
      v.query = v.query || ''; v.target = v.target || ''; v.start = v.start || ''; v.order = v.order || ''; return v;
    }
    function calc() {
      try { paint(canvas, run[id](values())); msg.textContent = 'Live result computed from your current input.'; }
      catch (e) { msg.textContent = e.message; paint(canvas, ['Correct the typed input to see a result.']); }
    }
    function label(row, key) { for (var i = 0; i < row.options.length; i++) if (row.options[i][0] === key) return row.options[i][1]; return ''; }
    var no = 0;
    var challenges = spec.rows.map(function (row) {
      no++;
      return { id: id + '-' + no, short: row.short, ref: row.ref || spec.ref, prompt: row.prompt, options: row.options, answer: row.answer,
        why: '<p>' + esc(row.why) + '</p><p>' + esc(spec.rule) + '</p>',
        stage: function () { paint(canvas, stageLines(id, row)); },
        preview: function (choice) { paint(canvas, stageLines(id, row).slice(0, -1).concat(['Prediction locked in.']), label(row, choice)); },
        reveal: function (choice) {
          var lines = resultFor(id, row), g = label(row, choice);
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
