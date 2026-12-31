/* Mathematics Chapter 6 lab: matrices. Needs js/maths/ch6-physics.js (MATHS6) and js/lab.js (Lab).
   Every number on the page, in the drawings, the options and the explanations, comes from MATHS6.
   Each experiment draws its own mechanism: lines pivoting about their crossing point (6.1), columns carrying the unit
   square and a row meeting a column (6.3), row reduction and current flow (6.4), a parallelogram that grows,
   shears and flips (6.6) and the areas behind Cramer's rule (6.7). */
(function () {
  "use strict";
  var P = window.MATHS6,
    SVGNS = "http://www.w3.org/2000/svg",
    MINUS = "\u2212",
    TIMES = "\u00d7",
    VW = 360,
    VH = 340;

  /* ---------- small helpers ---------- */
  function css(name) {
    return getComputedStyle(document.body).getPropertyValue(name).trim();
  }
  function svg(tag, attrs, parent) {
    var n = document.createElementNS(SVGNS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function rnd(n) {
    return Math.floor(Math.random() * n);
  }
  function between(lo, hi) {
    return lo + rnd(hi - lo + 1);
  }
  function pick(list) {
    return list[rnd(list.length)];
  }
  function shuffle(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = rnd(i + 1),
        t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  }
  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }
  function seg(t, a, b) {
    return clamp((t - a) / (b - a), 0, 1);
  }
  function V(s) {
    return "<var>" + s + "</var>";
  }
  var num = P.num;
  // "(1, −1)" for a list of numbers
  function vec(p) {
    return "(" + p.map(num).join(", ") + ")";
  }
  // "(1, 2 | 5)": a row of an augmented matrix
  function rowTxt(r) {
    return "(" + r.slice(0, -1).map(num).join(", ") + " | " + num(r[r.length - 1]) + ")";
  }
  // a x + b y = c written the usual way, as plain text or with <var> for the page's explanations
  function eqTxt(r, html, names) {
    names = names || ["x", "y", "z", "w"];
    var out = "";
    for (var k = 0; k < r.length - 1; k++) {
      var a = r[k];
      if (!a) continue;
      var m = Math.abs(a),
        name = html ? V(names[k]) : names[k];
      out += (out ? (a < 0 ? " " + MINUS + " " : " + ") : a < 0 ? MINUS : "") + (m === 1 ? "" : m) + name;
    }
    return (out || "0") + " = " + num(r[r.length - 1]);
  }
  function matRows(M) {
    return M.map(function (r) { return "(" + r.map(num).join(", ") + ")"; }).join(" and ");
  }
  function sizeTxt(m, n) {
    return m + " " + TIMES + " " + n;
  }

  /* ---------- the guide's rule names, and the card each one is on ---------- */
  var RULE = {
    "Three row operations": "#rule-rowops",
    "Size and entries": "#rule-entries",
    "Transpose": "#rule-transpose",
    "Matrix product": "#rule-product",
    "Order matters": "#rule-order",
    "Echelon form": "#rule-echelon",
    "Reduced echelon form": "#rule-reduced",
    "Rank and the number of solutions": "#rule-rank",
    "Homogeneous systems": "#rule-homog",
    "Node rule": "#rule-circuit",
    "Loop rule": "#rule-circuit",
    "Ohm’s law": "#rule-circuit",
    "Identity and inverse": "#rule-inverse",
    "The 2 \u00d7 2 determinant and inverse": "#rule-det2",
    "Expansion along a row": "#rule-cofactor",
    "Swap two rows": "#rule-det-swap",
    "Scale a row": "#rule-det-scale",
    "Add a multiple": "#rule-det-add",
    "Scalar multiple": "#rule-det-scalar",
    "Cramer\u2019s rule": "#rule-cramer",
    "One test, many faces": "#rule-invertible",
  };
  // answer first; the others are the two rules the student might pick instead. `at` is the answer's place in the list.
  function rule(answer, others, at) {
    var list = others.slice(0, 2);
    list.splice(Math.min(at, list.length), 0, answer);
    return { options: list, answer: answer, href: RULE[answer] };
  }

  /* ---------- drawing, in the stage's own units: 360 wide, 340 high ---------- */
  function Graphics(ctx, c) {
    var g = { c: c, ctx: ctx };
    g.line = function (x1, y1, x2, y2, o) {
      o = o || {};
      ctx.beginPath();
      ctx.setLineDash(o.dash || []);
      ctx.strokeStyle = o.col || c.ink;
      ctx.lineWidth = o.w || 2;
      ctx.lineCap = "round";
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.setLineDash([]);
    };
    // an arrow; o.t < 1 draws only that part of it
    g.arrow = function (x1, y1, x2, y2, o) {
      o = o || {};
      var t = o.t == null ? 1 : o.t;
      if (t <= 0) return;
      var ex = lerp(x1, x2, t),
        ey = lerp(y1, y2, t),
        len = Math.hypot(ex - x1, ey - y1);
      g.line(x1, y1, ex, ey, o);
      if (len < 8) return;
      var ang = Math.atan2(ey - y1, ex - x1);
      ctx.beginPath();
      ctx.fillStyle = o.col || c.ink;
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex - 9 * Math.cos(ang - 0.4), ey - 9 * Math.sin(ang - 0.4));
      ctx.lineTo(ex - 9 * Math.cos(ang + 0.4), ey - 9 * Math.sin(ang + 0.4));
      ctx.closePath();
      ctx.fill();
    };
    g.dot = function (x, y, o) {
      o = o || {};
      ctx.beginPath();
      ctx.arc(x, y, o.r || 4.5, 0, 2 * Math.PI);
      if (o.hollow) {
        ctx.fillStyle = c.paper;
        ctx.fill();
        ctx.setLineDash(o.dash || []);
        ctx.strokeStyle = o.col || c.ink;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        ctx.fillStyle = o.col || c.ink;
        ctx.fill();
      }
    };
    g.text = function (str, x, y, o) {
      o = o || {};
      ctx.font = (o.weight || 600) + " " + (o.size || 12) + "px " + c.font;
      ctx.textAlign = o.align || "center";
      ctx.textBaseline = "middle";
      ctx.lineJoin = "round";
      if (o.halo !== false) {
        ctx.lineWidth = 4;
        ctx.strokeStyle = c.paper;
        ctx.strokeText(str, x, y);
      }
      ctx.fillStyle = o.col || c.ink;
      ctx.fillText(str, x, y);
    };
    g.width = function (str, o) {
      o = o || {};
      ctx.font = (o.weight || 600) + " " + (o.size || 12) + "px " + c.font;
      return ctx.measureText(str).width;
    };
    // a polygon from a list of [x, y]
    g.poly = function (pts, o) {
      o = o || {};
      ctx.beginPath();
      pts.forEach(function (p, i) {
        if (i) ctx.lineTo(p[0], p[1]);
        else ctx.moveTo(p[0], p[1]);
      });
      if (o.open !== true) ctx.closePath();
      if (o.fill) {
        ctx.globalAlpha = o.alpha == null ? 1 : o.alpha;
        ctx.fillStyle = o.fill;
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      if (o.stroke) {
        ctx.setLineDash(o.dash || []);
        ctx.strokeStyle = o.stroke;
        ctx.lineWidth = o.w || 2;
        ctx.lineJoin = "round";
        ctx.stroke();
        ctx.setLineDash([]);
      }
    };
    g.rect = function (x, y, w, h, o) {
      g.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], o);
    };
    g.clip = function (x, y, w, h) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
    };
    g.unclip = function () {
      ctx.restore();
    };
    // a number or fraction centred at (x, y); a fraction is stacked, as the guide writes it
    g.num = function (v, x, y, o) {
      o = o || {};
      v = P.lift(v);
      if (v[1] === 1) return g.text(num(v[0]), x, y, o);
      var size = o.size || 12,
        small = Object.assign({}, o, { size: size * 0.78 }),
        w = Math.max(g.width(String(Math.abs(v[0])), small), g.width(String(v[1]), small)) + 4,
        sign = v[0] < 0 ? MINUS : "";
      if (sign) g.text(sign, x - w / 2 - 3, y, o);
      g.text(String(Math.abs(v[0])), x + (sign ? 2 : 0), y - size * 0.4, small);
      g.line(x - w / 2 + (sign ? 2 : 0), y, x + w / 2 + (sign ? 2 : 0), y, { col: o.col || c.ink, w: 1.2 });
      g.text(String(v[1]), x + (sign ? 2 : 0), y + size * 0.45, small);
    };
    return g;
  }

  // A square part of the stage that maps plane units to stage units
  function plane(box, R) {
    var s = box.w / (2 * R),
      cx = box.x + box.w / 2,
      cy = box.y + box.h / 2;
    return {
      box: box,
      R: R,
      s: s,
      P: function (p) {
        return [cx + p[0] * s, cy - p[1] * s];
      },
      inv: function (lx, ly) {
        return [(lx - cx) / s, (cy - ly) / s];
      },
    };
  }
  // grid, axes and labels of a plane; call inside g.clip for the picture itself
  function drawPlane(g, pl, o) {
    o = o || {};
    var c = g.c,
      b = pl.box,
      R = pl.R,
      i;
    g.rect(b.x, b.y, b.w, b.h, { fill: c.paper });
    for (i = -R; i <= R; i++) {
      var p = pl.P([i, 0]),
        q = pl.P([0, i]);
      g.line(p[0], b.y, p[0], b.y + b.h, { col: c.line, w: 1 });
      g.line(b.x, q[1], b.x + b.w, q[1], { col: c.line, w: 1 });
    }
    var o0 = pl.P([0, 0]);
    g.line(b.x, o0[1], b.x + b.w, o0[1], { col: c.muted, w: 1.5 });
    g.line(o0[0], b.y, o0[0], b.y + b.h, { col: c.muted, w: 1.5 });
    if (o.ticks !== false)
      for (i = -R + 1; i < R; i += 2)
        if (i) {
          g.text(num(i), pl.P([i, 0])[0], o0[1] + 9, { size: 9, col: c.muted, weight: 500 });
          g.text(num(i), o0[0] - 9, pl.P([0, i])[1], { size: 9, col: c.muted, weight: 500 });
        }
    g.rect(b.x, b.y, b.w, b.h, { stroke: c.muted, w: 1 });
  }
  // A matrix in brackets. o: cw, ch (cell size), size, hiRows (list of row indexes), bar (draw a dashed bar before the last column),
  // col (text colour), cols (an array of colours per row), fade (alpha for entries)
  function drawMat(g, M, x, y, o) {
    o = o || {};
    var c = g.c,
      cw = o.cw || 30,
      ch = o.ch || 24,
      m = M.length,
      n = M[0].length,
      i,
      j;
    for (i = 0; i < m; i++) {
      if (o.hiRows && o.hiRows.indexOf(i) >= 0) g.rect(x, y + i * ch + 1, n * cw, ch - 2, { fill: c.course, alpha: 0.7 });
      for (j = 0; j < n; j++) g.num(M[i][j], x + j * cw + cw / 2, y + i * ch + ch / 2, { size: o.size || 13, col: (o.cols && o.cols[i]) || o.col || c.ink, weight: o.weight || 700, halo: false });
    }
    var h = m * ch;
    [[x - 3, 1], [x + n * cw + 3, -1]].forEach(function (b) {
      g.line(b[0], y, b[0], y + h, { col: c.ink, w: 2 });
      g.line(b[0], y, b[0] + 5 * b[1], y, { col: c.ink, w: 2 });
      g.line(b[0], y + h, b[0] + 5 * b[1], y + h, { col: c.ink, w: 2 });
    });
    if (o.bar) g.line(x + (n - 1) * cw, y + 2, x + (n - 1) * cw, y + h - 2, { col: c.ink, w: 1.5, dash: [3, 3] });
  }

  /* ---------- the bench: stage, pointer and keyboard handles, controls, redraw queue ---------- */
  var benches = {};
  function bench(cfg) {
    var section = document.querySelector('[data-experiment="' + cfg.id + '"]'),
      stage = section.querySelector(".stage"),
      canvas = stage.querySelector("canvas"),
      ctx = canvas.getContext("2d"),
      over = stage.querySelector("svg"),
      form = section.querySelector("form"),
      rowsEl = section.querySelector("[data-rows]"),
      note = section.querySelector("[data-note]"),
      noteText = note ? note.textContent : "",
      view = { w: 0, h: 0, s: 1, ox: 0, oy: 0 },
      nodes = {},
      shown = [],
      queued = false,
      drag = null,
      REACH = 30,
      b = { cfg: cfg, st: null };

    function fresh(extra) {
      var st = cfg.defaults();
      st.t = 1;
      st.guess = null;
      st.locked = true;
      st.challenge = false;
      for (var k in extra || {}) st[k] = extra[k];
      return st;
    }
    b.st = fresh();

    function layout() {
      var cw = stage.clientWidth,
        chh = stage.clientHeight,
        dpr = window.devicePixelRatio || 1,
        pad = 10,
        stacked = cfg.id === "circuit" && cw < 350,
        height = cfg.id === "circuit" ? (stacked ? 456 : 358) : VH;
      view.w = cw;
      view.h = chh;
      view.stacked = stacked;
      view.s = Math.min((cw - 2 * pad) / VW, (chh - 2 * pad) / height);
      view.ox = (cw - VW * view.s) / 2;
      view.oy = (chh - height * view.s) / 2;
      if (canvas.width !== Math.round(cw * dpr)) canvas.width = Math.round(cw * dpr);
      if (canvas.height !== Math.round(chh * dpr)) canvas.height = Math.round(chh * dpr);
      // the handles share the drawing's units, so each node is placed with the same numbers the drawing used
      over.setAttribute("viewBox", -view.ox / view.s + " " + -view.oy / view.s + " " + cw / view.s + " " + chh / view.s);
      over.setAttribute("preserveAspectRatio", "none");
    }
    function toStage(e) {
      var r = stage.getBoundingClientRect();
      return [(e.clientX - r.left - stage.clientLeft - view.ox) / view.s, (e.clientY - r.top - stage.clientTop - view.oy) / view.s];
    }

    /* Handle nodes are made once and moved, so keyboard focus survives a move. */
    function nodeFor(h) {
      var n = nodes[h.id];
      if (n) return n;
      n = svg("g", { class: "pt", tabindex: 0, role: "button", "data-id": h.id }, over);
      svg("circle", { class: "hit", r: 15 }, n);
      nodes[h.id] = n;
      n.addEventListener("keydown", function (e) {
        var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key],
          cur = shown.filter(function (x) { return x.id === h.id; })[0];
        if (!d || b.st.locked || !cur) return;
        e.preventDefault();
        cur.nudge(b.st, d[0], d[1], e.shiftKey);
        changed();
      });
      return n;
    }
    function placeHandles() {
      var list = b.st.locked ? [] : cfg.handles(b.st);
      shown = list;
      var ids = {};
      list.forEach(function (h) {
        ids[h.id] = true;
        var n = nodeFor(h);
        n.style.display = "";
        n.setAttribute("tabindex", "0");
        n.setAttribute("transform", "translate(" + h.x + " " + h.y + ")");
        n.setAttribute("aria-label", h.label + " Arrow keys move it; hold Shift for bigger steps.");
      });
      for (var id in nodes)
        if (!ids[id]) {
          nodes[id].style.display = "none";
          nodes[id].setAttribute("tabindex", "-1");
        }
    }
    b.focus = function (id) {
      if (nodes[id]) nodes[id].focus({ preventScroll: true });
    };

    function render() {
      queued = false;
      layout();
      if (!view.w) return;
      var dpr = window.devicePixelRatio || 1,
        st = b.st,
        c = { ink: css("--ink"), muted: css("--muted"), line: css("--line"), paper: css("--paper"), blue: css("--fau-mark"), course: css("--course"), act: css("--act"), font: css("--f-display") || "sans-serif" },
        g;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = c.paper;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(dpr * view.s, 0, 0, dpr * view.s, dpr * view.ox, dpr * view.oy);
      g = Graphics(ctx, c);
      cfg.draw(g, st, view);
      // the header: what the stage shows, and the guess the student made
      if (st.caption) g.text(st.caption, 4, 10, { align: "left", size: 13, weight: 800 });
      if (st.guess && st.guess.text) {
        var label = "Your guess: " + st.guess.text,
          size = cfg.id === "circuit" ? 14 : 11,
          w = g.width(label, { size: size }) + 14;
        g.rect(2, 20, Math.min(w, VW - 4), 17, { stroke: c.muted, dash: [4, 3], w: 1.5, fill: c.paper });
        g.text(label, 9, 29, { align: "left", size: size, col: c.muted, halo: false });
      }
      placeHandles();
      showRows();
      if (note) note.textContent = st.locked ? (st.t > 0 ? (st.guess && st.guess.text ? "Dashed: your guess" : "") : "Predict first, then press Reveal") : noteText;
    }
    function showRows() {
      if (!rowsEl) return;
      rowsEl.innerHTML = "";
      cfg.rows(b.st).forEach(function (r) {
        var d = document.createElement("div"),
          dt = document.createElement("dt"),
          dd = document.createElement("dd");
        dt.textContent = r[0];
        dd.textContent = r[1];
        d.appendChild(dt);
        d.appendChild(dd);
        rowsEl.appendChild(d);
      });
    }
    function paint() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(render);
    }
    b.paint = paint;
    // after the student moves something: keep the controls in step and redraw
    function changed() {
      if (cfg.write) cfg.write(form, b.st);
      paint();
    }
    b.changed = changed;

    /* Dragging: the stage owns the pointer and picks the nearest handle within reach, so a drag survives redraws. */
    function nearest(p) {
      var best = null,
        bd = REACH;
      shown.forEach(function (h) {
        var d = Math.hypot(h.x - p[0], h.y - p[1]) * view.s;
        if (d < bd) {
          bd = d;
          best = h;
        } else if (h.anywhere && !best) best = h;
      });
      return best;
    }
    stage.addEventListener("pointerdown", function (e) {
      if (b.st.locked || drag) return;
      var p = toStage(e),
        h = nearest(p);
      if (!h) return;
      e.preventDefault();
      try {
        stage.setPointerCapture(e.pointerId);
      } catch (err) {}
      drag = { id: e.pointerId, h: h, x0: p[0], y0: p[1] };
      if (h.begin) h.begin(b.st, drag);
      stage.classList.add("dragging");
      if (nodes[h.id] && nodes[h.id].focus) nodes[h.id].focus({ preventScroll: true });
      h.set(b.st, p[0], p[1], drag);
      changed();
    });
    stage.addEventListener("pointermove", function (e) {
      if (!drag) {
        if (!b.st.locked && e.pointerType === "mouse") stage.classList.toggle("can-grab", !!nearest(toStage(e)));
        return;
      }
      if (e.pointerId !== drag.id) return;
      var p = toStage(e);
      drag.h.set(b.st, p[0], p[1], drag);
      changed();
    });
    function end(e) {
      if (!drag || e.pointerId !== drag.id) return;
      drag = null;
      stage.classList.remove("dragging");
    }
    stage.addEventListener("pointerup", end);
    stage.addEventListener("pointercancel", end);
    stage.addEventListener("lostpointercapture", end);
    stage.addEventListener("pointerleave", function () {
      stage.classList.remove("can-grab");
    });

    /* Controls */
    function fromControls(e) {
      if (b.st.locked) return;
      if (cfg.read) cfg.read(form, b.st, e);
      changed();
    }
    form.addEventListener("input", fromControls);
    form.addEventListener("change", fromControls);
    window.addEventListener("resize", paint);
    if (window.ResizeObserver) new ResizeObserver(paint).observe(stage);

    /* What the engine calls */
    b.loadScene = function (scene) {
      var st = fresh(scene);
      st.t = 0;
      st.challenge = true;
      st.locked = true;
      b.st = st;
      paint();
    };
    b.sandbox = function () {
      b.st = fresh();
      b.st.locked = false;
      if (cfg.write) cfg.write(form, b.st);
      if (cfg.read) cfg.read(form, b.st);
      paint();
    };
    b.lock = function (on) {
      b.st.locked = on;
      paint();
    };
    benches[cfg.id] = b;
    paint();
    return b;
  }

  /* ---------- challenges: one builder for the fixed and the generated ones ---------- */
  // opt(label, ghost, ok, value): ghost is the guess drawn on the stage; ok is computed, never typed; value is the number behind the label
  function opt(label, ghost, ok, value) {
    return { t: label, g: ghost || { text: label }, ok: !!ok, v: value };
  }
  function build(bn, s) {
    var correct = s.opts.filter(function (o) { return o.ok; }),
      ghosts = {};
    var circuit = s.id.indexOf("circuit-") !== -1;
    function label(text) {
      return circuit ? text.replace(/([\d)]|<\/span>) (?=(?:A|V|Ω)(?:$|[ .,)]))/g, "$1\u00a0") : text;
    }
    if (correct.length !== 1) console.error("Lab: " + s.id + " has " + correct.length + " correct options");
    s.opts.forEach(function (o) {
      ghosts[o.t] = o.g;
    });
    return {
      id: s.id,
      short: s.short,
      ref: s.ref,
      prompt: s.prompt,
      options: s.opts.map(function (o) { return [o.t, label(o.t)]; }),
      answer: (correct[0] || s.opts[0]).t,
      why: label(s.why),
      rule: s.rule,
      kind: s.kind,
      scene: s.scene,
      optionData: s.opts,
      stage: function () {
        bn.loadScene(s.scene);
      },
      preview: function (key) {
        bn.st.guess = ghosts[key] || null;
        bn.paint();
      },
      reveal: function () {
        var scene = bn.st;
        return Lab.tween(1600, function (t) {
          scene.t = t;
          if (bn.st === scene) bn.paint();
        });
      },
    };
  }
  // generated options must be distinct on the page and exactly one correct
  function distinct(opts) {
    var seen = {};
    return opts.every(function (o) {
      if (seen[o.t]) return false;
      seen[o.t] = true;
      return true;
    }) && opts.filter(function (o) { return o.ok; }).length === 1;
  }
  function register(bn, def, fixed, generate) {
    var challenges = fixed.map(function (s) { return build(bn, s); });
    Lab.experiment({
      id: def.id,
      title: def.title,
      card: def.section.querySelector(".challenge"),
      lock: bn.lock,
      setup: function (c) {
        c.stage();
      },
      sandbox: bn.sandbox,
      challenges: challenges,
      generate: function () {
        for (var n = 0; n < 300; n++) {
          var s = generate();
          if (s && distinct(s.opts)) {
            s.opts = shuffle(s.opts);
            return build(bn, s);
          }
        }
        return build(bn, fixed[rnd(fixed.length)]);
      },
    });
  }
  function sectionOf(id) {
    return document.querySelector('[data-experiment="' + id + '"]');
  }
  // an option whose value is compared with the true one
  function valOpt(label, value, truth, ghost) {
    return opt(label, ghost, JSON.stringify(value) === JSON.stringify(truth), value);
  }
  // the control a student changes: a row of the form by its data attribute
  function ctl(f, name) {
    return f.querySelector("[data-" + name + "]");
  }
  function show(el, on) {
    if (el) el.hidden = !on;
  }
  function setOut(f, name, text) {
    var o = f.querySelector('[data-val="' + name + '"]');
    if (o) o.textContent = text;
  }
  // The element a control sits in, to hide with it
  function rowOf(el) {
    return el && (el.closest("label") || el.closest("fieldset") || el);
  }

  // text broken into lines of at most n characters, at spaces; "\n" forces a break
  function wrapText(str, n) {
    var out = [];
    str.split("\n").forEach(function (part) {
      var line = "";
      part.split(" ").forEach(function (w) {
        if (line && (line + " " + w).length > n) {
          out.push(line);
          line = w;
        } else line = line ? line + " " + w : w;
      });
      out.push(line);
    });
    return out;
  }
  // "(1, 2), (3, 4) and (5, 6)"
  function listAnd(items) {
    return items.length < 2 ? items.join("") : items.slice(0, -1).join(", ") + " and " + items[items.length - 1];
  }
  // a row operation in words, for a prompt
  function opWords(op) {
    var a = "row " + (op.i + 1), b = "row " + (op.j + 1), k = Math.abs(op.k);
    if (op.kind === "swap") return "Rows " + (op.i + 1) + " and " + (op.j + 1) + " are swapped";
    if (op.kind === "scale") return "Row " + (op.i + 1) + " is multiplied by " + num(op.k);
    return "Row " + (op.i + 1) + " is replaced by " + a + (op.k < 0 ? " " + MINUS + " " : " + ") + (k === 1 ? "" : k + " " + TIMES + " ") + b;
  }
  // I + t (A − I): the matrix a fraction t of the way from doing nothing to A
  function mixI(A, t) {
    return [[1 + t * (A[0][0] - 1), t * A[0][1]], [t * A[1][0], 1 + t * (A[1][1] - 1)]];
  }
  function apply2(M, p) {
    return [M[0][0] * p[0] + M[0][1] * p[1], M[1][0] * p[0] + M[1][1] * p[1]];
  }
  function dir(dx, dy) {
    return dx + dy > 0 ? 1 : -1;
  }


  /* ================= 6.1 Systems of linear equations: lines, row moves and solutions ================= */
  // Two lines in the plane and the augmented matrix beside them. A row move changes the matrix; the lines show what it does.
  var PL1 = plane({ x: 4, y: 42, w: 210, h: 210 }, 6);
  var PRESETS1 = {
    one: [[1, 2, 8], [3, -1, 3]],
    parallel: [[2, -1, 3], [-4, 2, 5]],
    same: [[1, -1, 1], [3, -3, 3]],
  };
  function copyRows(r) {
    return r.map(function (x) { return x.slice(); });
  }
  // the ends of the line a x + b y = c, far beyond the picture; null when a = b = 0
  function lineEnds(r) {
    var a = r[0], b = r[1], c = r[2], L = 12;
    if (Math.abs(a) < 1e-9 && Math.abs(b) < 1e-9) return null;
    if (Math.abs(b) >= Math.abs(a)) return [[-L, (c + a * L) / b], [L, (c - a * L) / b]];
    return [[(c + b * L) / a, -L], [(c - b * L) / a, L]];
  }
  function drawLine1(g, r, o) {
    var e = lineEnds(r);
    if (!e) return;
    var p = PL1.P(e[0]), q = PL1.P(e[1]), t = o.t == null ? 1 : o.t;
    g.line(p[0], p[1], lerp(p[0], q[0], t), lerp(p[1], q[1], t), o);
  }
  // the solution text of a system of two rows, from the guide's three cases
  function verdict1(rows) {
    var s = P.solve2(rows);
    if (s.kind === "one") return "One solution: (" + num(s.x) + ", " + num(s.y) + ")";
    return s.kind === "none" ? "No solution" : "Infinitely many solutions";
  }
  function grip1(r, k) {
    var R = PL1.R - 0.4, p;
    if (Math.abs(r[1]) >= Math.abs(r[0])) {
      var x = k ? 3 : -3;
      p = [x, (r[2] - r[0] * x) / r[1]];
    } else {
      var y = k ? 3 : -3;
      p = [(r[2] - r[1] * y) / r[0], y];
    }
    return [clamp(p[0], -R, R), clamp(p[1], -R, R)];
  }
  var sys = bench({
    id: "systems",
    defaults: function () {
      return { rows: copyRows(PRESETS1.one), op: null, opStart: 0, caption: "Two equations, two lines" };
    },
    handles: function (st) {
      return [0, 1].filter(function (k) { return st.rows[k][0] || st.rows[k][1]; }).map(function (k) {
        var p = PL1.P(grip1(st.rows[k], k)), r = st.rows[k];
        function step(dir, big) {
          r[2] = clamp(r[2] + dir * (big ? 3 : 1), -12, 12);
        }
        return {
          id: "line" + k,
          x: p[0],
          y: p[1],
          label: "Line " + (k + 1) + ", " + eqTxt(r) + ".",
          set: function (s, lx, ly) {
            var q = PL1.inv(lx, ly);
            r[2] = clamp(Math.round(r[0] * q[0] + r[1] * q[1]), -12, 12);
          },
          nudge: function (s, dx, dy, big) {
            step(dx + dy > 0 ? 1 : -1, big);
          },
        };
      });
    },
    read: function (f, st, e) {
      var kind = ctl(f, "move").value;
      show(rowOf(ctl(f, "target")), kind !== "swap");
      show(rowOf(ctl(f, "k")), kind !== "swap");
      var kk = ctl(f, "k");
      if (kk) kk.setAttribute("aria-label", kind === "scale" ? "Multiply the row by" : "Multiple to add");
      if (e && e.target === ctl(f, "preset") && !st.animating) {
        st.rows = copyRows(PRESETS1[ctl(f, "preset").value]);
        st.op = null;
        st.t = 1;
        ctl(f, "msg").textContent = "";
      }
    },
    write: function (f, st) {
      setOut(f, "k", num(+ctl(f, "k").value));
    },
    rows: function (st) {
      var rows = st.op && st.t >= 1 ? P.applyOp(st.rows, st.op) : st.rows;
      return [["Equation 1", eqTxt(rows[0])], ["Equation 2", eqTxt(rows[1])], ["Solutions", verdict1(rows)]];
    },
    draw: function (g, st) {
      var c = g.c, pl = PL1, ch = st.challenge,
        before = st.rows, op = st.op, after = op ? P.applyOp(before, op) : before,
        u = op ? seg(st.t, st.opStart, 1) : 0,
        grow = ch ? seg(st.t, 0, st.opStart) : 1,
        cols = [c.ink, c.blue], k;
      g.clip(pl.box.x, pl.box.y, pl.box.w, pl.box.h);
      drawPlane(g, pl);
      if (op && op.kind !== "swap" && u > 0 && u < 1 && grow >= 1) drawLine1(g, before[op.i], { col: c.muted, dash: [5, 4], w: 1.5 });
      var cur = [0, 1].map(function (j) {
        return op && op.kind !== "swap" ? before[j].map(function (v, q) { return lerp(v, after[j][q], u); }) : before[j];
      });
      if (grow > 0)
        for (k = 0; k < 2; k++) drawLine1(g, cur[k], { col: op && op.kind === "swap" && u >= 0.5 ? cols[1 - k] : cols[k], w: 3, t: grow });
      var det = cur[0][0] * cur[1][1] - cur[1][0] * cur[0][1];
      if (grow >= 1 && Math.abs(det) > 1e-9) {
        var x0 = (cur[0][2] * cur[1][1] - cur[1][2] * cur[0][1]) / det, y0 = (cur[0][0] * cur[1][2] - cur[1][0] * cur[0][2]) / det, q = pl.P([x0, y0]);
        if (Math.abs(x0) <= pl.R && Math.abs(y0) <= pl.R) {
          g.dot(q[0], q[1], { r: 6, col: c.ink });
          g.text("(" + num(Math.round(x0 * 100) / 100) + ", " + num(Math.round(y0 * 100) / 100) + ")", q[0] + 4, q[1] - 13, { size: 11 });
        }
      }
      if (st.guess && st.guess.pt && Math.abs(st.guess.pt[0]) <= pl.R && Math.abs(st.guess.pt[1]) <= pl.R) {
        var gq = pl.P(st.guess.pt);
        g.dot(gq[0], gq[1], { r: 8, hollow: true, col: c.muted, dash: [3, 3] });
      }
      g.unclip();
      if (!st.locked) [0, 1].forEach(function (j) {
        if (!(cur[j][0] || cur[j][1])) return;
        var p = pl.P(grip1(cur[j], j));
        g.dot(p[0], p[1], { r: 8, hollow: true, col: cols[j] });
        g.dot(p[0], p[1], { r: 3, col: cols[j] });
      });
      // the augmented matrix, with each row in its line's colour
      var M = u >= 0.5 ? after : before;
      g.text("Augmented matrix", 292, 48, { size: 11, col: c.muted, halo: false });
      drawMat(g, M, 246, 58, { cw: 34, ch: 32, size: 14, bar: true, cols: cols, hiRows: op && u > 0 && u < 1 && op.kind !== "swap" ? [op.i] : op && op.kind === "swap" && u > 0 && u < 1 ? [0, 1] : u >= 1 && op && op.kind !== "swap" ? [op.i] : null });
      g.text("R1", 230, 74, { size: 11, col: c.ink, halo: false });
      g.text("R2", 230, 106, { size: 11, col: c.blue, halo: false });
      if (op && u > 0) g.text(P.opText(op), 292, 140, { size: 13, weight: 800, col: c.act });
      // what the system says, once the move is done
      var fin = after;
      if (u >= 1 || !op) {
        if (!ch || st.t >= 1) {
          wrapText(verdict1(fin).replace(": ", ":\n"), 16).forEach(function (ln, i) {
            g.text(ln, 292, 172 + i * 18, { size: 13, weight: 800, col: c.blue });
          });
        }
      }
      // the equations in words, one under the other
      var eqs = op && op.kind !== "swap" ? [0, 1].map(function (j) { return u >= 0.5 ? after[j] : before[j]; }) : M;
      g.text("1: " + eqTxt(eqs[0]), 6, 268, { align: "left", size: 13, col: cols[0] });
      g.text("2: " + eqTxt(eqs[1]), 6, 288, { align: "left", size: 13, col: cols[1] });
      var zero = null;
      [0, 1].forEach(function (j) {
        if (u >= 0.5 && op && !eqs[j][0] && !eqs[j][1]) zero = eqs[j][2] === 0 ? "0 = 0 is always true: it only repeats an equation" : "0 = " + num(eqs[j][2]) + " is never true";
      });
      if (zero && u >= 1) g.text(zero, 6, 306, { align: "left", size: 11, weight: 700, col: c.blue, halo: false });
    },
  });
  function sysOp(r, op) {
    return P.applyOp(r, op);
  }
  var SOL_NO = "No solution", SOL_ONE = "Exactly one solution", SOL_MANY = "Infinitely many solutions";
  function sysSpec(kind, p) {
    var s = { ref: "6.1", kind: kind, scene: { rows: p.rows, op: p.op, opStart: 0.4, caption: "Row move: " + P.opText(p.op) } };
    var rows = p.rows, op = p.op, after = sysOp(rows, op), res = after[op.i];
    if (kind === "rowop") {
      var m = -op.k, R1 = rows[op.j], R2 = rows[op.i],
        slipRhs = [res[0], res[1], R2[2]], slipSign = P.applyOp(rows, { kind: "add", i: op.i, j: op.j, k: -op.k })[op.i];
      s.id = "sys-rowop";
      s.short = "Row move on the whole row";
      s.prompt = "The rows are " + rowTxt(rows[0]) + " and " + rowTxt(rows[1]) + ", with the bar before the right-hand side. You apply " + P.opText(op) + ". What is the new row " + (op.i + 1) + "?";
      s.opts = [valOpt(rowTxt(slipRhs), slipRhs, res, { text: rowTxt(slipRhs) }), valOpt(rowTxt(slipSign), slipSign, res, { text: rowTxt(slipSign) }), valOpt(rowTxt(res), res, res, { text: rowTxt(res) })];
      s.why =
        "The move changes every entry of the row, the number after the bar included: " + num(R2[2]) + (m < 0 ? " + " : " " + MINUS + " ") + par(Math.abs(m)) + " \u00b7 " + par(R1[2]) + " = " + num(res[2]) + ", so row " + (op.i + 1) + " becomes " + rowTxt(res) + ". Leaving the right-hand side as it was gives " + rowTxt(slipRhs) + ", which is a different equation. Adding row " + (op.j + 1) + " instead of subtracting it does not clear " + V("x") + ": the first entry becomes " + num(slipSign[0]) + ".";
      s.rule = rule("Three row operations", ["Echelon form", "Rank and the number of solutions"], 1);
    } else if (kind === "parallel") {
      s.id = "sys-parallel";
      s.short = "Proportional left sides";
      s.prompt = "How many solutions does the system " + eqTxt(rows[0]) + " and " + eqTxt(rows[1]) + " have?";
      s.opts = [SOL_MANY, SOL_NO, SOL_ONE].map(function (t) { return opt(t, { text: t }, t === SOL_NO, t); });
      s.why =
        "Remove " + V("x") + " with " + P.opText(op) + ": row " + (op.i + 1) + " becomes " + rowTxt(res) + ", which says 0 = " + num(res[2]) + ". That is never true, so the lines are parallel and no point lies on both. The left sides are multiples of each other, but the right sides do not match the same multiple, so the lines are not the same line.";
      s.rule = rule("Rank and the number of solutions", ["Three row operations", "Size and entries"], 0);
    } else if (kind === "zero") {
      s.id = "sys-zero";
      s.short = "A zero row";
      s.prompt = "Row reduction of " + eqTxt(rows[0]) + " and " + eqTxt(rows[1]) + " ends with the row " + rowTxt(res) + ". What does that row tell you about the solutions?";
      s.opts = [SOL_NO, "Only x = 0 and y = 0", SOL_MANY].map(function (t) { return opt(t, { text: t }, t === SOL_MANY, t); });
      s.why =
        "The row " + rowTxt(res) + " says 0 = 0, which is always true: it only means the second equation repeated the first. Both equations draw the same line, so every point on it is a solution. A row that says 0 equals a number that is not zero would be the trouble. The zeros are not the answer for " + V("x") + " and " + V("y") + ".";
      s.rule = rule("Rank and the number of solutions", ["Echelon form", "Three row operations"], 1);
    } else {
      var sol = P.solve2(rows), x0 = sol.x[0], y0 = sol.y[0], kk = op.k, newRow = after[op.i];
      var scaled = [kk * x0, kk * y0], swapped = [y0, x0], truth = [x0, y0];
      s.id = "sys-point";
      s.short = "The crossing point stays";
      s.prompt = "The lines " + eqTxt(rows[0]) + " and " + eqTxt(rows[1]) + " cross at " + vec(truth) + ". " + opWords(op) + ". Where do the old line " + (op.j + 1) + " and the new line " + (op.i + 1) + " cross?";
      s.opts = [truth, scaled, swapped].map(function (v) { return valOpt(vec(v), v, truth, { text: vec(v), pt: v }); });
      s.why =
        "The new row is " + rowTxt(newRow) + ", that is " + eqTxt(newRow, true) + ". Put in " + V("x") + " = " + num(x0) + " and " + V("y") + " = " + num(y0) + ": " + par(newRow[0]) + " \u00b7 " + par(x0) + " + " + par(newRow[1]) + " \u00b7 " + par(y0) + " = " + num(newRow[0] * x0 + newRow[1] * y0) + ", which is its right-hand side. A point that fits both old equations fits the new one, so the crossing point does not move. Only the line pivots about it.";
      s.rule = rule("Three row operations", ["Matrix product", "Echelon form"], 0);
    }
    return s;
  }
  function par(v) {
    return v < 0 ? "(" + num(v) + ")" : num(v);
  }
  function sysFixed() {
    var a = sysSpec("rowop", { rows: [[1, 2, 5], [3, 1, 5]], op: { kind: "add", i: 1, j: 0, k: -3 } }),
      b = sysSpec("parallel", { rows: [[3, -6, 9], [1, -2, 4]], op: { kind: "add", i: 0, j: 1, k: -3 } }),
      z = sysSpec("zero", { rows: [[1, 2, 3], [3, 6, 9]], op: { kind: "add", i: 1, j: 0, k: -3 } }),
      p = sysSpec("point", { rows: [[1, 2, 8], [3, -1, 3]], op: { kind: "add", i: 1, j: 0, k: 2 } });
    return [a, b, z, p];
  }
  function sysGen() {
    var kind = pick(["rowop", "parallel", "zero", "point"]), s, m, rows;
    if (kind === "rowop") {
      var a1 = between(1, 3), b1 = between(-4, 4), c1 = between(-6, 8), mm = pick([-3, -2, -1, 1, 2, 3]), b2 = between(-4, 4), c2 = between(-6, 8);
      if (!b1 || b2 === mm * b1 || c2 === mm * c1) return null;
      s = sysSpec("rowop", { rows: [[a1, b1, c1], [mm * a1, b2, c2]], op: { kind: "add", i: 1, j: 0, k: -mm } });
    } else if (kind === "parallel" || kind === "zero") {
      var a = between(1, 3) * pick([-1, 1]), b = between(1, 4) * pick([-1, 1]), c = between(-5, 8);
      m = pick([2, 3, -2, -3]);
      var delta = kind === "parallel" ? pick([-3, -2, -1, 1, 2, 3]) : 0;
      rows = [[a, b, c], [m * a, m * b, m * c + delta]];
      s = sysSpec(kind, { rows: rows, op: { kind: "add", i: 1, j: 0, k: -m } });
    } else {
      var x0 = between(-3, 4), y0 = between(-3, 4), A = [[between(1, 3), between(-3, 3)], [between(-3, 3), between(-3, 3)]];
      if (x0 === y0 || P.det2(A) === 0) return null;
      var kk = pick([-3, -2, 2, 3]);
      rows = A.map(function (r) { return [r[0], r[1], r[0] * x0 + r[1] * y0]; });
      s = sysSpec("point", { rows: rows, op: { kind: "add", i: 1, j: 0, k: kk } });
      if (!A[0][0] && !A[0][1]) return null;
    }
    s.id = "gen-" + s.id;
    return s;
  }
  register(sys, { id: "systems", title: "6.1 Systems of linear equations", section: sectionOf("systems") }, sysFixed(), sysGen);
  (function () {
    var f = sectionOf("systems").querySelector("form"), msg = ctl(f, "msg"), go = ctl(f, "apply"), back = ctl(f, "reset");
    function say(t) {
      if (msg) msg.textContent = t;
    }
    if (go) go.addEventListener("click", function () {
      var st = sys.st;
      if (st.locked || st.animating) return;
      var kind = ctl(f, "move").value, k = +ctl(f, "k").value, i = +ctl(f, "target").value, op;
      if (kind === "swap") op = { kind: "swap", i: 0, j: 1 };
      else if (kind === "scale") {
        if (!k) return say("Multiplying a row by 0 is not a move: it would throw the equation away. Choose another number.");
        op = { kind: "scale", i: i, k: k };
      } else {
        if (!k) return say("Adding 0 times a row changes nothing. Choose another multiple.");
        op = { kind: "add", i: i, j: 1 - i, k: k };
      }
      var after = P.applyOp(st.rows, op);
      if (after.some(function (r) { return r.some(function (v) { return Math.abs(v) > 40; }); })) return say("The numbers are getting large. Press Back to the start.");
      say("");
      st.op = op;
      st.opStart = 0;
      st.t = 0;
      st.animating = true;
      Lab.tween(900, function (t) {
        st.t = t;
        sys.paint();
      }).then(function () {
        st.rows = after;
        st.op = null;
        st.t = 1;
        st.animating = false;
        sys.changed();
      });
    });
    if (back) back.addEventListener("click", function () {
      var st = sys.st;
      if (st.locked) return;
      st.rows = copyRows(PRESETS1[ctl(f, "preset").value]);
      st.op = null;
      st.t = 1;
      st.animating = false;
      say("");
      sys.changed();
    });
  })();


  /* ================= 6.3 Matrix products and transformations ================= */
  // Three pictures of one idea: the columns of A carry the unit square; AB is B first, then A; each entry of AB is a row meeting a column.
  var PL2 = plane({ x: 4, y: 42, w: 210, h: 210 }, 6);
  var MAPS = {
    turn: { rows: [[0, -1], [1, 0]], text: "a quarter turn counterclockwise", name: "Quarter turn" },
    stretch: { rows: [[2, 0], [0, 1]], text: "doubles x and keeps y", name: "Stretch x" },
    shear: { rows: [[1, 1], [0, 1]], text: "slides each point right by its height", name: "Shear" },
    flip: { rows: [[1, 0], [0, -1]], text: "flips the plane over the x-axis", name: "Flip" },
    mirror: { rows: [[0, 1], [1, 0]], text: "swaps x and y", name: "Mirror in y = x" },
    double: { rows: [[2, 0], [0, 2]], text: "doubles every point", name: "Double" },
  };
  var BASE_A = [[3, -2, 1], [0, 2, -1], [1, 0, 2]], BASE_B = [[2, 1, 0], [-1, 3, 2], [4, 0, -1]];
  function sliceM(M, m, n) {
    return M.slice(0, m).map(function (r) { return r.slice(0, n); });
  }
  function drawCols(g, st) {
    var c = g.c, pl = PL2, M = mixI(st.A, st.t), e1 = [M[0][0], M[1][0]], e2 = [M[0][1], M[1][1]], O = pl.P([0, 0]),
      tip = [e1[0] + e2[0], e1[1] + e2[1]];
    g.clip(pl.box.x, pl.box.y, pl.box.w, pl.box.h);
    drawPlane(g, pl);
    g.poly([[0, 0], [1, 0], [1, 1], [0, 1]].map(pl.P), { stroke: c.muted, dash: [4, 3], w: 1.5 });
    g.poly([[0, 0], e1, tip, e2].map(pl.P), { fill: c.course, alpha: 0.6, stroke: c.ink, w: 2 });
    var x = st.x, p1 = [x[0] * e1[0], x[0] * e1[1]], p2 = [p1[0] + x[1] * e2[0], p1[1] + x[1] * e2[1]], q1 = pl.P(p1), q2 = pl.P(p2), a = pl.P(e1), b = pl.P(e2);
    g.line(O[0], O[1], q1[0], q1[1], { col: c.ink, w: 1.5, dash: [5, 4] });
    g.line(q1[0], q1[1], q2[0], q2[1], { col: c.blue, w: 1.5, dash: [5, 4] });
    g.arrow(O[0], O[1], a[0], a[1], { col: c.ink, w: 3 });
    g.arrow(O[0], O[1], b[0], b[1], { col: c.blue, w: 3 });
    g.text("col 1", a[0], a[1] + (e1[1] >= 0 ? -12 : 12), { size: 11, col: c.ink });
    g.text("col 2", b[0], b[1] + (e2[1] >= 0 ? -12 : 12), { size: 11, col: c.blue });
    var xq = pl.P(x);
    g.dot(xq[0], xq[1], { r: 5, hollow: true, col: c.ink });
    g.dot(q2[0], q2[1], { r: 6, col: c.act });
    if (st.t > 0.98) g.text(vec([Math.round(p2[0] * 100) / 100, Math.round(p2[1] * 100) / 100]), q2[0], q2[1] + (p2[1] >= 0 ? -14 : 14), { size: 12, weight: 800, col: c.act });
    if (st.guess && st.guess.pt) {
      var gq = pl.P(st.guess.pt);
      g.dot(gq[0], gq[1], { r: 9, hollow: true, col: c.muted, dash: [3, 3] });
    }
    g.unclip();
    if (!st.locked) {
      [[e1, c.ink], [e2, c.blue]].forEach(function (h) {
        var p = pl.P(h[0]);
        g.dot(p[0], p[1], { r: 8, hollow: true, col: h[1] });
      });
      g.dot(xq[0], xq[1], { r: 8, hollow: true, col: c.ink });
    }
    g.text("A", 292, 50, { size: 13, weight: 800 });
    drawMat(g, st.A, 258, 60, { cw: 34, ch: 30, size: 15 });
    g.text("x = " + vec(x), 292, 140, { size: 12, col: c.ink });
    if (st.t > 0) {
      g.text(num(x[0]) + "\u00b7col 1 + " + num(x[1]) + "\u00b7col 2", 292, 166, { size: 11, col: c.act });
      g.text(num(x[0]) + "\u00b7" + vec([st.A[0][0], st.A[1][0]]) + " + " + num(x[1]) + "\u00b7" + vec([st.A[0][1], st.A[1][1]]), 292, 186, { size: 11, col: c.muted, halo: false });
    }
    if (st.t > 0.98) g.text("A x = " + vec(P.mulVec(st.A, x)), 292, 212, { size: 13, weight: 800, col: c.act });
    g.text("Dashed path: " + num(x[0]) + " " + TIMES + " col 1, then " + num(x[1]) + " " + TIMES + " col 2", 6, 268, { align: "left", size: 11, col: c.muted, halo: false });
    g.text("Column 1 is the landing place of (1, 0), column 2 of (0, 1)", 6, 286, { align: "left", size: 11, col: c.muted, halo: false });
  }
  function drawOrder(g, st) {
    var c = g.c, pl = PL2, A = MAPS[st.mapA].rows, B = MAPS[st.mapB].rows, ab = st.order === "AB",
      first = ab ? B : A, second = ab ? A : B, s1 = seg(st.t, 0, 0.5), s2 = seg(st.t, 0.5, 1),
      M1 = mixI(first, s1), M2 = mixI(second, s2), total = P.mul(M2, M1);
    g.clip(pl.box.x, pl.box.y, pl.box.w, pl.box.h);
    drawPlane(g, pl);
    var sq = [[0, 0], [1, 0], [1, 1], [0, 1]];
    g.poly(sq.map(pl.P), { stroke: c.muted, dash: [4, 3], w: 1.5 });
    if (s2 > 0) g.poly(sq.map(function (q) { return pl.P(apply2(first, q)); }), { stroke: c.muted, dash: [2, 3], w: 1.5 });
    g.poly(sq.map(function (q) { return pl.P(apply2(total, q)); }), { fill: c.course, alpha: 0.6, stroke: c.ink, w: 2 });
    var p = st.p, p1 = apply2(first, p), p2 = apply2(second, p1), at = apply2(total, p);
    var q0 = pl.P(p), q1 = pl.P(p1), q2 = pl.P(p2), qa = pl.P(at);
    if (s1 > 0) g.arrow(q0[0], q0[1], q1[0], q1[1], { col: c.ink, w: 2, dash: [5, 4], t: s1 });
    if (s2 > 0) g.arrow(q1[0], q1[1], q2[0], q2[1], { col: c.blue, w: 2, dash: [5, 4], t: s2 });
    g.dot(q0[0], q0[1], { r: 5, hollow: true, col: c.ink });
    if (st.t >= 1) {
      var other = ab ? apply2(B, apply2(A, p)) : apply2(A, apply2(B, p)), qo = pl.P(other);
      if (Math.abs(other[0] - p2[0]) + Math.abs(other[1] - p2[1]) > 1e-9) g.dot(qo[0], qo[1], { r: 5, hollow: true, col: c.muted, dash: [3, 3] });
      g.dot(q2[0], q2[1], { r: 6, col: c.act });
    }
    if (st.guess && st.guess.pt) {
      var gq = pl.P(st.guess.pt);
      g.dot(gq[0], gq[1], { r: 9, hollow: true, col: c.muted, dash: [3, 3] });
    }
    g.unclip();
    if (!st.locked) g.dot(q0[0], q0[1], { r: 8, hollow: true, col: c.ink });
    g.text("A: " + MAPS[st.mapA].name.toLowerCase(), 292, 48, { size: 11, weight: 800 });
    drawMat(g, A, 266, 58, { cw: 26, ch: 22, size: 13 });
    g.text("B: " + MAPS[st.mapB].name.toLowerCase(), 292, 118, { size: 11, weight: 800 });
    drawMat(g, B, 266, 128, { cw: 26, ch: 22, size: 13 });
    var what = s1 <= 0 && s2 <= 0 ? "" : s2 <= 0 ? "Step 1: " + (ab ? "B" : "A") + " acts" : "Step 2: " + (ab ? "A" : "B") + " acts";
    if (what) g.text(what, 292, 196, { size: 12, weight: 800, col: c.act });
    if (st.t >= 1) {
      var oth = ab ? apply2(B, apply2(A, p)) : apply2(A, apply2(B, p));
      g.text((ab ? "AB" : "BA") + " x = " + vec(p2), 292, 222, { size: 13, weight: 800, col: c.act });
      g.text((ab ? "BA" : "AB") + " x = " + vec(oth), 292, 242, { size: 12, weight: 600, col: c.muted, halo: false });
    }
    g.text("x = " + vec(p), 6, 268, { align: "left", size: 12 });
    if (st.t >= 1 || !st.challenge) g.text((ab ? "AB x = A(B x)" : "BA x = B(A x)") + ": the matrix next to x acts first", 6, 288, { align: "left", size: 11, col: c.muted, halo: false });
  }
  function entryLayout(st) {
    var m = st.EA.length, n = st.EA[0].length, n2 = st.EB.length, p = st.EB[0].length, gap = 26,
      cell = Math.min(28, Math.floor((VW - 24 - 2 * gap) / (n + p + p))),
      total = (n + p + p) * cell + 2 * gap, x0 = Math.round((VW - total) / 2);
    return { m: m, n: n, n2: n2, p: p, cell: cell, xA: x0, xB: x0 + n * cell + gap, xC: x0 + n * cell + gap + p * cell + gap, y: 66 };
  }
  function drawEntry(g, st) {
    var c = g.c, L = entryLayout(st), A = st.EA, B = st.EB, m = L.m, n = L.n, n2 = L.n2, p = L.p, cell = L.cell, i, j, k,
      ok = n === n2, C = ok ? P.mul(A, B) : null, sel = st.sel || [0, 0], si = Math.min(sel[0], m - 1), sj = Math.min(sel[1], p - 1),
      pairs = Math.max(n, n2), shownPairs = st.fill === "all" && st.challenge ? 0 : Math.floor(seg(st.t, 0, 1) * (pairs + 0.999)),
      fillN = Math.floor(seg(st.t, 0, 1) * (m * p + 0.999)),
      hideOut = st.challenge && st.fill === "all" && st.t <= 0;
    if (!st.challenge) shownPairs = pairs;
    function box(x, y, o) {
      g.rect(x, y, cell, cell, o);
    }
    g.text("A  " + sizeTxt(m, n), L.xA + (n * cell) / 2, 54, { size: 11, col: c.muted, halo: false });
    g.text("B  " + sizeTxt(n2, p), L.xB + (p * cell) / 2, 54, { size: 11, col: c.muted, halo: false });
    g.text("AB  " + (ok && !hideOut ? sizeTxt(m, p) : "?"), L.xC + (p * cell) / 2, 54, { size: 11, col: c.muted, halo: false });
    g.text(TIMES, L.xB - 13, L.y + (Math.max(m, n2) * cell) / 2, { size: 16, weight: 800, halo: false });
    g.text("=", L.xC - 13, L.y + (Math.max(m, n2) * cell) / 2, { size: 16, weight: 800, halo: false });
    // the row of A and the column of B that meet at the chosen entry
    if (st.sel) {
      g.rect(L.xA, L.y + si * cell, n * cell, cell, { fill: c.course, alpha: 0.75 });
      g.rect(L.xB + sj * cell, L.y, cell, n2 * cell, { fill: c.course, alpha: 0.75 });
    }
    drawMat(g, A, L.xA, L.y, { cw: cell, ch: cell, size: 12 });
    drawMat(g, B, L.xB, L.y, { cw: cell, ch: cell, size: 12 });
    // pairs lighting up: A(i, k) with B(k, j)
    for (k = 0; k < Math.min(shownPairs, pairs); k++) {
      if (k < n) g.rect(L.xA + k * cell + 2, L.y + si * cell + 2, cell - 4, cell - 4, { stroke: c.act, w: 2.5 });
      if (k < n2) g.rect(L.xB + sj * cell + 2, L.y + k * cell + 2, cell - 4, cell - 4, { stroke: c.act, w: 2.5 });
    }
    for (i = 0; i < m && !hideOut; i++)
      for (j = 0; j < p; j++) {
        var idx = i * p + j, isSel = i === si && j === sj;
        box(L.xC + j * cell, L.y + i * cell, { stroke: isSel ? c.act : c.muted, w: isSel ? 2.5 : 1.2, dash: ok ? null : [3, 3] });
        var show1 = ok && (st.fill === "all" ? (st.challenge ? idx < fillN : true) : isSel ? shownPairs >= pairs : !st.challenge);
        if (show1) g.num(C[i][j], L.xC + j * cell + cell / 2, L.y + i * cell + cell / 2, { size: 12, weight: 700, halo: false });
        else if (!ok) g.text("?", L.xC + j * cell + cell / 2, L.y + i * cell + cell / 2, { size: 12, col: c.muted, halo: false });
      }
    // the sum for the chosen entry, one pair at a time
    var yy = L.y + Math.max(m, n2) * cell + 22;
    if (st.sel) {
      g.text("Row " + (si + 1) + " of A with column " + (sj + 1) + " of B", 8, yy, { align: "left", size: 12, weight: 700 });
      var parts = [], sum = 0;
      for (k = 0; k < Math.min(n, n2); k++)
        if (k < shownPairs) {
          parts.push(par(A[si][k]) + "\u00b7" + par(B[k][sj]));
          sum += A[si][k] * B[k][sj];
        }
      if (parts.length) g.text(parts.join(" + "), 8, yy + 20, { align: "left", size: 12, col: c.ink });
      if (ok && shownPairs >= pairs) g.text("= " + num(sum), 8, yy + 40, { align: "left", size: 14, weight: 800, col: c.act });
      if (!ok && shownPairs >= pairs) g.text("The row has " + n + " entries, the column " + n2 + ": some have no partner", 8, yy + 40, { align: "left", size: 11, weight: 700, col: c.blue, halo: false });
    }
    var sz = "(" + sizeTxt(m, n) + ") \u00b7 (" + sizeTxt(n2, p) + ")";
    if (!hideOut) g.text(ok ? sz + " gives " + sizeTxt(m, p) : sz + ": " + n + " \u2260 " + n2 + ", not defined", 8, 300, { align: "left", size: 12, weight: 800, col: ok ? c.act : c.blue, halo: false });
    if (!st.locked && st.sel) {
      g.rect(L.xC + sj * cell - 3, L.y + si * cell - 3, cell + 6, cell + 6, { stroke: c.ink, w: 1.5, dash: [3, 2] });
    }
  }
  var xf = bench({
    id: "transform",
    defaults: function () {
      return { view: "cols", A: [[2, 1], [0, 2]], x: [1, 1], mapA: "turn", mapB: "stretch", order: "AB", p: [1, 0], EA: sliceM(BASE_A, 2, 3), EB: sliceM(BASE_B, 3, 2), sel: [1, 0], fill: "sel", caption: "Where the columns send the unit square" };
    },
    handles: function (st) {
      if (st.view === "cols") {
        var out = [], cols = [[0, "Column 1"], [1, "Column 2"]];
        cols.forEach(function (h) {
          var j = h[0], tipv = [st.A[0][j], st.A[1][j]], q = PL2.P(tipv);
          out.push({
            id: "col" + j,
            x: q[0],
            y: q[1],
            label: h[1] + " of A is " + vec(tipv) + ".",
            set: function (s, lx, ly) {
              var u = PL2.inv(lx, ly);
              s.A[0][j] = clamp(Math.round(u[0]), -3, 3);
              s.A[1][j] = clamp(Math.round(u[1]), -3, 3);
            },
            nudge: function (s, dx, dy, big) {
              s.A[0][j] = clamp(s.A[0][j] + dx * (big ? 2 : 1), -3, 3);
              s.A[1][j] = clamp(s.A[1][j] + dy * (big ? 2 : 1), -3, 3);
            },
          });
        });
        var xq = PL2.P(st.x);
        out.push({
          id: "x",
          x: xq[0],
          y: xq[1],
          label: "Point x is " + vec(st.x) + ".",
          set: function (s, lx, ly) {
            var u = PL2.inv(lx, ly);
            s.x = [clamp(Math.round(u[0]), -2, 2), clamp(Math.round(u[1]), -2, 2)];
          },
          nudge: function (s, dx, dy, big) {
            s.x = [clamp(s.x[0] + dx * (big ? 2 : 1), -2, 2), clamp(s.x[1] + dy * (big ? 2 : 1), -2, 2)];
          },
        });
        return out;
      }
      if (st.view === "order") {
        var pq = PL2.P(st.p);
        return [{
          id: "p",
          x: pq[0],
          y: pq[1],
          label: "Point x is " + vec(st.p) + ".",
          set: function (s, lx, ly) {
            var u = PL2.inv(lx, ly);
            s.p = [clamp(Math.round(u[0]), -2, 2), clamp(Math.round(u[1]), -2, 2)];
          },
          nudge: function (s, dx, dy, big) {
            s.p = [clamp(s.p[0] + dx * (big ? 2 : 1), -2, 2), clamp(s.p[1] + dy * (big ? 2 : 1), -2, 2)];
          },
        }];
      }
      var L = entryLayout(st);
      if (L.n !== L.n2) return [];
      var si = Math.min(st.sel[0], L.m - 1), sj = Math.min(st.sel[1], L.p - 1);
      return [{
        id: "pick",
        anywhere: true,
        x: L.xC + sj * L.cell + L.cell / 2,
        y: L.y + si * L.cell + L.cell / 2,
        label: "Chosen entry: row " + (si + 1) + ", column " + (sj + 1) + " of AB.",
        set: function (s, lx, ly) {
          s.sel = [clamp(Math.floor((ly - L.y) / L.cell), 0, L.m - 1), clamp(Math.floor((lx - L.xC) / L.cell), 0, L.p - 1)];
        },
        nudge: function (s, dx, dy) {
          s.sel = [clamp(si - dy, 0, L.m - 1), clamp(sj + dx, 0, L.p - 1)];
        },
      }];
    },
    read: function (f, st) {
      st.view = ctl(f, "view").value;
      st.mapA = ctl(f, "mapa").value;
      st.mapB = ctl(f, "mapb").value;
      st.order = ctl(f, "order").value;
      var m = +ctl(f, "m").value, n = +ctl(f, "n").value, n2 = +ctl(f, "n2").value, p = +ctl(f, "p").value;
      if (st.view === "entry") {
        st.EA = sliceM(BASE_A, m, n);
        st.EB = sliceM(BASE_B, n2, p);
        st.sel = [clamp(st.sel[0], 0, m - 1), clamp(st.sel[1], 0, p - 1)];
        st.fill = "sel";
      }
      st.caption = { cols: "Where the columns send the unit square", order: "AB means B first, then A", entry: "One entry: a row meets a column" }[st.view];
      show(rowOf(ctl(f, "order")), st.view === "order");
      show(rowOf(ctl(f, "mapa")), st.view === "order");
      show(rowOf(ctl(f, "mapb")), st.view === "order");
      ["m", "n", "n2", "p"].forEach(function (k) {
        show(rowOf(ctl(f, k)), st.view === "entry");
      });
    },
    write: function (f, st) {
      ["m", "n", "n2", "p"].forEach(function (k) {
        setOut(f, k, ctl(f, k).value);
      });
    },
    rows: function (st) {
      if (st.view === "cols") return [["Column 1", vec([st.A[0][0], st.A[1][0]])], ["Column 2", vec([st.A[0][1], st.A[1][1]])], ["A x", vec(P.mulVec(st.A, st.x))], ["Unit square lands as", "area " + num(Math.abs(P.det2(st.A)))]];
      if (st.view === "order") {
        var A = MAPS[st.mapA].rows, B = MAPS[st.mapB].rows;
        return [["AB x", vec(P.mulVec(A, P.mulVec(B, st.p)))], ["BA x", vec(P.mulVec(B, P.mulVec(A, st.p)))], ["Same?", P.mul(A, B).join() === P.mul(B, A).join() ? "AB = BA here" : "AB and BA differ"]];
      }
      var L = entryLayout(st);
      if (L.n !== L.n2) return [["Sizes", sizeTxt(L.m, L.n) + " and " + sizeTxt(L.n2, L.p)], ["Product", "not defined: " + L.n + " \u2260 " + L.n2]];
      var sel = st.sel || [0, 0], si = Math.min(sel[0], L.m - 1), sj = Math.min(sel[1], L.p - 1);
      return [["Sizes", sizeTxt(L.m, L.n) + " \u00b7 " + sizeTxt(L.n2, L.p) + " gives " + sizeTxt(L.m, L.p)], ["Entry (" + (si + 1) + ", " + (sj + 1) + ")", num(P.mul(st.EA, st.EB)[si][sj])]];
    },
    draw: function (g, st) {
      if (st.view === "cols") drawCols(g, st);
      else if (st.view === "order") drawOrder(g, st);
      else drawEntry(g, st);
    },
  });
  function xfSpec(kind, p) {
    var s = { ref: "6.3", kind: kind, scene: {} };
    if (kind === "columns") {
      var A = p.A, x = p.x, truth = P.mulVec(A, x), slipRows = P.mulVec(P.transpose(A), x), slipSwap = P.mulVec(A, [x[1], x[0]]);
      s.id = "xf-columns";
      s.short = "Columns carry the point";
      s.prompt = "A has columns " + vec([A[0][0], A[1][0]]) + " and " + vec([A[0][1], A[1][1]]) + ". Where does the point " + vec(x) + " land?";
      s.scene = { view: "cols", A: A, x: x, caption: "Where the columns send the unit square" };
      s.opts = [slipSwap, slipRows, truth].map(function (v) { return valOpt(vec(v), v, truth, { text: vec(v), pt: v }); });
      s.why =
        V("A") + V("x") + " = " + num(x[0]) + " \u00b7 (column 1) + " + num(x[1]) + " \u00b7 (column 2) = " + num(x[0]) + " \u00b7 " + vec([A[0][0], A[1][0]]) + " + " + num(x[1]) + " \u00b7 " + vec([A[0][1], A[1][1]]) + " = " + vec(truth) + ". Reading the rows as if they were columns gives " + vec(slipRows) + ", and giving column 1 the amount meant for column 2 gives " + vec(slipSwap) + ".";
      s.rule = rule("Matrix product", ["Transpose", "Size and entries"], 2);
    } else if (kind === "order") {
      var a = MAPS[p.a], b = MAPS[p.b], pt = p.p, tr = P.mulVec(a.rows, P.mulVec(b.rows, pt)), ba = P.mulVec(b.rows, P.mulVec(a.rows, pt)),
        had = P.mulVec([[a.rows[0][0] * b.rows[0][0], a.rows[0][1] * b.rows[0][1]], [a.rows[1][0] * b.rows[1][0], a.rows[1][1] * b.rows[1][1]]], pt);
      s.id = "xf-order";
      s.short = "Which matrix acts first";
      s.prompt = "A has rows " + vec(a.rows[0]) + " and " + vec(a.rows[1]) + ": " + a.text + ". B has rows " + vec(b.rows[0]) + " and " + vec(b.rows[1]) + ": " + b.text + ". Under the product AB, where does the point " + vec(pt) + " land?";
      s.scene = { view: "order", mapA: p.a, mapB: p.b, order: "AB", p: pt, caption: "Two matrices, one point" };
      s.opts = [tr, ba, had].map(function (v) { return valOpt(vec(v), v, tr, { text: vec(v), pt: v }); });
      s.why =
        "In " + V("AB") + V("x") + " the matrix next to " + V("x") + " acts first: " + V("B") + " sends " + vec(pt) + " to " + vec(P.mulVec(b.rows, pt)) + ", then " + V("A") + " sends that to " + vec(tr) + ". Doing " + V("A") + " first gives " + vec(ba) + ", which is the product " + V("BA") + ", a different matrix. Multiplying matching entries is not the matrix product; it gives a map that sends " + vec(pt) + " to " + vec(had) + ".";
      s.rule = rule("Order matters", ["Matrix product", "Transpose"], 0);
    } else if (kind === "size") {
      var m = p.m, n = p.n, q = p.q;
      s.id = "xf-size";
      s.short = "Size of a product";
      s.prompt = "A is " + sizeTxt(m, n) + " and B is " + sizeTxt(n, q) + ". What size is the product AB?";
      s.scene = { view: "entry", EA: p.EA, EB: p.EB, sel: null, fill: "all", caption: "Sizes of A, B and the product AB" };
      var want = [m, q];
      s.opts = [[n, n], want, [q, m]].map(function (v) { return valOpt(sizeTxt(v[0], v[1]), v, want, { text: sizeTxt(v[0], v[1]) }); });
      s.why =
        "The inner numbers (" + n + " and " + n + ") match, so the product exists; the outer numbers give its size: " + sizeTxt(m, q) + ", with " + m + " rows from " + V("A") + " and " + q + " columns from " + V("B") + ". Keeping the inner number twice gives " + sizeTxt(n, n) + ", and putting the outer numbers the other way round gives " + sizeTxt(q, m) + ".";
      s.rule = rule("Matrix product", ["Size and entries", "Order matters"], 1);
    } else {
      var EA = p.EA, EB = p.EB, i = p.i, j = p.j, Cm = P.mul(EA, EB), tv = Cm[i][j], swap = Cm[j] && Cm[j][i] !== undefined ? Cm[j][i] : null, other = Cm[i][1 - j];
      s.id = "xf-entry";
      s.short = "Row i, column j";
      s.prompt = "A has rows " + listAnd(EA.map(vec)) + ". B has rows " + listAnd(EB.map(vec)) + ". What is the entry in row " + (i + 1) + ", column " + (j + 1) + " of AB?";
      s.scene = { view: "entry", EA: EA, EB: EB, sel: [i, j], fill: "sel", caption: "One entry: row " + (i + 1) + " meets column " + (j + 1) };
      var terms = EA[i].map(function (v, k) { return par(v) + " \u00b7 " + par(EB[k][j]); }).join(" + ");
      s.opts = [swap, tv, other].map(function (v) { return valOpt(num(v), v, tv, { text: num(v) }); });
      s.why =
        "Entry <var>c</var><sub>" + (i + 1) + (j + 1) + "</sub> is row " + (i + 1) + " of " + V("A") + " times column " + (j + 1) + " of " + V("B") + ": " + terms + " = " + num(tv) + ". Mixing up the two indices gives the entry in row " + (j + 1) + ", column " + (i + 1) + ", which is " + num(swap) + ", and using column " + (2 - j) + " of " + V("B") + " by mistake gives " + num(other) + ".";
      s.rule = rule("Matrix product", ["Size and entries", "Order matters"], 2);
    }
    return s;
  }
  function xfFixed() {
    var a = xfSpec("columns", { A: [[1, 2], [-1, 1]], x: [3, 1] }),
      b = xfSpec("order", { a: "shear", b: "mirror", p: [1, 2] }),
      c = xfSpec("size", { m: 4, n: 3, q: 2, EA: [[1, 0, 2], [-1, 3, 1], [2, 1, 0], [0, -2, 1]], EB: [[3, -1], [0, 2], [1, 1]] }),
      d = xfSpec("entry", { EA: [[3, -2, 1], [0, 2, -1]], EB: [[2, 1], [-1, 3], [4, 0]], i: 1, j: 0 });
    return [a, b, c, d];
  }
  function randMat(m, n, lo, hi) {
    var M = [];
    for (var i = 0; i < m; i++) {
      M.push([]);
      for (var j = 0; j < n; j++) M[i].push(between(lo, hi));
    }
    return M;
  }
  function xfGen() {
    var kind = pick(["columns", "order", "size", "entry"]), s;
    if (kind === "columns") {
      var A = randMat(2, 2, -2, 2), x = pick([[1, 1], [2, 1], [1, 2], [2, -1], [-1, 2], [1, -1]]);
      if (!P.det2(A) || (A[0][1] === A[1][0])) return null;
      var im = P.mulVec(A, x);
      if (Math.abs(im[0]) > 5 || Math.abs(im[1]) > 5) return null;
      s = xfSpec("columns", { A: A, x: x });
    } else if (kind === "order") {
      var keys = Object.keys(MAPS), a = pick(keys), b = pick(keys);
      if (a === b) return null;
      s = xfSpec("order", { a: a, b: b, p: pick([[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]]) });
    } else if (kind === "size") {
      var m = between(2, 4), n = between(2, 4), q = between(2, 4);
      if (m === q || n === m || n === q) return null;
      s = xfSpec("size", { m: m, n: n, q: q, EA: randMat(m, n, -2, 3), EB: randMat(n, q, -2, 3) });
    } else {
      var EA = randMat(2, 3, -3, 3), EB = randMat(3, 2, -3, 3), i = rnd(2), j = rnd(2);
      if (i === j) return null;
      var C = P.mul(EA, EB), vals = [C[i][j], C[j][i], C[i][1 - j]];
      if (new Set(vals).size < 3) return null;
      s = xfSpec("entry", { EA: EA, EB: EB, i: i, j: j });
    }
    s.id = "gen-" + s.id;
    return s;
  }
  register(xf, { id: "transform", title: "6.3 Matrix products and transformations", section: sectionOf("transform") }, xfFixed(), xfGen);


  /* ================= 6.4 Row reduction and rank ================= */
  // The augmented matrix is reduced one move at a time; pivots are ringed and the unknowns without one are free.
  var PRESETS3 = {
    unique: { m: 3, n: 3, aug: true, M: [[1, 2, -1, 2], [2, 3, 1, 11], [1, -1, 2, 5]] },
    free: { m: 2, n: 3, aug: true, M: [[1, 2, 1, 4], [2, 4, 3, 9]] },
    none: { m: 3, n: 3, aug: true, M: [[1, 1, 1, 2], [1, 2, 3, 5], [2, 3, 4, 9]] },
    rank1: { m: 3, n: 3, aug: false, M: [[1, 2, 3], [2, 4, 6], [3, 6, 9]] },
    homog: { m: 2, n: 3, aug: true, M: [[1, 2, -1, 0], [2, 3, 1, 0]] },
  };
  var NAMES = ["x", "y", "z", "w", "v"];
  function resizeM(M, oldN, oldAug, m, n, aug) {
    var out = [];
    for (var i = 0; i < m; i++) {
      out.push([]);
      for (var j = 0; j < n; j++) out[i].push(M[i] && j < oldN ? M[i][j] : 0);
      if (aug) out[i].push(M[i] && oldAug ? M[i][oldN] : 0);
    }
    return out;
  }
  function reduceOf(st) {
    return P.reduce(st.M, st.n);
  }
  // what the finished reduction says, in short lines
  function summary3(red, aug) {
    var cols = red.pivots.map(function (q) { return q[1] + 1; }), out = [];
    out.push("Pivots in column" + (cols.length === 1 ? " " : "s ") + (cols.join(", ") || "none") + ": rank = " + red.rank);
    if (!aug) return out;
    if (!red.consistent) {
      var bad = red.echelon.filter(function (r) { return r.slice(0, red.unknowns).every(P.fzero) && !P.fzero(r[red.unknowns]); })[0];
      out.push("A row says 0 = " + num(bad[red.unknowns]) + ": no solution");
    } else if (!red.free.length) out.push("Rank " + red.rank + " = " + red.unknowns + " unknowns: one solution");
    else {
      out.push(red.unknowns + " unknowns " + MINUS + " rank " + red.rank + " = " + red.free.length + " free parameter" + (red.free.length === 1 ? "" : "s"));
      out.push("Infinitely many solutions");
    }
    return out;
  }
  function drawRank(g, st) {
    var c = g.c, red = reduceOf(st), N = red.steps.length, m = st.m, n = st.n, nc = n + (st.aug ? 1 : 0),
      cw = nc > 5 ? 40 : 46, ch = 34, gx = 42, gy = 66, i, j,
      s = st.challenge ? st.t * N : st.shown == null ? N : Math.min(st.shown, N),
      k = Math.min(Math.floor(s), N), f = k >= N ? 0 : s - k,
      states = [red.start].concat(red.steps.map(function (x) { return x.M; })),
      di = k + (f >= 0.5 ? 1 : 0), cur = f > 0 ? k : k - 1, step = cur >= 0 && cur < N ? red.steps[cur] : null,
      done = di >= N && (!st.challenge || st.t >= 1);
    for (j = 0; j < n; j++) g.text(NAMES[j], gx + j * cw + cw / 2, gy - 12, { size: 11, col: c.muted, halo: false });
    if (st.aug) g.text("right side", gx + n * cw + cw / 2, gy - 12, { size: 11, col: c.muted, halo: false });
    for (i = 0; i < m; i++) g.text("R" + (i + 1), 18, gy + i * ch + ch / 2, { size: 11, col: c.muted, halo: false });
    drawMat(g, states[di], gx, gy, { cw: cw, ch: ch, size: 15, bar: st.aug, hiRows: step ? step.rows : null });
    // the move: an arrow from the row being used to the row being changed
    if (step && step.kind === "add" && f > 0 && f < 1) {
      var ax = gx - 24, y0 = gy + step.j * ch + ch / 2, y1 = gy + step.i * ch + ch / 2;
      g.arrow(ax, y0, ax, lerp(y0, y1, seg(f, 0, 0.5)), { col: c.act, w: 2.5 });
    }
    g.text(step ? "Move " + (cur + 1) + " of " + N + ": " + step.text : N ? "Start: the system as written" : "Already in echelon form", 8, gy + m * ch + 22, { align: "left", size: 13, weight: 800, col: c.act, halo: false });
    if (done) {
      red.pivots.forEach(function (q) {
        var x = gx + q[1] * cw + cw / 2, y = gy + q[0] * ch + ch / 2;
        var ctx = g.ctx;
        ctx.beginPath();
        ctx.arc(x, y, Math.min(cw, ch) * 0.46, 0, 2 * Math.PI);
        ctx.strokeStyle = c.act;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      });
      for (i = 0; i < m; i++) {
        var row = states[di][i], zero = row.slice(0, n).every(P.fzero);
        if (!zero) continue;
        var lx = gx + nc * cw + 10, ly = gy + i * ch + ch / 2;
        if (nc > 4) continue;
        if (st.aug) g.text(P.fzero(row[n]) ? "0 = 0: harmless" : "0 = " + num(row[n]) + ": never true", lx, ly, { align: "left", size: 11, weight: 700, col: P.fzero(row[n]) ? c.muted : c.blue, halo: false });
        else g.text("a zero row", lx, ly, { align: "left", size: 11, weight: 700, col: c.muted, halo: false });
      }
      summary3(red, st.aug).forEach(function (ln, q) {
        g.text(ln, 8, gy + m * ch + 50 + q * 20, { align: "left", size: 13, weight: 800, col: q === 0 ? c.ink : c.blue, halo: false });
      });
    }
    if (!st.locked) {
      for (i = 0; i < m; i++)
        for (j = 0; j < nc; j++) {
          var hx = gx + j * cw + cw / 2, hy = gy + i * ch + ch / 2;
          g.line(hx - 5, hy + ch / 2 - 4, hx + 5, hy + ch / 2 - 4, { col: c.muted, w: 1.5 });
        }
    }
  }
  var rk = bench({
    id: "rank",
    defaults: function () {
      var q = PRESETS3.unique;
      return { m: q.m, n: q.n, aug: q.aug, M: copyRows(q.M), shown: null, caption: "Row reduction, one move at a time" };
    },
    handles: function (st) {
      var nc = st.n + (st.aug ? 1 : 0), cw = nc > 5 ? 40 : 46, ch = 34, gx = 42, gy = 66, out = [];
      for (var i = 0; i < st.m; i++)
        for (var j = 0; j < nc; j++)
          (function (i, j) {
            out.push({
              id: "c" + i + j,
              x: gx + j * cw + cw / 2,
              y: gy + i * ch + ch / 2,
              label: "Row " + (i + 1) + ", " + (j < st.n ? "column " + (j + 1) : "right side") + ": " + st.M[i][j] + ". Up and down change the number, left and right move to the next entry.",
              begin: function (s, d) {
                d.v0 = s.M[i][j];
              },
              set: function (s, lx, ly, d) {
                s.M[i][j] = clamp(d.v0 - Math.round((ly - d.y0) / 9), -9, 9);
                s.shown = null;
              },
              nudge: function (s, dx, dy, big) {
                if (dy) {
                  s.M[i][j] = clamp(s.M[i][j] + dy * (big ? 3 : 1), -9, 9);
                  s.shown = null;
                } else {
                  var jj = clamp(j + dx, 0, nc - 1);
                  rk.focus("c" + i + jj);
                }
              },
            });
          })(i, j);
      return out;
    },
    read: function (f, st, e) {
      var t = e && e.target;
      if (t === ctl(f, "preset")) {
        var q = PRESETS3[ctl(f, "preset").value];
        st.m = q.m;
        st.n = q.n;
        st.aug = q.aug;
        st.M = copyRows(q.M);
        st.shown = null;
      } else if (t === ctl(f, "m") || t === ctl(f, "n") || t === ctl(f, "aug")) {
        var m = +ctl(f, "m").value, n = +ctl(f, "n").value, aug = ctl(f, "aug").checked;
        st.M = resizeM(st.M, st.n, st.aug, m, n, aug);
        st.m = m;
        st.n = n;
        st.aug = aug;
        st.shown = null;
      } else if (t === ctl(f, "step")) st.shown = +ctl(f, "step").value;
    },
    write: function (f, st) {
      ctl(f, "m").value = st.m;
      ctl(f, "n").value = st.n;
      ctl(f, "aug").checked = st.aug;
      var N = reduceOf(st).steps.length, sl = ctl(f, "step");
      sl.max = N;
      sl.value = st.shown == null ? N : Math.min(st.shown, N);
      setOut(f, "step", sl.value + " of " + N);
      show(rowOf(sl), N > 0);
    },
    rows: function (st) {
      var red = reduceOf(st), out = [["Rank", String(red.rank)], ["Unknowns", String(st.n)]];
      if (!st.aug) return out.concat([["Pivot columns", red.pivots.map(function (q) { return q[1] + 1; }).join(", ") || "none"]]);
      if (!red.consistent) return out.concat([["Result", "a row says 0 = a number that is not 0: no solution"]]);
      return out.concat([["Free parameters", String(red.free.length)], ["Result", red.free.length ? "infinitely many solutions" : "one solution"]]);
    },
    draw: drawRank,
  });
  var ONE_OPT = "Yes, there are infinitely many";
  function zeroTxt(n) {
    return NAMES.slice(0, n).join(" = ") + " = 0";
  }
  function rkSpec(kind, p) {
    var M = p.M, n = p.n, aug = kind !== "rank", red = P.reduce(M, n),
      s = { ref: "6.4", kind: kind, scene: { m: M.length, n: n, aug: aug, M: M, shown: null, caption: "Row reduction, one move at a time" } },
      moves = red.steps.map(function (x) { return x.text; }).join(", ");
    if (kind === "rank") {
      var r = red.rank, nonzero = M.filter(function (row) { return row.some(function (v) { return v; }); }).length;
      s.id = "rank-count";
      s.short = "Rank counts pivots";
      s.prompt = "The rows of a matrix are " + listAnd(M.map(vec)) + ". What is its rank?";
      s.opts = [1, 2, 3].map(function (v) { return valOpt(String(v), v, r, { text: String(v) }); });
      s.why =
        "Rank is the number of pivots, and pivots show only once the matrix is reduced: " + moves + ". That leaves " + r + " non-zero row" + (r === 1 ? "" : "s") + ", so the rank is " + r + ". Counting the " + nonzero + " non-zero rows of the matrix as written overcounts any row that is a combination of the others.";
      s.rule = rule("Echelon form", ["Rank and the number of solutions", "Reduced echelon form"], 0);
    } else if (kind === "verdict") {
      var lab = { none: SOL_NO, one: SOL_ONE, many: SOL_MANY }, truth = lab[red.kind];
      s.id = "rank-verdict";
      s.short = "A contradiction row";
      s.prompt = "How many solutions does the system " + listAnd(M.map(function (row) { return eqTxt(row); })) + " have?";
      s.opts = p.order.map(function (t) { return opt(t, { text: t }, t === truth, t); });
      var lr = red.echelon[red.echelon.length - 1];
      if (red.kind === "none")
        s.why = "Reduce: " + moves + ". The last row is " + rowTxt(lr) + ", which says 0 = " + num(lr[n]) + ", never true, so there is no solution. The coefficients alone have rank " + red.rank + ", fewer than the " + n + " unknowns, which suggests free parameters; but free parameters exist only when the system is consistent.";
      else if (red.kind === "many") s.why = "Reduce: " + moves + ". No row says 0 = a number that is not 0, and the rank is " + red.rank + ", fewer than the " + n + " unknowns, so " + red.free.length + " unknown" + (red.free.length === 1 ? " is" : "s are") + " free: infinitely many solutions.";
      else s.why = "Reduce: " + moves + ". Every unknown has a pivot and no row contradicts itself, so there is exactly one solution.";
      s.rule = rule("Rank and the number of solutions", ["Echelon form", "Homogeneous systems"], 0);
    } else if (kind === "free") {
      var fr = red.free.length, m = M.length, slipA = m - red.rank, slipB = n - m, pc = red.pivots.map(function (q) { return q[1] + 1; }),
        counts = [fr, slipA, slipB].filter(function (v, i, a) { return a.indexOf(v) === i; }).sort(function (a, b) { return a - b; });
      s.id = "rank-free";
      s.short = "Unknowns minus rank";
      s.prompt = "A consistent system of " + n + " unknowns has the augmented rows " + listAnd(M.map(rowTxt)) + ". Once it is solved, how many of the unknowns can be given any value you like?";
      s.opts = counts.map(function (v) { return valOpt(String(v), v, fr, { text: String(v) }); });
      s.why =
        "Reduce: " + moves + ". The pivots are in column" + (pc.length === 1 ? " " : "s ") + pc.join(" and ") + ", so the rank is " + red.rank + ", and there are " + n + " unknowns: " + n + " " + MINUS + " " + red.rank + " = " + fr + " free parameters. Equations minus rank (" + m + " " + MINUS + " " + red.rank + " = " + slipA + ") only counts the rows that vanished, and unknowns minus equations (" + n + " " + MINUS + " " + m + " = " + slipB + ") forgets that a repeated equation adds no information.";
      s.rule = rule("Rank and the number of solutions", ["Reduced echelon form", "Echelon form"], 0);
    } else {
      var yes = red.rank < n, labels = [ONE_OPT, "No, only " + zeroTxt(n), "No solution at all"], truthL = yes ? ONE_OPT : "No, only " + zeroTxt(n);
      s.id = "rank-homog";
      s.short = "Homogeneous systems";
      s.prompt = "Every right-hand side is 0 in the system " + listAnd(M.map(function (row) { return eqTxt(row); })) + ", with " + M.length + " equations and " + n + " unknowns. Is there a solution other than " + zeroTxt(n) + "?";
      s.opts = p.order.map(function (i) { return opt(labels[i], { text: labels[i] }, labels[i] === truthL, labels[i]); });
      s.why = yes
        ? "Setting every unknown to 0 satisfies each equation whose right-hand side is 0, so \u201cno solution at all\u201d cannot be right. Reduce: " + moves + ". The rank is " + red.rank + ", fewer than the " + n + " unknowns, so " + NAMES[red.free[0]] + " is free and there are non-zero solutions."
        : "Setting every unknown to 0 satisfies each equation whose right-hand side is 0, so \u201cno solution at all\u201d cannot be right. Reduce: " + (moves || "no moves are needed") + ". Every unknown has a pivot (rank " + red.rank + " = " + n + "), so nothing is free and the zero solution is the only one.";
      s.rule = rule("Homogeneous systems", ["Rank and the number of solutions", "Echelon form"], 0);
    }
    return s;
  }
  function rkFixed() {
    var a = rkSpec("rank", { M: [[1, 2, 3], [2, 4, 6], [1, 1, 1]], n: 3 }),
      b = rkSpec("verdict", { M: [[1, 1, 1, 2], [1, 2, 3, 5], [2, 3, 4, 9]], n: 3, order: [SOL_NO, SOL_MANY, SOL_ONE] }),
      f = rkSpec("free", { M: [[1, 2, 0, 1, -1, 3], [2, 4, 1, 3, -2, 8], [3, 6, 1, 4, -3, 11]], n: 5 }),
      h = rkSpec("homog", { M: [[1, 2, -1, 0], [2, 3, 1, 0]], n: 3, order: [2, 0, 1] });
    return [a, b, f, h];
  }
  function randVec(n, lo, hi) {
    var v = [];
    for (var i = 0; i < n; i++) v.push(between(lo, hi));
    return v;
  }
  function combo(a, A, b, B) {
    return A.map(function (v, k) { return a * v + b * B[k]; });
  }
  function rkGen() {
    var kind = pick(["rank", "verdict", "free", "homog"]), s, R1, R2, R3, rows, rr;
    if (kind === "rank") {
      R1 = randVec(3, -3, 3);
      if (R1.every(function (v) { return !v; })) return null;
      if (rnd(2)) {
        R2 = randVec(3, -3, 3);
        if (P.reduce([R1, R2], 3).rank !== 2) return null;
        R3 = combo(pick([1, 2, -1]), R1, pick([1, -1, 2]), R2);
      } else {
        R2 = combo(pick([2, 3, -1, -2]), R1, 0, R1);
        R3 = combo(pick([2, -1, 3]), R1, 0, R1);
      }
      s = rkSpec("rank", { M: shuffle([R1, R2, R3]), n: 3 });
    } else if (kind === "verdict") {
      var mode = pick(["none", "many", "one"]);
      R1 = randVec(4, -2, 3);
      R2 = randVec(4, -2, 3);
      R3 = mode === "one" ? randVec(4, -2, 3) : combo(pick([1, 2, -1]), R1, pick([1, -1, 2]), R2);
      if (mode === "none") R3[3] += pick([1, 2, -1, -2]);
      rows = shuffle([R1, R2, R3]);
      rr = P.reduce(rows, 3);
      if (rr.kind !== mode || (mode !== "one" && rr.rank < 2)) return null;
      s = rkSpec("verdict", { M: rows, n: 3, order: shuffle([SOL_NO, SOL_ONE, SOL_MANY]) });
    } else if (kind === "free") {
      var n = pick([4, 5]), r = pick([1, 2, 3]);
      R1 = randVec(n + 1, -2, 3);
      if (R1.slice(0, n).every(function (v) { return !v; })) return null;
      R2 = r === 1 ? combo(pick([2, 3, -1]), R1, 0, R1) : randVec(n + 1, -2, 3);
      R3 = r === 3 ? randVec(n + 1, -2, 3) : combo(pick([1, 2, -1]), R1, r === 1 ? 0 : pick([1, -1, 2]), R2);
      rows = shuffle([R1, R2, R3]);
      rr = P.reduce(rows, n);
      if (rr.rank !== r || !rr.consistent) return null;
      s = rkSpec("free", { M: rows, n: n });
    } else {
      var m = pick([2, 3]);
      R1 = randVec(3, -3, 3).concat([0]);
      R2 = randVec(3, -3, 3).concat([0]);
      R3 = m === 3 ? (rnd(2) ? combo(pick([1, -1, 2]), R1, pick([1, -1]), R2) : randVec(3, -3, 3).concat([0])) : null;
      rows = shuffle(R3 ? [R1, R2, R3] : [R1, R2]);
      if (P.reduce(rows, 3).rank < 2) return null;
      s = rkSpec("homog", { M: rows, n: 3, order: shuffle([0, 1, 2]) });
    }
    s.id = "gen-" + s.id;
    return s;
  }
  register(rk, { id: "rank", title: "6.4 Row reduction and rank", section: sectionOf("rank") }, rkFixed(), rkGen);


  /* ================= 6.4 A direct current circuit ================= */
  var CURRENT = ["I₁", "I₂", "I₃"],
    CIRCUIT_PARTS = [
      { id: "r1", key: "r", i: 0, name: "R₁", unit: "Ω", x: 52, y: 121, labelX: 68 },
      { id: "r2", key: "r", i: 1, name: "R₂", unit: "Ω", x: 180, y: 157, labelX: 196 },
      { id: "r3", key: "r", i: 2, name: "R₃", unit: "Ω", x: 308, y: 121, labelX: 292 },
      { id: "e1", key: "e", i: 0, name: "E₁", unit: "V", x: 52, y: 174, labelX: 75 },
      { id: "e2", key: "e", i: 1, name: "E₂", unit: "V", x: 308, y: 174, labelX: 285 },
    ],
    // Midpoint and positive direction of each current arrow.
    CIRCUIT_ARROWS = [[115, 69, 1, 0], [180, 111, 0, 1], [245, 69, -1, 0]],
    circuitSection = sectionOf("circuit"),
    circuitForm = circuitSection.querySelector("form");

  function circuitState(r, e) {
    return { r: r, e: e, model: P.circuit(r, e) };
  }
  function partReading(q, p) {
    return num(q[p.key][p.i]) + " " + p.unit;
  }
  function changePart(st, p, value, input) {
    var q = st.circuit, values = q[p.key].slice();
    values[p.i] = clamp(value, +input.min, +input.max);
    st.circuit = circuitState(p.key === "r" ? values : q.r, p.key === "e" ? values : q.e);
  }
  function drawCircuit(g, st, view) {
    var c = g.c, q = st.before && st.t === 0 ? st.before : st.circuit,
      red = q.model.reduction, target = q.model.currents,
      start = st.before ? st.before.model.currents : st.given,
      progress = seg(st.t, 0.79, 1),
      step = st.t >= 0.75 ? red.steps[1] : st.t >= 0.55 ? red.steps[0] : null,
      shown = step ? step.M : red.start,
      wire = { col: c.muted, w: 1.5 },
      reading = { size: 14, weight: 700 };

    g.line(52, 69, 308, 69, wire);
    g.line(52, 199, 308, 199, wire);
    g.line(180, 69, 180, 199, wire);
    [52, 308].forEach(function (x) { g.line(x, 69, x, 199, wire); });
    g.dot(180, 69);
    g.dot(180, 199);
    g.text("A", 180, 51, reading);
    g.text("B", 180, 211, reading);

    CIRCUIT_PARTS.forEach(function (p) {
      var x = p.x, y = p.y, fromLeft = p.labelX > x,
        label = { align: fromLeft ? "left" : "right", size: 14 };
      if (p.key === "r") {
        g.rect(x - 9, y - 15, 18, 30, { fill: c.paper, stroke: c.ink });
      } else {
        g.rect(x - 16, y - 6, 32, 12, { fill: c.paper });
        g.line(x - 13, y - 6, x + 13, y - 6);
        g.line(x - 7, y + 6, x + 7, y + 6);
        g.text("+", x + (fromLeft ? 16 : -16), y - 14, reading);
      }
      g.text(p.name + " " + partReading(q, p), p.labelX, y, label);
      if (!st.locked) g.line(p.labelX, y + 11, p.labelX + (fromLeft ? 12 : -12), y + 11, wire);
    });

    CIRCUIT_ARROWS.forEach(function (a, i) {
      var x = a[0], y = a[1], dx = a[2], dy = a[3],
        rx = x - 12 * dy, ry = y - 12 * Math.abs(dx),
        from = start && start[i] ? P.fval(start[i]) : 0,
        current = lerp(from, P.fval(target[i]), progress),
        // A shared scale lets the arrows show small currents while fitting the largest in the sandbox.
        half = 32 * current / (Math.abs(current) + 2);
      g.arrow(rx - 15 * dx, ry - 15 * dy, rx + 15 * dx, ry + 15 * dy, wire);
      g.text(CURRENT[i], rx - 14 * dy, ry - 10 * Math.abs(dx), reading);
      if (Math.abs(half) > 0) g.arrow(x - half * dx, y - half * dy, x + half * dx, y + half * dy, { col: c.blue, w: 3 });
    });

    var hint = st.t === 1 ? "Longer blue arrows show more current" :
      st.before && st.t < 0.79 ? "Solid arrows show currents before the change" :
      st.t > 0.79 ? "Arrows move to the solved currents" : "Thin arrows show the positive directions";
    g.text(hint, 180, 225, { col: c.muted, size: 14 });
    CURRENT.forEach(function (name, i) {
      var x = 28 + i * 120, value = st.t === 1 ? target[i] : st.t < 0.79 && start ? start[i] : null;
      g.text(name + " =", x, 245, reading);
      if (!value) {
        g.text("?", x + 35, 245, reading);
        return;
      }
      g.num(value, x + 36, 245, { size: 18, weight: 700 });
      g.text("A", x + 60, 245, reading);
    });

    var stacked = view.stacked, eqX = stacked ? 54 : 8, matrixX = stacked ? 54 : 209,
      matrixY = stacked ? 350 : 268, rowHeight = stacked ? 24 : 21,
      heading = { align: "left", size: 15, weight: 800 };
    g.text("Circuit equations", eqX, 272, heading);
    g.text(step === red.steps[1] ? "Echelon form" : "Augmented matrix", matrixX, matrixY + 4, heading);
    q.model.rows.forEach(function (r, i) {
      g.text(eqTxt(r, false, CURRENT), eqX, 294 + i * 20, { align: "left", size: 15 });
    });
    drawMat(g, shown, matrixX + 5, matrixY + 17, {
      cw: stacked ? 60 : 34, ch: rowHeight, size: stacked ? 18 : 15,
      bar: true, hiRows: st.t < 1 && step ? step.rows : null
    });
    if (step && st.t < 0.79) g.text(step.text, matrixX, matrixY + 28 + 3 * rowHeight, { align: "left", size: 14, col: c.blue });

    var description = "Two sources and three resistors. " +
      CIRCUIT_PARTS.map(function (p) { return p.name + " " + partReading(q, p); }).join(", ") + ". " + hint + ". " +
      q.model.rows.map(function (r) { return eqTxt(r, false, CURRENT); }).join(". ") + ".";
    if (st.t === 1) description += " Echelon form: " + shown.map(rowTxt).join(", ") + ". " + circuitReadings(target, false) + ".";
    if (st.guess) description += " Your guess: " + st.guess.text + ".";
    g.ctx.canvas.setAttribute("aria-label", description);
  }

  var dc = bench({
    id: "circuit",
    defaults: function () {
      return { circuit: circuitState([2, 4, 3], [16, 15]), before: null, given: null, caption: "Current in a two-loop circuit" };
    },
    handles: function (st) {
      return CIRCUIT_PARTS.map(function (p) {
        var input = ctl(circuitForm, p.id);
        return {
          id: p.id, x: p.x, y: p.y, label: p.name + ": " + partReading(st.circuit, p) + ".",
          begin: function (s, d) { d.value = s.circuit[p.key][p.i]; },
          set: function (s, x, y, d) { changePart(s, p, d.value + Math.round((d.y0 - y) / 8), input); },
          nudge: function (s, dx, dy, big) { changePart(s, p, s.circuit[p.key][p.i] + (dy || dx) * (big ? 3 : 1), input); },
        };
      });
    },
    read: function (f, st, e) {
      if (!e) return;
      var p = CIRCUIT_PARTS.find(function (p) { return ctl(f, p.id) === e.target; });
      if (p) changePart(st, p, +e.target.value, e.target);
    },
    write: function (f, st) {
      CIRCUIT_PARTS.forEach(function (p) {
        ctl(f, p.id).value = st.circuit[p.key][p.i];
        setOut(f, p.id, partReading(st.circuit, p));
      });
    },
    rows: function (st) {
      return st.circuit.model.currents.map(function (i, k) { return [CURRENT[k], num(i) + " A"]; });
    },
    draw: drawCircuit,
  });

  function circuitReading(k, value, html) {
    var name = html ? V("I") + "<sub>" + (k + 1) + "</sub>" : CURRENT[k];
    return name + " = " + (html ? P.numHTML(value) : num(value)) + " A";
  }
  function circuitReadings(currents, html) {
    return listAnd(currents.map(function (value, k) { return circuitReading(k, value, html); }));
  }
  function circuitInputs(q, ids) {
    return listAnd(CIRCUIT_PARTS.filter(function (p) { return ids.indexOf(p.id) >= 0; }).map(function (p) {
      return p.name + " = " + partReading(q, p);
    }));
  }
  function circuitSpec(kind, q, before, order) {
    var I = q.model.currents, i1 = I[0], i2 = I[1], i3 = I[2],
      s = { id: "circuit-" + kind, kind: kind, ref: "6.4", scene: { circuit: q, before: before, given: null } },
      r = q.r, e = q.e, labels, values, truth;

    if (kind === "node") {
      s.short = "The current at node A";
      s.prompt = "With the sources and resistors fixed, " + circuitReading(0, i1) + " and " + circuitReading(2, i3) + " flow into A. What is I₂?";
      s.scene.given = [i1, null, i3];
      truth = i2;
      values = [i2, P.fsub(i1, i3), i1];
      s.why = "The Node rule says that the total current into A equals the total out. Add the two incoming currents to get " + circuitReading(1, i2, true) + ". Both incoming currents count toward the sum.";
      s.rule = rule("Node rule", ["Loop rule", "Ohm’s law"], 1);
    } else if (kind === "reverse") {
      s.short = "A negative current";
      s.prompt = "Lower E₂ from " + num(before.e[1]) + " V to " + num(e[1]) + " V. Keep " + circuitInputs(q, ["r1", "r2", "r3", "e1"]) + " fixed. Which way does I₃ flow now?";
      labels = ["Toward A", "No current", "Away from A"];
      truth = Math.sign(i3[0]);
      values = [1, 0, -1];
      var middleDrop = P.fmul(P.fr(r[1]), i2);
      s.why = "The Loop rule balances the source and the signed drops. The shared drop is " + P.numHTML(middleDrop) + " V against a source of " + num(e[1]) + " V, so " + circuitReading(2, i3, true) + ". The negative sign means current flows against its reference arrow.";
      s.rule = rule("Loop rule", ["Node rule", "Transpose"], 1);
    } else if (kind === "resistor") {
      s.short = "A resistor shared by two loops";
      s.prompt = "Raise R₂ from " + num(before.r[1]) + " Ω to " + num(r[1]) + " Ω. Keep " + circuitInputs(q, ["r1", "r3", "e1", "e2"]) + " fixed. What is I₂ now?";
      truth = i2;
      var was = before.model.currents[1];
      values = [i2, was, P.fmul(was, P.fr(before.r[1], r[1]))];
      var dropBefore = P.fmul(P.fr(before.r[1]), was), dropAfter = P.fmul(P.fr(r[1]), i2);
      s.why = "By Ohm’s law the drop across R₂ is R₂ times I₂ in both loop equations. Solving changes I₂ from " + P.numHTML(was) + " A to " + P.numHTML(i2) + " A. The drop also changes from " + P.numHTML(dropBefore) + " V to " + P.numHTML(dropAfter) + " V, so the drop cannot be held fixed.";
      s.rule = rule("Ohm’s law", ["Matrix product", "Transpose"], 2);
    } else {
      s.short = "Three currents from the system";
      s.prompt = "Keep " + circuitInputs(q, ["r1", "r2", "r3", "e1", "e2"]) + " fixed. What are (I₁, I₂, I₃) in amperes?";
      truth = I;
      var left = P.fr(e[0], r[0]), right = P.fr(e[1], r[2]);
      values = [I, [P.fneg(i1), i2, i3], [left, P.fadd(left, right), right]];
      labels = values.map(function (currents) { return vec(currents) + " A"; });
      s.why = "The Loop rule gives two equations that both include the drop across R₂. Use the node equation with both loops and row-reduce to find " + circuitReadings(I, true) + ". Solving the branches on their own leaves out the shared drop.";
      s.rule = rule("Loop rule", ["Matrix product", "Homogeneous systems"], 0);
    }
    s.opts = (order || values.map(function (_, i) { return i; })).map(function (i) {
      var label = labels ? labels[i] : num(values[i]) + " A";
      return valOpt(label, values[i], truth, { text: label });
    });
    return s;
  }

  function circuitFixed() {
    return [
      circuitSpec("node", circuitState([3, 2, 4], [12, 10]), null, [1, 0, 2]),
      circuitSpec("reverse", circuitState([2, 4, 3], [16, 2]), circuitState([2, 4, 3], [16, 15]), [0, 1, 2]),
      circuitSpec("resistor", circuitState([2, 3, 2], [10, 6]), circuitState([2, 1, 2], [10, 6]), [0, 2, 1]),
      circuitSpec("system", circuitState([4, 3, 2], [2, 12]), null, [2, 0, 1]),
    ];
  }
  function circuitGen() {
    var kind = pick(["node", "resistor", "system"]),
      r = [between(4, 8), between(1, 5), between(3, 8)],
      i1 = kind === "system" ? between(-2, -1) : between(1, 3),
      i3 = between(1, 4),
      e = P.circuitVoltages(r, i1, i3), before = null;
    if (i1 === i3 || i1 + i3 <= 0 || e.some(function (v) { return v <= 0 || v > 40; })) return null;
    if (kind === "resistor") {
      before = circuitState(r, e);
      r = [r[0], r[1] + between(1, 3), r[2]];
    }
    var s = circuitSpec(kind, circuitState(r, e), before);
    s.id = "gen-" + s.id;
    return s;
  }
  register(dc, { id: "circuit", title: "6.4 A direct current circuit", section: circuitSection }, circuitFixed(), circuitGen);
  if (window.MutationObserver) new MutationObserver(dc.paint).observe(document.documentElement, { attributeFilter: ["data-theme"] });
  if (window.matchMedia) window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", dc.paint);

  /* ================= 6.6 Determinants: signed area ================= */
  // The determinant is the signed area of the parallelogram on the two edges. Dragging an edge changes it; a row move grows, shears or flips it.
  var PL4 = plane({ x: 4, y: 42, w: 210, h: 210 }, 6);
  function det2v(u, w) {
    return u[0] * w[1] - u[1] * w[0];
  }
  function r2(v) {
    return Math.round(v * 100) / 100;
  }
  // The parallelogram on edges u and w, with an arc that shows which way it turns from u to w
  function drawPara(g, pl, u, w, o) {
    var c = g.c, d = det2v(u, w), O = pl.P([0, 0]), pu = pl.P(u), pw = pl.P(w), pt = pl.P([u[0] + w[0], u[1] + w[1]]);
    g.poly([O, pu, pt, pw], { fill: d < 0 ? c.blue : c.course, alpha: d < 0 ? 0.22 : 0.6, stroke: c.ink, w: 2, dash: d < 0 ? [6, 4] : null });
    var au = Math.atan2(-u[1], u[0]), aw = Math.atan2(-w[1], w[0]), delta = aw - au;
    while (delta > Math.PI) delta -= 2 * Math.PI;
    while (delta <= -Math.PI) delta += 2 * Math.PI;
    if (Math.abs(delta) > 0.12 && Math.abs(Math.abs(delta) - Math.PI) > 0.12 && Math.hypot(u[0], u[1]) > 0.3 && Math.hypot(w[0], w[1]) > 0.3) {
      var ctx = g.ctx, R = 24, a1 = au + delta;
      ctx.beginPath();
      ctx.arc(O[0], O[1], R, au, a1, delta < 0);
      ctx.strokeStyle = c.act;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      var ex = O[0] + R * Math.cos(a1), ey = O[1] + R * Math.sin(a1), sgn = delta > 0 ? 1 : -1, tx = -Math.sin(a1) * sgn, ty = Math.cos(a1) * sgn;
      g.poly([[ex + tx * 7, ey + ty * 7], [ex - ty * 4, ey + tx * 4], [ex + ty * 4, ey - tx * 4]], { fill: c.act });
    }
    g.arrow(O[0], O[1], pu[0], pu[1], { col: c.ink, w: 3 });
    g.arrow(O[0], O[1], pw[0], pw[1], { col: c.blue, w: 3 });
    g.text(o.names[0], pu[0], pu[1] + (u[1] >= 0 ? -12 : 12), { size: 11, col: c.ink });
    g.text(o.names[1], pw[0], pw[1] + (w[1] >= 0 ? -12 : 12), { size: 11, col: c.blue });
  }
  function movedA(A, move, k) {
    if (move === "add") return P.applyOp(A, { kind: "add", i: 1, j: 0, k: k });
    if (move === "scale") return P.applyOp(A, { kind: "scale", i: 1, k: k });
    if (move === "swap") return P.applyOp(A, { kind: "swap", i: 0, j: 1 });
    return A.map(function (r) { return r.map(function (v) { return v * k; }); });
  }
  function moveText(move, k) {
    if (move === "add") return P.opText({ kind: "add", i: 1, j: 0, k: k });
    if (move === "scale") return P.opText({ kind: "scale", i: 1, k: k });
    if (move === "swap") return P.opText({ kind: "swap", i: 0, j: 1 });
    return "every entry " + TIMES + " " + num(k);
  }
  function drawArea(g, st) {
    var c = g.c, pl = PL4, A = st.A, d;
    g.clip(pl.box.x, pl.box.y, pl.box.w, pl.box.h);
    drawPlane(g, pl);
    var edges, base;
    if (st.view === "area") {
      var M = mixI(A, st.t);
      edges = [[M[0][0], M[1][0]], [M[0][1], M[1][1]]];
      base = [[1, 0], [0, 1]];
      g.poly([[0, 0], [1, 0], [1, 1], [0, 1]].map(pl.P), { stroke: c.muted, dash: [4, 3], w: 1.5 });
    } else {
      var B = movedA(A, st.move, st.k), u0 = A[0], w0 = A[1], u1 = B[0], w1 = B[1], t = st.t;
      base = [u0, w0];
      g.poly([[0, 0], u0, [u0[0] + w0[0], u0[1] + w0[1]], w0].map(pl.P), { stroke: c.muted, dash: [4, 3], w: 1.5 });
      if (st.move === "swap") edges = [[lerp(u0[0], w0[0], t), lerp(u0[1], w0[1], t)], [lerp(w0[0], u0[0], t), lerp(w0[1], u0[1], t)]];
      else edges = [[lerp(u0[0], u1[0], t), lerp(u0[1], u1[1], t)], [lerp(w0[0], w1[0], t), lerp(w0[1], w1[1], t)]];
    }
    drawPara(g, pl, edges[0], edges[1], { names: st.view === "area" ? ["col 1", "col 2"] : ["row 1", "row 2"] });
    d = det2v(edges[0], edges[1]);
    if (st.guess && st.guess.text) void 0;
    g.unclip();
    if (!st.locked) {
      var tips = st.view === "area" ? [[A[0][0], A[1][0]], [A[0][1], A[1][1]]] : [A[0], A[1]];
      tips.forEach(function (p, i) {
        var q = pl.P(p);
        g.dot(q[0], q[1], { r: 8, hollow: true, col: i ? c.blue : c.ink });
      });
    }
    // the matrix with its determinant
    var final = st.view === "area" ? A : movedA(A, st.move, st.k), shownM = st.view === "area" || st.t < 0.5 ? A : final;
    g.text(st.view === "area" ? "A" : st.t < 0.5 ? "A" : "A after the move", 292, 50, { size: 12, weight: 800 });
    drawMat(g, shownM, 258, 60, { cw: 34, ch: 28, size: 15, cols: st.view === "area" ? null : [c.ink, c.blue], hiRows: st.view === "moves" && st.t > 0 && st.t < 1 ? (st.move === "add" || st.move === "scale" ? [1] : [0, 1]) : null });
    if (st.view === "moves" && st.t > 0) g.text(moveText(st.move, st.k), 292, 130, { size: 12, weight: 800, col: c.act });
    g.text("signed area now", 292, 156, { size: 11, col: c.muted, halo: false });
    g.text(num(r2(d)), 292, 180, { size: 20, weight: 800, col: d < 0 ? c.blue : c.ink });
    var fd = P.det2(final);
    if (st.t >= 1) {
      g.text(d < -1e-9 ? "clockwise (\u2212)" : d > 1e-9 ? "counterclockwise (+)" : "flat (0)", 292, 204, { size: 11, weight: 700, col: c.act, halo: false });
      if (st.view === "moves") g.text("before: " + num(P.det2(A)), 292, 224, { size: 12, col: c.muted, halo: false });
    }
    void base;
    var line = "det A = a" + "\u00b7" + "d " + MINUS + " b" + "\u00b7" + "c = (" + num(final[0][0]) + ")(" + num(final[1][1]) + ") " + MINUS + " (" + num(final[0][1]) + ")(" + num(final[1][0]) + ") = " + num(fd);
    if (st.t >= 1) g.text(line, 6, 268, { align: "left", size: 11, weight: 700, halo: false });
    else g.text("det A = a\u00b7d " + MINUS + " b\u00b7c", 6, 268, { align: "left", size: 11, col: c.muted, halo: false });
    g.text(st.view === "area" ? "Edges are the columns of A; area = |det A|" : "Edges are the rows of A (det A = det Aᵀ)", 6, 288, { align: "left", size: 11, col: c.muted, halo: false });
  }
  var ar = bench({
    id: "area",
    defaults: function () {
      return { view: "area", move: "add", k: 2, A: [[2, 3], [-1, 2]], caption: "Determinant: signed area" };
    },
    handles: function (st) {
      var A = st.A, area = st.view === "area";
      return [0, 1].map(function (j) {
        var tipv = area ? [A[0][j], A[1][j]] : A[j], q = PL4.P(tipv);
        return {
          id: "e" + j,
          x: q[0],
          y: q[1],
          label: (area ? "Column " : "Row ") + (j + 1) + " of A is " + vec(tipv) + ".",
          set: function (s, lx, ly) {
            var u = PL4.inv(lx, ly), a = clamp(Math.round(u[0]), -3, 3), b = clamp(Math.round(u[1]), -3, 3);
            if (area) {
              s.A[0][j] = a;
              s.A[1][j] = b;
            } else s.A[j] = [a, b];
          },
          nudge: function (s, dx, dy, big) {
            var step = big ? 2 : 1;
            if (area) {
              s.A[0][j] = clamp(s.A[0][j] + dx * step, -3, 3);
              s.A[1][j] = clamp(s.A[1][j] + dy * step, -3, 3);
            } else s.A[j] = [clamp(s.A[j][0] + dx * step, -3, 3), clamp(s.A[j][1] + dy * step, -3, 3)];
          },
        };
      });
    },
    read: function (f, st) {
      st.view = ctl(f, "view").value;
      st.move = ctl(f, "move").value;
      st.k = +ctl(f, "k").value;
      show(rowOf(ctl(f, "move")), st.view === "moves");
      show(rowOf(ctl(f, "k")), st.view === "moves" && st.move !== "swap");
      st.caption = st.view === "area" ? "Determinant: signed area" : "A row move on the edges";
      ctl(f, "msg").textContent = st.view === "moves" && st.move === "scale" && st.k === 0 ? "Multiplying a row by 0 is not a legal move: it flattens the shape and destroys information." : "";
    },
    write: function (f, st) {
      setOut(f, "k", num(+ctl(f, "k").value));
    },
    rows: function (st) {
      var d = P.det2(st.A);
      if (st.view === "area") return [["det A", num(d)], ["Area of the parallelogram", num(Math.abs(d))], ["Turn from column 1 to column 2", d > 0 ? "counterclockwise (+)" : d < 0 ? "clockwise (\u2212)" : "flat (0)"]];
      var B = movedA(st.A, st.move, st.k), d2 = P.det2(B);
      return [["Move", moveText(st.move, st.k)], ["det before", num(d)], ["det after", num(d2)], ["Factor", d ? (d2 === d ? "unchanged" : TIMES + num(d2 / d)) : "-"]];
    },
    draw: drawArea,
  });
  var AREA_RULES = {
    det: "The 2 \u00d7 2 determinant and inverse",
    add: "Add a multiple",
    swap: "Swap two rows",
    scale: "Scale a row",
    all: "Scalar multiple",
  };
  function arSpec(kind, p) {
    var s = { ref: "6.6", kind: kind, scene: {} }, A = p.A, d = P.det2(A);
    if (kind === "det") {
      var a = A[0][0], b = A[0][1], c = A[1][0], dd = A[1][1], truth = d, slipSign = -d, slipAdd = a * dd + b * c;
      s.id = "area-det";
      s.short = "Signed area";
      s.prompt = "The columns of A are " + vec([a, c]) + " and " + vec([b, dd]) + ". What is det A?";
      s.scene = { view: "area", A: A, caption: "Determinant: signed area" };
      s.opts = [truth, slipAdd, slipSign].map(function (v) { return valOpt(num(v), v, truth, { text: num(v) }); });
      s.why =
        V("a") + V("d") + " " + MINUS + " " + V("b") + V("c") + " = (" + num(a) + ")(" + num(dd) + ") " + MINUS + " (" + num(b) + ")(" + num(c) + ") = " + num(a * dd) + " " + MINUS + " " + par(b * c) + " = " + num(truth) + ". " +
        (truth < 0 ? "The columns turn clockwise from column 1 to column 2, so the unit square is flipped and the signed area is negative; its size, the area, is " + num(Math.abs(truth)) + ". Dropping the sign gives " + num(slipSign) + "." : "The columns turn counterclockwise, so the signed area is positive. Reversing the order of the diagonals gives " + num(slipSign) + ".") +
        " Adding the two products gives " + num(slipAdd) + ".";
    } else if (kind === "add") {
      var k = p.k, slipScale = k * d, slipPlus = d + k;
      s.id = "area-add";
      s.short = "Adding a multiple";
      s.prompt = "A is a 2 " + TIMES + " 2 matrix with det A = " + num(d) + ". Row 2 is replaced by row 2 " + (k < 0 ? MINUS : "+") + " " + Math.abs(k) + " " + TIMES + " row 1. What is the determinant of the new matrix?";
      s.scene = { view: "moves", A: A, move: "add", k: k, caption: P.opText({ kind: "add", i: 1, j: 0, k: k }) };
      s.opts = [slipScale, slipPlus, d].map(function (v) { return valOpt(num(v), v, d, { text: num(v) }); });
      s.why =
        "This move never changes the determinant. The tip of row 2 slides along a line parallel to row 1, so the parallelogram keeps its base and its height, and so its area: det stays " + num(d) + ". Multiplying by " + k + " would be the rule for scaling a row, a different move, and adding " + k + " to the determinant comes from no rule at all.";
    } else if (kind === "swap") {
      s.id = "area-swap";
      s.short = "Swapping rows";
      s.prompt = "A is a 2 " + TIMES + " 2 matrix with det A = " + num(d) + ". Its two rows are swapped. What is the determinant of the new matrix?";
      s.scene = { view: "moves", A: A, move: "swap", k: 1, caption: "R1 \u2194 R2: swap the rows" };
      s.opts = [-d, d].map(function (v) { return valOpt(num(v), v, -d, { text: num(v) }); });
      s.why =
        "Swapping two rows multiplies the determinant by " + MINUS + "1. The same parallelogram is drawn, but the edges now turn the other way round, so the signed area changes sign: " + num(-d) + ". Keeping " + num(d) + " treats the determinant as an unsigned area.";
    } else if (kind === "scale") {
      var kk = p.k;
      s.id = "area-scale";
      s.short = "Scaling a row";
      s.prompt = "A is a 2 " + TIMES + " 2 matrix with det A = " + num(d) + ". Row 2 is multiplied by " + num(kk) + ". What is the determinant of the new matrix?";
      s.scene = { view: "moves", A: A, move: "scale", k: kk, caption: "R2 \u2190 " + num(kk) + "R2" };
      var tv = kk * d;
      s.opts = [d, tv, d + kk].map(function (v) { return valOpt(num(v), v, tv, { text: num(v) }); });
      s.why = "Scaling one row stretches one edge of the parallelogram by " + num(kk) + ", so the signed area is multiplied by " + num(kk) + ": " + num(kk) + " \u00b7 " + par(d) + " = " + num(tv) + ". Leaving it at " + num(d) + " forgets that the edge got longer, and adding " + num(kk) + " has no basis in any rule.";
    } else {
      var q = p.k, tv2 = q * q * d;
      s.id = "area-all";
      s.short = "Scaling every entry";
      s.prompt = "A is a 2 " + TIMES + " 2 matrix with det A = " + num(d) + ". Every entry is multiplied by " + num(q) + ", giving " + num(q) + "A. What is det(" + num(q) + "A)?";
      s.scene = { view: "moves", A: A, move: "all", k: q, caption: "Both rows " + TIMES + " " + num(q) };
      s.opts = [q * d, tv2, q * q].map(function (v) { return valOpt(num(v), v, tv2, { text: num(v) }); });
      s.why =
        "Multiplying every entry by " + num(q) + " multiplies both rows by " + num(q) + ", so both edges stretch and the area is multiplied by " + num(q) + " twice: det(" + num(q) + V("A") + ") = " + num(q) + "<sup>2</sup> \u00b7 " + par(d) + " = " + num(tv2) + ", the rule det(" + V("k") + V("A") + ") = " + V("k") + "<sup><var>n</var></sup> det " + V("A") + " with " + V("n") + " = 2. Stretching only one edge would give " + num(q * d) + ", and " + num(q * q) + " alone forgets det " + V("A") + ".";
    }
    s.rule = rule(AREA_RULES[kind], kind === "det" ? ["Expansion along a row", "Cramer\u2019s rule"] : kind === "all" ? ["Scale a row", "Add a multiple"] : ["Scalar multiple", kind === "swap" ? "Add a multiple" : "Swap two rows"], kind === "add" ? 2 : kind === "swap" ? 1 : kind === "scale" ? 0 : kind === "all" ? 1 : 0);
    return s;
  }
  function arFixed() {
    var a = arSpec("det", { A: [[1, 3], [4, 2]] }),
      b = arSpec("add", { A: [[2, 0], [1, 2]], k: 3 }),
      c = arSpec("swap", { A: [[3, 0], [0, 2]] }),
      d = arSpec("all", { A: [[1, 2], [-1, 1]], k: 2 });
    return [a, b, c, d];
  }
  function arGen() {
    var kind = pick(["det", "add", "swap", "scale", "all"]), A = [[between(-3, 3), between(-3, 3)], [between(-3, 3), between(-3, 3)]], det = P.det2(A), s;
    if (!det || Math.abs(det) > 12) return null;
    if (kind === "det") {
      if (A[0][1] * A[1][0] === 0 || A[0][0] * A[1][1] === 0) return null;
      s = arSpec("det", { A: A });
    } else if (kind === "add") s = arSpec("add", { A: A, k: pick([2, 3, 4, -2, -3]) });
    else if (kind === "swap") s = arSpec("swap", { A: A });
    else if (kind === "scale") s = arSpec("scale", { A: A, k: pick([2, 3, -2, -3]) });
    else s = arSpec("all", { A: A, k: pick([2, 3, -2]) });
    s.id = "gen-" + s.id;
    return s;
  }
  register(ar, { id: "area", title: "6.6 Determinants", section: sectionOf("area") }, arFixed(), arGen);


  /* ================= 6.7 Cramer's rule and the invertibility test ================= */
  // The areas behind Cramer's rule, and one picture in which every test for an inverse turns on or off together.
  var PL5 = plane({ x: 4, y: 42, w: 210, h: 210 }, 6);
  function cols5(A) {
    return [[A[0][0], A[1][0]], [A[0][1], A[1][1]]];
  }
  function drawCramer(g, st) {
    var c = g.c, pl = PL5, A = st.A, cs = cols5(A), u = cs[0], w = cs[1], b = st.rhs, D = P.det2(A), O = pl.P([0, 0]), j = st.unknown === "y" ? 1 : 0;
    g.clip(pl.box.x, pl.box.y, pl.box.w, pl.box.h);
    drawPlane(g, pl);
    var sq = [[0, 0], u, [u[0] + w[0], u[1] + w[1]], w].map(pl.P);
    g.poly(sq, { fill: c.muted, alpha: 0.18, stroke: c.muted, dash: [4, 3], w: 1.5 });
    var pb = pl.P(b);
    if (D !== 0) {
      var sol = P.cramer2(A, b), xs = P.fval(sol.x), ys = P.fval(sol.y), tt = seg(st.t, 0.1, 1),
        // b slides along the other column until it lies on this column: x·u for x, y·w for y
        slide = j === 0 ? [b[0] - tt * ys * w[0], b[1] - tt * ys * w[1]] : [b[0] - tt * xs * u[0], b[1] - tt * xs * u[1]],
        quad = j === 0 ? [[0, 0], slide, [slide[0] + w[0], slide[1] + w[1]], w] : [[0, 0], u, [u[0] + slide[0], u[1] + slide[1]], slide];
      g.poly(quad.map(pl.P), { fill: c.blue, alpha: 0.2, stroke: c.blue, w: 2 });
      if (st.t > 0) {
        var m1 = pl.P(j === 0 ? [xs * u[0], xs * u[1]] : [ys * w[0], ys * w[1]]);
        g.line(O[0], O[1], m1[0], m1[1], { col: c.ink, w: 1.5, dash: [5, 4] });
        g.line(m1[0], m1[1], pb[0], pb[1], { col: c.ink, w: 1.5, dash: [5, 4] });
      }
      var ps = pl.P(slide);
      if (st.t > 0) g.dot(ps[0], ps[1], { r: 5, col: c.blue });
    } else g.text("det A = 0: the grey shape is flat", O[0] + 40, O[1] - 60, { size: 11, col: c.muted });
    var pu = pl.P(u), pw = pl.P(w);
    g.arrow(O[0], O[1], pu[0], pu[1], { col: c.ink, w: 3 });
    g.arrow(O[0], O[1], pw[0], pw[1], { col: c.ink, w: 3 });
    g.arrow(O[0], O[1], pb[0], pb[1], { col: c.act, w: 3 });
    g.text("u", pu[0], pu[1] + (u[1] >= 0 ? -12 : 12), { size: 12, weight: 800 });
    g.text("w", pw[0], pw[1] + (w[1] >= 0 ? -12 : 12), { size: 12, weight: 800 });
    g.text("b", pb[0], pb[1] + (b[1] >= 0 ? -12 : 12), { size: 12, weight: 800, col: c.act });
    g.unclip();
    if (!st.locked) {
      [u, w, b].forEach(function (p, i) {
        var q = pl.P(p);
        g.dot(q[0], q[1], { r: 8, hollow: true, col: i === 2 ? c.act : c.ink });
      });
    }
    var sub = j === 0 ? "\u2081" : "\u2082", nm = j === 0 ? "x" : "y", known = !st.challenge || st.t >= 1;
    g.text(known ? "det A = " + num(D) : "det A = ?", 292, 56, { size: 13, weight: 800 });
    var A1 = j === 0 ? [[b[0], A[0][1]], [b[1], A[1][1]]] : [[A[0][0], b[0]], [A[1][0], b[1]]], D1 = P.det2(A1);
    g.text(known ? "det A" + sub + " = " + num(D1) : "det A" + sub + " = ?", 292, 80, { size: 13, weight: 800, col: c.blue });
    g.text("A" + sub + ": column " + (j + 1) + " becomes b", 292, 100, { size: 11, col: c.muted, halo: false });
    if (D !== 0 && st.t >= 1) {
      g.text(nm + " = det A" + sub + " \u00f7 det A", 292, 142, { size: 12, weight: 800, col: c.act });
      g.text(num(D1) + " \u00f7 " + num(D) + " = " + num(P.fr(D1, D)), 292, 164, { size: 14, weight: 800, col: c.act });
    }
    g.text("Slide b along " + (j === 0 ? "w" : "u") + " until it lies on " + (j === 0 ? "u" : "w") + ":", 6, 268, { align: "left", size: 11, col: c.muted, halo: false });
    g.text("the area stays the same, and it is " + nm + " times the grey area", 6, 286, { align: "left", size: 11, col: c.muted, halo: false });
  }
  function lampRows(on) {
    return [["det A \u2260 0", on], ["rank A = 2", on], ["one solution for\nevery b", on], ["columns not on\none line", on]];
  }
  function sayKind(k) {
    return k === "one" ? "one solution" : k === "none" ? "no solution" : "infinitely many";
  }
  function drawTest(g, st) {
    var c = g.c, pl = PL5, A = st.A, M = mixI(A, st.t), u = [M[0][0], M[1][0]], w = [M[0][1], M[1][1]], dt = P.det2(M), fin = P.det2(A), O = pl.P([0, 0]), on = Math.abs(dt) > 0.04;
    g.clip(pl.box.x, pl.box.y, pl.box.w, pl.box.h);
    drawPlane(g, pl);
    g.poly([[0, 0], [1, 0], [1, 1], [0, 1]].map(pl.P), { stroke: c.muted, dash: [4, 3], w: 1.5 });
    if (st.t >= 1 && fin === 0 && (A[0][0] || A[1][0] || A[0][1] || A[1][1])) {
      var dv = A[0][0] || A[1][0] ? [A[0][0], A[1][0]] : [A[0][1], A[1][1]], q1 = pl.P([-dv[0] * 9, -dv[1] * 9]), q2 = pl.P([dv[0] * 9, dv[1] * 9]);
      g.line(q1[0], q1[1], q2[0], q2[1], { col: c.muted, w: 5 });
    }
    g.poly([[0, 0], u, [u[0] + w[0], u[1] + w[1]], w].map(pl.P), { fill: c.course, alpha: 0.6, stroke: c.ink, w: 2 });
    var pu = pl.P(u), pw = pl.P(w);
    g.arrow(O[0], O[1], pu[0], pu[1], { col: c.ink, w: 3 });
    g.arrow(O[0], O[1], pw[0], pw[1], { col: c.blue, w: 3 });
    st.bs.forEach(function (b, i) {
      var q = pl.P(b), kind = P.solve2([[A[0][0], A[0][1], b[0]], [A[1][0], A[1][1], b[1]]]).kind;
      g.dot(q[0], q[1], { r: 6, col: c.act });
      g.text("b" + (st.bs.length > 1 ? i + 1 : ""), q[0], q[1] + (b[1] >= 0 ? -13 : 13), { size: 12, weight: 800, col: c.act });
      if (st.t >= 1) g.text(sayKind(kind), q[0], q[1] + (b[1] >= 0 ? 13 : -13), { size: 11, weight: 700, col: c.act });
    });
    g.unclip();
    if (!st.locked) {
      [[A[0][0], A[1][0]], [A[0][1], A[1][1]], st.bs[0]].forEach(function (p, i) {
        var q = pl.P(p);
        g.dot(q[0], q[1], { r: 8, hollow: true, col: i === 2 ? c.act : i ? c.blue : c.ink });
      });
    }
    lampRows(on).forEach(function (r, i) {
      var y = 62 + i * 38, lines = r[0].split("\n");
      g.dot(238, y, { r: 7, hollow: !r[1], col: c.act });
      lines.forEach(function (ln, q) {
        g.text(ln, 252, y + (q - (lines.length - 1) / 2) * 14, { align: "left", size: 11, weight: r[1] ? 800 : 500, col: r[1] ? c.ink : c.muted, halo: false });
      });
    });
    if (st.t >= 1) g.text(fin !== 0 ? "A has an inverse" : "A has no inverse", 292, 224, { size: 12, weight: 800, col: c.act });
    g.text("det of the square's image: " + num(r2(dt)), 6, 268, { align: "left", size: 11, col: c.muted, halo: false });
    if (!st.challenge || st.t >= 1) g.text("All four lamps are on together, or off together", 6, 286, { align: "left", size: 11, col: c.muted, halo: false });
  }
  function drawTest3(g, st) {
    var c = g.c, pl = PL5, cols = [c.ink, c.blue, c.act];
    g.clip(pl.box.x, pl.box.y, pl.box.w, pl.box.h);
    drawPlane(g, pl);
    g.poly([[0, 0], [1, 0], [1, 1], [0, 1]].map(pl.P), { stroke: c.muted, dash: [4, 3], w: 1.5 });
    st.mats.forEach(function (A, i) {
      var M = mixI(A, st.t), flat = st.t >= 1 && P.det2(A) === 0;
      g.poly([[0, 0], [M[0][0], M[1][0]], [M[0][0] + M[0][1], M[1][0] + M[1][1]], [M[0][1], M[1][1]]].map(pl.P), { fill: cols[i], alpha: 0.12, stroke: cols[i], w: flat ? 5 : 2.5, dash: i === 1 ? [6, 3] : i === 2 ? [2, 3] : null });
    });
    g.unclip();
    g.text("Each matrix sends the", 292, 52, { size: 11, col: c.muted, halo: false });
    g.text("unit square to its shape", 292, 66, { size: 11, col: c.muted, halo: false });
    st.mats.forEach(function (A, i) {
      var y = 100 + i * 52;
      g.line(236, y, 252, y, { col: cols[i], w: 4, dash: i === 1 ? [6, 3] : i === 2 ? [2, 3] : null });
      g.text("(" + num(A[0][0]) + ", " + num(A[0][1]) + ")", 258, y - 7, { align: "left", size: 12, weight: 700, col: cols[i], halo: false });
      g.text("(" + num(A[1][0]) + ", " + num(A[1][1]) + ")", 258, y + 8, { align: "left", size: 12, weight: 700, col: cols[i], halo: false });
      if (st.t >= 1) g.text("det " + num(P.det2(A)), 330, y, { size: 12, weight: 800, col: cols[i], halo: false });
    });
    if (!st.challenge || st.t >= 1) g.text("A flat shape cannot be undone", 6, 268, { align: "left", size: 11, col: c.muted, halo: false });
  }
  var iv = bench({
    id: "inverse",
    defaults: function () {
      return { view: "cramer", unknown: "x", A: [[1, -3], [1, 2]], rhs: [-1, 4], bs: [[1, 2]], mats: [], caption: "Cramer\u2019s rule as areas" };
    },
    handles: function (st) {
      var A = st.A, list = [[0, "Column u"], [1, "Column w"]].map(function (h) {
        var j = h[0], tipv = [A[0][j], A[1][j]], q = PL5.P(tipv);
        return {
          id: "u" + j,
          x: q[0],
          y: q[1],
          label: h[1] + " of A is " + vec(tipv) + ".",
          set: function (s, lx, ly) {
            var p = PL5.inv(lx, ly);
            s.A[0][j] = clamp(Math.round(p[0]), -3, 3);
            s.A[1][j] = clamp(Math.round(p[1]), -3, 3);
          },
          nudge: function (s, dx, dy, big) {
            s.A[0][j] = clamp(s.A[0][j] + dx * (big ? 2 : 1), -3, 3);
            s.A[1][j] = clamp(s.A[1][j] + dy * (big ? 2 : 1), -3, 3);
          },
        };
      });
      var bv = st.view === "cramer" ? st.rhs : st.bs[0], bq = PL5.P(bv);
      list.push({
        id: "b",
        x: bq[0],
        y: bq[1],
        label: "Right-hand side b is " + vec(bv) + ".",
        set: function (s, lx, ly) {
          var p = PL5.inv(lx, ly), v = [clamp(Math.round(p[0]), -5, 5), clamp(Math.round(p[1]), -5, 5)];
          s.rhs = v;
          s.bs = [v];
        },
        nudge: function (s, dx, dy, big) {
          var v = [clamp(bv[0] + dx * (big ? 2 : 1), -5, 5), clamp(bv[1] + dy * (big ? 2 : 1), -5, 5)];
          s.rhs = v;
          s.bs = [v];
        },
      });
      return list;
    },
    read: function (f, st) {
      st.view = ctl(f, "view").value;
      st.unknown = ctl(f, "unknown").value;
      show(rowOf(ctl(f, "unknown")), st.view === "cramer");
      st.caption = st.view === "cramer" ? "Cramer\u2019s rule as areas" : "One test for an inverse, four ways";
    },
    write: function () {},
    rows: function (st) {
      var A = st.A, D = P.det2(A);
      if (st.view === "cramer") {
        var out = [["det A", num(D)]];
        if (!D) return out.concat([["Cramer\u2019s rule", "would divide by 0: no answer"]]);
        var s = P.cramer2(A, st.rhs);
        return out.concat([["det A\u2081 (column 1 becomes b)", num(s.dx)], ["det A\u2082 (column 2 becomes b)", num(s.dy)], ["x", num(s.x)], ["y", num(s.y)]]);
      }
      var rank = P.reduce(A, 2).rank, kind = P.solve2([[A[0][0], A[0][1], st.bs[0][0]], [A[1][0], A[1][1], st.bs[0][1]]]).kind, inv = P.inv2(A);
      return [["det A", num(D)], ["rank A", String(rank)], ["A x = b", sayKind(kind)], ["A\u207b\u00b9", inv ? "1/" + num(D) + " \u00b7 [[" + num(A[1][1]) + ", " + num(-A[0][1]) + "], [" + num(-A[1][0]) + ", " + num(A[0][0]) + "]]" : "does not exist"]];
    },
    draw: function (g, st) {
      if (st.view === "cramer") drawCramer(g, st);
      else if (st.view === "test3") drawTest3(g, st);
      else drawTest(g, st);
    },
  });
  var Z_NO = "There is no solution", Z_MANY = "There are infinitely many solutions", Z_NOT1 = "There is not exactly one solution";
  var F_DET = "det A = 0", F_ONE = "A x = b has exactly one solution for every b", F_INV = "A has an inverse";
  function ivSpec(kind, p) {
    var s = { ref: "6.7", kind: kind, scene: {} };
    if (kind === "cramer") {
      var A = p.A, rhs = p.rhs, j = p.j, nm = j ? "y" : "x", sol = P.cramer2(A, rhs), truth = j ? sol.y : sol.x, other = j ? sol.x : sol.y,
        rowSlip = j ? P.fr(A[0][0] * rhs[1] - A[0][1] * rhs[0], sol.det) : P.fr(rhs[0] * A[1][1] - rhs[1] * A[1][0], sol.det),
        D1 = j ? sol.dy : sol.dx, sub = j ? "\u2082" : "\u2081";
      s.id = "iv-cramer";
      s.short = "Replace a column by b";
      s.prompt = "For the system " + eqTxt([A[0][0], A[0][1], rhs[0]]) + " and " + eqTxt([A[1][0], A[1][1], rhs[1]]) + ", Cramer\u2019s rule gives which value of " + nm + "?";
      s.scene = { view: "cramer", A: A, rhs: rhs, unknown: nm, caption: "Cramer\u2019s rule as areas" };
      s.opts = [truth, rowSlip, other].map(function (v) { return valOpt(num(v), v, truth, { text: num(v) }); });
      s.why =
        "Write " + V("b") + " in place of column " + (j + 1) + " of " + V("A") + ". That matrix has determinant det " + V("A") + sub + " = " + num(D1) + ", while det " + V("A") + " = " + num(sol.det) + ", so " + V(nm) + " = " + P.numHTML(truth) + ", the ratio of the two. Putting " + V("b") + " in a row instead of a column gives " + P.numHTML(rowSlip) + ", and " + P.numHTML(other) + " is the other unknown, from the other column.";
      s.rule = rule("Cramer\u2019s rule", ["The 2 \u00d7 2 determinant and inverse", "One test, many faces"], 0);
    } else if (kind === "zero") {
      var Z = p.A;
      s.id = "iv-zero";
      s.short = "det A = 0";
      s.prompt = "A has rows " + vec(Z[0]) + " and " + vec(Z[1]) + ", so det A = " + num(P.det2(Z)) + ". Which statement about A x = b is certain, whatever b is?";
      s.scene = { view: "test", A: Z, bs: p.bs, caption: "The matrix A and two right-hand sides" };
      s.opts = p.order.map(function (t) { return opt(t, { text: t }, t === Z_NOT1, t); });
      var on = p.bs[0], off = p.bs[1];
      s.why =
        "With det " + V("A") + " = 0 the columns lie on one line, so the square is flattened. A right-hand side " + V("b") + " on that line, such as " + vec(on) + ", has infinitely many solutions; one off the line, such as " + vec(off) + ", has none. So the only certain statement is that there is not exactly one solution. Determinant 0 never says which of the other two it is; row reduction decides.";
      s.rule = rule("One test, many faces", ["Cramer\u2019s rule", "Rank and the number of solutions"], 0);
    } else if (kind === "singular") {
      var ms = p.mats, labels = ms.map(function (M) { return "rows " + vec(M[0]) + " and " + vec(M[1]); }), zi = ms.map(P.det2).indexOf(0);
      s.id = "iv-singular";
      s.short = "No inverse";
      s.prompt = "Which of these 2 " + TIMES + " 2 matrices has no inverse?";
      s.scene = { view: "test3", mats: ms, caption: "Where each matrix sends the unit square" };
      s.opts = labels.map(function (t, i) { return opt(t, { text: t }, i === zi, i); });
      s.why = ms
        .map(function (M) {
          return "det of " + vec(M[0]) + ", " + vec(M[1]) + " = (" + num(M[0][0]) + ")(" + num(M[1][1]) + ") " + MINUS + " (" + num(M[0][1]) + ")(" + num(M[1][0]) + ") = " + num(P.det2(M));
        })
        .join("; ") + ". Only the matrix with determinant 0 flattens the square onto a line, so only it has no inverse. A matrix with no zero entry can still be flat, as the second one is, and adding the two products instead of subtracting would wrongly flag a matrix whose determinant is " + num(P.det2(ms[p.trap])) + ".";
      s.rule = rule("The 2 \u00d7 2 determinant and inverse", ["One test, many faces", "Identity and inverse"], 0);
    } else {
      var F = p.A;
      s.id = "iv-faces";
      s.short = "Four tests together";
      s.prompt = "A is a 2 " + TIMES + " 2 matrix with rank A = 1. Which statement must be true?";
      s.scene = { view: "test", A: F, bs: [p.b], caption: "A matrix A with rank 1" };
      s.opts = p.order.map(function (t) { return opt(t, { text: t }, t === F_DET, t); });
      s.why =
        "Rank 1 is less than 2, so one column has no pivot and the columns lie on one line: det " + V("A") + " = 0. For a square matrix the tests \u201chas an inverse\u201d, \u201cdet " + V("A") + " \u2260 0\u201d, \u201crank = " + V("n") + "\u201d and \u201cone solution for every " + V("b") + "\u201d are all true together or all false together, and here all are false. A rank one short of full is not nearly invertible; it is not invertible.";
      s.rule = rule("One test, many faces", ["Rank and the number of solutions", "Cramer\u2019s rule"], 1);
    }
    return s;
  }
  function ivFixed() {
    var a = ivSpec("cramer", { A: [[1, -3], [1, 2]], rhs: [-1, 4], j: 0 }),
      b = ivSpec("zero", { A: [[2, -4], [-1, 2]], bs: [[4, -2], [2, 1]], order: [Z_NO, Z_NOT1, Z_MANY] }),
      c = ivSpec("singular", { mats: [[[3, 2], [1, 4]], [[2, 6], [1, 3]], [[1, 2], [-1, 2]]], trap: 2 }),
      d = ivSpec("faces", { A: [[-2, 4], [3, -6]], b: [1, -1], order: [F_ONE, F_INV, F_DET] });
    return [a, b, c, d];
  }
  // every small system whose answers are whole, so a generated one never needs a retry
  var CRAMER = null;
  function cramerTable() {
    if (CRAMER) return CRAMER;
    CRAMER = [];
    for (var a = 1; a <= 3; a++)
      for (var b = -3; b <= 3; b++)
        for (var c = -3; c <= 3; c++)
          for (var d = 1; d <= 3; d++) {
            var D = a * d - b * c;
            if (D < 3 || !b || !c) continue;
            for (var x = -3; x <= 3; x++)
              for (var y = -3; y <= 3; y++) {
                if (!x || !y || x === y) continue;
                var p = a * x + b * y, q = c * x + d * y;
                if (!p || !q || Math.abs(p) > 5 || Math.abs(q) > 5) continue;
                var slip = P.num(P.fr(p * d - q * c, D));
                if (slip === String(x).replace("-", MINUS) || slip === String(y).replace("-", MINUS)) continue;
                CRAMER.push({ A: [[a, b], [c, d]], rhs: [p, q], j: 0, x: x, y: y });
                CRAMER.push({ A: [[a, b], [c, d]], rhs: [p, q], j: 1, x: x, y: y });
              }
          }
    return CRAMER;
  }
  function ivGen() {
    var kind = pick(["cramer", "zero", "singular", "faces"]), s;
    if (kind === "cramer") {
      var cs = cramerTable();
      s = ivSpec("cramer", pick(cs));
    } else if (kind === "zero") {
      var u = [between(-2, 2), between(-2, 2)], k = pick([2, -1, -2, 3]);
      if (!u[0] && !u[1]) return null;
      var mb = pick([2, -1, 3, 1]), Zm = [[u[0], k * u[0]], [u[1], k * u[1]]], b1 = [u[0] * mb, u[1] * mb], b2 = [between(-4, 4), between(-4, 4)];
      if (P.det2([[u[0], b2[0]], [u[1], b2[1]]]) === 0 || Math.abs(b1[0]) > 5 || Math.abs(b1[1]) > 5 || Math.abs(k * u[0]) > 5 || Math.abs(k * u[1]) > 5) return null;
      s = ivSpec("zero", { A: [[Zm[0][0], Zm[0][1]], [Zm[1][0], Zm[1][1]]], bs: [b1, b2], order: shuffle([Z_NO, Z_NOT1, Z_MANY]) });
    } else if (kind === "singular") {
      var a = between(1, 4) * pick([-1, 1]), b = between(1, 4) * pick([-1, 1]), m = pick([2, -2, 3, -1]), sing = [[a, b], [m * a, m * b]];
      var c = between(1, 4) * pick([-1, 1]), d = -(b * c) / a;
      if (!Number.isInteger(d) || !d || a * d === b * c || Math.abs(d) > 5) return null;
      var trap = [[a, b], [c, d]], norm = [[between(1, 4), between(1, 4)], [between(1, 4), between(1, 4)]];
      if (!P.det2(norm) || norm[0][0] * norm[1][1] + norm[0][1] * norm[1][0] === 0 || Math.abs(m * a) > 12 || Math.abs(m * b) > 12) return null;
      var mats = shuffle([sing, trap, norm]);
      s = ivSpec("singular", { mats: mats, trap: mats.indexOf(trap) });
    } else {
      var v = [between(1, 3) * pick([-1, 1]), between(1, 3) * pick([-1, 1])], q = pick([2, -1, 3, -2]);
      s = ivSpec("faces", { A: [[v[0], q * v[0]], [v[1], q * v[1]]], b: [between(-3, 3), between(-3, 3)], order: shuffle([F_ONE, F_INV, F_DET]) });
    }
    s.id = "gen-" + s.id;
    return s;
  }
  register(iv, { id: "inverse", title: "6.7 Cramer\u2019s rule and invertibility", section: sectionOf("inverse") }, ivFixed(), ivGen);

})();
