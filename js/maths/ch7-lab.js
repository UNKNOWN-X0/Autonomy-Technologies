/* Mathematics Chapter 7 lab: linear maps. Needs js/maths/ch7-physics.js (MATHS7) and js/lab.js (Lab).
   Every number on the page, in the pictures, the options and the explanations, comes from MATHS7.
   Each experiment draws its own mechanism: a morphing grid, a collapsing lattice, a shape pushed through a chain,
   a sweeping arrow, a circle turning into an ellipse, two bodies on springs, a foot sliding to the shadow. */
(function () {
  "use strict";
  var P = window.MATHS7,
    PI = Math.PI,
    SVGNS = "http://www.w3.org/2000/svg",
    MINUS = P.MINUS,
    num = P.num,
    vec = P.vec,
    rowsText = P.rows,
    E1 = "e\u2081",
    E2 = "e\u2082";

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
  function snap(v, step) {
    return Math.round(v / step) * step + 0;
  }
  function lerp(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  }
  function V(s) {
    return "<var>" + s + "</var>";
  }
  function FR(n, d) {
    return '<span class="frac"><span>' + n + "</span><span>" + d + "</span></span>";
  }
  function copy(A) {
    return [A[0].slice(), A[1].slice()];
  }
  function col(A, j) {
    return [A[0][j], A[1][j]];
  }
  function rot(a) {
    return [[Math.cos(a), -Math.sin(a)], [Math.sin(a), Math.cos(a)]];
  }
  function cap(s) {
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  function spanFor(points, min) {
    var m = 0;
    points.forEach(function (p) {
      m = Math.max(m, Math.abs(p[0]), Math.abs(p[1]));
    });
    return Math.max(min, Math.ceil(m) + 1);
  }
  function dirText(v) {
    return "(" + num(v[0]) + ", " + num(v[1]) + ")";
  }

  /* ---------- the guide's rule names, and the card each one is on ---------- */
  var RULE = {
    Linearity: "#rule-linear",
    "Matrix of a map": "#rule-matrix",
    "Kernel and image": "#rule-kerim",
    "Rank and nullity": "#rule-rank",
    "Rank\u2013nullity theorem": "#rule-ranknull",
    Composition: "#rule-compose",
    Inverse: "#rule-inverse",
    "Orthogonal matrix": "#rule-orthogonal",
    Eigenpair: "#rule-eigen",
    "Finding eigenvalues": "#rule-char",
    Powers: "#rule-power",
    "Symmetric matrix": "#rule-sym",
    "Spectral theorem": "#rule-spectral",
    "Definite matrices": "#rule-definite",
    "Coupled springs": "#rule-springs",
    "Projection onto a line": "#rule-proj",
    "Least squares": "#rule-lsq",
  };
  // The answer is placed at index `at` among two rules from other sections, so no second rule also fits.
  function rule(answer, others, at) {
    var list = others.slice(0, 2);
    list.splice(Math.min(at, list.length), 0, answer);
    return { options: list, answer: answer, href: RULE[answer] };
  }

  /* ---------- drawing ---------- */
  function Graphics(ctx, v, c) {
    var s = v.s,
      cx = v.w/2,
      cy = v.h/2;
    var g = {
      c: c,
      px: function (p) {
        return [cx + p[0] * s, cy - p[1] * s];
      },
      line: function (a, b, o) {
        o = o || {};
        var p = g.px(a),
          q = g.px(b);
        ctx.beginPath();
        ctx.setLineDash(o.dash || []);
        ctx.strokeStyle = o.col || c.ink;
        ctx.lineWidth = o.w || 2;
        ctx.globalAlpha = o.alpha == null ? 1 : o.alpha;
        ctx.moveTo(p[0], p[1]);
        ctx.lineTo(q[0], q[1]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      },
      // An arrow from a to b; t < 1 draws only that part of it
      arrow: function (a, b, o) {
        o = o || {};
        var t = o.t == null ? 1 : o.t,
          e = lerp(a, b, t);
        if (t <= 0) return;
        g.line(a, e, o);
        var p = g.px(a),
          q = g.px(e),
          ang = Math.atan2(q[1] - p[1], q[0] - p[0]);
        if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 8) return;
        ctx.beginPath();
        ctx.fillStyle = o.col || c.ink;
        ctx.globalAlpha = o.alpha == null ? 1 : o.alpha;
        ctx.moveTo(q[0], q[1]);
        ctx.lineTo(q[0] - 10 * Math.cos(ang - 0.4), q[1] - 10 * Math.sin(ang - 0.4));
        ctx.lineTo(q[0] - 10 * Math.cos(ang + 0.4), q[1] - 10 * Math.sin(ang + 0.4));
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;
      },
      dot: function (p, o) {
        o = o || {};
        var q = g.px(p);
        ctx.beginPath();
        ctx.arc(q[0], q[1], o.r || 5, 0, 2 * PI);
        if (o.hollow) {
          ctx.fillStyle = c.paper;
          ctx.fill();
          ctx.strokeStyle = o.col || c.ink;
          ctx.lineWidth = 2;
          ctx.stroke();
        } else {
          ctx.fillStyle = o.col || c.ink;
          ctx.fill();
        }
      },
      // Text at a plane point, moved by a pixel offset, with a paper halo so it stays readable over lines
      text: function (str, p, o) {
        o = o || {};
        var q = g.px(p);
        ctx.font = (o.weight || 600) + " " + (o.size || 12) + "px " + c.font;
        ctx.textAlign = o.align || "center";
        ctx.textBaseline = "middle";
        ctx.lineJoin = "round";
        ctx.lineWidth = 4;
        ctx.strokeStyle = c.paper;
        // keep the whole text on the stage, whichever way it is aligned
        var w = ctx.measureText(str).width,
          x = q[0] + (o.dx || 0),
          y = Math.min(Math.max(q[1] + (o.dy || 0), 10), 2 * cy - 34), // the stage note covers the bottom strip
          left = x - (ctx.textAlign === "left" ? 0 : ctx.textAlign === "right" ? w : w / 2);
        left = Math.min(Math.max(left, 4), Math.max(4, 2 * cx - 4 - w));
        x = left + (ctx.textAlign === "left" ? 0 : ctx.textAlign === "right" ? w : w / 2);
        if (o.bg) {
          // a paper backing, so grid lines and tick numbers do not run through the words
          ctx.fillStyle = c.paper;
          ctx.globalAlpha = 0.94;
          ctx.fillRect(left - 4, y - 10, w + 8, 20);
          ctx.globalAlpha = 1;
        }
        ctx.strokeText(str, x, y);
        ctx.fillStyle = o.col || c.ink;
        ctx.fillText(str, x, y);
      },
      // A polygon (closed unless o.open), filled with o.fill and outlined with o.col
      poly: function (pts, o) {
        o = o || {};
        ctx.beginPath();
        pts.forEach(function (p, i) {
          var q = g.px(p);
          if (i) ctx.lineTo(q[0], q[1]);
          else ctx.moveTo(q[0], q[1]);
        });
        if (!o.open) ctx.closePath();
        if (o.fill) {
          ctx.globalAlpha = o.fillAlpha == null ? 0.55 : o.fillAlpha;
          ctx.fillStyle = o.fill;
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        if (o.col) {
          ctx.setLineDash(o.dash || []);
          ctx.strokeStyle = o.col;
          ctx.lineWidth = o.w || 2;
          ctx.lineJoin = "round";
          ctx.stroke();
          ctx.setLineDash([]);
        }
      },
      // A whole line through o.at (the origin) along u, across the stage
      longLine: function (u, o) {
        o = o || {};
        var n = P.normalise(u),
          at = o.at || [0, 0],
          L = 40;
        g.line([at[0] - n[0] * L, at[1] - n[1] * L], [at[0] + n[0] * L, at[1] + n[1] * L], o);
      },
      // A right-angle mark at p between the directions d1 and d2 (unit vectors in the plane)
      square: function (p, d1, d2, size) {
        var q = g.px(p),
          k = size || 12,
          a = [q[0] + d1[0] * k, q[1] - d1[1] * k],
          b = [q[0] + (d1[0] + d2[0]) * k, q[1] - (d1[1] + d2[1]) * k],
          e = [q[0] + d2[0] * k, q[1] - d2[1] * k];
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.lineTo(e[0], e[1]);
        ctx.strokeStyle = c.ink;
        ctx.lineWidth = 1.8;
        ctx.stroke();
      },
      // An arc about the origin from plane angle a0 to a1 (counterclockwise when a1 > a0)
      arc: function (r, a0, a1, o) {
        o = o || {};
        var q = g.px([0, 0]);
        ctx.beginPath();
        ctx.setLineDash(o.dash || []);
        ctx.strokeStyle = o.col || c.ink;
        ctx.lineWidth = o.w || 2;
        ctx.arc(q[0], q[1], r * s, -a0, -a1, a1 > a0);
        ctx.stroke();
        ctx.setLineDash([]);
      },
      // The plane: grid, axes and whole-number marks
      plane: function (span) {
        var step = span <= 5 ? 1 : span <= 10 ? 2 : 5,
          xmax = cx / s,
          ymax = cy / s,
          i;
        ctx.lineWidth = 1;
        ctx.strokeStyle = c.line;
        ctx.globalAlpha = 0.7;
        for (i = -Math.floor(xmax / step) * step; i <= xmax; i += step) {
          ctx.beginPath();
          ctx.moveTo(cx + i * s, 0);
          ctx.lineTo(cx + i * s, v.h);
          ctx.stroke();
        }
        for (i = -Math.floor(ymax / step) * step; i <= ymax; i += step) {
          ctx.beginPath();
          ctx.moveTo(0, cy - i * s);
          ctx.lineTo(v.w, cy - i * s);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        g.line([-xmax, 0], [xmax, 0], { col: c.muted, w: 1.5 });
        g.line([0, -ymax], [0, ymax], { col: c.muted, w: 1.5 });
        for (i = -Math.floor(xmax / step) * step; i <= xmax - 0.4; i += step) if (i) g.text(String(i).replace("-", MINUS), [i, 0], { dy: 11, size: 10, col: c.muted, weight: 500 });
        for (i = -Math.floor(ymax / step) * step; i <= ymax - 0.4; i += step) if (i) g.text(String(i).replace("-", MINUS), [0, i], { dx: -11, size: 10, col: c.muted, weight: 500 });
        g.text("x", [xmax, 0], { dx: -10, dy: -10, size: 11, col: c.muted, weight: 700 });
        g.text("y", [0, ymax], { dx: 11, dy: 10, size: 11, col: c.muted, weight: 700 });
      },
      // The guess made before the reveal: dashed, labelled, and left on the stage afterwards
      ghost: function (gh, span, st, cfg) {
        if (!gh) return;
        var col = c.muted,
          xmax = cx / s,
          ymax = cy / s;
        if (gh.t === "pt") {
          g.dot(gh.z, { r: 9, hollow: true, col: col });
          g.text("your guess", gh.z, { dy: -18, size: 11, col: col });
        } else if (gh.t === "vec") {
          g.arrow([0, 0], gh.v, { col: col, dash: [5, 4], w: 2 });
          g.text("your guess", gh.v, { dy: -14, size: 11, col: col });
        } else if (gh.t === "line") {
          g.longLine(gh.u, { col: col, dash: [6, 4], w: 2 });
          var n = P.normalise(gh.u);
          g.text("your guess", [n[0] * span * 0.8, n[1] * span * 0.8], { dy: -14, size: 11, col: col });
        } else if (gh.t === "scale") {
          g.arrow([0, 0], [gh.v[0] * gh.k, gh.v[1] * gh.k], { col: col, dash: [5, 4], w: 2 });
          g.text("your guess", [gh.v[0] * gh.k, gh.v[1] * gh.k], { dy: -14, size: 11, col: col });
        } else if (gh.t === "fit") {
          g.line([-xmax, gh.c - gh.m * xmax], [xmax, gh.c + gh.m * xmax], { col: col, dash: [6, 4], w: 2 });
          g.text("your guess", [xmax * 0.55, gh.c + gh.m * xmax * 0.55], { dy: 16, size: 11, col: col });
        } else if (gh.t === "note") {
          g.text("Your guess: " + gh.s, [-xmax, -ymax], { align: "left", dx: 10, dy: -14, size: 12, col: c.ink, weight: 700, bg: true });
        } else if (cfg && cfg.ghostDraw) cfg.ghostDraw(g, st, gh, col);
      },
    };
    return g;
  }

  /* ---------- the bench: stage, pointer and keyboard handles, controls, redraw queue ---------- */
  function bench(cfg) {
    var section = document.querySelector('[data-experiment="' + cfg.id + '"]'),
      stage = section.querySelector(".stage"),
      canvas = stage.querySelector("canvas"),
      ctx = canvas.getContext("2d"),
      over = stage.querySelector("svg"),
      form = section.querySelector("form"),
      rows = section.querySelector("[data-rows]"),
      note = section.querySelector("[data-note]"),
      noteText = note ? note.textContent : "",
      view = { w: 0, h: 0, s: 1 },
      nodes = {},
      queued = false,
      drag = null,
      REACH = 30,
      b = { cfg: cfg, st: null };

    function fresh(extra) {
      var st = cfg.defaults();
      st.t = 1;
      st.guess = null;
      st.locked = true;
      for (var k in extra || {}) st[k] = extra[k];
      return st;
    }
    b.st = fresh();

    function span() {
      return b.st.span || cfg.span(b.st);
    }
    function toPlane(px, py) {
      return [(px - view.w / 2) / view.s, (view.h / 2 - py) / view.s];
    }
    function toPx(p) {
      return [view.w / 2 + p[0] * view.s, view.h / 2 - p[1] * view.s];
    }
    function layout() {
      var r = stage.getBoundingClientRect(),
        dpr = window.devicePixelRatio || 1;
      view.w = r.width;
      view.h = r.height;
      view.s = (Math.min(r.width, r.height) - 26) / (2 * span());
      if (canvas.width !== Math.round(r.width * dpr)) canvas.width = Math.round(r.width * dpr);
      if (canvas.height !== Math.round(r.height * dpr)) canvas.height = Math.round(r.height * dpr);
    }

    /* Handles: SVG nodes made once and moved on every draw, so keyboard focus survives a move. */
    cfg.handles.forEach(function (h, i) {
      var gn = svg("g", { class: "pt", tabindex: 0, role: "button", "data-idx": i }, over);
      svg("circle", { class: "hit", r: 15 }, gn);
      nodes[h.name] = gn;
      gn.addEventListener("keydown", function (e) {
        var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
        if (!d || b.st.locked || (h.horizontal && !d[0])) return;
        e.preventDefault();
        var p = h.get(b.st),
          k = (e.shiftKey ? 4 : 1) * h.step;
        h.set(b.st, [p[0] + d[0] * k, p[1] + d[1] * k]);
        changed();
      });
    });
    function placeHandles() {
      cfg.handles.forEach(function (h) {
        var n = nodes[h.name],
          show = !b.st.locked && cfg.visible(b.st).indexOf(h.name) >= 0;
        n.style.display = show ? "" : "none";
        n.setAttribute("tabindex", show ? "0" : "-1");
        if (!show) return;
        var p = toPx(h.get(b.st));
        n.setAttribute("transform", "translate(" + p[0] + " " + p[1] + ")");
        n.setAttribute("aria-label", h.label(b.st) + (h.horizontal ? " Left and Right move it; hold Shift for bigger steps." : " Arrow keys move it; hold Shift for bigger steps."));
      });
    }

    function render() {
      queued = false;
      layout();
      if (!view.w) return;
      var dpr = window.devicePixelRatio || 1,
        st = b.st,
        sp = span(),
        c = { ink: css("--ink"), muted: css("--muted"), line: css("--line"), paper: css("--paper"), blue: css("--fau-mark"), act: css("--act"), course: css("--course"), font: css("--f-display") || "sans-serif" },
        g;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, view.w, view.h);
      ctx.fillStyle = c.paper;
      ctx.fillRect(0, 0, view.w, view.h);
      g = Graphics(ctx, view, c);
      if (cfg.plane !== false) g.plane(sp);
      cfg.draw(g, st, sp);
      g.ghost(st.guess, sp, st, cfg);
      var cap = cfg.caption ? cfg.caption(st) : "";
      if (cap) g.text(cap, [-view.w/2 / view.s, view.h/2 / view.s], { align: "left", dx: 10, dy: 14, size: 12, weight: 700 });
      placeHandles();
      showRows();
      if (note) note.textContent = st.locked ? (st.t > 0.98 ? "Revealed: compare it with your guess" : "Predict first, then press Reveal") : noteText;
    }
    function showRows() {
      if (!rows) return;
      rows.innerHTML = "";
      cfg.rows(b.st).forEach(function (r) {
        var d = document.createElement("div"),
          dt = document.createElement("dt"),
          dd = document.createElement("dd");
        dt.textContent = r[0];
        dd.textContent = r[1];
        d.appendChild(dt);
        d.appendChild(dd);
        rows.appendChild(d);
      });
    }
    function paint() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(render);
    }
    b.paint = paint;
    function changed() {
      if (cfg.write) cfg.write(form, b.st);
      paint();
    }

    /* Dragging: the stage owns the pointer and picks the nearest handle within reach. */
    function nearest(px, py) {
      var best = null,
        bd = REACH;
      cfg.handles.forEach(function (h) {
        if (cfg.visible(b.st).indexOf(h.name) < 0) return;
        var q = toPx(h.get(b.st)),
          d = Math.hypot(q[0] - px, q[1] - py);
        if (d < bd) {
          bd = d;
          best = h;
        }
      });
      return best;
    }
    function pointerPx(e) {
      var r = stage.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    }
    stage.addEventListener("pointerdown", function (e) {
      if (b.st.locked || drag) return;
      var p = pointerPx(e),
        h = nearest(p[0], p[1]);
      if (!h) return;
      e.preventDefault();
      try {
        stage.setPointerCapture(e.pointerId);
      } catch (err) {}
      drag = { id: e.pointerId, h: h };
      stage.classList.add("dragging");
      if (nodes[h.name].focus) nodes[h.name].focus({ preventScroll: true });
      h.set(b.st, toPlane(p[0], p[1]));
      changed();
    });
    stage.addEventListener("pointermove", function (e) {
      if (!drag) {
        if (!b.st.locked && e.pointerType === "mouse") {
          var q = pointerPx(e);
          stage.classList.toggle("can-grab", !!nearest(q[0], q[1]));
        }
        return;
      }
      if (e.pointerId !== drag.id) return;
      var p = pointerPx(e);
      drag.h.set(b.st, toPlane(p[0], p[1]));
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
      if (cfg.read) cfg.read(form, b.st, e.target);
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
    paint();
    return b;
  }
  // A handle that moves a point held in the scene state, snapped to a grid and kept in a box
  function pointHandle(name, get, set, step, lim, label) {
    return {
      name: name,
      step: step,
      get: get,
      set: function (st, p) {
        var q = [clamp(snap(p[0], step), -lim, lim), clamp(snap(p[1], step), -lim, lim)];
        set(st, q);
      },
      label: label,
    };
  }
  function presetValue(form, sel) {
    var el = form.querySelector(sel);
    return el ? el.value : "";
  }

  /* ---------- challenges: one builder for the fixed and the generated ones ---------- */
  // opt(label, ghost, ok): ghost is the guess drawn on the stage; ok is computed, never typed
  function opt(label, ghost, ok) {
    return { t: label, g: ghost || null, ok: !!ok };
  }
  function ptO(p, truth) {
    return opt(vec(p), { t: "pt", z: p }, P.nearVec(p, truth));
  }
  function matO(M, truth) {
    return opt(rowsText(M), { t: "mat", m: M }, P.nearMat(M, truth));
  }
  // Variables in the explanations are set in <var>, as on the guide's pages
  function tidy(html) {
    return html
      .replace(/(^|[^A-Za-z>])([ATSQ])(?=[(<\u2081\u207b]|\s=)/g, "$1<var>$2</var>")
      .replace(/\b(tr|det) ([A-Z])\b/g, "$1 <var>$2</var>")
      .replace(/(^|\. )([TS]) (?=[a-z])/g, "$1<var>$2</var> ")
      .replace(/(^|[ (])([bpruwx]) (?==)/g, "$1<var>$2</var> ");
  }
  function build(bn, s) {
    var correct = s.opts.filter(function (o) { return o.ok; }),
      ghosts = {};
    function label(text) { return s.ref === "7.7" ? text.replace(/ (?=(?:rad\/s|cm|kg|N\/m)(?:$|[ .,)]))/g, "\u00a0") : text; }
    if (correct.length !== 1) console.error("Lab: " + s.id + " has " + correct.length + " correct options");
    s.opts.forEach(function (o) { ghosts[o.t] = o.g; });
    return {
      id: s.id,
      short: s.short,
      ref: s.ref,
      prompt: s.prompt,
      options: s.opts.map(function (o) { return [o.t, label(o.t)]; }),
      answer: (correct[0] || s.opts[0]).t,
      why: tidy(label(s.why)),
      rule: s.rule,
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
        return Lab.tween(1700, function (t) {
          bn.st.t = t;
          bn.paint();
        });
      },
    };
  }
  // Generated options must be distinct on the page and exactly one correct
  function distinct(opts) {
    var seen = {};
    return opts.every(function (o) {
      if (seen[o.t]) return false;
      seen[o.t] = true;
      return true;
    }) && opts.filter(function (o) { return o.ok; }).length === 1;
  }
  // Hand ordering: put the correct option at 1-based place `pos`, the others keep their order
  function place(s, pos) {
    var right = s.opts.filter(function (o) { return o.ok; }),
      wrong = s.opts.filter(function (o) { return !o.ok; });
    wrong.splice(pos - 1, 0, right[0]);
    s.opts = wrong;
    return s;
  }
  function register(bn, def, fixed, generate) {
    fixed.forEach(function (s) { s.id = def.id + "-" + s.id; });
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
            s.id = "gen-" + def.id + "-" + s.id;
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
  function rowsOf(A) {
    return [["Column 1, T(" + E1 + ")", vec(col(A, 0))], ["Column 2, T(" + E2 + ")", vec(col(A, 1))]];
  }

  /* ================= 7.1 Matrix of a map: the grid follows the two columns ================= */
  var MAT_PRESETS = {
    identity: [[1, 0], [0, 1]],
    quarter: [[0, -1], [1, 0]],
    stretch: [[2, 0], [0, 1]],
    shear: [[1, 1], [0, 1]],
    flatten: [[1, 0], [0, 0]],
    reflect: [[1, 0], [0, -1]],
  };
  function presetOf(table, A) {
    for (var k in table) if (P.nearMat(table[k], A)) return k;
    return "custom";
  }
  var matrix = bench({
    id: "matrix",
    defaults: function () {
      return { A: copy(MAT_PRESETS.shear), x: [2, 1], walk: true, preset: "shear" };
    },
    visible: function () {
      return ["c1", "c2", "x"];
    },
    span: function () {
      return 4.5;
    },
    handles: [
      pointHandle("c1", function (st) { return col(st.A, 0); }, function (st, p) { st.A[0][0] = p[0]; st.A[1][0] = p[1]; st.preset = "custom"; }, 1, 3, function (st) { return "Where " + E1 + " lands, column 1: " + vec(col(st.A, 0)) + "."; }),
      pointHandle("c2", function (st) { return col(st.A, 1); }, function (st, p) { st.A[0][1] = p[0]; st.A[1][1] = p[1]; st.preset = "custom"; }, 1, 3, function (st) { return "Where " + E2 + " lands, column 2: " + vec(col(st.A, 1)) + "."; }),
      pointHandle("x", function (st) { return st.x; }, function (st, p) { st.x = p; }, 1, 3, function (st) { return "Input x = " + vec(st.x) + "."; }),
    ],
    read: function (f, st) {
      var v = presetValue(f, "[data-view]");
      if (v && v !== "custom" && v !== st.preset && MAT_PRESETS[v]) {
        st.A = copy(MAT_PRESETS[v]);
        st.preset = v;
      }
    },
    write: function (f, st) {
      st.preset = presetOf(MAT_PRESETS, st.A);
      var sel = f.querySelector("[data-view]");
      if (sel) sel.value = st.preset;
    },
    rows: function (st) {
      var ax = P.apply(st.A, st.x);
      return rowsOf(st.A).concat([["Input x", vec(st.x)], ["Ax = x\u2081 \u00b7 column 1 + x\u2082 \u00b7 column 2", vec(ax)]]);
    },
    caption: function (st) {
      return st.locked && st.t === 0 ? "The grid has not moved yet" : st.t < 1 ? "The grid follows the columns" : "";
    },
    draw: function (g, st) {
      var c = g.c,
        A = P.lerpMat(P.I, st.A, st.t),
        N = 8,
        f = function (p) { return P.apply(A, p); },
        i,
        c1 = col(A, 0),
        c2 = col(A, 1);
      for (i = -N; i <= N; i++) {
        g.line(f([i, -N]), f([i, N]), { col: c.blue, w: 1, alpha: 0.3 });
        g.line(f([-N, i]), f([N, i]), { col: c.blue, w: 1, alpha: 0.3 });
      }
      g.poly([[0, 0], c1, [c1[0] + c2[0], c1[1] + c2[1]], c2], { fill: c.course, col: c.ink, w: 2 });
      if (st.t < 0.98) {
        g.arrow([0, 0], [1, 0], { col: c.muted, w: 1.5, dash: [4, 3] });
        g.arrow([0, 0], [0, 1], { col: c.muted, w: 1.5, dash: [4, 3] });
      }
      g.arrow([0, 0], c1, { col: c.blue, w: 3 });
      g.arrow([0, 0], c2, { col: c.ink, w: 3 });
      var fin = st.t > 0.98;
      g.text(fin ? "T(" + E1 + ") = " + vec(col(st.A, 0)) : st.t < 0.02 ? E1 : "", c1, { dy: -14, col: c.blue, weight: 800 });
      g.text(fin ? "T(" + E2 + ") = " + vec(col(st.A, 1)) : st.t < 0.02 ? E2 : "", c2, { dy: -14, weight: 800 });
      if (st.x) {
        var x = st.x,
          ax = P.apply(A, x);
        if (st.walk && st.t > 0) {
          var w1 = [c1[0] * x[0], c1[1] * x[0]];
          g.line([0, 0], w1, { col: c.muted, w: 1.5, dash: [5, 4] });
          g.line(w1, ax, { col: c.muted, w: 1.5, dash: [5, 4] });
        }
        g.dot(x, { r: 6, hollow: true, col: c.ink });
        g.text("x", x, { dx: 12, dy: 12, col: c.ink, size: 11 });
        g.dot(ax, { r: 7, col: c.blue });
        if (st.t > 0.98) g.text("Ax = " + vec(P.apply(st.A, x)), ax, { dy: 18, col: c.blue, weight: 800 });
      }
    },
    ghostDraw: function (g, st, gh, col) {
      if (gh.t !== "mat") return;
      var m = gh.m,
        c1 = col_(m, 0),
        c2 = col_(m, 1);
      g.poly([[0, 0], c1, [c1[0] + c2[0], c1[1] + c2[1]], c2], { col: col, dash: [6, 4], w: 2 });
      g.text("your guess", [c1[0] + c2[0], c1[1] + c2[1]], { dy: -14, size: 11, col: col });
    },
  });
  function col_(A, j) {
    return [A[0][j], A[1][j]];
  }
  function matrixSpec(kind, p) {
    var A = p.A,
      s = { ref: "7.1", scene: { kind: kind, A: A } };
    if (kind === "cols") {
      var c1 = col(A, 0),
        c2 = col(A, 1),
        swapped = [[A[0][1], A[0][0]], [A[1][1], A[1][0]]];
      s.id = "cols";
      s.short = "Columns of a matrix";
      s.prompt = "T sends " + E1 + " = (1, 0) to " + vec(c1) + " and " + E2 + " = (0, 1) to " + vec(c2) + ". Which matrix is T?";
      s.opts = [matO(P.transpose(A), A), matO(A, A), matO(swapped, A)];
      s.why =
        "Column " + V("j") + " of the matrix is where e<sub>" + V("j") + "</sub> lands, so " + vec(c1) + " fills column 1 and " + vec(c2) + " fills column 2, which gives " + rowsText(A) + ". Writing the images as rows gives the transpose, which would send " + E1 + " to " + vec(row(A, 0)) + " instead.";
      s.rule = rule("Matrix of a map", ["Composition", "Spectral theorem"], 1);
      s.scene.span = 4.5;
    } else if (kind === "apply") {
      var x = p.x,
        truth = P.apply(A, x),
        tr = P.apply(P.transpose(A), x),
        diag = [A[0][0] * x[0], A[1][1] * x[1]];
      s.id = "apply";
      s.short = "Matrix times a vector";
      s.prompt = "A has " + rowsText(A) + ". Where does A send the point " + vec(x) + "?";
      s.opts = [ptO(tr, truth), ptO(diag, truth), ptO(truth, truth)];
      s.why =
        "Column 1 is " + vec(col(A, 0)) + " and column 2 is " + vec(col(A, 1)) + ", so A" + vec(x) + " = " + par(x[0]) + "\u00b7" + vec(col(A, 0)) + " + " + par(x[1]) + "\u00b7" + vec(col(A, 1)) + " = " + vec(truth) + ". Reading the rows as columns (the transpose) gives " + vec(tr) + ", and using only the diagonal entries gives " + vec(diag) + ".";
      s.rule = rule("Matrix of a map", ["Eigenpair", "Least squares"], 2);
      s.scene.x = x;
      s.scene.span = spanFor([truth, tr, diag, x], 4.5);
    } else if (kind === "scale") {
      var xs = p.x,
        t2 = P.apply(A, xs),
        c1s = col(A, 0),
        c2s = col(A, 1),
        dropped = [Math.abs(xs[0]) * c1s[0] + Math.abs(xs[1]) * c2s[0], Math.abs(xs[0]) * c1s[1] + Math.abs(xs[1]) * c2s[1]],
        swappedScalars = [xs[1] * c1s[0] + xs[0] * c2s[0], xs[1] * c1s[1] + xs[0] * c2s[1]];
      s.id = "scale";
      s.short = "Scaling by a negative number";
      s.prompt = "T is linear with T(" + E1 + ") = " + vec(c1s) + " and T(" + E2 + ") = " + vec(c2s) + ". What is T" + vec(xs) + "?";
      s.opts = [ptO(dropped, t2), ptO(t2, t2), ptO(swappedScalars, t2)];
      s.why =
        "Write " + vec(xs) + " = " + par(xs[0]) + "\u00b7" + E1 + " + " + par(xs[1]) + "\u00b7" + E2 + ". Linearity keeps the multiples, so T" + vec(xs) + " = " + par(xs[0]) + "\u00b7" + vec(c1s) + " + " + par(xs[1]) + "\u00b7" + vec(c2s) + " = " + vec(t2) + ". A minus sign on the input scales its image by the same minus sign; dropping it gives " + vec(dropped) + ".";
      s.rule = rule("Matrix of a map", ["Orthogonal matrix", "Least squares"], 0);
      s.scene.x = xs;
      s.scene.span = spanFor([t2, dropped, swappedScalars, xs], 4.5);
    } else {
      var u = col(A, 0),
        w = P.apply(A, [1, 1]),
        t3 = col(A, 1);
      s.id = "subtract";
      s.short = "Subtracting images";
      s.prompt = "T is linear with T(1, 0) = " + vec(u) + " and T(1, 1) = " + vec(w) + ". What is T(0, 1)?";
      s.opts = [ptO([w[0] - 1, w[1]], t3), ptO(t3, t3), ptO(w, t3)];
      s.why =
        "Since (0, 1) = (1, 1) " + MINUS + " (1, 0), linearity gives T(0, 1) = T(1, 1) " + MINUS + " T(1, 0) = " + vec(w) + " " + MINUS + " " + vec(u) + " = " + vec(t3) + ". The subtraction happens between the images; subtracting the input (1, 0) from T(1, 1) instead gives " + vec([w[0] - 1, w[1]]) + ".";
      s.rule = rule("Linearity", ["Composition", "Orthogonal matrix"], 2);
      s.scene.x = [1, 1];
      s.scene.span = spanFor([w, t3], 4.5);
    }
    return s;
  }
  function row(A, i) {
    return [A[i][0], A[i][1]];
  }
  function par(v) {
    return v < 0 ? "(" + num(v) + ")" : num(v);
  }
  function matrixFixed() {
    var a = matrixSpec("cols", { A: [[3, 1], [-2, 4]] }),
      b = matrixSpec("apply", { A: [[2, 1], [0, 3]], x: [1, 2] }),
      c = matrixSpec("scale", { A: [[1, 3], [2, -1]], x: [2, -1] }),
      d = matrixSpec("subtract", { A: [[1, 2], [1, 3]] });
    return [place(a, 2), place(b, 3), place(c, 2), place(d, 1)];
  }
  function matrixGen() {
    var kind = pick(["cols", "apply", "scale", "subtract"]);
    function r3() {
      return rnd(7) - 3;
    }
    var A = [[r3(), r3()], [r3(), r3()]], x;
    if (P.det(A) === 0 || A[0][1] === A[1][0]) return null;
    if (kind === "cols") return matrixSpec("cols", { A: A });
    if (kind === "apply") {
      x = [r3(), r3()];
      if ((!x[0] && !x[1]) || !x[0] || !x[1] || A[0][1] === 0) return null;
      return matrixSpec("apply", { A: A, x: x });
    }
    if (kind === "scale") {
      x = [rnd(3) + 1, -(rnd(3) + 1)];
      if (rnd(2)) x = [x[1], x[0]];
      return matrixSpec("scale", { A: A, x: x });
    }
    return A[0][0] === 0 ? null : matrixSpec("subtract", { A: A });
  }
  register(matrix, { id: "matrix", title: "7.1 Matrix of a map", section: sectionOf("matrix") }, matrixFixed(), matrixGen);

  /* ================= 7.2 Kernel and image: the lattice collapses ================= */
  var KER_PRESETS = {
    full: [[2, 1], [1, 1]],
    one: [[3, -3], [2, -2]],
    other: [[3, -1], [-6, 2]],
    zero: [[0, 0], [0, 0]],
  };
  // Where to write a line's name: on the side of the line that points right (or up), at a fixed distance, so it stays on the stage
  function tagSpot(d, reach) {
    var f = Math.max(Math.abs(d[0]), Math.abs(d[1])) || 1,
      k = d[0] < 0 || (d[0] === 0 && d[1] < 0) ? -1 : 1;
    return [(k * d[0] * reach) / f, (k * d[1] * reach) / f];
  }
  var kernel = bench({
    id: "kernel",
    defaults: function () {
      return { A: copy(KER_PRESETS.one), x: [2, 1], focus: "kernel", preset: "one" };
    },
    visible: function () {
      return ["x"];
    },
    span: function () {
      return 4.5;
    },
    handles: [pointHandle("x", function (st) { return st.x; }, function (st, p) { st.x = p; }, 1, 3, function (st) { return "Input x = " + vec(st.x) + "."; })],
    read: function (f, st) {
      var v = presetValue(f, "[data-view]");
      if (v && v !== st.preset && KER_PRESETS[v]) {
        st.A = copy(KER_PRESETS[v]);
        st.preset = v;
      }
    },
    write: function (f, st) {
      var sel = f.querySelector("[data-view]");
      if (sel) sel.value = st.preset;
    },
    rows: function (st) {
      var k = P.kernelDir(st.A),
        r = P.rank(st.A);
      return [["Input x", vec(st.x)], ["Ax", vec(P.apply(st.A, st.x))], ["Rank, nullity", r + ", " + (2 - r)], ["Kernel", r === 2 ? "only (0, 0)" : r === 0 ? "every input" : "the line through " + vec(k)]];
    },
    caption: function (st) {
      return st.locked ? (st.t === 0 ? "Every dot is an input" : st.t < 1 ? "Each dot moves to its output" : "") : "";
    },
    draw: function (g, st) {
      var c = g.c,
        A = st.A,
        t = st.t,
        r = P.rank(A),
        kd = P.kernelDir(A),
        id = P.imageDir(A),
        late = t >= 0.5 || !st.locked,
        showK = st.focus === "kernel" ? late : !st.locked,
        i,
        j;
      if (r === 1 && late) g.longLine(id, { col: c.blue, w: st.focus === "image" ? 6 : 3, alpha: 0.3 });
      if (showK && kd) g.longLine(kd, { col: c.act, w: 2, dash: [6, 5] });
      var fx = st.x ? P.apply(A, st.x) : null;
      if (st.x && r === 1 && ((st.focus === "fibre" && late) || !st.locked)) g.longLine(kd, { at: st.x, col: c.act, w: 2.5, dash: [3, 4] });
      for (i = -3; i <= 3; i++)
        for (j = -3; j <= 3; j++) {
          var p = [i, j],
            out = P.apply(A, p),
            q = lerp(p, out, t),
            zero = P.near(out[0], 0) && P.near(out[1], 0),
            same = fx && P.nearVec(out, fx);
          if (st.focus === "kernel" && zero && late) g.dot(q, { r: 5, col: c.act });
          else if (st.focus === "fibre" && same && r === 1 && late) g.dot(q, { r: 5, col: c.act });
          else g.dot(q, { r: 3, col: c.muted });
        }
      if (st.x) {
        var xp = st.x,
          op = lerp(xp, P.apply(A, xp), t);
        g.dot(xp, { r: 7, hollow: true, col: c.ink });
        g.text("x", xp, { dx: 12, dy: -12, size: 11 });
        g.dot(op, { r: 7, col: c.blue });
        if (t > 0.98) g.text("Ax = " + vec(P.apply(A, xp)), op, { dy: 18, col: c.blue, weight: 800 });
      }
      if (t > 0.98 && showK && kd) g.text("kernel", tagSpot(kd, 2.4), { align: "right", dy: -12, col: c.act, weight: 800 });
      if (t > 0.98 && r === 1) g.text("image", tagSpot(id, 3.2), { align: "right", dy: 14, col: c.blue, weight: 800 });
    },
  });
  function lineO(label, u, ok) {
    return opt(label, { t: "line", u: u }, ok);
  }
  function kernelSpec(kind, p) {
    var A = p.A,
      s = { ref: "7.2", scene: { kind: kind, A: A, span: 4.5 } },
      kd = P.kernelDir(A);
    if (kind === "kvec") {
      var k = P.primitive(row(A, Math.abs(A[0][0]) + Math.abs(A[0][1]) > 0 ? 0 : 1)),
        good = [-k[1], k[0]],
        swap = [k[1], k[0]];
      s.id = "vector";
      s.short = "Kernel of a matrix";
      s.prompt = "A has " + rowsText(A) + ". Which input does A send to (0, 0)?";
      s.opts = [
        opt(vec(k), { t: "vec", v: k }, P.nearVec(P.apply(A, k), [0, 0])),
        opt(vec(good), { t: "vec", v: good }, P.nearVec(P.apply(A, good), [0, 0])),
        opt(vec(swap), { t: "vec", v: swap }, P.nearVec(P.apply(A, swap), [0, 0])),
      ];
      s.why =
        "A" + vec(good) + " = (" + num(A[0][0] * good[0] + A[0][1] * good[1]) + ", " + num(A[1][0] * good[0] + A[1][1] * good[1]) + "), so " + vec(good) + " is in the kernel. The direction " + vec(k) + " is where the rows point, not where the kernel is: A" + vec(k) + " = " + vec(P.apply(A, k)) + ", which is not zero.";
      s.rule = rule("Kernel and image", ["Composition", "Eigenpair"], 1);
      s.scene.focus = "kernel";
      s.scene.span = 4.5;
    } else if (kind === "rank") {
      var rk = P.rank(A);
      s.id = "rank";
      s.short = "Rank and nullity";
      s.prompt = "A has " + rowsText(A) + ". Which pair gives its rank and nullity?";
      s.opts = [
        opt("rank 2, nullity 1", { t: "note", s: "rank 2, nullity 1" }, rk === 2 && 2 - rk === 1),
        opt("rank " + rk + ", nullity " + (2 - rk), { t: "note", s: "rank " + rk + ", nullity " + (2 - rk) }, true),
        opt("rank 2, nullity 0", { t: "note", s: "rank 2, nullity 0" }, rk === 2),
      ];
      s.why =
        "Column 2 is " + vec(col(A, 1)) + ", " + (Number.isInteger(col(A, 1)[0] / col(A, 0)[0]) ? num(col(A, 1)[0] / col(A, 0)[0]) + " times" : "a multiple of") + " column 1 " + vec(col(A, 0)) + ", so the columns give one independent direction and the rank is 1. Rank plus nullity is the 2 columns, so the nullity is 1. Two non-zero columns do not make rank 2 when one is a multiple of the other.";
      s.rule = rule("Rank and nullity", ["Projection onto a line", "Eigenpair"], 2);
      s.scene.focus = "image";
    } else if (kind === "fibre") {
      var x0 = p.x,
        y0 = P.apply(A, x0);
      s.id = "fibre";
      s.short = "Inputs that share an output";
      s.prompt = "A has " + rowsText(A) + ", and A" + vec(x0) + " = " + vec(y0) + ". How many inputs does A send to " + vec(y0) + "?";
      s.opts = [
        opt("exactly one input, " + vec(x0), { t: "note", s: "exactly one" }, P.rank(A) === 2),
        opt("a whole line of inputs", { t: "note", s: "a whole line" }, P.rank(A) === 1),
        opt("every input in the plane", { t: "note", s: "every input" }, P.rank(A) === 0),
      ];
      var off = [x0[0] + kd[0], x0[1] + kd[1]];
      s.why =
        "A" + vec(off) + " = " + vec(P.apply(A, off)) + " as well: adding the kernel vector " + vec(kd) + " to " + vec(x0) + " changes nothing, because A" + vec(kd) + " = (0, 0). So the inputs that share the output " + vec(y0) + " form a whole line parallel to the kernel. With a zero kernel each output would have exactly one input.";
      s.rule = rule("Rank\u2013nullity theorem", ["Composition", "Spectral theorem"], 0);
      s.scene.x = x0;
      s.scene.focus = "fibre";
    } else {
      var q = kd;
      s.id = "zerocol";
      s.short = "No zero column";
      s.prompt = "A has " + rowsText(A) + ", and neither column is zero. Which statement about the kernel is right?";
      var wrongSign = [q[0], -q[1]];
      s.opts = [
        lineO("The kernel is the line through " + vec(wrongSign), wrongSign, P.nearVec(P.apply(A, wrongSign), [0, 0])),
        lineO("The kernel is the line through " + vec(q), q, P.nearVec(P.apply(A, q), [0, 0])),
        opt("The kernel is only (0, 0)", { t: "note", s: "only (0, 0)" }, P.rank(A) === 2),
      ];
      s.why =
        "The columns " + vec(col(A, 0)) + " and " + vec(col(A, 1)) + " are multiples of each other, so a combination of them cancels: A" + vec(q) + " = (" + num(A[0][0] * q[0] + A[0][1] * q[1]) + ", " + num(A[1][0] * q[0] + A[1][1] * q[1]) + "). A kernel does not need a zero column; it needs a combination of columns that cancels. " + vec(wrongSign) + " goes to " + vec(P.apply(A, wrongSign)) + ".";
      s.rule = rule("Kernel and image", ["Orthogonal matrix", "Least squares"], 1);
      s.scene.focus = "kernel";
    }
    return s;
  }
  function rank1(k, w) {
    return [[w[0] * k[0], w[0] * k[1]], [w[1] * k[0], w[1] * k[1]]];
  }
  function kernelFixed() {
    var a = kernelSpec("kvec", { A: [[3, -3], [2, -2]] }),
      b = kernelSpec("rank", { A: [[1, -2], [-3, 6]] }),
      c = kernelSpec("fibre", { A: [[3, -1], [-6, 2]], x: [1, 0] }),
      d = kernelSpec("zerocol", { A: [[2, -6], [-1, 3]] });
    return [place(a, 2), place(b, 3), place(c, 2), place(d, 2)];
  }
  function kernelGen() {
    var kind = pick(["kvec", "fibre", "zerocol", "rank"]),
      ks = [-3, -2, -1, 1, 2, 3],
      k = [pick(ks), pick(ks)],
      w = [pick([1, 2, 3, -1, -2]), pick([1, 2, -1, -2, 3])];
    if (Math.abs(k[0]) === Math.abs(k[1]) || P.primitive(w)[0] === 0) return null;
    var A = rank1(k, w);
    if (P.rank(A) !== 1) return null;
    if (Math.max(Math.abs(A[0][0]), Math.abs(A[0][1]), Math.abs(A[1][0]), Math.abs(A[1][1])) > 9) return null;
    if (kind === "fibre") {
      var x0 = [rnd(3) - 1, rnd(3) - 1].map(function (v, i) { return v || i + 1; });
      return P.isZero([P.apply(A, x0), [0, 0]]) ? null : kernelSpec("fibre", { A: A, x: x0 });
    }
    if (kind === "rank") return kernelSpec("rank", { A: A });
    return kernelSpec(kind, { A: A });
  }
  register(kernel, { id: "kernel", title: "7.2 Kernel and image", section: sectionOf("kernel") }, kernelFixed(), kernelGen);

  /* ================= 7.3–7.4 Composition: a shape pushed through a chain ================= */
  // Table for the generated questions: how each map is worded, as a question and as an instruction
  var TMAP = {
    dx: { m: [[2, 0], [0, 1]], does: "doubles every x-coordinate", doIt: "double every x-coordinate", undo: "halve every x-coordinate", inv: [[0.5, 0], [0, 1]] },
    dy: { m: [[1, 0], [0, 2]], does: "doubles every y-coordinate", doIt: "double every y-coordinate", undo: "halve every y-coordinate", inv: [[1, 0], [0, 0.5]] },
    sh: { m: [[1, 1], [0, 1]], does: "adds the y-coordinate to the x-coordinate", doIt: "add the y-coordinate to x", undo: "subtract the y-coordinate from x", inv: [[1, -1], [0, 1]] },
    qt: { m: [[0, -1], [1, 0]], rot: PI/2, does: "turns the plane a quarter turn counterclockwise", doIt: "turn a quarter turn counterclockwise", undo: "turn a quarter turn clockwise", inv: [[0, 1], [-1, 0]] },
    rf: { m: [[1, 0], [0, -1]], does: "reflects the plane across the x-axis", doIt: "reflect across the x-axis", undo: "reflect across the x-axis", inv: [[1, 0], [0, -1]] },
    sw: { m: [[0, 1], [1, 0]], does: "swaps the two coordinates", doIt: "swap the two coordinates", undo: "swap the two coordinates", inv: [[0, 1], [1, 0]] },
  };
  function stepOf(map, inverse) {
    return inverse ? { m: map.inv, rot: map.rot ? -map.rot : undefined } : { m: map.m, rot: map.rot };
  }
  function stepMat(step, f) {
    return step.rot != null ? rot(step.rot * f) : P.lerpMat(P.I, step.m, f);
  }
  // The F glyph: it has no symmetry, so turns, reflections and shears can all be told apart
  var GLYPH = [[0, 0], [0.4, 0], [0.4, 0.8], [1, 0.8], [1, 1.2], [0.4, 1.2], [0.4, 1.6], [1.4, 1.6], [1.4, 2], [0, 2]].map(function (p) {
    return [p[0] - 0.7, p[1] - 1];
  });
  function chain(steps) {
    var C = [P.I];
    steps.forEach(function (s, i) {
      C.push(P.mul(s.m, C[i]));
    });
    return C;
  }
  var COMPOSE_MAPS = {
    stretch: { name: "Stretch x by 2", m: [[2, 0], [0, 1]] },
    tall: { name: "Stretch y by 2", m: [[1, 0], [0, 2]] },
    shear: { name: "Shear: add y to x", m: [[1, 1], [0, 1]] },
    quarter: { name: "Quarter turn counterclockwise", m: [[0, -1], [1, 0]], rot: PI/2 },
    reflect: { name: "Reflect across the x-axis", m: [[1, 0], [0, -1]] },
    flatten: { name: "Flatten onto the x-axis", m: [[1, 0], [0, 0]] },
  };
  var compose = bench({
    id: "compose",
    defaults: function () {
      var T = COMPOSE_MAPS.stretch,
        S = COMPOSE_MAPS.quarter;
      return { steps: [{ m: T.m, rot: T.rot, name: "T" }, { m: S.m, rot: S.rot, name: "S" }], marks: [], x: [1, 1], tKey: "stretch", sKey: "quarter", swap: false, sandbox: true };
    },
    visible: function () {
      return ["x"];
    },
    span: function () {
      return 3.5;
    },
    handles: [pointHandle("x", function (st) { return st.x; }, function (st, p) { st.x = p; }, 1, 2, function (st) { return "Probe point " + vec(st.x) + "."; })],
    read: function (f, st) {
      var T = COMPOSE_MAPS[presetValue(f, "[data-t]")] || COMPOSE_MAPS.stretch,
        S = COMPOSE_MAPS[presetValue(f, "[data-s]")] || COMPOSE_MAPS.quarter,
        sw = f.querySelector("[data-swap]");
      st.steps = [{ m: T.m, rot: T.rot, name: "T" }, { m: S.m, rot: S.rot, name: "S" }];
      st.swap = !!(sw && sw.checked);
    },
    write: function () {},
    rows: function (st) {
      var T = st.steps[0].m,
        S = st.steps[1].m,
        x = st.x;
      return [["Matrix of S\u2218T, [S][T]", rowsText(P.mul(S, T))], ["Matrix of T\u2218S, [T][S]", rowsText(P.mul(T, S))], ["T x, then S(T x)", vec(P.apply(T, x)) + ", " + vec(P.apply(S, P.apply(T, x)))], ["Determinant of S\u2218T", num(P.det(P.mul(S, T)))]];
    },
    caption: function (st) {
      if (!st.locked) return st.swap ? "Solid: T first. Dashed: S first" : "";
      var K = st.steps.length;
      if (st.t === 0) return "Start: the F, before any map";
      if (st.t >= 1) return "The chain is finished";
      return "Step " + Math.min(K, Math.floor(st.t * K) + 1) + " of " + K + ": " + st.steps[Math.min(K - 1, Math.floor(st.t * K))].name;
    },
    draw: function (g, st) {
      var c = g.c,
        K = st.steps.length,
        pos = st.t * K,
        k = Math.min(K - 1, Math.max(0, Math.ceil(pos - 1e-9) - 1)),
        f = pos - k,
        C = chain(st.steps),
        cur = P.mul(stepMat(st.steps[k], clamp(f, 0, 1)), C[k]),
        i;
      for (i = 0; i <= k; i++) g.poly(GLYPH.map(function (p) { return P.apply(C[i], p); }), { col: c.muted, w: 1.5, dash: [4, 4] });
      if (st.swap) {
        var other = P.mul(st.steps[0].m, st.steps[1].m);
        g.poly(GLYPH.map(function (p) { return P.apply(other, p); }), { col: c.act, w: 2, dash: [8, 4] });
      }
      g.poly(GLYPH.map(function (p) { return P.apply(cur, p); }), { fill: c.course, col: c.blue, w: 3 });
      var marks = st.marks.slice();
      if (st.sandbox && st.x) marks.push(st.x);
      marks.forEach(function (m) {
        var q = P.apply(cur, m);
        g.dot(m, { r: 5, hollow: true, col: c.ink });
        g.text(vec(m), m, { dx: 4, dy: -13, size: 11, col: c.ink });
        g.dot(q, { r: 6, col: c.blue });
        if (st.t > 0.98 || st.sandbox) g.text(vec(P.apply(C[K], m)), q, { dy: 16, col: c.blue, weight: 800, size: 12 });
      });
      var T = st.steps[0];
      if (st.sandbox && st.x) {
        var Tx = P.apply(T.m, st.x);
        g.dot(Tx, { r: 4, col: c.muted });
        g.text("T x", Tx, { dy: -11, size: 10, col: c.muted });
      }
    },
    ghostDraw: function (g, st, gh, col) {
      if (gh.t !== "shape") return;
      g.poly(GLYPH.map(function (p) { return P.apply(gh.m, p); }), { col: col, dash: [6, 4], w: 2.5 });
      g.text("your guess", P.apply(gh.m, [0.2, 0.9]), { dy: 0, size: 11, col: col });
    },
  });
  function shapeO(label, total, truthIsIdentity, extraOk) {
    return opt(label, { t: "shape", m: total }, truthIsIdentity ? P.nearMat(total, P.I) : extraOk);
  }
  function composeSpec(kind, p) {
    var s = { ref: "7.3\u20137.4", scene: { kind: kind, marks: [], span: 3.5, sandbox: false, swap: false } },
      T = p.T,
      S = p.S;
    if (kind === "order") {
      var x = p.x,
        truth = P.apply(S.m, P.apply(T.m, x)),
        rev = P.apply(T.m, P.apply(S.m, x)),
        only = P.apply(S.m, x);
      s.id = "order";
      s.short = "Order of a composition";
      s.prompt = "T " + T.does + ". S " + S.does + ". Where does " + vec(x) + " end up after T, then S?";
      s.opts = [ptO(rev, truth), ptO(truth, truth), ptO(only, truth)];
      s.why =
        "T takes " + vec(x) + " to " + vec(P.apply(T.m, x)) + ", and S takes that to " + vec(truth) + ". The matrix is [S][T] = " + rowsText(P.mul(S.m, T.m)) + ", with the map that acts first on the right. Doing S first gives " + vec(rev) + ", and forgetting T gives " + vec(only) + ".";
      s.rule = rule("Composition", ["Eigenpair", "Projection onto a line"], 1);
      s.scene.steps = [{ m: T.m, rot: T.rot, name: "T" }, { m: S.m, rot: S.rot, name: "S" }];
      s.scene.marks = [x];
      s.scene.span = spanFor([truth, rev, only], 3.5);
    } else if (kind === "inverse") {
      var good = P.mul(T.inv, P.mul(S.inv, P.mul(S.m, T.m))),
        sameOrder = P.mul(S.inv, P.mul(T.inv, P.mul(S.m, T.m))),
        keepT = P.mul(T.m, P.mul(S.inv, P.mul(S.m, T.m)));
      s.id = "inverse";
      s.short = "Inverse of a chain";
      s.prompt = "T " + T.does + ". S " + S.does + ". Which sequence undoes T, then S?";
      s.opts = [
        shapeO(cap(T.undo) + ", then " + S.undo, sameOrder, false, P.nearMat(sameOrder, P.I)),
        shapeO(cap(S.undo) + ", then " + T.undo, good, true),
        shapeO(cap(S.undo) + ", then " + T.doIt, keepT, false, P.nearMat(keepT, P.I)),
      ];
      s.why =
        "Undo the last step first: " + S.undo + ", then " + T.undo + ". In matrices, (S" + "\u2218" + "T)<sup>" + MINUS + "1</sup> = T<sup>" + MINUS + "1</sup>S<sup>" + MINUS + "1</sup>, with the inverse of S acting first. Undoing in the original order leaves the F transformed by " + rowsText(sameOrder) + " instead of back where it started.";
      s.rule = rule("Inverse", ["Eigenpair", "Symmetric matrix"], 0);
      s.scene.steps = [stepOf(T, false), stepOf(S, false), stepOf(S, true), stepOf(T, true)].map(function (st, i) { return { m: st.m, rot: st.rot, name: ["T", "S", "undo S", "undo T"][i] }; });
    } else if (kind === "orth") {
      var Q = p.Q,
        Qt = P.transpose(Q),
        Qn = P.neg(Q),
        qa = Math.atan2(Q[1][0], Q[0][0]);
      s.id = "orth";
      s.short = "Inverse of an orthogonal matrix";
      s.prompt = "Q has " + rowsText(Q) + ". Which matrix is Q" + "\u207b\u00b9" + "?";
      s.opts = [matO(Q, Qt), matO(Qt, Qt), matO(Qn, Qt)].map(function (o, i) {
        var M = [Q, Qt, Qn][i];
        o.g = { t: "shape", m: P.mul(M, Q) };
        return o;
      });
      s.why =
        "The columns of Q have length 1 (" + par(Q[0][0]) + "<sup>2</sup> + " + par(Q[1][0]) + "<sup>2</sup> = " + num(Q[0][0] * Q[0][0] + Q[1][0] * Q[1][0]) + ") and meet at a right angle, so Q is orthogonal and Q<sup>" + MINUS + "1</sup> = Q<sup>T</sup>: swap rows and columns. Check: Q Q<sup>T</sup> has first row (" + num(Q[0][0] * Q[0][0] + Q[0][1] * Q[0][1]) + ", " + num(Q[0][0] * Q[1][0] + Q[0][1] * Q[1][1]) + "). Q itself would turn the F twice as far.";
      s.rule = rule("Orthogonal matrix", ["Powers", "Least squares"], 2);
      s.scene.Q = Q;
      s.scene.steps = [{ m: Q, rot: qa, name: "Q" }, { m: Qt, rot: -qa, name: "Q\u1d40" }];
    } else {
      var comp = P.mul(S.m, T.m),
        kd2 = P.kernelDir(comp),
        pair = vec(kd2) + " and " + vec([2 * kd2[0], 2 * kd2[1]]);
      s.id = "collapse";
      s.short = "A map that cannot be undone";
      s.prompt = "T " + T.does + ", so T has " + rowsText(T.m) + ". S " + S.does + ". Can S\u2218T be undone?";
      s.opts = [
        opt("No: inputs such as " + pair + " land on the same output", { t: "note", s: "No" }, P.rank(comp) < 2),
        opt("Yes: S can be undone, so the chain can", { t: "note", s: "Yes, because S can be undone" }, false),
        opt("Yes: its determinant is 0, which is the test for an inverse", { t: "note", s: "Yes, determinant 0" }, false),
      ];
      s.why =
        "T squashes the plane, so inputs such as " + pair + " both go to " + vec(P.apply(comp, kd2)) + ". One output with two inputs cannot be sent back, however well S can be undone: S\u2218T has a non-zero kernel. Its matrix, with " + rowsText(comp) + ", has determinant " + num(P.det(comp)) + ", and an inverse needs a determinant that is not 0.";
      s.rule = rule("Inverse", ["Spectral theorem", "Eigenpair"], 1);
      s.scene.steps = [{ m: T.m, rot: T.rot, name: "T" }, { m: S.m, rot: S.rot, name: "S" }];
      s.scene.marks = [kd2, [2 * kd2[0], 2 * kd2[1]]];
      s.scene.span = 4.5;
    }
    return s;
  }
  function composeFixed() {
    var a = composeSpec("order", { T: TMAP.dx, S: TMAP.qt, x: [1, 1] }),
      b = composeSpec("inverse", { T: TMAP.dx, S: TMAP.qt }),
      c = composeSpec("orth", { Q: [[0.6, -0.8], [0.8, 0.6]] }),
      d = composeSpec("collapse", { T: { m: [[1, 0], [0, 0]], does: "flattens the plane onto the x-axis" }, S: TMAP.qt });
    return [place(a, 2), place(b, 1), place(c, 3), place(d, 1)];
  }
  function composeGen() {
    var kind = pick(["order", "inverse", "orth", "collapse"]),
      Ts = [TMAP.dx, TMAP.dy, TMAP.sh],
      Ss = [TMAP.qt, TMAP.rf, TMAP.sw];
    if (kind === "orth") {
      var tri = pick([[0.6, 0.8], [0.8, 0.6], [0.28, 0.96], [0.96, 0.28]]),
        sg = pick([1, -1]);
      return composeSpec("orth", { Q: [[tri[0], -sg * tri[1]], [sg * tri[1], tri[0]]] });
    }
    if (kind === "collapse") {
      var flat = pick([{ m: [[1, 0], [0, 0]], does: "flattens the plane onto the x-axis" }, { m: [[0, 0], [0, 1]], does: "flattens the plane onto the y-axis" }]);
      return rnd(2) ? composeSpec("collapse", { T: flat, S: pick(Ss) }) : composeSpec("collapse", { T: pick(Ts), S: Object.assign({}, flat) });
    }
    var T = pick(Ts),
      S = pick(Ss);
    if (kind === "inverse") return composeSpec("inverse", { T: T, S: S });
    var x = [pick([-2, -1, 1, 2, 3]), pick([-2, -1, 1, 2, 3])];
    return composeSpec("order", { T: T, S: S, x: x });
  }
  register(compose, { id: "compose", title: "7.3\u20137.4 Composition and inverses", section: sectionOf("compose") }, composeFixed(), composeGen);

  /* ================= 7.5 Eigenvalues and eigenvectors: a sweeping arrow ================= */
  var EIG_PRESETS = {
    a: [[3, 1], [0, 2]],
    b: [[2, 2], [2, -1]],
    c: [[1, 2], [-1, 4]],
    d: [[1, 3], [2, 2]],
    e: [[0, -1], [1, 0]],
  };
  var eigen = bench({
    id: "eigen",
    defaults: function () {
      return { A: copy(EIG_PRESETS.a), v: [1, 1], mode: "free", preset: "a", lines: false };
    },
    visible: function () {
      return ["v"];
    },
    span: function () {
      return 5;
    },
    handles: [pointHandle("v", function (st) { return st.v; }, function (st, p) { if (p[0] || p[1]) st.v = p; }, 0.5, 2.5, function (st) { return "Test arrow v = " + vec(st.v) + "."; })],
    read: function (f, st) {
      var v = presetValue(f, "[data-view]");
      if (v && v !== st.preset && EIG_PRESETS[v]) {
        st.A = copy(EIG_PRESETS[v]);
        st.preset = v;
      }
      var l = f.querySelector("[data-lines]");
      st.lines = !!(l && l.checked);
    },
    write: function (f, st) {
      var sel = f.querySelector("[data-view]");
      if (sel) sel.value = st.preset;
    },
    rows: function (st) {
      var ev = P.eigenvalues(st.A),
        keeps = P.keepsLine(st.A, st.v);
      return [["Test arrow v", vec(st.v)], ["Av", vec(P.apply(st.A, st.v))], ["Same line as v?", keeps ? "yes, Av = " + num(P.factor(st.A, st.v)) + " \u00b7 v" : "no"], ["Eigenvalues", ev ? num(ev[0]) + " and " + num(ev[1]) : "none are real"]];
    },
    caption: function (st) {
      if (!st.locked) return "";
      return st.t === 0 ? "A test arrow will turn through half a circle" : st.t < 1 ? "Watch for the arrow that keeps its line" : "";
    },
    draw: function (g, st) {
      var c = g.c,
        A = st.A,
        ev = P.eigenvalues(A),
        t = st.t,
        v,
        i;
      // the unit circle and its image, so the stretching is visible
      var circ = [],
        img = [];
      for (i = 0; i <= 72; i++) {
        var a = (2 * PI * i) / 72;
        circ.push([Math.cos(a), Math.sin(a)]);
        img.push(P.apply(A, [Math.cos(a), Math.sin(a)]));
      }
      g.poly(circ, { col: c.muted, w: 1.5, dash: [3, 4], open: true });
      g.poly(img, { col: c.blue, w: 1.5, open: true });
      if (st.mode === "fixed") {
        v = st.v;
        var Av = P.apply(A, v);
        g.longLine(v, { col: c.muted, w: 1.2, dash: [4, 4] });
        g.arrow([0, 0], v, { col: c.ink, w: 3 });
        g.arrow([0, 0], [v[0] + (Av[0] - v[0]) * t, v[1] + (Av[1] - v[1]) * t], { col: c.blue, w: 3 });
        g.text("v = " + vec(v), v, { dx: 6, dy: 16, size: 12 });
        if (t > 0.98) g.text("Av = " + num(P.factor(A, v)) + "v", Av, { dy: -14, col: c.blue, weight: 800 });
        return;
      }
      var sweep = st.locked ? t * PI : -1;
      if (ev) {
        ev.forEach(function (lam) {
          var e = P.eigenvector(A, lam),
            ang = ((Math.atan2(e[1], e[0]) % PI) + PI) % PI,
            on = st.locked ? sweep >= ang - 1e-6 : st.lines;
          if (!on) return;
          g.longLine(e, { col: c.act, w: 2.5, dash: [8, 5] });
          if (!st.locked || t > 0.98) g.text("\u03bb = " + num(lam), [e[0] * 3.1, e[1] * 3.1], { dy: -14, col: c.act, weight: 800 });
        });
      }
      if (st.locked) {
        v = [Math.cos(sweep), Math.sin(sweep)];
        if (t >= 1) v = [0, 0];
      } else v = st.v;
      if (v[0] || v[1]) {
        var w = P.apply(A, v),
          stays = P.keepsLine(A, v);
        g.longLine(v, { col: c.muted, w: 1.2, dash: [4, 4] });
        g.arrow([0, 0], v, { col: c.ink, w: 3 });
        g.arrow([0, 0], w, { col: c.blue, w: 3 });
        g.text(stays ? "stays on its line" : "leaves its line", w, { dy: -14, col: stays ? c.act : c.muted, weight: 800 });
      }
      if (st.locked && t >= 1 && !ev) g.text("no arrow keeps its line", [0, -3.4], { size: 14, weight: 800, col: c.act });
    },
    ghostDraw: function () {},
  });
  function eigenSpec(kind, p) {
    var A = p.A,
      s = { ref: "7.5", scene: { kind: kind, A: A, span: 5, mode: "scan" } },
      ev = P.eigenvalues(A);
    if (kind === "which") {
      var good = p.v,
        col2 = col(A, 1),
        diag = [1, 1];
      s.id = "which";
      s.short = "Eigenvector";
      s.prompt = "A has " + rowsText(A) + ". Which vector does A keep on its own line?";
      s.opts = [
        opt(vec(col2), { t: "vec", v: col2 }, P.keepsLine(A, col2)),
        opt(vec(good), { t: "vec", v: good }, P.keepsLine(A, good)),
        opt(vec(diag), { t: "vec", v: diag }, P.keepsLine(A, diag)),
      ];
      var Ag = P.apply(A, good);
      s.why =
        "A" + vec(good) + " = " + vec(Ag) + " = " + num(P.factor(A, good)) + "\u00b7" + vec(good) + ": the image lies on the same line, so " + vec(good) + " is an eigenvector with eigenvalue " + num(P.factor(A, good)) + ". A" + vec(col2) + " = " + vec(P.apply(A, col2)) + " and A" + vec(diag) + " = " + vec(P.apply(A, diag)) + " both leave their lines: being a column of A, or having equal entries, does not matter.";
      s.rule = rule("Eigenpair", ["Orthogonal matrix", "Projection onto a line"], 2);
    } else if (kind === "ratio") {
      var v = p.v,
        Av = P.apply(A, v),
        lam = P.factor(A, v),
        other = ev[0] === lam || P.near(ev[0], lam) ? ev[1] : ev[0];
      s.id = "ratio";
      s.short = "Eigenvalue";
      s.prompt = vec(v) + " is an eigenvector of A, which has " + rowsText(A) + ". What is its eigenvalue?";
      s.opts = [
        opt(num(Av[0]), { t: "scale", v: v, k: Av[0] / v[0] }, P.near(Av[0], lam)),
        opt(num(lam), { t: "scale", v: v, k: lam }, true),
        opt(num(other), { t: "scale", v: v, k: other }, P.near(other, lam)),
      ];
      s.why =
        "A" + vec(v) + " = " + vec(Av) + " = " + num(lam) + "\u00b7" + vec(v) + ", so the eigenvalue is the factor " + num(lam) + ", not a coordinate of the image (" + num(Av[0]) + "). The other eigenvalue, " + num(other) + ", belongs to a different direction.";
      s.rule = rule("Eigenpair", ["Composition", "Powers"], 0);
      s.scene.mode = "fixed";
      s.scene.v = v;
    } else if (kind === "none") {
      s.id = "none";
      s.short = "No real eigenvector";
      s.prompt = "A has " + rowsText(A) + ". How many lines through 0 does A map onto themselves?";
      s.opts = [
        opt("two, the x-axis and the y-axis", { t: "note", s: "two lines" }, false),
        opt("none", { t: "note", s: "none" }, !ev),
        opt("exactly one", { t: "note", s: "exactly one line" }, false),
      ];
      s.why =
        "det(A " + MINUS + " " + V("\u03bb") + "I) = (" + num(A[0][0]) + " " + MINUS + " " + V("\u03bb") + ")<sup>2</sup> + " + num(A[1][0] * A[1][0]) + " is at least " + num(A[1][0] * A[1][0]) + ", so it is never 0 for a real " + V("\u03bb") + ". No real eigenvalue exists, and every arrow is turned off its line. Even the axes are moved off themselves: A(1, 0) = " + vec(P.apply(A, [1, 0])) + ".";
      s.rule = rule("Finding eigenvalues", ["Inverse", "Least squares"], 1);
    } else {
      var tr = P.trace(A),
        dt = P.det(A),
        diag2 = [A[0][0], A[1][1]],
        flip = [-ev[0], -ev[1]];
      s.id = "values";
      s.short = "Eigenvalues from trace and determinant";
      s.prompt = "A has " + rowsText(A) + ". What are its eigenvalues?";
      var label = function (a, b) { return num(a) + " and " + num(b); };
      s.opts = [
        opt(label(diag2[0], diag2[1]), { t: "note", s: label(diag2[0], diag2[1]) }, P.near(Math.max(diag2[0], diag2[1]), ev[0]) && P.near(Math.min(diag2[0], diag2[1]), ev[1])),
        opt(label(ev[0], ev[1]), { t: "note", s: label(ev[0], ev[1]) }, true),
        opt(label(flip[1], flip[0]), { t: "note", s: label(flip[1], flip[0]) }, false),
      ];
      s.why =
        "tr A = " + num(tr) + " and det A = " + num(A[0][0]) + "\u00b7" + par(A[1][1]) + " " + MINUS + " " + par(A[0][1]) + "\u00b7" + par(A[1][0]) + " = " + num(dt) + ", so " + V("\u03bb") + "<sup>2</sup> " + MINUS + " " + par(tr) + V("\u03bb") + " + " + par(dt) + " = 0 gives " + V("\u03bb") + " = " + num(ev[0]) + " or " + num(ev[1]) + ". Reading the diagonal (" + num(diag2[0]) + " and " + num(diag2[1]) + ") works only for a triangular matrix.";
      s.rule = rule("Finding eigenvalues", ["Symmetric matrix", "Composition"], 0);
    }
    return s;
  }
  // A with whole-number eigenvalues and eigenvectors, found by trying small matrices
  function intEigen() {
    for (var n = 0; n < 400; n++) {
      var A = [[rnd(7) - 2, rnd(7) - 3], [rnd(7) - 3, rnd(7) - 2]],
        ev = P.eigenvalues(A);
      if (!ev || P.isZero(A) || Math.abs(ev[0] - ev[1]) < 1e-9 || !P.near(ev[0], Math.round(ev[0])) || !P.near(ev[1], Math.round(ev[1]))) continue;
      if (A[0][1] === 0 || A[1][0] === 0) continue;
      return { A: A, ev: ev };
    }
    return { A: [[1, 3], [2, 2]], ev: [4, -1] };
  }
  function eigenFixed() {
    var a = eigenSpec("which", { A: [[3, 1], [0, 2]], v: [1, 0] }),
      b = eigenSpec("ratio", { A: [[1, 2], [-1, 4]], v: [2, 1] }),
      c = eigenSpec("none", { A: [[2, -1], [1, 2]] }),
      d = eigenSpec("values", { A: [[1, 3], [2, 2]] });
    return [place(a, 3), place(b, 2), place(c, 2), place(d, 3)];
  }
  function eigenGen() {
    var kind = pick(["which", "ratio", "none", "values"]);
    if (kind === "none") {
      var a = pick([1, 2, 3, -1, -2]),
        b = pick([1, 2, 3, -1, -2]);
      return eigenSpec("none", { A: [[a, -b], [b, a]] });
    }
    var z = intEigen(),
      A = z.A;
    if (kind === "values") return eigenSpec("values", { A: A });
    var lam = pick(z.ev),
      e = P.eigenvectorInt(A, lam);
    if (kind === "ratio") {
      if (Math.abs(e[0]) < 2 || Math.abs(e[0]) > 4 || Math.abs(e[1]) > 4) return null;
      return eigenSpec("ratio", { A: A, v: e });
    }
    var cands = [col(A, 1), [1, 1]];
    if (cands.some(function (q) { return P.keepsLine(A, q); })) return null;
    return eigenSpec("which", { A: A, v: e });
  }
  register(eigen, { id: "eigen", title: "7.5 Eigenvalues and eigenvectors", section: sectionOf("eigen") }, eigenFixed(), eigenGen);

  /* ================= 7.7 Symmetric matrices: a circle turns into an ellipse ================= */
  var SYM_PRESETS = {
    a: [[5, 2], [2, 2]],
    b: [[2, 2], [2, -1]],
    c: [[1, 3], [3, 1]],
    d: [[1, 2], [0, 3]],
  };
  var symmetric = bench({
    id: "symmetric",
    defaults: function () {
      return { A: copy(SYM_PRESETS.a), sym: true, preset: "a" };
    },
    visible: function () {
      return ["c1", "c2"];
    },
    span: function () {
      return 6;
    },
    handles: [
      pointHandle("c1", function (st) { return col(st.A, 0); }, function (st, p) { st.A[0][0] = p[0]; st.A[1][0] = p[1]; if (st.sym) st.A[0][1] = p[1]; st.preset = "custom"; }, 1, 4, function (st) { return "Column 1 of A, where " + E1 + " lands: " + vec(col(st.A, 0)) + "."; }),
      pointHandle("c2", function (st) { return col(st.A, 1); }, function (st, p) { st.A[0][1] = p[0]; st.A[1][1] = p[1]; if (st.sym) st.A[1][0] = p[0]; st.preset = "custom"; }, 1, 4, function (st) { return "Column 2 of A, where " + E2 + " lands: " + vec(col(st.A, 1)) + "."; }),
    ],
    read: function (f, st) {
      var v = presetValue(f, "[data-view]"),
        sy = f.querySelector("[data-sym]");
      if (v && v !== "custom" && v !== st.preset && SYM_PRESETS[v]) {
        st.A = copy(SYM_PRESETS[v]);
        st.preset = v;
      }
      st.sym = !!(sy && sy.checked);
      if (st.sym && !P.isSymmetric(st.A)) {
        st.A[1][0] = st.A[0][1];
        st.preset = "custom";
      }
    },
    write: function (f, st) {
      st.preset = presetOf(SYM_PRESETS, st.A);
      var sel = f.querySelector("[data-view]"),
        sy = f.querySelector("[data-sym]");
      if (sel) sel.value = st.preset;
      if (sy) sy.checked = !!st.sym;
    },
    rows: function (st) {
      var ev = P.eigenvalues(st.A),
        out = [["Matrix A", rowsText(st.A)], ["Symmetric?", P.isSymmetric(st.A) ? "yes, A\u1d40 = A" : "no"]];
      if (!ev) return out.concat([["Eigenvalues", "none are real"]]);
      var e1 = P.eigenvector(st.A, ev[0]),
        e2 = P.eigenvector(st.A, ev[1]),
        ang = Math.acos(clamp(Math.abs(P.dot(e1, e2)), 0, 1)) * 180/PI;
      return out.concat([["Eigenvalues", num(ev[0]) + " and " + num(ev[1])], ["Angle between eigenvectors", num(ang) + "\u00b0"], ["Positive definite?", P.isSymmetric(st.A) ? (ev[1] > 0 ? "yes" : "no") : "only defined for symmetric A"]]);
    },
    caption: function (st) {
      return st.locked ? (st.t === 0 ? "The unit circle, before the map" : st.t < 1 ? "The circle becomes an ellipse" : "") : "";
    },
    draw: function (g, st) {
      var c = g.c,
        A = st.A,
        t = st.t,
        ev = P.eigenvalues(A),
        pts = [],
        i;
      for (i = 0; i < 90; i++) {
        var a = (2 * PI * i) / 90,
          p = [Math.cos(a), Math.sin(a)];
        pts.push(lerp(p, P.apply(A, p), t));
      }
      g.poly(pts, { fill: c.course, col: c.blue, w: 3 });
      var ring = [];
      for (i = 0; i < 90; i++) ring.push([Math.cos((2 * PI * i) / 90), Math.sin((2 * PI * i) / 90)]);
      g.poly(ring, { col: c.muted, w: 1.5, dash: [3, 4] });
      if (st.probe) {
        var xp = st.probe,
          q = lerp(xp, P.apply(A, xp), t);
        g.arrow([0, 0], xp, { col: c.ink, w: 2.5 });
        g.arrow([0, 0], q, { col: c.blue, w: 2.5 });
        g.text("x = " + vec(xp), xp, { dx: 8, dy: 16, size: 11 });
        if (t > 0.98) g.text("x\u00b7Ax = " + num(P.quadratic(A, xp)), q, { dy: -14, col: c.blue, weight: 800 });
      }
      if (!ev) return;
      var es = ev.map(function (lam) { return P.eigenvector(A, lam); }),
        perp = Math.abs(P.dot(es[0], es[1])) < 1e-7;
      es.forEach(function (e, k) {
        g.longLine(e, { col: c.act, w: 1.5, dash: [8, 5], alpha: 0.8 });
        if (t > 0.3) {
          var tip = [e[0] * ev[k] * Math.min(1, (t - 0.3)/0.7), e[1] * ev[k] * Math.min(1, (t - 0.3)/0.7)];
          g.arrow([0, 0], tip, { col: c.act, w: 3 });
        }
        if (t > 0.98) g.text("\u03bb = " + num(ev[k]), [e[0] * ev[k], e[1] * ev[k]], { dx: e[0] * ev[k] >= 0 ? 4 : -4, dy: -16, col: c.act, weight: 800 });
      });
      if (t > 0.98) {
        var a0 = Math.atan2(es[0][1], es[0][0]),
          d = P.dot(es[0], es[1]),
          sgn = es[0][0] * es[1][1] - es[0][1] * es[1][0] >= 0 ? 1 : -1,
          a1 = a0 + sgn * Math.acos(clamp(d, -1, 1));
        if (perp) g.square([0, 0], es[0], [-sgn * es[0][1], sgn * es[0][0]], 12);
        else {
          g.arc(0.6, a0, a1, { col: c.ink, w: 2 });
          g.text(num(Math.acos(clamp(Math.abs(d), 0, 1)) * 180/PI) + "\u00b0", [Math.cos((a0 + a1)/2) * 1, Math.sin((a0 + a1)/2) * 1], { dx: 14, size: 12, weight: 800 });
        }
      }
    },
    ghostDraw: function (g, st, gh, col) {
      if (gh.t !== "mat") return;
      var pts = [],
        i;
      for (i = 0; i < 90; i++) pts.push(P.apply(gh.m, [Math.cos((2 * PI * i) / 90), Math.sin((2 * PI * i) / 90)]));
      g.poly(pts, { col: col, dash: [6, 4], w: 2.5 });
      g.text("your guess", P.apply(gh.m, [0.7, 0.7]), { size: 11, col: col, dy: -4 });
    },
  });
  function symSpec(kind, p) {
    var A = p.A || [[(p.l[0] + 4 * p.l[1]) / 5, (2 * p.l[0] - 2 * p.l[1]) / 5], [(2 * p.l[0] - 2 * p.l[1]) / 5, (4 * p.l[0] + p.l[1]) / 5]],
      s = { ref: "7.7", scene: { kind: kind, A: A, span: 6 } },
      ev = P.eigenvalues(A);
    if (kind === "axis") {
      if (P.near(Math.abs(ev[0]), Math.abs(ev[1]), 1e-9)) return null;
      var big = Math.abs(ev[0]) > Math.abs(ev[1]) ? 0 : 1,
        e = P.eigenvectorInt(A, ev[big]),
        small = P.eigenvectorInt(A, ev[1 - big]),
        axisDir = [1, 0],
        most = Math.max(Math.abs(ev[0]), Math.abs(ev[1]));
      s.id = "axis";
      s.short = "Largest stretch";
      s.prompt = "A has " + rowsText(A) + ". Along which direction does A stretch the most?";
      var dirO = function (v, label) { return opt("Along " + (label || vec(v)), { t: "line", u: v }, P.keepsLine(A, v) && P.near(Math.abs(P.factor(A, v)), most, 1e-9)); };
      s.opts = [dirO(axisDir, "(1, 0), the x-axis"), dirO(e), dirO(small)];
      s.why =
        "tr A = " + num(P.trace(A)) + " and det A = " + num(P.det(A)) + ", so " + V("\u03bb") + " = " + num(ev[0]) + " or " + num(ev[1]) + ". For " + V("\u03bb") + " = " + num(ev[big]) + " the direction is " + vec(e) + ": A" + vec(e) + " = " + vec(P.apply(A, e)) + ". The ellipse's long axis lies along the eigenvector with the larger |" + V("\u03bb") + "|, and the two axes are perpendicular. The x-axis is stretched only to " + num(Math.hypot(A[0][0], A[1][0])) + " per unit.";
      s.rule = rule("Spectral theorem", ["Composition", "Projection onto a line"], 2);
      s.scene.big = e;
    } else if (kind === "angle") {
      var e1 = [1, 0],
        e2 = P.eigenvectorInt(A, A[1][1]);
      var cosv = P.dot(e1, e2) / Math.hypot(e2[0], e2[1]),
        theta = Math.acos(cosv) * 180/PI;
      s.id = "angle";
      s.short = "Eigenvectors of a non-symmetric matrix";
      s.prompt = "A has " + rowsText(A) + ", so A is not symmetric, and its eigenvectors are " + vec(e1) + " and " + vec(e2) + ". What angle do these two vectors make?";
      var angO = function (d) { return opt(num(d) + "\u00b0", { t: "note", s: num(d) + "\u00b0" }, P.near(d, theta, 1e-6)); };
      s.opts = [angO(90), angO(theta), angO(180 - theta)];
      s.why =
        "A" + vec(e1) + " = " + vec(P.apply(A, e1)) + " and A" + vec(e2) + " = " + vec(P.apply(A, e2)) + ", so both are eigenvectors, but " + vec(e1) + " \u00b7 " + vec(e2) + " = " + num(P.dot(e1, e2)) + " is not 0: the angle has cosine " + FR(num(P.dot(e1, e2)), "\u221a" + num(P.dot(e2, e2))) + ", which is " + num(theta) + "\u00b0. Perpendicular eigenvectors need A<sup>T</sup> = A, and here the entry " + num(A[0][1]) + " above the diagonal differs from the " + num(A[1][0]) + " below it.";
      s.rule = rule("Spectral theorem", ["Powers", "Least squares"], 0);
      s.scene.e = [e1, e2];
      s.scene.theta = theta;
    } else if (kind === "qdqt") {
      var l1 = p.l[0],
        l2 = p.l[1],
        // u = (1, 2)/√5 and w = (−2, 1)/√5: A = l1 uu^T + l2 ww^T, whole numbers when l1 and l2 differ by a multiple of 5
        mix = function (a, b) { return [[(a + 4 * b) / 5, (2 * a - 2 * b) / 5], [(2 * a - 2 * b) / 5, (4 * a + b) / 5]]; },
        truth = mix(l1, l2),
        unscaled = [[5 * truth[0][0], 5 * truth[0][1]], [5 * truth[1][0], 5 * truth[1][1]]],
        swapped = mix(l2, l1);
      s.id = "qdqt";
      s.short = "Orthogonal diagonalisation";
      s.prompt = "The columns of Q are (1, 2) and (" + MINUS + "2, 1), each divided by \u221a5, and D has diagonal entries " + num(l1) + " and " + num(l2) + ". What is A = QDQ\u1d40?";
      s.opts = [matO(unscaled, truth), matO(swapped, truth), matO(truth, truth)];
      s.why =
        "A = " + num(l1) + "\u00b7uu<sup>T</sup> + " + num(l2) + "\u00b7ww<sup>T</sup> with unit vectors u = (1, 2)/\u221a5 and w = (" + MINUS + "2, 1)/\u221a5. Here uu<sup>T</sup> has rows (0.2, 0.4) and (0.4, 0.8), and ww<sup>T</sup> has rows (0.8, " + MINUS + "0.4) and (" + MINUS + "0.4, 0.2), so A has " + rowsText(truth) + ". Skipping the division by \u221a5 multiplies every term by 5 and gives " + rowsText(unscaled) + "; putting " + num(l1) + " on the other column gives " + rowsText(swapped) + ".";
      s.rule = rule("Spectral theorem", ["Inverse", "Projection onto a line"], 1);
      s.scene.l = [l1, l2];
      s.scene.A = truth;
    } else {
      var q = p.x,
        form = P.quadratic(A, q);
      s.id = "definite";
      s.short = "Positive definite";
      s.prompt = "A has " + rowsText(A) + ". Is q(x) = x\u1d40Ax positive for every non-zero x?";
      s.opts = [
        opt("Yes: A is symmetric", { t: "note", s: "Yes, symmetric" }, false),
        opt("No: q" + vec(q) + " = " + num(form), { t: "note", s: "No, q" + vec(q) + " = " + num(form) }, form <= 0 && ev[1] <= 0),
        opt("Yes: " + (A[0][1] > 0 ? "every entry is positive" : "the diagonal entries are positive"), { t: "note", s: "Yes, the entries are positive" }, ev[1] > 0),
      ];
      s.why =
        "tr A = " + num(P.trace(A)) + " and det A = " + num(P.det(A)) + ", so the eigenvalues are " + num(ev[0]) + " and " + num(ev[1]) + ". A negative eigenvalue means some direction has q < 0: x = " + vec(q) + " gives Ax = " + vec(P.apply(A, q)) + " and q = " + num(form) + ". Positive entries do not make a matrix positive definite, and symmetry only guarantees real eigenvalues.";
      s.rule = rule("Definite matrices", ["Composition", "Least squares"], 1);
      s.scene.probe = q;
      s.scene.x = q;
    }
    return s;
  }
  function symFixed() {
    var a = symSpec("axis", { A: [[5, 2], [2, 2]] }),
      b = symSpec("angle", { A: [[1, 2], [0, 3]] }),
      c = symSpec("qdqt", { l: [7, 2] }),
      d = symSpec("definite", { A: [[1, 3], [3, 1]], x: [1, -1] });
    return [place(a, 3), place(b, 2), place(c, 1), place(d, 2)];
  }
  function symGen() {
    var kind = pick(["axis", "angle", "qdqt", "definite"]);
    if (kind === "axis") {
      if (rnd(2)) {
        var l2 = pick([-1, 0, 1, 2, 3]),
          A = [[l2 + 4, 2], [2, l2 + 1]];
        if (Math.abs(l2 + 5) === Math.abs(l2)) return null;
        return symSpec("axis", { A: A });
      }
      var m = pick([1, 2, 3, 4]),
        n = pick([-3, -2, -1, 1, 2, 3]);
      return m * n === 0 ? null : symSpec("axis", { A: [[m, n], [n, m]] });
    }
    if (kind === "angle") {
      var a = pick([1, 2, 3, -1]),
        dd = pick([a + 1, a + 2, a + 3]),
        b = (dd - a) * pick([1, -1]);
      return symSpec("angle", { A: [[a, b], [0, dd]] });
    }
    if (kind === "qdqt") {
      var x = pick([-2, -1, 1, 2, 3, 4]);
      return symSpec("qdqt", { l: rnd(2) ? [x + 5, x] : [x, x + 5] });
    }
    var m2 = pick([1, 2, 3]),
      n2 = m2 + pick([1, 2, 3]);
    return rnd(2) ? symSpec("definite", { A: [[m2, n2], [n2, m2]], x: [1, -1] }) : symSpec("definite", { A: [[m2, -n2], [-n2, m2]], x: [1, 1] });
  }
  register(symmetric, { id: "symmetric", title: "7.7 Symmetric matrices", section: sectionOf("symmetric") }, symFixed(), symGen);

  /* ================= 7.7 Coupled springs: a release from rest ================= */
  var SPRING_SHIFT = 0.03,
    SPRING_SCALE = 55,
    SPRING_HEIGHT = 3,
    SPRING_CENTRES = [-2.8, 2.8],
    SPRING_FIELDS = ["m", "k₁", "k₂", "k₃"],
    SPRING_STEP = 0.125;

  function springScene(m, k, x) {
    var st = { m: m, k: k, system: P.springModes(m, k), shape: "free", time: 0 };
    startSprings(st, x);
    return st;
  }
  function startSprings(st, x) {
    st.x = x;
    st.motion = P.springMotion(st.system.modes, x);
    st.time = 0;
    st.playing = null;
  }
  function springTime(st, progress) {
    return 0.875 * st.system.modes[0].period * progress;
  }
  function springShifts(x) {
    return vec(x.map(function (n) { return 100 * n; }));
  }
  function omegaText(omega) {
    return (P.near(omega, Math.round(omega)) ? "" : "≈ ") + num(omega);
  }
  function springHandle(i) {
    return {
      name: "body" + i,
      horizontal: true,
      step: SPRING_SCALE * 0.0025,
      get: function (st) {
        return [SPRING_CENTRES[i] + SPRING_SCALE * st.motion.position(springTime(st, st.time))[i], SPRING_HEIGHT];
      },
      set: function (st, p) {
        var x = st.motion.position(springTime(st, st.time)).map(function (n) { return clamp(n, -SPRING_SHIFT, SPRING_SHIFT); });
        x[i] = clamp(snap((p[0] - SPRING_CENTRES[i]) / SPRING_SCALE, 0.0025), -SPRING_SHIFT, SPRING_SHIFT);
        st.shape = "free";
        startSprings(st, x);
      },
      label: function (st) {
        return "Body " + (i + 1) + ", shift " + num(100 * st.motion.position(springTime(st, st.time))[i]) + " cm.";
      },
    };
  }
  function springField(f, key) {
    return f.querySelector('[data-own="' + key + '"]');
  }
  function writeSpringTime(f, st) {
    var time = f.querySelector("[data-spring-time]"),
      text = num(springTime(st, st.time)) + " s";
    time.value = st.time;
    time.setAttribute("aria-valuetext", text);
    f.querySelector("[data-spring-seconds]").textContent = text;
    f.querySelector("[data-spring-play]").textContent = st.playing ? "Pause" : "Play";
  }
  function coil(g, a, b) {
    var y = SPRING_HEIGHT, points = [[a, y], [a + 0.15 * (b - a), y]];
    for (var i = 0; i < 8; i++) {
      points.push([a + (0.2 + i * 0.6 / 7) * (b - a), y + (i % 2 ? -0.24 : 0.24)]);
    }
    points.push([b - 0.15 * (b - a), y], [b, y]);
    g.poly(points, { col: g.c.ink, open: true });
  }
  function springBody(g, x, y, style) {
    g.poly([[x - 0.58, y - 0.48], [x + 0.58, y - 0.48], [x + 0.58, y + 0.48], [x - 0.58, y + 0.48]], style);
  }
  var springs = bench({
    id: "springs",
    plane: false,
    defaults: function () { return springScene(2, [9, 6, 4], [0.025, -0.0075]); },
    visible: function () { return ["body0", "body1"]; },
    span: function () { return 7; },
    handles: [springHandle(0), springHandle(1)],
    read: function (f, st, target) {
      if (!target) return;
      if (target.matches("[data-spring-time]")) {
        st.playing = null;
        st.time = Number(target.value);
        return;
      }
      if (target.matches("[data-spring-shape]")) {
        st.shape = target.value;
      } else {
        var fields = SPRING_FIELDS.map(function (key) { return springField(f, key); }),
          invalid = fields.find(function (field) { return !field.validity.valid; });
        fields.forEach(function (field) { field.setAttribute("aria-invalid", String(!field.validity.valid)); });
        f.querySelector("[data-own-msg]").textContent = invalid
          ? "Enter " + invalid.dataset.own + " between " + invalid.min + " and " + invalid.max + "."
          : "";
        if (invalid) return;
        var values = fields.map(function (field) { return Number(field.value); });
        st.m = values[0];
        st.k = values.slice(1);
        st.system = P.springModes(st.m, st.k);
      }
      var mode = st.system.modes[st.shape === "slow" ? 0 : 1];
      startSprings(st, st.shape === "free" ? st.x : P.springRelease(mode, SPRING_SHIFT));
    },
    write: function (f, st) {
      if (!st.inputsReady) {
        var values = [st.m].concat(st.k);
        SPRING_FIELDS.forEach(function (key, i) {
          var input = springField(f, key);
          input.value = values[i];
          input.removeAttribute("aria-invalid");
        });
        f.querySelector("[data-own-msg]").textContent = "";
        st.inputsReady = true;
      }
      var shape = f.querySelector("[data-spring-shape]");
      if (shape.value !== st.shape) shape.value = st.shape;
      writeSpringTime(f, st);
    },
    rows: function (st) {
      if (st.locked) return [];
      var x = st.motion.position(springTime(st, st.time));
      return [
        ["Release shifts", springShifts(st.x) + " cm"],
        ["Current shifts", springShifts(x) + " cm"],
        ["Middle spring change", num(100 * P.springExtension(x)) + " cm"],
        ["Slower ω", omegaText(st.system.modes[0].omega) + " rad/s"],
        ["Faster ω", omegaText(st.system.modes[1].omega) + " rad/s"],
      ];
    },
    draw: function (g, st) {
      var c = g.c,
        progress = st.locked ? st.t : st.time,
        t = springTime(st, progress),
        x = progress === 0 && st.pickRelease ? [0, 0] : st.motion.position(t),
        centres = SPRING_CENTRES.map(function (p, i) { return p + SPRING_SCALE * x[i]; }),
        wall = 6.35;
      g.text(st.result && progress === 1 ? "Result: " + st.result : "Two bodies on springs", [-6, 6.05], { align: "left", size: 14, weight: 800 });
      g.line([-wall, 2.45], [-wall, 3.55], { w: 3 });
      g.line([wall, 2.45], [wall, 3.55], { w: 3 });
      coil(g, -wall, centres[0] - 0.58);
      coil(g, centres[0] + 0.58, centres[1] - 0.58);
      if (st.k[2] > 0) coil(g, centres[1] + 0.58, wall);
      st.k.forEach(function (k, i) {
        g.text(SPRING_FIELDS[i + 1] + " = " + num(k) + " N/m", [4.6 * (i - 1), 4.35], { size: 14 });
      });
      centres.forEach(function (pos, i) {
        springBody(g, pos, SPRING_HEIGHT, { col: c.blue, fill: c.course, fillAlpha: 0.25 });
        g.text(String(i + 1), [pos, SPRING_HEIGHT], { size: 12, weight: 800 });
        g.line([SPRING_CENTRES[i], 2.38], [SPRING_CENTRES[i], 2.02], { col: c.muted, dash: [3, 3] });
      });

      // The trail is in displacement space. A pure mode retraces one line through zero.
      var traceY = -2.45, traceScale = 66, tick = 2, tickPos = traceScale * tick / 100, trail = [];
      g.line([-6.3, 1.18], [6.3, 1.18], { col: c.line, w: 1 });
      g.text("Displacement trace (cm)", [-6, 0.55], { align: "left", size: 14, weight: 800 });
      if (st.locked) g.text("t = " + num(t) + " s", [6, 0.55], { align: "right", col: c.muted, size: 13 });
      g.arrow([-3.2, traceY], [3.2, traceY], { col: c.muted, w: 1 });
      g.arrow([0, traceY - 2.3], [0, traceY + 2.3], { col: c.muted, w: 1 });
      g.text("x₁", [3.6, traceY], { col: c.muted, size: 14 });
      g.text("x₂", [0.52, traceY + 2.3], { col: c.muted, size: 14 });
      g.line([tickPos, traceY - 0.14], [tickPos, traceY + 0.14], { col: c.muted, w: 1 });
      g.line([-0.14, traceY + tickPos], [0.14, traceY + tickPos], { col: c.muted, w: 1 });
      if (progress > 0) {
        for (var i = 0; i <= 80; i++) {
          var p = st.motion.position(t * i / 80);
          trail.push([traceScale * p[0], traceY + traceScale * p[1]]);
        }
        g.poly(trail, { col: c.blue, open: true, w: 2.5 });
      }
      g.dot([traceScale * x[0], traceY + traceScale * x[1]], { col: c.blue, r: 4 });
      g.text(String(tick), [tickPos, traceY], { dy: 18, col: c.muted, size: 13 });
      g.text(String(tick), [0, traceY + tickPos], { dx: -13, col: c.muted, size: 13 });
    },
    ghostDraw: function (g, st, guess, colour) {
      g.text("Your guess: " + guess.label, [-6, -5.7], { align: "left", col: colour, weight: 800 });
      if (guess.release) guess.release.forEach(function (x, i) {
        springBody(g, SPRING_CENTRES[i] + SPRING_SCALE * x, 1.68, { col: colour, dash: [4, 3], w: 1.5 });
      });
    },
  });
  var springForm = sectionOf("springs").querySelector("form"),
    springPlay = springForm.querySelector("[data-spring-play]");
  if (window.MutationObserver) new MutationObserver(springs.paint).observe(document.documentElement, { attributeFilter: ["data-theme"] });
  if (window.matchMedia) window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", springs.paint);
  springForm.querySelector("[data-spring-animation]").hidden = Lab.reduce;
  springForm.querySelectorAll("[data-spring-step]").forEach(function (button) {
    button.addEventListener("click", function () {
      var st = springs.st;
      st.playing = null;
      st.time = clamp(st.time + Number(button.dataset.springStep) * SPRING_STEP, 0, 1);
      writeSpringTime(springForm, st);
      springs.paint();
    });
  });
  springPlay.addEventListener("click", function () {
    var st = springs.st;
    if (st.playing) {
      st.playing = null;
      writeSpringTime(springForm, st);
      return;
    }
    var run = {}, from = st.time === 1 ? 0 : st.time;
    st.playing = run;
    writeSpringTime(springForm, st);
    Lab.tween(1700, function (p) {
      if (springs.st !== st || st.playing !== run) return;
      st.time = from + (1 - from) * p;
      if (p === 1) st.playing = null;
      writeSpringTime(springForm, st);
      springs.paint();
    });
  });

  function springOption(label, correct, release) {
    return opt(label, { t: "spring", label: label, release: release }, correct);
  }
  function springSpec(kind, m, k, x) {
    var st = springScene(m, k, x),
      modes = st.system.modes,
      s = { id: kind, ref: "7.7", scene: st },
      setup = "Both bodies start from rest. Each has mass m = " + num(m) + " kg. The spring stiffnesses (k₁, k₂, k₃) are " +
        "(" + k.map(num).join(", ") + ") N/m. ",
      release = "The release shifts (x₁, x₂) are " + springShifts(x) + " cm. ",
      otherRules = ["Matrix of a map", "Inverse"];
    if (kind === "middle") {
      var extension = P.springExtension(x),
        stays = P.near(extension, 0) && P.near(k[0], k[2]);
      s.short = "The middle spring";
      s.prompt = setup + release + "What happens to the middle spring?";
      s.opts = [
        springOption("Keeps its rest length", stays),
        springOption("Stretches and squashes", !stays),
      ];
      s.why = stays
        ? "By Coupled springs (1) and (2), equal wall springs exert the same force at equal shifts. " +
          "Both shifts start at " + num(100 * x[0]) + " cm, so they stay equal. The middle spring changes length by " +
          V("x") + "<sub>2</sub> − " + V("x") + "<sub>1</sub>, which stays at " + num(100 * extension) + " cm."
        : "By Coupled springs (1) and (2), opposite shifts stay opposite when the wall springs match. " +
          "The middle spring starts " + num(100 * Math.abs(extension)) + " cm " + (extension > 0 ? "longer" : "shorter") +
          " than its rest length. It switches between stretch and squash as the bodies pass their rest positions.";
      s.rule = rule("Coupled springs", otherRules, 1);
    } else if (kind === "frequency") {
      var lambda = P.factor(st.system.K, x),
        omega = Math.sqrt(lambda);
      s.short = "Frequency is a square root";
      s.prompt = setup + release + "What is the natural angular frequency ω?";
      var frequencies = [lambda, omega, Math.sqrt(k[0] / m)];
      s.opts = frequencies.map(function (w) {
        return springOption(omegaText(w) + " rad/s", P.near(w, omega));
      });
      s.why = "By Coupled springs (4), the eigenvalue for this shape is " + V("ω") + "². " +
        "Here " + V("K") + " multiplies the release vector by " + num(lambda) + ", so the square root gives " +
        omegaText(omega) + " rad/s.";
      s.rule = rule("Coupled springs", otherRules, 2);
    } else if (kind === "shape") {
      var shape = P.springRelease(modes[0], SPRING_SHIFT),
        starts = [[SPRING_SHIFT, SPRING_SHIFT], shape, [shape[0], -shape[1]]];
      startSprings(st, shape);
      st.pickRelease = true;
      s.short = "A shape that stays fixed";
      s.prompt = setup + "Which release shifts (x₁, x₂), in cm, keep their shape as the bodies move?";
      s.opts = starts.map(function (v) {
        return springOption(springShifts(v), P.keepsLine(st.system.K, v), v);
      });
      s.why = "Coupled springs (4) keeps the shape fixed if the release is along an eigenvector of " + V("K") + ". " +
        "For " + springShifts(shape) + " cm, " + V("K") + " scales both shifts by " + num(modes[0].lambda) +
        ". Equal shifts would change shape because the wall springs pull with different strengths.";
      s.rule = rule("Coupled springs", otherRules, 0);
    } else {
      var active = st.motion.parts.map(function (p) { return !P.nearVec(p, [0, 0]); }),
        slow = omegaText(modes[0].omega), fast = omegaText(modes[1].omega);
      s.short = "Two modes in one release";
      s.prompt = setup + release + "Which natural angular frequencies make up the motion?";
      s.opts = [
        springOption("Only " + slow + " rad/s", active[0] && !active[1]),
        springOption("Only " + fast + " rad/s", !active[0] && active[1]),
        springOption(slow + " and " + fast + " rad/s", active[0] && active[1]),
      ];
      s.why = "By Coupled springs (4), each shape moves at the square root of its eigenvalue. " +
        "This release uses both shapes, so both " + slow + " and " + fast + " rad/s appear. " +
        "Body 2 starts at " + num(100 * x[1]) + " cm, but the middle spring " +
        (P.springExtension(x) < 0 ? "pushes" : "pulls") + " it as soon as you let go.";
      s.rule = rule("Coupled springs", otherRules, 1);
    }
    st.result = s.opts.find(function (o) { return o.ok; }).t;
    return s;
  }
  function springFixed() {
    return [
      place(springSpec("middle", 2, [6, 4, 6], [0.02, 0.02]), 2),
      place(springSpec("frequency", 1, [10, 13, 10], [0.02, -0.02]), 3),
      place(springSpec("shape", 2, [9, 6, 4], [0, 0]), 1),
      place(springSpec("mixed", 1, [25, 16, 1], [0.03, 0]), 2),
    ];
  }
  function springGen() {
    var kind = pick(["middle", "frequency", "shape", "mixed"]),
      m = pick([1, 2, 4]),
      wall = pick([3, 5, 6, 8, 12]) * m,
      link = pick([2, 4, 5, 7, 9]),
      shift = pick([-0.03, -0.02, 0.01, 0.03]);
    if (kind === "middle" || kind === "frequency") {
      return springSpec(kind, m, [wall, link, wall], [shift, kind === "middle" && rnd(2) ? shift : -shift]);
    }
    // Choose the wall stiffnesses so the slow shape has the whole-number ratio u : v.
    var uv = pick([[1, 2], [2, 1], [2, 3], [3, 2]]),
      u = uv[0], v = uv[1];
    wall += link * Math.max(u, v) * Math.abs(v - u);
    return springSpec(kind, m, [wall + link * v * (v - u), link * u * v, wall - link * u * (v - u)], [shift, 0]);
  }
  register(springs, { id: "springs", title: "7.7 Coupled springs", section: sectionOf("springs") }, springFixed(), springGen);

  /* ================= 7.8 Projection and least squares: the foot of the perpendicular ================= */
  var least = bench({
    id: "least",
    defaults: function () {
      return { mode: "proj", u: [2, 1], b: [1, 3], pts: [[1, 2], [2, 3], [3, 7]], span: 0 };
    },
    visible: function (st) {
      return st.mode === "proj" ? ["b", "u"] : ["y1", "y2", "y3"];
    },
    span: function (st) {
      return st.mode === "proj" ? 5 : 8.5;
    },
    handles: [
      pointHandle("b", function (st) { return st.b; }, function (st, p) { st.b = p; }, 0.5, 4, function (st) { return "Target b = " + vec(st.b) + "."; }),
      pointHandle("u", function (st) { return st.u; }, function (st, p) { if (p[0] || p[1]) st.u = p; }, 1, 3, function (st) { return "Direction of the line u = " + vec(st.u) + "."; }),
    ].concat(
      [0, 1, 2].map(function (k) {
        return {
          name: "y" + (k + 1),
          step: 0.5,
          get: function (st) { return st.pts[k]; },
          set: function (st, p) { st.pts[k] = [st.pts[k][0], clamp(snap(p[1], 0.5), -6, 7)]; },
          label: function (st) { return "Data point at x = " + st.pts[k][0] + ", height " + num(st.pts[k][1]) + "."; },
        };
      })
    ),
    read: function (f, st) {
      var v = presetValue(f, "[data-view]");
      if (v) st.mode = v;
      st.span = 0;
    },
    write: function (f, st) {
      var sel = f.querySelector("[data-view]");
      if (sel) sel.value = st.mode;
    },
    rows: function (st) {
      if (st.mode === "proj") {
        var p = P.project(st.b, st.u),
          r = P.residual(st.b, st.u);
        return [["Target b, line direction u", vec(st.b) + ", " + vec(st.u)], ["Nearest point p", vec(p)], ["Gap r = b " + MINUS + " p", vec(r)], ["r \u00b7 u", num(P.dot(r, st.u))]];
      }
      var L = P.fitLine(st.pts),
        rs = st.pts.map(function (q) { return q[1] - P.onLine(L, q); });
      return [["Best line", P.lineText(L)], ["Gaps r", "(" + rs.map(num).join(", ") + ")"], ["Sum of gaps", num(rs.reduce(function (a, b) { return a + b; }, 0))], ["Sum of squared gaps", num(rs.reduce(function (a, b) { return a + b * b; }, 0))]];
    },
    caption: function (st) {
      return st.locked ? (st.t === 0 ? "A point slides along the line" : st.t < 1 ? "Looking for the nearest point" : "") : "";
    },
    draw: function (g, st) {
      var c = g.c,
        t = st.t,
        xmax = 12;
      if (st.mode === "proj") {
        var u = st.u,
          n = P.normalise(u),
          b = st.b,
          p = P.project(b, u),
          r = P.residual(b, u),
          q = [p[0] + (1 - t) * 3 * n[0], p[1] + (1 - t) * 3 * n[1]];
        g.longLine(u, { col: c.ink, w: 2.5 });
        g.arrow([0, 0], u, { col: c.blue, w: 3 });
        var side = Math.hypot(r[0], r[1]) > 1e-9 ? P.normalise(r) : [-n[1], n[0]];
        // The name of u goes beside the arrow, off the axes: try both sides at two points along it and keep the clearest
        var uText = st.kind === "unique" ? "both columns " + vec(u) : "u = " + vec(u),
          o0 = g.px([0, 0]),
          best = null;
        [0.5, 0.85].forEach(function (f) {
          [1, -1].forEach(function (sg) {
            var nx = -n[1] * sg,
              ny = n[0] * sg,
              at = g.px([u[0] * f, u[1] * f]),
              lx = at[0] + nx * 44,
              ly = at[1] - ny * 26,
              score = (Math.abs(ly - o0[1]) < 11 ? -100 : 0) + (Math.abs(lx - o0[0]) < uText.length * 3.5 + 2 ? -40 : 0) + (nx * side[0] + ny * side[1] < 0 ? 6 : 0) - (f > 0.6 ? 1 : 0);
            if (!best || score > best.score) best = { score: score, f: f, dx: nx * 44, dy: -ny * 26 };
          });
        });
        g.text(uText, [u[0] * best.f, u[1] * best.f], { dx: best.dx, dy: best.dy, col: c.blue, weight: 800 });
        g.line(b, q, { col: c.act, w: 2.5, dash: t < 1 ? [6, 4] : [] });
        g.dot(q, { r: 6, col: c.blue });
        g.dot(b, { r: 7, col: c.ink });
        var rr = Math.hypot(r[0], r[1]) > 1e-9 ? P.normalise(r) : [-n[1], n[0]],
          gap = Math.hypot(b[0] - q[0], b[1] - q[1]);
        // b is named on the far side from the line, the distance beside the segment, so the labels do not meet
        g.text("b = " + vec(b), b, { dx: rr[0] * 34, dy: -rr[1] * 22, weight: 800 });
        g.text("distance " + num(Math.round(gap * 100) / 100), [(b[0] + q[0]) / 2, (b[1] + q[1]) / 2], { dx: n[0] * 46, dy: -n[1] * 30, size: 11, col: c.act });
        if (t > 0.98) {
          var rn = P.normalise(r),
            un = n;
          if (Math.hypot(r[0], r[1]) > 1e-9) g.square(p, [-un[0], -un[1]], [rn[0], rn[1]], 10);
          g.dot(p, { r: 7, col: c.blue });
          g.text("p = " + vec(p), p, { dx: -rr[0] * 34, dy: rr[1] * 22, col: c.blue, weight: 800 });
        }
        return;
      }
      var pts = st.pts,
        L = P.fitLine(pts),
        mean = [pts.reduce(function (a, q) { return a + q[0]; }, 0) / pts.length, pts.reduce(function (a, q) { return a + q[1]; }, 0) / pts.length],
        m = st.locked ? L.m * t : L.m,
        line = { m: m, c: mean[1] - m * mean[0] },
        sq = 0;
      g.line([-xmax, line.c - line.m * xmax], [xmax, line.c + line.m * xmax], { col: c.blue, w: 3 });
      pts.forEach(function (q) {
        var y = P.onLine(line, q);
        g.line(q, [q[0], y], { col: c.act, w: 2.5 });
        sq += (q[1] - y) * (q[1] - y);
        g.dot([q[0], y], { r: 4, col: c.blue });
      });
      pts.forEach(function (q) {
        g.dot(q, { r: 7, col: c.ink });
      });
      g.text("squared gaps add to " + num(sq), [-xmax * 0.38, 7.4], { size: 12, weight: 800, col: c.act });
      if (t > 0.98 || !st.locked) g.text(P.lineText(L), [3.1, P.onLine(L, [3.1, 0]) + 1.1], { col: c.blue, weight: 800, size: 12 });
    },
    ghostDraw: function () {},
  });
  function leastSpec(kind, p) {
    var s = { ref: "7.8", scene: { kind: kind } };
    if (kind === "proj" || kind === "unique") {
      var u = p.u,
        b = p.b,
        pr = P.project(b, u),
        r = P.residual(b, u);
      s.scene.mode = "proj";
      s.scene.u = u;
      s.scene.b = b;
      if (kind === "proj") {
        var nodiv = [P.dot(b, u) * u[0], P.dot(b, u) * u[1]],
          down = [b[0], b[0] * u[1]/u[0]];
        s.id = "proj";
        s.short = "Projection onto a line";
        s.prompt = "b = " + vec(b) + " and the line passes through 0 along u = " + vec(u) + ". Which point of the line is nearest to b?";
        s.opts = [ptO(nodiv, pr), ptO(pr, pr), ptO(down, pr)];
        s.why =
          "p = " + FR(V("b") + " \u00b7 " + V("u"), V("u") + " \u00b7 " + V("u")) + " " + V("u") + " = " + FR(num(P.dot(b, u)), num(P.dot(u, u))) + "\u00b7" + vec(u) + " = " + vec(pr) + ", and the gap r = b " + MINUS + " p = " + vec(r) + " has r \u00b7 u = " + num(P.dot(r, u)) + ". " + vec(nodiv) + " forgets to divide by u \u00b7 u. " + vec(down) + " drops straight down, but b " + MINUS + " " + vec(down) + " = " + vec([b[0] - down[0], b[1] - down[1]]) + " is not at a right angle to u.";
        s.rule = rule("Projection onto a line", ["Composition", "Eigenpair"], 1);
        s.scene.span = spanFor([nodiv, pr, down, b], 5);
      } else {
        var k = P.dot(b, u) / P.dot(u, u),
          label = "infinitely many: every pair with c + m = " + num(k);
        s.id = "unique";
        s.short = "Is the least-squares solution unique?";
        s.prompt = "A has the two identical columns " + vec(u) + " and " + vec(u) + ", and b = " + vec(b) + ", so the nearest reachable point is p = " + vec(pr) + ". How many pairs (c, m) give A(c, m) = p?";
        s.opts = [
          opt("exactly one, because p is the only nearest point", { t: "note", s: "exactly one pair" }, false),
          opt(label, { t: "note", s: label }, true),
          opt("none, because A" + "\u1d40" + "A has no inverse", { t: "note", s: "none" }, false),
        ];
        s.why =
          "A(c, m) = (c + m)\u00b7" + vec(u) + ", so every pair with c + m = " + num(k) + " gives p = " + vec(pr) + ". The nearest point is unique, but the solution is not: A<sup>T</sup>A has no inverse, which means the normal equations have infinitely many solutions, not none. Independent columns are what make the solution unique.";
        s.rule = rule("Least squares", ["Powers", "Orthogonal matrix"], 1);
        s.scene.span = spanFor([b, pr], 5);
        s.scene.k = k;
      }
    } else {
      var pts = p.pts;
      s.scene.mode = "fit";
      s.scene.pts = pts;
      s.scene.span = 8.5;
      var L = P.fitLine(pts),
        ends = P.lineThrough(pts[0], pts[2]),
        first = P.lineThrough(pts[0], pts[1]),
        gaps = pts.map(function (q) { return q[1] - P.onLine(L, q); }),
        sum = gaps.reduce(function (a, b2) { return a + b2; }, 0),
        sq = gaps.reduce(function (a, b2) { return a + b2 * b2; }, 0);
      if (kind === "fit") {
        var fitO = function (Ln, ok) { return opt(P.lineText(Ln), { t: "fit", c: Ln.c, m: Ln.m }, ok); };
        s.id = "fit";
        s.short = "Best-fit line";
        s.prompt = "Fit y = c + mx to " + vec(pts[0]) + ", " + vec(pts[1]) + " and " + vec(pts[2]) + " by least squares. Which line is it?";
        var sqOf = function (Ln) { return pts.reduce(function (a, q) { return a + Math.pow(q[1] - P.onLine(Ln, q), 2); }, 0); };
        s.opts = [fitO(first, P.nearVec([first.c, first.m], [L.c, L.m])), fitO(ends, P.nearVec([ends.c, ends.m], [L.c, L.m])), fitO(L, true)];
        s.why =
          "The normal equations A<sup>T</sup>A x = A<sup>T</sup>b give " + P.lineText(L) + ", with gaps (" + gaps.map(num).join(", ") + ") that add to " + num(sum) + " and have squares adding to " + num(sq) + ". A line through the first two points or through the end points makes some gaps vanish but leaves a larger total: " + num(sqOf(first)) + " and " + num(sqOf(ends)) + ".";
        s.rule = rule("Least squares", ["Powers", "Symmetric matrix"], 2);
        s.scene.span = 8.5;
      } else {
        var lab = function (v) { return num(v); };
        s.id = "sum";
        s.short = "The gaps of a best-fit line";
        s.prompt = "The best-fit line y = c + mx through " + vec(pts[0]) + ", " + vec(pts[1]) + " and " + vec(pts[2]) + " leaves the gaps r\u2081, r\u2082, r\u2083 (r = b " + MINUS + " p). What is r\u2081 + r\u2082 + r\u2083?";
        s.opts = [
          opt(lab(sq), { t: "note", s: lab(sq) }, P.near(sq, sum)),
          opt(lab(sum), { t: "note", s: lab(sum) }, true),
          opt(lab(gaps[1]), { t: "note", s: lab(gaps[1]) }, P.near(gaps[1], sum)),
        ];
        s.why =
          "A<sup>T</sup>r = 0, and the first column of A is (1, 1, 1), so r\u2081 + r\u2082 + r\u2083 = 0. Here " + P.lineText(L) + " gives r = (" + gaps.map(num).join(", ") + "), which does add to " + num(sum) + ". The number " + num(sq) + " is the sum of the squares, a different quantity, and " + num(gaps[1]) + " is only the middle gap.";
        s.rule = rule("Least squares", ["Eigenpair", "Composition"], 0);
        s.scene.span = 5;
      }
    }
    return s;
  }
  function leastFixed() {
    var a = leastSpec("proj", { u: [1, 1], b: [3, 1] }),
      b = leastSpec("fit", { pts: [[1, 2], [2, 3], [3, 7]] }),
      c = leastSpec("unique", { u: [1, 1], b: [1, 3] }),
      d = leastSpec("sum", { pts: [[0, 1], [1, 3], [2, 2]] });
    return [place(a, 2), place(b, 3), place(c, 2), place(d, 2)];
  }
  function leastGen() {
    var kind = pick(["proj", "fit", "unique", "sum"]),
      us = [[1, 1], [1, 2], [2, 1], [1, -1], [2, -1], [1, 3], [3, 1]];
    if (kind === "proj" || kind === "unique") {
      var u = pick(us),
        w = [-u[1], u[0]],
        k = pick([-2, -1, 1, 2]),
        m = pick([-2, -1, 1, 2]),
        b = [k * u[0] + m * w[0], k * u[1] + m * w[1]];
      if (u[0] === 0 || Math.abs(b[0]) > 4 || Math.abs(b[1]) > 4) return null;
      if (kind === "proj" && Math.max(Math.abs(P.dot(b, u) * u[0]), Math.abs(P.dot(b, u) * u[1])) > 9) return null;
      return leastSpec(kind, { u: u, b: b });
    }
    var xs = kind === "fit" ? [1, 2, 3] : [0, 1, 2],
      ys = [rnd(8) - 1, rnd(8) - 1, rnd(8) - 1],
      pts = xs.map(function (x, i) { return [x, ys[i]]; }),
      S = ys[0] + ys[1] + ys[2];
    var Lf = P.fitLine(pts);
    if (!P.near(Lf.c * 2, Math.round(Lf.c * 2)) || !P.near(Lf.m * 2, Math.round(Lf.m * 2))) return null;
    var gaps = pts.map(function (q) { return q[1] - P.onLine(Lf, q); }),
      sq = gaps.reduce(function (a, g) { return a + g * g; }, 0);
    if (P.near(sq, 0)) return null;
    return leastSpec(kind, { pts: pts });
  }
  register(least, { id: "least", title: "7.8 Projection and least squares", section: sectionOf("least") }, leastFixed(), leastGen);
})();
