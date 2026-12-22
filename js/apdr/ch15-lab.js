/* APDR 15: live tree measurements, BST paths and AVL insertion cases. */
(function () {
  'use strict';
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  var P = window.APDR15;
  if (!P || !window.Lab) return;
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]); }); }
  function nums(text, min, max) {
    var raw = text.trim(), a = raw.split(',').map(function (x) { return x.trim(); });
    if (!raw || a.length < min || a.length > max || a.some(function (x) { return !/^-?\d+$/.test(x); })) throw new Error('Enter ' + min + '–' + max + ' comma-separated integer values.');
    var out = a.map(Number);
    if (new Set(out).size !== out.length) throw new Error('Use distinct values.');
    return out;
  }
  function draw(canvas, lines, prediction) {
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d'); if (!ctx) return;
    var w = canvas.width = Math.max(320, canvas.clientWidth || 600), h = canvas.height = Math.max(240, canvas.clientHeight || 336);
    var css = getComputedStyle(document.body); ctx.fillStyle = css.getPropertyValue('--paper').trim() || '#fff'; ctx.fillRect(0, 0, w, h);
    var step = Math.min(28, Math.max(17, (h - 54) / Math.max(lines.length, 1))), size = Math.max(11, Math.min(15, Math.floor(step * .58)));
    ctx.fillStyle = css.getPropertyValue('--ink').trim() || '#10243d'; ctx.font = '600 ' + size + 'px ui-monospace, monospace';
    lines.forEach(function (line, i) { ctx.fillText(line, 16, 25 + size + i * step, w - 32); });
    if (prediction) { ctx.fillStyle = css.getPropertyValue('--course').trim() || '#00529b'; ctx.fillText('Prediction: ' + prediction, 16, h - 48, w - 32); }
  }
  var specs = {
    structure: { ref: '15.1', rule: 'Height counts the edges on the longest path from the root to a leaf, so a one-node tree has height 0 and the empty tree −1; a leaf is a node with no children.', rows: [
      { short: 'Edge height', tree: '4, 2, 6, 1, 3', prompt: 'For the tree [4, 2, 6, 1, 3], what is the edge height?', options: ['2', '3', '4'], answer: '2', result: function (t) { return 'height = ' + P.height(t) + ' edges; nodes = ' + P.count(t) + '; leaves = ' + P.leaves(t); } },
      { short: 'Node count', tree: '7, 3, 9, 1, 5', prompt: 'How many nodes are in [7, 3, 9, 1, 5]?', options: ['5', '4', '6'], answer: '5', result: function (t) { return 'nodes = ' + P.count(t) + '; height = ' + P.height(t); } },
      { short: 'Empty-tree height', tree: 'null', prompt: 'Under the lecture convention, what height is assigned to the empty tree?', options: ['−1', '0', '1'], answer: '−1', result: function () { return 'empty tree height = −1 (the slide also notes N/A); node count = 0'; } },
      { short: 'Leaf count', tree: '8, 4, 10, 2, 6', prompt: 'How many leaves (nodes with no children) are in [8, 4, 10, 2, 6]?', options: ['3', '2', '5'], answer: '3', result: function (t) { return 'leaves = ' + P.leaves(t) + '; nodes = ' + P.count(t) + '; height = ' + P.height(t); } }
    ]},
    bst: { ref: '15.2', rule: 'At each node the search goes left for a smaller key and right for a larger one, so it follows a single path and stops at an equal key or an empty child.', rows: [
      { short: 'Found path', values: [9,3,10,1,5,14], key: 5, prompt: 'Insert 9, 3, 10, 1, 5, 14 as a BST. Which keys are visited searching for 5?', options: ['9 → 3 → 5', '9 → 10 → 14', '3 → 1 → 5'], answer: '9 → 3 → 5' },
      { short: 'Missing path', values: [9,3,10,1,5,14], key: 6, prompt: 'In the BST built from 9, 3, 10, 1, 5, 14, which keys are visited searching for 6?', options: ['9 → 3 → 5', '9 → 10', '9 → 3 → 1'], answer: '9 → 3 → 5' },
      { short: 'Right path', values: [6,2,9,1,4,8,12], key: 8, prompt: 'In the BST built from 6, 2, 9, 1, 4, 8, 12, which path finds 8?', options: ['6 → 9 → 8', '6 → 2 → 4', '9 → 8'], answer: '6 → 9 → 8' },
      { short: 'Recursive bounds', values: [9,3,10,1,5,14], key: 12, prompt: 'Insert 9, 3, 10, 1, 5, 14. Which path searches for 12?', options: ['9 → 10 → 14', '9 → 3 → 5', '9 → 10'], answer: '9 → 10 → 14' }
    ]},
    height: { ref: '15.3', rule: 'A search visits one node per level, so the path has at most height + 1 keys: a balanced tree keeps it short, while keys inserted in increasing order form a chain of height n − 1.', rows: [
      { short: 'Balanced height', values: [8,4,12,2,6,10,14], key: 14, prompt: 'Insert 8, 4, 12, 2, 6, 10, 14. What is the height?', options: ['2', '3', '6'], answer: '2' },
      { short: 'Degenerate height', values: [1,2,3,4,5], key: 5, prompt: 'Insert 1, 2, 3, 4, 5 into an ordinary BST. What is its height?', options: ['4', '2', '5'], answer: '4' },
      { short: 'Root match', values: [9,3,10,1,5], key: 9, prompt: 'In the BST built from 9, 3, 10, 1, 5, how many keys are visited when searching for the root key 9?', options: ['1', '2', '5'], answer: '1' },
      { short: 'One-sided path', values: [1,2,3,4,5,6], key: 6, prompt: 'In the increasing-insertion BST 1, 2, 3, 4, 5, 6, how many keys are visited searching for 6?', options: ['6', '3', '1'], answer: '6' }
    ]},
    rotations: { ref: '15.4', rule: 'Insertion below the right child of the right child (or left of left) needs one rotation; a kink needs two: for a right-left kink rotate the bottom right, then the whole subtree left, and mirror that for left-right.', rows: [
      { short: 'Left rotation', values: [1,2,3], prompt: 'Insert 1, then 2, then 3. Which rotation case repairs the imbalance?', options: ['Left rotation', 'Right rotation', 'Right-left rotation'], answer: 'Left rotation' },
      { short: 'Right rotation', values: [3,2,1], prompt: 'Insert 3, then 2, then 1. Which rotation case repairs the imbalance?', options: ['Right rotation', 'Left rotation', 'Left-right rotation'], answer: 'Right rotation' },
      { short: 'Right-left kink', values: [1,5,3], prompt: 'Insert 1, then 5, then 3. Which two-rotation case repairs the kink?', options: ['Right-left rotation', 'Left-right rotation', 'Left rotation'], answer: 'Right-left rotation' },
      { short: 'Left-right kink', values: [5,1,3], prompt: 'Insert 5, then 1, then 3. Which two-rotation case repairs the kink?', options: ['Left-right rotation', 'Right-left rotation', 'Right rotation'], answer: 'Left-right rotation' }
    ]}
  };
  function ownResult(id, inputs, section, canvas) {
    var msg = section.querySelector('[data-own-msg]');
    try {
      var out;
      if (id === 'structure') {
        var tree = P.parseLevel(inputs.tree.value);
        out = ['level-order input: ' + inputs.tree.value, 'height = ' + P.height(tree) + ' edges · nodes = ' + P.count(tree) + ' · leaves = ' + P.leaves(tree)];
      } else {
        var values = nums(inputs.values.value, 1, id === 'rotations' ? 3 : 15), tree2 = P.bst(values);
        if (id === 'rotations') {
          if (values.length !== 3) throw new Error('Enter exactly three keys for a rotation case.');
          out = ['insertion order: ' + values.join(', '), 'BST height before repair = ' + P.height(tree2), 'case = ' + P.rotationCase(tree2, values[2])];
        } else {
          var kr = inputs.key.value.trim(); if (!/^-?\d+$/.test(kr)) throw new Error('Enter an integer search key.');
          var found = P.search(tree2, Number(kr));
          out = ['insertion order: ' + values.join(', '), 'height = ' + P.height(tree2) + ' edges · nodes = ' + P.count(tree2), 'search ' + kr + ': ' + (found.path.length ? found.path.join(' → ') : 'empty tree') + (found.found ? ' · found' : ' · not found'), 'visited keys = ' + found.path.length];
        }
      }
      msg.textContent = 'Live result computed from your current input.'; draw(canvas, out, '');
    } catch (e) { msg.textContent = e.message; draw(canvas, ['Correct the typed input to calculate a result.'], ''); }
  }
  function mount(id) {
    var section = document.querySelector('[data-experiment="' + id + '"]'); if (!section) return;
    var spec = specs[id], form = section.querySelector('form'), canvas = section.querySelector('canvas'), inputs = {};
    form.querySelectorAll('[data-own]').forEach(function (x) { inputs[x.getAttribute('data-own')] = x; });
    function calc() { ownResult(id, inputs, section, canvas); }
    function make(row, index) {
      var opts = row.options.map(function (x) { return [x, x]; }), shift = index % opts.length; opts = opts.slice(shift).concat(opts.slice(0, shift));
      var source = id === 'structure' ? row.tree : row.values.join(', ');
      function result() {
        if (id === 'structure') return row.result(P.parseLevel(row.tree));
        var t = P.bst(row.values);
        if (id === 'bst') { var s = P.search(t, row.key); return 'path = ' + s.path.join(' → ') + (s.found ? ' · found' : ' · not found') + '; height = ' + P.height(t) + ' edges'; }
        if (id === 'height') { var hs = P.height(t), sr = P.search(t, row.key); return 'height = ' + hs + ' edges; search path = ' + sr.path.join(' → ') + '; visited = ' + sr.path.length; }
        return 'inserted ' + row.values.join(' → ') + '; ' + P.rotationCase(t, row.values[2]);
      }
      return { id: id + '-' + (index + 1), short: row.short, ref: spec.ref, prompt: row.prompt,
        options: opts, answer: row.answer, why: '<p>' + esc(result()) + ' ' + esc(spec.rule) + '</p>',
        stage: function () { draw(canvas, ['Input: ' + source, 'Make your prediction on the card.'], ''); },
        preview: function (choice) { draw(canvas, ['Input: ' + source], choice); },
        reveal: function () { draw(canvas, ['Input: ' + source, result()], ''); return Promise.resolve(); }
      };
    }
    Lab.experiment({ id: id, title: section.querySelector('h2').textContent, card: section.querySelector('.challenge'), challenges: spec.rows.map(make), setup: function (c) { c.stage(); }, sandbox: calc,
      lock: function (on) { form.querySelectorAll('input, select, button').forEach(function (e) { e.disabled = on; }); } });
    form.addEventListener('submit', function (event) { event.preventDefault(); });
    ['input', 'change'].forEach(function (ev) { form.addEventListener(ev, function () { if (!section.querySelector('.challenge .ch-go')) calc(); }); });
  }
  Object.keys(specs).forEach(mount);
}());
