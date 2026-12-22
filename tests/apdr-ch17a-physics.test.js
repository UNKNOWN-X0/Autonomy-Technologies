'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const P = require('../js/apdr/ch17a-physics.js');

// Expected values were computed by hand from the lecture slides and the guide's worked examples, and the module was
// compared with an independent Python implementation (Fractions, Edmonds-Karp, exact cycle enumeration) on random cases.
const NEG = { weights: 'required', negative: true };
const W = { weights: 'required' };
const U = { weights: 'required', edges: 'undirected' };
const RATES42 = 'USD>EUR:0.95; EUR>GBP:0.9; GBP>USD:1.2';
const MST = 'A-B:4; A-C:2; B-C:1; B-D:5; C-D:8; C-E:10; D-E:2';
const NET = 's>a:3; s>b:2; a>b:1; a>t:2; b>t:3';
const g = (t, o) => P.parse(t, o);

test('slides 15-16: Dijkstra settles B at 5, Bellman-Ford finds 3 through C', () => {
  const x = g('A>B:5; A>C:6; C>B:-3', NEG);
  assert.equal(P.dijkstra(x, 'A').dist.B, 5);
  assert.deepEqual(P.dijkstra(x, 'A').settled, ['A', 'B', 'C']);
  const r = P.bellmanFord(x, 'A');
  assert.deepEqual(r.dist, { A: 0, B: 3, C: 6 });
  assert.deepEqual(r.passes[0].changes.map((c) => c.to + c.dist), ['B5', 'C6', 'B3']);
  assert.equal(r.passes[1].changes.length, 0);
  assert.equal(r.stoppedEarly, true);
  assert.deepEqual(P.pathTo(r.pred, 'A', 'B'), ['A', 'C', 'B']);
});

test('slides 17-18: adding a constant flips the order exactly when C exceeds 1/3', () => {
  const cost = (c) => [4 + 2 * c, 3 + 5 * c];
  assert.deepEqual(cost(10), [24, 53]);
  assert.ok(cost(0.1)[1] < cost(0.1)[0]);
  assert.ok(cost(0.5)[1] > cost(0.5)[0]);
  assert.ok(Math.abs(cost(1 / 3)[0] - cost(1 / 3)[1]) < 1e-12);
  assert.ok(6 + 3 * 1 < 4 + 6 * 1 && 6 + 3 * 0.5 > 4 + 6 * 0.5); // practice 9: flips above 2/3
});

test('guide example: passes, distances and Dijkstra errors on a graph with a negative edge', () => {
  const x = g('S>A:4; S>B:5; A>C:2; B>A:-3; B>C:6; C>D:-1', NEG), r = P.bellmanFord(x, 'S');
  assert.deepEqual(r.passes.map((p) => p.changes.map((c) => c.to + c.dist).join(' ')), ['A4 B5 C6 A2 D5', 'C4 D3', '']);
  assert.deepEqual(r.dist, { S: 0, A: 2, B: 5, C: 4, D: 3 });
  assert.equal(r.changingPasses, 2);
  assert.deepEqual(P.dijkstra(x, 'S').dist, { S: 0, A: 4, B: 5, C: 6, D: 5 });
});

test('negative cycles: reachable ones are found with a real cycle, unreachable ones are ignored', () => {
  const x = g('S>A:1; A>B:-2; B>C:1; C>A:-1', NEG), r = P.bellmanFord(x, 'S');
  assert.equal(r.negativeCycle, true);
  assert.deepEqual(r.passes.map((p) => p.dist.A), [-1, -3, -5]);
  const w = (a, b) => x.edges.find((e) => e.a === a && e.b === b).w;
  const cyc = r.cycle, total = cyc.reduce((s, v, i) => s + w(v, cyc[(i + 1) % cyc.length]), 0);
  assert.ok(total < 0);
  const far = P.bellmanFord(g('S>T:4; A>B:-2; B>A:1', NEG), 'S');
  assert.equal(far.negativeCycle, false);
  assert.equal(far.dist.T, 4);
  assert.equal(P.bellmanFord(g('A>A:-1', NEG), 'A').negativeCycle, true);
  assert.equal(P.bellmanFord(g('S>A:1; A>B:-1; B>C:2', NEG), 'S').dist.C, 2);
});

