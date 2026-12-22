/* APDR 15a: order-statistic, range, k-d search and persistence experiments. Every result is computed by ch15a-physics.js. */
(function () {
  'use strict';
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  var P = window.APDR15A, Lab = window.Lab;
  if (!P || !Lab) return;

  function integer(text, what) {
    var t = String(text).trim();
    if (!/^-?\d+$/.test(t)) throw new Error(what + ' must be a whole number.');
    return Number(t);
  }
  function integers(text, min, max, what) {
    var a = String(text).split(',').map(function (x) { return x.trim(); });
    if (a.length < min || a.length > max || a.some(function (x) { return !/^-?\d+$/.test(x); })) throw new Error(what + ': enter ' + min + ' to ' + max + ' comma-separated whole numbers.');
    return a.map(Number);
  }
  function pt(p) { return '(' + p.join(', ') + ')'; }
  function seg(n) { return '[' + n.lo + ', ' + n.hi + ']'; }
  function sorted(a) { return a.slice().sort(function (x, y) { return x - y; }); }

  /* Text on a canvas stage, wrapped to its width. */
  function draw(canvas, title, lines) {
    if (!canvas || !canvas.getContext) return;
    var d = window.devicePixelRatio || 1, w = canvas.clientWidth || 420, st = getComputedStyle(document.body);
    function token(name, fallback) { return (st.getPropertyValue(name) || '').trim() || fallback; }
    var ink = token('--ink', '#182535'), muted = token('--muted', '#536579'), paper = token('--paper', '#ffffff'), mark = token('--fau-mark', '#04316A');
    var font = '14px system-ui, sans-serif', c = canvas.getContext('2d'), rows = [];
    canvas.width = w * d;
    c.setTransform(d, 0, 0, d, 0, 0);
    c.font = font;
    lines.forEach(function (line, i) {
      var words = String(line).split(' '), cur = '';
      words.forEach(function (word) {
        var trial = cur ? cur + ' ' + word : word;
        if (cur && c.measureText(trial).width > w - 44) { rows.push({ text: cur, lead: i === 0 }); cur = '   ' + word; } else cur = trial;
      });
      rows.push({ text: cur, lead: i === 0 });
    });
    var h = Math.max(336, 64 + rows.length * 24 + 24);
    canvas.height = h * d;
    canvas.style.height = h + 'px';
    c.setTransform(d, 0, 0, d, 0, 0);
    c.fillStyle = paper; c.fillRect(0, 0, w, h);
    c.fillStyle = mark; c.font = '600 15px system-ui, sans-serif'; c.fillText(title, 18, 30);
    c.font = font;
    rows.forEach(function (r, i) { c.fillStyle = r.lead ? ink : muted; c.fillText(r.text, 18, 64 + i * 24); });
    canvas.setAttribute('aria-label', title + '. ' + lines.join('. '));
  }

  /* One experiment: four fixed challenges (answers computed from the physics module) and a live sandbox. */
  function place(correct, wrong, pos) { var o = wrong.slice(); o.splice(pos, 0, correct); return o; }

  var KD_POINTS = [[2, 3], [5, 4], [9, 6], [4, 7], [8, 1], [7, 2]];
  var SPECS = {
    order: {
      ref: '1.1', title: 'Order statistics',
      rows: [
        (function () { var v = [8, 2, 5, 1, 9, 3], t = P.tree(v), a = String(P.select(t, 4)); return { short: 'Select rank 4', answer: a, options: place(a, ['1', '3'], 2),
          prompt: 'The keys 8, 2, 5, 1, 9, 3 are stored in a size-augmented tree. What does select(4), the 4th smallest, return?',
          lines: ['keys: ' + v.join(', '), 'sorted: ' + sorted(v).join(', '), 'select(4) = ' + a],
          why: 'Sorted, the keys are ' + sorted(v).join(', ') + ', so the 4th smallest is ' + a + '. At the root the left size decides the branch; the 4th key in the typed order (1) or the 4th largest (3) are the usual slips.' }; })(),
        (function () { var v = [7, 2, 9, 4, 1], t = P.tree(v), a = String(P.rank(t, 4)); return { short: 'Rank of 4', answer: a, options: place(a, ['2', '4'], 1),
          prompt: 'The keys 7, 2, 9, 4, 1 are stored in a size-augmented tree. The lecture’s rank(4) counts keys at most 4. What is it?',
          lines: ['keys: ' + v.join(', '), 'sorted: ' + sorted(v).join(', '), 'rank(4) = ' + a],
          why: 'The keys that are at most 4 are 1, 2 and 4, so rank(4) = ' + a + '. The slide counts the equal key too (≤), so 2 would leave out the 4 itself.' }; })(),
        (function () { var v = [10, 15, 4, 2, 7], t = P.tree(v), a = String(P.select(t, 2)); return { short: 'Second smallest', answer: a, options: place(a, ['10', '15'], 0),
          prompt: 'The keys 10, 15, 4, 2, 7 are stored in a size-augmented tree. What does select(2) return?',
          lines: ['keys: ' + v.join(', '), 'sorted: ' + sorted(v).join(', '), 'select(2) = ' + a],
          why: 'Sorted, the keys are ' + sorted(v).join(', ') + ', so the 2nd smallest is ' + a + '. The 2nd typed key (15) and the 2nd largest (10) are not the 2nd smallest.' }; })(),
        (function () { var v = [6, 3, 8, 1, 5], t = P.tree(v), a = String(P.rank(t, 8)); return { short: 'Rank of the maximum', answer: a, options: place(a, ['3', '4'], 2),
          prompt: 'The keys 6, 3, 8, 1, 5 are stored in a size-augmented tree. What is rank(8), the number of keys at most 8?',
          lines: ['keys: ' + v.join(', '), 'sorted: ' + sorted(v).join(', '), 'rank(8) = ' + a],
          why: '8 is the largest of the five keys, so every key is at most 8 and rank(8) = ' + a + '. That equals the stored size of the root, the left size plus the right size plus 1.' }; })()
      ]
    },
    range: {
      ref: '1.4', title: 'Range queries',
      rows: [
        (function () { var v = [1, 3, 5, 7, 9, 11], a = String(P.rangeMin(v, 1, 4)); return { short: 'Range minimum', answer: a, options: place(a, ['1', '5'], 1),
          prompt: 'What is the minimum on inclusive indices [1, 4] of the array [1, 3, 5, 7, 9, 11]?',
          lines: ['array: [' + v.join(', ') + ']', 'covered nodes: ' + P.cover(v, 1, 4).map(function (n) { return seg(n) + ' min ' + n.min; }).join(', '), 'minimum on [1, 4] = ' + a],
          why: 'Indices 1 to 4 hold 3, 5, 7 and 9, so the minimum is ' + a + '. The global minimum 1 sits at index 0, outside the query.' }; })(),
        (function () { var v = [1, 3, 5, 7, 9, 11], b = P.rangeAdd(v, 1, 3, 10), a = String(b[2]); return { short: 'Range add', answer: a, options: place(a, ['5', '17'], 2),
          prompt: 'Add 10 to indices [1, 3] of [1, 3, 5, 7, 9, 11]. What is the new value at index 2?',
          lines: ['before: [' + v.join(', ') + ']', 'after adding 10 to [1, 3]: [' + b.join(', ') + ']', 'index 2 = ' + a],
          why: 'Index 2 lies inside [1, 3], so 5 becomes ' + a + ': the array is [' + b.join(', ') + ']. A value of 5 would ignore the update; 17 is index 3.' }; })(),
        (function () { var v = [1, 2, 3, 4, 5], f = P.fenwick(v), a = String(f.prefix(2)); return { short: 'Fenwick prefix', answer: a, options: place(a, ['3', '5'], 0),
          prompt: 'A Fenwick tree is built on [1, 2, 3, 4, 5]. What does the prefix sum through index 2 return?',
          lines: ['array: [' + v.join(', ') + ']', 'one-based table: ' + f.table.join(', '), 'prefix(2) = ' + a],
          why: 'The prefix through index 2 adds 1, 2 and 3, so it is ' + a + ' (the table jumps from i = 3 to i = 2 and adds 3 + 3). Index 2 is included, so 3 alone is the element, not the prefix.' }; })(),
        (function () { var v = [1, 2, 3, 4, 5], f = P.fenwick(v), a = String(f.range(1, 3)); return { short: 'Fenwick interval', answer: a, options: place(a, ['10', '6'], 2),
          prompt: 'On the same Fenwick tree of [1, 2, 3, 4, 5], what sum is returned for the inclusive indices [1, 3]?',
          lines: ['array: [' + v.join(', ') + ']', 'prefix(3) = ' + f.prefix(3) + ', prefix(0) = ' + f.prefix(0), 'interval sum [1, 3] = ' + a],
          why: 'The interval sum is prefix(3) − prefix(0) = ' + f.prefix(3) + ' − ' + f.prefix(0) + ' = ' + a + ', which is 2 + 3 + 4. The value 10 is prefix(3) without subtracting the part before index 1.' }; })()
      ]
    },
    spatial: {
      ref: '1.5', title: 'Spatial pruning',
      rows: [
        (function () { var r = P.nearest(P.kd(KD_POINTS), [9, 2]), a = pt(r.point); return { short: 'Nearest point', answer: a, options: place(a, ['(7, 2)', '(9, 6)'], 2),
          prompt: 'Which of the points (2, 3), (5, 4), (9, 6), (4, 7), (8, 1), (7, 2) is nearest to the query (9, 2)?',
          lines: ['query (9, 2)', 'nearest ' + a + ', squared distance ' + r.distanceSquared, 'inspected: ' + r.visited.map(pt).join(' ')],
          why: 'The squared distances are 2 for (8, 1), 4 for (7, 2) and 16 for (9, 6), so the nearest is ' + a + ' with squared distance ' + r.distanceSquared + '. (9, 6) shares the query’s x but is far in y.' }; })(),
        (function () { var r = P.nearest(P.kd(KD_POINTS), [9, 2]), a = String(r.visited.length); return { short: 'Points inspected', answer: a, options: place(a, ['6', '5'], 1),
          prompt: 'The k-d tree for (2, 3), (5, 4), (9, 6), (4, 7), (8, 1), (7, 2) is built by median splits, x then y. A nearest-neighbor search for (9, 2) skips a far side when its splitting plane is not closer than the best point so far. How many of the six points does it inspect?',
          lines: ['query (9, 2)', 'inspected in order: ' + r.visited.map(pt).join(' '), 'skipped far-side points: ' + r.skipped],
          why: 'The search inspects ' + r.visited.map(pt).join(', ') + '. At the root (7, 2) the plane distance is 2, so its square, 4, is not less than the best squared distance 2, and the whole left subtree of ' + r.skipped + ' points is skipped.' }; })(),
        (function () { var pts = [[0, 0], [4, 1], [2, 5], [6, 4]], r = P.nearest(P.kd(pts), [5, 3]), a = pt(r.point); return { short: 'Nearest of four', answer: a, options: place(a, ['(4, 1)', '(2, 5)'], 0),
          prompt: 'Which of the points (0, 0), (4, 1), (2, 5), (6, 4) is nearest to the query (5, 3)?',
          lines: ['query (5, 3)', 'nearest ' + a + ', squared distance ' + r.distanceSquared, 'inspected: ' + r.visited.map(pt).join(' ')],
          why: 'The squared distances are 2 for (6, 4), 5 for (4, 1) and 13 for (2, 5), so the nearest is ' + a + '. Pruning never changes the answer, only how many points are inspected.' }; })(),
        (function () { var pts = [[1, 1], [3, 2], [5, 5], [8, 3]], r = P.nearest(P.kd(pts), [4, 3]), a = pt(r.point); return { short: 'Nearest of four, again', answer: a, options: place(a, ['(5, 5)', '(8, 3)'], 1),
          prompt: 'Which of the points (1, 1), (3, 2), (5, 5), (8, 3) is nearest to the query (4, 3)?',
          lines: ['query (4, 3)', 'nearest ' + a + ', squared distance ' + r.distanceSquared, 'inspected: ' + r.visited.map(pt).join(' ')],
          why: 'The squared distances are 2 for (3, 2), 5 for (5, 5) and 16 for (8, 3), so the nearest is ' + a + '. The point farthest along x does not matter once a closer one is found.' }; })()
      ]
    },
    versions: {
      ref: '1.6', title: 'Persistent versions',
      rows: [
        (function () { var p = P.persistent([10, 5, 15, 3]), a = p.contains(0, 5) ? 'Yes' : 'No'; return { short: 'Before the insert', answer: a, options: place(a, ['Yes'], 1),
          prompt: 'Keys 10, 5, 15, 3 are inserted in turn as versions 0, 1, 2, 3. Does version 0 contain 5?',
          lines: ['version 0 holds: ' + p.inorder(0).join(', '), 'contains 5: ' + a.toLowerCase()],
          why: 'Version 0 was made by inserting only 10, so it holds ' + p.inorder(0).join(', ') + ' and not 5. Later inserts never touch an older root.' }; })(),
        (function () { var p = P.persistent([10, 5, 15, 3]), a = p.contains(1, 5) ? 'Yes' : 'No'; return { short: 'After the insert', answer: a, options: place(a, ['No'], 0),
          prompt: 'Keys 10, 5, 15, 3 are inserted in turn as versions 0, 1, 2, 3. Does version 1 contain 5?',
          lines: ['version 1 holds: ' + p.inorder(1).join(', '), 'contains 5: ' + a.toLowerCase()],
          why: 'Version 1 was made by inserting 10 and then 5, so it holds ' + p.inorder(1).join(', ') + ' and 5 is present.' }; })(),
        (function () { var p = P.persistent([10, 5, 15, 3]), a = String(p.created[3]); return { short: 'New nodes', answer: a, options: place(a, ['1', '4'], 1),
          prompt: 'Versions 0, 1 and 2 hold the keys 10, 5, 15. Inserting 3 makes version 3 by path copying. How many new nodes does that insert create?',
          lines: ['version 2 holds: ' + p.inorder(2).join(', '), 'version 3 holds: ' + p.inorder(3).join(', '), 'new nodes in version 3: ' + a],
          why: 'The insert copies the root 10 and the node 5 on its search path and adds the new node 3, so ' + a + ' new nodes; the node 15 is shared with version 2. Copying the whole tree (4) or only the leaf (1) are the two slips.' }; })(),
        (function () { var p = P.persistent([10, 5, 15, 3]), a = p.contains(1, 15) ? 'Yes' : 'No'; return { short: 'A later key', answer: a, options: place(a, ['Yes'], 1),
          prompt: 'Keys 10, 5, 15, 3 are inserted in turn as versions 0, 1, 2, 3. Does version 1 contain 15?',
          lines: ['version 1 holds: ' + p.inorder(1).join(', '), 'latest version holds: ' + p.inorder(3).join(', '), 'version 1 contains 15: ' + a.toLowerCase()],
          why: '15 was inserted as version 2, after version 1, so version 1 does not contain it even though the latest version does.' }; })()
      ]
    }
  };

  /* Sandboxes: read the typed values, compute with the physics module, draw lines or show what is wrong. */
  var SANDBOX = {
    order: function (f) {
      var vals = integers(f.values.value, 1, 31, 'Keys'), k = integer(f.k.value, 'The rank'), x = integer(f.x.value, 'The value');
      if (k < 1 || k > vals.length) throw new Error('The rank must be from 1 to ' + vals.length + '.');
      var t = P.tree(vals);
      return ['keys: ' + vals.join(', '), 'sorted order: ' + sorted(vals).join(', '), 'stored size at the root: ' + t.size + ' (left ' + (t.left ? t.left.size : 0) + ' + right ' + (t.right ? t.right.size : 0) + ' + 1)', 'select(' + k + ') = ' + P.select(t, k), 'rank(' + x + ') = ' + P.rank(t, x) + ' keys at most ' + x];
    },
    range: function (f) {
      var a = integers(f.values.value, 1, 30, 'The array'), l = integer(f.l.value, 'The left index'), r = integer(f.r.value, 'The right index'), d = integer(f.delta.value, 'The range add');
      if (l < 0 || r < l || r >= a.length) throw new Error('Use indices with 0 ≤ left ≤ right ≤ ' + (a.length - 1) + '.');
      var b = P.rangeAdd(a, l, r, d), fen = P.fenwick(a);
      return ['array: [' + a.join(', ') + ']', 'covered nodes for [' + l + ', ' + r + ']: ' + P.cover(a, l, r).map(function (n) { return seg(n) + ' min ' + n.min; }).join(', '), 'range minimum = ' + P.rangeMin(a, l, r),
        'after adding ' + d + ': [' + b.join(', ') + ']', 'new range minimum = ' + P.rangeMin(b, l, r),
        'Fenwick table: ' + fen.table.join(', '), 'prefix(' + r + ') = ' + fen.prefix(r) + ', interval sum [' + l + ', ' + r + '] = ' + fen.range(l, r)];
    },
    spatial: function (f) {
      var raw = f.points.value.split(';'), pts = raw.map(function (s) { var p = integers(s, 2, 2, 'Each point'); return p; }), q = integers(f.query.value, 2, 2, 'The query point');
      if (pts.length > 50) throw new Error('Enter at most 50 points.');
      var r = P.nearest(P.kd(pts), q);
      return ['points: ' + pts.map(pt).join(' '), 'query: ' + pt(q), 'nearest: ' + pt(r.point) + ', squared distance ' + r.distanceSquared, 'inspected ' + r.visited.length + ' of ' + pts.length + ' points: ' + r.visited.map(pt).join(' '), 'points skipped by the far-side test: ' + r.skipped];
    },
    versions: function (f) {
      var vals = integers(f.values.value, 1, 20, 'The insertions'), v = integer(f.version.value, 'The version'), key = integer(f.key.value, 'The key');
      if (v < 0 || v >= vals.length) throw new Error('Use a version from 0 to ' + (vals.length - 1) + '.');
      var p = P.persistent(vals), last = vals.length - 1;
      return ['insert sequence: ' + vals.join(', '), 'version ' + v + ' holds: ' + p.inorder(v).join(', ') + ' (height ' + p.height(v) + ')', 'version ' + v + ' contains ' + key + ': ' + (p.contains(v, key) ? 'yes' : 'no'),
        'new nodes created by insert ' + v + ': ' + p.created[v], 'latest version ' + last + ' holds: ' + p.inorder(last).join(', ')];
    }
  };

  function mount(id) {
    var section = document.querySelector('[data-experiment="' + id + '"]');
    if (!section) return;
    var spec = SPECS[id], form = section.querySelector('form'), canvas = section.querySelector('canvas'), msg = section.querySelector('[data-own-msg]'), fields = {};
    form.querySelectorAll('[data-own]').forEach(function (x) { fields[x.getAttribute('data-own')] = x; });
    function live() {
      try {
        draw(canvas, 'Lecture 15a · ' + spec.title, SANDBOX[id](fields));
        msg.textContent = 'Computed from the values you typed.';
      } catch (e) {
        msg.textContent = e.message;
        draw(canvas, 'Lecture 15a · ' + spec.title, ['Correct the typed input to see a result.', e.message]);
      }
    }
    var challenges = spec.rows.map(function (row, i) {
      function show(choice) { draw(canvas, 'Lecture 15a · ' + spec.title, [row.prompt, choice ? 'Your prediction: ' + choice : 'Choose an answer and a confidence on the card, then Reveal.']); }
      return {
        id: id + '-' + (i + 1), short: row.short, ref: spec.ref, prompt: row.prompt,
        options: row.options.map(function (x) { return [x, x]; }), answer: row.answer,
        stage: function () { show(''); }, preview: function (choice) { show(choice); },
        reveal: function (choice) { draw(canvas, 'Lecture 15a · ' + spec.title, row.lines.concat(['Your prediction: ' + choice])); return Promise.resolve(); },
        why: '<p>' + row.why + '</p>'
      };
    });
    Lab.experiment({
      id: id, title: section.querySelector('h2').textContent, card: section.querySelector('.challenge'), challenges: challenges,
      setup: function (c) { c.stage(); }, sandbox: live,
      lock: function (on) { form.querySelectorAll('input, select, button').forEach(function (el) { el.disabled = on; }); }
    });
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    form.addEventListener('keydown', function (e) { if (e.key === 'Enter') e.preventDefault(); });
    ['input', 'change'].forEach(function (name) {
      form.addEventListener(name, function () { if (!section.querySelector('.challenge .ch-go')) live(); });
    });
  }
  Object.keys(SPECS).forEach(mount);
}());
