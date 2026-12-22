'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const G = require('../js/apdr/ch17-physics.js');

// Expected values below were computed by hand from the slides and by an independent Python implementation.
const EX1 = 'A>B:2; A>C:1; A>D:4; B>F:2; B>C:5; B>E:10; C>A:9; C>E:11; D>C:2; E>D:7; E>G:1; G>E:3; G>F:2; F>H:3; H>G:1';
const EX2 = 'B>A:2; E>B:1; A>C:2; A>D:1; D>B:5; D>E:1; C>D:1; D>G:5; G>E:3; C>F:2; D>F:6; F>G:10';
const W = { weights: 'required' };
const g = (t, o) => G.parse(t, o);

test('lecture example 1 (slides 39-48): settling order, distances and backpointers', () => {
  const r = G.dijkstra(g(EX1, W), 'A');
  assert.deepEqual(r.settled, ['A', 'C', 'B', 'D', 'F', 'H', 'G', 'E']);
  assert.deepEqual(r.dist, { A: 0, B: 2, C: 1, D: 4, E: 11, F: 4, G: 8, H: 7 });
  assert.deepEqual(G.pathTo(r.edgeTo, 'E'), ['A', 'B', 'F', 'H', 'G', 'E']);
  assert.deepEqual(r.steps.map((s) => s.vertex + s.updates.map((u) => ' ' + u.to + '=' + u.dist).join('')), ['A B=2 C=1 D=4', 'C E=12', 'B F=4', 'D', 'F H=7', 'H G=8', 'G E=11', 'E']);
});

test('lecture example 2 (slides 50-57): directed edges as drawn', () => {
  const r = G.dijkstra(g(EX2, W), 'A');
  assert.deepEqual(r.settled, ['A', 'D', 'C', 'E', 'B', 'F', 'G']);
  assert.deepEqual(r.dist, { A: 0, B: 3, C: 2, D: 1, E: 2, F: 4, G: 6 });
  assert.deepEqual(G.pathTo(r.edgeTo, 'B'), ['A', 'D', 'E', 'B']);
});

test('tie order changes the settling order but never the distances (slide 49)', () => {
  const a = G.dijkstra(g(EX2, W), 'A'), b = G.dijkstra(g(EX2, W), 'A', { tie: 'last' });
  assert.deepEqual(b.settled, ['A', 'D', 'E', 'C', 'B', 'F', 'G']);
  assert.deepEqual(b.dist, a.dist);
  assert.deepEqual(G.dijkstra(g(EX1, W), 'A', { tie: 'last' }).settled, ['A', 'C', 'B', 'F', 'D', 'H', 'G', 'E']);
});

test('slide 37: relaxing edge (C, D) lowers D from 7 to 4', () => {
  const r = G.dijkstra(g('A>B:2; A>C:3; B>D:5; C>D:1', W), 'A');
  assert.equal(r.dist.D, 4);
  assert.equal(r.edgeTo.D, 'C');
});

test('slides 60-61: a negative edge fools Dijkstra, and a harmless one does not', () => {
  const o = { weights: 'required', negative: true };
  const bad = g('S>K:5; K>X:3; K>A:6; A>X:-5', o);
  assert.equal(G.dijkstra(bad, 'S').dist.X, 8);
  assert.deepEqual(G.dijkstra(bad, 'S').settled, ['S', 'K', 'X', 'A']);
  assert.equal(G.trueDistances(bad, 'S').dist.X, 6);
  const ok = g('S>A:1; A>B:-1; B>C:2', o);
  assert.deepEqual(G.dijkstra(ok, 'S').dist, G.trueDistances(ok, 'S').dist);
  const zero = g('S>K:5; K>X:3; K>A:6; A>X:0', o);
  assert.deepEqual(G.dijkstra(zero, 'S').dist, G.trueDistances(zero, 'S').dist);
  assert.equal(G.trueDistances(g('A>B:1; B>A:-3', o), 'A').negativeCycle, true);
});

test('Dijkstra rejects negative weights by default, and malformed or repeated edges', () => {
  assert.throws(() => g('A>B:-1', W), /non-negative/);
  assert.throws(() => g('A to B', W), /Cannot read/);
  assert.throws(() => g('A>B', W), /weight/);
  assert.throws(() => g('A>B:2', { weights: 'none' }), /remove the weight/);
  assert.throws(() => g('A>B; A>B'), /twice/);
  assert.throws(() => g('A-B; B>A'), /twice/);
  assert.throws(() => g(''), /at least one edge/);
  assert.throws(() => G.need(g('A>B'), 'Z', 'start vertex'), /not in the edge list/);
});