test('exam 1: Dijkstra order, true distances, +4 flip and the added cycle', () => {
  const e = g('S>A:5; S>B:2; A>B:-4; B>C:3', NEG);
  assert.deepEqual(P.dijkstra(e, 'S').settled, ['S', 'B', 'A', 'C']);
  assert.deepEqual(P.dijkstra(e, 'S').dist, { S: 0, A: 5, B: 2, C: 5 });
  assert.deepEqual(P.bellmanFord(e, 'S').dist, { S: 0, A: 5, B: 1, C: 4 });
  assert.deepEqual(P.bellmanFord(e, 'S').passes.map((p) => p.changes.map((c) => c.to + c.dist).join(' ')), ['A5 B2 B1 C4', '']);
  const up = P.mapWeights(e, (w) => w + 4);
  assert.equal(P.dijkstra(up, 'S').dist.B, 6);
  assert.equal(P.bellmanFord(up, 'S').dist.B, 6);
  const cy = P.bellmanFord(g('S>A:5; S>B:2; A>B:-4; B>C:3; B>A:3', NEG), 'S');
  assert.equal(cy.negativeCycle, true);
  assert.equal(cy.passes.filter((p) => p.changes.length).length, 3);
});

test('arbitrage: slide 42 gains, slide 48 loses, fee removes it, cycle out of reach is missed', () => {
  const a = P.arbitrage(g(RATES42, W), 'USD', 0);
  assert.equal(a.exists, true);
  assert.ok(Math.abs(a.product - 1.026) < 1e-12);
  assert.ok(Math.abs(a.sum + 0.025668) < 1e-6);
  const five = P.arbitrage(g('USD>EUR:0.85; EUR>GBP:0.88; GBP>CHF:1.21; CHF>CAD:1.35; CAD>USD:0.75', W), 'USD', 0);
  assert.equal(five.exists, false);
  assert.ok(Math.abs(0.85 * 0.88 * 1.21 * 1.35 * 0.75 - 0.9163935) < 1e-12);
  const fee = P.arbitrage(g(RATES42, W), 'USD', 0.01);
  assert.equal(fee.exists, false);
  assert.ok(Math.abs(0.94 * 0.89 * 1.19 - 0.995554) < 1e-9);
  assert.equal(P.arbitrage(g('X>A:1; B>C:0.95; C>B:1.2', W), 'X', 0).exists, false);
  assert.equal(P.arbitrage(g('X>A:1; B>C:0.95; C>B:1.2', W), 'B', 0).exists, true);
});

test('arbitrage: exam 2 numbers and the 0.02 fee; break-even loops are not reported', () => {
  const r = 'USD>EUR:0.9; EUR>GBP:0.8; GBP>USD:1.45';
  const a = P.arbitrage(g(r, W), 'USD', 0);
  assert.equal(a.exists, true);
  assert.ok(Math.abs(a.product - 1.044) < 1e-12);
  assert.ok(Math.abs(a.sum + 0.04306) < 1e-4);
  assert.equal(P.arbitrage(g(r, W), 'USD', 0.02).exists, false);
  assert.equal(P.arbitrage(g('A>B:2; B>A:0.5', W), 'A', 0).exists, false);
  assert.ok(Math.abs(1.08 * 0.93 * 0.98 - 0.984312) < 1e-12);
  assert.equal(P.arbitrage(g('A>B:1.1; B>C:0.95; C>A:1', W), 'A', 0.02).exists, false);
  assert.ok(Math.abs(Math.exp(0.2) - 1.2214) < 1e-4);
});

