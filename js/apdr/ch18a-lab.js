/* APDR 18a lab: Carter-Wegman buckets, GF(2) matrices, Robin Hood, Hopscotch and avalanche, all computed from the input. */
(function () {
  'use strict';
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  var P = window.APDR18A;
  if (!P || !window.Lab) return;
  var LETTERS = 'abcd', MINUS = '\u2212';

  /* ---------- parsing the typed values ---------- */
  function num(text, name, min, max) {
    var s = String(text).trim();
    if (!/^\d+$/.test(s)) throw new Error(name + ' must be a whole number such as 7.');
    var n = Number(s);
    if (!Number.isSafeInteger(n) || n < min || n > max) throw new Error(name + ' must be from ' + min + ' to ' + max + '.');
    return n;
  }
  function bin(text, name, width) {
    var s = String(text).trim();
    if (!/^[01]+$/.test(s) || (width && s.length !== width) || s.length > 20) throw new Error(name + ' must be ' + (width ? width : '1 to 20') + ' binary digits (0 and 1).');
    return s;
  }
  function pairs(text, name, m, max) {
    var out = [], seen = {};
    String(text).split(',').forEach(function (part) {
      var t = part.trim(); if (!t) return;
      var q = t.split(':');
      if (q.length !== 2 || !/^[A-Za-z][A-Za-z0-9]{0,5}$/.test(q[0].trim()) || !/^\d+$/.test(q[1].trim())) throw new Error(name + ' must look like A:2, B:2 (a key, a colon, its home bucket).');
      var key = q[0].trim(), home = Number(q[1].trim());
      if (home >= m) throw new Error('Home bucket of ' + key + ' must be from 0 to ' + (m - 1) + '.');
      if (seen[key]) throw new Error('Key ' + key + ' appears twice.');
      seen[key] = true; out.push({ key: key, home: home });
    });
    if (!out.length) throw new Error('Give at least one key, for example A:2, B:2.');
    if (out.length > max) throw new Error('Give at most ' + max + ' keys.');
    return out;
  }
  function lookupKey(text, m) {
    var t = String(text).trim();
    if (!t) return null;
    return pairs(t, 'The lookup', m, 1)[0];
  }
  function bits(n, w) { return P.bitString(n, w); }
  function showSlots(table, kind) {
    return table.map(function (s) { return s === null ? '\u00b7' : s.key + (kind === 'psl' ? ' ' + s.psl : ''); });
  }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }

  /* ---------- what each experiment reports for a given input ---------- */
  function sceneUniversal(d) {
    if (d.a == null) {
      var c0 = P.cwCollisions(d.x, d.y, d.p, d.m);
      return { input: { lines: ['p = ' + d.p + ', m = ' + d.m, 'keys: x = ' + d.x + ', y = ' + d.y, 'family: a from 1 to ' + (d.p - 1) + ', b from 0 to ' + (d.p - 1) + ' (' + c0.total + ' functions)'] },
        result: { lines: ['functions that put x and y in one bucket: ' + c0.count + ' of ' + c0.total + ' = ' + P.ratio(c0.count, c0.total) + ' \u2248 ' + (c0.count / c0.total).toFixed(4), 'bound 1/m = ' + P.ratio(1, d.m) + ' \u2248 ' + (1 / d.m).toFixed(4), 'functions with g(x) = g(y) before the final mod m: ' + c0.fieldEqual] } };
    }
    var input = ['p = ' + d.p + ', m = ' + d.m, 'a = ' + d.a + ', b = ' + d.b, 'keys: x = ' + d.x + (d.y != null ? ', y = ' + d.y : '')], res = [];
    var gx = P.cwField(d.x, d.a, d.b, d.p, d.allowZero), hx = P.cw(d.x, d.a, d.b, d.p, d.m, d.allowZero);
    res.push('x: (' + d.a + ' \u00d7 ' + d.x + ' + ' + d.b + ') mod ' + d.p + ' = ' + gx + ', then mod ' + d.m + ' = bucket ' + hx);
    if (d.y != null) {
      var gy = P.cwField(d.y, d.a, d.b, d.p, d.allowZero), hy = P.cw(d.y, d.a, d.b, d.p, d.m, d.allowZero);
      res.push('y: (' + d.a + ' \u00d7 ' + d.y + ' + ' + d.b + ') mod ' + d.p + ' = ' + gy + ', then mod ' + d.m + ' = bucket ' + hy);
      res.push(hx === hy ? 'x and y collide in bucket ' + hx : 'x and y use different buckets');
      if (d.exact && d.p <= 211) {
        var c = P.cwCollisions(d.x, d.y, d.p, d.m);
        res.push('All ' + c.total + ' functions (a, b): ' + c.count + ' put x and y together = ' + P.ratio(c.count, c.total) + ' \u2248 ' + (c.count / c.total).toFixed(4) + ', bound 1/m = ' + P.ratio(1, d.m) + ' \u2248 ' + (1 / d.m).toFixed(4));
        res.push('Functions with g(x) = g(y) before the final mod m: ' + c.fieldEqual);
      }
    }
    return { input: { lines: input }, result: { lines: res } };
  }
  function sceneMatrix(d) {
    if (d.mode === 'family') {
      return { input: { lines: ['b = ' + d.b + ' rows, u = ' + d.u + ' columns'] }, result: { lines: ['entries = ' + d.b + ' \u00d7 ' + d.u + ' = ' + (d.b * d.u), 'family size = 2^' + (d.b * d.u) + ' = ' + P.matrixFamilySize(d.b, d.u)] } };
    }
    var u = d.u, b = d.rows.length;
    var input = ['x = ' + bits(d.x, u) + '   (right-most digit is x1)'];
    if (d.y != null) input.push('y = ' + bits(d.y, u));
    input.push('rows: ' + d.rows.map(function (r, i) { return 'row ' + (i + 1) + ' = ' + bits(r, u); }).join(', '));
    var hx = P.matrix(d.rows, d.x, u), res = ['h(x) = ' + bits(hx, b) + '   (y' + b + ' \u2026 y1) = integer ' + hx];
    if (d.y != null) {
      var hy = P.matrix(d.rows, d.y, u), z = d.x ^ d.y, hz = P.matrix(d.rows, z, u);
      res.push('h(y) = ' + bits(hy, b) + ' = integer ' + hy);
      res.push(hx === hy ? 'x and y collide' : 'x and y do not collide');
      res.push('z = x XOR y = ' + bits(z, u) + ', M z = ' + bits(hz, b) + (hz === 0 ? ' (zero: collision)' : ' (non-zero: no collision)'));
      res.push('h(x) XOR h(y) = ' + bits(hx ^ hy, b) + ' = M z, as linearity says');
    }
    return { input: { lines: input }, result: { lines: res.filter(Boolean) } };
  }
  function tableRows(label, table, kind) { return { label: label, cells: showSlots(table, kind) }; }
  function sceneRobin(d) {
    if (d.mode === 'psl') {
      return { input: { lines: ['capacity m = ' + d.m, 'home bucket = ' + d.home + ', stored in bucket ' + d.index] }, result: { lines: ['PSL = (' + d.index + ' ' + MINUS + ' ' + d.home + ' + ' + d.m + ') mod ' + d.m + ' = ' + P.psl(d.home, d.index, d.m)] } };
    }
    var input = ['capacity m = ' + d.m, 'insert in order: ' + d.items.map(function (i) { return i.key + ' (home ' + i.home + ')'; }).join(', ')];
    if (d.target) input.push('then search for ' + d.target.key + ' (home ' + d.target.home + ')');
    var rh = P.robinInsertAll(d.m, d.items), lp = P.linearInsertAll(d.m, d.items), sr = P.pslStats(rh.table), sl = P.pslStats(lp.table), res = [];
    rh.swaps.forEach(function (s) { res.push('swap in bucket ' + s.index + ': ' + s.incoming + ' (PSL ' + s.incomingPsl + ') takes it from ' + s.resident + ' (PSL ' + s.residentPsl + ')'); });
    if (!rh.swaps.length) res.push('no swap happened');
    res.push('Robin Hood: total PSL ' + sr.total + ', largest ' + sr.max + '; linear probing: total ' + sl.total + ', largest ' + sl.max);
    if (d.target) {
      var fr = P.robinFind(rh.table, d.target.home, d.target.key), fl = P.linearFind(lp.table, d.target.home, d.target.key);
      res.push('search ' + d.target.key + ': Robin Hood reads ' + plural(fr.probes, 'bucket') + ' (' + (fr.found ? 'found in ' + fr.index : 'absent: ' + fr.reason) + ')');
      res.push('search ' + d.target.key + ': linear probing reads ' + plural(fl.probes, 'bucket') + ' (' + (fl.found ? 'found in ' + fl.index : 'absent: ' + fl.reason) + ')');
    }
    return { input: { lines: input }, result: { lines: res, rows: [tableRows('Robin Hood (key PSL)', rh.table, 'psl'), tableRows('Linear probing', lp.table, 'psl')] } };
  }
  function sceneHop(d) {
    if (d.mode === 'bitmap') {
      var pos = P.hopPositions(d.bitmap, d.home, d.H, d.m);
      return { input: { lines: ['capacity m = ' + d.m + ', neighborhood H = ' + d.H, 'home bucket = ' + d.home + ', bitmap = ' + bits(d.bitmap, d.H) + ' (right-most digit is offset 0)'] }, result: { lines: ['bits set at offsets ' + (function () { var o = []; for (var k = 0; k < d.H; k++) if (Math.floor(d.bitmap / Math.pow(2, k)) % 2) o.push(k); return o.join(', ') || 'none'; })(), 'marked buckets = ' + (pos.length ? pos.join(', ') : 'none')] } };
    }
    var input = ['capacity m = ' + d.m + ', neighborhood H = ' + d.H, 'insert in order: ' + d.items.map(function (i) { return i.key + ' (home ' + i.home + ')'; }).join(', ')];
    if (d.target) input.push('then look up ' + d.target.key + ' (home ' + d.target.home + ')');
    var st = P.hopInsertAll(d.m, d.H, d.items), res = [];
    if (st.failed) {
      res.push('inserting ' + st.failed + ' fails (' + st.reason + '): the table would resize and rehash');
      return { input: { lines: input }, result: { lines: res } };
    }
    st.hops.forEach(function (h) { res.push('hop: ' + h.key + ' (home ' + h.home + ') moves from bucket ' + h.from + ' to ' + h.to); });
    if (!st.hops.length) res.push('no hops were needed');
    res.push('neighborhood of home ' + d.items[d.items.length - 1].home + ' = buckets ' + P.hopPositions(Math.pow(2, d.H) - 1, d.items[d.items.length - 1].home, d.H, d.m).join(', '));
    if (d.target) {
      var f = P.hopFind(st, d.target.home, d.target.key, d.H);
      res.push('lookup ' + d.target.key + ': bitmap of home ' + d.target.home + ' = ' + bits(st.hop[d.target.home], d.H) + ', ' + plural(f.probes, 'bucket') + ' compared, ' + (f.found ? 'found in bucket ' + f.index : 'not found'));
    }
    var homes = [];
    d.items.forEach(function (i) { if (homes.indexOf(i.home) < 0) homes.push(i.home); });
    homes.sort(function (a, b) { return a - b; });
    res.push('bitmaps: ' + homes.map(function (h) { return h + ' \u2192 ' + bits(st.hop[h], d.H); }).join(', '));
    return { input: { lines: input }, result: { lines: res, rows: [{ label: 'Buckets', cells: st.B.map(function (k) { return k === null ? '\u00b7' : k; }) }] } };
  }
  function sceneQuality(d) {
    if (d.mode === 'sparse') return { input: { lines: ['key width 32 bits', 'exactly k = ' + d.k + ' bits set'] }, result: { lines: ['number of keys = C(32, ' + d.k + ') = ' + P.choose(32, d.k)] } };
    if (d.mode === 'calls') return { input: { lines: ['num_bits = ' + d.bits + ', samples = ' + d.runs] }, result: { lines: ['hash_fn calls = ' + d.runs + ' \u00d7 (' + d.bits + ' + 1) = ' + P.avalancheCalls(d.runs, d.bits)] } };
    var name = d.hash === 'toy' ? 'toy multiply' : 'lecture mixer';
    var input = ['hash: ' + name, 'x = ' + d.x + ', flip input bit ' + d.bit];
    var a = P.avalanche(d.hash, d.x, d.bit), res = ['h(x) = ' + a.h0 + ', h(x with bit ' + d.bit + ' flipped = ' + a.flipped + ') = ' + a.h1, 'changed output bits: ' + a.changed + ' of 32 (' + bits(a.mask, 32) + ')'];
    if (d.samples) {
      var v = P.avalancheAverage(d.hash, d.x, d.bit, d.samples);
      res.push('over ' + plural(d.samples, 'key') + ' (x, x + 1, \u2026): mean ' + v.mean.toFixed(2) + ' bits changed (ideal 16), lowest output bit ever changed: ' + v.lowest + ', output bits that never changed: ' + v.neverFlipped);
    }
    return { input: { lines: input }, result: { lines: res } };
  }
  var SCENE = { universal: sceneUniversal, matrix: sceneMatrix, robin: sceneRobin, hop: sceneHop, quality: sceneQuality };

  /* ---------- drawing ---------- */
  function color(name, fallback) { var v = getComputedStyle(document.body).getPropertyValue(name).trim(); return v || fallback; }
  function sceneText(s, guess) {
    var out = s.input.lines.slice();
    if (s.result) {
      out = out.concat(s.result.lines);
      (s.result.rows || []).forEach(function (r) { out.push(r.label + ': ' + r.cells.map(function (c, i) { return i + '=' + c; }).join(' ')); });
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
    function row(r) {
      text(r.label, muted);
      var cw = Math.max(30, Math.min(54, (w - 2 * left) / r.cells.length - 4)), x = left;
      r.cells.forEach(function (c, i) {
        if (x + cw > w - 8) { x = left; y += 34; }
        ctx.fillStyle = paper; ctx.fillRect(x, y - 12, cw, 24);
        ctx.strokeStyle = c === '\u00b7' ? line : ink; ctx.lineWidth = 1.5; ctx.strokeRect(x, y - 12, cw, 24);
        ctx.fillStyle = c === '\u00b7' ? muted : ink; ctx.fillText(c, x + 4, y, cw - 6);
        ctx.fillStyle = muted; ctx.font = '600 10px ui-monospace, monospace'; ctx.fillText(String(i), x + 3, y + 20, cw - 4); ctx.font = '600 13px ui-monospace, monospace';
        x += cw + 4;
      });
      y += 38;
    }
    scene.input.lines.forEach(function (l) { text(l); });
    if (res && p >= 1) {
      y += 4;
      res.lines.forEach(function (l) { text(l); });
      (res.rows || []).forEach(row);
    }
    if (guess) { ctx.fillStyle = course; ctx.fillText('Prediction: ' + guess, left, h - 16, w - 2 * left); }
    canvas.setAttribute('aria-label', sceneText({ input: scene.input, result: p >= 1 ? res : null }, guess).join('. '));
  }

  /* ---------- challenges: every keyed answer is computed by the physics module ---------- */
  function build(id, n, row, canvas) {
    var d = row.data, answer = String(row.solve(d)), options = row.wrong.slice().map(String);
    options.splice(row.pos, 0, answer);
    if (new Set(options).size !== options.length) throw new Error('Challenge options must be distinct: ' + options.join(' | '));
    var opts = options.map(function (label, i) { return [LETTERS.charAt(i), label]; });
    function labelOf(key) { for (var i = 0; i < opts.length; i++) if (opts[i][0] === key) return opts[i][1]; return ''; }
    var sc = SCENE[id](d);
    return {
      id: row.gen ? 'gen-' + id + '-' + n : id + '-' + n, short: row.short, ref: row.ref, prompt: row.prompt, options: opts, answer: LETTERS.charAt(row.pos),
      why: '<p>' + row.why(d, answer) + '</p>', data: d,
      stage: function () { draw(canvas, { input: sc.input, result: null }, '', 0); },
      preview: function (choice) { draw(canvas, { input: sc.input, result: null }, labelOf(choice), 0); },
      reveal: function (choice) { return window.Lab.tween(1300, function (t) { draw(canvas, sc, labelOf(choice), t); }); }
    };
  }
  function items(list) { return list.map(function (q) { return { key: q[0], home: q[1] }; }); }
  var SLIDE_RH = { m: 8, items: items([['A', 2], ['B', 2], ['C', 2], ['D', 4], ['E', 3]]) };
  var ROWS = {
    universal: [
      { short: 'Slide 63 numbers', ref: '18.3', pos: 2, data: { p: 1000000007, m: 1000000, a: 123456789, b: 987654321, x: 42 },
        prompt: 'The Carter\u2013Wegman hash uses p = 1 000 000 007 and m = 1 000 000 with a = 123 456 789 and b = 987 654 321. Which bucket does the key x = 42 receive?',
        solve: function (d) { return P.cw(d.x, d.a, d.b, d.p, d.m); }, wrong: ['172839417', '839459'],
        why: function (d, a) { return 'First reduce modulo the prime: 6 172 839 459 mod 1 000 000 007 = ' + P.cwField(d.x, d.a, d.b, d.p) + '; only then reduce modulo m, giving bucket ' + a + ' (slides 54 and 63). Stopping after the first mod leaves 172 839 417, outside 0 to 999 999; reducing 6 172 839 459 by m directly gives 839 459, which skips the field step.'; } },
      { short: 'Degenerate slope a = 0', ref: '18.3', pos: 1, data: { p: 101, m: 10, a: 0, b: 44, x: 9, y: 31, allowZero: true },
        prompt: 'By mistake a = 0 is chosen with p = 101, m = 10 and b = 44. Which bucket do the keys x = 9 and y = 31 receive?',
        solve: function (d) { return 'both in bucket ' + P.cw(d.x, d.a, d.b, d.p, d.m, true); }, wrong: ['9 and 1', 'different buckets, the keys differ'].map(String),
        why: function (d, a) { return 'With a = 0 the key vanishes: (0 \u00d7 x + 44) mod 101 = 44 for every x, so ' + a + ' (slide 63). That is why the parameter range starts at a = 1; the lecture calls the result degenerate.'; } },
      { short: 'Exact collision count', ref: '18.1', pos: 0, data: { p: 7, m: 3, x: 1, y: 2 },
        prompt: 'The family has p = 7 and m = 3, so 6 \u00d7 7 = 42 functions (a, b). For x = 1 and y = 2, how many of the 42 put the two keys in one bucket?',
        solve: function (d) { var c = P.cwCollisions(d.x, d.y, d.p, d.m); return c.count + ' of ' + c.total; }, wrong: ['0 of 42', '14 of 42'],
        why: function (d, a) { return 'The residues mod 7 never agree for a \u2260 0, but the final mod 3 groups {0, 3, 6}, {1, 4} and {2, 5}, and 10 ordered pairs of different residues share a group, so ' + a + ' (slides 59 and 60, corrected). That is 5/21 \u2248 0.238, below 1/m = 1/3. The count 14 is the bound the argument gives, not the exact value.'; } },
      { short: 'Reduce twice', ref: '18.3', pos: 1, data: { p: 101, m: 10, a: 7, b: 4, x: 9 },
        prompt: 'With p = 101, m = 10, a = 7 and b = 4, which bucket does x = 9 receive?',
        solve: function (d) { return P.cw(d.x, d.a, d.b, d.p, d.m); }, wrong: ['67', '6'],
        why: function (d, a) { return '7 \u00d7 9 + 4 = 67, which is already below 101; then 67 mod 10 = ' + a + ' (slide 62). The value 67 is the field element, not a bucket, and 6 is the quotient of 67 by 10.'; } }
    ],
    matrix: [
      { short: 'The slide matrix', ref: '18.2', pos: 1, data: { u: 4, rows: [5, 14], x: 11 },
        prompt: 'The rows are 0101 and 1110 (the matrix of slide 40) and the key is x = 1011. With row 1 as output bit y1, what is the output as an integer?',
        solve: function (d) { return P.matrix(d.rows, d.x, d.u); }, wrong: ['2', '3'],
        why: function (d, a) { return 'Row 1 selects x1 and x3: 1 XOR 0 = 1. Row 2 selects x2, x3 and x4: 1 XOR 0 XOR 1 = 0. So (y2, y1) = 01 and the integer is ' + a + ' (slides 40 and 48). Reading the bits the other way gives 2, and the slide\u2019s own program prints 0b1.'; } },
      { short: 'Two keys, one hash', ref: '18.2', pos: 2, data: { u: 4, rows: [5, 14], x: 11, y: 6 },
        prompt: 'The same matrix hashes x = 1011 and y = 0110. Do they collide?',
        solve: function (d) { var a = P.matrix(d.rows, d.x, d.u), b = P.matrix(d.rows, d.y, d.u); return a === b ? 'yes: both hash to ' + bits(a, d.rows.length) : 'no'; },
        wrong: ['no: different keys give different hashes', 'only if the matrix is all zeros'],
        why: function (d, a) { return 'x XOR y = 1101 and M \u00b7 1101 = 00, so ' + a + '. For this matrix four of the 16 keys share each output, and the universality theorem says only that a random matrix makes one fixed pair collide with probability 1/2^b = 1/m (slides 41 to 43).'; } },
      { short: 'Hash of an XOR', ref: '18.2', pos: 2, data: { u: 4, rows: [5, 14], x: 11, y: 6 },
        prompt: 'With the rows 0101 and 1110, h(1011) = 01 and h(0110) = 01. What is h(1101), the hash of x XOR y?',
        solve: function (d) { return bits(P.matrix(d.rows, d.x ^ d.y, d.u), d.rows.length); }, wrong: ['10', '01'],
        why: function (d, a) { return 'The map is linear over GF(2): h(x XOR y) = h(x) XOR h(y) = 01 XOR 01 = ' + a + '. Adding the two hashes as integers would give 10, which is not how GF(2) adds (slides 37 and 49).'; } },
      { short: 'Counting the family', ref: '18.2', pos: 0, data: { mode: 'family', u: 5, b: 3 },
        prompt: 'The family is all binary matrices with b = 3 rows and u = 5 columns. How many functions does it contain?',
        solve: function (d) { return P.matrixFamilySize(d.b, d.u); }, wrong: ['125', '15'],
        why: function (d, a) { return 'There are 3 \u00d7 5 = 15 entries and each is 0 or 1, so 2' + '\u00b9\u2075 = ' + a + ' matrices (slide 36). 15 is the number of entries, and 5' + '\u00b3 = 125 counts something else.'; } }
    ],
    robin: [
      { short: 'The slide 72 swap', ref: '18.4', pos: 1, data: { m: 6, items: items([['C', 1], ['X', 1], ['A', 2], ['B', 1]]) },
        prompt: 'A 6-bucket Robin Hood table receives C (home 1), X (home 1), A (home 2) and then B (home 1). Which keys sit in buckets 3 and 4?',
        solve: function (d) { var t = P.robinInsertAll(d.m, d.items).table; return t[3].key + ' in 3, ' + t[4].key + ' in 4'; }, wrong: ['A in 3, B in 4', 'B in 3, A in 5'],
        why: function (d, a) { return 'B reaches bucket 3 after 2 steps (PSL 2) where A sits with PSL 1. Since 2 > 1 B takes the bucket and A goes on to bucket 4 with PSL 2: ' + a + ' (slides 71 to 73). Plain linear probing would leave A in 3 and put B in 4.'; } },
      { short: 'Equal PSL, no swap', ref: '18.4', pos: 2, data: { m: 6, items: items([['R', 1], ['S', 1], ['T', 1]]) },
        prompt: 'A 6-bucket table receives R, S and T, all with home 1, in that order. When T arrives at bucket 2 it has travelled 1 step and S has PSL 1. Where does T end up?',
        solve: function (d) { var t = P.robinInsertAll(d.m, d.items).table; return 'bucket ' + t.findIndex(function (s) { return s && s.key === 'T'; }); },
        wrong: ['bucket 2, S moves to 3', 'bucket 1'],
        why: function (d, a) { return 'The swap needs the incoming PSL to be greater: 1 is not greater than 1, so T keeps probing and settles in ' + a + ' (slides 71 and 74). Swapping on a tie would also work here but is not the rule, and it would move S for no gain.'; } },
      { short: 'Where does E land', ref: '18.4', pos: 0, data: { m: SLIDE_RH.m, items: SLIDE_RH.items },
        prompt: 'An 8-bucket table receives A, B, C (all home 2), D (home 4) and E (home 3) in that order. Where does E end, and with which PSL?',
        solve: function (d) { var t = P.robinInsertAll(d.m, d.items).table, i = t.findIndex(function (s) { return s && s.key === 'E'; }); return 'bucket ' + i + ', PSL ' + t[i].psl; },
        wrong: ['bucket 6, PSL 3', 'bucket 3, PSL 0'],
        why: function (d, a) { return 'A, B and C fill buckets 2, 3, 4 and D takes 5. E starts at 3 and meets B (PSL 1, E at 0), C (PSL 2, E at 1) and then D (PSL 1, E at 2). Only D is poorer than E, so E takes bucket 5 and D moves to 6: ' + a + ' (slides 74 and 75). Linear probing would put E in bucket 6 with PSL 3.'; } },
      { short: 'Early exit of a search', ref: '18.4', pos: 2, data: { m: SLIDE_RH.m, items: SLIDE_RH.items, target: { key: 'Z', home: 3 } },
        prompt: 'In that table Z is not stored and its home is bucket 3. How many buckets does the Robin Hood search read before it can answer \u201cabsent\u201d?',
        solve: function (d) { var t = P.robinInsertAll(d.m, d.items).table; return P.robinFind(t, d.target.home, 'Z').probes; }, wrong: ['5', '3'].map(String),
        why: function (d, a) { return 'The search reads buckets 3, 4, 5 and 6. At bucket 6 the resident D has PSL 2, below the search distance 3, so Z cannot be further on: ' + a + ' buckets (slides 79 and 80). Linear probing must continue to the empty bucket 7, which is a fifth read.'; } }
    ],
    hop: [
      { short: 'Circular neighborhood', ref: '18.5', pos: 1, data: { mode: 'bitmap', m: 8, H: 4, home: 6, bitmap: 15 },
        prompt: 'A table has 8 buckets and H = 4. Which four buckets form the neighborhood of home bucket 6?',
        solve: function (d) { return P.hopPositions(15, d.home, d.H, d.m).join(', '); }, wrong: ['6, 7, 8, 9', '2, 3, 4, 5'],
        why: function (d, a) { return 'The neighborhood is the offsets 0 to 3 from the home, taken modulo 8: ' + a + ' (slides 86 to 88). There is no bucket 8 or 9, and the neighborhood never runs backwards.'; } },
      { short: 'Decode a bitmap', ref: '18.5', pos: 2, data: { mode: 'bitmap', m: 8, H: 4, home: 6, bitmap: 11 },
        prompt: 'The hop bitmap of home bucket 6 is 1011, with offset 0 as the right-most digit, H = 4 and m = 8. Which buckets does it mark?',
        solve: function (d) { return P.hopPositions(d.bitmap, d.home, d.H, d.m).join(', '); }, wrong: ['6, 0, 1', '6, 7, 9'],
        why: function (d, a) { return 'Bits 0, 1 and 3 are set, so the offsets are 0, 1 and 3 and the buckets are 6, 7 and (6 + 3) mod 8 = 1: ' + a + ' (slides 88 and 89). Reading the digits from the left gives offsets 0, 2 and 3; forgetting the wrap gives bucket 9.'; } },
      { short: 'A hop makes room', ref: '18.5', pos: 1, data: { m: 10, H: 4, items: items([['A', 3], ['B', 4], ['C', 5], ['D', 6], ['E', 3]]) },
        prompt: 'A 10-bucket Hopscotch table with H = 4 receives A (home 3), B (home 4), C (home 5), D (home 6) and then E (home 3). What happens to E?',
        solve: function (d) { var s = P.hopInsertAll(d.m, d.H, d.items), h = s.hops[0]; return h ? h.key + ' hops from ' + h.from + ' to ' + h.to + ', E takes ' + h.from : 'E is placed without a hop'; },
        wrong: ['E goes to bucket 7, outside its neighborhood', 'the table resizes'],
        why: function (d, a) { return 'The first empty bucket is 7, but the neighborhood of 3 ends at 6. Looking back from 7, bucket 4 holds B whose home is 4, so B may move to 7 (offset 3 < 4). That frees bucket 4 for E: ' + a + ' (slides 91 to 94). A key outside its neighborhood would break the invariant.'; } },
      { short: 'Probes of a lookup', ref: '18.5', pos: 0, data: { m: 10, H: 4, items: items([['A', 3], ['B', 4], ['C', 5], ['D', 6], ['E', 3]]), target: { key: 'E', home: 3 } },
        prompt: 'After those five insertions E is looked up through the hop bitmap of its home bucket 3. How many buckets does the lookup compare?',
        solve: function (d) { var s = P.hopInsertAll(d.m, d.H, d.items); return P.hopFind(s, d.target.home, d.target.key, d.H).probes; }, wrong: ['4', '1'],
        why: function (d, a) { return 'Bucket 3\u2019s bitmap is 0011, so only two bits are set: offset 0 is A in bucket 3 (no match) and offset 1 is E in bucket 4, so ' + a + ' buckets (slides 89 and 90). The bound is H = 4, but the bitmap usually saves probes.'; } }
    ],
    quality: [
      { short: 'One bit in, how many out', ref: '18.6', pos: 1, data: { hash: 'mixer', x: 1, bit: 0, samples: 0 },
        prompt: 'The lecture\u2019s hash32 mixer hashes x = 0 and x = 1, which differ in one input bit. How many of the 32 output bits differ?',
        solve: function (d) { return P.avalanche(d.hash, 0, 0).changed; }, wrong: ['1', '16'],
        why: function (d, a) { return 'hash32(0) = 0 and hash32(1) = 1 753 845 952, which differ in ' + a + ' bits (slides 110 and 111). One input bit does not change just one output bit, but this single pair is not the average; the goal is about 16 bits over many keys, not exactly 16 every time.'; } },
      { short: 'Multiply-only hash', ref: '18.7', pos: 2, data: { hash: 'toy', x: 5, bit: 8, samples: 2000 },
        prompt: 'The toy hash of slide 128 is (x \u00d7 0x9E3779B1) mod 2' + '\u00b3\u00b2. Flip input bit 8 of many keys starting at 5. Which output bits ever change?',
        solve: function (d) { var v = P.avalancheAverage(d.hash, d.x, d.bit, d.samples); return 'only bits ' + v.lowest + ' to 31'; }, wrong: ['any of the 32 bits', 'only bit 8'],
        why: function (d, a) { return 'A product carries upwards only, so flipping input bit 8 can never change an output bit below 8; the run shows ' + a + ' (slide 128). Its avalanche matrix has zeros there instead of 0.5, so it would fail the test the slide sets up.'; } },
      { short: 'Counting sparse keys', ref: '18.7', pos: 2, data: { mode: 'sparse', k: 2 },
        prompt: 'A sparse test uses 32-bit keys with exactly 2 bits set. How many such keys are there?',
        solve: function (d) { return P.choose(32, d.k); }, wrong: ['64', '992'],
        why: function (d, a) { return 'Choose which 2 of the 32 positions hold a 1: 32 \u00d7 31 \u00f7 2 = ' + a + ' (slide 123). Counting ordered pairs gives 992, and 64 is 32 \u00d7 2.'; } },
      { short: 'Cost of the avalanche test', ref: '18.7', pos: 1, data: { mode: 'calls', bits: 32, runs: 5000 },
        prompt: 'The avalanche_correlation of slide 127 is run with num_bits = 32 and samples = 5000. How many times is hash_fn called?',
        solve: function (d) { return P.avalancheCalls(d.runs, d.bits); }, wrong: ['160000', '5120000'],
        why: function (d, a) { return 'Each sample calls hash_fn once for the key and once for each of the 32 flipped keys: 5000 \u00d7 33 = ' + a + ' calls (slides 127 and 128). The inner loop over output bits does not call the hash, so the lecture\u2019s num_bits\u00b2 factor applies to cheap bit tests, not to T_hash.'; } }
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
  var counter = 0, PRIMES = [11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97];
  function reverseBits(n, w) { return parseInt(bits(n, w).split('').reverse().join(''), 2); }
  var GEN = {
    universal: function () {
      for (;;) {
        var p = PRIMES[rnd(PRIMES.length)], m = 2 + rnd(8), a = 1 + rnd(p - 1), b = rnd(p), x = rnd(p);
        var g = P.cwField(x, a, b, p), ans = P.cw(x, a, b, p, m), alt = (a * x + b) % m;
        var wrong = distinct(String(ans), [g, alt, Math.floor(g / m)], 2);
        if (g < m || wrong.length < 2) continue;
        return { short: 'New Carter\u2013Wegman bucket', ref: '18.3', gen: true, pos: rnd(3), data: { p: p, m: m, a: a, b: b, x: x },
          prompt: 'With p = ' + p + ', m = ' + m + ', a = ' + a + ' and b = ' + b + ', which bucket does x = ' + x + ' receive?',
          solve: function (d) { return P.cw(d.x, d.a, d.b, d.p, d.m); }, wrong: wrong,
          why: function (d, ans2) { return a + ' \u00d7 ' + x + ' + ' + b + ' = ' + (a * x + b) + '; mod ' + p + ' gives ' + g + '; mod ' + m + ' gives bucket ' + ans2 + '. The value ' + g + ' is the field element, and reducing by ' + m + ' before ' + p + ' would give ' + alt + '.'; } };
      }
    },
    matrix: function () {
      for (;;) {
        var u = 4 + rnd(3), b = 2 + rnd(2), rows = [], x = 1 + rnd(Math.pow(2, u) - 1), k;
        for (k = 0; k < b; k++) rows.push(1 + rnd(Math.pow(2, u) - 1));
        var h = P.matrix(rows, x, u), rev = reverseBits(h, b), wrong = distinct(String(h), [rev, (Math.pow(2, b) - 1) ^ h, P.parity(rows[0] & x)], 2);
        if (rev === h || wrong.length < 2) continue;
        return { short: 'New GF(2) hash', ref: '18.2', gen: true, pos: rnd(3), data: { u: u, rows: rows, x: x },
          prompt: 'A matrix hash has the rows ' + rows.map(function (r) { return bits(r, u); }).join(' and ') + ' (row 1 gives output bit y1) and the key x = ' + bits(x, u) + '. What is the output as an integer?',
          solve: function (d) { return P.matrix(d.rows, d.x, d.u); }, wrong: wrong,
          why: function (d, ans) { return 'Each output bit is the XOR of the key bits a row selects: ' + rows.map(function (r, i) { return 'row ' + (i + 1) + ' gives ' + P.parity(r & x); }).join(', ') + ', so the output bits y' + b + '\u2026y1 are ' + bits(h, b) + ' = ' + ans + '. The reverse order would give ' + rev + '.'; } };
      }
    },
    robin: function () {
      for (;;) {
        var m = 6 + rnd(7), home = rnd(m), index = rnd(m);
        if (index >= home && rnd(2)) continue;
        var ans = P.psl(home, index, m), wrong = distinct(String(ans), [(index - home < 0 ? MINUS + (home - index) : index - home), m - ans, ans + 1, ans - 1 < 0 ? ans + 2 : ans - 1], 2);
        if (wrong.length < 2) continue;
        return { short: 'New circular PSL', ref: '18.4', gen: true, pos: rnd(3), data: { mode: 'psl', m: m, home: home, index: index },
          prompt: 'A table has ' + m + ' buckets. A key with home bucket ' + home + ' is stored in bucket ' + index + '. What is its PSL?',
          solve: function (d) { return P.psl(d.home, d.index, d.m); }, wrong: wrong,
          why: function (d, a) { return 'PSL = (' + index + ' ' + MINUS + ' ' + home + ' + ' + m + ') mod ' + m + ' = ' + a + ', the number of steps forward from the home, wrapping at the end of the table (slide 69). ' + (index < home ? 'A plain difference would be ' + MINUS + (home - index) + ', which a distance cannot be.' : 'Here no wrap is needed.'); } };
      }
    },
    hop: function () {
      for (;;) {
        var m = 6 + rnd(7), H = 3 + rnd(3), home = rnd(m), bitmap = 1 + rnd(Math.pow(2, H) - 1);
        var ans = P.hopPositions(bitmap, home, H, m).join(', '), left = [];
        for (var k = 0; k < H; k++) if (Math.floor(bitmap / Math.pow(2, H - 1 - k)) % 2) left.push((home + k) % m);
        var nowrap = []; for (var j = 0; j < H; j++) if (Math.floor(bitmap / Math.pow(2, j)) % 2) nowrap.push(home + j);
        var wrong = distinct(ans, [left.sort(function (p, q) { return p - q; }).join(', '), nowrap.join(', ')], 2);
        if (wrong.length < 2) continue;
        return { short: 'New bitmap decode', ref: '18.5', gen: true, pos: rnd(3), data: { mode: 'bitmap', m: m, H: H, home: home, bitmap: bitmap },
          prompt: 'The hop bitmap of home bucket ' + home + ' is ' + bits(bitmap, H) + ' (offset 0 is the right-most digit), H = ' + H + ' and the table has ' + m + ' buckets. Which buckets does it mark?',
          solve: function (d) { return P.hopPositions(d.bitmap, d.home, d.H, d.m).join(', '); }, wrong: wrong,
          why: function (d, a) { return 'The set bits are the offsets of the 1 digits counted from the right, and each bucket is (home + offset) mod ' + m + ': ' + a + '. Counting offsets from the left, or forgetting the wrap, gives the other lists.'; } };
      }
    }
  };

  /* ---------- the five experiments ---------- */
  function mount(id) {
    var section = document.querySelector('[data-experiment="' + id + '"]');
    if (!section) return;
    var form = section.querySelector('form'), canvas = section.querySelector('canvas'), msg = section.querySelector('[data-own-msg]'), fields = {};
    form.querySelectorAll('[data-own]').forEach(function (el) { fields[el.getAttribute('data-own')] = el; });
    function v(k) { return fields[k].value; }
    function read() {
      var p, m, x, k;
      if (id === 'universal') {
        p = num(v('p'), 'p', 2, 2147483647); m = num(v('m'), 'Table size m', 1, p);
        if (!P.isPrime(p)) throw new Error('p must be a prime number such as 101.');
        var ys0 = String(v('y')).trim(), y0 = ys0 === '' ? null : num(ys0, 'Key y', 0, p - 1);
        if (y0 === num(v('x'), 'Key x', 0, p - 1)) throw new Error('Keys x and y must be different.');
        return { p: p, m: m, a: num(v('a'), 'a', 1, p - 1), b: num(v('b'), 'b', 0, p - 1), x: num(v('x'), 'Key x', 0, p - 1), y: y0, exact: true };
      }
      if (id === 'matrix') {
        var xs = bin(v('x'), 'x'), u = xs.length, ys = String(v('y')).trim() === '' ? null : bin(v('y'), 'y', u), rows = String(v('rows')).split(',').map(function (r) { return bin(r, 'Each row', u); });
        if (rows.length > 8) throw new Error('Give 1 to 8 rows.');
        return { u: u, x: parseInt(xs, 2), y: ys === null ? null : parseInt(ys, 2), rows: rows.map(function (r) { return parseInt(r, 2); }) };
      }
      if (id === 'robin') {
        m = num(v('m'), 'Capacity', 3, 16);
        return { m: m, items: pairs(v('items'), 'The keys', m, m - 1), target: lookupKey(v('target'), m) };
      }
      if (id === 'hop') {
        m = num(v('m'), 'Capacity', 3, 16); var H = num(v('H'), 'Neighborhood H', 1, Math.min(m, 8));
        return { m: m, H: H, items: pairs(v('items'), 'The keys', m, m - 1), target: lookupKey(v('target'), m) };
      }
      x = num(v('x'), 'x', 0, 4294967295); k = num(v('bit'), 'Input bit', 0, 31);
      return { hash: v('hash') === 'toy multiply' ? 'toy' : 'mixer', x: x, bit: k, samples: num(v('samples'), 'Samples', 1, 2000) };
    }
    function calc() {
      try {
        var s = SCENE[id](read());
        msg.textContent = 'Computed from your input.';
        draw(canvas, s, '', 1);
      } catch (e) {
        msg.textContent = e.message;
        draw(canvas, { input: { lines: ['Input needs attention.'] }, result: null }, '', 0);
      }
    }
    var challenges = ROWS[id].map(function (row, i) { return build(id, i + 1, row, canvas); });
    var def = {
      id: id, title: section.querySelector('h2').textContent, card: section.querySelector('.challenge'), challenges: challenges,
      setup: function (c) { c.stage(); }, sandbox: calc,
      lock: function (on) { form.querySelectorAll('input, select, button').forEach(function (el) { el.disabled = on; }); }
    };
    if (GEN[id]) def.generate = function () { return build(id, ++counter, GEN[id](), canvas); };
    window.Lab.experiment(def);
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    form.addEventListener('keydown', function (e) { if (e.key === 'Enter') e.preventDefault(); });
    ['input', 'change'].forEach(function (type) { form.addEventListener(type, function () { if (!section.querySelector('.challenge .ch-go')) calc(); }); });
  }
  ['universal', 'matrix', 'robin', 'hop', 'quality'].forEach(mount);
}());
