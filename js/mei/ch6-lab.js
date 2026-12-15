/* MEI Chapter 6: six predict, reveal and explore experiments. */
(function () {
  'use strict';
  var P = window.MEI6, NS = 'http://www.w3.org/2000/svg';
  var titles = { product: '6.1 Matrix products', systems: '6.2–6.3 Exact systems', det: '6.4 Determinants', map: '6.5 Linear maps', eigen: '6.6 Eigenvalues', least: '6.7 Least squares' };
  var refs = { product: '6.1', systems: '6.2', det: '6.4', map: '6.5', eigen: '6.6', least: '6.7' };
  var cases = {
    product: [
      { A: [[1, 2], [0, 1]], B: [[2, 1], [3, 0]] },
      { A: [[2, -1], [1, 3]], B: [[1, 2], [2, 1]] },
      { A: [[0, 4], [2, 1]], B: [[3, 1], [-1, 2]] },
      { A: [[3, 0], [-2, 1]], B: [[1, -1], [2, 2]] }
    ],
    systems: [
      { A: [[1, 1], [2, -1]], b: [3, 0] },
      { A: [[2, 1], [1, -1]], b: [5, 1] },
      { A: [[1, -1], [1, 1]], b: [1, 5] },
      { A: [[3, 1], [1, 1]], b: [7, 3] }
    ],
    det: [
      { A: [[2, 1], [1, 3]] }, { A: [[1, 2], [2, 4]] },
      { A: [[-1, 2], [0, 3]] }, { A: [[0, 2], [3, 1]] }
    ],
    map: [
      { A: [[1, 2], [0, 1]], v: [1, 1] }, { A: [[2, 0], [1, 1]], v: [2, -1] },
      { A: [[0, -1], [1, 0]], v: [1, 2] }, { A: [[-1, 0], [0, 2]], v: [3, 1] }
    ],
    eigen: [
      { A: [[2, 0], [0, 3]] }, { A: [[1, 1], [1, 1]] },
      { A: [[3, 1], [1, 3]] }, { A: [[0, 2], [2, 0]] }
    ],
    least: [
      { I: [1, 2], U: [2, 5] }, { I: [1, 2], U: [1, 4] },
      { I: [1, 3], U: [2, 5] }, { I: [2, 3], U: [4, 9] }
    ]
  };
  function value(id, c) {
    if (id === 'product') return P.multiply(c.A, c.B)[0][0];
    if (id === 'systems') return P.solve(c.A, c.b)[0];
    if (id === 'det') return P.determinant(c.A);
    if (id === 'map') return P.map(c.A, c.v)[0];
    if (id === 'eigen') return P.eigenSym(c.A)[0];
    return P.ohmFit(c.I, c.U);
  }
  function fmt(n) { return String(Math.round(n * 100) / 100).replace('-', '−'); }
  // A factor inside a written product: negatives in brackets, so 2·(−1) never reads as 2·-1.
  function term(n) { return n < 0 ? '(' + fmt(n) + ')' : fmt(n); }
  function mat(A) { return '[' + A.map(function (row) { return '[' + row.map(fmt).join(', ') + ']'; }).join(', ') + ']'; }
  function context(id, c) {
    if (id === 'product') return 'A = ' + mat(c.A) + ', B = ' + mat(c.B);
    if (id === 'systems') return 'A = ' + mat(c.A) + ', b = (' + c.b.map(fmt).join(', ') + ')';
    if (id === 'det' || id === 'eigen') return 'A = ' + mat(c.A);
    if (id === 'map') return 'A = ' + mat(c.A) + ', v = (' + c.v.map(fmt).join(', ') + ')';
    return '(I, U) = ' + c.I.map(function (x, i) { return '(' + x + ', ' + c.U[i] + ')'; }).join(', ');
  }
  function prompt(id, c) {
    var ask = { product: 'What is the top-left entry of AB?', systems: 'What is the first unknown x in A(x, y) = b?', det: 'What is det A?', map: 'What is the first component of Av?', eigen: 'What is the larger eigenvalue?', least: 'What is the best-fit R in U = RI?' };
    return context(id, c) + '. ' + ask[id];
  }
  function reason(id, c, answer) {
    if (id === 'product') return 'Pair row 1 of A with column 1 of B: ' + term(c.A[0][0]) + '·' + term(c.B[0][0]) + ' + ' + term(c.A[0][1]) + '·' + term(c.B[1][0]) + ' = ' + fmt(answer) + '. A product uses rows against columns, not entrywise multiplication.';
    if (id === 'systems') return 'The determinant is ' + fmt(P.determinant(c.A)) + ', so this system has one solution. Solving both equations gives x = ' + fmt(answer) + ' and y = ' + fmt(P.solve(c.A, c.b)[1]) + '; substitute both to check.';
    if (id === 'det') return 'For a 2×2 matrix, det A = ad − bc = ' + fmt(answer) + '. Zero means a direction collapses; a negative sign reverses orientation.';
    if (id === 'map') return 'Multiply row 1 by the input vector: ' + term(c.A[0][0]) + '·' + term(c.v[0]) + ' + ' + term(c.A[0][1]) + '·' + term(c.v[1]) + ' = ' + fmt(answer) + '. The second component is ' + fmt(P.map(c.A, c.v)[1]) + '.';
    if (id === 'eigen') return 'The roots of det(A − λI) = 0 are ' + P.eigenSym(c.A).map(fmt).join(' and ') + '. The larger value is ' + fmt(answer) + '; an eigenvector on its line is stretched by this factor.';
    var nu = c.I.reduce(function (s, x, i) { return s + x * c.U[i]; }, 0), de = c.I.reduce(function (s, x) { return s + x * x; }, 0);
    return 'The normal equation for U = RI gives R = the sum of current–voltage products divided by the sum of squared currents = ' + '<span class="frac"><span>' + nu + '</span><span>' + de + '</span></span> = ' + fmt(answer) + '. This makes the residual perpendicular to the current column.';
  }
  function svgNode(svg, tag, attrs, words) {
    var n = document.createElementNS(NS, tag); Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); }); if (words) n.textContent = words; svg.appendChild(n); return n;
  }
  function paint(svg, text, x, y, size, colour, weight) {
    return svgNode(svg, 'text', { x: x, y: y, fill: colour, 'font-size': size || 16, 'font-weight': weight || 400 }, text);
  }
  function segment(svg, x1, y1, x2, y2, colour, width, dash) {
    return svgNode(svg, 'line', { x1: x1, y1: y1, x2: x2, y2: y2, stroke: colour, 'stroke-width': width || 2, 'stroke-dasharray': dash || '' });
  }
  function arrow(svg, x0, y0, x1, y1, colour, label, opacity) {
    segment(svg, x0, y0, x1, y1, colour, 3);
    var t = Math.atan2(y1 - y0, x1 - x0), q = 10;
    svgNode(svg, 'polygon', { points: x1 + ',' + y1 + ' ' + (x1-q*Math.cos(t-0.5)) + ',' + (y1-q*Math.sin(t-0.5)) + ' ' + (x1-q*Math.cos(t+0.5)) + ',' + (y1-q*Math.sin(t+0.5)), fill: colour, opacity: opacity || 1 });
    paint(svg, label, x1 + 8, y1 - 8, 15, colour, 700);
  }
  function draw(svg, id, c, phase, said) {
    svg.innerHTML = ''; svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', titles[id] + ' calculation for ' + context(id, c));
    var style = getComputedStyle(document.body), ink = style.getPropertyValue('--ink').trim() || '#123', act = style.getPropertyValue('--act').trim() || '#096', blue = style.getPropertyValue('--fau-mark').trim() || '#2365a8', muted = style.getPropertyValue('--muted').trim() || '#657386';
    paint(svg, titles[id], 28, 38, 20, ink, 700);
    var primary = 'A = ' + mat(c.A || []);
    if (id === 'least') primary = '(I, U) = ' + c.I.map(function (x, i) { return '(' + x + ', ' + c.U[i] + ')'; }).join(', ');
    paint(svg, primary, 28, 75, 15, ink);
    if (id === 'product') paint(svg, 'B = ' + mat(c.B), 28, 100, 15, ink);
    if (id === 'systems') paint(svg, 'b = (' + c.b.map(fmt).join(', ') + ')', 28, 100, 15, ink);
    if (id === 'map') paint(svg, 'v = (' + c.v.map(fmt).join(', ') + ')', 28, 100, 15, ink);
    if (said !== null) paint(svg, 'Your prediction: ' + said, 28, 134, 15, muted);
    var visible = phase > 0.02;
    if (id === 'product') {
      var terms = term(c.A[0][0]) + ' × ' + term(c.B[0][0]) + ' + ' + term(c.A[0][1]) + ' × ' + term(c.B[1][0]);
      paint(svg, 'Row 1 of A', 30, 190, 15, blue, 700); paint(svg, '[' + c.A[0].map(fmt).join('   ') + ']', 30, 220, 22, blue);
      paint(svg, 'Column 1 of B', 300, 190, 15, blue, 700); paint(svg, '[' + c.B[0][0] + ', ' + c.B[1][0] + ']ᵀ', 300, 220, 22, blue);
      if (visible) paint(svg, terms + ' = ' + fmt(value(id, c)), 30, 295, 23, act, 700);
    } else if (id === 'systems') {
      paint(svg, 'Augmented rows', 30, 177, 15, blue, 700);
      paint(svg, '[' + c.A[0].map(fmt).join('   ') + '  |  ' + fmt(c.b[0]) + ']', 30, 210, 19, ink);
      paint(svg, '[' + c.A[1].map(fmt).join('   ') + '  |  ' + fmt(c.b[1]) + ']', 30, 238, 19, ink);
      if (visible) {
        var swap = c.A[0][0] === 0, f = swap ? 0 : c.A[1][0] / c.A[0][0], y = P.solve(c.A, c.b)[1];
        paint(svg, swap ? 'R₁ ↔ R₂ (pivot)' : 'R₂ ← R₂ − (' + fmt(f) + ')R₁', 278, 210, 17, act, 700);
        paint(svg, 'y = ' + fmt(y) + ', x = ' + fmt(value(id, c)), 278, 242, 18, act, 700);
      }
    } else if (id === 'det') {
      var ox = 160, oy = 265, u = [c.A[0][0], c.A[1][0]], v = [c.A[0][1], c.A[1][1]], far = Math.max(1, Math.abs(u[0]), Math.abs(u[1]), Math.abs(v[0]), Math.abs(v[1]), Math.abs(u[0]+v[0]), Math.abs(u[1]+v[1])), scale = Math.min(23, 55/far);
      segment(svg, 55, oy, 265, oy, muted, 1); segment(svg, ox, 165, ox, 325, muted, 1);
      arrow(svg, ox, oy, ox+scale*u[0], oy-scale*u[1], blue, 'col 1');
      arrow(svg, ox, oy, ox+scale*v[0], oy-scale*v[1], act, 'col 2');
      if (visible) {
        svgNode(svg, 'polygon', { points: [ox,oy,ox+scale*u[0],oy-scale*u[1],ox+scale*(u[0]+v[0]),oy-scale*(u[1]+v[1]),ox+scale*v[0],oy-scale*v[1]].join(','), fill: act, opacity: '0.14', stroke: act, 'stroke-width': 1 });
        paint(svg, 'ad − bc = ' + fmt(value(id, c)), 315, 225, 22, act, 700);
        paint(svg, value(id, c) === 0 ? 'Area collapses' : value(id, c) < 0 ? 'Orientation reverses' : 'Orientation stays', 315, 257, 15, ink);
      }
    } else if (id === 'map') {
      var out = P.map(c.A, c.v), maxComponent = Math.max(1, Math.abs(c.v[0]), Math.abs(c.v[1]), Math.abs(out[0]), Math.abs(out[1])), scale2 = Math.min(26, 68/maxComponent), xx = 220, yy = 252;
      segment(svg, 55, yy, 430, yy, muted, 1); segment(svg, xx, 145, xx, 330, muted, 1);
      arrow(svg, xx, yy, xx+scale2*c.v[0], yy-scale2*c.v[1], blue, 'v');
      if (visible) arrow(svg, xx, yy, xx+scale2*out[0], yy-scale2*out[1], act, 'Av');
      if (visible) paint(svg, 'Av = (' + out.map(fmt).join(', ') + ')', 30, 337, 18, act, 700);
    } else if (id === 'eigen') {
      var lam = value(id, c), ev = Math.abs(c.A[0][1]) > 1e-12 ? [c.A[0][1], lam-c.A[0][0]] : (c.A[0][0] >= c.A[1][1] ? [1,0] : [0,1]);
      var norm = Math.hypot(ev[0],ev[1]); ev = ev.map(function (x) { return x/norm; });
      var cx=230,cy=255,rad=Math.min(42,70/Math.max(1,Math.abs(lam))); segment(svg, 55, cy, 465, cy, muted, 1);segment(svg,cx,160,cx,330,muted,1);
      arrow(svg,cx,cy,cx+rad*ev[0],cy-rad*ev[1],blue,'v');
      if (visible) arrow(svg,cx,cy,cx+rad*lam*ev[0],cy-rad*lam*ev[1],act,'Av');
      if (visible) paint(svg, 'Av = ' + fmt(lam) + 'v', 30, 337, 19, act, 700);
    } else {
      var R=P.ohmFit(c.I,c.U), sx=280,sy=245,maxI=Math.max(1,Math.abs(c.I[0]),Math.abs(c.I[1])),maxU=Math.max(1,Math.abs(c.U[0]),Math.abs(c.U[1]),Math.abs(R*c.I[0]),Math.abs(R*c.I[1])),step=150/maxI, yStep=75/maxU;
      segment(svg,sx,sy,450,sy,muted,1);segment(svg,sx,165,sx,sy,muted,1);
      c.I.forEach(function (x,i) {
        var px=sx+step*x, py=sy-yStep*c.U[i], fy=sy-yStep*R*x;
        svgNode(svg,'circle',{cx:px,cy:py,r:6,fill:blue});
        if (visible) { segment(svg,px,py,px,fy,act,3,'4 3');svgNode(svg,'circle',{cx:px,cy:fy,r:4,fill:act}); }
      });
      if (visible) { segment(svg,sx-step*maxI,sy+yStep*R*maxI,sx+step*maxI,sy-yStep*R*maxI,act,2);paint(svg,'R = ' + fmt(R) + ', residuals ⟂ fit',28,338,18,act,700); }
    }
  }
  function challenge(id, c, index, generated) {
    var ans = value(id, c), keys = ['low', 'right', 'high'], labels = [fmt(ans - 1), fmt(ans), fmt(ans + 1)];
    var order = index % 3 === 0 ? [0, 1, 2] : index % 3 === 1 ? [1, 2, 0] : [2, 0, 1], visual = document.querySelector('[data-visual="' + id + '"]'), said = null;
    return { id: (generated ? 'gen-' : '') + id + '-' + index, ref: refs[id], short: titles[id], prompt: prompt(id, c), options: order.map(function (i) { return [keys[i], labels[i]]; }), answer: 'right', why: reason(id, c, ans),
      stage: function () { said = null; draw(visual, id, c, 0, said); },
      preview: function (choice) { said = labels[keys.indexOf(choice)]; draw(visual, id, c, 0, said); },
      reveal: function () { return Lab.tween(1000, function (p) { draw(visual, id, c, p, said); }).then(function () { draw(visual, id, c, 1, said); }); }
    };
  }
  function randomCase(id) {
    var base = cases[id][Math.floor(Math.random() * 4)], c = JSON.parse(JSON.stringify(base));
    if (id === 'least') { c.U[0] += Math.floor(Math.random() * 3); c.U[1] += Math.floor(Math.random() * 3); }
    else if (id === 'systems') c.b = c.b.map(function (x) { return x + Math.floor(Math.random() * 3); });
    else if (id === 'map') c.v = c.v.map(function (x) { return x + Math.floor(Math.random() * 3); });
    else { c.A[0][0] += Math.floor(Math.random() * 3); }
    return c;
  }
  Object.keys(titles).forEach(function (id) {
    var root = document.querySelector('[data-experiment="' + id + '"]'), visual = root.querySelector('[data-visual]'), select = root.querySelector('[data-control="case"]');
    function ownCase() {
      var box = root.querySelector('fieldset.own'), msg = root.querySelector('[data-own-msg]'), fields = {};
      box.querySelectorAll('[data-own]').forEach(function (el) { fields[el.dataset.own] = Number(el.value); });
      if (Object.keys(fields).some(function (key) { return !Number.isFinite(fields[key]) || Math.abs(fields[key]) > 9 || root.querySelector('[data-own="' + key + '"]').value.trim() === ''; })) {
        msg.textContent = 'Enter finite values between −9 and 9 in every field.'; return null;
      }
      var c = id === 'least' ? { I: [fields.i0, fields.i1], U: [fields.u0, fields.u1] } :
        { A: [[fields.a00, fields.a01], [fields.a10, fields.a11]] };
      if (id === 'product') c.B = [[fields.b00, fields.b01], [fields.b10, fields.b11]];
      if (id === 'systems') c.b = [fields.b0, fields.b1];
      if (id === 'map') c.v = [fields.v0, fields.v1];
      if (id === 'systems' && P.inverse(c.A) === null) { msg.textContent = 'Choose a matrix with nonzero determinant for a unique solution.'; return null; }
      if (id === 'eigen' && c.A[0][1] !== c.A[1][0]) { msg.textContent = 'Choose a symmetric matrix: the off-diagonal entries must match.'; return null; }
      if (id === 'least' && P.ohmFit(c.I, c.U) === null) { msg.textContent = 'At least one current must be nonzero.'; return null; }
      msg.textContent = 'Your values are shown on the stage.'; return c;
    }
    function loadCase() {
      var c = cases[id][Number(select.value)], fields = {};
      if (id === 'least') { fields = { i0:c.I[0],i1:c.I[1],u0:c.U[0],u1:c.U[1] }; }
      else {
        fields = { a00:c.A[0][0],a01:c.A[0][1],a10:c.A[1][0],a11:c.A[1][1] };
        if (id === 'product') Object.assign(fields,{b00:c.B[0][0],b01:c.B[0][1],b10:c.B[1][0],b11:c.B[1][1]});
        if (id === 'systems') Object.assign(fields,{b0:c.b[0],b1:c.b[1]});
        if (id === 'map') Object.assign(fields,{v0:c.v[0],v1:c.v[1]});
      }
      Object.keys(fields).forEach(function (key) { root.querySelector('[data-own="'+key+'"]').value = fields[key]; });
      refresh();
    }
    function refresh() { var c = ownCase(); if (c) draw(visual, id, c, 1, null); }
    function sandbox() {
      root.classList.add('sandbox-open');
      if (!root._bound) {
        select.addEventListener('change', loadCase);
        root.querySelectorAll('[data-own]').forEach(function (el) { el.addEventListener('input', refresh); });
        root._bound = true;
      }
      loadCase();
    }
    Lab.experiment({ id: id, title: titles[id], card: root.querySelector('.challenge'), lock: function () {},
      setup: function (c) { root.classList.remove('sandbox-open'); c.stage(); }, sandbox: sandbox,
      challenges: cases[id].map(function (c, i) { return challenge(id, c, i, false); }),
      generate: function () { return challenge(id, randomCase(id), Math.floor(Math.random() * 1000000), true); }
    });
  });
})();