test('Kahn and DFS topological sorting on the guide and practice graphs', () => {
  const k = (t) => P.kahn(g(t));
  assert.deepEqual(k('C>D; A>C; B>C; B>E; E>D').order, ['A', 'B', 'C', 'E', 'D']);
  assert.deepEqual(k('C>D; A>C; B>C; B>E; E>D').first, ['A', 'B']);
  assert.equal(P.countOrders(g('C>D; A>C; B>C; B>E; E>D')), 5);
  const cyc = k('s>a; a>b; b>c; c>a; c>t');
  assert.equal(cyc.cycle, true);
  assert.deepEqual(cyc.order, ['s']);
  assert.deepEqual(P.dfsTopo(g('A>B; A>C; B>D; C>D')).order, ['A', 'C', 'B', 'D']);
  assert.deepEqual(P.dfsTopo(g('A>B; A>C; B>D; C>D')).finish, ['D', 'B', 'C', 'A']);
  assert.equal(P.countOrders(g('A>B; A>C; B>D; C>D')), 2);
  const m = 'M>N; M>P; N>Q; P>Q; Q>R';
  assert.deepEqual(k(m).order, ['M', 'N', 'P', 'Q', 'R']);
  assert.deepEqual(P.dfsTopo(g(m)).order, ['M', 'P', 'N', 'Q', 'R']);
  const pr = 'A>D; B>D; B>E; C>E; D>F; E>F';
  assert.deepEqual(k(pr).order, ['A', 'B', 'C', 'D', 'E', 'F']);
  assert.deepEqual(k(pr).first, ['A', 'B', 'C']);
  assert.equal(P.countOrders(g(pr)), 16);
  const p17 = 'P>Q; P>R; R>Q; S>R';
  assert.deepEqual(P.dfsTopo(g(p17)).finish, ['Q', 'R', 'P', 'S']);
  assert.deepEqual(P.dfsTopo(g(p17)).order, ['S', 'P', 'R', 'Q']);
  assert.deepEqual(k(p17).order, ['P', 'S', 'R', 'Q']);
});

test('practice 3: which lists are topological orders', () => {
  const x = g('X>Y; X>Z; Y>W; Z>W; W>V');
  const ok = (s) => P.isTopological(x, s.split(' '));
  assert.deepEqual([ok('X Y Z W V'), ok('X Z Y W V'), ok('Y X Z W V'), ok('X Y W Z V')], [true, true, false, false]);
  assert.equal(P.dfsTopo(g('a>b; b>c; c>a')).cycle, true);
});

test('Prim and Kruskal on the guide graph, the triangle of ones and practice 12', () => {
  const x = g(MST, U), pr = P.prim(x, 'A'), kr = P.kruskal(x);
  assert.deepEqual(pr.edges.map((e) => e.a + e.b + e.w), ['AC2', 'CB1', 'BD5', 'DE2']);
  assert.equal(pr.total, 10);
  assert.deepEqual(kr.edges.map((e) => e.a + e.b + e.w), ['BC1', 'AC2', 'DE2', 'BD5']);
  assert.deepEqual(kr.rejected.map((e) => e.a + e.b), ['AB', 'CD', 'CE']);
  assert.equal(kr.total, 10);
  const tri = g('A-B:1; B-C:1; A-C:1', U);
  assert.deepEqual(P.prim(tri, 'A').edges.map((e) => e.a + e.b), ['AB', 'AC']);
  assert.deepEqual(P.kruskal(tri).edges.map((e) => e.a + e.b), ['AB', 'BC']);
  assert.equal(P.prim(tri, 'A').total, 2);
  assert.equal(P.kruskal(tri).total, 2);
  assert.equal(P.sameEdges(P.prim(tri, 'A').edges, P.kruskal(tri).edges), false);
  const p12 = g('P-Q:3; P-R:6; Q-R:2; Q-S:7; R-S:4; R-T:5; S-T:1', U), k12 = P.kruskal(p12);
  assert.deepEqual(k12.edges.map((e) => e.a + e.b), ['ST', 'QR', 'PQ', 'RS']);
  assert.deepEqual(k12.rejected.map((e) => e.a + e.b).sort(), ['PR', 'QS', 'RT']);
  assert.equal(k12.total, 10);
  assert.deepEqual(P.prim(p12, 'P').edges.map((e) => e.a + e.b), ['PQ', 'QR', 'RS', 'ST']);
});

