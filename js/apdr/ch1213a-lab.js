/* APDR Chapter 1213a: live advanced complexity sandboxes and challenges. */
(function () {
  'use strict';
  var M = window.APDR1213A;
  if (!M) { console.error('ch1213a-physics.js did not load'); return; }
  var specs = {
    amortised: {
      ref: '12.1', max: 1024,
      rows: [
        ['Resize event', 'In a doubling array, what causes one expensive append?', 'A full array must be copied', 'Every append is copied', 'Every append sorts the array', 'A full array must be copied', 'When capacity is full, allocate a larger array and copy the existing entries.'],
        ['Total copies', 'Starting at capacity 1, how many old entries are copied before capacity reaches 16?', '15', '16', '31', '15', 'The copied lengths are 1 + 2 + 4 + 8 = 15.'],
        ['Sequence bound', 'For n appends to a doubling array, what is the total asymptotic work?', 'O(n)', 'O(log n)', 'O(n²)', 'O(n)', 'There are n inserts and fewer than 2n copied entries overall.'],
        ['Per append', 'For a doubling array, what is the amortised cost class per append?', 'O(1)', 'O(log n)', 'O(n)', 'O(1)', 'Divide an O(n) sequence total by n operations.']
      ]
    },
    bounds: {
      ref: '12.3', max: 1000000,
      rows: [
        ['Strict bound', 'If f(n)/g(n) tends to zero, which relation follows?', 'f ∈ o(g)', 'f ∈ Θ(g)', 'f ∈ ω(g)', 'f ∈ o(g)', 'A zero ratio limit means f grows strictly slower.'],
        ['Tight bound', 'Classify 3n² + 5n + 7 tightly.', 'Θ(n²)', 'O(n³) only', 'o(n²)', 'Θ(n²)', 'The positive quadratic term supplies both eventual bounds.'],
        ['Upper bound', 'Does f ∈ O(g) say f equals g?', 'No', 'Yes, exactly', 'Only when n is small', 'No', 'O is an eventual upper bound and can be loose.'],
        ['Cost case', 'Does Big O notation by itself say whether the bound is for the worst, average or best case?', 'No', 'Yes, always the worst case', 'Yes, always the average case', 'No', 'Name which cost function is being bounded.']
      ]
    },
    master: {
      ref: '12.4', max: 20,
      rows: [
        ['Mergesort', 'For 2T(n/2)+Θ(n), what is the total class?', 'Θ(n log n)', 'Θ(n)', 'Θ(n²)', 'Θ(n log n)', 'Each level costs Θ(n) and there are Θ(log n) levels.'],
        ['Unequal branches', 'Does the classic Master form directly fit T(n/2)+T(n/3)+n?', 'No', 'Yes, with a=2', 'Only if n is even', 'No', 'The branches have different division factors.'],
        ['Critical exponent', 'For 4T(n/2)+n, what is log₂ 4?', '2', '1', '4', '2', 'The leaf-growth function is n², which dominates the linear combine work.'],
        ['Extra log', 'What does a recursion tree give for 2T(n/2)+n log n?', 'Θ(n log² n)', 'Θ(n log n)', 'Θ(n²)', 'Θ(n log² n)', 'Level totals decrease by a linear sequence of log factors; summing gives the square.']
      ]
    },
    cpython: {
      ref: '13.2', max: 32,
      rows: [
        ['CPU threads', 'On a standard GIL build, how many threads execute Python bytecode at once?', 'One', 'All available cores', 'None', 'One', 'The GIL serialises Python bytecode execution between threads.'],
        ['I/O tasks', 'Why can threads still help with blocking I/O?', 'Waiting can overlap', 'The GIL disappears', 'I/O becomes CPU work', 'Waiting can overlap', 'A thread can wait while another makes progress.'],
        ['Reference cycle', 'Can reference counting alone reclaim an unreachable cycle?', 'No', 'Yes, immediately', 'Only if slotted', 'No', 'The internal references keep counts above zero; cycle collection handles this.'],
        ['Slots', 'What storage may __slots__ avoid?', 'Per-instance __dict__', 'The object itself', 'The type pointer', 'Per-instance __dict__', 'Slots can remove the ordinary instance dictionary when the class layout allows it.']
      ]
    },
    parallel: {
      ref: '13.5', max: 256,
      rows: [
        ['Amdahl limit', 'If 5% is serial, what is the limiting speedup?', '20', '5', '100', '20', 'As N grows, the limit is 1/s = 1/0.05.'],
        ['Amdahl example', 'For s=0.01 and N=100, what speedup is predicted?', 'About 50.25', 'About 99', 'Exactly 100', 'About 50.25', '1/(0.01+0.99/100)=1/0.0199≈50.25.'],
        ['Gustafson', 'For p=0.99 and N=100, what scaled speedup is predicted?', '99.01', '50.25', '100.99', '99.01', '1−0.99+0.99·100=99.01.'],
        ['Model choice', 'Which law assumes a fixed problem size?', 'Amdahl', 'Gustafson', 'Neither', 'Amdahl', 'Gustafson scales the workload as the processor count grows.']
      ]
    }
  };
  function escapeHtml(s) { return String(s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function sup(n) { return String(n).replace(/\d/g, function (d) { return '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]; }); }
  function mount(id) {
    var spec = specs[id], section = document.querySelector('[data-experiment="' + id + '"]');
    if (!spec || !section) return;
    var form = section.querySelector('form'), input = form && form.querySelector('[data-f]');
    var msg = form && form.querySelector('[data-own-msg]'), canvas = section.querySelector('canvas');
    if (!form || !input || !canvas) return;
    var state = { lines: [], guess: '', revealed: false };
    function draw() {
      if (!canvas.getContext) return;
      var ctx = canvas.getContext('2d'); if (!ctx) return;
      var w = canvas.width = Math.max(320, canvas.clientWidth || 600), h = canvas.height = Math.max(240, canvas.clientHeight || 336);
      var css = getComputedStyle(document.body);
      ctx.fillStyle = css.getPropertyValue('--paper').trim() || '#fff'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = css.getPropertyValue('--ink').trim() || '#10243d'; ctx.font = '600 15px ui-monospace, monospace';
      state.lines.forEach(function (line, i) { ctx.fillText(line, 18, 38 + i * 30, w - 36); });
      if (state.guess) { ctx.fillStyle = css.getPropertyValue('--course').trim() || '#00529b'; ctx.fillText('Prediction: ' + state.guess, 18, h - 26, w - 36); }
    }
    function calculate() {
      var raw = input.value.trim(), n = Number(raw);
      if (!/^\d+$/.test(raw) || n < 1 || n > spec.max) {
        msg.textContent = 'Enter a whole number from 1 to ' + spec.max.toLocaleString('en-US') + '.';
        state.lines = ['Input must be an integer from 1 to ' + spec.max.toLocaleString('en-US') + '.']; draw(); return;
      }
      msg.textContent = 'Live result for n = ' + n + '.'; state.guess = '';
      if (id === 'amortised') {
        var am = M.amortised(n);
        state.lines = ['appends = ' + n, 'resize events = ' + am.resizes, 'old entries copied = ' + am.copies, 'total actual operations ≤ ' + am.operations];
      } else if (id === 'bounds') {
        var bd = M.bounds(n);
        state.lines = ['f(n) = n log₂ n ≈ ' + Math.round(bd.f), 'g(n) = n¹·⁵ ≈ ' + Math.round(bd.g), 'ratio f/g ≈ ' + bd.ratio.toFixed(4), 'as n grows, ratio → 0'];
      } else if (id === 'master') {
        var tree = M.recursionTree(n);
        state.lines = ['model: mergesort, T(N) = 2T(N/2) + Θ(N)', 'levels L = ' + n + ', size N = 2' + sup(n) + ' = ' + tree.size.toLocaleString('en-US'), 'work per level ≈ N = ' + tree.perLevel.toLocaleString('en-US'), 'tree total ≈ N × L = ' + tree.total.toLocaleString('en-US')];
      } else if (id === 'cpython') {
        var g = M.gil(n);
        state.lines = ['threads = ' + n + ', each runs cpu_work (10⁷ steps)', 'total loop steps = ' + g.iterations.toLocaleString('en-US'), 'GIL: elapsed ≈ ' + g.gilTime + ' × one run (speedup 1×)', 'ideal ' + n + ' cores ≈ ' + g.idealTime + ' × one run (needs processes)', 'I/O waits overlap: ≈ ' + g.ioOverlapped + ' unit, not ' + g.ioSequential];
      } else {
        state.lines = ['workers N = ' + n, 'Amdahl, s=0.05: ' + M.amdahl(0.05, n).toFixed(2) + '× (limit 20×)', 'Amdahl, s=0.01: ' + M.amdahl(0.01, n).toFixed(2) + '× (limit 100×)', 'Gustafson, p=0.99: ' + M.gustafson(0.99, n).toFixed(2) + '×'];
      }
      draw();
    }
    function challenge(row, index) {
      var options = [[row[2], row[2]], [row[3], row[3]], [row[4], row[4]]], shift = index % options.length;
      options = options.slice(shift).concat(options.slice(0, shift));
      return { id: id + '-' + (index + 1), short: row[0], ref: spec.ref, prompt: row[1], options: options, answer: row[2], why: '<p>' + escapeHtml(row[6]) + '</p>', stage: function () { state.lines = [row[1], 'Choose your prediction on the card.']; state.guess = ''; state.revealed = false; draw(); }, preview: function (choice) { state.guess = choice; draw(); }, reveal: function () { state.revealed = true; state.lines = [row[1], row[6], 'Answer: ' + row[2]]; draw(); return Promise.resolve(); } };
    }
    Lab.experiment({ id: id, title: section.querySelector('h2').textContent, card: section.querySelector('.challenge'), challenges: spec.rows.map(challenge), setup: function (c) { c.stage(); }, sandbox: calculate, lock: function (on) { form.querySelectorAll('input,button,select').forEach(function (e) { e.disabled = on; }); } });
    form.addEventListener('input', function () { if (!section.querySelector('.challenge .ch-go')) calculate(); });
  }
  Object.keys(specs).forEach(mount);
}());
