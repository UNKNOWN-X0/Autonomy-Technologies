/* APDR 18 lab: dictionary scans, modulo buckets, chaining, load factor and resizing, and string hashes, all computed from the input. */
(function () {
  'use strict';
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  var P = window.APDR18;
  if (!P || !window.Lab) return;
  var pl = P.plural, join = P.list;
  var LETTERS = 'abcd';

  /* ---------- what each experiment reports for a given input ---------- */
  function keysLine(keys) { return keys.join(', '); }
  function listName(kind) { return kind === 'array' ? 'ArrayMap' : 'LinkedMap'; }

  function report(id, d) {
    var inp = { lines: [], row: null }, res = { lines: [], rowAfter: null, table: null, marks: { compare: [], found: null, moved: [] } };
    if (id === 'scan') {
      var r = P.listOp(d.kind, d.op, d.keys, d.target), head = d.op + ' ' + d.target + ': ' + pl(r.comparisons, 'comparison'), tail;
      inp.lines = [listName(d.kind) + ' with ' + pl(d.keys.length, 'pair') + (d.kind === 'linked' ? ', front first' : ''), 'operation: ' + d.op + '(' + d.target + ')'];
      inp.row = d.keys;
      if (r.action === 'found') tail = ', found at position ' + (r.position + 1);
      else if (r.action === 'miss') tail = d.op === 'remove' ? ', not found: nothing is removed' : ', not found (every pair was checked)';
      else if (r.action === 'replace') tail = ', key found: its value is replaced and the keys stay as they are';
      else if (r.action === 'append') tail = ', key not found: the new pair is added at the end';
      else if (r.action === 'front') tail = ', key not found: the new pair is added at the front';
      else if (r.action === 'swapLast') tail = ', found: the last pair (' + d.keys[d.keys.length - 1] + ') moves into its place';
      else if (r.action === 'dropLast') tail = ', found: it was the last pair, so it is dropped';
      else tail = ', found: the pair is unlinked and the others keep their order';
      res.lines = [head + tail, 'keys now: ' + (r.keys.length ? keysLine(r.keys) : '(none)') + ' (size ' + r.keys.length + ')'];
      res.rowAfter = r.keys;
      res.marks.compare = d.keys.slice(0, r.comparisons);
      res.marks.found = r.found ? d.target : null;
    } else if (id === 'mod') {
      inp.lines = ['keys: ' + keysLine(d.keys), 'capacity: ' + d.cap + (d.cap === 1 ? ' bucket' : ' buckets')];
      res.lines = d.keys.map(function (k) { return k + ' mod ' + d.cap + ' = ' + P.index(k, d.cap); });
      var gs = P.groups(d.keys.map(function (k) { return { k: k, b: P.index(k, d.cap) }; }), function (x) { return x.b; });
      if (gs.length) gs.forEach(function (g) { res.lines.push('Collision: keys ' + join(g.items.map(function (x) { return x.k; })) + ' share bucket ' + g.value); });
      else res.lines.push('No collision: every key has its own bucket');
    } else if (id === 'chain') {
      var table = P.buckets(d.keys, d.cap), look = P.lookup(table, d.target);
      inp.lines = ['keys, in the order stored: ' + keysLine(d.keys), 'capacity: ' + d.cap + (d.cap === 1 ? ' bucket' : ' buckets'), 'lookup key: ' + d.target];
      res.lines = ['n = ' + d.keys.length + ' keys, c = ' + d.cap + ' buckets, λ = ' + P.ratio(d.keys.length, d.cap) + ', longest chain ' + P.longestChain(table),
        'get ' + d.target + ': bucket ' + look.bucket + ', ' + (look.chain.length ? 'chain ' + look.chain.join(' → ') : 'empty chain') + ', ' + pl(look.comparisons, 'comparison') + ', ' + (look.found ? 'found' : 'not found (null)')];
      res.table = table;
      res.marks.compare = look.chain.slice(0, look.comparisons);
      res.marks.found = look.found ? d.target : null;
    } else if (id === 'load') {
      var rz = P.resize(d.keys, d.cap, d.thr, d.growth), t = String(d.thr);
      inp.lines = ['keys: ' + keysLine(d.keys), 'capacity: ' + d.cap + ', resize when λ reaches ' + t + ', growth × ' + d.growth];
      res.lines = ['n = ' + rz.n + ' keys, c = ' + d.cap + ' buckets, λ = n/c = ' + rz.before];
      rz.steps.forEach(function (s) { res.lines.push('λ = ' + s.load + ' ≥ ' + t + ': grow ' + s.from + ' → ' + s.to + ' buckets'); });
      res.lines.push(rz.steps.length ? 'λ = ' + rz.after + ' < ' + t + ': stop at ' + rz.capacity + ' buckets' : 'λ = ' + rz.before + ' < ' + t + ': no resize');
      if (rz.steps.length) {
        res.lines.push('Keys that change bucket: ' + (rz.moved.length ? rz.moved.map(function (m) { return m.key + ' (' + m.from + ' → ' + m.to + ')'; }).join(', ') : 'none'));
        res.lines.push('Keys that stay: ' + (rz.stayed.length ? keysLine(rz.stayed) : 'none'));
      }
      if (rz.capacity <= 24) res.table = rz.table; else res.lines.push('The table has ' + rz.capacity + ' buckets (too many to draw).');
      res.marks.moved = rz.moved.map(function (m) { return m.key; });
    } else {
      var feats = P.stringFeatures(d.words, d.cap);
      inp.lines = ['words: ' + keysLine(d.words), 'capacity: ' + d.cap + (d.cap === 1 ? ' bucket' : ' buckets')];
      res.lines = feats.map(function (f) { return f.word + ': length ' + f.length + ' (bucket ' + f.lengthBucket + '), code sum ' + f.sum + ' (bucket ' + f.sumBucket + '), prime product ≈ ' + f.lead + ' with ' + f.digits + ' digits'; });
      [['Same length', function (f) { return f.length; }], ['Same code sum', function (f) { return f.sum; }], ['Same prime product', function (f) { return f.product; }]].forEach(function (g) {
        var found = P.groups(feats, g[1]);
        res.lines.push(g[0] + ': ' + (found.length ? found.map(function (x) { return join(x.items.map(function (f) { return f.word; })) + (g[0] === 'Same prime product' ? '' : ' (' + x.value + ')'); }).join('; ') : 'none'));
      });
    }
    return { input: inp, result: res };
  }

  /* ---------- drawing ---------- */
  function color(name, fallback) { var v = getComputedStyle(document.body).getPropertyValue(name).trim(); return v || fallback; }
  function sceneText(s, guess) {
    var out = s.input.lines.slice();
    if (s.input.row) out.push('stored: ' + keysLine(s.input.row));
    if (s.result) {
      out = out.concat(s.result.lines);
      if (s.result.table) s.result.table.forEach(function (chain, i) { out.push('bucket ' + i + ': ' + (chain.length ? chain.join(' → ') : 'empty')); });
    }
    if (guess) out.push('Prediction: ' + guess);
    return out;
  }
  function draw(canvas, scene, guess, progress) {
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var w = canvas.width = Math.max(320, canvas.clientWidth || 600), h = canvas.height = Math.max(336, canvas.clientHeight || 336);
    var ink = color('--ink', '#10243d'), muted = color('--muted', '#5b6b7f'), line = color('--line', '#c3cbd6'), paper = color('--paper', '#fff'), course = color('--fau-mark', '#04316A');
    var p = progress == null ? 1 : progress, res = scene.result;
    ctx.fillStyle = paper; ctx.fillRect(0, 0, w, h);
    ctx.font = '600 13px ui-monospace, monospace'; ctx.textBaseline = 'middle';
    var y = 22, left = 16;
    function text(s, c) { ctx.fillStyle = c || ink; ctx.fillText(s, left, y, w - 2 * left); y += 21; }
    function boxes(keys, marks, shown, label) {
      if (label) text(label, muted);
      var x = left;
      keys.forEach(function (k) {
        var s = String(k), bw = Math.max(34, ctx.measureText(s).width + 16);
        if (x + bw > w - 8) { x = left; y += 30; }
        var hit = marks && marks.compare.indexOf(k) !== -1 && marks.compare.indexOf(k) < shown, ok = hit && marks.found === k;
        var moved = marks && marks.moved && marks.moved.indexOf(k) !== -1 && p >= 1;
        ctx.fillStyle = ok ? course : hit ? line : paper; ctx.fillRect(x, y - 12, bw, 24);
        ctx.strokeStyle = moved ? course : ink; ctx.lineWidth = moved ? 3 : 1.5; ctx.strokeRect(x, y - 12, bw, 24);
        ctx.fillStyle = ok ? paper : ink; ctx.fillText(s, x + 8, y, bw - 12);
        x += bw + 8;
      });
      y += 30;
    }
    scene.input.lines.forEach(function (l) { text(l); });
    if (scene.input.row) boxes(scene.input.row, res ? res.marks : null, res ? Math.ceil(p * res.marks.compare.length) : 0, 'before:');
    if (res && p >= 1) {
      y += 2;
      res.lines.forEach(function (l) { text(l, ink); });
      if (res.rowAfter) boxes(res.rowAfter, null, 0, 'after:');
    }
    if (res && res.table) {
      var rows = res.table.length, rh = Math.max(18, Math.min(26, (h - y - 40) / rows));
      var shown = Math.ceil(p * res.marks.compare.length);
      res.table.forEach(function (chain, i) {
        var cy = y + i * rh, x = left + 34;
        ctx.fillStyle = muted; ctx.fillText(String(i), left, cy + rh / 2, 30);
        if (!chain.length) { ctx.fillStyle = line; ctx.fillText('empty', x, cy + rh / 2); return; }
        chain.forEach(function (k) {
          var s = String(k), bw = Math.max(30, ctx.measureText(s).width + 14), hit = res.marks.compare.indexOf(k) !== -1 && res.marks.compare.indexOf(k) < shown;
          var ok = hit && res.marks.found === k, mv = res.marks.moved.indexOf(k) !== -1 && p >= 1;
          ctx.fillStyle = ok ? course : hit ? line : paper; ctx.fillRect(x, cy + 2, bw, rh - 4);
          ctx.strokeStyle = mv ? course : ink; ctx.lineWidth = mv ? 3 : 1.5; ctx.strokeRect(x, cy + 2, bw, rh - 4);
          ctx.fillStyle = ok ? paper : ink; ctx.fillText(s, x + 7, cy + rh / 2, bw - 10);
          x += bw + 8;
        });
      });
    }
    if (guess) { ctx.font = '600 13px ui-monospace, monospace'; ctx.fillStyle = course; ctx.fillText('Prediction: ' + guess, left, h - 16, w - 2 * left); }
    canvas.setAttribute('aria-label', sceneText({ input: scene.input, result: p >= 1 ? res : null }, guess).join('. '));
  }

  /* ---------- challenges: every keyed answer is computed by the physics module ---------- */
  function build(id, n, row) {
    var d = row.data, answer = row.solve(d), options = row.wrong.slice();
    options.splice(row.pos, 0, answer);
    var opts = options.map(function (label, i) { return [LETTERS.charAt(i), label]; });
    function labelOf(key) { for (var i = 0; i < opts.length; i++) if (opts[i][0] === key) return opts[i][1]; return ''; }
    var sc = report(id, d);
    function scene(withResult) { return { input: sc.input, result: withResult ? sc.result : null }; }
    function extra() { return row.more ? row.more(d) : []; }
    return {
      id: row.gen ? 'gen-' + id + '-' + n : id + '-' + n, short: row.short, ref: row.ref, prompt: row.prompt, options: opts, answer: LETTERS.charAt(row.pos),
      why: '<p>' + row.why(d, answer) + '</p>',
      data: d,
      stage: function () { draw(row.canvas(), scene(false), ''); },
      preview: function (choice) { draw(row.canvas(), scene(false), labelOf(choice)); },
      reveal: function (choice) {
        var cv = row.canvas(), final = { input: sc.input, result: { lines: sc.result.lines.concat(extra()), rowAfter: sc.result.rowAfter, table: sc.result.table, marks: sc.result.marks } };
        return window.Lab.tween(1300, function (t) { draw(cv, final, labelOf(choice), t); });
      }
    };
  }

  /* ---------- the five experiments ---------- */
  var ROWS = {
    scan: [
      { short: 'Last key of an ArrayMap', ref: '18.1', pos: 1, data: { kind: 'array', op: 'get', keys: ['a', 'b', 'c', 'd', 'e'], target: 'e' },
        prompt: 'An ArrayMap stores the keys a, b, c, d, e in that order. How many pairs does get(‘e’) compare before it returns?',
        solve: function (d) { return pl(P.listOp(d.kind, d.op, d.keys, d.target).comparisons, 'comparison'); }, wrong: ['1 comparison', '4 comparisons'],
        why: function (d, a) { return 'get scans from the first pair and stops at a match, so the last of ' + d.keys.length + ' pairs costs ' + a + '. That is the O(n) case; a lookup is O(1) only when the key is the first one looked at (slide 5). Jumping straight to position 4 is what an array index would do, and a map searched by key cannot.'; } },
      { short: 'Put a new key into a LinkedMap', ref: '18.1', pos: 2, data: { kind: 'linked', op: 'put', keys: ['a', 'b', 'c', 'd'], target: 'z' },
        prompt: 'A LinkedMap holds the keys a, b, c, d (front first). put(‘z’, 5) uses a key that is not there yet. Where does the new pair go, and how many pairs are compared?',
        solve: function (d) { var r = P.listOp(d.kind, d.op, d.keys, d.target); return 'at the ' + (r.action === 'front' ? 'front' : 'end') + ' after ' + pl(r.comparisons, 'comparison'); },
        wrong: ['at the front after 1 comparison', 'at the end after 4 comparisons'],
        why: function (d, a) { return 'put must first look for the key, so it compares all ' + d.keys.length + ' pairs before it can be sure z is new, then adds the pair ' + a.replace(/ after.*/, '') + ' (slide 6). Adding at the front is O(1) by itself, but the scan makes the whole put O(n) when the key is absent.'; } },
      { short: 'Remove from an ArrayMap', ref: '18.1', pos: 0, data: { kind: 'array', op: 'remove', keys: ['a', 'b', 'c', 'd', 'e'], target: 'b' },
        prompt: 'An ArrayMap holds the keys a, b, c, d, e. remove(‘b’) runs. Which keys are stored afterwards, and how many pairs were compared?',
        solve: function (d) { var r = P.listOp(d.kind, d.op, d.keys, d.target); return r.keys.join(', ') + ' after ' + pl(r.comparisons, 'comparison'); },
        wrong: ['a, c, d, e after 2 comparisons', 'a, e, c, d after 5 comparisons'],
        why: function (d, a) { return 'The scan stops at b after 2 comparisons. The lecture’s remove replaces the removed pair with the last pair, so e jumps into b’s position and nothing shifts: ' + a + '. Closing the gap by shifting every later pair would also work, but it is not what the slide describes (slide 5).'; } },
      { short: 'First key against a missing key', ref: '18.1', pos: 1, data: { kind: 'array', op: 'get', keys: ['a', 'b', 'c', 'd', 'e', 'f'], target: 'z' },
        prompt: 'An ArrayMap holds the keys a, b, c, d, e, f. How many pairs does get(‘a’) compare, and how many does get(‘z’) compare when z is missing?',
        solve: function (d) { var x = P.scan(d.keys, d.keys[0]).comparisons, y = P.scan(d.keys, d.target).comparisons; return x + ' and ' + y + ' comparisons'; },
        more: function (d) { return ['get ' + d.keys[0] + ': ' + pl(P.scan(d.keys, d.keys[0]).comparisons, 'comparison') + ' (the first pair)']; },
        wrong: ['1 and 0 comparisons', '6 and 6 comparisons'],
        why: function (d, a) { return 'A key found first costs ' + a.split(' ')[0] + ' comparison; a missing key is only ruled out after every one of the ' + d.keys.length + ' pairs has been looked at, so it costs ' + d.keys.length + '. The same function therefore has a best case O(1) and a worst case O(n) (slide 5).'; } }
    ],
    mod: [
      { short: 'Key 9002, ten buckets', ref: '18.2', pos: 1, data: { keys: [9002], cap: 10 },
        prompt: 'A table has 10 buckets and the key is 9002. Which bucket receives it?',
        solve: function (d) { return String(P.index(d.keys[0], d.cap)); }, wrong: ['900', '9'],
        why: function (d, a) { return '9002 = 900 × 10 + ' + a + ', so the remainder ' + a + ' is the bucket (slide 13). The quotient 900 is not an index, and the index is always below the capacity 10.'; } },
      { short: 'Key 218, five buckets', ref: '18.2', pos: 2, data: { keys: [218], cap: 5 },
        prompt: 'A table has 5 buckets. Which bucket does the key 218 receive?',
        solve: function (d) { return String(P.index(d.keys[0], d.cap)); }, wrong: ['43', '218'],
        why: function (d, a) { return '218 = 43 × 5 + ' + a + ', so the bucket is the remainder ' + a + ' (slide 14). 43 is the quotient, and the key itself, 218, is far outside the 5 buckets.'; } },
      { short: 'Keys 8 and 18, twelve buckets', ref: '18.2', pos: 0, data: { keys: [8, 18], cap: 12 },
        prompt: 'A table has 12 buckets. Which buckets do the keys 8 and 18 receive?',
        solve: function (d) { return d.keys.map(function (k) { return P.index(k, d.cap); }).join(' and '); }, wrong: ['8 and 18', '8 and 1'],
        why: function (d, a) { return '8 is already below 12, so it stays 8; 18 = 1 × 12 + 6 gives ' + a + ' (slide 14). A key that is smaller than the capacity keeps its value, and a larger one wraps around.'; } },
      { short: 'Which keys collide', ref: '18.3', pos: 2, data: { keys: [0, 8, 11, 23, 20], cap: 10 },
        prompt: 'The keys 0, 8, 11, 23 and 20 go into 10 buckets. Which keys share a bucket?',
        solve: function (d) { var g = P.groups(d.keys.map(function (k) { return { k: k, b: P.index(k, d.cap) }; }), function (x) { return x.b; }); return join(g[0].items.map(function (x) { return x.k; })); },
        wrong: ['11 and 23', '8 and 23'],
        why: function (d, a) { return 'The buckets are 0, 8, 1, 3 and 0, so only ' + a + ' land together, in bucket 0 (slides 16 to 18). Keys that merely look alike, such as 11 and 23, use different buckets.'; } }
    ],
    chain: [
      { short: 'Look up 77', ref: '18.4', pos: 2, data: { keys: [1, 21, 22, 4, 7, 77], cap: 10, target: 77 },
        prompt: 'A chained map with 10 buckets was built by putting the keys 1, 21, 22, 4, 7, 77 in that order. How many pairs does get(77) compare?',
        solve: function (d) { return pl(P.lookup(P.buckets(d.keys, d.cap), d.target).comparisons, 'comparison'); }, wrong: ['1 comparison', '6 comparisons'],
        why: function (d, a) { return '77 mod 10 = 7, and bucket 7 holds 7 then 77, so the lookup compares 7 (no match) and then 77: ' + a + '. It scans one chain, not the whole map (slides 22 and 23).'; } },
      { short: 'A single long chain', ref: '18.4', pos: 1, data: { keys: [1, 21, 11, 91, 41, 51], cap: 10, target: 51 },
        prompt: 'The six keys 1, 21, 11, 91, 41, 51 are put into a 10-bucket chained map in that order. For get(51), which bucket is searched, and how many pairs are compared?',
        solve: function (d) { var l = P.lookup(P.buckets(d.keys, d.cap), d.target); return 'bucket ' + l.bucket + ', ' + pl(l.comparisons, 'comparison'); },
        wrong: ['bucket 5, 6 comparisons', 'bucket 1, 1 comparison'],
        why: function (d, a) { return 'Every key ends in 1, so all six share bucket 1, and 51 is last in the chain: ' + a + ', which is O(n) (slide 24). The slide prints the index as 5, but 51 mod 10 is 1.'; } },
      { short: 'A key that is not there', ref: '18.4', pos: 0, data: { keys: [6, 16, 36, 9], cap: 10, target: 26 },
        prompt: 'A chained map with 10 buckets holds the keys 6, 16, 36, 9. What does get(26) cost, and what does it return?',
        solve: function (d) { var l = P.lookup(P.buckets(d.keys, d.cap), d.target); return pl(l.comparisons, 'comparison') + ', returns null'; },
        wrong: ['no comparisons, returns null', '1 comparison, returns null'],
        why: function (d, a) { return '26 mod 10 = 6, and bucket 6 holds 6, 16 and 36, so all three are compared before the scan can say the key is missing: ' + a + ' (slide 23). Only an empty bucket answers without a comparison.'; } },
      { short: 'Order inside a chain', ref: '18.4', pos: 1, data: { keys: [17, 77, 7], cap: 10, target: 7 },
        prompt: 'A chained map with 10 buckets receives the keys 17, 77, 7 in that order, each new pair being added at the end of its chain. How many pairs does get(7) compare?',
        solve: function (d) { return pl(P.lookup(P.buckets(d.keys, d.cap), d.target).comparisons, 'comparison'); }, wrong: ['1 comparison', '2 comparisons'],
        why: function (d, a) { return 'All three keys end in 7, so they share bucket 7 in the order 17, 77, 7, and 7 is the last: ' + a + '. The slides do not say where a new pair goes in its chain, so the cost of one lookup depends on that choice; this lab appends at the end.'; } }
    ],
    load: [
      { short: 'Load factor of the slide table', ref: '18.5', pos: 1, data: { keys: [1, 6, 22, 7, 77, 8, 53, 4], cap: 5, thr: 1, growth: 2 },
        prompt: 'A chained map stores 8 pairs in 5 buckets. What is its load factor λ = n/c?',
        solve: function (d) { return P.ratio(d.keys.length, d.cap); }, wrong: ['0.625', '8'],
        why: function (d, a) { return 'λ is the number of pairs divided by the number of buckets: ' + d.keys.length + '/' + d.cap + ' = ' + a + ' (slide 29). It is the average chain length, not the pair count, and it is not c/n.'; } },
      { short: 'Does the 12th pair trigger a resize', ref: '18.5', pos: 1, data: { keys: [2, 14, 26, 31, 40, 47, 53, 58, 61, 72, 85, 99], cap: 12, thr: 1, growth: 2 },
        prompt: 'A map has 12 buckets and resizes when λ reaches 1 by doubling. It has just stored its 12th pair. What happens?',
        solve: function (d) { var r = P.resize(d.keys, d.cap, d.thr, d.growth); return r.steps.length ? 'it resizes to ' + r.capacity + ' buckets' : 'it does not resize'; },
        wrong: ['it does not resize', 'it resizes to 6 buckets'],
        why: function (d, a) { return 'λ = 12/12 = 1, which has reached the threshold of 1, so ' + a + ' (slide 30). Reading “hits” as reaching is a choice the slide leaves open; it would otherwise wait for a 13th pair.'; } },
      { short: 'Which keys move when the table doubles', ref: '18.5', pos: 0, data: { keys: [1, 6, 22, 7, 77, 8, 53, 4], cap: 5, thr: 1, growth: 2 },
        prompt: 'The slide’s table has 8 pairs in 5 buckets and doubles to 10 buckets. Which keys end up in a different bucket number?',
        solve: function (d) { var r = P.resize(d.keys, d.cap, d.thr, d.growth); return join(r.moved.map(function (m) { return String(m.key); })); },
        wrong: ['none: only the array grows', 'all eight keys'],
        why: function (d, a) { return 'Recompute key mod 10: 1, 22, 53 and 4 give the same bucket as mod 5, but ' + a + ' do not (slide 28). Those keys would be searched in the wrong bucket if the pairs were left where they were.'; } },
      { short: 'Longest chain after a resize', ref: '18.5', pos: 2, data: { keys: [3, 7, 11, 15, 2], cap: 4, thr: 1, growth: 2 },
        prompt: 'A table with 4 buckets holds the keys 3, 7, 11, 15, 2 and resizes when λ reaches 1 by doubling. After the resize, how many buckets are there and how long is the longest chain?',
        solve: function (d) { var r = P.resize(d.keys, d.cap, d.thr, d.growth); return r.capacity + ' buckets, longest chain ' + P.longestChain(r.table); },
        wrong: ['8 buckets, longest chain 4', '4 buckets, longest chain 4'],
        why: function (d, a) { return 'λ = 5/4 = 1.25 is above 1, so the capacity doubles to 8 and every key is placed again: 3 and 11 share bucket 3, 7 and 15 share bucket 7, and 2 is alone, giving ' + a + '. Before the resize 3, 7, 11 and 15 shared one chain of 4.'; } }
    ],
    quality: [
      { short: 'Length hash of cat and dog', ref: '18.6', pos: 2, data: { words: ['cat', 'dog'], cap: 10 },
        prompt: 'A hash function returns the length of the string. Do “cat” and “dog” collide?',
        solve: function (d) { var f = P.stringFeatures(d.words, d.cap); return f[0].length === f[1].length ? 'yes: both have length ' + f[0].length : 'no'; },
        wrong: ['no: different letters give different lengths', 'no: they use buckets 3 and 4'],
        why: function (d, a) { return 'The length ignores the letters, so every three-letter string gets the same value: ' + a + ' (slide 32, implementation 1). That is why the lecture lists “lots of collisions” as its drawback.'; } },
      { short: 'Code sum of cat and act', ref: '18.6', pos: 1, data: { words: ['cat', 'act'], cap: 10 },
        prompt: 'A hash function adds up the character codes of a string. Do “cat” and “act” collide?',
        solve: function (d) { var f = P.stringFeatures(d.words, d.cap); return f[0].sum === f[1].sum ? 'yes: both sum to ' + f[0].sum : 'no'; },
        wrong: ['no: the letters come in a different order', 'no: act sums to 314'],
        why: function (d, a) { return 'Both strings use the same three letters (99 + 97 + 116), and addition ignores order, so ' + a + ' (slide 32, implementation 2). The sum is better than the length but still collides: “some collisions”.'; } },
      { short: 'Which strategy separates cat and act', ref: '18.6', pos: 0, data: { words: ['cat', 'act'], cap: 10 },
        prompt: 'Which of the lecture’s three string strategies gives “cat” and “act” different values?',
        solve: function (d) { var f = P.stringFeatures(d.words, d.cap); return f[0].length !== f[1].length || f[0].sum !== f[1].sum ? 'a different one' : f[0].product !== f[1].product ? 'only the prime-power product' : 'none of them'; },
        wrong: ['the character-code sum', 'the length and the sum'],
        why: function (d, a) { return 'Length and sum are equal for both words. The prime-power product raises a different prime to each character’s code, so swapping letters changes the value: ' + a + ' (slide 32, implementation 3). The price is speed and gigantic integers.'; } },
      { short: 'Three names, length hash', ref: '18.6', pos: 2, data: { words: ['Santino', 'Joyce', 'Amanda'], cap: 10 },
        prompt: 'The slide hashes the names Santino, Joyce and Amanda. With the length as the hash value and 10 buckets, how many collisions occur?',
        solve: function (d) { var f = P.stringFeatures(d.words, d.cap), g = P.groups(f, function (x) { return x.lengthBucket; }); return g.length ? 'some' : 'none: buckets ' + join(f.map(function (x) { return String(x.lengthBucket); })); },
        wrong: ['one: Joyce and Amanda collide', 'two: every pair collides'],
        why: function (d, a) { return 'The lengths are 7, 5 and 6, so the three names land in different buckets: ' + a + '. A weak hash only collides when the data happen to share the feature; with names of equal length (“cat”, “dog”) it fails at once.'; } }
    ]
  };

  /* ---------- generated challenges (never saved) ---------- */
  function rnd(n) { return Math.floor(Math.random() * n); }
  function shuffle(a) { var x = a.slice(), i, j, t; for (i = x.length - 1; i > 0; i--) { j = rnd(i + 1); t = x[i]; x[i] = x[j]; x[j] = t; } return x; }
  function distinct(answer, candidates, take) {
    var out = [], seen = {}; seen[answer] = true;
    candidates.forEach(function (c) { c = String(c); if (!seen[c] && out.length < take) { seen[c] = true; out.push(c); } });
    return out;
  }
  var counter = 0;
  var GEN = {
    mod: function () {
      var cap = [7, 8, 9, 10, 12, 16][rnd(6)], key = cap + 20 + rnd(99000), idx = key % cap, q = Math.floor(key / cap);
      return { short: 'New key and capacity', ref: '18.2', gen: true, data: { keys: [key], cap: cap }, prompt: 'A table has ' + cap + ' buckets. Which bucket does the key ' + key + ' receive?',
        solve: function (d) { return String(P.index(d.keys[0], d.cap)); }, wrong: distinct(String(idx), [q, key % (cap + 1), (idx + 1) % cap, key % 10, cap - 1 - idx], 2), pos: 0,
        why: function (d, a) { return key + ' = ' + q + ' × ' + cap + ' + ' + a + ', so the bucket is the remainder ' + a + '. The quotient ' + q + ' is not an index, and the bucket is always below ' + cap + '.'; } };
    },
    load: function () {
      var c = 3 + rnd(14), n, a, b;
      n = 3 + rnd(28); if (n === c) n += 1;
      a = P.ratio(n, c); b = P.ratio(c, n);
      return { short: 'New load factor', ref: '18.5', gen: true, data: { keys: Array.from({ length: n }, function (_, i) { return i * 3 + 1; }), cap: c, thr: 1, growth: 2 }, prompt: 'A chained map stores ' + n + ' pairs in ' + c + ' buckets. What is its load factor λ = n/c?',
        solve: function (d) { return P.ratio(d.keys.length, d.cap); }, wrong: distinct(a, [b, n - c, c, n], 2), pos: 0,
        why: function (d, ans) { return 'λ = n/c = ' + n + '/' + c + ' = ' + ans + ', the average chain length; the upside-down ratio ' + b + ' is c/n.'; } };
    },
    chain: function () {
      var cap = 5 + rnd(8), t = rnd(cap), len = 3 + rnd(3), chainKeys = shuffle(Array.from({ length: len }, function (_, i) { return t + cap * (i + 1); })), others = [], k = 0;
      while (others.length < 2) { var o = (t + 1 + k) % cap + cap * (3 + k); if (o % cap !== t) others.push(o); k++; }
      var keys = shuffle(chainKeys.concat(others)), target = chainKeys[rnd(len)], at = keys.filter(function (x) { return x % cap === t; }).indexOf(target) + 1;
      return { short: 'New chained lookup', ref: '18.4', gen: true, data: { keys: keys, cap: cap, target: target }, prompt: 'A chained map with ' + cap + ' buckets receives the keys ' + keys.join(', ') + ' in that order, each added at the end of its chain. How many pairs does get(' + target + ') compare?',
        solve: function (d) { return pl(P.lookup(P.buckets(d.keys, d.cap), d.target).comparisons, 'comparison'); }, wrong: distinct(pl(at, 'comparison'), [pl(len, 'comparison'), pl(1, 'comparison'), pl(keys.length, 'comparison'), pl(at + 1, 'comparison')], 2), pos: 0,
        why: function (d, a) { return target + ' mod ' + cap + ' = ' + t + ', so only bucket ' + t + ' is searched; its chain has ' + len + ' pairs and ' + target + ' is number ' + at + ' in it: ' + a + '.'; } };
    }
  };

  /* ---------- mount ---------- */
  function mount(id) {
    var section = document.querySelector('[data-experiment="' + id + '"]');
    if (!section) return;
    var form = section.querySelector('form'), canvas = section.querySelector('canvas'), msg = section.querySelector('[data-own-msg]'), fields = {};
    form.querySelectorAll('[data-own]').forEach(function (el) { fields[el.getAttribute('data-own')] = el; });
    function getCanvas() { return canvas; }
    function read() {
      var v = function (k) { return fields[k].value; };
      if (id === 'scan') return { kind: v('kind') === 'LinkedMap' ? 'linked' : 'array', op: v('op'), keys: P.parseTokens(v('keys'), 10), target: P.parseTokens(v('target'), 1)[0] };
      if (id === 'mod') return { keys: P.parseKeys(v('keys'), 12), cap: P.parseWhole(v('capacity'), 1, 1000, 'Capacity') };
      if (id === 'chain') { var cap = P.parseWhole(v('capacity'), 1, 20, 'Capacity'), tg = P.parseKeys(v('target'), 1); return { keys: P.parseKeys(v('keys'), 20), cap: cap, target: tg[0] }; }
      if (id === 'load') return { keys: P.parseKeys(v('keys'), 30), cap: P.parseWhole(v('capacity'), 1, 50, 'Capacity'), thr: P.parseThreshold(v('threshold')), growth: P.parseWhole(v('growth'), 2, 10, 'Growth factor') };
      return { words: P.parseWords(v('words'), 8), cap: P.parseWhole(v('capacity'), 1, 1000, 'Capacity') };
    }
    function calc() {
      try {
        var s = report(id, read());
        msg.textContent = 'Computed from your input.';
        draw(canvas, { input: s.input, result: s.result }, '');
      } catch (e) {
        msg.textContent = e.message;
        draw(canvas, { input: { lines: ['Input needs attention.'] }, result: null }, '');
      }
    }
    var challenges = ROWS[id].map(function (row, i) { row.canvas = getCanvas; return build(id, i + 1, row); });
    var def = {
      id: id, title: section.querySelector('h2').textContent, card: section.querySelector('.challenge'), challenges: challenges,
      setup: function (c) { c.stage(); }, sandbox: calc,
      lock: function (on) { form.querySelectorAll('input, select, button').forEach(function (el) { el.disabled = on; }); }
    };
    if (GEN[id]) def.generate = function () { var row = GEN[id](); row.canvas = getCanvas; return build(id, ++counter, row); };
    window.Lab.experiment(def);
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    form.addEventListener('keydown', function (e) { if (e.key === 'Enter') e.preventDefault(); });
    ['input', 'change'].forEach(function (type) { form.addEventListener(type, function () { if (!section.querySelector('.challenge .ch-go')) calc(); }); });
  }
  ['scan', 'mod', 'chain', 'load', 'quality'].forEach(mount);
}());
