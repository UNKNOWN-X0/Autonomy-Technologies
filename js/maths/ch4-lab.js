/* Mathematics Chapter 4 lab: complex numbers. Needs js/maths/ch4-physics.js (MATHS4) and js/lab.js (Lab).
   Every number on the page, in the pictures, the options and the explanations, comes from MATHS4. */
(function () {
  "use strict";
  var P = window.MATHS4,
    PI = Math.PI,
    SVGNS = "http://www.w3.org/2000/svg",
    MINUS = "\u2212",
    SUP = ["\u2070", "\u00b9", "\u00b2", "\u00b3", "\u2074", "\u2075", "\u2076", "\u2077", "\u2078", "\u2079"],
    SUB = ["\u2080", "\u2081", "\u2082", "\u2083", "\u2084", "\u2085", "\u2086", "\u2087"],
    ZBAR = "z\u0305";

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
  function sup(n) {
    return String(n).split("").map(function (d) { return SUP[+d]; }).join("");
  }
  function lerp(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  }
  function snap(v, step) {
    return Math.round(v / step) * step;
  }
  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }
  function deg(t) {
    return Math.round(((t * 180) / PI) * 10) / 10 + "\u00b0";
  }
  // HTML snippets for explanations: variables in <var>, quotients as stacked fractions
  function V(s) {
    return "<var>" + s + "</var>";
  }
  function par(v) {
    return v < 0 ? "(" + P.num(v) + ")" : P.num(v);
  }

  /* ---------- the guide's rule names, and the card each one is on ---------- */
  var RULE = {
    "Cartesian form": "#rule-cartesian",
    "Sum and difference": "#rule-sum",
    "Product": "#rule-product",
    "Cycle of powers": "#rule-cycle",
    "Conjugate and modulus": "#rule-conjugate",
    "Squared length": "#rule-squared",
    "Conjugate of a product": "#rule-conj-product",
    "Triangle inequality": "#rule-triangle",
    "Distance and circles": "#rule-distance",
    "Polar form": "#rule-polar",
    "Principal argument": "#rule-principal",
    "Quadrants I and IV": "#rule-q14",
    "Quadrant II": "#rule-q2",
    "Quadrant III": "#rule-q3",
    "Imaginary axis": "#rule-axis",
    "Polar product and quotient": "#rule-polar-product",
    "De Moivre's formula": "#rule-demoivre",
    "Roots of a complex number": "#rule-roots",
    "Roots of unity": "#rule-unity",
    "Exponential series": "#rule-series",
    "Euler's formula": "#rule-euler",
    "Exponential of a complex number": "#rule-exp",
    "Cosine and sine of z": "#rule-cossin",
    "Phasor rules": "#rule-phasor",
    "Impedance": "#rule-impedance",
  };
  // names[0] is the answer; the display order is `order`, hand-set so the answer's place varies
  function rule(answer, others, at) {
    var list = others.slice(0, 2);
    list.splice(Math.min(at, list.length), 0, answer);
    return { options: list, answer: answer, href: RULE[answer] };
  }

  /* ---------- drawing ---------- */
  function Graphics(ctx, v, c) {
    var s = v.s,
      cx = v.w / 2,
      cy = v.h / 2;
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
        ctx.moveTo(p[0], p[1]);
        ctx.lineTo(q[0], q[1]);
        ctx.stroke();
        ctx.setLineDash([]);
      },
      // An arrow from a to b; t < 1 draws only that part of it (the reveal grows it)
      arrow: function (a, b, o) {
        o = o || {};
        var t = o.t == null ? 1 : o.t,
          e = lerp(a, b, t);
        if (t <= 0) return;
        g.line(a, e, o);
        var p = g.px(a),
          q = g.px(e),
          ang = Math.atan2(q[1] - p[1], q[0] - p[0]);
        if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 6) return;
        ctx.beginPath();
        ctx.fillStyle = o.col || c.ink;
        ctx.moveTo(q[0], q[1]);
        ctx.lineTo(q[0] - 10 * Math.cos(ang - 0.4), q[1] - 10 * Math.sin(ang - 0.4));
        ctx.lineTo(q[0] - 10 * Math.cos(ang + 0.4), q[1] - 10 * Math.sin(ang + 0.4));
        ctx.closePath();
        ctx.fill();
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
        ctx.strokeText(str, q[0] + (o.dx || 0), q[1] + (o.dy || 0));
        ctx.fillStyle = o.col || c.ink;
        ctx.fillText(str, q[0] + (o.dx || 0), q[1] + (o.dy || 0));
      },
      ring: function (r, o) {
        o = o || {};
        var q = g.px(o.c || [0, 0]);
        ctx.beginPath();
        ctx.setLineDash(o.dash || []);
        ctx.strokeStyle = o.col || c.muted;
        ctx.lineWidth = o.w || 1.5;
        ctx.arc(q[0], q[1], r * s, 0, 2 * PI);
        ctx.stroke();
        ctx.setLineDash([]);
      },
      // An arc about the origin from plane angle a0 to a1 (counterclockwise when a1 > a0)
      arc: function (r, a0, a1, o) {
        o = o || {};
        if (Math.abs(a1 - a0) < 1e-9) return;
        var q = g.px([0, 0]);
        ctx.beginPath();
        ctx.setLineDash(o.dash || []);
        ctx.strokeStyle = o.col || c.blue;
        ctx.lineWidth = o.w || 2.5;
        ctx.arc(q[0], q[1], r * s, -a0, -a1, a1 > a0);
        ctx.stroke();
        ctx.setLineDash([]);
      },
      // The plane: grid, axes and whole-number marks
      plane: function (span, gridStep, readable) {
        var step = gridStep || (span <= 5 ? 1 : span <= 10 ? 2 : 5),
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
        var tickSize = readable ? 11.5 : 10,
          xInset = readable ? 25 / s : 0,
          yInset = readable ? 16 / s : 0;
        for (i = -Math.floor((xmax - xInset) / step) * step; i <= xmax - Math.max(xInset, 0.4); i += step) if (i) g.text(String(i).replace("-", MINUS), [i, 0], { dy: 11, size: tickSize, col: c.muted, weight: 500 });
        for (i = -Math.floor((ymax - yInset) / step) * step; i <= ymax - Math.max(yInset, 0.4); i += step) if (i) g.text(String(i).replace("-", MINUS) + "i", [0, i], { dx: readable ? -14 : -12, size: tickSize, col: c.muted, weight: 500 });
        g.text("Re", [xmax, 0], { dx: -14, dy: -10, size: 11, col: c.muted, weight: 700 });
        g.text("Im", [0, ymax], { dx: 14, dy: readable ? 16 : 12, size: 11, col: c.muted, weight: 700 });
      },
      // A guess made before the reveal: dashed, labelled, and left on the stage afterwards
      ghost: function (gh, span, hasLegend) {
        if (!gh) return;
        var col = c.muted,
          big = span * 1.6;
        if (gh.t === "pt") {
          g.dot(gh.z, { r: 9, hollow: true, col: col });
          if (!hasLegend) g.text("your guess", gh.z, { dy: -18, size: 11, col: col });
        } else if (gh.t === "ang") {
          g.line([0, 0], [Math.cos(gh.a) * span * 0.95, Math.sin(gh.a) * span * 0.95], { col: col, dash: [5, 4], w: 2 });
          g.text("your guess", [Math.cos(gh.a) * span * 0.78, Math.sin(gh.a) * span * 0.78], { dy: -12, size: 11, col: col });
        } else if (gh.t === "rad") {
          if (gh.r <= big) {
            g.ring(gh.r, { c: gh.c, col: col, dash: [5, 4], w: 2 });
            if (!hasLegend) g.text("your guess", [(gh.c || [0, 0])[0], (gh.c || [0, 0])[1] + gh.r], { dy: -10, size: 11, col: col });
          } else g.text("your guess: " + P.num(gh.r) + " (off the picture)", [0, span * 0.88], { size: 11, col: col });
        }
      },
    };
    return g;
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
      st.challenge = false;
      for (var k in extra || {}) st[k] = extra[k];
      return st;
    }
    b.st = fresh();

    function span() {
      return b.st.span || cfg.span(b.st);
    }
    function toPlane(px, py) {
      return [(px - view.w / 2) / view.s, (view.planeH / 2 - py) / view.s];
    }
    function toPx(p) {
      return [view.w / 2 + p[0] * view.s, view.planeH / 2 - p[1] * view.s];
    }
    function layout() {
      var r = stage.getBoundingClientRect(),
        dpr = window.devicePixelRatio || 1;
      view.w = r.width;
      view.h = r.height;
      view.planeH = cfg.planeHeight ? cfg.planeHeight(b.st, r.height) : r.height;
      view.s = (Math.min(r.width, view.planeH) - 26) / (2 * span());
      if (canvas.width !== Math.round(r.width * dpr)) canvas.width = Math.round(r.width * dpr);
      if (canvas.height !== Math.round(r.height * dpr)) canvas.height = Math.round(r.height * dpr);
    }

    /* Handles: SVG nodes made once, moved on every draw, so keyboard focus survives a move. */
    cfg.handles.forEach(function (h, i) {
      var gn = svg("g", { class: "pt", tabindex: 0, role: "button", "data-idx": i }, over);
      svg("circle", { class: "hit", r: 15 }, gn);
      nodes[h.name] = gn;
      gn.addEventListener("keydown", function (e) {
        var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
        if (!d || b.st.locked) return;
        e.preventDefault();
        if (h.nudge) h.nudge(b.st, d, e.shiftKey);
        else {
          var p = h.get(b.st),
            k = (e.shiftKey ? 4 : 1) * cfg.snap;
          h.set(b.st, [p[0] + d[0] * k, p[1] + d[1] * k]);
        }
        changed(true);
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
        n.setAttribute("aria-label", h.label(b.st) + " Arrow keys move it; hold Shift for bigger steps.");
      });
    }

    function render() {
      queued = false;
      layout();
      if (!view.w) return;
      var dpr = window.devicePixelRatio || 1,
        st = b.st,
        sp = span(),
        c = { ink: css("--ink"), muted: css("--muted"), line: css("--line"), paper: css("--paper"), blue: css("--fau-mark"), font: css("--f-display") || "sans-serif" },
        g;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, view.w, view.h);
      ctx.fillStyle = c.paper;
      ctx.fillRect(0, 0, view.w, view.h);
      g = Graphics(ctx, { w: view.w, h: view.planeH, s: view.s }, c);
      var phasorStage = cfg.id === "phasors";
      g.plane(sp, cfg.gridStep && cfg.gridStep(st, sp), phasorStage);
      cfg.draw(g, st, sp, view);
      g.ghost(st.guess, sp, phasorStage);
      if (st.caption) g.text(st.caption, [-view.w / 2 / view.s, view.planeH / 2 / view.s], { align: "left", dx: 12, dy: 16, size: 13, weight: 700 });
      placeHandles();
      showRows();
      if (note) {
        var cue = cfg.note ? cfg.note(st) : st.locked ? "Predict first, then press Reveal" : noteText;
        if (note.textContent !== cue) note.textContent = cue;
      }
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
    // after the student moves something: keep the controls in step and redraw
    function changed(keepFocus) {
      if (cfg.write) cfg.write(form, b.st);
      paint();
      if (keepFocus) return;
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
      changed(true);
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
      changed(true);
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
    function fromControls() {
      if (cfg.read) cfg.read(form, b.st);
      changed(true);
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
  // opt(label, ghost, ok): ghost is the guess drawn on the stage; ok is computed, never typed
  function opt(label, ghost, ok) {
    return { t: label, g: ghost || null, ok: !!ok };
  }
  function gp(z) {
    return { t: "pt", z: z };
  }
  function ga(a) {
    return { t: "ang", a: a };
  }
  function gr(r, c) {
    return { t: "rad", r: r, c: c };
  }
  function build(bn, s) {
    var correct = s.opts.filter(function (o) { return o.ok; }),
      ghosts = {},
      phasor = s.id.indexOf("phasors-") !== -1;
    function label(text) { return phasor ? text.replace(/([\di]) (?=(?:V|Ω)(?:$|[ .,)]))/g, "$1\u00a0") : text; }
    if (correct.length !== 1) console.error("Lab: " + s.id + " has " + correct.length + " correct options");
    s.opts.forEach(function (o) { ghosts[o.t] = o.g; });
    return {
      id: s.id,
      short: s.short,
      ref: s.ref,
      prompt: s.prompt,
      options: s.opts.map(function (o) { return [o.t, label(o.t)]; }),
      answer: (correct[0] || s.opts[0]).t,
      why: label(s.why),
      rule: s.rule,
      scene: s.scene,
      optionData: s.opts,
      stage: function () {
        bn.loadScene(s.scene);
      },
      preview: function (key) {
        bn.st.guess = phasor ? Object.assign({ label: label(key) }, ghosts[key]) : ghosts[key] || null;
        bn.paint();
      },
      reveal: function () {
        var st = bn.st;
        return Lab.tween(1500, function (t) {
          if (bn.st !== st) return;
          st.t = t;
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
        for (var n = 0; n < 200; n++) {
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
  // A number option: ok is decided by comparing its value with the true one
  function numOpt(label, value, truth, ghost) {
    return opt(label, ghost, Math.abs(value - truth) < 1e-9);
  }
  function cxOpt(z, truth, tol) {
    return opt(P.cx(z), gp(z), P.near(z, truth, tol || 1e-6));
  }

  /* ================= 4.1 Complex arithmetic: sums, products and the cycle of i ================= */
  var add = bench({
    id: "add",
    snap: 0.5,
    defaults: function () {
      return { mode: "sum", pts: { z: [3, 1], w: [-1, 2] }, k: 11 };
    },
    visible: function (st) {
      return st.mode === "ipow" ? [] : ["z", "w"];
    },
    span: function (st) {
      return st.mode === "prod" ? 8.5 : st.mode === "ipow" ? 2.4 : 6.5;
    },
    handles: ["z", "w"].map(function (name) {
      return {
        name: name,
        get: function (st) {
          return st.pts[name];
        },
        set: function (st, p) {
          var lim = st.mode === "prod" ? 2 : 3;
          st.pts[name] = [clamp(snap(p[0], 0.5), -lim, lim), clamp(snap(p[1], 0.5), -lim, lim)];
        },
        label: function (st) {
          return "Point " + name + " = " + P.cx(st.pts[name]) + ".";
        },
      };
    }),
    read: function (f, st) {
      st.mode = f.querySelector("[data-view]").value;
      st.k = +f.querySelector("[data-k]").value;
      var lim = st.mode === "prod" ? 2 : 3;
      ["z", "w"].forEach(function (n) {
        st.pts[n] = [clamp(st.pts[n][0], -lim, lim), clamp(st.pts[n][1], -lim, lim)];
      });
      var row = f.querySelector("[data-k]").closest("label");
      if (row) row.hidden = st.mode !== "ipow";
    },
    write: function (f, st) {
      f.querySelector("[data-view]").value = st.mode;
      f.querySelector("[data-k]").value = st.k;
      var o = f.querySelector('[data-val="k"]');
      if (o) o.textContent = st.k;
    },
    rows: function (st) {
      var z = st.pts.z,
        w = st.pts.w;
      if (st.mode === "sum") return [["Real parts", par(z[0]) + " + " + par(w[0]) + " = " + P.num(z[0] + w[0])], ["Imaginary parts", par(z[1]) + " + " + par(w[1]) + " = " + P.num(z[1] + w[1])], ["z + w", P.cx(P.add(z, w))]];
      if (st.mode === "diff") return [["Real parts", par(z[0]) + " " + MINUS + " " + par(w[0]) + " = " + P.num(z[0] - w[0])], ["Imaginary parts", par(z[1]) + " " + MINUS + " " + par(w[1]) + " = " + P.num(z[1] - w[1])], ["z " + MINUS + " w", P.cx(P.sub(z, w))]];
      if (st.mode === "prod") return [["Real part ac " + MINUS + " bd", P.num(z[0] * w[0] - z[1] * w[1])], ["Imaginary part ad + bc", P.num(z[0] * w[1] + z[1] * w[0])], ["z \u00b7 w", P.cx(P.mul(z, w))]];
      return [["k", String(st.k)], ["k divided by 4", Math.floor(st.k / 4) + " laps, remainder " + (st.k % 4)], ["i" + sup(st.k), P.cx(P.iPower(st.k))]];
    },
    draw: function (g, st) {
      var z = st.pts.z,
        w = st.pts.w,
        t = st.t,
        c = g.c,
        i;
      if (st.mode === "ipow") {
        var k = st.k;
        g.ring(1, { col: c.muted });
        for (i = 0; i < 4; i++) {
          var q = P.iPower(i);
          g.dot(q, { r: 4, col: c.ink });
          g.text(P.cx(q), q, { dx: q[0] * 18, dy: -q[1] * 16, size: 12 });
        }
        var steps = k * t * 24,
          pts = [];
        for (i = 0; i <= steps; i++) {
          var ang = ((PI / 2) * i) / 24;
          pts.push(P.fromPolar(1.04 + (0.5 * i) / (24 * Math.max(k, 1)), ang));
        }
        for (i = 1; i < pts.length; i++) g.line(pts[i - 1], pts[i], { col: c.blue, w: 2.5 });
        if (t >= 1) {
          if (pts.length) g.line(pts[pts.length - 1], P.iPower(k), { col: c.blue, dash: [4, 3], w: 1.5 });
          g.dot(P.iPower(k), { r: 8, col: c.blue });
          g.text("i" + sup(k) + " = " + P.cx(P.iPower(k)), [0, 0], { size: 13, weight: 800, col: c.blue });
        }
        return;
      }
      var tip;
      if (st.mode === "sum") {
        tip = P.add(z, w);
        g.arrow([0, 0], w, { col: c.muted, w: 1.5 });
        g.arrow([0, 0], z, { col: c.ink });
        if (t > 0) {
          g.arrow(z, lerp(z, tip, 1), { col: c.muted, w: 1.5, dash: [5, 4], t: t });
          g.arrow(w, lerp(w, tip, 1), { col: c.muted, w: 1.5, dash: [5, 4], t: t });
          g.arrow([0, 0], tip, { col: c.blue, w: 3, t: t });
        }
      } else if (st.mode === "diff") {
        tip = P.sub(z, w);
        g.arrow([0, 0], z, { col: c.ink });
        g.arrow([0, 0], w, { col: c.ink });
        if (t > 0) {
          g.arrow(w, z, { col: c.muted, w: 1.5, dash: [5, 4], t: t });
          g.arrow([0, 0], tip, { col: c.blue, w: 3, t: t });
        }
      } else {
        tip = P.mul(z, w);
        g.arrow([0, 0], z, { col: c.ink });
        g.arrow([0, 0], w, { col: c.ink });
        if (t > 0) g.arrow([0, 0], tip, { col: c.blue, w: 3, t: t });
      }
      g.dot(z, { col: c.ink });
      g.dot(w, { col: c.ink });
      g.text("z = " + P.cx(z), z, { dy: -14 });
      g.text("w = " + P.cx(w), w, { dy: -14 });
      if (t > 0.98) {
        g.dot(tip, { r: 6, col: c.blue });
        g.text((st.mode === "sum" ? "z + w" : st.mode === "diff" ? "z " + MINUS + " w" : "z \u00b7 w") + " = " + P.cx(tip), tip, { dy: 16, col: c.blue, weight: 800 });
      }
    },
  });
  function addSpec(kind, z, w, k) {
    var mode = kind === "cycle" ? "ipow" : kind,
      s = { ref: "4.1", scene: { mode: mode, pts: { z: z, w: w }, k: k || 0, span: 6.5 } };
    if (kind === "sum" || kind === "diff") {
      var d = kind === "diff",
        truth = d ? P.sub(z, w) : P.add(z, w),
        slip = d ? [z[0] - w[0], z[1] + w[1]] : [z[0] + w[0], z[1] - w[1]],
        other = d ? P.sub(w, z) : [z[0] * w[0], z[1] * w[1]],
        sign = d ? MINUS : "+";
      s.id = kind;
      s.short = d ? "Difference" : "Sum";
      s.prompt = "z = " + P.cx(z) + " and w = " + P.cx(w) + ". Which point is z " + sign + " w?";
      s.opts = [cxOpt(slip, truth), cxOpt(truth, truth), cxOpt(other, truth)];
      s.why =
        (d ? "Subtract" : "Add") + " the real parts and the imaginary parts separately: " + par(z[0]) + " " + sign + " " + par(w[0]) + " = " + P.num(truth[0]) + " and " + par(z[1]) + " " + sign + " " + par(w[1]) + " = " + P.num(truth[1]) + ", so " + V("z") + " " + sign + " " + V("w") + " = " + P.cx(truth) + ". " +
        (d ? "Subtracting 'w' means every part of " + V("w") + " changes sign, including the imaginary part." : "Each part joins only its own kind, and the parts are added, not multiplied.");
      s.rule = rule("Sum and difference", d ? ["Product", "Cartesian form"] : ["Product", "Cycle of powers"], d ? 2 : 0);
    } else if (kind === "prod") {
      var pr = P.mul(z, w);
      s.id = "product";
      s.short = "Product";
      s.prompt = "What is (" + P.cx(z) + ")(" + P.cx(w) + ")?";
      s.opts = [cxOpt([z[0] * w[0] + z[1] * w[1], z[0] * w[1] + z[1] * w[0]], pr), cxOpt(pr, pr), cxOpt([z[0] * w[0], z[1] * w[1]], pr)];
      s.why =
        "Expand all four products and replace " + V("i") + "<sup>2</sup> by " + MINUS + "1: the real part is " + V("ac") + " " + MINUS + " " + V("bd") + " = " + P.num(pr[0]) + " and the imaginary part is " + V("ad") + " + " + V("bc") + " = " + P.num(pr[1]) + ". Treating " + V("i") + "<sup>2</sup> as +1, or multiplying real with real and imaginary with imaginary, gives the other two answers.";
      s.rule = rule("Product", ["Sum and difference", "Cycle of powers"], 1);
      s.scene.span = Math.max(6.5, Math.ceil(Math.max(Math.abs(pr[0]), Math.abs(pr[1])) + 2));
    } else {
      var q = P.iPower(k),
        rest = [0, 1, 2, 3].map(function (m) { return P.iPower(m); }).filter(function (v) { return !P.near(v, q); });
      s.id = "cycle";
      s.short = "Cycle of i";
      s.prompt = "What is i" + sup(k) + "?";
      s.opts = [cxOpt(q, q)].concat(shuffle(rest).slice(0, 2).map(function (v) { return cxOpt(v, q); }));
      s.why =
        V("i") + " repeats every 4 powers. Dividing " + k + " by 4 leaves " + Math.floor(k / 4) + " whole laps and remainder " + (k % 4) + ", so " + V("i") + "<sup>" + k + "</sup> = " + V("i") + "<sup>" + (k % 4) + "</sup> = " + P.cx(q) + ". Judging only by whether the exponent is odd or even misses the remainder.";
      s.rule = rule("Cycle of powers", ["Sum and difference", "Product"], 0);
      s.scene.span = 2.4;
    }
    return s;
  }
  function addFixed() {
    var a = addSpec("sum", [3, 1], [-1, 2]),
      d = addSpec("diff", [2, 2], [4, -1]),
      c = addSpec("cycle", [0, 1], [0, 0], 15),
      p = addSpec("prod", [2, 1], [1, -3]);
    a.id = "add-sum";
    d.id = "add-diff";
    c.id = "add-cycle";
    p.id = "add-product";
    // the correct option sits in a different place in each challenge: 2, 3, 1, 2
    d.opts = [d.opts[2], d.opts[0], d.opts[1]];
    c.opts = [cxOpt(P.iPower(15), P.iPower(15)), cxOpt([0, 1], P.iPower(15)), cxOpt([-1, 0], P.iPower(15))];
    return [a, d, c, p];
  }
  function addGen() {
    var kind = pick(["sum", "diff", "prod", "cycle"]),
      lim = kind === "prod" ? 2 : 3;
    function v() {
      return [rnd(2 * lim + 1) - lim, rnd(2 * lim + 1) - lim];
    }
    var z = v(),
      w = v();
    if (kind !== "cycle" && ((!z[0] && !z[1]) || (!w[0] && !w[1]))) return null;
    var s = addSpec(kind, z, w, 5 + rnd(11));
    s.id = "gen-add-" + s.id;
    return s;
  }
  register(add, { id: "add", title: "4.1 Complex arithmetic", section: sectionOf("add") }, addFixed(), addGen);

  /* ================= 4.2 Conjugate and modulus ================= */
  function lenText(sq) {
    return P.sqrtText(sq);
  }
  var conj = bench({
    id: "conjugate",
    snap: 0.5,
    defaults: function () {
      return { mode: "mirror", pts: { z: [3, 2], w: [-2, 1] } };
    },
    visible: function (st) {
      return st.mode === "mirror" || st.mode === "sq" ? ["z"] : ["z", "w"];
    },
    span: function (st) {
      return st.mode === "sq" ? 8.5 : st.mode === "tri" ? 6.5 : 5.5;
    },
    handles: ["z", "w"].map(function (name) {
      return {
        name: name,
        get: function (st) {
          return st.pts[name];
        },
        set: function (st, p) {
          var lim = st.mode === "sq" ? 2 : st.mode === "tri" ? 3 : 4.5;
          st.pts[name] = [clamp(snap(p[0], 0.5), -lim, lim), clamp(snap(p[1], 0.5), -lim, lim)];
        },
        label: function (st) {
          return "Point " + name + " = " + P.cx(st.pts[name]) + ".";
        },
      };
    }),
    read: function (f, st) {
      st.mode = f.querySelector("[data-view]").value;
      var lim = st.mode === "sq" ? 2 : st.mode === "tri" ? 3 : 4.5;
      ["z", "w"].forEach(function (n) {
        st.pts[n] = [clamp(st.pts[n][0], -lim, lim), clamp(st.pts[n][1], -lim, lim)];
      });
    },
    write: function (f, st) {
      f.querySelector("[data-view]").value = st.mode;
    },
    rows: function (st) {
      var z = st.pts.z,
        w = st.pts.w;
      if (st.mode === "mirror") return [["z", P.cx(z)], [ZBAR + " (mirror image)", P.cx(P.conj(z))], ["|z| (length)", P.num(P.abs(z))]];
      if (st.mode === "sq") return [["z", P.cx(z)], ["|z|\u00b2", P.num(z[0] * z[0] + z[1] * z[1])], [ZBAR.replace("z", "z \u00b7 z"), P.cx(P.mul(z, P.conj(z)))]];
      if (st.mode === "tri") return [["|z| + |w|", P.num(P.abs(z) + P.abs(w))], ["|z + w|", P.num(P.abs(P.add(z, w)))], ["Never longer", P.abs(P.add(z, w)) <= P.abs(z) + P.abs(w) + 1e-9 ? "|z + w| \u2264 |z| + |w|" : ""]];
      var dz = P.sub(z, w);
      return [["Across", P.num(Math.abs(dz[0]))], ["Up", P.num(Math.abs(dz[1]))], ["Distance |z " + MINUS + " w|", P.num(P.abs(dz))]];
    },
    draw: function (g, st) {
      var z = st.pts.z,
        w = st.pts.w,
        t = st.t,
        c = g.c;
      if (st.mode === "mirror" || st.mode === "sq") {
        var cz = P.conj(z);
        g.ring(P.abs(z), { dash: [4, 4], col: c.muted });
        g.arrow([0, 0], z, { col: c.ink });
        if (st.mode === "mirror") {
          if (t > 0) {
            g.line(z, lerp(z, cz, t), { col: c.muted, dash: [5, 4], w: 1.5 });
            g.arrow([0, 0], cz, { col: c.blue, w: 3, t: t });
          }
          g.dot(z, { col: c.ink });
          g.text("z = " + P.cx(z), z, { dy: z[1] >= 0 ? -14 : 16 });
          if (t > 0.98) {
            g.dot(cz, { r: 6, col: c.blue });
            g.text(ZBAR + " = " + P.cx(cz), cz, { dy: cz[1] >= 0 ? -14 : 16, col: c.blue, weight: 800 });
          }
        } else {
          if (t > 0) g.arrow([0, 0], cz, { col: c.muted, w: 1.5, t: t });
          var sq = [z[0] * z[0] + z[1] * z[1], 0];
          if (t > 0) g.arrow([0, 0], sq, { col: c.blue, w: 3, t: t });
          g.dot(z, { col: c.ink });
          g.text("z = " + P.cx(z), z, { dy: z[1] >= 0 ? -14 : 16 });
          if (t > 0.98) {
            g.dot(sq, { r: 6, col: c.blue });
            g.text("z \u00b7 " + ZBAR + " = " + P.num(sq[0]), sq, { dy: -16, col: c.blue, weight: 800 });
          }
        }
      } else if (st.mode === "tri") {
        var sum = P.add(z, w);
        g.arrow([0, 0], z, { col: c.ink });
        g.arrow(z, sum, { col: c.ink, t: 1 });
        if (t > 0) g.arrow([0, 0], sum, { col: c.blue, w: 3, t: t });
        g.dot(z, { col: c.ink });
        g.text("z = " + P.cx(z), z, { dy: -14 });
        g.text("w", lerp(z, sum, 0.5), { dy: -12 });
        if (t > 0.98) {
          g.dot(sum, { r: 6, col: c.blue });
          g.text("z + w", sum, { dy: -14, col: c.blue, weight: 800 });
        }
      } else {
        var corner = [z[0], w[1]];
        g.dot(z, { col: c.ink });
        g.dot(w, { col: c.ink });
        g.text("z = " + P.cx(z), z, { dy: z[1] >= w[1] ? -14 : 16 });
        g.text("w = " + P.cx(w), w, { dy: w[1] > z[1] ? -14 : 16 });
        if (t > 0) {
          g.line(w, lerp(w, corner, t), { col: c.muted, dash: [5, 4], w: 1.5 });
          g.line(corner, lerp(corner, z, t), { col: c.muted, dash: [5, 4], w: 1.5 });
          g.line(w, lerp(w, z, t), { col: c.blue, w: 3 });
        }
      }
    },
  });
  function conjSpec(kind, z, w) {
    var s = { ref: "4.2", scene: { mode: kind, pts: { z: z, w: w || [0, 0] }, span: 5.5 } };
    if (kind === "mirror") {
      var cz = P.conj(z);
      s.id = "mirror";
      s.short = "Conjugate";
      s.prompt = "z = " + P.cx(z) + ". Which point is the mirror image of z in the real axis?";
      s.opts = [cxOpt([-z[0], z[1]], cz), cxOpt(cz, cz), cxOpt([-z[0], -z[1]], cz)];
      s.why =
        "The mirror image in the real axis keeps the real part and flips the sign of the imaginary part, so the conjugate of " + V("z") + " is " + P.cx(cz) + ". Flipping the real part mirrors in the other axis, and flipping both turns the point half way round the origin.";
      s.rule = rule("Conjugate and modulus", ["Triangle inequality", "Distance and circles"], 0);
    } else if (kind === "sq") {
      var sqv = z[0] * z[0] + z[1] * z[1],
        diff2 = z[0] * z[0] - z[1] * z[1],
        zz = P.mul(z, z);
      s.id = "square";
      s.short = "Squared length";
      s.prompt = "z = " + P.cx(z) + ". What is z times its conjugate, z \u00b7 " + ZBAR + "?";
      s.opts = [cxOpt([sqv, 0], [sqv, 0]), cxOpt([diff2, 0], [sqv, 0]), cxOpt(zz, [sqv, 0])];
      s.why =
        "In " + V("z") + V("z̅") + " the " + V("i") + " terms cancel and what is left is " + par(z[0]) + "<sup>2</sup> + " + par(z[1]) + "<sup>2</sup> = " + P.num(sqv) + ", a real number equal to |" + V("z") + "|<sup>2</sup>. The value " + P.cx([diff2, 0]) + " is " + V("a") + "<sup>2</sup> " + MINUS + " " + V("b") + "<sup>2</sup> and " + P.cx(zz) + " is " + V("z") + "<sup>2</sup>; neither is " + V("z") + V("z̅") + ".";
      s.rule = rule("Squared length", ["Conjugate of a product", "Triangle inequality"], 0);
      s.scene.span = Math.max(6, Math.ceil(sqv) + 2);
    } else if (kind === "dist") {
      var dz = P.sub(z, w),
        sq2 = dz[0] * dz[0] + dz[1] * dz[1],
        dist = Math.sqrt(sq2),
        walk = Math.abs(dz[0]) + Math.abs(dz[1]);
      s.id = "distance";
      s.short = "Distance";
      s.prompt = "z = " + P.cx(z) + " and w = " + P.cx(w) + ". How far apart are the two points?";
      s.opts = [numOpt(lenText(sq2), dist, dist, gr(dist, z)), numOpt(String(walk), walk, dist, gr(walk, z)), numOpt(String(sq2), sq2, dist, gr(sq2, z))];
      s.why =
        "The distance is the length of the difference, |" + V("z") + " " + MINUS + " " + V("w") + "| = \u221a(" + par(dz[0]) + "<sup>2</sup> + " + par(dz[1]) + "<sup>2</sup>) = " + lenText(sq2) + ". The value " + P.num(walk) + " adds the two sides, which walks round the corner instead of straight across, and " + P.num(sq2) + " forgets the square root.";
      s.rule = rule("Distance and circles", ["Conjugate and modulus", "Triangle inequality"], 1);
    } else {
      var sum = P.add(z, w),
        lz = P.abs(z) + P.abs(w),
        ls = P.abs(sum),
        cmp = Math.abs(ls - lz) < 1e-9 ? "eq" : ls < lz ? "lt" : "gt";
      s.id = "triangle";
      s.short = "Triangle inequality";
      s.prompt = "z = " + P.cx(z) + " and w = " + P.cx(w) + ". How does |z + w| compare with |z| + |w|?";
      s.opts = [
        opt("|z + w| is equal to |z| + |w|", null, cmp === "eq"),
        opt("|z + w| is shorter than |z| + |w|", null, cmp === "lt"),
        opt("|z + w| is longer than |z| + |w|", null, cmp === "gt"),
      ];
      s.why =
        "Here |" + V("z") + " + " + V("w") + "| = " + P.num(ls) + " and |" + V("z") + "| + |" + V("w") + "| = " + P.num(lz) + ". One step along the sum is never longer than the two steps one after the other, and " +
        (cmp === "eq" ? "the two are equal only because the arrows point the same way." : "here it is strictly shorter because the arrows do not point the same way.");
      s.rule = rule("Triangle inequality", ["Conjugate and modulus", "Squared length"], 1);
      s.scene.span = 6.5;
    }
    return s;
  }
  function conjFixed() {
    var m = conjSpec("mirror", [-4, 2]),
      q = conjSpec("sq", [1, -2]),
      d = conjSpec("dist", [1, -1], [3, 2]),
      t = conjSpec("tri", [-2, 0], [0, 3]);
    m.id = "conj-mirror";
    q.id = "conj-square";
    d.id = "conj-distance";
    t.id = "conj-triangle";
    m.opts = [m.opts[0], m.opts[2], m.opts[1]];
    d.opts = [d.opts[1], d.opts[0], d.opts[2]];
    t.opts = [t.opts[0], t.opts[1], t.opts[2]];
    return [m, q, d, t];
  }
  function conjGen() {
    var kind = pick(["mirror", "sq", "dist", "tri"]);
    function v(lim) {
      return [rnd(2 * lim + 1) - lim, rnd(2 * lim + 1) - lim];
    }
    var z, w;
    if (kind === "mirror") {
      z = v(4);
      if (!z[0] || !z[1]) return null;
    } else if (kind === "sq") {
      z = v(2);
      if (!z[0] || !z[1]) return null;
    } else {
      z = v(3);
      w = v(3);
      if ((!z[0] && !z[1]) || (!w[0] && !w[1]) || (z[0] === w[0] && z[1] === w[1])) return null;
      if (kind === "tri" && rnd(3) === 0) w = [z[0] * 2, z[1] * 2];
    }
    var s = conjSpec(kind, z, w);
    s.id = "gen-conj-" + s.id;
    return s;
  }
  register(conj, { id: "conjugate", title: "4.2 Conjugate and modulus", section: sectionOf("conjugate") }, conjFixed(), conjGen);

  /* ================= 4.3 Polar form: radius, angle and quadrant ================= */
  var polar = bench({
    id: "polar",
    snap: 0.5,
    defaults: function () {
      return { pts: { z: [-3, 2] }, raw: true };
    },
    visible: function () {
      return ["z"];
    },
    span: function () {
      return 6;
    },
    handles: [
      {
        name: "z",
        get: function (st) {
          return st.pts.z;
        },
        set: function (st, p) {
          st.pts.z = [clamp(snap(p[0], 0.5), -4, 4), clamp(snap(p[1], 0.5), -4, 4)];
        },
        label: function (st) {
          return "Point z = " + P.cx(st.pts.z) + ".";
        },
      },
    ],
    read: function (f, st) {
      st.raw = f.querySelector("[data-raw]").checked;
    },
    write: function (f, st) {
      f.querySelector("[data-raw]").checked = st.raw;
    },
    rows: function (st) {
      var z = st.pts.z,
        a = P.arg(z),
        raw = P.arctanRatio(z);
      if (a === null) return [["z", "0"], ["Principal argument", "none: z = 0 has no direction"]];
      return [
        ["z", P.cx(z)],
        ["Radius r = |z|", P.num(P.abs(z))],
        ["arctan(b \u00f7 a) alone", raw === null ? "not defined: a = 0" : P.num(raw) + " rad"],
        ["Quadrant", P.quadrant(z) === "axis" ? "on the imaginary axis" : P.quadrant(z)],
        ["Principal argument", P.num(a) + " rad (" + deg(a) + ")"],
      ];
    },
    draw: function (g, st, span) {
      var z = st.pts.z,
        t = st.t,
        c = g.c,
        a = P.arg(z),
        q = P.quadrant(z),
        names = [["I", [span * 0.7, span * 0.7]], ["II", [-span * 0.7, span * 0.7]], ["III", [-span * 0.7, -span * 0.7]], ["IV", [span * 0.7, -span * 0.7]]];
      names.forEach(function (n) {
        g.text(n[0], n[1], { size: 14, weight: n[0] === q ? 800 : 500, col: n[0] === q ? c.ink : c.muted });
      });
      if (a === null) return g.dot([0, 0], { col: c.ink });
      var r = P.abs(z),
        ray = P.arctanRatio(z);
      g.ring(r, { dash: [4, 4], col: c.muted });
      if (st.raw && ray !== null && t > 0) {
        var end = [Math.cos(ray) * span * 0.9, Math.sin(ray) * span * 0.9];
        g.line([0, 0], lerp([0, 0], end, t), { col: c.muted, dash: [6, 5], w: 2 });
        if (t > 0.98) g.text("arctan(b \u00f7 a) alone", end, { dy: -12, size: 11, col: c.muted });
      }
      g.arrow([0, 0], z, { col: c.ink });
      if (t > 0) g.arc(Math.min(Math.max(r * 0.45, 0.7), 1.6), 0, a * t, { col: c.blue, w: 3 });
      g.dot(z, { col: c.ink });
      g.text("z = " + P.cx(z), z, { dy: z[1] >= 0 ? -14 : 16 });
      if (t > 0.98) g.text(P.ang(a).replace(" rad", ""), P.fromPolar(Math.min(Math.max(r * 0.45, 0.7), 1.6) + 0.6, a / 2), { size: 12, weight: 800, col: c.blue });
    },
  });
  function polarSpec(z) {
    var a = P.arg(z),
      raw = P.arctanRatio(z),
      q = P.quadrant(z),
      s = { ref: "4.3", scene: { pts: { z: z }, raw: true, span: 6 } };
    function angOpt(v) {
      return opt(P.ang(v), ga(v), Math.abs(v - a) < 1e-9);
    }
    s.prompt = "z = " + P.cx(z) + ". What is its principal argument?";
    var wrong;
    if (q === "axis") {
      s.id = "axis";
      s.short = "Imaginary axis";
      wrong = [angOpt(-a), opt("No argument exists", null, false)];
      s.rule = rule("Imaginary axis", ["Principal argument", "Quadrant III"], 0);
      s.why =
        "On the imaginary axis a = 0, so " + V("b") + " divided by " + V("a") + " does not exist, yet the point still has a direction: " + (a > 0 ? "straight up, a quarter turn counterclockwise" : "straight down, a quarter turn clockwise") + ", so Arg(" + V("z") + ") = " + P.angHTML(a) + ". Only 0 has no argument.";
    } else if (z[1] === 0 && z[0] < 0) {
      s.id = "negreal";
      s.short = "Principal argument";
      wrong = [angOpt(-a), angOpt(0)];
      s.rule = rule("Principal argument", ["Quadrants I and IV", "Quadrant III"], 1);
      s.why =
        "The principal argument is always between " + MINUS + "π and π, and a half turn counts as π, never " + MINUS + "π. A negative real number points straight left, half a turn from the positive real axis, so its principal argument is " + P.angHTML(a) + ", not " + MINUS + "π and not 0.";
    } else if (q === "I" || q === "IV") {
      s.id = "quad14";
      s.short = "Quadrants I and IV";
      wrong = [angOpt(-a), angOpt(PI - a)];
      s.rule = rule("Quadrants I and IV", ["Quadrant II", "Quadrant III"], 0);
      s.why =
        "With " + V("a") + " > 0 the value arctan(" + V("b") + " divided by " + V("a") + ") is already between " + MINUS + "π and π, so Arg(" + V("z") + ") = " + P.angHTML(a) + " with no correction. Turning the other way, or measuring from the imaginary axis, gives the other values.";
    } else {
      var third = q === "III" ? a + 2 * PI : -raw;
      s.id = q === "II" ? "quad2" : "quad3";
      s.short = "Quadrant " + q;
      wrong = [angOpt(raw), angOpt(third)];
      s.rule = q === "II" ? rule("Quadrant II", ["Quadrants I and IV", "Quadrant III"], 1) : rule("Quadrant III", ["Quadrant II", "Quadrants I and IV"], 2);
      s.why =
        "arctan(" + V("b") + " divided by " + V("a") + ") alone gives " + P.angHTML(raw) + ", which points into the wrong quadrant. In quadrant " + q + " the rule " + (q === "II" ? "adds π" : "subtracts π") + " and gives " + P.angHTML(a) + ", between " + MINUS + "π and π. " +
        (q === "III" ? P.angHTML(third) + " is the same direction but lies outside the interval." : "Leaving the ratio uncorrected, or using its sign-flipped value, is the slip.");
    }
    s.opts = [angOpt(a)].concat(wrong);
    return s;
  }
  function polarFixed() {
    var a = polarSpec([-4, 3]),
      b = polarSpec([-3, -3]),
      c = polarSpec([0, -2]),
      d = polarSpec([-3, 0]);
    a.id = "polar-quad2";
    b.id = "polar-quad3";
    c.id = "polar-axis";
    d.id = "polar-negreal";
    a.opts = [a.opts[1], a.opts[0], a.opts[2]];
    b.opts = [b.opts[1], b.opts[2], b.opts[0]];
    c.opts = [c.opts[0], c.opts[1], c.opts[2]];
    d.opts = [d.opts[2], d.opts[0], d.opts[1]];
    return [a, b, c, d];
  }
  function polarGen() {
    function v() {
      return rnd(11) - 5;
    }
    var z = [v(), v()],
      r = rnd(10);
    if (r < 2) z = [0, pick([-3, -2, 2, 3])];
    else if (r < 4) z = [-(1 + rnd(5)), 0];
    if (!z[0] && !z[1]) return null;
    var s = polarSpec(z);
    s.id = "gen-" + s.id;
    return s;
  }
  register(polar, { id: "polar", title: "4.3 Polar form", section: sectionOf("polar") }, polarFixed(), polarGen);

  /* ================= 4.4 Multiply and turn ================= */
  var product = bench({
    id: "product",
    snap: 0.5,
    defaults: function () {
      return { mode: "mul", pts: { z: [1, 1], w: [0, 2] } };
    },
    visible: function () {
      return ["z", "w"];
    },
    span: function (st) {
      return st.mode === "mul" ? 8.5 : 6.5;
    },
    handles: ["z", "w"].map(function (name) {
      return {
        name: name,
        get: function (st) {
          return st.pts[name];
        },
        set: function (st, p) {
          var lim = 2,
            v = [clamp(snap(p[0], 0.5), -lim, lim), clamp(snap(p[1], 0.5), -lim, lim)];
          if (name === "w" && !v[0] && !v[1]) v = st.pts.w;
          st.pts[name] = v;
        },
        label: function (st) {
          return "Point " + name + " = " + P.cx(st.pts[name]) + ".";
        },
      };
    }),
    read: function (f, st) {
      st.mode = f.querySelector("[data-view]").value;
    },
    write: function (f, st) {
      f.querySelector("[data-view]").value = st.mode;
    },
    rows: function (st) {
      var z = st.pts.z,
        w = st.pts.w;
      if (!P.abs(z)) return [["z", "0: no direction to turn"]];
      var res = st.mode === "mul" ? P.mul(z, w) : P.div(z, w);
      return [["z", P.polarText(P.abs(z), P.arg(z))], ["w", P.polarText(P.abs(w), P.arg(w))], [st.mode === "mul" ? "z \u00b7 w" : "z \u00f7 w", P.polarText(P.abs(res), P.arg(res))]];
    },
    draw: function (g, st) {
      var z = st.pts.z,
        w = st.pts.w,
        t = st.t,
        c = g.c;
      if (!P.abs(z) || !P.abs(w)) return;
      var res = st.mode === "mul" ? P.mul(z, w) : P.div(z, w),
        t1 = P.arg(z),
        t2 = P.arg(w),
        tr = st.mode === "mul" ? t1 + t2 : t1 - t2;
      g.arrow([0, 0], z, { col: c.ink });
      if (!st.hideW) g.arrow([0, 0], w, { col: c.muted, w: 1.5 });
      g.arc(0.7, 0, t1, { col: c.muted, w: 2 });
      g.dot(z, { col: c.ink });
      g.text("z", z, { dy: -12, weight: 800 });
      if (!st.hideW) g.dot(w, { r: 4, col: c.muted });
      if (!st.hideW) g.text("w", w, { dy: -12, col: c.muted, weight: 800 });
      if (t > 0) {
        if (!st.hideW) g.arc(1.1, 0, t2, { col: c.muted, dash: [4, 3], w: 1.5 });
        g.ring(P.abs(res), { col: c.muted, dash: [4, 4], w: 1 });
        g.arc(1.1, t1, t1 + (tr - t1) * t, { col: c.blue, w: 3 });
        g.arrow([0, 0], res, { col: c.blue, w: 3, t: t });
      }
      if (t > 0.98) {
        g.dot(res, { r: 6, col: c.blue });
        g.text(st.mode === "mul" ? "z \u00b7 w" : "z \u00f7 w", res, { dy: -14, col: c.blue, weight: 800 });
      }
    },
  });
  function polarPt(r, a) {
    return P.fromPolar(r, a);
  }
  function polOpt(r, a, tr, ta) {
    return opt(P.polarText(r, a), gp(polarPt(r, a)), Math.abs(r - tr) < 1e-9 && Math.abs(a - ta) < 1e-9);
  }
  // "Which w turns z a quarter turn and keeps its length?"
  function turnSpec(z) {
    var cands = [[1, 1], [0, 1], [0, -1]],
      good = P.mul(z, [0, 1]);
    return {
      ref: "4.4",
      id: "turn",
      short: "Pure turn",
      prompt: "Which w turns z = " + P.cx(z) + " a quarter turn counterclockwise and keeps its length?",
      scene: { mode: "mul", pts: { z: z, w: [0, 1] }, hideW: true, span: 5 },
      opts: cands.map(function (v) {
        var r = P.mul(z, v);
        return opt(P.cx(v), gp(r), Math.abs(P.abs(r) - P.abs(z)) < 1e-9 && Math.abs(P.wrapPi(P.arg(r) - P.arg(z) - PI / 2)) < 1e-9);
      }),
      why:
        "Multiplying adds the angles and multiplies the radii. A quarter turn adds " + P.angHTML(PI / 2) + " to the angle, and keeping the length means the radius of " + V("w") + " is 1, so " + V("w") + " = " + V("i") + " and " + V("z") + V("i") + " = " + P.cx(good) + ". " + P.cx(cands[0]) + " turns the point by only an eighth of a turn and stretches it, and " + P.cx(cands[2]) + " turns it the wrong way.",
      rule: rule("Polar product and quotient", ["Roots of unity", "Triangle inequality"], 0),
    };
  }
  function prodSpec(kind, r1, t1, r2, t2) {
    var z = polarPt(r1, t1),
      w = polarPt(r2, t2),
      s = { ref: "4.4", scene: { mode: kind === "div" ? "div" : "mul", pts: { z: z, w: w } } },
      ra,
      ta,
      wrongA,
      wrongB;
    if (kind === "div") {
      ra = r1 / r2;
      ta = P.wrapPi(t1 - t2);
      wrongA = [r1 * r2, ta];
      wrongB = [ra, P.wrapPi(t1 + t2)];
      s.id = "quotient";
      s.short = "Quotient";
      s.prompt = "z has " + P.polarText(r1, t1) + ". w has " + P.polarText(r2, t2) + ". What are the radius and angle of z \u00f7 w?";
      s.why =
        "To divide, divide the radii and subtract the angles: " + P.num(r1) + " \u00f7 " + P.num(r2) + " = " + P.num(ra) + " and " + P.angHTML(t1) + " " + MINUS + " " + P.angHTML(t2) + " = " + P.angHTML(ta) + ". Multiplying the radii, or adding the angles, treats the quotient like a product.";
      s.rule = rule("Polar product and quotient", ["Roots of unity", "Squared length"], 0);
    } else {
      var past = Math.abs(P.wrapPi(t1 + t2) - (t1 + t2)) > 1e-9;
      ra = r1 * r2;
      ta = P.wrapPi(t1 + t2);
      wrongA = [r1 + r2, ta];
      wrongB = past ? [ra, t1 + t2] : [ra, P.wrapPi(t1 - t2)];
      s.id = past ? "wrap" : "radii";
      s.short = past ? "Angle past π" : "Radii multiply";
      s.prompt = "z has " + P.polarText(r1, t1) + ". w has " + P.polarText(r2, t2) + ". What are the radius and angle of zw?";
      s.why =
        "Radii multiply and angles add: " + P.num(r1) + " \u00d7 " + P.num(r2) + " = " + P.num(ra) + " and " + P.angHTML(t1) + " + " + P.angHTML(t2) + " = " + P.angHTML(t1 + t2) +
        (past ? ", which is past π; subtracting 2π gives the principal angle " + P.angHTML(ta) + ". Adding the radii, or leaving the angle past π, are the slips." : ". Adding the radii, or subtracting the angles, are the slips.");
      s.rule = rule("Polar product and quotient", past ? ["Triangle inequality", "Roots of unity"] : ["De Moivre's formula", "Conjugate of a product"], 0);
    }
    s.opts = [polOpt(ra, ta, ra, ta), polOpt(wrongA[0], wrongA[1], ra, ta), polOpt(wrongB[0], wrongB[1], ra, ta)];
    s.scene.span = Math.max(4.5, Math.ceil(Math.max(r1, r2, ra) * 1.25 + 1));
    return s;
  }
  function prodFixed() {
    var a = prodSpec("mul", 2, PI / 4, 3, PI / 2),
      b = turnSpec([3, 1]),
      c = prodSpec("div", 8, PI, 2, PI / 3),
      d = prodSpec("mul", 2, (3 * PI) / 4, 1, PI / 2);
    a.id = "prod-radii";
    b.id = "prod-turn";
    c.id = "prod-quotient";
    d.id = "prod-wrap";
    // the correct option sits in place 3, 2, 1, 3
    a.opts = [a.opts[2], a.opts[1], a.opts[0]];
    d.opts = [d.opts[1], d.opts[2], d.opts[0]];
    a.rule = rule("Polar product and quotient", ["De Moivre's formula", "Conjugate of a product"], 2);
    d.rule = rule("Polar product and quotient", ["Triangle inequality", "Roots of unity"], 1);
    return [a, b, c, d];
  }
  var ANGLES = [PI / 6, PI / 4, PI / 3, PI / 2, (2 * PI) / 3, (3 * PI) / 4, (5 * PI) / 6, -PI / 6, -PI / 4, -PI / 3, -PI / 2, (-2 * PI) / 3, (-3 * PI) / 4, (-5 * PI) / 6];
  function prodGen() {
    var kind = pick(["mul", "mul", "div", "turn"]),
      r2 = pick([1, 2, 3]),
      r1 = kind === "div" ? r2 * pick([1, 2, 3]) : pick([1, 2, 3]),
      t1 = pick(ANGLES),
      t2 = pick(ANGLES),
      s;
    if (kind === "turn") {
      var z = [rnd(9) - 4, rnd(9) - 4];
      if (!z[0] && !z[1]) return null;
      s = turnSpec(z);
    } else s = prodSpec(kind, r1, t1, r2, t2);
    s.id = "gen-prod-" + s.id;
    return s;
  }
  register(product, { id: "product", title: "4.4 Multiply and turn", section: sectionOf("product") }, prodFixed(), prodGen);

  /* ================= 4.4–4.5 de Moivre: powers and roots ================= */
  var WORD = ["", "One", "Two", "Three", "Four", "Five", "Six"],
    SHAPE = ["", "", "a pair of opposite points", "the corners of an equilateral triangle", "the corners of a square", "the corners of a regular pentagon", "the corners of a regular hexagon"];
  var demoivre = bench({
    id: "demoivre",
    snap: 0.25,
    defaults: function () {
      return { mode: "pow", n: 3, pts: { z: [1, 0.5] } };
    },
    visible: function () {
      return ["z"];
    },
    span: function () {
      return 4.5;
    },
    handles: [
      {
        name: "z",
        get: function (st) {
          return st.pts.z;
        },
        set: function (st, p) {
          var q = [snap(p[0], 0.25), snap(p[1], 0.25)],
            lo = 0.5,
            hi = st.mode === "pow" ? 1.25 : 4,
            r = Math.hypot(q[0], q[1]);
          if (r < lo) q = r ? [(q[0] / r) * lo, (q[1] / r) * lo] : [lo, 0];
          if (r > hi) q = [(q[0] / r) * hi, (q[1] / r) * hi];
          st.pts.z = q;
        },
        label: function (st) {
          return "Point z = " + P.cx(st.pts.z) + ".";
        },
      },
    ],
    read: function (f, st) {
      st.mode = f.querySelector("[data-view]").value;
      st.n = +f.querySelector("[data-n]").value;
      var z = st.pts.z,
        r = Math.hypot(z[0], z[1]),
        hi = st.mode === "pow" ? 1.25 : 4;
      if (r > hi) st.pts.z = [(z[0] / r) * hi, (z[1] / r) * hi];
    },
    write: function (f, st) {
      f.querySelector("[data-view]").value = st.mode;
      f.querySelector("[data-n]").value = st.n;
      var o = f.querySelector('[data-val="n"]');
      if (o) o.textContent = st.n;
    },
    rows: function (st) {
      var z = st.pts.z,
        n = st.n,
        r = P.abs(z);
      if (st.mode === "pow") {
        var zn = P.pow(z, n);
        return [["z", P.polarText(r, P.arg(z))], ["z" + sup(n) + " radius", P.num(Math.pow(r, n))], ["z" + sup(n) + " angle", P.num(n * P.arg(z)) + " rad, principal " + P.num(P.arg(zn)) + " rad"], ["z" + sup(n), P.cx(zn)]];
      }
      return [["z", P.polarText(r, P.arg(z))], ["Number of roots", String(n)], ["Radius of each root", P.num(Math.pow(r, 1 / n))], ["Angle between roots", P.num((2 * PI) / n) + " rad (" + deg((2 * PI) / n) + ")"], ["First root w\u2080", P.cx(P.roots(z, n)[0])]];
    },
    draw: function (g, st, span) {
      var z = st.pts.z,
        n = st.n,
        t = st.t,
        c = g.c,
        r = P.abs(z),
        a = P.arg(z),
        i;
      if (st.mode === "pow") {
        g.ring(1, { col: c.muted, dash: [3, 4], w: 1 });
        var last = 1 + (n - 1) * t;
        if (t > 0) {
          var prev = z;
          for (var u = 1; u <= (last - 1) * 16; u++) {
            var tau = 1 + u / 16,
              nxt = P.fromPolar(Math.pow(r, tau), a * tau);
            g.line(prev, nxt, { col: c.blue, w: 2.5 });
            prev = nxt;
          }
        }
        g.arrow([0, 0], z, { col: c.ink });
        for (i = 1; i <= n; i++) {
          if (i > last + 1e-9) break;
          var pz = P.fromPolar(Math.pow(r, i), a * i);
          g.dot(pz, { r: i === n ? 6 : 4, col: i === 1 ? c.ink : c.blue });
          g.text(i === 1 ? "z" : "z" + sup(i), pz, { dy: -13, col: i === 1 ? c.ink : c.blue, weight: 800 });
        }
        return;
      }
      var R = Math.pow(r, 1 / n),
        rs = P.roots(z, n);
      g.ring(R, { col: c.muted, dash: [5, 4] });
      if (r <= span * 0.92) {
        g.line([0, 0], z, { col: c.muted, dash: [5, 4], w: 1.5 });
        g.dot(z, { col: c.ink });
        g.text("z = " + P.cx(z), z, { dy: -14 });
      } else {
        var d = P.fromPolar(span * 0.88, a);
        g.arrow(P.fromPolar(span * 0.62, a), d, { col: c.ink });
        g.text("z is off the picture: follow the arrow", [0, span * 0.9], { size: 11, col: c.muted });
      }
      var shown = Math.ceil(t * n - 1e-9);
      if (t > 0) {
        g.dot(rs[0], { r: 6, col: c.blue });
        g.text("w\u2080", rs[0], { dy: -14, col: c.blue, weight: 800 });
      }
      for (i = 1; i < n; i++) {
        if (i >= shown) break;
        g.dot(rs[i], { r: 5, col: c.blue });
        g.text("w" + SUB[i], rs[i], { dy: -14, col: c.blue, weight: 800 });
      }
      if (shown >= 2) for (i = 0; i < Math.min(shown, n); i++) {
        var nx = (i + 1) % n;
        if (nx < shown || (nx === 0 && shown === n)) g.line(rs[i], rs[nx], { col: c.blue, w: 1.5 });
      }
      if (t > 0.98) {
        var a0 = P.arg(rs[0]);
        g.arc(R * 0.5, a0, a0 + (2 * PI) / n, { col: c.blue, w: 2 });
        g.text(P.ang((2 * PI) / n), P.fromPolar(R * 0.5 + 0.4, a0 + PI / n), { size: 11, col: c.blue, weight: 800 });
      }
    },
  });
  function demoSpec(kind, p) {
    var s = { ref: "4.4\u20134.5", scene: { mode: "pow", n: p.n, pts: { z: p.z || [1, 0] } } };
    if (kind === "power") {
      var rr = p.r,
        th = p.t,
        n = p.n,
        R = Math.pow(rr, n),
        T = P.wrapPi(n * th);
      s.id = "power";
      s.short = "Power";
      s.scene.pts.z = polarPt(rr, th);
      s.scene.span = Math.max(3, Math.ceil(R * 1.2 + 1));
      s.prompt = "z has " + P.polarText(rr, th) + ". What are the radius and angle of z" + sup(n) + "?";
      s.opts = [polOpt(R, T, R, T), polOpt(rr * n, T, R, T), polOpt(R, th, R, T)];
      s.why =
        "De Moivre's formula raises the radius to the power and multiplies the angle: " + P.num(rr) + "<sup>" + n + "</sup> = " + P.num(R) + " and " + n + " \u00d7 " + P.angHTML(th) + " = " + P.angHTML(n * th) +
        (Math.abs(n * th - T) > 1e-9 ? ", which is " + P.angHTML(T) + " once brought between " + MINUS + "π and π" : "") + ". Multiplying the radius by " + n + " instead of raising it to the power " + n + ", or leaving the angle alone, are the slips.";
      s.rule = rule("De Moivre's formula", ["Polar product and quotient", "Roots of a complex number"], 1);
    } else if (kind === "wrap") {
      var nn = p.n,
        tt = p.t,
        Tw = P.wrapPi(nn * tt);
      s.id = "wrap";
      s.short = "Principal angle of a power";
      s.scene.pts.z = polarPt(1, tt);
      s.scene.span = 2;
      s.prompt = "z has radius 1 and angle " + P.ang(tt) + ". What is the principal argument of z" + sup(nn) + "?";
      s.opts = [numOpt(P.ang(Tw), Tw, Tw, ga(Tw)), numOpt(P.ang(nn * tt), nn * tt, Tw, ga(nn * tt)), numOpt(P.ang(tt / nn), tt / nn, Tw, ga(tt / nn))];
      s.why =
        "The angle is multiplied by " + nn + ": " + nn + " \u00d7 " + P.angHTML(tt) + " = " + P.angHTML(nn * tt) + ", which is past π, so subtract 2π to land between " + MINUS + "π and π: " + P.angHTML(Tw) + ". " + P.angHTML(nn * tt) + " points the same way but is not the principal argument, and dividing the angle by " + nn + " belongs to roots, not powers.";
      s.rule = rule("De Moivre's formula", ["Roots of unity", "Conjugate of a product"], 0);
    } else if (kind === "count") {
      var cnt = p.n,
        rad = Math.pow(P.abs(p.z), 1 / cnt),
        others = [1, cnt === 2 ? 3 : 2];
      s.id = "count";
      s.short = "How many roots";
      s.scene.mode = "root";
      s.scene.span = Math.max(3.5, Math.ceil(rad * 1.6 + 1));
      s.prompt = "w" + sup(cnt) + " = " + P.cx(p.z) + ". How many solutions w does this have, and what shape do they make?";
      s.opts = [cnt, others[0], others[1]].map(function (m) {
        return opt(m === 1 ? "One solution" : WORD[m] + " solutions, " + SHAPE[m], null, m === P.roots(p.z, cnt).length);
      });
      s.why =
        "A number that is not 0 has exactly " + cnt + " roots of this order. They share the radius " + P.num(rad) + " and are spaced " + P.angHTML((2 * PI) / cnt) + " apart round the circle, so they make " + SHAPE[cnt] + ". The root sign alone picks out one of them; the equation asks for all of them.";
      s.rule = rule("Roots of a complex number", ["De Moivre's formula", "Roots of unity"], 0);
    } else {
      var m2 = p.n,
        R0 = p.r,
        ph = p.t,
        z0 = polarPt(Math.pow(R0, m2), P.wrapPi(m2 * ph)),
        step = (2 * PI) / m2,
        w0 = polarPt(R0, ph),
        nextRoot = P.mul(w0, polarPt(1, step));
      s.id = "next";
      s.short = "Next root";
      s.scene.mode = "root";
      s.scene.pts.z = z0;
      s.scene.span = Math.max(3, Math.ceil(R0 * 2.2 + 1));
      s.scene.caption = "z = " + P.cx(z0);
      s.prompt = "The solutions of w" + sup(m2) + " = z are spaced evenly round a circle. The first, w\u2080, has " + P.polarText(R0, ph) + ". Multiply w\u2080 by which number to reach the next solution counterclockwise?";
      s.opts = [[1, step], [1, PI / m2], [R0, step]].map(function (cd) {
        return opt(P.polarText(cd[0], cd[1]), gp(P.mul(w0, polarPt(cd[0], cd[1]))), P.near(P.mul(w0, polarPt(cd[0], cd[1])), nextRoot));
      });
      s.why =
        "All the roots follow from one by multiplying by a root of unity. The next root counterclockwise is " + P.angHTML(step) + " further round, so multiply by the number of radius 1 and angle " + P.angHTML(step) + ": the next solution is " + P.cx(nextRoot) + ". An angle of " + P.angHTML(PI / m2) + " is only half a step, and radius " + P.num(R0) + " would leave the circle of roots.";
      s.rule = rule("Roots of unity", ["De Moivre's formula", "Polar product and quotient"], 1);
    }
    return s;
  }
  function demoFixed() {
    var a = demoSpec("power", { r: 2, t: PI / 6, n: 3 }),
      b = demoSpec("wrap", { t: (2 * PI) / 5, n: 3 }),
      c = demoSpec("count", { n: 4, z: [-4, 0] }),
      d = demoSpec("next", { n: 3, r: 2, t: PI / 3 });
    a.id = "dm-power";
    b.id = "dm-wrap";
    c.id = "dm-roots";
    d.id = "dm-next";
    a.opts = [a.opts[1], a.opts[0], a.opts[2]];
    b.opts = [b.opts[1], b.opts[2], b.opts[0]];
    c.opts = [c.opts[0], c.opts[1], c.opts[2]].sort(function (x, y) { return x.t < y.t ? -1 : 1; });
    d.opts = [d.opts[2], d.opts[0], d.opts[1]];
    return [a, b, c, d];
  }
  function demoGen() {
    var kind = pick(["power", "power", "wrap", "count", "next"]),
      p;
    if (kind === "power") {
      var rn = pick([[2, 2], [2, 3], [3, 2], [1.5, 2]]);
      p = { r: rn[0], n: rn[1], t: pick(ANGLES) };
    } else if (kind === "wrap") {
      p = { n: 3 + rnd(3), t: pick(ANGLES) };
      if (Math.abs(P.wrapPi(p.n * p.t) - p.n * p.t) < 1e-9) return null;
    } else if (kind === "count") {
      var cn = 3 + rnd(4);
      p = { n: cn, z: [(rnd(2) ? 1 : -1) * (1 + rnd(3)), pick([0, 0, 1, -1, 2])] };
    } else {
      var m = 3 + rnd(4),
        ks = [];
      for (var q = -11; q <= 12; q++) if (q !== 0 && (q * PI * m) / 12 > -PI + 1e-9 && (q * PI * m) / 12 <= PI + 1e-9) ks.push((q * PI) / 12);
      if (!ks.length) return null;
      p = { n: m, r: pick([1.5, 2, 3]), t: pick(ks) };
    }
    var s = demoSpec(kind, p);
    s.id = "gen-dm-" + s.id;
    return s;
  }
  register(demoivre, { id: "demoivre", title: "4.4\u20134.5 de Moivre: powers and roots", section: sectionOf("demoivre") }, demoFixed(), demoGen);

  /* ================= 4.6 Euler's formula and the exponential ================= */
  var euler = bench({
    id: "euler",
    snap: PI / 12,
    defaults: function () {
      return { x: 0, y: PI / 3, sweep: null };
    },
    visible: function () {
      return ["y"];
    },
    span: function (st) {
      return Math.max(1.6, Math.exp(st.x) * 1.3);
    },
    handles: [
      {
        name: "y",
        get: function (st) {
          return P.fromPolar(Math.exp(st.x), st.y);
        },
        set: function (st, p) {
          if (Math.hypot(p[0], p[1]) > 1e-6) st.y = P.wrapPi(snap(Math.atan2(p[1], p[0]), PI / 12));
        },
        nudge: function (st, d, big) {
          var k = (d[0] + d[1] > 0 ? 1 : -1) * (big ? PI / 4 : PI / 12);
          st.y = P.wrapPi(snap(st.y + k, PI / 12));
        },
        label: function (st) {
          return "Angle marker at y = " + P.ang(st.y) + " radians.";
        },
      },
    ],
    read: function (f, st) {
      st.x = +f.querySelector("[data-x]").value / 4;
      st.y = (+f.querySelector("[data-y]").value * PI) / 12;
    },
    write: function (f, st) {
      f.querySelector("[data-x]").value = Math.round(st.x * 4);
      f.querySelector("[data-y]").value = Math.round((st.y * 12) / PI);
      var ox = f.querySelector('[data-val="x"]'),
        oy = f.querySelector('[data-val="y"]');
      if (ox) ox.textContent = P.num(st.x);
      if (oy) oy.textContent = P.ang(st.y);
    },
    rows: function (st) {
      var p = P.exp([st.x, st.y]);
      return [["Radius e to the x", P.num(Math.exp(st.x))], ["cos y, sin y", "(" + P.num(Math.cos(st.y)) + ", " + P.num(Math.sin(st.y)) + ")"], ["Point e to the (x + iy)", "(" + P.num(p[0]) + ", " + P.num(p[1]) + ")"]];
    },
    draw: function (g, st) {
      var t = st.t,
        c = g.c,
        e = Math.exp(st.x),
        y = st.sweep == null ? st.y : st.sweep,
        yy = st.challenge ? y * t : st.y,
        p = P.fromPolar(e, st.y);
      g.ring(1, { col: c.ink, w: 1.5 });
      if (Math.abs(st.x) > 1e-9 && (!st.challenge || t > 0)) g.ring(e, { col: c.blue, dash: [5, 4], w: 1.5 });
      if (!st.challenge || t > 0) {
        g.arc(Math.min(0.45, e * 0.45), 0, yy, { col: c.blue, w: 2.5 });
        var shown = P.fromPolar(e, yy);
        g.line([0, 0], shown, { col: c.blue, w: 1.5 });
        if (t > 0.98 || !st.challenge) {
          g.line([0, 0], [p[0], 0], { col: c.blue, w: 4 });
          g.line([p[0], 0], p, { col: c.blue, w: 4 });
          g.dot(p, { r: 6, col: c.blue });
          g.text(Math.abs(st.x) > 1e-9 ? "eˣ cos y" : "cos y", [p[0] / 2, 0], { dy: p[1] >= 0 ? 14 : -14, size: 11, col: c.blue, weight: 800 });
          g.text(Math.abs(st.x) > 1e-9 ? "eˣ sin y" : "sin y", [p[0], p[1] / 2], { dx: p[0] >= 0 ? 38 : -38, size: 11, col: c.blue, weight: 800 });
        } else g.dot(shown, { r: 5, col: c.blue });
      }
    },
  });
  function pointText(p) {
    return "(" + P.num(p[0]) + ", " + P.num(p[1]) + ")";
  }
  function eulerSpec(kind, p) {
    var s = { ref: "4.6", scene: { x: 0, y: p.y, sweep: p.y, span: 1.6 } };
    function ptOpt(q, truth) {
      return opt(pointText(q), gp(q), pointText(q) === pointText(truth) && Math.abs(q[0] - truth[0]) < 5e-3 && Math.abs(q[1] - truth[1]) < 5e-3);
    }
    if (kind === "coords") {
      var th = p.y,
        tr = [Math.cos(th), Math.sin(th)];
      s.id = "coords";
      s.short = "Coordinates";
      s.scene.caption = "θ = " + P.ang(th);
      s.prompt = "θ = " + P.ang(th) + " (in radians). Where is e^(iθ) on the plane?";
      s.opts = [ptOpt(tr, tr), ptOpt([Math.sin(th), Math.cos(th)], tr), ptOpt([-Math.cos(th), Math.sin(th)], tr)];
      s.why =
        "Euler's formula says " + V("e") + "<sup>" + V("iθ") + "</sup> = cos " + V("θ") + " + " + V("i") + " sin " + V("θ") + ", the point (cos " + V("θ") + ", sin " + V("θ") + ") on the circle of radius 1. Here that is " + pointText(tr) + ". Swapping cosine and sine, or giving cosine the wrong sign, puts the point in the wrong place.";
      s.rule = rule("Euler's formula", ["Exponential series", "Cosine and sine of z"], 0);
    } else if (kind === "radians") {
      var r = p.y,
        tr2 = [Math.cos(r), Math.sin(r)],
        dg = [Math.cos((r * PI) / 180), Math.sin((r * PI) / 180)];
      s.id = "radians";
      s.short = "Radians";
      s.scene.caption = "θ = " + P.num(r) + " (radians)";
      s.prompt = "θ = " + P.num(r) + " (in radians). Which point is e^(iθ)?";
      s.opts = [ptOpt(tr2, tr2), ptOpt(dg, tr2), ptOpt([tr2[1], tr2[0]], tr2)];
      s.why =
        "Euler's formula takes radians, so θ = " + P.num(r) + " means " + P.num(r) + " radians, about " + deg(r) + " round from the positive real axis, and " + V("e") + "<sup>" + V("iθ") + "</sup> = " + pointText(tr2) + ". Reading " + P.num(r) + " as degrees puts the point almost at 1.";
      s.rule = rule("Euler's formula", ["De Moivre's formula", "Roots of unity"], 1);
    } else if (kind === "size") {
      var x = p.x,
        sz = Math.exp(x),
        a1 = Math.exp(p.y),
        a2 = Math.exp(x + p.y);
      s.id = "size";
      s.short = "Size of the exponential";
      s.scene.x = x;
      s.scene.caption = "z = " + P.cx([x, p.y]);
      s.scene.span = Math.max(1.6, sz * 1.3);
      s.prompt = "z = " + P.cx([x, p.y]) + ". How far from 0 is e^z?";
      s.opts = [numOpt(P.num(a2), a2, sz, gr(a2)), numOpt(P.num(a1), a1, sz, gr(a1)), numOpt(P.num(sz), sz, sz, gr(sz))];
      s.why =
        "In " + V("e") + "<sup>" + V("x") + " + " + V("iy") + "</sup> the real part " + V("x") + " sets the radius and the imaginary part " + V("y") + " only turns the point, so |" + V("e") + "<sup>" + V("z") + "</sup>| = " + V("e") + "<sup>" + P.num(x) + "</sup> = " + P.num(sz) + ". Using " + V("y") + ", or " + V("x") + " + " + V("y") + ", as the exponent confuses the turn with the size.";
      s.rule = rule("Exponential of a complex number", ["Cosine and sine of z", "Exponential series"], 0);
    } else {
      var a = p.y,
        plus = a + (p.k || 1) * 2 * PI,
        half = a + PI;
      s.id = "period";
      s.short = "Angle repeats";
      s.scene.sweep = plus;
      s.scene.caption = "y = " + P.ang(a);
      s.prompt = "e^(iy) with y = " + P.ang(a) + " marks a point on the circle. Which other y marks the same point?";
      function samePoint(v) {
        return Math.abs(Math.cos(v) - Math.cos(a)) < 1e-9 && Math.abs(Math.sin(v) - Math.sin(a)) < 1e-9;
      }
      s.opts = [plus, half, -a].map(function (v) {
        return opt(P.ang(v), ga(v), samePoint(v));
      });
      s.why =
        "The angle repeats after every full turn: " + V("e") + "<sup>" + V("i") + "(" + V("y") + " " + ((p.k || 1) > 0 ? "+" : MINUS) + " 2π)</sup> = " + V("e") + "<sup>" + V("iy") + "</sup>, so " + P.angHTML(a) + " and " + P.angHTML(plus) + " give one point. A half turn, " + P.angHTML(half) + ", gives the opposite point, and " + P.angHTML(-a) + " is the mirror image.";
      s.rule = rule("Exponential of a complex number", ["Roots of unity", "Conjugate of a product"], 1);
    }
    return s;
  }
  function eulerFixed() {
    var a = eulerSpec("coords", { y: (5 * PI) / 6 }),
      b = eulerSpec("radians", { y: 3 }),
      c = eulerSpec("size", { x: -1, y: 6 }),
      d = eulerSpec("period", { y: PI / 3 });
    a.id = "euler-coords";
    b.id = "euler-radians";
    c.id = "euler-size";
    d.id = "euler-period";
    a.opts = [a.opts[2], a.opts[0], a.opts[1]];
    b.opts = [b.opts[0], b.opts[1], b.opts[2]];
    c.opts = [c.opts[0], c.opts[1], c.opts[2]];
    d.opts = [d.opts[2], d.opts[0], d.opts[1]];
    return [a, b, c, d];
  }
  function eulerGen() {
    var kind = pick(["coords", "coords", "radians", "size", "period"]),
      p;
    if (kind === "coords") p = { y: ((rnd(23) - 11) * PI) / 6 };
    else if (kind === "radians") p = { y: 1 + rnd(5) };
    else if (kind === "size") p = { x: pick([-2, -1, 1, 2]), y: 2 + rnd(6) };
    else p = { y: ((rnd(11) - 5) * PI) / 6, k: rnd(2) ? 1 : -1 };
    if (kind === "coords") p.y = P.wrapPi(p.y);
    if (kind === "period" && p.y === 0) return null;
    var s = eulerSpec(kind, p);
    s.id = "gen-euler-" + s.id;
    return s;
  }
  register(euler, { id: "euler", title: "4.6 Euler's formula", section: sectionOf("euler") }, eulerFixed(), eulerGen);

  /* ================= 4.6 Phasors and impedance ================= */
  var CYCLE_STEPS = 24,
    OMEGA_MIN = 20,
    OMEGA_MAX = 80;

  function waveArrows(st) {
    var w1 = P.fromPolar(st.a, 0),
      w2 = P.fromPolar(st.b, st.phase);
    return { w1: w1, w2: w2, total: P.add(w1, w2) };
  }
  function seriesAt(st, omega) {
    return P.seriesImpedance(st.r, st.l, st.cap, omega);
  }
  function waveTime(st) {
    return P.period(st.omega) * (st.challenge ? st.t : st.step / CYCLE_STEPS);
  }
  function ms(t) {
    return P.num(t * 1000) + " ms";
  }
  function ohms(z) {
    return P.cx(z) + " Ω";
  }
  function drawWave(g, st, span, view) {
    var c = g.c,
      w = waveArrows(st),
      time = waveTime(st),
      period = P.period(st.omega),
      w1 = P.phasorAt(w.w1, st.omega, time),
      w2 = P.phasorAt(w.w2, st.omega, time),
      total = P.add(w1, w2),
      shown = !st.challenge || st.t > 0;
    g.arrow([0, 0], w1);
    g.arrow(shown ? w1 : [0, 0], shown ? total : w2, { dash: [5, 3] });
    if (shown) {
      if (st.a && st.b) g.arrow([0, 0], total, { col: c.blue, w: 3 });
      g.line(total, [total[0], 0], { col: c.blue, dash: [3, 3] });
      g.dot([total[0], 0], { col: c.blue, r: 4 });
    }
    if (!st.challenge) {
      g.ring(span * 0.83, { col: c.line, dash: [3, 5] });
      g.dot(P.fromPolar(span * 0.83, st.omega * time), { hollow: true, col: c.blue });
    }
    var top = view.planeH / (2 * view.s),
      edge = view.w / (2 * view.s);
    g.text(st.a ? "W₁ solid · W₂ dashed" : "W₂ dashed", [-edge, top], { align: "left", dx: 14, dy: 17 });
    if (shown) g.text("|W| = " + P.num(P.abs(w.total)) + " V", [edge, top], { align: "right", dx: -14, dy: 17 });

    // Plot the real part from the start of the period up to the shared time marker.
    var left = (30 - view.w / 2) / view.s,
      right = (view.w / 2 - 22) / view.s,
      middle = (view.planeH / 2 - (view.planeH + view.h - 18) / 2) / view.s,
      height = (view.h - view.planeH - 65) / (2 * view.s),
      scale = height / Math.max(4, P.abs(w.total));
    function sample(t) {
      return [left + (right - left) * t / period, middle + P.phasorAt(w.total, st.omega, t)[0] * scale];
    }
    g.line([left, middle], [right, middle], { col: c.muted, w: 1 });
    g.line([left, middle - height], [left, middle + height], { col: c.muted, w: 1 });
    g.text("Wave from the real part", [left, middle + height], { align: "left", dy: -16 });
    g.text("0", [left, middle - height], { align: "left", dy: 8, col: c.muted });
    g.text(ms(period), [right, middle - height], { align: "right", dy: 8, col: c.muted });
    if (!shown) return;
    var last = sample(0),
      steps = Math.ceil(96 * time / period);
    for (var k = 1; k <= steps; k++) {
      var next = sample(time * k / steps);
      g.line(last, next, { col: c.blue, w: 2.5 });
      last = next;
    }
    g.dot(last, { col: c.blue, r: 4 });
    g.text(P.num(total[0]) + " V", [right, middle + height], { align: "right", dy: -16 });
  }
  function drawImpedance(g, st, view) {
    var c = g.c,
      sweep = st.startOmega != null,
      omega = sweep ? st.startOmega + (st.omega - st.startOmega) * st.t : st.omega,
      z = seriesAt(st, omega),
      tip = P.add(z.resistor, z.coil),
      top = view.planeH / (2 * view.s),
      edge = view.w / (2 * view.s);
    // For the series question, build the chain one part at a time.
    var join = st.challenge && !sweep ? 3 * st.t : 3;
    g.arrow([0, 0], z.resistor, { t: clamp(join, 0, 1) });
    g.arrow(z.resistor, tip, { w: 5, t: clamp(join - 1, 0, 1) });
    if (join > 2) {
      // The capacitor doubles back along the coil. Separate their strokes with a paper gap.
      g.line(tip, lerp(tip, z.total, clamp(join - 2, 0, 1)), { col: c.paper, w: 3 });
      g.arrow(tip, z.total, { col: c.muted, dash: [4, 3], t: clamp(join - 2, 0, 1) });
      if (st.t > 0 || !st.challenge) {
        g.arrow([0, 0], z.total, { col: c.blue, w: 3, t: clamp(join - 2, 0, 1) });
        if (sweep) g.arrow([0, 0], z.capacitor, { col: c.blue, dash: [4, 3] });
      }
    }
    if (join > 1) g.text("Coil", lerp(z.resistor, tip, 0.5), { dx: -9, align: "right" });
    if (join > 2) g.text("Capacitor", lerp(tip, z.total, 0.5), { dx: 9, align: "left" });
    if (!st.challenge) g.dot(tip, { r: 5, hollow: true, col: c.ink });
    g.text("ω = " + P.num(omega) + " rad/s", [-edge, top], { align: "left", dx: 14, dy: 18, weight: 800 });
    if (join > 2 && (!st.challenge || st.t > 0)) {
      g.text("Z = " + ohms(z.total), [edge, top], { align: "right", dx: -14, dy: 18, weight: 800 });
    }
    if (sweep) {
      g.text("Coil " + ohms(z.coil), [0, -top], { dy: 12 });
      g.text("Capacitor " + ohms(z.capacitor), [0, -top], { dy: 28 });
    }
  }

  var phasors = bench({
    id: "phasors",
    defaults: function () {
      return { mode: "wave", a: 5, b: 12, phase: -PI / 2, omega: 30, step: CYCLE_STEPS, r: 12, l: 0.3, cap: 0.0025 };
    },
    planeHeight: function (st, height) {
      if (st.mode === "wave") return height * 0.64;
      return height - (st.startOmega == null ? 36 : 62);
    },
    gridStep: function (st, span) {
      if (st.mode === "series") return 5 * Math.ceil(span / 20);
    },
    note: function (st) {
      if (st.challenge) {
        if (st.guess) return (st.guess.t === "rad" ? "Dashed ring" : "Hollow mark") + ": your guess (" + st.guess.label + ")";
        if (!st.t) return "Predict first, then press Reveal.";
        return st.mode === "wave" ? "The dot on the real axis gives the wave height." : "Start with the resistor arrow pointing right.";
      }
      return st.mode === "wave" ? "Drag the time marker or move it with the arrow keys." : "Drag the coil tip or move it with the arrow keys.";
    },
    span: function (st) {
      if (st.mode === "wave") {
        var w = waveArrows(st);
        return 1.24 * Math.max(4, st.a, st.b, P.abs(w.total));
      }
      var slow = seriesAt(st, st.startOmega || (st.challenge ? st.omega : OMEGA_MIN)),
        fast = seriesAt(st, st.challenge ? st.omega : OMEGA_MAX);
      return 1.55 * Math.max(P.abs(P.add(fast.resistor, fast.coil)), P.abs(slow.total), P.abs(slow.capacitor));
    },
    visible: function (st) {
      return [st.mode === "wave" ? "time" : "omega"];
    },
    handles: [{
      name: "time",
      get: function (st) {
        return P.fromPolar(phasors.cfg.span(st) * 0.83, st.omega * waveTime(st));
      },
      set: function (st, p) {
        var angle = P.arg(p);
        if (angle == null) return;
        if (angle < 0) angle += P.TAU;
        st.step = Math.round(angle * CYCLE_STEPS / P.TAU);
      },
      nudge: function (st, d, big) {
        st.step = clamp(st.step + (d[0] + d[1]) * (big ? 4 : 1), 0, CYCLE_STEPS);
      },
      label: function (st) {
        return "Wave time " + ms(waveTime(st)) + ".";
      },
    }, {
      name: "omega",
      get: function (st) {
        var z = seriesAt(st, st.omega);
        return P.add(z.resistor, z.coil);
      },
      set: function (st, p) {
        st.omega = clamp(Math.round(p[1] / st.l), OMEGA_MIN, OMEGA_MAX);
      },
      nudge: function (st, d, big) {
        st.omega = clamp(st.omega + (d[0] + d[1]) * (big ? 4 : 1), OMEGA_MIN, OMEGA_MAX);
      },
      label: function (st) {
        return "Coil tip at " + P.num(st.omega) + " radians per second.";
      },
    }],
    read: function (f, st) {
      st.mode = f.querySelector("[data-view]").value;
      ["a", "b", "omega", "step", "r"].forEach(function (key) {
        st[key] = +f.querySelector("[data-" + key + "]").value;
      });
      st.phase = +f.querySelector("[data-phase]").value * P.TAU / CYCLE_STEPS;
      st.l = +f.querySelector("[data-l]").value / 1000;
      st.cap = +f.querySelector("[data-cap]").value / 1e6;
    },
    write: function (f, st) {
      f.querySelector("[data-view]").value = st.mode;
      f.querySelector("[data-wave-controls]").hidden = st.mode !== "wave";
      f.querySelector("[data-series-controls]").hidden = st.mode !== "series";
      var values = {
        a: [st.a, " V"], b: [st.b, " V"], omega: [st.omega, " rad/s"],
        step: [st.step, "", ms(waveTime(st))], phase: [Math.round(st.phase * CYCLE_STEPS / P.TAU), "", P.ang(st.phase)],
        r: [st.r, " Ω"], l: [Math.round(st.l * 1000), " mH"], cap: [Math.round(st.cap * 1e6), " μF"],
      };
      Object.keys(values).forEach(function (key) {
        var v = values[key];
        f.querySelector("[data-" + key + "]").value = v[0];
        f.querySelector('[data-val="' + key + '"]').textContent = v[2] || P.num(v[0]) + v[1];
      });
    },
    rows: function (st) {
      if (st.challenge) return [];
      if (st.mode === "series") {
        var z = seriesAt(st, st.omega);
        return [["Coil", ohms(z.coil)], ["Capacitor", ohms(z.capacitor)], ["Total Z", ohms(z.total)]];
      }
      var w = waveArrows(st),
        phase = P.arg(w.total);
      return [["W₁ (solid)", P.cx(w.w1) + " V"], ["W₂ (dashed)", P.cx(w.w2) + " V"], ["Sum W", P.cx(w.total) + " V"],
        ["Amplitude", P.num(P.abs(w.total)) + " V"], ["Phase", phase == null ? "Undefined" : P.ang(phase)],
        ["Wave now", P.num(P.phasorAt(w.total, st.omega, waveTime(st))[0]) + " V"]];
    },
    draw: function (g, st, span, view) {
      if (st.mode === "wave") drawWave(g, st, span, view);
      else drawImpedance(g, st, view);
    },
  });

  function phasorSpec(kind, scene) {
    var s = { id: "phasors-" + kind, ref: "4.6", scene: scene },
      omega = P.num(scene.omega) + " rad/s";
    if (kind === "amplitude" || kind === "sine") {
      var w = waveArrows(scene),
        sine = P.cx(w.w2),
        b = P.num(scene.b),
        angle = P.num(scene.omega) + "t";
      if (kind === "amplitude") {
        var a = P.num(scene.a),
          amplitude = P.abs(w.total);
        s.short = "Amplitude of the sum";
        s.scene.span = 1.19 * (P.abs(w.w1) + P.abs(w.w2));
        s.prompt = "Both waves share ω = " + omega + ". What is the amplitude of " + a + " cos(" + angle + ") + " + b + " sin(" + angle + ")" + (Number.isInteger(amplitude) ? " in volts?" : " in volts, to two decimal places?");
        s.opts = [P.abs(w.w1) + P.abs(w.w2), amplitude, Math.abs(P.abs(w.w1) - P.abs(w.w2))].map(function (r) {
          return numOpt(P.num(r) + " V", r, amplitude, gr(r));
        });
        s.why = "By Phasor rules (3) Sum, add the arrows to get " + V("W") + " = " + P.cx(w.total) + ". Its length is " +
          (Number.isInteger(amplitude) ? "" : "about ") + P.num(amplitude) + " V. Adding or subtracting the lengths misses the right angle.";
      } else {
        s.short = "Phasor of a sine";
        s.prompt = "At ω = " + omega + ", what is the phasor W for " + b + " sin(" + angle + ") volts?";
        s.opts = [P.conj(w.w2), P.fromPolar(scene.b, 0), w.w2].map(function (q) { return cxOpt(q, w.w2); });
        s.why = "By Phasor rules (2) Sine, the arrow starts at " + sine + ". As it turns, its real part rises from " +
          P.num(w.w2[0]) + " toward " + b + " V. Starting above the real axis would make the wave fall first.";
      }
      s.rule = rule("Phasor rules", ["Polar form", "Exponential series"], kind === "sine" ? 0 : 1);
      return s;
    }

    var z = seriesAt(scene, scene.omega),
      cap = P.num(scene.cap * 1e6) + " μF",
      coil = P.num(scene.l * 1000) + " mH";
    function impedanceOpt(q, truth) {
      return opt(ohms(q), gp(q), P.near(q, truth));
    }
    if (kind === "frequency") {
      var start = seriesAt(scene, scene.startOmega),
        factor = scene.omega / scene.startOmega,
        growth = P.mul(start.capacitor, [factor, 0]);
      s.short = "Capacitor and frequency";
      s.prompt = "A series circuit keeps R at " + P.num(scene.r) + " Ω, L at " + coil + " and C at " + cap + ". When ω rises from " +
        P.num(scene.startOmega) + " to " + omega + ", what is the new capacitor impedance?";
      s.opts = [z.capacitor, growth, P.conj(z.capacitor)].map(function (q) { return impedanceOpt(q, z.capacitor); });
      s.scene.span = 1.35 * Math.max(P.abs(growth), P.abs(P.add(z.resistor, z.coil)), P.abs(start.total));
      s.why = "By Impedance (3) Capacitor, multiplying " + V("ω") + " by " + P.num(factor) + " divides the arrow length by " +
        P.num(factor) + ". The arrow still points down, so " + V("Z") + "<sub><var>C</var></sub> changes from " + ohms(start.capacitor) + " to " +
        ohms(z.capacitor) + ". The coil arrow grows from " + ohms(start.coil) + " to " + ohms(z.coil) + ".";
    } else {
      s.short = "Impedance in series";
      s.prompt = "A " + P.num(scene.r) + " Ω resistor, a " + coil + " coil and a " + cap + " capacitor are in series at ω = " + omega + ". What is the total impedance Z?";
      var bothUp = P.add(P.add(z.resistor, z.coil), P.conj(z.capacitor));
      s.opts = [bothUp, z.total, P.add(z.resistor, z.capacitor)].map(function (q) { return impedanceOpt(q, z.total); });
      s.scene.span = 1.32 * P.abs(bothUp);
      s.why = "By Impedance (4) Series, add the arrows for the resistor (" + ohms(z.resistor) + "), coil (" +
        ohms(z.coil) + ") and capacitor (" + ohms(z.capacitor) + "). The sum is " + ohms(z.total) +
        ". The coil and capacitor point in opposite directions, so their imaginary parts subtract.";
    }
    s.rule = rule("Impedance", ["Phasor rules", "Polar product and quotient"], kind === "series" ? 2 : 1);
    return s;
  }

  var phasorFixed = [
    phasorSpec("amplitude", { mode: "wave", a: 7, b: 9, phase: -PI / 2, omega: 12 }),
    phasorSpec("sine", { mode: "wave", a: 0, b: 7, phase: -PI / 2, omega: 18 }),
    phasorSpec("frequency", { mode: "series", r: 12, l: 0.3, cap: 0.0025, startOmega: 20, omega: 40 }),
    phasorSpec("series", { mode: "series", r: 9, l: 0.4, cap: 0.0025, omega: 25 }),
  ];
  function phasorGen() {
    var kind = pick(["amplitude", "sine", "frequency", "series"]),
      p = kind === "amplitude" || kind === "sine"
        ? { mode: "wave", a: kind === "sine" ? 0 : 2 + rnd(8), b: 2 + rnd(8), phase: -PI / 2, omega: 10 + rnd(41) }
        : { mode: "series", r: 5 + rnd(12), l: pick([0.2, 0.25, 0.3, 0.4]), cap: pick([0.002, 0.0025, 0.004]), omega: pick([25, 40, 50, 60]) };
    if (kind === "amplitude" && (p.a === p.b || Number.isInteger(Math.hypot(p.a, p.b)))) return null;
    if (kind === "frequency") p.startOmega = p.omega / 2;
    if (kind === "series" && Math.abs(seriesAt(p, p.omega).total[1]) < 0.1) return null;
    var s = phasorSpec(kind, p);
    s.id = "gen-" + s.id;
    return s;
  }
  register(phasors, { id: "phasors", title: "4.6 Phasors and impedance", section: sectionOf("phasors") }, phasorFixed, phasorGen);
  if (window.MutationObserver && window.matchMedia) {
    new MutationObserver(phasors.paint).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", phasors.paint);
  }

  // The mixed round: a fresh, computed challenge from each experiment in turn
  var turn = 0,
    mixed = document.querySelector("[data-mixed]");
  if (mixed)
    mixed.addEventListener("click", function () {
      var order = ["add", "conjugate", "polar", "product", "demoivre", "euler", "phasors"];
      var target = section(order[turn++ % order.length]);
      if (target && target.scrollIntoView) target.scrollIntoView({ block: "start" });
      var btn = target && target.querySelector(".ch-more");
      if (btn && btn.click) btn.click();
    });
})();