test('BFS on the slide-16 graph (slides 14-17): perimeter order, layers, distances', () => {
  const r = G.bfs(g('1-2; 1-4; 2-5; 4-3; 4-5; 5-6; 5-8; 6-9; 6-7'), '1');
  assert.deepEqual(r.order, ['1', '2', '4', '5', '3', '6', '8', '9', '7']);
  assert.deepEqual(r.dist, { 1: 0, 2: 1, 4: 1, 5: 2, 3: 2, 6: 3, 8: 3, 9: 4, 7: 4 });
});

test('BFS shortest-path tree on slides 23-24: D is reached through B', () => {
  const r = G.bfs(g('A-B; A-C; B-D; C-D; C-E'), 'A');
  assert.deepEqual(r.order, ['A', 'B', 'C', 'D', 'E']);
  assert.deepEqual(G.pathTo(r.edgeTo, 'D'), ['A', 'B', 'D']);
  assert.deepEqual(G.pathTo(r.edgeTo, 'E'), ['A', 'C', 'E']);
});

test('BFS counts edges, not weights (slide 31): A-B-C beats the four-edge route', () => {
  const r = G.bfs(g('A-B; A-D; B-C; D-E; E-F; F-C'), 'A');
  assert.deepEqual(G.pathTo(r.edgeTo, 'C'), ['A', 'B', 'C']);
  const w = g('A-B:100; A-D:1; B-C:200; D-E:1; E-F:1; F-C:1', W);
  assert.equal(G.dijkstra(w, 'A').dist.C, 4);
});

test('BFS leaves other components unreached (s-t connectivity, slide 20)', () => {
  const r = G.bfs(g('1-2; 2-3; 4-5'), '1');
  assert.deepEqual(r.order, ['1', '2', '3']);
  assert.deepEqual(r.unreachable, ['4', '5']);
  assert.equal(G.pathTo(r.edgeTo, '5'), null);
});

test('recursive DFS, stack DFS and the order check on the slide-9 graph (slides 9-12, 18)', () => {
  const t = g('0-1; 1-4; 1-2; 4-3; 4-5; 2-5; 5-6; 5-8; 6-9; 6-7');
  assert.deepEqual(G.dfsRecursive(t, '0').order, ['0', '1', '4', '3', '5', '2', '6', '9', '7', '8']);
  assert.deepEqual(G.dfsStack(t, '0').order, ['0', '1', '2', '5', '8', '6', '7', '9', '4', '3']);
  assert.deepEqual(G.bfs(t, '0').order, ['0', '1', '4', '2', '3', '5', '6', '8', '9', '7']);
  // slide 12 prints two orders; with the edge 4-5 only the first is a depth-first order
  assert.equal(G.isDfsOrder(t, '0', '0 1 2 5 6 9 7 8 4 3'.split(' ')), true);
  assert.equal(G.isDfsOrder(t, '0', '0 1 4 3 2 5 8 6 7 9'.split(' ')), false);
  // without 4-5 (as the slide-12 picture draws it, with 0 attached) both are possible
  const pic = g('0-1; 1-4; 1-2; 4-3; 2-5; 5-6; 5-8; 6-9; 6-7');
  assert.equal(G.isDfsOrder(pic, '0', '0 1 4 3 2 5 8 6 7 9'.split(' ')), true);
  assert.equal(G.isDfsOrder(pic, '0', '0 1 2 5 6 9 7 8 4 3'.split(' ')), true);
  // an order that leaves out a reachable vertex is not complete
  assert.equal(G.isDfsOrder(t, '0', ['0', '1']), false);
});

test('slide 18 stack code is not a depth-first order: A, D, C, B on A-B, A-C, A-D, B-D', () => {
  const t = g('A-B; A-C; A-D; B-D');
  assert.deepEqual(G.dfsStack(t, 'A').order, ['A', 'D', 'C', 'B']);
  assert.deepEqual(G.dfsRecursive(t, 'A').order, ['A', 'B', 'D', 'C']);
  assert.equal(G.isDfsOrder(t, 'A', ['A', 'D', 'C', 'B']), false);
  const sq = g('A-B; B-C; C-D; A-D');
  assert.deepEqual(G.pathTo(G.dfsRecursive(sq, 'A').edgeTo, 'D'), ['A', 'B', 'C', 'D']);
});

