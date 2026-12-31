/* Mathematics Chapter 3 lab: functions. Needs js/maths/ch3-physics.js (MATHS3) and js/lab.js (Lab).
   Every number on the page (the pictures, the options, the explanations) comes from MATHS3. Each experiment draws and
   animates its own mechanism: a reflection across y = x, a parabola meeting the axis, a logarithm as a mirror image of an
   exponential, a point turning round the unit circle, two waves adding, a rod swinging about a pin. */
(function () {
  "use strict";
  var P = window.MATHS3,
    PI = Math.PI,
    SVGNS = "http://www.w3.org/2000/svg",
    MINUS = "\u2212";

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
    return Math.round(v / step) * step;
  }
  function lerp(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  }
  // Part of the reveal clock between a and b, as 0 to 1
  function seg(t, a, b) {
    return clamp((t - a) / (b - a), 0, 1);
  }
  // HTML for explanations: variables in <var>, quotients as stacked fractions (CORE-M1)
  function V(s) {
    return "<var>" + s + "</var>";
  }
  function FR(n, d) {
    return '<span class="frac"><span>' + n + "</span><span>" + d + "</span></span>";
  }
  function niceStep(span) {
    return span <= 12 ? 1 : span <= 28 ? 2 : span <= 60 ? 5 : 10;
  }
  function evenUp(v) {
    return Math.ceil(v / 2) * 2;
  }

  /* ---------- the guide's rule names (its card titles) and the card each one is on ---------- */
  var RULE = {
    "Function and inverse": "#rule-function-inverse",
    "Zeros of a polynomial": "#rule-zeros",
    "Rational function": "#rule-rational-domain",
    "Logarithm and its inverse": "#rule-logarithm",
    "Logarithm laws": "#rule-log-laws",
    "Radian measure": "#rule-radians",
    "Unit circle and periodic waves": "#rule-unit-circle",
    "Sum, double-angle and circle rules": "#rule-trig-identities",
    "Sums into products": "#rule-sum-product",
    "Products into sums": "#rule-product-sum",
    "Polar and Cartesian conversion": "#rule-polar-conversion",
  };
  // others: two plausible neighbours; at: where the answer sits in the list (0 to 2)
  function rule(answer, others, at) {
    var list = others.slice(0, 2);
    list.splice(Math.min(at, list.length), 0, answer);
    return { options: list, answer: answer, href: RULE[answer] };
  }

  /* ---------- drawing ---------- */
  function Graphics(ctx, v, c) {
    var cur = v.panels[0];
    var g = {
      c: c,
      v: v,
      use: function (i) {
        cur = v.panels[i || 0];
        return g;
      },
      panel: function () {
        return cur;
      },
      px: function (p) {
        return [cur.l + (p[0] - cur.x0) * cur.sx, cur.b - (p[1] - cur.y0) * cur.sy];
      },
      inside: function (p, pad) {
        pad = pad || 0;
        return p[0] >= cur.x0 - pad && p[0] <= cur.x1 + pad && p[1] >= cur.y0 - pad && p[1] <= cur.y1 + pad;
      },
      // Everything drawn between clip(true) and clip(false) stays inside the current panel
      clip: function (on) {
        if (on) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(cur.l - 1, cur.t - 1, cur.r - cur.l + 2, cur.b - cur.t + 2);
          ctx.clip();
        } else ctx.restore();
      },
      line: function (a, b, o) {
        o = o || {};
        var p = g.px(a),
          q = g.px(b);
        ctx.beginPath();
        ctx.setLineDash(o.dash || []);
        ctx.strokeStyle = o.col || c.ink;
        ctx.lineWidth = o.w || 2;
        ctx.lineCap = o.cap || "butt";
        ctx.moveTo(p[0], p[1]);
        ctx.lineTo(q[0], q[1]);
        ctx.stroke();
        ctx.setLineDash([]);
      },
      // A polyline through data points; a null entry lifts the pen
      path: function (pts, o) {
        o = o || {};
        ctx.beginPath();
        ctx.setLineDash(o.dash || []);
        ctx.strokeStyle = o.col || c.ink;
        ctx.lineWidth = o.w || 2.5;
        ctx.lineJoin = "round";
        var pen = false;
        pts.forEach(function (p) {
          if (!p) {
            pen = false;
            return;
          }
          var q = g.px(p);
          if (pen) ctx.lineTo(q[0], q[1]);
          else ctx.moveTo(q[0], q[1]);
          pen = true;
        });
        ctx.stroke();
        ctx.setLineDash([]);
      },
      // A curve from a parameter function u -> [x, y] over [u0, u1]; upto (0 to 1) draws only the first part of it
      param: function (f, u0, u1, o) {
        o = o || {};
        var n = o.n || 160,
          upto = o.upto == null ? 1 : o.upto,
          pts = [],
          big = Math.max(cur.y1 - cur.y0, cur.x1 - cur.x0) * 6,
          last = Math.max(1, Math.round(n * upto));
        for (var i = 0; i <= last; i++) {
          var p = f(u0 + ((u1 - u0) * i) / n);
          pts.push(p && isFinite(p[0]) && isFinite(p[1]) && Math.abs(p[1]) < big && Math.abs(p[0]) < big ? p : null);
        }
        if (upto <= 0) return;
        g.clip(true);
        g.path(pts, o);
        g.clip(false);
      },
      fn: function (f, x0, x1, o) {
        g.param(
          function (x) {
            return [x, f(x)];
          },
          x0,
          x1,
          o
        );
      },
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
          ctx.setLineDash(o.dash || []);
          ctx.strokeStyle = o.col || c.ink;
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.setLineDash([]);
        } else {
          ctx.fillStyle = o.col || c.ink;
          ctx.fill();
        }
      },
      // Text at pixel (x, y) with a paper halo so it stays readable over lines
      label: function (str, x, y, o) {
        o = o || {};
        ctx.font = (o.weight || 600) + " " + (o.size || 12) + "px " + c.font;
        ctx.textAlign = o.align || "center";
        ctx.textBaseline = "middle";
        ctx.lineJoin = "round";
        ctx.lineWidth = 4;
        ctx.strokeStyle = c.paper;
        ctx.strokeText(str, x, y);
        ctx.fillStyle = o.col || c.ink;
        ctx.fillText(str, x, y);
      },
      text: function (str, p, o) {
        o = o || {};
        var q = g.px(p);
        g.label(str, q[0] + (o.dx || 0), q[1] + (o.dy || 0), o);
      },
      measure: function (str, size, weight) {
        ctx.font = (weight || 700) + " " + (size || 12) + "px " + c.font;
        return ctx.measureText(str).width;
      },
      // Mechanism lines at the top of the stage
      caption: function (lines) {
        lines.forEach(function (s, i) {
          if (!s) return;
          var size = 13;
          while (size > 10 && g.measure(s, size, 700) > v.w - 34) size -= 0.5;
          g.label(s, 16, 20 + i * 15, { align: "left", size: size, weight: 700 });
        });
      },
      ring: function (cen, r, o) {
        o = o || {};
        var q = g.px(cen);
        ctx.beginPath();
        ctx.setLineDash(o.dash || []);
        ctx.strokeStyle = o.col || c.muted;
        ctx.lineWidth = o.w || 1.5;
        ctx.arc(q[0], q[1], r * cur.sx, 0, 2 * PI);
        ctx.stroke();
        ctx.setLineDash([]);
      },
      // An arc about the origin (equal scale) from plane angle a0 to a1, counterclockwise when a1 > a0
      arc: function (r, a0, a1, o) {
        o = o || {};
        if (Math.abs(a1 - a0) < 1e-9) return;
        var q = g.px([0, 0]);
        ctx.beginPath();
        ctx.setLineDash(o.dash || []);
        ctx.strokeStyle = o.col || c.blue;
        ctx.lineWidth = o.w || 2.5;
        ctx.arc(q[0], q[1], r * cur.sx, -a0, -a1, a1 > a0);
        ctx.stroke();
        ctx.setLineDash([]);
      },
      // An empty dashed box (a slot) centred at pixel (x, y)
      box: function (x, y, w, h, o) {
        o = o || {};
        ctx.save();
        ctx.setLineDash(o.dash || [4, 3]);
        ctx.strokeStyle = o.col || c.muted;
        ctx.lineWidth = o.w || 1.5;
        ctx.strokeRect(x - w / 2, y - h / 2, w, h);
        ctx.restore();
      },
      // A small rounded box with text, centred at pixel (x, y); a is its opacity
      chip: function (str, x, y, o) {
        o = o || {};
        ctx.font = "700 " + (o.size || 12) + "px " + c.font;
        var w = ctx.measureText(str).width + 14,
          h = o.h || 22;
        ctx.save();
        ctx.globalAlpha = o.a == null ? 1 : o.a;
        ctx.fillStyle = o.fill || c.paper;
        ctx.strokeStyle = o.col || c.ink;
        ctx.lineWidth = o.w || 2;
        ctx.setLineDash(o.dash || []);
        ctx.fillRect(x - w / 2, y - h / 2, w, h);
        ctx.strokeRect(x - w / 2, y - h / 2, w, h);
        ctx.setLineDash([]);
        ctx.fillStyle = o.ink || o.col || c.ink;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(str, x, y + 0.5);
        ctx.restore();
        return w;
      },
      // Grid, axes and whole-number marks of the current panel. o.xt / o.yt: custom ticks [[value, label], ...]
      axes: function (o) {
        o = o || {};
        var sx = o.stepX || o.step || niceStep(cur.x1 - cur.x0),
          sy = o.stepY || o.step || niceStep(cur.y1 - cur.y0),
          i,
          x0 = Math.ceil(cur.x0 / sx) * sx,
          y0 = Math.ceil(cur.y0 / sy) * sy,
          xa = cur.y0 <= 0 && cur.y1 >= 0 ? 0 : cur.y0,
          ya = cur.x0 <= 0 && cur.x1 >= 0 ? 0 : cur.x0;
        g.clip(true);
        ctx.lineWidth = 1;
        ctx.strokeStyle = c.line;
        ctx.globalAlpha = 0.7;
        if (!o.noGrid) {
          for (i = x0; i <= cur.x1 + 1e-9; i += sx) g.line([i, cur.y0], [i, cur.y1], { col: c.line, w: 1 });
          for (i = y0; i <= cur.y1 + 1e-9; i += sy) g.line([cur.x0, i], [cur.x1, i], { col: c.line, w: 1 });
        }
        ctx.globalAlpha = 1;
        g.line([cur.x0, xa], [cur.x1, xa], { col: c.muted, w: 1.5 });
        g.line([ya, cur.y0], [ya, cur.y1], { col: c.muted, w: 1.5 });
        g.clip(false);
        if (!o.noLabels) {
          var xt = o.xt || [],
            yt = o.yt || [];
          if (!o.xt) for (i = x0; i <= cur.x1 - 0.3 * sx; i += sx) if (Math.abs(i) > 1e-9) xt.push([i, P.num(i)]);
          if (!o.yt) for (i = y0; i <= cur.y1 - 0.3 * sy; i += sy) if (Math.abs(i) > 1e-9) yt.push([i, P.num(i)]);
          xt.forEach(function (t) {
            g.text(t[1], [t[0], xa], { dy: xa === cur.y0 ? -10 : 11, size: 10, col: c.muted, weight: 500 });
          });
          yt.forEach(function (t) {
            g.text(t[1], [ya, t[0]], { dx: ya === cur.x0 ? 12 : -11, size: 10, col: c.muted, weight: 500 });
          });
        }
        if (o.xn) g.text(o.xn, [cur.x1, xa], { dx: -10, dy: -10, size: 11, col: c.muted, weight: 700 });
        if (o.yn) g.text(o.yn, [ya, cur.y1], { dx: 12, dy: 10, size: 11, col: c.muted, weight: 700 });
      },
      // A guess made before the reveal: dashed, labelled, and left on the stage afterwards (LAB-C5)
      ghost: function (gh) {
        if (!gh) return true;
        g.use(gh.panel || 0);
        var col = c.muted,
          shown = true;
        if (gh.t === "pts") {
          gh.pts.forEach(function (p, i) {
            if (!g.inside(p, 0.01)) {
              shown = false;
              return;
            }
            g.dot(p, { r: 8, hollow: true, col: col, dash: [3, 3] });
            if (i === 0) g.text("your guess", p, { dy: -17, size: 11, col: col });
          });
        } else if (gh.t === "ang") {
          var R = Math.min(cur.x1 - cur.x0, cur.y1 - cur.y0) / 2;
          g.line([0, 0], [Math.cos(gh.a) * R * 0.95, Math.sin(gh.a) * R * 0.95], { col: col, dash: [5, 4], w: 2 });
          g.text("your guess", [Math.cos(gh.a) * R * 0.78, Math.sin(gh.a) * R * 0.78], { dy: -12, size: 11, col: col });
        } else if (gh.t === "vline") {
          if (gh.x < cur.x0 || gh.x > cur.x1) shown = false;
          else {
            g.line([gh.x, cur.y0], [gh.x, cur.y1], { col: col, dash: [5, 4], w: 2 });
            g.text("your guess", [gh.x, cur.y1], { dy: 14, size: 11, col: col });
          }
        } else if (gh.t === "hline") {
          if (gh.y < cur.y0 || gh.y > cur.y1) shown = false;
          else {
            g.line([cur.x0, gh.y], [cur.x1, gh.y], { col: col, dash: [5, 4], w: 2 });
            g.text("your guess", [cur.x1, gh.y], { dx: -34, dy: -10, size: 11, col: col });
          }
        } else if (gh.t === "xs") {
          gh.xs.forEach(function (x, i) {
            if (x < cur.x0 || x > cur.x1) {
              shown = false;
              return;
            }
            g.dot([x, 0], { r: 8, hollow: true, col: col, dash: [3, 3] });
            if (i === 0) g.text("your guess", [x, 0], { dy: -17, size: 11, col: col });
          });
        } else if (gh.t === "curve") {
          g.fn(gh.f, cur.x0, cur.x1, { col: col, dash: [5, 4], w: 2 });
        }
        g.use(0);
        return shown;
      },
      // The guess in words, wrapped to two lines above the stage note
      guessLine: function (label, off) {
        ctx.font = "600 12px " + c.font;
        var words = ("Your guess: " + label + (off ? " (off the picture)" : "")).split(" "),
          rows = [""],
          at = 0,
          maxw = v.w - 36;
        words.forEach(function (word) {
          var tryRow = rows[at] ? rows[at] + " " + word : word;
          if (rows[at] && ctx.measureText(tryRow).width > maxw) {
            rows.push(word);
            at++;
          } else rows[at] = tryRow;
        });
        rows.slice(0, 2).forEach(function (row, i, all) {
          g.label(row, 16, v.h - 52 + i * 14 - (all.length === 1 ? -7 : 0), { align: "left", size: 12, col: c.muted });
        });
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
      rowsEl = section.querySelector("[data-rows]"),
      note = section.querySelector("[data-note]"),
      noteText = note ? note.textContent : "",
      view = { w: 0, h: 0, panels: [] },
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

    function layout() {
      var dpr = window.devicePixelRatio || 1,
        w = stage.clientWidth,
        h = stage.clientHeight,
        L = 8 + 24,
        R = w - 8 - 14,
        T = 8 + 8 + (cfg.lines ? cfg.lines(b.st) : 1) * 15 + 8,
        Bt = h - 8 - 56;
      view.w = w;
      view.h = h;
      if (canvas.width !== Math.round(w * dpr)) canvas.width = Math.round(w * dpr);
      if (canvas.height !== Math.round(h * dpr)) canvas.height = Math.round(h * dpr);
      view.panels = cfg.panels(b.st).map(function (pn) {
        var fx = pn.fx || [0, 1],
          fy = pn.fy || [0, 1],
          o = { l: L + fx[0] * (R - L), r: L + fx[1] * (R - L), t: T + fy[0] * (Bt - T), b: T + fy[1] * (Bt - T), x0: pn.x0, x1: pn.x1, y0: pn.y0, y1: pn.y1 },
          sx = (o.r - o.l) / (o.x1 - o.x0),
          sy = (o.b - o.t) / (o.y1 - o.y0);
        if (pn.equal) {
          var s = Math.min(sx, sy),
            cx = (o.x0 + o.x1) / 2,
            cy = (o.y0 + o.y1) / 2;
          o.x0 = cx - (o.r - o.l) / (2 * s);
          o.x1 = cx + (o.r - o.l) / (2 * s);
          o.y0 = cy - (o.b - o.t) / (2 * s);
          o.y1 = cy + (o.b - o.t) / (2 * s);
          sx = sy = s;
        }
        o.sx = sx;
        o.sy = sy;
        return o;
      });
    }
    // a handle names its panel by number, or by a function of the scene when the layout changes with it
    function panelOf(h) {
      return typeof h.panel === "function" ? h.panel(b.st) : h.panel;
    }
    function toPx(p, i) {
      var pn = view.panels[i || 0];
      return [pn.l + (p[0] - pn.x0) * pn.sx, pn.b - (p[1] - pn.y0) * pn.sy];
    }
    function toData(px, py, i) {
      var pn = view.panels[i || 0];
      return [pn.x0 + (px - pn.l) / pn.sx, pn.y0 + (pn.b - py) / pn.sy];
    }

    /* Handles: SVG nodes made once and moved on every draw, so keyboard focus survives a move. The stage owns the pointer. */
    cfg.handles.forEach(function (h) {
      var gn = svg("g", { class: "pt", tabindex: 0, role: "button", "data-name": h.name }, over);
      svg("circle", { class: "hit", r: 15 }, gn);
      nodes[h.name] = gn;
      gn.addEventListener("keydown", function (e) {
        var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
        if (!d || b.st.locked) return;
        e.preventDefault();
        h.nudge(b.st, d, e.shiftKey);
        changed();
      });
    });
    function shown(h) {
      return !b.st.locked && cfg.visible(b.st).indexOf(h.name) >= 0;
    }
    function placeHandles() {
      cfg.handles.forEach(function (h) {
        var n = nodes[h.name],
          show = shown(h);
        n.style.display = show ? "" : "none";
        n.setAttribute("tabindex", show ? "0" : "-1");
        if (!show) return;
        var p = toPx(h.get(b.st), panelOf(h));
        n.setAttribute("transform", "translate(" + p[0] + " " + p[1] + ")");
        n.setAttribute("aria-label", h.label(b.st) + " Arrow keys move it; hold Shift for bigger steps.");
      });
    }

    function render() {
      queued = false;
      layout();
      if (!view.w || !view.h) return;
      var dpr = window.devicePixelRatio || 1,
        st = b.st,
        c = { ink: css("--ink"), muted: css("--muted"), line: css("--line"), paper: css("--paper"), blue: css("--fau-mark"), act: css("--act"), font: css("--f-display") || "sans-serif" },
        g;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, view.w, view.h);
      ctx.fillStyle = c.paper;
      ctx.fillRect(0, 0, view.w, view.h);
      g = Graphics(ctx, view, c);
      cfg.draw(g, st);
      if (st.guess) {
        var ok = g.ghost(st.guess.gh);
        g.guessLine(st.guess.label, !ok);
      }
      placeHandles();
      showRows();
      if (note) note.textContent = st.locked ? (cfg.lockedNote ? cfg.lockedNote(st) : "Predict first, then press Reveal") : noteText;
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

    /* Dragging: the stage picks the nearest handle within reach, so a drag survives redraws and works for touch (LAB-I2). */
    function pointerPx(e) {
      var r = canvas.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    }
    function nearest(px, py) {
      var best = null,
        bd = REACH;
      cfg.handles.forEach(function (h) {
        if (!shown(h)) return;
        var q = toPx(h.get(b.st), panelOf(h)),
          d = Math.hypot(q[0] - px, q[1] - py);
        if (d < bd) {
          bd = d;
          best = h;
        }
      });
      return best;
    }
    function moveTo(h, p) {
      h.set(b.st, toData(p[0], p[1], panelOf(h)), b.st);
      changed();
    }
    stage.addEventListener("pointerdown", function (e) {
      if (b.st.locked || drag) return;
      layout();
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
      moveTo(h, p);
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
      moveTo(drag.h, pointerPx(e));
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

    /* Controls: the sliders and menus are the second way to do everything a drag does */
    function fromControls() {
      if (b.st.locked) return;
      if (cfg.read) cfg.read(form, b.st);
      if (cfg.write) cfg.write(form, b.st);
      paint();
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
      if (cfg.write) cfg.write(form, b.st);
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
  // opt(label, ghost, ok): ghost is the guess drawn on the stage; ok is computed from the numbers, never typed
  function opt(label, ghost, ok) {
    return { t: label, g: ghost || null, ok: !!ok };
  }
  function gpts(list, panel) {
    return { t: "pts", pts: list, panel: panel };
  }
  function build(bn, s) {
    var correct = s.opts.filter(function (o) { return o.ok; }),
      ghosts = {};
    if (correct.length !== 1) console.error("Lab: " + s.id + " has " + correct.length + " correct options");
    s.opts.forEach(function (o) { ghosts[o.t] = o.g; });
    return {
      id: s.id,
      short: s.short,
      ref: s.ref,
      prompt: s.prompt,
      options: s.opts.map(function (o) { return [o.t, o.t]; }),
      answer: (correct[0] || s.opts[0]).t,
      why: s.why,
      rule: s.rule,
      scene: s.scene,
      optionData: s.opts,
      stage: function () {
        bn.loadScene(s.scene);
      },
      preview: function (key) {
        bn.st.guess = { label: key, gh: ghosts[key] };
        bn.paint();
      },
      reveal: function () {
        return Lab.tween(1600, function (t) {
          bn.st.t = t;
          bn.paint();
        });
      },
    };
  }
  // Generated options must be distinct on the page and exactly one correct (LAB-G2)
  function distinct(opts) {
    var seen = {};
    return opts.every(function (o) {
      if (seen[o.t]) return false;
      seen[o.t] = true;
      return true;
    }) && opts.filter(function (o) { return o.ok; }).length === 1;
  }
  // Fixed challenges are hand-ordered (LAB-C3): the answer goes to 1-based position pos, the others keep their order
  function place(s, pos) {
    var right = s.opts.filter(function (o) { return o.ok; })[0],
      wrong = s.opts.filter(function (o) { return !o.ok; });
    wrong.splice(pos - 1, 0, right);
    s.opts = wrong;
    return s;
  }
  function register(bn, def, fixed, generate) {
    var challenges = fixed.map(function (s) { return build(bn, s); });
    Lab.experiment({
      id: def.id,
      title: def.title,
      card: document.querySelector('[data-experiment="' + def.id + '"] .challenge'),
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
  // numbers compare by value, never by label
  function same(a, b) {
    return Math.abs(a - b) < 1e-9;
  }
  function samePt(p, q) {
    return same(p[0], q[0]) && same(p[1], q[1]);
  }
  // does the rule g undo f(x) = m x + b? tried at four inputs
  function undoes(g, m, b) {
    return [-3, -1, 2, 5].every(function (y) {
      return same(P.lin(m, b, g(y)), y);
    });
  }

  /* ================= 3.1 Functions, graphs and inverses: the mirror y = x ================= */
  // Sandbox window of the horizontal-line picture; a challenge brings its own
  var HWIN = { x0: -4.5, x1: 4.5, y0: -5, y1: 12 };
  var fnb = bench({
    id: "function",
    lines: function (st) {
      return st.flow ? 4 : st.mode === "hline" ? 2 : 1;
    },
    defaults: function () {
      return { mode: "reflect", m: 2, b: 1, a: 1, side: 1, q: 2, c: 0, k: 4, span: 10, flow: false, win: HWIN };
    },
    modeDefaults: { reflect: { a: 1 }, restrict: { q: 2, side: 1 }, hline: { c: 0, k: 4 } },
    visible: function () {
      return ["P"];
    },
    panels: function (st) {
      if (st.mode === "hline") return [st.win];
      return [{ x0: -st.span, x1: st.span, y0: -st.span, y1: st.span, equal: true }];
    },
    handles: [
      {
        name: "P",
        get: function (st) {
          if (st.mode === "hline") return [HWIN.x1 - 0.5, st.k];
          if (st.mode === "restrict") return [st.side * st.q, st.q * st.q];
          return [st.a, P.lin(st.m, st.b, st.a)];
        },
        set: function (st, p) {
          if (st.mode === "hline") st.k = clamp(snap(p[1], 0.5), -4, 11);
          else if (st.mode === "restrict") st.q = clamp(snap(Math.abs(p[0]), 0.5), 0.5, 3);
          else st.a = reach(st, snap(p[0], 0.5));
        },
        nudge: function (st, d, big) {
          var k = (big ? 2 : 0.5) * (d[0] + d[1]);
          if (st.mode === "hline") st.k = clamp(st.k + k, -4, 11);
          else if (st.mode === "restrict") st.q = clamp(st.q + k * st.side, 0.5, 3);
          else st.a = reach(st, st.a + k);
        },
        label: function (st) {
          if (st.mode === "hline") return "The level line y = " + P.num(st.k) + ".";
          if (st.mode === "restrict") return "Point P = " + P.pt([st.side * st.q, st.q * st.q]) + " on the graph of f.";
          return "Point P = " + P.pt([st.a, P.lin(st.m, st.b, st.a)]) + " on the graph of f.";
        },
      },
    ],
    read: function (f, st) {
      var mode = f.querySelector("[data-view]").value;
      if (mode !== st.mode) {
        st.mode = mode;
        for (var k in fnb.cfg.modeDefaults[mode]) st[k] = fnb.cfg.modeDefaults[mode][k];
      }
      st.m = +f.querySelector("[data-m]").value;
      if (st.m === 0) st.m = 1;
      st.b = +f.querySelector("[data-b]").value;
      st.c = +f.querySelector("[data-c]").value;
      st.k = +f.querySelector("[data-k]").value;
      st.side = +f.querySelector("[data-side]").value;
      st.a = reach(st, st.a);
      var show = { m: st.mode === "reflect", b: st.mode === "reflect", c: st.mode === "hline", k: st.mode === "hline", side: st.mode === "restrict" };
      for (var n in show) f.querySelector("[data-" + n + "]").closest("label").hidden = !show[n];
    },
    write: function (f, st) {
      f.querySelector("[data-view]").value = st.mode;
      ["m", "b", "c", "k"].forEach(function (n) {
        f.querySelector("[data-" + n + "]").value = st[n];
        f.querySelector('[data-val="' + n + '"]').textContent = P.num(st[n]);
      });
      f.querySelector("[data-side]").value = String(st.side);
    },
    rows: function (st) {
      if (st.mode === "hline") {
        var n = P.hits(st.c, st.k);
        return [
          ["f(x)", P.quadText(0, st.c)],
          ["Level line", "y = " + P.num(st.k)],
          ["Meets the graph", n + (n === 1 ? " time" : " times")],
          ["Inverse function?", n >= 2 ? "No: two inputs, one output" : n === 1 ? "Not yet: other lines meet twice" : "Nothing to read here"],
        ];
      }
      if (st.mode === "restrict") {
        var v = st.q * st.q;
        return [
          ["Branch kept", st.side > 0 ? "x \u2265 0" : "x \u2264 0"],
          ["Point P on f", P.pt([st.side * st.q, v])],
          ["Mirror image P\u2032", P.pt([v, st.side * st.q])],
          ["f\u207b\u00b9(x)", st.side > 0 ? "\u221ax" : MINUS + "\u221ax"],
        ];
      }
      var fa = P.lin(st.m, st.b, st.a);
      return [
        ["f(x)", P.linText(st.m, st.b)],
        ["Point P on f", P.pt([st.a, fa])],
        ["Mirror image P\u2032", P.pt([fa, st.a])],
        ["f\u207b\u00b9(x)", st.m === 0 ? "none: f is not one-to-one" : P.invText(st.m, st.b)],
      ];
    },
    draw: function (g, st) {
      var c = g.c,
        t = st.t;
      if (st.mode === "hline") return drawHline(g, st);
      var s = st.span,
        f = function (x) { return st.mode === "restrict" ? x * x : P.lin(st.m, st.b, x); },
        P0,
        P1;
      if (st.mode === "restrict") {
        P0 = [st.side * st.q, st.q * st.q];
        P1 = [st.q * st.q, st.side * st.q];
      } else {
        P0 = [st.a, f(st.a)];
        P1 = [f(st.a), st.a];
      }
      g.caption([t === 0 ? "The graph of f and the mirror line y = x" : t < 1 ? "Each point of f is reflected across y = x" : "The mirror image is the graph of f\u207b\u00b9"]);
      g.axes({ step: niceStep(2 * s) });
      g.line([-s, -s], [s, s], { col: c.muted, dash: [6, 5], w: 1.5 });
      g.text("y = x", [s * 0.8, s * 0.8], { dx: -22, dy: -4, size: 11, col: c.muted });
      if (st.mode === "restrict") {
        // the half that is removed stays faint, so the one-to-one half is clear
        g.fn(f, st.side > 0 ? -s : 0, st.side > 0 ? 0 : s, { col: c.muted, dash: [3, 4], w: 1.5 });
        g.fn(f, st.side > 0 ? 0 : -s, st.side > 0 ? s : 0, { col: c.ink, w: 2.5 });
        g.param(function (u) { return [u * u, st.side * u]; }, 0, Math.sqrt(s), { col: c.blue, w: 3, upto: t, n: 80 });
        g.text("f", [st.side * Math.sqrt(s * 0.8), s * 0.8], { dx: st.side * -12, dy: -2, weight: 800 });
        if (t > 0.95) g.text("f\u207b\u00b9", [Math.sqrt(s * 0.8) * Math.sqrt(s * 0.8), st.side * Math.sqrt(s * 0.8)], { dx: 4, dy: st.side * -14, weight: 800, col: c.blue });
      } else {
        g.fn(f, -s, s, { col: c.ink, w: 2.5 });
        g.param(function (u) { return [f(u), u]; }, -s, s, { col: c.blue, w: 3, upto: t, n: 60 });
        var at = pick0([0.8, -0.8, 0.55, -0.55, 0.3, -0.3], function (r) { return Math.abs(f(r * s)) < s * 0.85; });
        if (at !== null) g.text("f", [at * s, f(at * s)], { dx: 12, dy: -10, weight: 800 });
        var at2 = pick0([0.8, -0.8, 0.55, -0.55, 0.3, -0.3], function (r) { return Math.abs(f(r * s)) < s * 0.85; });
        if (t > 0.95 && at2 !== null && st.m !== 0) g.text("f\u207b\u00b9", [f(at2 * s), at2 * s], { dx: 12, dy: 10, weight: 800, col: c.blue });
      }
      // point and its mirror image
      var cur = lerp(P0, P1, t);
      if (t > 0) g.line(P0, cur, { col: c.blue, dash: [4, 3], w: 1.5 });
      g.dot(P0, { col: c.ink });
      g.text("P = " + P.pt(P0), P0, { dy: P0[1] >= P0[0] ? -15 : 15, dx: 4 });
      if (t > 0) g.dot(cur, { r: 6, col: c.blue });
      if (t > 0.98) g.text("P\u2032 = " + P.pt(P1), P1, { dy: P1[1] >= P1[0] ? -15 : 15, col: c.blue, weight: 800, dx: 4 });
      if (st.flow) {
        var go = P.steps(st.m, st.b),
          back = P.undoSteps(st.m, st.b);
        chain(g, 40, "f:", ["x"].concat(go).concat(["y"]), 1);
        chain(g, 64, "f\u207b\u00b9:", ["y"].concat(back).concat(["x"]), t, true);
      }
    },
  });
  function pick0(list, ok) {
    for (var i = 0; i < list.length; i++) if (ok(list[i])) return list[i];
    return null;
  }
  // A row of steps: x \u2192 [\u00d74] \u2192 [+5] \u2192 y; the undo row fills in as the reveal runs
  function chain(g, y, head, items, t, blue) {
    var x = 16,
      c = g.c;
    if (t > 0) g.label(head, x, y, { align: "left", size: 12, col: blue ? c.blue : c.ink, weight: 800 });
    x += 46;
    items.forEach(function (it, i) {
      var op = i > 0 && i < items.length - 1,
        a = blue ? seg(t, (i - 1) * 0.3, (i - 1) * 0.3 + 0.25) : 1,
        w = g.measure(it, 12) + 14;
      if (blue && !op) a = seg(t, 0, 0.05);
      if (a <= 0) return;
      if (op) g.chip(it, x + w / 2, y, { a: a, col: blue ? c.blue : c.ink });
      else g.label(it, x + w / 2 - 4, y, { size: 12, weight: 700, col: blue ? c.blue : c.ink });
      x += w;
      if (i < items.length - 1) {
        g.label("\u2192", x + 3, y, { size: 12, col: c.muted });
        x += 14;
      }
    });
  }
  function drawHline(g, st) {
    var c = g.c,
      t = st.t,
      w = st.win,
      cc = st.c,
      k = st.k,
      f = function (x) { return x * x + cc; },
      lv = st.challenge ? cc - 0.9 + (k - cc + 0.9) * t : k,
      n = st.challenge && t === 0 ? 0 : lv > cc + 1e-9 ? 2 : Math.abs(lv - cc) < 1e-9 ? 1 : 0,
      r = Math.sqrt(Math.max(0, lv - cc));
    g.caption([
      "f(x) = " + P.quadText(0, cc) + " on all real numbers",
      st.challenge && t === 0 ? "The line y = " + P.num(k) + " is about to sweep up" : t < 1 && st.challenge ? "The line sweeps up the graph" : P.hits(cc, k) === 2 ? "Two inputs share the output " + P.num(k) : "The level line meets the graph " + P.hits(cc, k) + (P.hits(cc, k) === 1 ? " time" : " times"),
    ]);
    g.axes({ step: 1, stepY: 2 });
    g.fn(f, w.x0, w.x1, { col: c.ink, w: 2.5 });
    if (st.challenge && t === 0) {
      g.text("y = " + P.num(k), [w.x0, k], { dx: 28, dy: -9, size: 11, col: c.muted });
      g.line([w.x0, k], [w.x0 + 0.3, k], { col: c.muted, w: 2 });
      return;
    }
    g.line([w.x0, lv], [w.x1, lv], { col: c.blue, w: 2.5, dash: [6, 4] });
    if (n === 2 || n === 1) {
      var xs = n === 2 ? [-r, r] : [0];
      xs.forEach(function (x) {
        g.dot([x, lv], { r: 6, col: c.blue });
        if (t > 0.97 || !st.challenge) g.text("x = " + P.num(x), [x, lv], { dy: x > 0 ? -15 : -15, dx: x > 0 ? 10 : -10, col: c.blue, weight: 800 });
      });
    }
  }
  // keep a point P of f inside the picture: |a| and |f(a)| stay below the window
  function reach(st, a) {
    var lim = st.span - 1;
    a = clamp(a, -3, 3);
    while (Math.abs(P.lin(st.m, st.b, a)) > lim && Math.abs(a) > 0) a -= Math.sign(a) * 0.5;
    return a;
  }

  /* experiment 1: the challenges */
  function fnWin(c, k, q) {
    return { x0: -(q + 1.6), x1: q + 1.6, y0: Math.min(c, 0) - 1.5, y1: k + 1.5 };
  }
  function ptLabel(p) {
    return P.pt(p);
  }
  function fnSwap(id, m, b, a) {
    var fa = P.lin(m, b, a),
      truth = [fa, a],
      neg = [-a, -fa],
      rec = [1 / a, 1 / fa],
      s = { id: id, short: "Swap the coordinates", ref: "3.1", scene: { mode: "reflect", m: m, b: b, a: a, span: evenUp(Math.max(Math.abs(a), Math.abs(fa), 4) + 2), flow: false } },
      recText = "(" + P.ratText(1, a) + ", " + P.ratText(1, fa) + ")";
    s.prompt = "The graph of f(x) = " + P.linText(m, b) + " passes through the point " + P.pt([a, fa]) + ". Which point must lie on the graph of the inverse function f\u207b\u00b9?";
    s.opts = [opt(ptLabel(neg), gpts([neg]), samePt(neg, truth)), opt(ptLabel(truth), gpts([truth]), samePt(truth, truth)), opt(recText, gpts([rec]), samePt(rec, truth))];
    s.why =
      "The inverse sends each output back to its input, so every point (" + V("a") + ", " + V("b") + ") of the graph of " + V("f") + " gives the point (" + V("b") + ", " + V("a") + ") on the graph of " + V("f") + "<sup>\u22121</sup>: the picture is a reflection across the diagonal " + V("y") + " = " + V("x") + ". Here " + P.pt([a, fa]) + " becomes " + P.pt(truth) + "; check: " + V("f") + "(" + P.num(a) + ") = " + P.num(fa) + " and " + V("f") + "<sup>\u22121</sup>(" + P.num(fa) + ") = " + P.num(a) + ". " +
      P.pt(neg) + " changes the sign of both numbers instead of swapping them, and " + recText + " treats the inverse as 1 \u00f7 " + V("f") + ".";
    s.rule = rule("Function and inverse", ["Rational function", "Logarithm and its inverse"], 0);
    return s;
  }
  function invHTML(m, b) {
    return FR(V("x") + (b === 0 ? "" : b > 0 ? " " + MINUS + " " + b : " + " + -b), m);
  }
  function fnInv(id, m, b, slips) {
    var a = 2,
      fa = P.lin(m, b, a),
      all = {
        right: { t: P.invText(m, b), fn: function (y) { return (y - b) / m; } },
        sign: { t: P.invSlipSign(m, b), fn: function (y) { return (y + b) / m; } },
        order: { t: P.invSlipOrder(m, b), fn: function (y) { return y / m - b; } },
        recip: { t: P.invSlipRecip(m, b), fn: function (y) { return 1 / (m * y + b); } },
      },
      s = { id: id, short: "Undo in reverse", ref: "3.1", scene: { mode: "reflect", m: m, b: b, a: a, span: evenUp(Math.max(fa, 4) + 2), flow: true } },
      list = ["right"].concat(slips),
      back = P.undoSteps(m, b),
      tail = {
        sign: "\u201c" + all.sign.t + "\u201d keeps the sign of " + Math.abs(b) + " instead of undoing it: at " + P.num(fa) + " it gives " + P.num(all.sign.fn(fa)) + ", not " + a + ".",
        order: "\u201c" + all.order.t + "\u201d undoes the steps in the order " + V("f") + " used them: at " + P.num(fa) + " it gives " + P.num(all.order.fn(fa)) + ", not " + a + ".",
        recip: "\u201c" + all.recip.t + "\u201d is the reciprocal of " + V("f") + ", not its inverse: at " + P.num(fa) + " it gives 1 \u00f7 " + P.num(m * fa + b) + ".",
      };
    s.prompt = "f(x) = " + P.linText(m, b) + ". Which rule gives the inverse f\u207b\u00b9(x)?";
    s.opts = list.map(function (k) {
      return opt(all[k].t, null, undoes(all[k].fn, m, b));
    });
    s.why =
      V("f") + " multiplies by " + m + " and then " + (b < 0 ? "subtracts " + -b : "adds " + b) + ". To undo it, work backwards: " + (b < 0 ? "add " + -b : "subtract " + b) + " first, then divide by " + m + ", which gives " + invHTML(m, b) + ". Check: " + V("f") + "(" + a + ") = " + P.num(fa) + " and " + FR(P.num(fa) + (b === 0 ? "" : b > 0 ? " " + MINUS + " " + b : " + " + -b), m) + " = " + a + ". " + tail[slips[0]] + " " + tail[slips[1]];
    s.rule = rule("Function and inverse", ["Zeros of a polynomial", "Rational function"], 1);
    return s;
  }
  function fnHline(id, c, q) {
    var k = c + q * q,
      n = P.hits(c, k),
      lo = [-q, k],
      hi = [q, k],
      s = { id: id, short: "Horizontal line test", ref: "3.1", scene: { mode: "hline", c: c, k: k, win: fnWin(c, k, q), challenge: true } },
      allOnce = P.hits(c, k) === 1 && P.hits(c, k + 1) === 1;
    s.prompt = "Take f(x) = " + P.quadText(0, c) + " on all real numbers and the horizontal line y = " + k + ". How often does the line meet the graph, and what does that mean for an inverse function?";
    s.opts = [
      opt("Once, at x = " + q + ": it has an inverse function", gpts([hi]), allOnce),
      opt("Twice, at x = " + MINUS + q + " and x = " + q + ": no inverse function on all real numbers", gpts([lo, hi]), n === 2),
      opt("Twice, so the inverse returns both values and is still a function", gpts([lo, hi]), false),
    ];
    s.why =
      "A function has an inverse function exactly when it is one-to-one, and the horizontal line test checks that: no horizontal line may meet the graph twice. Here " + V("y") + " = " + k + " meets " + V("x") + "<sup>2</sup>" + (c === 0 ? "" : c > 0 ? " + " + c : " " + MINUS + " " + -c) + " at " + V("x") + " = " + MINUS + q + " and " + V("x") + " = " + q + ", because " + q + "<sup>2</sup>" + (c === 0 ? "" : c > 0 ? " + " + c : " " + MINUS + " " + -c) + " = " + k + ". Two inputs give one output, so the inverse would not know which to return. The vertical line test answers a different question: whether the graph is a function at all.";
    s.rule = rule("Function and inverse", ["Rational function", "Zeros of a polynomial"], 2);
    return s;
  }
  function fnRestrict(id, side, q) {
    var v = q * q,
      truth = P.sqInverse(v, side),
      s = { id: id, short: "One side only", ref: "3.1", scene: { mode: "restrict", side: side, q: q, span: evenUp(v + 2), challenge: true } },
      both = "\u00b1" + q;
    s.prompt = "f(x) = x\u00b2 is restricted to " + (side > 0 ? "x \u2265 0" : "x \u2264 0") + " so that it is one-to-one. What does its inverse f\u207b\u00b9 give at " + v + "?";
    s.opts = [
      opt(P.num(q), gpts([[v, q]]), same(q, truth)),
      opt(P.num(-q), gpts([[v, -q]]), same(-q, truth)),
      opt(both, gpts([[v, q], [v, -q]]), false),
    ];
    s.why =
      "The inputs of " + V("f") + " are now " + (side > 0 ? "0 or positive" : "0 or negative") + ", so the inverse must return a value on that side: " + V("f") + "(" + P.num(side * q) + ") = " + v + ", hence " + V("f") + "<sup>\u22121</sup>(" + v + ") = " + P.num(side * q) + ". The value " + P.num(-side * q) + " lies on the removed half of the graph, and " + both + " would hand back two numbers for a single input, which a function never does.";
    s.rule = rule("Function and inverse", ["Logarithm and its inverse", "Zeros of a polynomial"], 0);
    return s;
  }
  function fnFixed() {
    return [place(fnSwap("fn-swap", 3, -2, 2), 2), place(fnInv("fn-undo", 4, 5, ["sign", "order"]), 3), place(fnHline("fn-line", 1, 2), 1), place(fnRestrict("fn-side", -1, 4), 2)];
  }
  function fnGen() {
    var kind = pick(["swap", "inv", "line", "side"]),
      s;
    if (kind === "swap") {
      var m = pick([2, 3, 4, 5]),
        b = pick([-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6]),
        a = pick([-3, -2, -1, 1, 2, 3]);
      if (P.lin(m, b, a) === 0 || Math.abs(P.lin(m, b, a)) === Math.abs(a)) return null;
      s = fnSwap("gen-fn-swap", m, b, a);
    } else if (kind === "inv") {
      var m2 = pick([2, 3, 4, 5]),
        b2 = pick([-7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7]);
      s = fnInv("gen-fn-undo", m2, b2, shuffle(["sign", "order", "recip"]).slice(0, 2));
    } else if (kind === "line") s = fnHline("gen-fn-line", rnd(8) - 3, 1 + rnd(3));
    else s = fnRestrict("gen-fn-side", pick([-1, 1]), 2 + rnd(3));
    return s;
  }
  register(fnb, { id: "function", title: "3.1 Functions and inverses" }, fnFixed(), fnGen);

  /* ================= 3.2 Polynomials and rational functions: where the graph meets the axis ================= */
  var ZWIN = { x0: -7, x1: 7, y0: -10, y1: 12 },
    RWIN = { x0: -7, x1: 7, y0: -8, y1: 8 };
  function joinList(list) {
    var t = list.map(function (v) { return P.num(v); });
    return t.length < 2 ? t.join("") : t.slice(0, -1).join(", ") + " and " + t[t.length - 1];
  }
  function botText(r) {
    return r === 0 ? "x" : "(x" + P.plus(-r) + ")";
  }
  function ratKind(st) {
    return st.cancel || st.s === st.r ? "hole" : "asymptote";
  }
  var polb = bench({
    id: "polynomial",
    lines: function (st) {
      return st.mode === "degree" ? 2 : 2;
    },
    defaults: function () {
      return { mode: "zeros", b: -2, c: -3, r1: -2, r2: 3, r: 2, s: -1, cancel: true, n: 3, k: 4, win: ZWIN };
    },
    modeDefaults: {
      zeros: { b: -2, c: -3, win: ZWIN },
      factors: { r1: -2, r2: 3, win: ZWIN },
      rational: { r: 2, s: -1, cancel: true, win: RWIN },
      degree: { n: 3, k: 4 },
    },
    visible: function (st) {
      return st.mode === "zeros" ? ["V"] : st.mode === "factors" ? ["r1", "r2"] : st.mode === "rational" ? ["r", "s"] : [];
    },
    panels: function (st) {
      return st.mode === "degree" ? [{ x0: 0, x1: 1, y0: 0, y1: 1 }] : [st.win];
    },
    handles: [
      {
        name: "V",
        get: function (st) {
          return [-st.b / 2, st.c - (st.b * st.b) / 4];
        },
        set: function (st, p) {
          var h = clamp(snap(p[0], 0.5), -3, 3),
            k = clamp(snap(p[1], 0.5), -9, 9);
          st.b = -2 * h;
          st.c = h * h + k;
        },
        nudge: function (st, d, big) {
          var h = -st.b / 2,
            k = st.c - (st.b * st.b) / 4,
            step = big ? 2 : 0.5;
          h = clamp(h + d[0] * step, -3, 3);
          k = clamp(k + d[1] * step, -9, 9);
          st.b = -2 * h;
          st.c = h * h + k;
        },
        label: function (st) {
          return "Lowest point of the parabola at " + P.pt([-st.b / 2, st.c - (st.b * st.b) / 4]) + ".";
        },
      },
      zeroHandle("r1", "first zero"),
      zeroHandle("r2", "second zero"),
      zeroHandle("r", "excluded input r"),
      zeroHandle("s", "root s of the top"),
    ],
    read: function (f, st) {
      var mode = f.querySelector("[data-view]").value;
      if (mode !== st.mode) {
        st.mode = mode;
        var d = polb.cfg.modeDefaults[mode];
        for (var k in d) st[k] = d[k];
      }
      st.b = +f.querySelector("[data-b]").value;
      st.c = +f.querySelector("[data-c]").value;
      st.r1 = +f.querySelector("[data-r1]").value;
      st.r2 = +f.querySelector("[data-r2]").value;
      st.r = +f.querySelector("[data-r]").value;
      st.s = +f.querySelector("[data-s]").value;
      st.cancel = f.querySelector("[data-cancel]").checked;
      st.n = +f.querySelector("[data-n]").value;
      st.k = +f.querySelector("[data-claim]").value;
      var show = { b: "zeros", c: "zeros", r1: "factors", r2: "factors", r: "rational", s: "rational", cancel: "rational", n: "degree", claim: "degree" };
      for (var key in show) f.querySelector("[data-" + key + "]").closest("label").hidden = st.mode !== show[key];
    },
    write: function (f, st) {
      f.querySelector("[data-view]").value = st.mode;
      [["b", "b"], ["c", "c"], ["r1", "r1"], ["r2", "r2"], ["r", "r"], ["s", "s"], ["n", "n"]].forEach(function (n) {
        f.querySelector("[data-" + n[0] + "]").value = st[n[1]];
        f.querySelector('[data-val="' + n[0] + '"]').textContent = P.num(st[n[1]]);
      });
      f.querySelector("[data-claim]").value = st.k;
      f.querySelector('[data-val="claim"]').textContent = String(st.k);
      f.querySelector("[data-cancel]").checked = !!st.cancel;
    },
    rows: function (st) {
      if (st.mode === "zeros") {
        var d = P.disc(1, st.b, st.c),
          z = P.zeros(1, st.b, st.c);
        return [["y", P.quadText(st.b, st.c)], ["\u0394 = b\u00b2 \u2212 4ac", P.num(d)], ["Real zeros", z.length === 0 ? "none" : z.map(function (v) { return "x = " + P.num(v); }).join(", ")], ["How many", P.zeroWord(z.length)]];
      }
      if (st.mode === "factors") {
        var e = P.expand(st.r1, st.r2);
        return [["Factors", P.factorText(st.r1) + P.factorText(st.r2)], ["Expanded", P.quadText(e.b, e.c)], ["Zeros", "x = " + P.num(st.r1) + (st.r1 === st.r2 ? " (twice)" : " and x = " + P.num(st.r2))], ["\u0394", P.num(P.disc(1, e.b, e.c))]];
      }
      if (st.mode === "rational") {
        var hole = ratKind(st) === "hole";
        return [
          ["Bottom is 0 at", "x = " + P.num(st.r)],
          ["Top", hole ? P.factorText(st.r) + P.factorText(st.s) : P.factorText(st.s)],
          ["At x = " + P.num(st.r), hole ? "a hole at " + P.pt([st.r, st.r - st.s]) : "a vertical asymptote"],
        ];
      }
      return [["Degree allowed", String(st.n)], ["Distinct zeros claimed", String(st.k)], ["Factors needed", String(st.k) + " (degree " + st.k + ")"], ["Possible?", st.k <= P.maxZeros(st.n) ? "yes" : "no: too many factors"]];
    },
    draw: function (g, st) {
      var c = g.c,
        t = st.t,
        w = st.win,
        xe = w ? w.x0 + (w.x1 - w.x0) * t : 0,
        shownEnd = st.challenge ? t : 1;
      if (st.mode === "zeros") {
        var f = function (x) { return x * x + st.b * x + st.c; },
          z = P.zeros(1, st.b, st.c),
          h = -st.b / 2,
          vy = st.c - (st.b * st.b) / 4,
          d = P.disc(1, st.b, st.c);
        g.caption([
          "y = " + P.quadText(st.b, st.c),
          !st.challenge || t >= 0.97 ? "\u0394 = b\u00b2 \u2212 4ac = " + P.num(d) + (d < 0 ? ": no real zero" : d === 0 ? ": one repeated zero" : ": two real zeros") : "The graph is traced from left to right",
        ]);
        g.axes({ step: 1, stepY: st.challenge ? 2 : 4 });
        g.fn(f, w.x0, w.x1, { col: c.blue, w: 3, upto: shownEnd, n: 140 });
        z.forEach(function (x) {
          if (!st.challenge || xe >= x - 1e-9) {
            g.dot([x, 0], { r: 6, col: c.ink });
            g.text("x = " + P.num(x), [x, 0], { dy: 27, weight: 800, size: 11 });
          }
        });
        if (!st.challenge || t >= 0.97) {
          g.dot([h, vy], { r: 5, hollow: true, col: c.ink });
          g.text("lowest point " + P.pt([h, vy]), [h, vy], { dy: vy > 0 ? 16 : 16, size: 11, col: c.ink });
        }
      } else if (st.mode === "factors") {
        var e = P.expand(st.r1, st.r2),
          pf = function (x) { return (x - st.r1) * (x - st.r2); };
        g.caption([
          "p(x) = " + P.factorText(st.r1) + P.factorText(st.r2),
          !st.challenge || t >= 0.97 ? (st.r1 === st.r2 ? "" : "Each bracket is 0 at one input: x = " + P.num(st.r1) + " and x = " + P.num(st.r2)) : "The graph is traced from left to right",
        ]);
        g.axes({ step: 1, stepY: st.challenge ? 2 : 4 });
        g.fn(pf, w.x0, w.x1, { col: c.blue, w: 3, upto: shownEnd, n: 140 });
        [st.r1, st.r2].forEach(function (x, i) {
          if (i === 1 && st.r1 === st.r2) return;
          if (!st.challenge || xe >= x - 1e-9) {
            g.dot([x, 0], { r: 6, col: c.ink });
            g.text("x = " + P.num(x), [x, 0], { dy: 27, weight: 800, size: 11 });
          }
        });
        void e;
      } else if (st.mode === "rational") {
        var hole = ratKind(st) === "hole",
          fr = hole ? function (x) { return x - st.s; } : function (x) { return (x - st.s) / (x - st.r); },
          topT = hole ? P.expandText(st.r, st.s) : "x" + P.plus(-st.s),
          xr = Math.min(xe, w.x1);
        g.caption(["R(x) = (" + topT + ")/" + botText(st.r), !st.challenge || t >= 0.97 ? (hole ? P.factorText(st.r) + " cancels: a hole, not an asymptote" : "Bottom is 0, top is not: a vertical asymptote") : "The graph is traced from left to right"]);
        g.axes({ step: 1, stepY: 2 });
        g.line([st.r, w.y0], [st.r, w.y1], { col: c.muted, dash: [6, 5], w: 1.5 });
        g.text("x = " + P.num(st.r), [st.r, w.y1], { dy: 12, dx: st.r > 0 ? -22 : 22, size: 11, col: c.muted });
        g.fn(fr, w.x0, Math.min(st.r - 0.03, xr), { col: c.blue, w: 3, n: 120 });
        if (xr > st.r) g.fn(fr, st.r + 0.03, xr, { col: c.blue, w: 3, n: 120 });
        if (!st.challenge || t >= 0.97) {
          if (hole) {
            g.dot([st.r, st.r - st.s], { r: 6, hollow: true, col: c.blue });
            g.text("hole at " + P.pt([st.r, st.r - st.s]), [st.r, st.r - st.s], { dy: 20, dx: st.r > 0 ? 8 : -8, size: 11, weight: 800, col: c.blue, align: st.r > 0 ? "left" : "right" });
          } else g.text("vertical asymptote", [st.r, -5.5], { dx: st.r > 0 ? -50 : 50, size: 11, weight: 800, col: c.blue });
        }
      } else {
        drawDegree(g, st);
      }
    },
  });
  function zeroHandle(name, what) {
    return {
      name: name,
      get: function (st) {
        return [st[name], 0];
      },
      set: function (st, p) {
        st[name] = clamp(snap(p[0], 1), -6, 6);
      },
      nudge: function (st, d, big) {
        st[name] = clamp(st[name] + (d[0] + d[1]) * (big ? 2 : 1), -6, 6);
      },
      label: function (st) {
        return "The " + what + " at x = " + P.num(st[name]) + ".";
      },
    };
  }
  // 3.2 degree: the factors queue up and drop into the slots a degree n polynomial has room for
  function drawDegree(g, st) {
    var c = g.c,
      t = st.t,
      p = g.panel(),
      n = st.n,
      k = st.k,
      zs = st.zs || [-2, -1, 1, 2, 3, 4].slice(0, k),
      W = p.r - p.l,
      units = n + (k > n ? 1 : 0),
      sw = Math.min(62, (W - 6) / units),
      H = p.b - p.t,
      ySlot = p.t + H * 0.34,
      yQ = p.t + H * 0.78,
      x0 = p.l + (W - sw * units) / 2,
      fin = !st.challenge || t >= 0.97;
    g.caption(["Zeros claimed: " + joinList(zs.slice(0, k)), fin ? k + " factors make degree " + k + (k > n ? ", more than " + n : ", within " + n) : "Each zero r brings its own factor (x \u2212 r)"]);
    g.label("room in degree " + n, p.l, ySlot - 34, { align: "left", size: 11, col: c.muted, weight: 700 });
    for (var i = 0; i < n; i++) g.box(x0 + sw * i + sw / 2, ySlot, sw - 6, 32);
    if (k > n) g.label("no room", x0 + sw * n + sw / 2, ySlot - 34, { size: 11, col: c.muted, weight: 700 });
    // slots drawn as rectangles with their width, so the chips sit inside them
    for (var j = 0; j < k; j++) {
      var q = seg(t, (j / k) * 0.8, (j / k) * 0.8 + 0.2),
        sx = x0 + sw * (j < n ? j : n) + sw / 2,
        qx = p.l + (W / k) * (j + 0.5),
        e = 1 - Math.pow(1 - q, 3),
        x = qx + (sx - qx) * e,
        y = yQ + (ySlot - yQ) * e,
        over = j >= n;
      if (!st.challenge) {
        x = sx;
        y = ySlot;
      }
      g.chip(P.factorText(zs[j]).replace(/^\((.*)\)$/, "$1"), x, y, { col: over ? c.ink : c.blue, dash: over ? [4, 3] : null, h: 28, size: 11 });
    }
    if (fin) {
      g.label(k + " factors, degree " + k, p.l + W / 2, yQ + 10, { size: 13, weight: 800, col: k > n ? c.ink : c.blue });
      g.label(k > n ? "more than the " + n + " the polynomial can hold" : "fits in degree " + n, p.l + W / 2, yQ + 28, { size: 12, col: c.muted });
    }
  }

  /* experiment 2: the challenges */
  function winFor(b, c) {
    var h = -b / 2,
      vy = c - (b * b) / 4,
      y1 = Math.max(vy, 0) + 6,
      xh = Math.sqrt(y1 - vy) + 1.2;
    return { x0: h - xh, x1: h + xh, y0: Math.min(vy, 0) - 1.5, y1: y1 };
  }
  function polyDisc(id, b, c) {
    var z = P.zeros(1, b, c),
      d = P.disc(1, b, c),
      h = -b / 2,
      vy = c - (b * b) / 4,
      s = { id: id, short: "Discriminant", ref: "3.2", scene: { mode: "zeros", b: b, c: c, win: winFor(b, c), challenge: true } },
      bsq = b < 0 ? "(" + P.num(b) + ")" : P.num(b);
    s.prompt = "How many real zeros does " + P.quadText(b, c) + " have?";
    s.opts = [
      opt("Two real zeros", null, z.length === 2),
      opt("One repeated zero", null, z.length === 1),
      opt("No real zeros", null, z.length === 0),
    ];
    s.why =
      "The discriminant decides: " + V("\u0394") + " = " + V("b") + "<sup>2</sup> \u2212 4" + V("a") + V("c") + " = " + (b === 0 ? "0" : bsq + "<sup>2</sup>") + " \u2212 4 \u00b7 1 \u00b7 " + (c < 0 ? "(" + P.num(c) + ")" : c) + " = " + P.num(d) + ". " +
      (z.length === 0
        ? "It is negative, so the formula would need the square root of a negative number and the graph never meets the horizontal axis: its lowest point " + P.pt([h, vy]) + " stays above it. A quadratic does not always have two zeros."
        : z.length === 1
        ? "It is 0, so the \u00b1 in the formula adds and subtracts 0 and the two zeros merge into one repeated zero, " + V("x") + " = " + P.num(h) + ", where the graph just touches the axis."
        : "It is positive, so the \u00b1 gives two different values, " + V("x") + " = " + P.num(z[0]) + " and " + V("x") + " = " + P.num(z[1]) + ". The graph crosses the axis twice, and its lowest point " + P.pt([h, vy]) + " lies below it.");
    s.rule = rule("Zeros of a polynomial", ["Rational function", "Function and inverse"], 1);
    return s;
  }
  function zerosLabel(z) {
    return "x = " + P.num(z[0]) + " and x = " + P.num(z[1]);
  }
  function polyFactor(id, r1, r2) {
    var e = P.expand(r1, r2),
      z = P.zeros(1, e.b, e.c),
      lo = Math.min(r1, r2),
      hi = Math.max(r1, r2),
      flip = [-hi, -lo],
      absv = [Math.abs(lo), Math.abs(hi)].sort(function (u, v) { return u - v; }),
      vy = -Math.pow((r1 - r2) / 2, 2),
      s = { id: id, short: "Factor theorem", ref: "3.2", scene: { mode: "factors", r1: r1, r2: r2, win: { x0: lo - 2.5, x1: hi + 2.5, y0: vy - 1.5, y1: 6 }, challenge: true } };
    s.prompt = "p(x) = " + P.factorText(r1) + P.factorText(r2) + ". Where does its graph meet the horizontal axis?";
    s.opts = [
      opt(zerosLabel(flip), { t: "xs", xs: flip }, same(flip[0], z[0]) && same(flip[1], z[1])),
      opt(zerosLabel(z), { t: "xs", xs: z }, true),
      opt(zerosLabel(absv), { t: "xs", xs: absv }, same(absv[0], z[0]) && same(absv[1], z[1])),
    ];
    s.why =
      "By the factor theorem a zero " + V("r") + " gives the factor (" + V("x") + " \u2212 " + V("r") + "), so each bracket is 0 at the input that cancels its number: " + P.factorText(r1) + " is 0 at " + V("x") + " = " + P.num(r1) + " and " + P.factorText(r2) + " at " + V("x") + " = " + P.num(r2) + ". Check: " + V("p") + "(" + P.num(r1) + ") = 0 and " + V("p") + "(" + P.num(r2) + ") = 0. Reading the numbers in the brackets as they stand gives " + P.num(flip[0]) + " and " + P.num(flip[1]) + ", which have the wrong signs, and " + P.num(absv[0]) + " and " + P.num(absv[1]) + " drop a sign altogether.";
    s.rule = rule("Zeros of a polynomial", ["Rational function", "Logarithm laws"], 2);
    return s;
  }
  function polyRational(id, kind, r, s0) {
    var e = P.expand(r, s0),
      topAtR = kind === "hole" ? r * r + e.b * r + e.c : r - s0,
      k = P.rationalKind(topAtR),
      fr = k === "hole" ? r - s0 : null,
      s = { id: id, short: "Hole or asymptote", ref: "3.2", scene: { mode: "rational", r: r, s: s0, cancel: kind === "hole", win: RWIN, challenge: true } },
      topText = kind === "hole" ? P.expandText(r, s0) : "x" + P.plus(-s0);
    s.prompt = "What happens to the graph of R(x) = (" + topText + ")/" + botText(r) + " at x = " + P.num(r) + "?";
    s.opts = [
      opt("A vertical asymptote at x = " + P.num(r), null, k === "asymptote"),
      opt(kind === "hole" ? "A hole at " + P.pt([r, r - s0]) + ": no output there" : "A hole at x = " + P.num(r) + ": no output there", kind === "hole" ? gpts([[r, r - s0]]) : null, k === "hole"),
      kind === "hole"
        ? opt("No problem: R(" + P.num(r) + ") = " + P.num(r - s0), gpts([[r, r - s0]]), false)
        : opt("A zero: the graph meets the horizontal axis at x = " + P.num(r), { t: "xs", xs: [r] }, topAtR === 0),
    ];
    s.why =
      kind === "hole"
        ? "The top factors as " + P.factorText(r) + P.factorText(s0) + ", and the factor " + P.factorText(r) + " cancels completely with the bottom, so " + V("R") + "(" + V("x") + ") = " + V("x") + P.plus(-s0) + " for every input except " + P.num(r) + ". By the rule for rational functions that leaves a hole at " + V("x") + " = " + P.num(r) + ", at height " + P.num(r) + P.plus(-s0).replace(/^ /, " ") + " = " + P.num(r - s0) + ", where " + V("R") + " has no output. It is not an asymptote, because no bottom factor is left, and cancelling does not make " + P.num(r) + " an allowed input again."
        : "At " + V("x") + " = " + P.num(r) + " the bottom is 0, and the top is " + P.num(r - s0) + ", which is not 0. No factor cancels, so there is no hole: close to " + P.num(r) + " the outputs grow without bound, a vertical asymptote at " + V("x") + " = " + P.num(r) + ". A zero of the graph needs the top to be 0, which happens at " + V("x") + " = " + P.num(s0) + ", not where the bottom is 0.";
    s.rule = rule("Rational function", ["Zeros of a polynomial", "Function and inverse"], 0);
    return s;
  }
  function polyDegree(id, n, zs) {
    var k = zs.length,
      possible = k <= P.maxZeros(n),
      s = { id: id, short: "At most n zeros", ref: "3.2", scene: { mode: "degree", n: n, k: k, zs: zs, challenge: true } },
      list = joinList(zs);
    s.prompt = "A polynomial of degree " + n + " is said to have the " + k + " distinct real zeros " + list + ". Is that possible?";
    if (!possible) {
      s.opts = [
        opt("No: degree " + n + " allows at most " + n + " distinct real zeros", null, !possible),
        opt("Yes: a larger leading coefficient allows more zeros", null, false),
        opt("Yes: a polynomial of degree " + n + " has " + (n + 1) + " zeros, one for each term", null, false),
      ];
    } else {
      s.opts = [
        opt("Yes: " + k + " factors give degree " + k + ", which fits in degree " + n, null, possible),
        opt("No: a polynomial of degree " + n + " has at most " + (n - 1) + " distinct real zero" + (n - 1 === 1 ? "" : "s"), null, false),
        opt("No: real zeros always come in pairs", null, false),
      ];
    }
    s.why =
      "Each zero " + V("r") + " gives a factor (" + V("x") + " \u2212 " + V("r") + ") by the factor theorem, and the factors multiply. " + k + " distinct zeros give " + k + " linear factors, a product of degree at least " + k + ". " +
      (possible
        ? "That is not above " + n + ", so it is possible: a polynomial of degree " + n + " has at most " + n + " distinct real zeros, and here there are " + k + ". Zeros do not need to come in pairs."
        : "That is above " + n + ", so it cannot be a polynomial of degree " + n + ": it has at most " + n + " distinct real zeros whatever its coefficients. The number of terms (" + (n + 1) + " for degree " + n + ") has no say.");
    s.rule = rule("Zeros of a polynomial", ["Rational function", "Function and inverse"], 0);
    return s;
  }
  function polyFixed() {
    return [place(polyDisc("poly-disc", -4, 6), 3), place(polyFactor("poly-factor", -2, 5), 2), place(polyRational("poly-hole", "hole", 3, -2), 1), place(polyDegree("poly-degree", 3, [-1, 0, 2, 5]), 3)];
  }
  function polyGen() {
    var kind = pick(["disc", "factor", "rational", "degree"]);
    if (kind === "disc") {
      var h = rnd(7) - 3,
        type = pick(["none", "one", "two"]),
        kk = 1 + rnd(4);
      if (type === "one" && h === 0) return null;
      return polyDisc("gen-poly-disc", -2 * h, type === "none" ? h * h + kk : type === "one" ? h * h : h * h - kk);
    }
    if (kind === "factor") {
      var a = 1 + rnd(6),
        b = 1 + rnd(6);
      if (a === b) return null;
      return rnd(2) ? polyFactor("gen-poly-factor", -a, b) : polyFactor("gen-poly-factor", a, -b);
    }
    if (kind === "rational") {
      var r = rnd(7) - 3,
        s0 = rnd(9) - 4;
      if (r === s0) return null;
      if (rnd(2)) return polyRational("gen-poly-hole", "hole", r, s0);
      return polyRational("gen-poly-asym", "asymptote", r, s0);
    }
    var n = 2 + rnd(4),
      k = rnd(2) ? n + 1 : n,
      pool = shuffle([-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, k).sort(function (u, v) { return u - v; });
    return polyDegree("gen-poly-degree", n, pool);
  }
  register(polb, { id: "polynomial", title: "3.2 Polynomials and rational functions" }, polyFixed(), polyGen);

  /* ================= 3.3 Exponentials and logarithms: a logarithm is an exponent ================= */
  var SWIN = { x0: -4, x1: 14, y0: -4, y1: 8 };
  function logName(a) {
    return "log" + P.sub(a);
  }
  // log with its base as a real subscript, for the explanations
  function LH(a) {
    return "log<sub>" + a + "</sub>";
  }
  // a number or 1/n as HTML
  function valHTML(v) {
    return v < 1 ? FR(1, Math.round(1 / v)) : String(v);
  }
  // a^p as a plain value for labels: 8, 1/8
  function powVal(a, p) {
    return p >= 0 ? String(Math.pow(a, p)) : "1/" + Math.pow(a, -p);
  }
  var expb = bench({
    id: "exponential",
    lines: function () {
      return 2;
    },
    defaults: function () {
      return { mode: "mirror", a: 2, p: 2, u: 2, v: 3, d: 2, n: 3, lo: -4, hi: 12, U: 8, win: SWIN, note: "" };
    },
    modeDefaults: { mirror: { p: 2 }, ruler: { u: 2, v: 3 }, solve: { d: 2, n: 3 } },
    visible: function (st) {
      return st.mode === "mirror" ? ["P"] : st.mode === "ruler" ? ["U", "W"] : ["L"];
    },
    panels: function (st) {
      if (st.mode === "mirror") return [{ x0: st.lo, x1: st.hi, y0: st.lo, y1: st.hi, equal: true }];
      if (st.mode === "ruler") return [{ x0: -0.4, x1: st.U, y0: 0, y1: 1 }];
      return [st.win];
    },
    handles: [
      {
        name: "P",
        get: function (st) {
          return [st.p, Math.pow(st.a, st.p)];
        },
        set: function (st, p) {
          st.p = pRange(st, snap(p[0], 0.5));
        },
        nudge: function (st, d, big) {
          st.p = pRange(st, st.p + (d[0] + d[1]) * (big ? 1 : 0.5));
        },
        label: function (st) {
          return "Point P = " + P.pt([st.p, Math.pow(st.a, st.p)]) + " on the exponential.";
        },
      },
      {
        name: "U",
        get: function (st) {
          return [st.u, 0.74];
        },
        set: function (st, p) {
          st.u = clamp(Math.round(p[0]), 1, 4);
        },
        nudge: function (st, d) {
          st.u = clamp(st.u + d[0] + d[1], 1, 4);
        },
        label: function (st) {
          return "The end of the first bar, log of " + Math.pow(st.a, st.u) + ".";
        },
      },
      {
        name: "W",
        get: function (st) {
          return [st.u + st.v, 0.5];
        },
        set: function (st, p) {
          st.v = clamp(Math.round(p[0]) - st.u, 1, 4);
        },
        nudge: function (st, d) {
          st.v = clamp(st.v + d[0] + d[1], 1, 4);
        },
        label: function (st) {
          return "The end of the second bar, log of " + Math.pow(st.a, st.v) + ".";
        },
      },
      {
        name: "L",
        get: function (st) {
          return [st.win.x1 - 0.8, st.n];
        },
        set: function (st, p) {
          st.n = clamp(snap(p[1], 0.5), 0.5, 5);
        },
        nudge: function (st, d, big) {
          st.n = clamp(st.n + (d[0] + d[1]) * (big ? 1 : 0.5), 0.5, 5);
        },
        label: function (st) {
          return "The level line y = " + P.num(st.n) + ".";
        },
      },
    ],
    read: function (f, st) {
      var mode = f.querySelector("[data-view]").value;
      if (mode !== st.mode) {
        st.mode = mode;
        var dd = expb.cfg.modeDefaults[mode];
        for (var k in dd) st[k] = dd[k];
      }
      st.a = +f.querySelector("[data-a]").value;
      st.d = +f.querySelector("[data-d]").value;
      st.n = +f.querySelector("[data-n]").value;
      if (st.mode === "mirror") st.p = pRange(st, st.p);
      if (st.mode === "ruler") st.U = Math.max(8, st.u + st.v + 2);
      var show = { d: "solve", n: "solve" };
      for (var key in show) f.querySelector("[data-" + key + "]").closest("label").hidden = st.mode !== show[key];
    },
    write: function (f, st) {
      f.querySelector("[data-view]").value = st.mode;
      f.querySelector("[data-a]").value = String(st.a);
      ["d", "n"].forEach(function (n) {
        f.querySelector("[data-" + n + "]").value = st[n];
        f.querySelector('[data-val="' + n + '"]').textContent = P.num(st[n]);
      });
    },
    rows: function (st) {
      var a = st.a;
      if (st.mode === "mirror") {
        var x = Math.pow(a, st.p);
        return [["Exponential point P", P.pt([st.p, x])], ["Mirror image P\u2032", P.pt([x, st.p])], [logName(a) + " " + P.num(x), P.num(P.logb(a, x))], ["Reads as", a + " to the power " + P.num(st.p) + " is " + P.num(x)]];
      }
      if (st.mode === "ruler") {
        var xa = Math.pow(a, st.u),
          xb = Math.pow(a, st.v);
        return [[logName(a) + " " + xa + " + " + logName(a) + " " + xb, st.u + " + " + st.v + " = " + (st.u + st.v)], ["Same as", logName(a) + " " + xa * xb], ["Not " + logName(a) + " " + (xa + xb), P.num(P.logb(a, xa + xb)) + " is not " + (st.u + st.v)]];
      }
      var roots = P.logSumRoots(a, st.n, st.d),
        good = roots.filter(function (r) { return r > st.d && r > 0; });
      return [
        ["Equation", logName(a) + " x + " + logName(a) + "(x \u2212 " + st.d + ") = " + P.num(st.n)],
        ["Quadratic gives", roots.map(function (r) { return "x = " + P.num(r); }).join(" or ")],
        ["Inside the domain", good.length ? good.map(function (r) { return "x = " + P.num(r); }).join(", ") : "none"],
      ];
    },
    draw: function (g, st) {
      var c = g.c,
        t = st.t,
        a = st.a,
        fin = !st.challenge || t >= 0.97;
      if (st.mode === "mirror") {
        var lo = st.lo,
          hi = st.hi,
          top = Math.log(hi) / Math.log(a),
          x = Math.pow(a, st.p),
          P0 = [st.p, x],
          P1 = [x, st.p],
          cur = lerp(P0, P1, t);
        g.caption(["Exponential (ink) and its mirror image (blue)", "Base " + a + ": the mirror line is y = x"]);
        g.axes({ step: niceStep(hi - lo) });
        g.line([lo, lo], [hi, hi], { col: c.muted, dash: [6, 5], w: 1.5 });
        g.fn(function (u) { return Math.pow(a, u); }, lo, top, { col: c.ink, w: 2.5, n: 120 });
        g.param(function (u) { return [Math.pow(a, u), u]; }, lo, top, { col: c.blue, w: 3, upto: t, n: 120 });
        if (t > 0) g.line(P0, cur, { col: c.blue, dash: [4, 3], w: 1.5 });
        g.dot(P0, { col: c.ink });
        g.text("P = " + P.pt(P0), P0, { dy: -15, dx: P0[0] < 0 ? 36 : 0 });
        if (t > 0) g.dot(cur, { r: 6, col: c.blue });
        if (fin) g.text("P\u2032 = " + P.pt(P1), P1, { dy: 16, dx: 6, col: c.blue, weight: 800 });
        if (fin && st.note) g.text(st.note, [lo * 0.5, hi * 0.5], { size: 12, weight: 800, col: c.blue });
      } else if (st.mode === "ruler") {
        drawRuler(g, st);
      } else {
        var w = st.win,
          d = st.d,
          n = st.n,
          f = function (xv) { return P.logSum(a, d, xv); },
          x0 = d + 0.03,
          xe = x0 + (w.x1 - x0) * (st.challenge ? t : 1),
          roots = P.logSumRoots(a, n, d);
        g.caption([logName(a) + " x + " + logName(a) + "(x \u2212 " + d + ") = " + P.num(n), fin ? "Only the root inside the domain stays" : "Both logs are defined only for x > " + d]);
        g.axes({ step: niceStep(w.x1 - w.x0), stepY: 1 });
        g.line([d, w.y0], [d, w.y1], { col: c.muted, dash: [5, 4], w: 1.5 });
        g.text("x = " + d, [d, w.y1], { dy: 12, dx: 24, size: 11, col: c.muted });
        g.line([w.x0, n], [w.x1, n], { col: c.ink, dash: [6, 4], w: 1.5 });
        g.fn(f, x0, w.x1, { col: c.blue, w: 3, upto: st.challenge ? t : 1, n: 200 });
        roots.forEach(function (r) {
          var valid = r > d && r > 0;
          if (valid && r <= w.x1 && (!st.challenge || xe >= r)) {
            g.dot([r, n], { r: 6, col: c.blue });
            g.text("x = " + P.num(r), [r, n], { dy: 16, dx: 6, weight: 800, col: c.blue, size: 12 });
          }
          if (!valid && fin && r >= w.x0) {
            g.dot([r, 0], { r: 6, hollow: true, col: c.ink });
            g.text("x = " + P.num(r) + ": negative input", [r, 0], { dy: 30, dx: 40, size: 11, weight: 700 });
          }
        });
      }
    },
  });
  // keep the point inside the window: base ^ p stays under the top of the picture
  function pRange(st, p) {
    return clamp(p, -3, Math.floor((Math.log(st.hi - 1) / Math.log(st.a)) * 2) / 2);
  }
  // 3.3 ruler: lengths are logarithms, so adding lengths is multiplying numbers
  function drawRuler(g, st) {
    var c = g.c,
      t = st.t,
      a = st.a,
      u = st.u,
      v = st.v,
      fin = !st.challenge || t >= 0.97,
      slide = st.challenge ? 1 - Math.pow(1 - seg(t, 0, 0.5), 3) : 1,
      yA = 0.78,
      yB = 0.52,
      yT = 0.24,
      na = Math.pow(a, u),
      nb = Math.pow(a, v);
    g.caption(["Lengths on this ruler are logarithms", fin ? "Slide bar 2 on: lengths add, numbers multiply" : "Each bar is as long as the log of its number"]);
    g.line([0, yA], [u, yA], { col: c.ink, w: 12 });
    g.text(logName(a) + " " + na, [u / 2, yA], { dy: -17, size: 12, weight: 800 });
    g.line([u * slide, yB], [u * slide + v, yB], { col: c.blue, w: 12 });
    g.text(logName(a) + " " + nb, [u * slide + v / 2, yB], { dy: 17, size: 12, weight: 800, col: c.blue });
    if (!st.challenge || t > 0.5) {
      var al = st.challenge ? seg(t, 0.5, 0.85) : 1;
      for (var k = 0; k <= Math.min(u + v + 1, 9); k++) {
        var on = k === u + v;
        g.line([k, yT - 0.05], [k, yT + 0.05], { col: on ? c.blue : c.muted, w: on ? 3 : 1.5 });
        if (al > 0.4) g.text(String(Math.pow(a, k)), [k, yT], { dy: 15, size: 11, weight: on ? 800 : 500, col: on ? c.blue : c.muted });
      }
      g.line([0, yT], [Math.min(u + v + 1, 9), yT], { col: c.muted, w: 1.5 });
    }
    if (fin) {
      g.line([u + v, yB], [u + v, yT], { col: c.blue, dash: [4, 3], w: 1.5 });
      g.text("= " + logName(a) + " " + na * nb, [u + v, yB], { dy: -17, dx: -4, size: 12, weight: 800, col: c.blue, align: "right" });
    }
  }
  /* experiment 3: the challenges */
  function expDef(id, a, p) {
    var x = Math.pow(a, p),
      hi = evenUp(Math.max(x, p, 4) + 2),
      xt = powVal(a, p),
      right = P.logb(a, x),
      slip1 = p >= 0 ? x / a : -p,
      slip2 = p >= 0 ? x * a : 1 / p,
      s = { id: id, short: "Log is an exponent", ref: "3.3", scene: { mode: "mirror", a: a, p: p, lo: -3, hi: hi, note: "" } };
    s.prompt = "What is " + logName(a) + " " + (p >= 0 ? xt : "(" + xt + ")") + "?";
    s.opts = [
      opt(P.num(slip1), gpts([[x, slip1]]), same(slip1, right)),
      opt(P.num(right), gpts([[x, right]]), true),
      opt(p >= 0 ? P.num(slip2) : P.ratText(1, p), gpts([[x, slip2]]), same(slip2, right)),
    ];
    s.why =
      LH(a) + " " + valHTML(x) + " asks which power of " + a + " gives " + valHTML(x) + ". Since " + a + "<sup>" + P.num(p) + "</sup> = " + valHTML(x) + ", the answer is " + P.num(p) + ". On the mirror picture the point " + P.pt([p, x]) + " of the exponential reflects to " + P.pt([x, p]) + " on the logarithm: its height is the exponent. " +
      (p >= 0
        ? "Dividing " + x + " by " + a + " (" + P.num(slip1) + ") or multiplying it (" + P.num(slip2) + ") treats the logarithm as arithmetic on " + x + " instead of an exponent."
        : "Dropping the sign (" + P.num(slip1) + ") or taking the reciprocal of the exponent (" + P.ratText(1, p) + ") both lose that the exponent itself is " + P.num(p) + ".");
    s.rule = rule("Logarithm and its inverse", ["Logarithm laws", "Function and inverse"], 1);
    return s;
  }
  function expLaw(id, a, u, v) {
    var na = Math.pow(a, u),
      nb = Math.pow(a, v),
      right = na * nb,
      slipAdd = na + nb,
      slipMul = Math.pow(a, u * v),
      U = Math.ceil(Math.max(u + v, u * v, P.logb(a, slipAdd)) + 1.5),
      s = { id: id, short: "Add logs, multiply numbers", ref: "3.3", scene: { mode: "ruler", a: a, u: u, v: v, U: Math.max(8, U) } },
      truth = u + v;
    function lineAt(val) {
      return { t: "vline", x: P.logb(a, val) };
    }
    s.prompt = logName(a) + " " + na + " + " + logName(a) + " " + nb + " equals " + logName(a) + " of which number?";
    s.opts = [
      opt(String(slipAdd), lineAt(slipAdd), same(P.logb(a, slipAdd), truth)),
      opt(String(slipMul), lineAt(slipMul), same(P.logb(a, slipMul), truth)),
      opt(String(right), lineAt(right), same(P.logb(a, right), truth)),
    ];
    s.why =
      LH(a) + " " + na + " = " + u + " and " + LH(a) + " " + nb + " = " + v + ", because " + a + "<sup>" + u + "</sup> = " + na + " and " + a + "<sup>" + v + "</sup> = " + nb + ". The sum is " + (u + v) + ", which is " + LH(a) + " " + right + " since " + a + "<sup>" + (u + v) + "</sup> = " + right + ". This is the product law: adding logarithms multiplies the inputs, " + na + " \u00b7 " + nb + " = " + right + ". Adding the inputs (" + slipAdd + ") gives a log of about " + P.num(P.logb(a, slipAdd)) + ", and multiplying the logarithms, " + u + " \u00b7 " + v + " = " + u * v + ", gives " + a + "<sup>" + u * v + "</sup> = " + slipMul + ".";
    s.rule = rule("Logarithm laws", ["Logarithm and its inverse", "Zeros of a polynomial"], 1);
    return s;
  }
  function expDomain(id, a, neg, pos) {
    var lo = -(Math.abs(neg) + 1),
      posText = pos < 1 ? "1/" + Math.round(1 / pos) : String(pos),
      p = P.logb(a, pos),
      hi = evenUp(Math.max(pos, 4) + 2),
      s = { id: id, short: "Positive inputs only", ref: "3.3", scene: { mode: "mirror", a: a, p: p, lo: Math.max(lo, -9), hi: hi, note: "no graph for x \u2264 0" } };
    s.prompt = "Which of these numbers can be put into " + logName(a) + " to get a real answer?";
    s.opts = [
      opt(posText, { t: "vline", x: pos }, pos > 0),
      opt(P.num(neg), { t: "vline", x: neg }, neg > 0),
      opt("0", { t: "vline", x: 0 }, 0 > 0),
    ];
    s.why =
      LH(a) + " " + V("x") + " asks for the power of " + a + " that gives " + V("x") + ", and " + a + " raised to any real power is positive. So only positive inputs work: " + LH(a) + " " + valHTML(pos) + " = " + P.num(p) + " because " + a + "<sup>" + P.num(p) + "</sup> = " + valHTML(pos) + ". No power of " + a + " gives " + P.num(neg) + " or 0, so those inputs have no logarithm: the mirror image of the exponential stays to the right of the vertical axis.";
    s.rule = rule("Logarithm and its inverse", ["Logarithm laws", "Rational function"], 0);
    return s;
  }
  function sameSet(x, y) {
    return x.length === y.length && x.every(function (v, i) { return same(v, y[i]); });
  }
  function expSolve(id, a, n, u, v) {
    var d = v - u,
      validRoots = P.logSumRoots(a, n, d).filter(function (r) { return r > d && r > 0 && same(P.logSum(a, d, r), n); }),
      s = { id: id, short: "Check the domain", ref: "3.3", scene: { mode: "solve", a: a, n: n, d: d, u: u, v: v, win: { x0: -u - 1.6, x1: v + 3.5, y0: -3, y1: n + 2.5 }, challenge: true } };
    function sol(set) {
      var texts = set.map(function (r) { return "x = " + P.num(r); });
      return texts.join(" or ");
    }
    s.prompt = "Solve " + logName(a) + " x + " + logName(a) + "(x \u2212 " + d + ") = " + n + ".";
    s.opts = [
      opt(sol([v]), gpts([[v, n]]), sameSet([v], validRoots)),
      opt(sol([-u, v]), gpts([[-u, 0], [v, n]]), sameSet([-u, v], validRoots)),
      opt(sol([-u]), gpts([[-u, 0]]), sameSet([-u], validRoots)),
    ];
    s.why =
      "Combine the logarithms with the product law: " + LH(a) + " " + V("x") + " + " + LH(a) + "(" + V("x") + " \u2212 " + d + ") = " + LH(a) + "(" + V("x") + "(" + V("x") + " \u2212 " + d + ")), so " + V("x") + "(" + V("x") + " \u2212 " + d + ") = " + a + "<sup>" + n + "</sup> = " + Math.pow(a, n) + ". That is " + V("x") + "<sup>2</sup> \u2212 " + d + V("x") + " \u2212 " + Math.pow(a, n) + " = 0, which factors as (" + V("x") + " \u2212 " + v + ")(" + V("x") + " + " + u + ") = 0. Both " + V("x") + " = " + v + " and " + V("x") + " = " + MINUS + u + " solve the quadratic, but " + V("x") + " = " + MINUS + u + " puts negative numbers inside the logarithms, which is not allowed. Only " + V("x") + " = " + v + " stays. Check: " + LH(a) + " " + v + " + " + LH(a) + " " + u + " = " + P.num(P.logb(a, v)) + " + " + P.num(P.logb(a, u)) + " = " + n + ".";
    s.rule = rule("Logarithm laws", ["Zeros of a polynomial", "Logarithm and its inverse"], 0);
    return s;
  }
  var SOLVES = [[2, 3, 2, 4], [2, 3, 1, 8], [2, 4, 1, 16], [2, 4, 2, 8], [2, 5, 2, 16], [2, 5, 4, 8], [3, 2, 1, 9], [3, 3, 3, 9]];
  function expFixed() {
    return [place(expDef("exp-def", 2, 4), 1), place(expLaw("exp-law", 3, 2, 3), 3), place(expDomain("exp-domain", 2, -4, 0.25), 2), place(expSolve("exp-solve", 2, 3, 2, 4), 2)];
  }
  function expGen() {
    var kind = pick(["def", "law", "domain", "solve"]);
    if (kind === "def") {
      var a = pick([2, 2, 3, 4, 5]),
        p = a === 2 ? pick([2, 3, 4, -1, -2, -3]) : a === 3 ? pick([2, -1, -2]) : pick([2, -1]);
      return expDef("gen-exp-def", a, p);
    }
    if (kind === "law") {
      var a2 = pick([2, 3, 4, 5]),
        u = 1 + rnd(4),
        v = 1 + rnd(4);
      if (u === v || u * v === u + v || Math.max(u + v, u * v) > 7) return null;
      return expLaw("gen-exp-law", a2, u, v);
    }
    if (kind === "domain") {
      var a3 = pick([2, 3, 4]),
        j = pick([-2, -1, 1, 2]);
      return expDomain("gen-exp-domain", a3, -Math.pow(a3, 1 + rnd(2)), Math.pow(a3, j));
    }
    var q = pick(SOLVES);
    return expSolve("gen-exp-solve", q[0], q[1], q[2], q[3]);
  }
  register(expb, { id: "exponential", title: "3.3 Exponentials and logarithms" }, expFixed(), expGen);

  /* ================= 3.4 Angles and trigonometric functions: a point turning round the unit circle ================= */
  var TAU = 2 * PI,
    RAD = PI / 180;
  // "√3/2" and "−1/2" as HTML with a stacked fraction
  function fracify(txt) {
    var neg = txt.charAt(0) === MINUS,
      m = neg ? txt.slice(1) : txt,
      i = m.indexOf("/");
    return (neg ? MINUS : "") + (i < 0 ? m : FR(m.slice(0, i), m.slice(i + 1)));
  }
  function parenNeg(h) {
    return h.charAt(0) === MINUS ? "(" + h + ")" : h;
  }
  function degOf(th) {
    return Math.round(((th * 180) / PI) * 10) / 10;
  }
  function wfn(st) {
    return function (x) {
      return st.A * Math[st.fn](st.B * x) + st.D;
    };
  }
  function trigPanels(st) {
    var rect = { fx: [0, 1] };
    if (st.mode === "signs") return [{ x0: -1.4, x1: 1.4, y0: -1.4, y1: 1.4, equal: true }];
    if (st.mode === "angle") return [{ x0: -1.45, x1: 1.45, y0: -1.3, y1: 1.3, equal: true, fy: [0, 0.66] }, { x0: -0.25, x1: TAU + 0.35, y0: 0, y1: 1, fy: [0.72, 1] }];
    var h = Math.max(Math.abs(st.A) + 1.2, 1.4),
      wave = { x0: -0.3, x1: TAU + 0.3, y0: st.D - h, y1: st.D + h };
    void rect;
    if (!st.circle) return [wave];
    wave.fy = [0.46, 1];
    return [{ x0: -1.45, x1: 1.45, y0: -1.3, y1: 1.3, equal: true, fy: [0, 0.4] }, wave];
  }
  var trigb = bench({
    id: "trig",
    lines: function (st) {
      return 2;
    },
    defaults: function () {
      return { mode: "angle", th: (2 * PI) / 3, A: 2, B: 2, D: 0, fn: "sin", circle: true, x: PI / 3, arc: null, ask: "", winY: 0 };
    },
    modeDefaults: { angle: { th: (2 * PI) / 3, arc: null }, signs: { th: (5 * PI) / 4 }, wave: { A: 2, B: 2, D: 0, x: PI / 3, circle: true, ask: "" } },
    visible: function (st) {
      return st.mode === "wave" ? ["X"] : ["T"];
    },
    panels: trigPanels,
    handles: [
      {
        name: "T",
        panel: 0,
        get: function (st) {
          return [Math.cos(st.th), Math.sin(st.th)];
        },
        set: function (st, p) {
          var a = (Math.round((Math.atan2(p[1], p[0]) * 12) / PI) * PI) / 12;
          st.th = a < 0 ? a + TAU : a;
          st.arc = null;
        },
        nudge: function (st, d, big) {
          var s = (d[0] + d[1]) * (big ? 3 : 1) * (PI / 12),
            a = Math.round((st.th + s) * 12 / PI) * PI / 12;
          st.th = ((a % TAU) + TAU) % TAU;
          st.arc = null;
        },
        label: function (st) {
          return "The point at the angle " + degOf(st.th) + " degrees on the circle.";
        },
      },
      {
        name: "X",
        panel: function (st) {
          return st.circle ? 1 : 0;
        },
        get: function (st) {
          return [st.x, wfn(st)(st.x)];
        },
        set: function (st, p) {
          st.x = clamp(Math.round((p[0] * 12) / PI) * (PI / 12), 0, TAU);
        },
        nudge: function (st, d, big) {
          st.x = clamp(st.x + (d[0] + d[1]) * (big ? 3 : 1) * (PI / 12), 0, TAU);
        },
        label: function (st) {
          return "The point on the wave at x = " + P.num(st.x) + ".";
        },
      },
    ],
    read: function (f, st) {
      var mode = f.querySelector("[data-view]").value;
      if (mode !== st.mode) {
        st.mode = mode;
        var d = trigb.cfg.modeDefaults[mode];
        for (var k in d) st[k] = d[k];
      }
      st.A = +f.querySelector("[data-A]").value;
      st.B = +f.querySelector("[data-B]").value;
      st.D = +f.querySelector("[data-D]").value;
      st.fn = f.querySelector("[data-fn]").value;
      var show = { A: "wave", B: "wave", D: "wave", fn: "wave" };
      for (var key in show) f.querySelector("[data-" + key + "]").closest("label").hidden = st.mode !== show[key];
    },
    write: function (f, st) {
      f.querySelector("[data-view]").value = st.mode;
      ["A", "B", "D"].forEach(function (n) {
        f.querySelector("[data-" + n + "]").value = st[n];
        f.querySelector('[data-val="' + n + '"]').textContent = P.num(st[n]);
      });
      f.querySelector("[data-fn]").value = st.fn;
    },
    rows: function (st) {
      if (st.mode === "wave") {
        var wf = wfn(st);
        return [
          ["Wave", "y = " + (st.A === 1 ? "" : st.A + " ") + st.fn + "(" + (st.B === 1 ? "" : st.B) + "x)" + P.plus(st.D)],
          ["Amplitude |A|", String(Math.abs(st.A))],
          ["Period 2\u03c0 \u00f7 |B|", P.periodText(st.B)],
          ["Midline", "y = " + P.num(st.D)],
          ["Greatest, least", P.num(P.waveMax(st.A, st.D)) + ", " + P.num(P.waveMin(st.A, st.D))],
          ["At x = " + P.radText(st.x), "y = " + P.num(wf(st.x))],
        ];
      }
      var c = Math.cos(st.th),
        s = Math.sin(st.th),
        sg = P.signs(st.th),
        q = P.quadrantDeg(Math.round(degOf(st.th)));
      return [
        ["Angle \u03b8", P.num(degOf(st.th)) + "\u00b0 = " + P.radText(st.th)],
        ["\u03b8 as a number", P.num(st.th) + " rad"],
        ["cos \u03b8", P.num(c) + " (" + P.signWord(sg[0]) + ")"],
        ["sin \u03b8", P.num(s) + " (" + P.signWord(sg[1]) + ")"],
        ["Quadrant", q === "axis" ? "on an axis" : q],
      ];
    },
    draw: function (g, st) {
      var c = g.c,
        t = st.t,
        fin = !st.challenge || t >= 0.97;
      if (st.mode === "wave") return drawWave(g, st);
      var th = st.th,
        cur = th * (st.challenge ? t : 1),
        R = st.arc ? 1 : 1,
        P0 = [Math.cos(th), Math.sin(th)];
      // the unit circle, axes and quadrant numerals
      g.use(0);
      g.axes({ noGrid: true, noLabels: true });
      g.ring([0, 0], R, { col: c.muted, w: 1.5 });
      [["I", 1, 1], ["II", -1, 1], ["III", -1, -1], ["IV", 1, -1]].forEach(function (q) {
        g.text(q[0], [q[1] * 1.08, q[2] * 1.08], { size: 12, col: c.muted, weight: 700 });
      });
      var line1 = st.mode === "signs" ? "The point (cos \u03b8, sin \u03b8) at \u03b8 = " + P.radText(th) : st.arc ? "An arc of length " + st.arc.s + " along a circle with radius " + st.arc.r : "\u03b8 = " + P.num(degOf(th)) + "\u00b0 is a turn of the point along the circle";
      var line2 = st.mode === "signs" ? (fin ? "Press Reveal to see the two legs" : "Press Reveal to see the two legs") : fin ? (st.arc ? "\u03b8 = " + st.arc.s + " \u00f7 " + st.arc.r + " = " + P.num(th) + " radians" : "Arc length on a unit circle = angle in radians") : "The arc is traced from the start of the circle";
      if (st.mode === "signs" && fin) {
        var sg = P.signs(th);
        line2 = "cos \u03b8 is " + P.signWord(sg[0]) + " and sin \u03b8 is " + P.signWord(sg[1]);
      }
      g.caption([line1, line2]);
      g.line([0, 0], P0, { col: c.ink, w: 2.5 });
      if (st.mode === "angle") {
        g.arc(0.3, 0, th, { col: c.muted, dash: [4, 3], w: 2 });
        g.arc(1, 0, cur, { col: c.blue, w: 4 });
        if (st.challenge && t > 0) g.dot([Math.cos(cur), Math.sin(cur)], { r: 6, col: c.blue });
        g.dot(P0, { r: 5, col: c.ink });
        if (fin) g.text("\u03b8", [Math.cos(th / 2) * 0.55, Math.sin(th / 2) * 0.55], { size: 14, weight: 800, col: c.blue });
        if (st.arc) g.text("radius " + st.arc.r, [Math.cos(th) * 0.5, Math.sin(th) * 0.5], { dy: -11, dx: 12, size: 11, col: c.muted });
        // the arc laid out straight: its length, counted in radii, is the angle in radians
        g.use(1);
        var yb = 0.5,
          ticks = st.arc ? [0, 1, 2, 3, 4, 5, 6] : [0, PI / 2, PI, (3 * PI) / 2, TAU];
        g.line([0, yb], [TAU, yb], { col: c.muted, w: 1.5 });
        ticks.forEach(function (v, i) {
          g.line([v, yb - 0.12], [v, yb + 0.12], { col: c.muted, w: 1.5 });
          g.text(st.arc ? String(v) : ["0", "\u03c0/2", "\u03c0", "3\u03c0/2", "2\u03c0"][i], [v, yb], { dy: 16, size: 11, col: c.muted, weight: 600 });
        });
        if (cur > 0) g.line([0, yb], [cur, yb], { col: c.blue, w: 5 });
        g.dot([cur, yb], { r: 5, col: c.blue });
        if (fin) g.text(st.arc ? "= " + P.num(th) + " radii" : "= " + P.radText(th) + " \u2248 " + P.num(th), [Math.min(cur, TAU - 1.2) + 0.35, yb], { dy: -16, size: 12, weight: 800, col: c.blue });
      } else {
        // signs: the two legs of the right triangle drawn from the origin
        var cx = Math.cos(th),
          sy = Math.sin(th),
          a1 = seg(t, 0, 0.5),
          a2 = seg(t, 0.5, 1);
        if (!st.challenge) {
          a1 = 1;
          a2 = 1;
        }
        g.dot(P0, { r: 6, col: c.ink });
        if (a1 > 0) g.line([0, 0], [cx * a1, 0], { col: c.blue, w: 4 });
        if (a2 > 0) g.line([cx, 0], [cx, sy * a2], { col: c.blue, w: 4, dash: [6, 4] });
        if (fin) {
          var sg2 = P.signs(th);
          g.text("cos " + (sg2[0] < 0 ? "< 0" : sg2[0] > 0 ? "> 0" : "= 0"), [cx / 2, 0], { dy: sy >= 0 ? 17 : -17, size: 12, weight: 800, col: c.blue });
          g.text("sin " + (sg2[1] < 0 ? "< 0" : sg2[1] > 0 ? "> 0" : "= 0"), [cx, sy / 2], { dx: cx >= 0 ? 36 : -36, size: 12, weight: 800, col: c.blue });
        }
      }
    },
  });
  function drawWave(g, st) {
    var c = g.c,
      t = st.t,
      fin = !st.challenge || t >= 0.97,
      wf = wfn(st),
      xe = TAU * (st.challenge ? t : 1),
      wi = st.circle ? 1 : 0,
      A = Math.abs(st.A),
      fnName = st.fn + "(" + (st.B === 1 ? "" : st.B) + "x)",
      eq = "y = " + (st.A === 1 ? "" : st.A + " ") + fnName + P.plus(st.D);
    g.caption([
      eq,
      st.ask === "period" ? (fin ? "One cycle: " + st.B + "x goes once round, x = 2\u03c0 \u00f7 " + st.B : "The point turns " + st.B + " times as fast as x") : st.ask ? (fin ? "Highest and lowest points of the wave" : "The wave is traced from left to right") : "The point turns B times as fast as x",
    ]);
    if (st.circle) {
      g.use(0);
      g.axes({ noGrid: true, noLabels: true });
      g.ring([0, 0], 1, { col: c.muted, w: 1.5 });
      var ang = st.B * (st.challenge ? xe : st.x),
        q = [Math.cos(ang), Math.sin(ang)];
      if (st.fn === "cos") q = [Math.cos(ang), Math.sin(ang)];
      g.line([0, 0], q, { col: c.ink, w: 2.5 });
      g.dot(q, { r: 5, col: c.blue });
      g.text("angle " + (st.B === 1 ? "" : st.B) + "x", [-1.0, -0.95], { size: 11, col: c.muted, dx: 18 });
    }
    g.use(wi);
    var p = g.panel(),
      xt = [[PI / 2, "\u03c0/2"], [PI, "\u03c0"], [(3 * PI) / 2, "3\u03c0/2"], [TAU, "2\u03c0"]];
    g.axes({ noGrid: false, xt: xt, stepX: PI / 2, stepY: A > 3 ? 2 : 1 });
    var level = st.ask === "max" ? P.waveMax(st.A, st.D) : st.ask === "min" ? P.waveMin(st.A, st.D) : null;
    if (st.ask === "max" || st.ask === "min" || !st.challenge) g.line([p.x0, st.D], [p.x1, st.D], { col: c.muted, dash: [5, 4], w: 1.5 });
    if (!st.challenge || t > 0) g.fn(wf, 0, TAU, { col: c.blue, w: 3, upto: st.challenge ? t : 1, n: 240 });
    if (st.challenge || true) {
      if (fin && st.ask === "period") {
        var per = TAU / Math.abs(st.B),
          yb = A + st.D + 0.55;
        g.line([0, yb], [per, yb], { col: c.ink, w: 2 });
        g.line([0, yb - 0.15], [0, yb + 0.15], { col: c.ink, w: 2 });
        g.line([per, yb - 0.15], [per, yb + 0.15], { col: c.ink, w: 2 });
        g.text("one period = " + P.periodText(st.B), [per / 2, yb], { dy: -12, size: 12, weight: 800, col: c.ink, dx: per < 1.5 ? 36 : 0 });
      }
      if (fin && level !== null) {
        g.line([p.x0, level], [p.x1, level], { col: c.ink, dash: [6, 4], w: 1.5 });
        g.text((st.ask === "max" ? "greatest value " : "least value ") + P.num(level), [p.x1, level], { dx: -78, dy: st.ask === "max" ? -11 : 11, size: 12, weight: 800 });
        g.text("midline y = " + P.num(st.D), [p.x1, st.D], { dx: -52, dy: -11, size: 11, col: c.muted });
      }
    }
    if (!st.challenge) {
      var pt = [st.x, wf(st.x)];
      g.dot(pt, { r: 6, col: c.ink });
    }
  }
  /* experiment 4: the challenges */
  function trigConvert(id, deg) {
    var th = deg * RAD,
      opts = [
        { t: P.piText(deg, 360), v: (deg * RAD) / 2 },
        { t: P.degRad(deg), v: th },
        { t: deg + "\u03c0", v: deg * PI },
      ],
      s = { id: id, short: "Degrees to radians", ref: "3.4", scene: { mode: "angle", th: th, arc: null } };
    s.prompt = "How many radians is " + deg + "\u00b0?";
    s.opts = opts.map(function (o) { return opt(o.t, { t: "ang", a: o.v, panel: 0 }, same(o.v, th)); });
    s.why =
      "A half turn is 180\u00b0 = " + V("\u03c0") + " radians, so 1\u00b0 is " + FR("\u03c0", 180) + " radians and " + deg + "\u00b0 is " + FR(deg + "\u03c0", 180) + " = " + P.degRadHTML(deg) + ". Check on the circle: the arc to " + deg + "\u00b0 is " + FR(deg, 180) + " of a half circle. " + P.piText(deg, 360) + " uses 360\u00b0 = \u03c0, which halves the angle, and " + deg + "\u03c0 forgets to divide by 180.";
    s.rule = rule("Radian measure", ["Unit circle and periodic waves", "Polar and Cartesian conversion"], 0);
    return s;
  }
  function trigArc(id, r, arcLen) {
    var th = arcLen / r,
      s = { id: id, short: "Arc and radius", ref: "3.4", scene: { mode: "angle", th: th, arc: { r: r, s: arcLen } } },
      vals = [arcLen * r, th, r / arcLen];
    s.prompt = "A circle has radius " + r + ", and an arc of length " + arcLen + " is marked along its edge. What angle does the arc make at the centre, in radians?";
    s.opts = vals.map(function (v) { return opt(P.num(v), { t: "ang", a: v, panel: 0 }, same(v, th)); });
    s.why =
      "A radian counts how many radii fit along the arc: " + V("\u03b8") + " = " + FR(V("s"), V("r")) + " = " + FR(arcLen, r) + " = " + P.num(th) + ". Check: " + P.num(th) + " radii of length " + r + " make " + arcLen + ". Multiplying, " + P.num(arcLen * r) + ", measures the wrong thing, and " + P.num(r / arcLen) + " turns the quotient upside down.";
    s.rule = rule("Radian measure", ["Polar and Cartesian conversion", "Unit circle and periodic waves"], 2);
    return s;
  }
  var COMBOS = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  function signText(sg) {
    return "cos " + P.signWord(sg[0]) + ", sin " + P.signWord(sg[1]);
  }
  function trigSigns(id, deg, pickWrong) {
    var th = deg * RAD,
      truth = P.signs(th),
      ex = P.exactTrig(deg),
      wrong = pickWrong || COMBOS.filter(function (q) { return q[0] !== truth[0] || q[1] !== truth[1]; }),
      list = [truth].concat(wrong.slice(0, 2)),
      s = { id: id, short: "Quadrant signs", ref: "3.4", scene: { mode: "signs", th: th } },
      q = P.quadrantDeg(deg);
    s.prompt = "At \u03b8 = " + P.degRad(deg) + ", which signs do cos \u03b8 and sin \u03b8 have?";
    s.opts = list.map(function (sg) {
      return opt(signText(sg), gpts([[sg[0] * 0.7, sg[1] * 0.7]], 0), sg[0] === truth[0] && sg[1] === truth[1]);
    });
    s.why =
      V("\u03b8") + " = " + P.degRadHTML(deg) + " is " + deg + "\u00b0, in quadrant " + q + ". The point (cos " + V("\u03b8") + ", sin " + V("\u03b8") + ") is " + (truth[0] < 0 ? "left of" : "right of") + " the vertical axis and " + (truth[1] < 0 ? "below" : "above") + " the horizontal one, so cosine, its horizontal coordinate, is " + P.signWord(truth[0]) + " and sine, its vertical coordinate, is " + P.signWord(truth[1]) + (ex ? ": cos " + deg + "\u00b0 = " + fracify(ex[0]) + " and sin " + deg + "\u00b0 = " + fracify(ex[1]) : "") + ". The other pairs belong to the other quadrants.";
    s.rule = rule("Unit circle and periodic waves", ["Radian measure", "Sum, double-angle and circle rules"], 1);
    return s;
  }
  function trigPeriod(id, fnName, B) {
    var per = TAU / B,
      vals = [
        { t: P.periodText(B), v: per },
        { t: P.piText(2 * B, 1), v: TAU * B },
        { t: "2\u03c0", v: TAU },
      ],
      s = { id: id, short: "Period", ref: "3.4", scene: { mode: "wave", fn: fnName, A: 1, B: B, D: 0, circle: true, ask: "period", challenge: true } };
    s.prompt = "What is the period of y = " + fnName + "(" + B + "x)?";
    s.opts = vals.map(function (o) { return opt(o.t, { t: "vline", x: o.v, panel: 1 }, same(o.v, per)); });
    s.why =
      "The input " + B + V("x") + " completes one full turn, 2\u03c0, when " + V("x") + " has changed by " + FR("2\u03c0", B) + ", so the period is " + P.periodTextHTML(B) + ": the wave repeats " + B + " times as fast as " + fnName + " " + V("x") + ". Multiplying, 2\u03c0 \u00b7 " + B + " = " + P.piText(2 * B, 1) + ", turns the speed-up into a slow-down, and 2\u03c0 ignores the " + B + ".";
    s.rule = rule("Unit circle and periodic waves", ["Radian measure", "Sum, double-angle and circle rules"], 0);
    return s;
  }
  function trigExtreme(id, A, B, D, which) {
    var top = which === "greatest",
      truth = top ? P.waveMax(A, D) : P.waveMin(A, D),
      sgn = top ? 1 : -1,
      slipD = sgn * A,
      slipB = sgn * A * B + D,
      s = { id: id, short: "Reading A, B and D", ref: "3.4", scene: { mode: "wave", fn: "sin", A: A, B: B, D: D, circle: false, ask: top ? "max" : "min", challenge: true } };
    s.prompt = "What is the " + which + " value of y = " + P.waveText(A, B, D) + "?";
    s.opts = [
      opt(P.num(slipD), { t: "hline", y: slipD }, same(slipD, truth)),
      opt(P.num(truth), { t: "hline", y: truth }, true),
      opt(P.num(slipB), { t: "hline", y: slipB }, same(slipB, truth)),
    ];
    s.why =
      "Compare with " + V("y") + " = " + V("A") + " sin(" + V("B") + V("x") + ") + " + V("D") + ": " + V("A") + " = " + A + ", " + V("B") + " = " + B + ", " + V("D") + " = " + P.num(D) + ". Sine runs between \u22121 and 1, so the wave runs from " + P.num(P.waveMin(A, D)) + " to " + P.num(P.waveMax(A, D)) + " about the midline " + V("y") + " = " + P.num(D) + ": the " + which + " value is " + P.num(truth) + ". " + V("B") + " only squeezes the wave sideways and changes no height. " + P.num(slipD) + " leaves out the shift " + V("D") + ", and " + P.num(slipB) + " multiplies the amplitude by " + V("B") + ".";
    s.rule = rule("Unit circle and periodic waves", ["Radian measure", "Sum, double-angle and circle rules"], 2);
    return s;
  }
  function trigFixed() {
    return [place(trigConvert("trig-convert", 120), 2), place(trigSigns("trig-signs", 240), 1), place(trigPeriod("trig-period", "sin", 3), 3), place(trigExtreme("trig-extreme", 4, 3, 2, "greatest"), 2)];
  }
  var DEGS = [30, 45, 60, 75, 105, 120, 135, 150, 210, 225, 240, 300, 315, 330],
    SIGNDEGS = [30, 45, 60, 120, 135, 150, 210, 225, 240, 300, 315, 330],
    ARCS = [[2, 1], [2, 3], [2, 5], [3, 6], [4, 2], [4, 6], [4, 10], [5, 10], [5, 20], [2, 6]];
  function trigGen() {
    var kind = pick(["convert", "arc", "signs", "period", "extreme"]);
    if (kind === "convert") return trigConvert("gen-trig-convert", pick(DEGS));
    if (kind === "arc") {
      var q = pick(ARCS);
      return trigArc("gen-trig-arc", q[0], q[1]);
    }
    if (kind === "signs") return trigSigns("gen-trig-signs", pick(SIGNDEGS), shuffle(COMBOS));
    if (kind === "period") return trigPeriod("gen-trig-period", pick(["sin", "cos"]), 2 + rnd(5));
    return trigExtreme("gen-trig-extreme", 2 + rnd(4), 2 + rnd(3), pick([-3, -2, -1, 1, 2, 3]), pick(["greatest", "least"]));
  }
  register(trigb, { id: "trig", title: "3.4 Angles and trigonometric functions" }, trigFixed(), trigGen);

  /* ================= 3.5 Trigonometric identities: adding two waves ================= */
  var WAVE_INPUTS = ["a1", "p1", "a2", "p2", "sample"],
    WAVE_X = [-PI, TAU],
    WAVE_TICKS = [-180, 0, 180, 360].map(function (deg) { return [P.degToRad(deg), P.degRad(deg)]; });

  function setWave(st, i, amplitude, phase) {
    st.waves[i][0] = clamp(amplitude, 1, 5);
    st.waves[i][2] = clamp(phase, -180, 180);
    if (st.mode === "product") st.waves[1 - i][0] = st.waves[i][0];
  }
  function peakHandle(i) {
    return {
      name: "Wave " + (i + 1),
      panel: i,
      get: function (st) { return P.wavePeak(st.waves[i]); },
      set: function (st, p) {
        setWave(st, i, Math.round(p[1]), snap(90 - degOf(p[0]) * st.waves[i][1], 30));
      },
      nudge: function (st, d, big) {
        var w = st.waves[i];
        setWave(st, i, w[0] + d[1] * (big ? 2 : 1), w[2] - d[0] * (big ? 90 : 30));
      },
      label: function (st) {
        var w = st.waves[i];
        return "Wave " + (i + 1) + " peak. Amplitude " + P.num(w[0]) + ", phase " + P.degRad(w[2]) + " radians.";
      },
    };
  }
  function wavePairText(waves) {
    return waves.map(function (w) { return P.sineText(w); }).join(" + ");
  }
  var identities = bench({
    id: "identities",
    lines: function () { return 2; },
    lockedNote: function (st) {
      return st.t > 0 ? "The dashed step adds the second height" : "Predict first, then press Reveal";
    },
    defaults: function () {
      return { mode: "single", waves: [[3, 1, -30], [2, 1, 60]], sample: 45 };
    },
    visible: function () { return ["Wave 1", "Wave 2", "Input"]; },
    panels: function (st) {
      var height = st.waves[0][0] + st.waves[1][0] + 0.6;
      return [[0.08, 0.32], [0.40, 0.64], [0.72, 0.96]].map(function (p) {
        return { x0: WAVE_X[0], x1: WAVE_X[1], y0: -height, y1: height, fy: p };
      });
    },
    handles: [peakHandle(0), peakHandle(1), {
      name: "Input",
      panel: 2,
      get: function (st) { return [P.degToRad(st.sample), 0]; },
      set: function (st, p) { st.sample = clamp(snap(degOf(p[0]), 15), -180, 360); },
      nudge: function (st, d, big) { st.sample = clamp(st.sample + d[0] * (big ? 45 : 15), -180, 360); },
      label: function (st) { return "Input x at " + P.degRad(st.sample) + " radians. Move left or right."; },
    }],
    read: function (f, st) {
      var values = WAVE_INPUTS.map(function (key) { return +f.querySelector("[data-" + key + "]").value; });
      st.mode = f.querySelector("[data-view]").value;
      st.waves = [
        [values[0], st.mode === "product" ? 3 : 1, values[1]],
        [st.mode === "product" ? values[0] : values[2], 1, values[3]],
      ];
      st.sample = values[4];
    },
    write: function (f, st) {
      var product = st.mode === "product",
        values = [st.waves[0][0], st.waves[0][2], st.waves[1][0], st.waves[1][2], st.sample];
      f.querySelector("[data-view]").value = st.mode;
      f.querySelector("[data-height-label]").textContent = product ? "Shared amplitude" : "Wave 1 amplitude";
      f.querySelector("[data-a2]").closest("label").hidden = product;
      WAVE_INPUTS.forEach(function (key, i) {
        var control = f.querySelector("[data-" + key + "]"),
          angle = key[0] === "p" || key === "sample",
          label = angle ? P.degRad(values[i]) : P.num(values[i]);
        control.value = values[i];
        if (angle) control.setAttribute("aria-valuetext", label + " radians");
        f.querySelector('[data-val="' + key + '"]').textContent = label;
      });
    },
    rows: function (st) {
      if (st.challenge) return [];
      var rows = [["Wave 1", P.sineText(st.waves[0])], ["Wave 2", P.sineText(st.waves[1])]],
        x = P.degToRad(st.sample);
      if (st.mode === "product") {
        rows.push(["Sine plus", P.sineProductText(P.sineProduct(st.waves))]);
      } else {
        rows.push(["One sine wave (rounded)", P.oneSineText(P.oneSine(st.waves))]);
      }
      rows.push(["Sum at x = " + P.degRad(st.sample), P.num(P.waveTotal(st.waves, x))]);
      return rows;
    },
    draw: drawIdentities,
  });

  function drawIdentities(g, st) {
    var c = g.c, waves = st.waves, start = WAVE_X[0], end = WAVE_X[1],
      trace = st.challenge ? seg(st.t, 0, 0.8) : 1,
      target = st.probe == null ? P.degToRad(st.sample) : st.probe,
      x = st.challenge && st.t > 0 && st.t < 1 ? end - (end - target) * seg(st.t, 0.8, 1) : target,
      product = st.mode === "product" ? P.sineProduct(waves) : null,
      shown = !st.challenge || st.t > 0,
      finished = !st.challenge || st.t === 1,
      cols = [c.ink, c.blue],
      a, b;
    if (trace < 1 && shown) x = start + (end - start) * trace;
    a = P.shiftedSine(waves[0], x);
    b = P.shiftedSine(waves[1], x);
    var total = P.waveTotal(waves, x),
      relation = [a, b, total].every(function (n) {
        return Math.abs(n - Math.round(n * 100) / 100) < 1e-12;
      }) ? " = " : " ≈ ",
      caption = shown ? "At x = " + P.radText(x) + ": " + P.num(a) + (b < 0 ? " − " : " + ") + P.num(Math.abs(b)) + relation + P.num(total) : "Add heights at the same input",
      detail = "Stack the signed heights to trace the sum";
    if (finished && product) detail = P.sineProductText(product);
    if (finished && !product) {
      var sum = P.oneSine(waves);
      detail = sum.amplitude ? "One sine wave · amplitude " + P.num(sum.amplitude) : "The waves cancel at every input";
    }
    g.caption([caption, detail]);

    waves.forEach(function (w, i) {
      g.use(i);
      var p = g.panel(), col = cols[i], y = i === 0 ? a : b;
      g.axes({ stepX: PI, noGrid: true, noLabels: true });
      if (shown) g.line([x, p.y0], [x, p.y1], { col: c.line, w: 1, dash: [3, 3] });
      g.fn(function (u) { return P.shiftedSine(w, u); }, start, end, { col: col, w: 2 });
      g.label(P.sineText(w), p.l + 4, p.t - 3, { align: "left", col: c.ink, size: 11 });
      if (shown) {
        g.line([x, 0], [x, y], { col: col, w: 3 });
        g.dot([x, y], { col: col, r: 4 });
      }
      if (!st.challenge) g.dot(P.wavePeak(w), { col: col, r: 6, hollow: true });
    });

    g.use(2);
    var p = g.panel();
    g.axes({ stepX: PI, noGrid: true, noLabels: true });
    g.label(product && finished ? "Sum · dashed bounds" : "Sum", p.l + 4, p.t - 3, { align: "left", size: 11 });
    WAVE_TICKS.forEach(function (tick) {
      g.label(tick[1], g.px([tick[0], 0])[0], p.b + 13, { size: 11, col: c.muted });
    });
    if (!shown) return;
    if (product && finished) {
      [-1, 1].forEach(function (sign) {
        g.fn(function (u) { return sign * P.sineEnvelope(product, u); }, start, end, { col: c.muted, w: 1.5, dash: [4, 4], n: 240 });
      });
    }
    g.fn(function (u) {
      return product && finished ? P.sineProductValue(product, u) : P.waveTotal(waves, u);
    }, start, end, { col: c.act, w: 2.5, upto: trace, n: 240 });
    g.line([x, 0], [x, a], { col: cols[0], w: 4 });
    g.line([x, a], [x, total], { col: cols[1], w: 4, dash: [4, 2] });
    g.dot([x, total], { col: c.act, r: 4 });
    if (!st.challenge) g.dot([x, 0], { col: c.ink, r: 6, hollow: true });
  }

  var ADDITION = "Sum, double-angle and circle rules",
    SINE_PLUS = "Sums into products",
    PRODUCTS = "Products into sums";
  function waveSpec(id, short, waves, mode) {
    return { id: id, short: short, ref: "3.5", scene: { waves: waves, mode: mode } };
  }
  function waveHeight(id, a, b, sample) {
    var s = waveSpec(id, "Add signed heights", [[a, 1, 90 - sample], [b, 1, -90 - sample]], "single"),
      x = P.degToRad(sample), waves = s.scene.waves,
      heights = P.heightPredictions(waves, x);
    s.scene.sample = sample;
    s.prompt = "At x = " + P.degRad(sample) + ", what is " + wavePairText(waves) + "?";
    s.opts = heights.slips.concat(heights.total).map(function (h) {
      return opt(P.num(h), gpts([[x, h]], 2), same(h, heights.total));
    });
    s.why = "The sine sum rule gives heights " + P.num(heights.a) + " and " + P.num(heights.b) + " at " + V("x") + " = " +
      P.degRadHTML(sample) + ". Add the signed heights to get " + P.num(heights.total) + ". The second wave lowers the sum.";
    s.rule = rule(ADDITION, [PRODUCTS, SINE_PLUS], 0);
    return s;
  }
  function waveAmplitude(id, a, b, phase) {
    var s = waveSpec(id, "Amplitude of one wave", [[a, 1, 0], [b, 1, phase]], "single"),
      sum = P.oneSine(s.scene.waves), height = sum.amplitude;
    s.scene.probe = sum.peak;
    s.prompt = "What is the amplitude of " + wavePairText(s.scene.waves) + (Number.isInteger(height) ? "?" : " to two decimal places?");
    s.opts = P.amplitudeSlips(s.scene.waves).concat(height).map(function (h) {
      return opt(P.num(h), { t: "hline", panel: 2, y: h }, same(h, height));
    });
    s.why = "The sine sum rule gives " + P.num(sum.p) + " sin " + V("x") + P.plus(sum.q) + " cos " + V("x") +
      ". For a single wave of amplitude A, the same rule gives coefficients A cos φ and A sin φ, whose squares add to A². Taking the square root gives " + P.num(height) +
      (Number.isInteger(height) ? "." : " to two decimal places.");
    s.rule = rule(ADDITION, [SINE_PLUS, PRODUCTS], 1);
    return s;
  }
  function waveFactors(id, a, fast, slow) {
    var s = waveSpec(id, "Find the two factors", [[a, fast, 0], [a, slow, 0]], "product"),
      product = P.sineProduct(s.scene.waves);
    s.prompt = "Which product equals " + wavePairText(s.scene.waves) + "?";
    s.opts = P.sineProductSlips(product).concat(product).map(function (p) {
      return opt(P.sineProductText(p), { t: "curve", panel: 2, f: function (x) { return P.sineProductValue(p, x); } },
        same(p.k, product.k) && samePt(p.mean, product.mean));
    });
    s.why = "Sine plus uses the half sum of the angles for sine and the half difference for cosine. This gives " +
      P.sineProductText(product, true) + ". The factor " + P.num(product.k) + " comes from doubling the shared amplitude.";
    s.rule = rule(SINE_PLUS, [ADDITION, PRODUCTS], 2);
    return s;
  }
  function waveZero(id, a, fast, slow, phase) {
    var s = waveSpec(id, "First zero of the sum", [[a, fast, phase], [a, slow, phase]], "product"),
      product = P.sineProduct(s.scene.waves), roots = P.firstFactorZeros(product),
      zero = Math.min(P.piValue(roots.sine), P.piValue(roots.cosine));
    s.scene.probe = zero;
    s.prompt = "What is the first positive zero of " + wavePairText(s.scene.waves) + "?";
    s.opts = [roots.sine, roots.cosine, roots.slip].map(function (f) {
      var x = P.piValue(f);
      return opt(P.piText(f[0], f[1]), { t: "vline", panel: 2, x: x }, same(x, zero));
    });
    s.why = "Sine plus gives " + P.sineProductText(product, true) + ". The first positive zero is " +
      P.piHTML(roots.sine[0], roots.sine[1]) + " for the sine factor and " + P.piHTML(roots.cosine[0], roots.cosine[1]) +
      " for the cosine factor. Either factor makes the product zero, so choose the smaller input.";
    s.rule = rule(SINE_PLUS, [PRODUCTS, ADDITION], 1);
    return s;
  }
  var identityFixed = [
    place(waveHeight("identities-height", 4, 2, 30), 2),
    place(waveAmplitude("identities-amplitude", 4, 7, 90), 3),
    place(waveFactors("identities-product", 3, 5, 1), 1),
    place(waveZero("identities-zero", 2, 7, 3, 30), 2),
  ];
  function identityGen() {
    var a = 2 + rnd(4), kind = rnd(4), b = 1 + rnd(5);
    if (kind === 0) return waveHeight("gen-identities-height", a, b === a ? 1 : b, pick([30, 45, 60]));
    if (kind === 1) {
      if (Math.hypot(a, b) % 1 === 0) return null;
      return waveAmplitude("gen-identities-amplitude", a, b, pick([-90, 90]));
    }
    var pair = pick([[5, 1], [3, 1], [5, 3], [7, 3]]);
    if (kind === 2) return waveFactors("gen-identities-product", a, pair[0], pair[1]);
    return waveZero("gen-identities-zero", a, pair[0], pair[1], pick([30, 60, 90]));
  }
  register(identities, { id: "identities", title: "3.5 Trigonometric identities" }, identityFixed, identityGen);

  /* ================= 3.6 Polar and Cartesian coordinates: a rod swinging about a pin ================= */
  function polarWin(r) {
    return Math.max(4, Math.ceil(r) + 1);
  }
  function deg15(rad) {
    return Math.round(((((rad * 180) / PI) % 360) + 360) % 360);
  }
  var plrb = bench({
    id: "polar",
    lines: function () {
      return 2;
    },
    defaults: function () {
      return { mode: "cart", r: 4, th: 120, x: -2, y: 2, W: 6, guideRay: null };
    },
    modeDefaults: { cart: { r: 4, th: 120 }, back: { r: -3, th: 30 }, point: { x: -2, y: 2 } },
    visible: function (st) {
      return st.mode === "point" ? ["Q"] : ["T"];
    },
    panels: function (st) {
      return [{ x0: -st.W, x1: st.W, y0: -st.W, y1: st.W, equal: true }];
    },
    handles: [
      {
        name: "T",
        get: function (st) {
          var q = P.toCart(st.r, st.th * (PI / 180));
          return q;
        },
        set: function (st, p) {
          var phi = Math.atan2(p[1], p[0]),
            mag = clamp(snap(Math.hypot(p[0], p[1]), 0.5), 0.5, 6),
            d = Math.round((phi * 12) / PI) * 15;
          st.th = ((st.r < 0 ? d + 180 : d) % 360 + 360) % 360;
          st.r = (st.r < 0 ? -1 : 1) * mag;
        },
        nudge: function (st, d, big) {
          var sg = st.r < 0 ? -1 : 1;
          st.th = (((st.th - d[0] * (big ? 3 : 1) * 15) % 360) + 360) % 360;
          st.r = sg * clamp(Math.abs(st.r) + d[1] * (big ? 1 : 0.5), 0.5, 6);
        },
        label: function (st) {
          return "The rod tip at radius " + P.num(st.r) + " and angle " + st.th + " degrees.";
        },
      },
      {
        name: "Q",
        get: function (st) {
          return [st.x, st.y];
        },
        set: function (st, p) {
          var x = clamp(Math.round(p[0]), -6, 6),
            y = clamp(Math.round(p[1]), -6, 6);
          if (x === 0 && y === 0) return;
          st.x = x;
          st.y = y;
        },
        nudge: function (st, d, big) {
          var x = clamp(st.x + d[0] * (big ? 2 : 1), -6, 6),
            y = clamp(st.y + d[1] * (big ? 2 : 1), -6, 6);
          if (x === 0 && y === 0) return;
          st.x = x;
          st.y = y;
        },
        label: function (st) {
          return "The point " + P.pt([st.x, st.y]) + ".";
        },
      },
    ],
    read: function (f, st) {
      var mode = f.querySelector("[data-view]").value;
      if (mode !== st.mode) {
        st.mode = mode;
        var d = plrb.cfg.modeDefaults[mode];
        for (var k in d) st[k] = d[k];
      }
      st.r = +f.querySelector("[data-r]").value;
      st.th = +f.querySelector("[data-th]").value;
      st.x = +f.querySelector("[data-x]").value;
      st.y = +f.querySelector("[data-y]").value;
      if (st.mode === "cart" && st.r < 0) st.r = Math.abs(st.r) || 0.5;
      if (st.mode === "back" && st.r > 0) st.r = -st.r;
      if (st.r === 0) st.r = st.mode === "back" ? -0.5 : 0.5;
      if (st.mode === "point" && st.x === 0 && st.y === 0) st.y = 1;
      var show = { r: ["cart", "back"], th: ["cart", "back"], x: ["point"], y: ["point"] };
      for (var key in show) f.querySelector("[data-" + key + "]").closest("label").hidden = show[key].indexOf(st.mode) < 0;
      st.W = st.mode === "point" ? 6.5 : 6.5;
    },
    write: function (f, st) {
      f.querySelector("[data-view]").value = st.mode;
      ["r", "th", "x", "y"].forEach(function (n) {
        f.querySelector("[data-" + n + "]").value = st[n];
        f.querySelector('[data-val="' + n + '"]').textContent = n === "th" ? st.th + "\u00b0" : P.num(st[n]);
      });
    },
    rows: function (st) {
      if (st.mode === "point") {
        var pl = P.toPolar(st.x, st.y),
          ref = (P.refAngle(st.x, st.y) * 180) / PI,
          cal = P.ratioAngle(st.x, st.y);
        return [
          ["Point (x, y)", P.pt([st.x, st.y])],
          ["r = \u221a(x\u00b2 + y\u00b2)", P.num(pl[0])],
          ["Calculator arctan(y \u00f7 x)", cal === null ? "undefined" : P.num((cal * 180) / PI) + "\u00b0"],
          ["Angle \u03b8 from the +x axis", P.num((pl[1] * 180) / PI) + "\u00b0 = " + P.radText(pl[1])],
          ["Acute angle to the axis", P.num(ref) + "\u00b0"],
        ];
      }
      var t = st.th * (PI / 180),
        q = P.toCart(st.r, t),
        ex = P.exactCoords(st.r, st.th);
      return [
        ["Polar (r, \u03b8)", "(" + P.num(st.r) + ", " + P.radText(t) + ")"],
        ["x = r cos \u03b8", ex ? ex[0] : P.num(q[0])],
        ["y = r sin \u03b8", ex ? ex[1] : P.num(q[1])],
        ["Cartesian (x, y)", ex ? "(" + ex[0] + ", " + ex[1] + ")" : P.pt(q)],
        ["Same point", st.r < 0 ? "(" + P.num(-st.r) + ", " + P.radText(((st.th + 180) % 360) * (PI / 180)) + ")" : "(" + P.num(-st.r) + ", " + P.radText(((st.th + 180) % 360) * (PI / 180)) + ")"],
      ];
    },
    draw: function (g, st) {
      var c = g.c,
        t = st.t,
        W = st.W,
        fin = !st.challenge || t >= 0.97,
        p = g.panel(),
        O = [0, 0];
      g.axes({ step: 1, noLabels: true });
      for (var k = 2; k <= Math.floor(W * 1.4); k += 2) g.ring(O, k, { col: c.line, dash: [3, 4], w: 1 });
      var ticks = [];
      for (var i = -Math.floor(W); i <= Math.floor(W); i += 2) if (i !== 0) ticks.push(i);
      ticks.forEach(function (v) {
        g.text(String(P.num(v)), [v, 0], { dy: 11, size: 10, col: c.muted, weight: 500 });
        g.text(String(P.num(v)), [0, v], { dx: -11, size: 10, col: c.muted, weight: 500 });
      });
      void p;
      if (st.mode === "point") return drawPoint(g, st);
      var th = (st.th * PI) / 180,
        sw = st.challenge ? seg(t, 0, 0.45) : 1,
        gr = st.challenge ? seg(t, 0.45, 1) : 1,
        a = th * sw,
        back = st.r < 0,
        r = st.r,
        tip = P.toCart(r, th),
        dirTip = [Math.cos(th) * Math.abs(r), Math.sin(th) * Math.abs(r)],
        ex = P.exactCoords(r, st.th),
        line2;
      if (st.mode === "back" || back) line2 = fin ? "r < 0 sends the point back through the pin, to \u03b8 + \u03c0" : "The rod points along \u03b8; r < 0 sends the point back";
      else line2 = fin ? "x = r cos \u03b8 and y = r sin \u03b8 are the two legs" : "Swing the rod to \u03b8, then draw the legs";
      g.caption(["(r, \u03b8) = (" + P.num(r) + ", " + P.radText(th) + ")", line2]);
      // the swing angle from the +x axis
      g.arc(0.9, 0, a, { col: c.muted, dash: [4, 3], w: 2 });
      if (sw > 0 && back) g.line(O, [Math.cos(a) * Math.abs(r) * 1.0, Math.sin(a) * Math.abs(r) * 1.0], { col: c.muted, dash: [6, 5], w: 2 });
      var cur = [Math.cos(a) * r, Math.sin(a) * r];
      if (back && st.challenge) cur = lerp([Math.cos(a) * Math.abs(r), Math.sin(a) * Math.abs(r)], tip, seg(t, 0.35, 0.55));
      if (back && !st.challenge) cur = tip;
      g.line(O, cur, { col: c.ink, w: 5, cap: "round" });
      g.dot(O, { r: 7, col: c.ink });
      g.dot(O, { r: 3, col: c.paper });
      if (sw > 0) g.text("\u03b8", [Math.cos(a / 2) * 1.5, Math.sin(a / 2) * 1.5], { size: 13, weight: 800, col: c.blue });
      if (gr > 0) {
        g.line(O, [tip[0] * gr, 0], { col: c.blue, w: 3 });
        g.line([tip[0], 0], [tip[0], tip[1] * gr], { col: c.blue, w: 3, dash: [6, 4] });
      }
      g.dot(cur, { r: 7, col: c.blue });
      if (fin) {
        g.text((ex ? "(" + ex[0] + ", " + ex[1] + ")" : P.pt(tip)), tip, { dy: tip[1] >= 0 ? -18 : 18, dx: tip[0] > W * 0.4 ? -40 : tip[0] < -W * 0.4 ? 40 : 0, size: 13, weight: 800, col: c.blue });
        if (Math.abs(tip[0]) > 0.6) g.text("x = r cos \u03b8", [tip[0] / 2, 0], { dy: tip[1] >= 0 ? 24 : -14, size: 11, col: c.blue, weight: 700 });
        if (back) g.text("r < 0", [dirTip[0] / 2, dirTip[1] / 2], { dx: 20, dy: 4, size: 11, col: c.muted, weight: 700 });
      }
      void dirTip;
    },
  });
  function drawPoint(g, st) {
    var c = g.c,
      t = st.t,
      fin = !st.challenge || t >= 0.97,
      O = [0, 0],
      x = st.x,
      y = st.y,
      pl = P.toPolar(x, y),
      r = pl[0],
      th = pl[1],
      cal = P.ratioAngle(x, y),
      leg = st.challenge ? seg(t, 0, 0.4) : 1,
      sw = st.challenge ? seg(t, 0.4, 1) : 1,
      a = (th || 0) * sw,
      degT = P.num((th * 180) / PI);
    var ptName = st.xt ? "(" + st.xt + ", " + st.yt + ")" : P.pt([x, y]);
    g.caption(["Point " + ptName + ": r = " + P.num(r), fin ? "The rod turns " + degT + "\u00b0 from the +x axis" : "Legs first, then the rod swings to the point"]);
    g.line(O, [x * leg, 0], { col: c.blue, w: 3 });
    g.line([x, 0], [x, y * leg], { col: c.blue, w: 3, dash: [6, 4] });
    g.arc(0.9, 0, a, { col: c.muted, dash: [4, 3], w: 2 });
    if (cal !== null && st.showCalc && fin) {
      var R = Math.hypot(x, y);
      g.line(O, [Math.cos(cal) * R, Math.sin(cal) * R], { col: c.muted, dash: [6, 5], w: 2 });
      g.text("arctan(y \u00f7 x)", [Math.cos(cal) * R, Math.sin(cal) * R], { dy: cal > 0 ? -12 : 12, dx: -34, size: 11, col: c.muted });
    }
    g.line(O, [Math.cos(a) * r, Math.sin(a) * r], { col: c.ink, w: 5, cap: "round" });
    g.dot(O, { r: 7, col: c.ink });
    g.dot(O, { r: 3, col: c.paper });
    g.dot([x, y], { r: 7, col: c.blue });
    g.text(ptName, [x, y], { dy: y >= 0 ? -17 : 17, size: 12, weight: 800, col: c.blue });
    g.text("\u03b8", [Math.cos(a / 2) * 1.5, Math.sin(a / 2) * 1.5], { size: 13, weight: 800, col: c.blue });
    if (fin) g.text("r = " + P.num(r), [x / 2, y / 2], { dx: x * y >= 0 ? -22 : 22, dy: -8, size: 12, weight: 800 });
  }
  /* experiment 5: the challenges */
  function ptOpt(texts, nums, truth) {
    return opt("(" + texts[0] + ", " + texts[1] + ")", gpts([nums]), samePt(nums, truth));
  }
  function stripMinus(s) {
    return s.charAt(0) === MINUS ? s.slice(1) : s;
  }
  function polarCart(id, r, deg) {
    var th = deg * RAD,
      truth = P.toCart(r, th),
      ex = P.exactCoords(r, deg),
      swapNum = [truth[1], truth[0]],
      absNum = [Math.abs(truth[0]), Math.abs(truth[1])],
      s = { id: id, short: "Polar to Cartesian", ref: "3.6", scene: { mode: "cart", r: r, th: deg, W: polarWin(r) + 0.5, challenge: true } };
    s.prompt = "Convert the polar point (" + r + ", " + P.degRad(deg) + ") to Cartesian coordinates (x, y).";
    s.opts = [
      ptOpt([ex[1], ex[0]], swapNum, truth),
      ptOpt([ex[0], ex[1]], truth, truth),
      ptOpt([stripMinus(ex[0]), stripMinus(ex[1])], absNum, truth),
    ];
    s.why =
      "The rod has length " + V("r") + " = " + r + " and turns " + V("\u03b8") + " = " + P.degRadHTML(deg) + " (" + deg + "\u00b0) from the positive horizontal axis. Its horizontal leg is " + V("x") + " = " + V("r") + " cos " + V("\u03b8") + " = " + r + " \u00b7 " + parenNeg(fracify(P.exactTrig(deg)[0])) + " = " + ex[0] + ", and its vertical leg is " + V("y") + " = " + V("r") + " sin " + V("\u03b8") + " = " + r + " \u00b7 " + parenNeg(fracify(P.exactTrig(deg)[1])) + " = " + ex[1] + ". Putting sine first swaps the two legs, and leaving the signs out drops the quadrant: " + deg + "\u00b0 is in quadrant " + P.quadrantDeg(deg) + ", so the point is " + (truth[0] < 0 ? "left of" : "right of") + " the vertical axis and " + (truth[1] < 0 ? "below" : "above") + " the horizontal one.";
    s.rule = rule("Polar and Cartesian conversion", ["Unit circle and periodic waves", "Radian measure"], 1);
    return s;
  }
  function angleOpt(rad, truth) {
    var d = deg15(rad);
    return opt(P.degRad(d), { t: "ang", a: (d * PI) / 180 }, same(((d * PI) / 180) % TAU, truth));
  }
  // The point's coordinates as text: whole numbers, or k\u221a3 when a coordinate is k times the square root of 3
  function coordText(k, root) {
    return (k < 0 ? MINUS : "") + (root ? (Math.abs(k) === 1 ? "" : Math.abs(k)) + "\u221a3" : Math.abs(k));
  }
  // kind "diag": (\u2212a, \u00b1a); "tall": (\u2212a, \u00b1a\u221a3); "wide": (\u2212a\u221a3, \u00b1a)
  function polarAngle(id, a, sy, kind) {
    var x = kind === "wide" ? -a * Math.sqrt(3) : -a,
      y = (kind === "tall" ? a * Math.sqrt(3) : a) * sy,
      xt = coordText(-a, kind === "wide"),
      yt = coordText(a * sy, kind === "tall"),
      pl = P.toPolar(x, y),
      th = pl[1],
      cal = P.ratioAngle(x, y),
      ref = P.refAngle(x, y),
      mirror = x < 0 && y > 0 ? PI + ref : PI - ref,
      slipCal = ((cal % TAU) + TAU) % TAU,
      s = { id: id, short: "Cartesian to polar", ref: "3.6", scene: { mode: "point", x: x, y: y, W: polarWin(Math.max(Math.abs(x), Math.abs(y))) + 0.5, showCalc: true, challenge: true } },
      quad = y > 0 ? "II" : "III",
      ratio = kind === "diag" ? "1" : kind === "tall" ? "\u221a3 \u2248 1.73" : "1/\u221a3 \u2248 0.58",
      refDeg = P.num((ref * 180) / PI);
    s.scene.xt = xt;
    s.scene.yt = yt;
    s.prompt = "What angle \u03b8, measured from the positive horizontal axis, points to (" + xt + ", " + yt + ")?";
    s.opts = [angleOpt(slipCal, th), angleOpt(mirror, th), angleOpt(th, th)];
    s.why =
      "The point is left of the vertical axis and " + (y < 0 ? "below" : "above") + " the horizontal one, in quadrant " + quad + ". " + V("y") + " \u00f7 " + V("x") + " has size " + ratio + ", and a calculator's arctan gives " + P.num((cal * 180) / PI) + "\u00b0, which points into " + (cal > 0 ? "quadrant I" : "quadrant IV") + ", the other end of the same line through the pin. The acute angle to the horizontal axis is " + refDeg + "\u00b0; in quadrant " + quad + " the rod turns " + (quad === "II" ? "180\u00b0 \u2212 " : "180\u00b0 + ") + refDeg + "\u00b0 = " + P.num((th * 180) / PI) + "\u00b0, which is " + P.degRadHTML(deg15(th)) + ". Using the other quadrant's rule gives " + P.degRadHTML(deg15(mirror)) + ", which points to the wrong place.";
    s.rule = rule("Polar and Cartesian conversion", ["Radian measure", "Unit circle and periodic waves"], 2);
    return s;
  }
  function polarSame(id, r, deg) {
    var th = deg * RAD,
      truth = P.toCart(r, th),
      f = P.flipPolar(r, deg),
      s = { id: id, short: "Same point, other name", ref: "3.6", scene: { mode: "cart", r: r, th: deg, W: polarWin(r) + 0.5, challenge: true } };
    function candidate(rr, dd) {
      var q = P.toCart(rr, dd * RAD);
      return opt("(" + P.num(rr) + ", " + P.degRad(dd) + ")", gpts([q]), P.samePoint(rr, dd, r, deg));
    }
    s.prompt = "Which polar point is the same point as (" + r + ", " + P.degRad(deg) + ")?";
    s.opts = [candidate(f[0], deg), candidate(f[0], f[1]), candidate(r, f[1])];
    s.why =
      "A negative radius sends the rod the opposite way, through the pin, so the same point has two names: (" + V("r") + ", " + V("\u03b8") + ") and (" + MINUS + V("r") + ", " + V("\u03b8") + " + \u03c0). Here that is (" + MINUS + r + ", " + P.degRadHTML(f[1]) + "). Each of the other two names changes only one of the two numbers, so the rod ends on the opposite side of the pin from where it started. Changing both leaves the point where it was: " + P.pt(truth) + ".";
    s.rule = rule("Polar and Cartesian conversion", ["Radian measure", "Unit circle and periodic waves"], 0);
    return s;
  }
  function polarAxis(id, y) {
    var th = y > 0 ? PI / 2 : (3 * PI) / 2,
      other = y > 0 ? (3 * PI) / 2 : PI / 2,
      s = { id: id, short: "Point on the vertical axis", ref: "3.6", scene: { mode: "point", x: 0, y: y, W: polarWin(Math.abs(y)) + 0.5, challenge: true } };
    function ang(v) {
      return opt(P.radText(v), { t: "ang", a: v }, same(v, th));
    }
    s.prompt = "What angle \u03b8 in [0, 2\u03c0) points to (0, " + P.num(y) + ")?";
    s.opts = [ang(other), opt("No angle: y \u00f7 x is undefined", null, false), ang(th)];
    s.why =
      "The ratio " + V("y") + " \u00f7 " + V("x") + " is undefined because " + V("x") + " = 0, so arctan cannot be used here, but the point still has a direction: it lies on the " + (y > 0 ? "positive" : "negative") + " vertical axis, a quarter turn " + (y > 0 ? "counterclockwise" : "clockwise (three quarters counterclockwise)") + " from the positive horizontal axis, so " + V("\u03b8") + " = " + P.radText(th) + " with " + V("r") + " = " + Math.abs(y) + ". The opposite quarter turn, " + P.radText(other) + ", points to (0, " + P.num(-y) + ").";
    s.rule = rule("Polar and Cartesian conversion", ["Radian measure", "Unit circle and periodic waves"], 1);
    return s;
  }
  function polarFixed() {
    return [place(polarCart("polar-cart", 4, 120), 2), place(polarAngle("polar-angle", 2, -1, "diag"), 3), place(polarSame("polar-same", 3, 30), 2), place(polarAxis("polar-axis", -4), 3)];
  }
  var CDEG = [30, 45, 60, 120, 135, 150, 210, 225, 240, 300, 315, 330];
  function polarGen() {
    var kind = pick(["cart", "angle", "same", "axis"]);
    if (kind === "cart") return polarCart("gen-polar-cart", pick([2, 4, 6]), pick(CDEG));
    if (kind === "angle") {
      return polarAngle("gen-polar-angle", 1 + rnd(4), rnd(2) ? 1 : -1, pick(["diag", "tall", "wide"]));
    }
    if (kind === "same") return polarSame("gen-polar-same", 2 + rnd(5), pick([30, 45, 60, 120, 135, 150, 210, 225, 240, 300, 315, 330]));
    return polarAxis("gen-polar-axis", (rnd(2) ? 1 : -1) * (1 + rnd(6)));
  }
  register(plrb, { id: "polar", title: "3.6 Polar and Cartesian coordinates" }, polarFixed(), polarGen);
})();