test('maximum flow and minimum cut: guide network, cut directions, bottleneck chain', () => {
  const f = P.maxFlow(g(NET, W), 's', 't');
  assert.equal(f.value, 5);
  assert.deepEqual(f.paths.map((p) => p.path.join('') + p.bottleneck), ['sat2', 'sbt2', 'sabt1']);
  assert.deepEqual(f.sourceSide, ['s']);
  assert.equal(f.cutCapacity, 5);
  const cap = (S) => P.cutCapacity(g(NET, W), S, 's', 't').capacity;
  assert.deepEqual([cap(['s']), cap(['s', 'a']), cap(['s', 'b']), cap(['s', 'a', 'b'])], [5, 5, 6, 5]);
  assert.equal(P.cutCapacity(g(NET, W), ['s', 'b'], 's', 't').backward.length, 1);
  const chain = P.maxFlow(g('s>a:10; a>b:1; b>t:10', W), 's', 't');
  assert.equal(chain.value, 1);
  assert.deepEqual(chain.sourceSide, ['s', 'a']);
  const two = P.maxFlow(g('s>a:2; a>t:1; s>b:1; b>t:2', W), 's', 't');
  assert.equal(two.value, 2);
  assert.deepEqual(two.sourceSide, ['s', 'a']);
  const p13 = P.maxFlow(g('s>a:4; s>b:3; a>b:2; a>c:3; b>c:2; b>t:3; c>t:5', W), 's', 't');
  assert.equal(p13.value, 7);
  assert.deepEqual(p13.sourceSide, ['s']);
  const p6 = g('s>p:5; s>q:4; p>q:3; q>p:1; p>t:2; q>t:6', W);
  assert.equal(P.cutCapacity(p6, ['s', 'p'], 's', 't').capacity, 9);
  assert.equal(P.cutCapacity(p6, ['s', 'p', 'q'], 's', 't').capacity, 8);
  assert.equal(P.maxFlow(p6, 's', 't').value, 8);
});

test('flow is feasible and conserved on every returned solution', () => {
  const x = g('s>a:3; s>b:2; a>b:1; a>t:2; b>t:3', W), f = P.maxFlow(x, 's', 't'), net = {};
  x.edges.forEach((e, i) => {
    assert.ok(f.flows[i] >= 0 && f.flows[i] <= e.w);
    net[e.a] = (net[e.a] || 0) - f.flows[i]; net[e.b] = (net[e.b] || 0) + f.flows[i];
  });
  assert.equal(net.a, 0); assert.equal(net.b, 0); assert.equal(net.t, f.value);
});

test('matching networks: sizes, edge counts and the augmenting path that undoes a greedy pick', () => {
  const m = (t) => P.matching(t);
  assert.equal(m('S1>A; S1>B; S2>A; S3>B; S3>C').size, 3);
  assert.equal(m('S1>A; S1>B; S2>A; S3>B; S3>C').networkEdges, 11);
  assert.equal(m('S1>A; S2>A; S3>A; S3>B').size, 2);
  assert.equal(m('S1>A; S1>B; S2>B; S3>B; S3>C; S4>C').networkEdges, 13);
  const undo = m('S1>A; S1>B; S2>A');
  assert.equal(undo.size, 2);
  assert.deepEqual(undo.pairs.map((p) => p.a + p.b).sort(), ['S1B', 'S2A']);
  const p15 = m('W1>J1; W1>J2; W2>J2; W3>J2; W3>J3; W4>J3');
  assert.equal(p15.size, 3);
  assert.equal(p15.networkEdges, 13);
  const e3 = 'W1>J1; W1>J2; W2>J2; W3>J2; W3>J3; W4>J3; W4>J4';
  assert.equal(m(e3).networkEdges, 15);
  assert.equal(m(e3).size, 4);
  assert.equal(m('W1>J2; W2>J2; W3>J2; W3>J3; W4>J3; W4>J4').size, 3);
  assert.throws(() => m('A>B; B>C'), /both a start and an end/);
});

test('slide 104 N-link capacities and storage costs used in the guide', () => {
  const c = (d) => Math.exp(-(d * d) / (2 * 100));
  assert.equal(c(0), 1);
  assert.ok(Math.abs(c(10) - 0.6065) < 1e-4);
  assert.ok(Math.abs(c(30) - 0.0111) < 1e-4);
  assert.equal(500 + 2000, 2500); assert.equal(500 * 500 / 2500, 100);
  assert.ok(Math.abs(5000 * Math.log2(1000) - 49829) < 1);
  assert.ok(Math.abs(Math.log2(400000) - 18.6) < 0.05);
});

