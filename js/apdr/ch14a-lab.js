/* APDR 14a: live run detection, minrun extension, merge-policy and node-power lab (Lecture 14a, slides 34, 52-55, 66, 69, 71, 94). */
(function () {
  'use strict';
  var M = window.APDR14A;
  if (!M) { console.error('ch14a-physics.js did not load'); return; }
  /* Each row: short name, prompt, right answer, two wrong answers, starting list, why. runs rows carry the minrun in extra. */
  var FOUR = [9,10,11,12, 5,6,7,8, 1,2,3,4, -3,-2,-1,0];
  var defs = {
    runs: { ref: '14.7', rows: [
      ['One run', 'How many natural runs does the detector find in [1, 2, 2, 5, 8]?', '1', '2', '5', [1,2,2,5,8], 1,
        'Slide 34 continues an ascending run while a[i] ≤ a[i + 1], so the equal pair 2, 2 does not start a new run. The whole list is one run of length 5; counting the repeated 2 as a break is the usual slip.'],
      ['Strict descent', 'How many runs does the detector find in [7, 5, 3, 4, 6]?', '2', '3', '1', [7,5,3,4,6], 1,
        '7 > 5 > 3 is one strictly descending run, which the detector reverses to 3, 5, 7. Then 4, 6 is the second run. A drop inside a descending stretch is not a new run.'],
      ['Equal boundary', 'What is the first run the slide 34 detector finds in [2, 2, 1]?', '[2, 2] ascending', '[2, 2, 1] descending', '[2] then [2, 1] descending', [2,2,1], 1,
        'The direction test is a[i] > a[i + 1]; at the start 2 > 2 is false, so the detector takes the ascending branch and stops before the 1. Only strict descents count as descending, so equal keys are never reversed.'],
      ['Run extension', 'A run has length 3 and minrun is 6. How many of the following items does insertion extension pull into it?', '3', '6', '9', [1,2,3,0,4,5,6,7,8], 6,
        'Slide 53 sets hi = min(lo + minrun − 1, n − 1), so the run grows to exactly minrun = 6 items: the three natural ones plus 3 more (0, 4, 5), placed by insertion. Pulling in 6 or 9 would overshoot minrun.']
    ]},
    policies: { ref: '14.8', rows: [
      ['Adjacent only', 'Why may a merge policy combine only adjacent runs?', 'To preserve the original order of equal keys', 'To reduce every merge to one comparison', 'To keep the run count fixed', [1,4,2,3,5,6], 0,
        'A stable merge may only reorder items inside the two runs it combines. Merging non-adjacent runs would move records past the runs between them, which can reorder equal keys. Adjacency does not limit comparisons or keep the run count fixed.'],
      ['Timsort invariant', 'Runs of length X = 3, Y = 5, Z = 8 are on the stack. Does |Z| > |Y| + |X| hold?', 'No', 'Yes', 'Only when equal keys occur', [11,12,13, 6,7,8,9,10, 1,2,3,4,5,6,7,8], 0,
        '|Y| + |X| = 5 + 3 = 8, and 8 > 8 is false, so slide 52 merges: X is shorter than Z, so X and Y become 8 items and then the two 8s merge. Equal lengths already violate the invariant; keys play no part.'],
      ['Merge count', 'How many merge operations combine four detected runs into one?', '3', '4', '2', [1,3,2,4,3,5,4,6], 0,
        'Each merge joins two runs into one, so four runs need exactly 3 merges under every policy. Policies change which runs meet and what the merges cost, not how many there are.'],
      ['Comparison count', 'How many element comparisons does the stable merge of [1, 4, 7] and [2, 3, 8] make?', '5', '6', '3', [1,4,7,2,3,8], 0,
        'Slide 55 compares one pair per output item until a run is empty: 1 v 2, 4 v 2, 4 v 3, 4 v 8, 7 v 8. That is 5 comparisons; the 8 is then copied with no comparison, so the answer is not 6.']
    ]},
    powers: { ref: '14.8', rows: [
      ['Equal weights', 'Four runs each have length 4. Which powers does the slide 66 routine give the three adjacent pairs?', '4, 4, 4', '3, 3, 3', '2, 1, 2', FOUR, 0,
        'Each pair has combined size 8, so the shift loop counts 3; the balance 4/8 = 0.5 exceeds 0.4, so 1 is added: power 4 for every pair. Forgetting the balance bonus gives 3, 3, 3.'],
      ['Merge on higher power', 'Runs of length 2, 5, 5 arrive. The slide 66 powers are 2 for (2, 5) and 4 for (5, 5). Slide 71 merges while top power ≤ new power. What happens when the third run arrives?', 'The first two runs merge before the third is pushed', 'The last two runs merge', 'Nothing merges until the end', [8,9,1,2,3,4,5,1,2,3,4,5], 0,
        'The stack top carries power 2 (the boundary after run 1) and the new boundary has power 4. Since 2 ≤ 4, the top run merges with the one below it (2 + 5 = 7 items) before the new run is pushed.'],
      ['Entropy', 'Two runs of length 4 make the whole input. What is the run-length entropy H?', '1 bit', '2 bits', '0 bits', [5,6,7,8,1,2,3,4], 0,
        'Each run holds 4/8 = 1/2 of the items, so H = 2 · (1/2) · log₂ 2 = 1 bit. 0 bits would mean a single run; 2 bits needs four equal runs.'],
      ['Merge cost order', 'Runs of sizes 2, 2 and 4 are merged adjacent-first. Which order has the smaller total of merged sizes?', '(2 + 2) first: 4 + 8 = 12', '(2 + 4) first: 6 + 8 = 14', 'Both cost the same', [5,6,1,2,0,1,2,3], 0,
        'Merge cost is the sum of the sizes at the internal merge nodes. Merging the two small runs first costs 4 + 8 = 12; merging the 2 with the 4 first costs 6 + 8 = 14. Order matters even though the output is the same.']
    ]}
  };
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]); }); }
  function read(input) {
    var raw = input.value.trim(), parts = raw.split(',');
    if (!raw || parts.length < 2 || parts.length > 16 || parts.some(function (x) { return !/^-?\d+$/.test(x.trim()); })) throw new Error('Enter 2–16 comma-separated integers from −99 to 999.');
    var a = parts.map(function (x) { return Number(x.trim()); });
    if (a.some(function (x) { return x < -99 || x > 999; })) throw new Error('Keep each integer between −99 and 999.');
    return a;
  }
  function readMinrun(input) {
    var raw = input.value.trim();
    if (!/^\d+$/.test(raw) || Number(raw) < 1 || Number(raw) > 16) throw new Error('minrun must be a whole number from 1 to 16.');
    return Number(raw);
  }
  function paint(canvas, lines, guess) {
    if (!canvas || !canvas.getContext) return;
    var c = canvas.getContext('2d'); if (!c) return;
    var w = canvas.width = Math.max(320, canvas.clientWidth || 600), h = canvas.height = Math.max(240, canvas.clientHeight || 336), css = getComputedStyle(document.body);
    c.fillStyle = css.getPropertyValue('--paper').trim() || '#fff'; c.fillRect(0, 0, w, h);
    var longest = lines.reduce(function (m, l) { return Math.max(m, l.length); }, 1), step = Math.min(26, Math.max(12, (h - 56) / Math.max(1, lines.length))),
      size = Math.max(10, Math.min(14, Math.floor(step * 0.8), Math.floor((w - 32) / (longest * 0.6))));
    c.fillStyle = css.getPropertyValue('--ink').trim() || '#10243d'; c.font = '600 ' + size + 'px ui-monospace, monospace';
    lines.forEach(function (x, i) { c.fillText(x, 16, 24 + i * step, w - 32); });
    if (guess) { c.fillStyle = css.getPropertyValue('--course').trim() || '#00529b'; c.fillText('Prediction: ' + guess, 16, h - 18, w - 32); }
  }
  function arr(a) { return '[' + a.join(', ') + ']'; }
  function policyLine(name, p) {
    return [name + ': ' + p.events.length + ' merges · ' + p.comparisons + ' comparisons · merged size ' + p.cost,
      '   merges (left + right): ' + (p.events.length ? p.events.map(function (e) { return e.left + '+' + e.right; }).join(', ') : 'none')];
  }
  function resultLines(id, a, extra) {
    var f = extra && extra.fast ? M.computePowerFast : M.computePower, r = M.analyze(a, f), lines = ['Input: ' + arr(a)];
    if (id === 'runs') {
      lines.push('Natural runs: ' + r.runs.length + ' · inversions: ' + r.inversions);
      r.runs.forEach(function (x, i) { lines.push('run ' + (i + 1) + ' · ' + (x.direction === 'nondecreasing' ? 'nondecreasing' : 'descending, reversed') + ' · ' + arr(x.values)); });
      var minrun = extra && extra.minrun ? extra.minrun : 1, e = M.extendRuns(a, minrun);
      lines.push('minrun ' + minrun + ' (slide 53): run lengths ' + e.runs.map(function (x) { return x.values.length + (x.added ? ' (+' + x.added + ')' : ''); }).join(', '));
      lines.push('Array after reversal and extension: ' + arr(e.array));
    } else if (id === 'policies') {
      lines.push('Natural run lengths: ' + r.sizes.join(', ') + ' (minrun extension left out)');
      lines = lines.concat(policyLine('Merge as you go (baseline)', r.left), policyLine('Timsort rule (slide 52)', r.timsort), policyLine('Power rule (slides 69, 71)', r.powersort));
      lines.push('Sorted result: ' + arr(r.timsort.values));
    } else {
      lines.push('Run lengths: ' + r.sizes.join(', ') + ' · entropy H = ' + r.entropy.toFixed(3) + ' bits');
      lines.push((extra && extra.fast ? 'Slide 94' : 'Slide 66') + ' boundary powers: ' + (r.powers.length ? r.powers.join(', ') : 'none (one run)'));
      r.powersort.pushes.forEach(function (p, i) { lines.push('push run ' + (i + 1) + ' (size ' + p.size + ') · new power ' + (i ? p.power : '0 (first)') + ' · merged ' + p.merges + ' first'); });
      lines.push('Total: ' + r.powersort.events.length + ' merges · ' + r.powersort.comparisons + ' comparisons · merged size ' + r.powersort.cost);
    }
    return lines;
  }
  function costLines(a) {
    var r = M.detectRuns(a).map(function (x) { return x.values; }), ab = M.merge(r[0], r[1]).values, bc = M.merge(r[1], r[2]).values;
    var first = ab.length + M.merge(ab, r[2]).values.length, second = bc.length + M.merge(r[0], bc).values.length;
    return ['Input: ' + arr(a), 'Run sizes: ' + r.map(function (x) { return x.length; }).join(', '),
      'Runs 1 + 2 first: ' + ab.length + ' + ' + (ab.length + r[2].length) + ' = ' + first,
      'Runs 2 + 3 first: ' + bc.length + ' + ' + (bc.length + r[0].length) + ' = ' + second];
  }
  function mount(id) {
    var section = document.querySelector('[data-experiment="' + id + '"]'), def = defs[id]; if (!section) return;
    var form = section.querySelector('form'), input = form.querySelector('[data-own="list"]'), minInput = form.querySelector('[data-own="minrun"]'),
      routine = form.querySelector('[data-own="routine"]'), msg = form.querySelector('[data-own-msg]'), canvas = section.querySelector('canvas');
    form.addEventListener('submit', function (event) { event.preventDefault(); });
    function calculate() {
      try {
        var a = read(input), extra = {};
        if (minInput) extra.minrun = readMinrun(minInput);
        if (routine) extra.fast = routine.value === 'fast';
        msg.textContent = 'Live result from the values above.'; paint(canvas, resultLines(id, a, extra));
      } catch (e) { msg.textContent = e.message; paint(canvas, ['Input needs attention.']); }
    }
    var challenges = def.rows.map(function (row, index) {
      var choices = [[row[2], row[2]], [row[3], row[3]], [row[4], row[4]]], shift = index % choices.length;
      choices = choices.slice(shift).concat(choices.slice(0, shift));
      var start = 'Starting values: ' + arr(row[5]);
      return { id: id + '-' + (index + 1), short: row[0], ref: def.ref, prompt: row[1], options: choices, answer: row[2],
        why: '<p>' + esc(row[7]) + '</p>',
        stage: function () { paint(canvas, [start, 'Make a prediction on the card.']); },
        preview: function (choice) { paint(canvas, [start], choice); },
        reveal: function () { paint(canvas, id === 'powers' && index === 3 ? costLines(row[5]) : resultLines(id, row[5], { minrun: row[6] })); return Promise.resolve(); }
      };
    });
    Lab.experiment({ id: id, title: section.querySelector('h2').textContent, card: section.querySelector('.challenge'), challenges: challenges,
      setup: function (c) { c.stage(); }, sandbox: calculate,
      lock: function (locked) { form.querySelectorAll('input,select,button').forEach(function (x) { x.disabled = locked; }); }
    });
    /* The styled dropdown fires only change, not input, so listen for both. */
    ['input', 'change'].forEach(function (ev) { form.addEventListener(ev, function () { if (!section.querySelector('.challenge .ch-go')) calculate(); }); });
  }
  Object.keys(defs).forEach(mount);
})();
