const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const P = require('../js/apdr/ch16-physics.js');

test('phases: edit, add, edit, commit records the added version (guide practice 6, lab phases-1)', () => {
  const m = P.phases('edit, add, edit, commit');
  assert.deepEqual([m.w, m.i, m.h, m.r], [2, 1, 1, 0]);
  assert.deepEqual(m.status, ['Changes not staged for commit']);
  assert.equal(m.ahead, 1);
});
test('phases: a commit with nothing staged fails; push with nothing new says up to date', () => {
  const m = P.phases('edit, commit, push');
  assert.match(m.steps[1].note, /fails/);
  assert.equal(m.h, 0);
  assert.equal(m.steps[2].note, 'Everything up-to-date');
});
test('phases: reset unstages but keeps the edit; push sends the commit (exam A)', () => {
  const r = P.phases('edit, add, reset');
  assert.deepEqual([r.w, r.i, r.h], [1, 0, 0]);
  assert.deepEqual(r.status, ['Changes not staged for commit']);
  const p = P.phases('edit, add, commit, push');
  assert.deepEqual([p.h, p.r, p.ahead], [1, 1, 0]);
  assert.deepEqual(p.status, ['nothing to commit, working tree clean']);
});
test('phases: staged and unstaged changes can both be listed', () => {
  assert.deepEqual(P.phases('edit, add, edit').status, ['Changes to be committed', 'Changes not staged for commit']);
});
test('phases: bad input is rejected', () => {
  for (const bad of ['', '   ', 'edit, rm', 'commit -a', 'edit, '.repeat(13)]) assert.throws(() => P.phases(bad), bad.trim() ? undefined : /at least one/);
});

test('branches: the lecture sequence ends in a merge commit with parents E and D (guide worked example, practice 10 and 22)', () => {
  const m = P.branches('branch feature, checkout feature, commit, checkout main, commit, merge feature');
  assert.deepEqual(m.tips, { main: 'M', feature: 'D' });
  assert.equal(m.head, 'main');
  assert.deepEqual(m.commits.find((c) => c.id === 'M').parents, ['E', 'D']);
  assert.deepEqual(m.commits.find((c) => c.id === 'E').parents, ['C']);
  assert.deepEqual(m.commits.find((c) => c.id === 'D').parents, ['C']);
});
test('branches: fast-forward, already up to date and a branch that does not move HEAD (practice 5 and 14)', () => {
  const ff = P.branches('branch feature, checkout feature, commit, checkout main, merge feature');
  assert.match(ff.steps[4].note, /^fast-forward/);
  assert.deepEqual(ff.tips, { main: 'D', feature: 'D' });
  assert.equal(ff.commits.length, 4);
  const up = P.branches('branch feature, commit, merge feature');
  assert.match(up.steps[2].note, /^Already up to date/);
  assert.deepEqual(up.tips, { main: 'D', feature: 'C' });
  const nb = P.branches('branch feature, checkout feature');
  assert.equal(nb.head, 'feature');
  assert.deepEqual(nb.tips, { main: 'C', feature: 'C' });
});
test('branches: a second merge is named M2, and commit letters skip M', () => {
  const m = P.branches('branch a, branch b, checkout a, commit, checkout b, commit, merge a, commit, commit, commit, commit, commit, commit, commit');
  assert.ok(m.commits.some((c) => c.id === 'M'));
  assert.ok(!m.commits.some((c) => c.id !== 'M' && /^M/.test(c.id) && c.parents.length < 2));
});
test('branches: unknown or duplicate branches and unknown commands are rejected', () => {
  for (const bad of ['checkout nope', 'merge nope', 'branch main', 'branch Bad Name', 'rebase main', 'branch 1x', '']) assert.throws(() => P.branches(bad));
  assert.throws(() => P.branches('commit, '.repeat(15)));
});

test('remote: guide worked example (local C, remote D) and exam B', () => {
  const m = P.remote(1, 1);
  assert.equal(m.state, 'diverged');
  assert.equal(m.push, 'rejected');
  assert.equal(m.pull, 'merge commit');
  assert.deepEqual(m.mergeParents, ['L1', 'R1']);
  assert.equal(m.aheadAfterPull, 2);
  assert.equal(m.pushAfterPull, 'accepted');
});
test('remote: merge-base is B in every case and the push and pull outcomes follow ahead and behind (practice 3)', () => {
  for (let l = 0; l <= 4; l++) for (let r = 0; r <= 4; r++) {
    const m = P.remote(l, r);
    assert.equal(m.mergeBase, 'B');
    assert.equal(m.push, r ? 'rejected' : l ? 'accepted' : 'everything up-to-date');
    assert.equal(m.pull, r ? (l ? 'merge commit' : 'fast-forward') : 'already up to date');
  }
  assert.equal(P.remote(2, 0).state, 'local ahead');
  assert.equal(P.remote(0, 2).pull, 'fast-forward');
  assert.equal(P.remote(2, 1).aheadAfterPull, 3);
});
test('remote: typed commit counts reject malformed and out-of-range values', () => {
  for (const bad of ['', '-1', '1.5', '5', 'abc', ' ']) assert.throws(() => P.remote(bad, 1));
  assert.throws(() => P.remote(1, '9'));
  assert.equal(P.remote(' 2 ', '1').localCount, 2);
});

// The lab's keyed answers, read by running the real lab script against a stand-in DOM.
test('lab: every challenge answer matches its model and has one correct option', () => {
  const fake = () => new Proxy(function () {}, { get: (t, p) => (p === Symbol.toPrimitive ? () => '' : p === 'forEach' ? () => {} : p === 'length' ? 0 : fake()), apply: () => fake(), construct: () => fake(), set: () => true });
  const defs = [];
  const document = new Proxy(fake(), { get: (t, p) => (p === 'querySelector' ? (sel) => (sel.includes('data-experiment=') ? fake() : null) : t[p]) });
  const ctx = { document, getComputedStyle: fake(), console, APDR16: P, Lab: { experiment: (d) => defs.push(d) } };
  ctx.window = ctx;
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/apdr/ch16-lab.js'), 'utf8'), vm.createContext(ctx));
  const want = { phases: ['added', 'fails', 'old', 'work'], branches: ['main', 'merge', 'ff', 'already'], remote: ['rejected', 'ff', 'accepted', '3'] };
  assert.deepEqual(defs.map((d) => d.id), ['phases', 'branches', 'remote']);
  for (const d of defs) {
    assert.equal(d.challenges.length, 4);
    assert.deepEqual(Array.from(d.challenges.map((c) => c.answer)), want[d.id]);
    for (const c of d.challenges) assert.equal(c.options.filter((o) => o[0] === c.answer).length, 1);
  }
});