test('parser: bad, repeated and oversized input is rejected; defaults parse', () => {
  assert.throws(() => g('', W), /at least one edge/);
  assert.throws(() => g('A>B', W), /weight/);
  assert.throws(() => g('A>B:x', W));
  assert.throws(() => g('A>B:1; A>B:2', W), /twice/);
  assert.throws(() => g('A>B:-1', W), /non-negative|negative/);
  assert.throws(() => g('A to B', W));
  assert.throws(() => P.bellmanFord(g('A>B:1', NEG), 'Z'), /not in the graph/);
  assert.throws(() => g(Array.from({ length: 13 }, (_, i) => 'V' + i + '>V' + (i + 1)).join(';')), /vertices/);
  assert.doesNotThrow(() => g('A>B:1; B>C:-2', NEG));
});

function loadDefs() {
  const root = path.join(__dirname, '..');
  const defs = [];
  const fake = () => new Proxy(function () {}, { get: (t, p) => (p === Symbol.toPrimitive ? () => '' : p === 'forEach' ? () => {} : p === 'length' ? 0 : fake()), apply: () => fake(), construct: () => fake(), set: () => true });
  const w = { document: fake(), getComputedStyle: fake(), Lab: { experiment: (d) => (defs.push(d), {}), tween: () => Promise.resolve() }, console };
  w.window = w; w.globalThis = w;
  const ctx = vm.createContext(w);
  for (const f of ['js/apdr/ch17a-physics.js', 'js/apdr/ch17a-lab.js']) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx);
  return defs;
}

test('lab: six experiments, four distinct challenges each, keyed answers match the computed results', () => {
  const defs = loadDefs();
  assert.deepEqual(defs.map((d) => d.id), ['bf', 'arb', 'topo', 'mst', 'flow', 'match']);
  defs.forEach((d) => { assert.equal(d.challenges.length, 4, d.id); assert.equal(typeof d.lock, 'function', d.id); assert.equal(typeof d.sandbox, 'function', d.id); });
  const label = (d, n) => { const c = d.challenges[n - 1]; return c.options.find((o) => o[0] === c.answer)[1]; };
  const by = Object.fromEntries(defs.map((d) => [d.id, d]));
  const expected = {
    bf: ['5, although the true distance is 3', 'The 2-edge route, now 24', '5 passes, one for each edge of the chain', 'No: A and B cannot be reached from S, so nothing improves'],
    arb: ['It grows to $1.026; the sum is negative', 'No: the product is about 0.916, below 1', 'No: the product falls to about 0.9956', 'No: the cycle cannot be reached from X'],
    topo: ['A and B, which have no prerequisites', '1: only s', '2', 'M, P, N, Q, R'],
    mst: ['10', 'R\u2013T (5)', 'A\u2013D (3), the cheapest edge leaving the tree', 'Both trees weigh 2, even if they choose different edges'],
    flow: ['5', '6, counting only edges from S to T', '1, and the cut is the edge a\u2192b', 's and a'],
    match: ['3', '2', '13', '2: an augmenting path undoes S1\u2192A']
  };
  Object.keys(expected).forEach((id) => expected[id].forEach((t, i) => assert.equal(label(by[id], i + 1), t, id + '-' + (i + 1))));
  const prompts = defs.flatMap((d) => d.challenges.map((c) => c.prompt));
  assert.equal(prompts.length, 24);
  assert.equal(new Set(prompts).size, 24);
  defs.forEach((d) => d.challenges.forEach((c) => {
    assert.equal(new Set(c.options.map((o) => o[1])).size, c.options.length, c.id);
    assert.ok(c.options.length >= 2 && c.options.length <= 4, c.id);
    assert.equal(typeof c.stage, 'function'); assert.equal(typeof c.reveal, 'function'); assert.equal(typeof c.preview, 'function');
  }));
  const pos = defs.flatMap((d) => d.challenges.map((c) => c.options.findIndex((o) => o[0] === c.answer)));
  assert.ok(new Set(pos).size >= 3, 'answers must not sit in one position');
  defs.forEach((d) => assert.ok(new Set(d.challenges.map((c) => c.options.findIndex((o) => o[0] === c.answer))).size >= 2, d.id));
  const inputs = defs.flatMap((d) => d.challenges.map((c) => JSON.stringify(c.input)));
  assert.equal(new Set(inputs).size, inputs.length);
});