test('storage of the slide-5 and slide-7 graphs (slides 5-7)', () => {
  const s = G.storage(g('A>B; A>C; C>B; C>D; D>B; E'), 'B');
  assert.deepEqual(s.matrix, [[0, 1, 1, 0, 0], [0, 0, 0, 0, 0], [0, 1, 0, 1, 0], [0, 1, 0, 0, 0], [0, 0, 0, 0, 0]]);
  assert.equal(s.cells, 25); assert.equal(s.entries, 5); assert.equal(s.inListSteps, 10);
  assert.deepEqual(s.in, ['A', 'C', 'D']);
  const u = G.storage(g('A-B; A-C; B-C; B-D; C-D; E'), 'A');
  assert.equal(u.entries, 10);
  assert.deepEqual(u.matrix, [[0, 1, 1, 0, 0], [1, 0, 1, 1, 0], [1, 1, 0, 1, 0], [0, 1, 1, 0, 0], [0, 0, 0, 0, 0]]);
  assert.equal(G.storage(g('A-A'), 'A').entries, 1);
});

// The experiments' fixed challenges, run against the real lab script with a stand-in page.
function loadDefs() {
  const root = path.join(__dirname, '..');
  const defs = [];
  const fake = () => new Proxy(function () {}, { get: (t, p) => (p === Symbol.toPrimitive ? () => '' : p === 'forEach' ? () => {} : p === 'length' ? 0 : fake()), apply: () => fake(), construct: () => fake(), set: () => true });
  const w = { document: fake(), getComputedStyle: fake(), Lab: { experiment: (d) => (defs.push(d), {}), tween: () => Promise.resolve() }, console };
  w.window = w;
  const ctx = vm.createContext(w);
  for (const f of ['js/apdr/ch17-physics.js', 'js/apdr/ch17-lab.js']) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx);
  return defs;
}

test('lab challenges: four per experiment, fixed answers match independently computed results', () => {
  const defs = loadDefs();
  assert.deepEqual(defs.map((d) => d.id), ['repr', 'bfs', 'dfs', 'dijkstra', 'negative']);
  defs.forEach((d) => assert.equal(d.challenges.length, 4, d.id));
  const label = (d, n) => { const c = d.challenges[n - 1]; return c.options.find((o) => o[0] === c.answer)[1]; };
  const by = Object.fromEntries(defs.map((d) => [d.id, d]));
  const expected = {
    repr: ['Row C, column D', '10', 'Is there an edge from C to D?', '1,000,000 cells against 4,000'],
    bfs: ['1, 2, 4, 5, 3, 6, 8, 9, 7', '4', 'A \u2192 B \u2192 C (2 edges)', '4 and 5'],
    dfs: ['0, 1, 4, 3, 5, 2, 6, 9, 7, 8', 'No: after 3 it must return to 4 and try 5 before reaching 2', 'A, D, C, B', 'A \u2192 B \u2192 C \u2192 D (3 edges)'],
    dijkstra: ['C, at distance 1', '11, through G', '3, along A \u2192 D \u2192 E \u2192 B', 'Nothing: only the order added to the known set differs'],
    negative: ['X, at 8, because 8 < 11', '8, but the true shortest distance is 6', 'Yes: no weight is negative, so settling X at 8 is safe', 'Yes, here: the negative edge is not hidden behind a settled vertex']
  };
  Object.keys(expected).forEach((id) => expected[id].forEach((text, i) => assert.equal(label(by[id], i + 1), text, id + '-' + (i + 1))));
  // every option text is distinct within its challenge, and each challenge has its own prompt
  const prompts = defs.flatMap((d) => d.challenges.map((c) => c.prompt));
  assert.equal(new Set(prompts).size, prompts.length);
  defs.forEach((d) => d.challenges.forEach((c) => assert.equal(new Set(c.options.map((o) => o[1])).size, c.options.length)));
});

test('lab challenge facts: slide 12 order and the tie rule', () => {
  assert.equal(G.isDfsOrder(g('0-1; 1-4; 1-2; 4-3; 4-5; 2-5; 5-6; 5-8; 6-9; 6-7'), '0', '0 1 4 3 2 5 8 6 7 9'.split(' ')), false);
  assert.equal(G.dijkstra(g(EX2, W), 'A', { tie: 'last' }).dist.B, 3);
});
