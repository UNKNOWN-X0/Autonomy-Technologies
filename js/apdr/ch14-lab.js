/* APDR 14: live search and sorting traces. */
(function () {
  'use strict';
  var M = window.APDR14;
  if (!M) { console.error('ch14-physics.js did not load'); return; }
  var specs = {
    search: { ref: '14.1', rows: [
      ['Binary midpoint', 'Search for 8 in [2, 4, 6, 8, 10, 12]. How many midpoint comparisons?', '3', '2', '4', '3', [2,4,6,8,10,12], 8],
      ['Linear present', 'Search for 9 in [1, 4, 7, 9, 12]. How many values are checked?', '4', '3', '5', '4', [1,4,7,9,12], 9],
      ['Binary absent', 'Search for 5 in [1, 3, 7, 9, 11]. How many midpoint comparisons?', '3', '2', '5', '3', [1,3,7,9,11], 5],
      ['Sorted precondition', 'The values are [8, 2, 6, 1] and the target is 1. Which method is guaranteed to give the right answer without sorting first?', 'Linear search', 'Binary search', 'Both', 'Linear search', [8,2,6,1], 1]
    ]},
    'simple-sorts': { ref: '14.2', rows: [
      ['Bubble pass', 'After one full bubble pass on [5, 1, 4, 2, 8], what is the list?', '[1, 4, 2, 5, 8]', '[1, 2, 4, 5, 8]', '[5, 1, 4, 2, 8]', '[1, 4, 2, 5, 8]', [5,1,4,2,8]],
      ['Bubble comparisons', 'For 5 values, how many comparisons does the lecture bubble sort make on this input?', '12', '10', '4', '12', [5,1,4,2,8]],
      ['Selection comparisons', 'How many comparisons does the lecture selection sort make for 5 values?', '15', '10', '5', '15', [5,1,4,2,8]],
      ['Selection swaps', 'How many swaps does lecture selection sort make on [5, 1, 4, 2, 8]?', '4', '2', '10', '4', [5,1,4,2,8]]
    ]},
    merge: { ref: '14.3', rows: [
      ['Merge order', 'Merge [1, 6, 9] with [2, 4, 8]. What is the result?', '[1, 2, 4, 6, 8, 9]', '[1, 6, 2, 4, 8, 9]', '[2, 4, 8, 1, 6, 9]', '[1, 2, 4, 6, 8, 9]', [9,1,6,2,8,4], [[1,6,9],[2,4,8]]],
      ['Merge comparisons', 'How many comparisons does merge sort make on [9, 1, 5, 2, 8, 4]?', '10', '8', '12', '10', [9,1,5,2,8,4]],
      ['One empty side', 'After one side empties, what does merge do with the other sorted side?', 'Copies its remaining items', 'Restarts both lists', 'Reverses the remainder', 'Copies its remaining items', [4,1,7,2], [[1,4,9],[2,3]]],
      ['Merge sort class', 'Two half-size recursive sorts plus a linear merge give which class?', 'Θ(n log n)', 'Θ(n²)', 'Θ(log n)', 'Θ(n log n)', [8,3,6,1]]
    ]},
    quicksort: { ref: '14.4', rows: [
      ['First pivot', 'First-pivot quicksort starts on [8, 2, 9, 1]. Which is its first pivot?', '8', '2', '9', '8', [8,2,9,1]],
      ['Extreme split', 'Sorted input [1, 2, 3, 4, 5] with first-item pivot: what are the first partition sizes?', '0 and 4', '2 and 2', '1 and 3', '0 and 4', [1,2,3,4,5]],
      ['Partition comparisons', 'How many values are compared with the first pivot in [8, 2, 9, 1, 7, 4]?', '5', '4', '6', '5', [8,2,9,1,7,4]],
      ['Worst cost', 'If the pivot repeatedly leaves one empty side, what is the total class?', 'Θ(n²)', 'Θ(n log n)', 'Θ(log n)', 'Θ(n²)', [1,2,3,4,5,6]]
    ]}
  };
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]); }); }
  function list(text) { return text.split(',').map(function (x) { return Number(x.trim()); }); }
  function stageDraw(canvas, lines, guess) {
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d'); if (!ctx) return;
    var w = canvas.width = Math.max(320, canvas.clientWidth || 600), h = canvas.height = Math.max(240, canvas.clientHeight || 336);
    var css = getComputedStyle(document.body); ctx.fillStyle = css.getPropertyValue('--paper').trim() || '#fff'; ctx.fillRect(0,0,w,h);
    /* Shrink the line step and the font so every line, including the totals, stays on the canvas (12 values give 14 lines). */
    var longest = lines.reduce(function (m, l) { return Math.max(m, l.length); }, 1), step = Math.min(27, Math.max(15, (h - 62) / Math.max(lines.length, 1))),
      size = Math.max(10, Math.min(15, Math.floor(step * 0.6), Math.floor((w - 36) / (longest * 0.6))));
    ctx.fillStyle = css.getPropertyValue('--ink').trim() || '#10243d'; ctx.font = '600 ' + size + 'px ui-monospace, monospace';
    lines.forEach(function (line, i) { ctx.fillText(line, 18, 28 + size + i * step, w - 36); });
    if (guess) { ctx.fillStyle = css.getPropertyValue('--course').trim() || '#00529b'; ctx.fillText('Prediction: ' + guess, 18, h - 24, w - 36); }
  }
  function runSandbox(id, inputs, section, canvas) {
    var raw = inputs.list.value.trim(), values = list(raw), message = section.querySelector('[data-own-msg]'), lines = [];
    if (!raw || values.length < 1 || values.length > 12 || raw.split(',').some(function (t) { return !/^-?\d+$/.test(t.trim()); }) || values.some(function (v) { return v < -99 || v > 999; })) {
      message.textContent = 'Enter 1–12 comma-separated integers from −99 to 999.'; stageDraw(canvas, ['Input needs 1–12 valid integers.'], ''); return;
    }
    if (id === 'search') {
      var targetRaw = inputs.target.value.trim(), target = Number(targetRaw), sorted = values.every(function(v,i){return i===0 || values[i-1] <= v;});
      if (!/^-?\d+$/.test(targetRaw) || target < -99 || target > 999) { message.textContent = 'Enter a target integer from −99 to 999.'; stageDraw(canvas, ['Target must be a valid integer.'], ''); return; }
      var method = inputs.method.value;
      if (method === 'binary' && !sorted) { message.textContent = 'Binary search needs sorted values. Choose linear search or sort the list.'; stageDraw(canvas, ['Binary search requires a sorted list.'], ''); return; }
      var result = method === 'binary' ? M.binarySearch(values,target) : M.linearSearch(values,target);
      lines = [method + ' search · [' + values.join(', ') + '] · target ' + target, 'result: ' + (result.found ? 'found at index ' + result.index : 'not found'), 'comparison count = ' + result.comparisons];
    } else if (id === 'simple-sorts') {
      var r = inputs.method.value === 'bubble' ? M.bubbleSort(values) : M.selectionSort(values);
      lines = [inputs.method.value + ' sort · input [' + values.join(', ') + ']', 'total comparisons ' + r.comparisons + ' · swaps ' + r.swaps + ' · passes show running cmp and swp'];
      r.passes.forEach(function (p,i) { lines.push('pass ' + (i+1) + ': [' + p.values.join(', ') + '] · cmp ' + p.comparisons + ' · swp ' + p.swaps); });
    } else if (id === 'merge') {
      var mr = M.mergeSort(values); lines = ['merge-sort input [' + values.join(', ') + ']', 'sorted result [' + mr.values.join(', ') + ']', 'merge comparisons ' + mr.comparisons + ' · merge calls ' + mr.merges, 'each merge copies through its sorted inputs'];
    } else {
      if (new Set(values).size !== values.length) { message.textContent = 'Use distinct values so each pivot partition is easy to read.'; stageDraw(canvas, ['Quicksort sandbox requires distinct integers.'], ''); return; }
      var qr = M.quickSort(values); lines = ['first pivot = ' + values[0] + ' · input [' + values.join(', ') + ']', 'sorted result [' + qr.values.join(', ') + ']', 'partition comparisons ' + qr.comparisons + ' · partition calls ' + qr.partitions, 'first-pivot version creates lower and upper arrays'];
    }
    message.textContent = 'Live result computed from your current input.'; stageDraw(canvas, lines, '');
  }
  function mount(id) {
    var spec = specs[id], section = document.querySelector('[data-experiment="' + id + '"]'); if (!spec || !section) return;
    var form = section.querySelector('form'), canvas = section.querySelector('canvas'), inputs = {};
    form.querySelectorAll('[data-own]').forEach(function (x) { inputs[x.getAttribute('data-own')] = x; });
    function calculate() { runSandbox(id, inputs, section, canvas); }
    function challenge(row,index) {
      var opts = [[row[2],row[2]],[row[3],row[3]],[row[4],row[4]]], shift = index % 3; opts = opts.slice(shift).concat(opts.slice(0,shift));
      var initial = row[6], pair = id==='merge' ? row[7] : null, start = pair ? 'Merging ['+pair[0].join(', ')+'] with ['+pair[1].join(', ')+']' : 'Starting state: ['+initial.join(', ')+']';
      return { id:id+'-'+(index+1), short:row[0], ref:spec.ref, prompt:row[1], options:opts, answer:row[5], why:'<p>'+esc(row[5])+'. '+esc(row[1])+'</p>', stage:function(){stageDraw(canvas,[start,'Choose your prediction on the card.'],'');}, preview:function(choice){stageDraw(canvas,[start],' '+choice);}, reveal:function(){
        var lines;
        if (id==='search' && typeof initial[0]==='number') { var res=row[0].indexOf('Linear')===0?M.linearSearch(initial,row[7]):(initial.every(function(v,i){return i===0||initial[i-1]<=v;})?M.binarySearch(initial,row[7]):M.linearSearch(initial,row[7])); lines=['Search input ['+initial.join(', ')+'] · target '+row[7],'found = '+res.found+' · comparisons = '+res.comparisons]; if (row[0]==='Sorted precondition') { var bad=M.binarySearch(initial,row[7]); lines.push('Binary search on the same unsorted list: found = '+bad.found+' after '+bad.comparisons+' comparisons','The target is in the list, so that answer is wrong.'); } }
        else if(id==='simple-sorts'){var sr=row[0].indexOf('Selection')===0||row[0].indexOf('swaps')>=0?M.selectionSort(initial):M.bubbleSort(initial);lines=['sorted ['+sr.values.join(', ')+']','comparisons = '+sr.comparisons+' · swaps = '+sr.swaps].concat(sr.passes.map(function(p,i){return 'pass '+(i+1)+': ['+p.values.join(', ')+']';}));}
        else if(id==='merge' && pair){var ml=M.mergeLists(pair[0],pair[1]);lines=['merged ['+ml.values.join(', ')+']','comparisons = '+ml.comparisons+' · copied without comparing = '+(ml.values.length-ml.comparisons)];}
        else if(id==='merge'){var mm=M.mergeSort(initial);lines=['sorted ['+mm.values.join(', ')+']','merge comparisons = '+mm.comparisons+' · merge calls = '+mm.merges];}
        else {var qq=M.quickSort(initial), lower=initial.slice(1).filter(function(v){return v<initial[0];}), upper=initial.slice(1).filter(function(v){return v>=initial[0];});lines=['first pivot '+initial[0]+' is compared with '+(initial.length-1)+' values → lower '+lower.length+', upper '+upper.length,'sorted ['+qq.values.join(', ')+']','whole sort: comparisons = '+qq.comparisons+' · partition calls = '+qq.partitions];}
        stageDraw(canvas,lines,''); return Promise.resolve();
      }};
    }
    Lab.experiment({id:id,title:section.querySelector('h2').textContent,card:section.querySelector('.challenge'),challenges:spec.rows.map(challenge),setup:function(c){c.stage();},sandbox:calculate,lock:function(on){form.querySelectorAll('input,select,button').forEach(function(e){e.disabled=on;});}});
    /* The styled dropdown fires only change, not input, so listen for both. */
    ['input','change'].forEach(function(ev){form.addEventListener(ev,function(){if(!section.querySelector('.challenge .ch-go'))calculate();});});
  }
  Object.keys(specs).forEach(mount);
}());