test('lab challenge inputs produce the situation each prompt asks about', () => {
  const defs = loadDefs(), by = Object.fromEntries(defs.map((d) => [d.id, d.challenges.map((c) => c.input)]));
  const bf = by.bf;
  const g0 = P.parse(bf[0].edges, NEG);
  assert.equal(P.dijkstra(g0, 'A').dist.B, 5); assert.equal(P.bellmanFord(g0, 'A').dist.B, 3);
  const c1 = P.mapWeights(P.parse(bf[1].edges, NEG), (w) => w + 10);
  assert.equal(P.bellmanFord(P.parse(bf[1].edges, NEG), 'S').dist.T, 3);
  assert.equal(P.bellmanFord(c1, 'S').dist.T, 24);
  assert.equal(P.bellmanFord(P.parse(bf[2].edges, NEG), 'S').changingPasses, 5);
  assert.equal(P.bellmanFord(P.parse(bf[3].edges, NEG), 'S').negativeCycle, false);
  assert.equal(P.bellmanFord(P.parse(bf[3].edges, NEG), 'S').dist.T, 4);
  const ar = by.arb;
  assert.equal(P.arbitrage(P.parse(ar[0].edges, W), ar[0].start, 0).exists, true);
  assert.equal(P.arbitrage(P.parse(ar[1].edges, W), ar[1].start, 0).exists, false);
  assert.equal(P.arbitrage(P.parse(ar[2].edges, W), ar[2].start, Number(ar[2].fee)).exists, false);
  assert.equal(P.arbitrage(P.parse(ar[3].edges, W), ar[3].start, 0).exists, false);
  const tp = by.topo;
  assert.deepEqual(P.kahn(P.parse(tp[0].edges)).first, ['A', 'B']);
  assert.equal(P.kahn(P.parse(tp[1].edges)).order.length, 1);
  assert.equal(P.countOrders(P.parse(tp[2].edges)), 2);
  assert.deepEqual(P.dfsTopo(P.parse(tp[3].edges)).order, ['M', 'P', 'N', 'Q', 'R']);
  const ms = by.mst;
  assert.equal(P.kruskal(P.parse(ms[0].edges, U)).total, 10);
  const rj = P.kruskal(P.parse(ms[1].edges, U)).rejected[0];
  assert.equal(rj.a + rj.b, 'RT');
  const pe = P.prim(P.parse(ms[2].edges, U), 'A').edges;
  assert.equal(pe[0].a + pe[0].b, 'AB'); assert.equal(pe[1].a + pe[1].b, 'AD');
  assert.equal(P.kruskal(P.parse(ms[2].edges, U)).edges[0].a + P.kruskal(P.parse(ms[2].edges, U)).edges[0].b, 'AB');
  assert.equal(P.prim(P.parse(ms[3].edges, U), 'A').total, 2);
  const fl = by.flow;
  assert.equal(P.maxFlow(P.parse(fl[0].edges, W), 's', 't').value, 5);
  assert.equal(P.cutCapacity(P.parse(fl[1].edges, W), ['s', 'b'], 's', 't').capacity, 6);
  assert.equal(P.maxFlow(P.parse(fl[2].edges, W), 's', 't').value, 1);
  assert.deepEqual(P.maxFlow(P.parse(fl[3].edges, W), 's', 't').sourceSide, ['s', 'a']);
  const mt = by.match;
  assert.deepEqual(Array.from(mt, (i) => P.matching(i.edges).size), [3, 2, 3, 2]);
  assert.equal(P.matching(mt[2].edges).networkEdges, 13);
});

test('lab sandbox default inputs run (the same helper the page calls on load)', () => {
  const defs = loadDefs();
  defs.forEach((d) => assert.doesNotThrow(() => d.sandbox(), d.id));
});
