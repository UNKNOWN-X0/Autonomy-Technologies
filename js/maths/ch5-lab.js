/* Mathematics Chapter 5 lab: vectors. Needs js/maths/ch5-physics.js (MATHS5) and js/lab.js (Lab).
   Every number in the pictures, the options and the explanations comes from MATHS5. Each experiment draws and
   animates its own mechanism; the bench below only supplies the stage, the pointer and keyboard handles and the
   controls. A vector is [x, y, z]; the plane experiments use z = 0. */
(function () {
  "use strict";
  var P = window.MATHS5,
    PI = Math.PI,
    NS = "http://www.w3.org/2000/svg",
    M = "\u2212",
    O = [0, 0, 0];

  /* ---------- small helpers ---------- */
  function css(name) {
    return getComputedStyle(document.body).getPropertyValue(name).trim();
  }
  function el(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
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
  function between(lo, hi) {
    return lo + rnd(hi - lo + 1);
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
  function seg(t, a, b) {
    return clamp((t - a) / (b - a), 0, 1);
  }
  function mix(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }
  function V(s) {
    return "<var>" + s + "</var>";
  }
  function sup(n) {
    return String(n).split("").map(function (d) { return "\u2070\u00b9\u00b2\u00b3\u2074\u2075\u2076\u2077\u2078\u2079".charAt(+d); }).join("");
  }
  function sb(n) {
    return String(n).replace(/\d/g, function (d) { return "\u2080\u2081\u2082\u2083\u2084\u2085\u2086\u2087\u2088\u2089".charAt(+d); });
  }
  function sh2(v) {
    return P.show(v, 2);
  }
  function sh3(v) {
    return P.show(v, 3);
  }
  function n2(x) {
    return P.num(x);
  }
  function same(a, b) {
    return Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9 && Math.abs(a[2] - b[2]) < 1e-9;
  }
  // a coefficient written next to a letter: 1 u, −1 −u, 3 3u
  function term(k, letter, first) {
    var body = Math.abs(k) === 1 ? letter : Math.abs(k) + letter;
    if (first) return (k < 0 ? M : "") + body;
    return (k < 0 ? " " + M + " " : " + ") + body;
  }
  function combo(a, b, l1, l2, html) {
    var x = html ? V(l1) : l1, y = html ? V(l2) : l2;
    return term(a, x, true) + term(b, y, false);
  }
  function biggest(list) {
    return Math.max.apply(null, list.map(function (p) { return Math.max(Math.abs(p[0]), Math.abs(p[1]), Math.abs(p[2])); }));
  }

  /* ---------- the guide's rule names, and the card each one is on ---------- */
  var RULE = {
    "Add and scale": "#rule-add-scale",
    "Length and unit vector": "#rule-length",
    "Vector between two points": "#rule-between",
    "Dot product": "#rule-dot-product",
    "Angle and right-angle test": "#rule-angle",
    "Projection": "#rule-projection",
    "Cross product by components": "#rule-cross-components",
    "Meaning of the cross product": "#rule-cross-meaning",
    "Cross product rules": "#rule-cross-rules",
    "Line through a point": "#rule-line-point",
    "Line through two points": "#rule-line-two",
    "Distance from a point to a line": "#rule-line-distance",
    "Combination and span": "#rule-span-combination",
    "Independence": "#rule-independence",
    "Test for three arrows in space": "#rule-three-arrow-test",
    "Scalar product of functions": "#rule-function-scalar",
    "Fourier series": "#rule-fourier",
    "Norms of a continuous function": "#rule-function-norms",
  };
  var CARDS = {
    add: ["Add and scale", "Length and unit vector", "Vector between two points"],
    dot: ["Dot product", "Angle and right-angle test", "Projection"],
    cross: ["Cross product by components", "Meaning of the cross product", "Cross product rules"],
    line: ["Line through a point", "Line through two points", "Distance from a point to a line"],
    span: ["Combination and span", "Independence", "Test for three arrows in space"],
    fourier: ["Norms of a continuous function", "Cross product rules"],
  };
  // The other two cards of the same section fill the list; `at` (0 to 2) is where the answer sits.
  function rule(exp, answer, at) {
    var list = CARDS[exp].filter(function (n) { return n !== answer; });
    list.splice(Math.min(at, list.length), 0, answer);
    return { options: list, answer: answer, href: RULE[answer] };
  }

  /* ---------- projection: the plane from above, or space drawn obliquely (x towards you, y right, z up) ---------- */
  var AX2 = { x: [1, 0], y: [0, -1], z: [0, 0] },
    AX3 = { x: [-0.46, 0.34], y: [1, 0], z: [0, -1] };
  function axesOf(dim) {
    return dim === 3 ? AX3 : AX2;
  }
  function square(s) {
    return { x: [-s, s], y: [-s, s], z: [0, 0] };
  }
  // a box that holds the origin and every listed point, with a margin of one unit
  function boxAround(points, dim) {
    var e = { x: [0, 0], y: [0, 0], z: [0, 0] };
    points.forEach(function (p) {
      ["x", "y", "z"].forEach(function (k, i) {
        e[k][0] = Math.min(e[k][0], p[i]);
        e[k][1] = Math.max(e[k][1], p[i]);
      });
    });
    ["x", "y", "z"].forEach(function (k) {
      e[k][0] -= 1;
      e[k][1] += 1;
    });
    if (dim === 2) {
      var s = Math.max(4, Math.ceil(biggest(points)) + 1);
      return square(s);
    }
    if (e.z[1] - e.z[0] < 3) e.z[1] = e.z[0] + 3;
    return e;
  }
  // parameter range of the line p + t d inside the box, for drawing it edge to edge
  function clipLine(p, d, e) {
    var lo = -1e9,
      hi = 1e9;
    ["x", "y", "z"].forEach(function (k, i) {
      if (Math.abs(d[i]) < 1e-9) return;
      var a = (e[k][0] - p[i]) / d[i],
        b = (e[k][1] - p[i]) / d[i];
      lo = Math.max(lo, Math.min(a, b));
      hi = Math.min(hi, Math.max(a, b));
    });
    return [lo, hi];
  }
  function parseRGB(s) {
    var m = /rgba?\(([^)]+)\)/.exec(s || "");
    if (!m) return null;
    var q = m[1].split(/[ ,\/]+/).map(Number);
    return q.length >= 3 ? q.slice(0, 3) : null;
  }
  var probe = null;
  function resolve(value) {
    if (!probe) {
      probe = document.createElement("i");
      probe.style.display = "none";
      document.body.appendChild(probe);
    }
    probe.style.color = value;
    return getComputedStyle(probe).color;
  }
  // the second arrow's colour: the course green darkened towards the ink, so it holds up on paper in both themes
  function second() {
    var a = parseRGB(resolve("var(--maths-3)")),
      b = parseRGB(resolve("var(--ink)"));
    if (!a || !b) return css("--ink");
    return "rgb(" + [0, 1, 2].map(function (i) { return Math.round(a[i] * 0.55 + b[i] * 0.45); }).join(",") + ")";
  }

  /* ---------- drawing ---------- */
  function Graphics(ctx, view, colours, axes) {
    var c = colours,
      g = {};
    g.c = c;
    g.px = function (p) {
      return [view.ox + view.sc * (p[0] * axes.x[0] + p[1] * axes.y[0] + (p[2] || 0) * axes.z[0]), view.oy + view.sc * (p[0] * axes.x[1] + p[1] * axes.y[1] + (p[2] || 0) * axes.z[1])];
    };
    g.line = function (a, b, o) {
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
    };
    // An arrow from a to b; o.t < 1 draws only that part of it, so the reveal can grow it.
    g.arrow = function (a, b, o) {
      o = o || {};
      var t = o.t == null ? 1 : o.t;
      if (t <= 0) return;
      var e = mix(a, b, t);
      g.line(a, e, o);
      var p = g.px(a),
        q = g.px(e),
        len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (len < 7 || o.nohead) return;
      var ang = Math.atan2(q[1] - p[1], q[0] - p[0]),
        h = o.head || 10;
      ctx.beginPath();
      ctx.fillStyle = o.col || c.ink;
      ctx.globalAlpha = o.alpha == null ? 1 : o.alpha;
      ctx.moveTo(q[0], q[1]);
      ctx.lineTo(q[0] - h * Math.cos(ang - 0.4), q[1] - h * Math.sin(ang - 0.4));
      ctx.lineTo(q[0] - h * Math.cos(ang + 0.4), q[1] - h * Math.sin(ang + 0.4));
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    };
    g.dot = function (p, o) {
      o = o || {};
      var q = g.px(p);
      ctx.beginPath();
      ctx.arc(q[0], q[1], o.r || 5, 0, 2 * PI);
      if (o.hollow) {
        ctx.fillStyle = c.paper;
        ctx.fill();
        ctx.strokeStyle = o.col || c.ink;
        ctx.lineWidth = 2;
        ctx.setLineDash(o.dash || []);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        ctx.fillStyle = o.col || c.ink;
        ctx.fill();
      }
    };
    // Text at a point, moved by a pixel offset, with a paper halo so it stays readable over lines.
    g.text = function (str, p, o) {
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
    };
    // A line of text at a fixed place under the prediction lines, for a result that belongs to the whole picture.
    g.caption = function (str, o) {
      ctx.font = "800 12.5px " + c.font;
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.lineJoin = "round";
      ctx.lineWidth = 4;
      ctx.strokeStyle = c.paper;
      ctx.strokeText(str, 12, 58);
      ctx.fillStyle = (o && o.col) || c.ink;
      ctx.fillText(str, 12, 58);
    };
    // A name just beyond the tip of an arrow, pushed away from its start.
    g.tag = function (str, from, tip, o) {
      o = o || {};
      var a = g.px(from),
        b = g.px(tip),
        d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      g.text(str, tip, { dx: ((b[0] - a[0]) / d) * (o.gap || 14), dy: ((b[1] - a[1]) / d) * (o.gap || 14), col: o.col || c.ink, size: o.size || 13, weight: 800 });
    };
    g.poly = function (pts, o) {
      o = o || {};
      ctx.beginPath();
      pts.forEach(function (p, i) {
        var q = g.px(p);
        if (i) ctx.lineTo(q[0], q[1]);
        else ctx.moveTo(q[0], q[1]);
      });
      if (o.close !== false) ctx.closePath();
      if (o.fill) {
        ctx.globalAlpha = o.alpha == null ? 0.25 : o.alpha;
        ctx.fillStyle = o.fill;
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      if (o.stroke) {
        ctx.setLineDash(o.dash || []);
        ctx.strokeStyle = o.stroke;
        ctx.lineWidth = o.w || 2;
        ctx.stroke();
        ctx.setLineDash([]);
      }
    };
    // a circle of radius r about the origin, in the plane of the first two axes
    g.ring = function (r, o) {
      o = o || {};
      var pts = [];
      for (var i = 0; i <= 64; i++) pts.push([r * Math.cos((2 * PI * i) / 64), r * Math.sin((2 * PI * i) / 64), 0]);
      g.poly(pts, { stroke: o.col || c.muted, dash: o.dash, w: o.w || 1.5, close: false });
    };
    // an arc about the origin in the plane of u and w, from the direction of u through angle a (radians)
    g.arc = function (u, w, r, a, o) {
      o = o || {};
      var e1 = P.unit(u),
        e2 = P.unit(P.perp(w, u)),
        pts = [],
        n = Math.max(2, Math.ceil((Math.abs(a) * 24) / PI));
      if (!e1 || !e2 || Math.abs(a) < 1e-6) return;
      for (var i = 0; i <= n; i++) {
        var f = (a * i) / n;
        pts.push(P.add(P.scale(r * Math.cos(f), e1), P.scale(r * Math.sin(f), e2)));
      }
      g.poly(pts, { stroke: o.col || c.ink, w: o.w || 2, close: false, dash: o.dash });
    };
    // the little square that marks a right angle at a corner, with unit directions d1 and d2 along the two sides
    g.rightAngle = function (corner, d1, d2, size, o) {
      var a = P.add(corner, P.scale(size, d1)),
        b = P.add(a, P.scale(size, d2)),
        d = P.add(corner, P.scale(size, d2));
      g.poly([a, b, d], { stroke: (o && o.col) || c.ink, w: 2, close: false });
    };
    // a dashed line straight down to the floor, so a point in space can be read
    g.drop = function (p) {
      if (axes === AX2 || Math.abs(p[2]) < 1e-9) return;
      g.line(p, [p[0], p[1], 0], { col: c.muted, dash: [3, 4], w: 1.2 });
      g.dot([p[0], p[1], 0], { r: 2.5, col: c.muted });
    };
    // the grid, the axes and their labels
    g.floor = function (e) {
      var s = e.x[1] - e.x[0],
        step = s <= 10 ? 1 : s <= 20 ? 2 : 5,
        i;
      ctx.lineWidth = 1;
      for (i = Math.ceil(e.x[0] / step) * step; i <= e.x[1]; i += step) g.line([i, e.y[0], 0], [i, e.y[1], 0], { col: c.line, w: 1, alpha: 0.7 });
      for (i = Math.ceil(e.y[0] / step) * step; i <= e.y[1]; i += step) g.line([e.x[0], i, 0], [e.x[1], i, 0], { col: c.line, w: 1, alpha: 0.7 });
      g.line([e.x[0], 0, 0], [e.x[1], 0, 0], { col: c.muted, w: 1.5 });
      g.line([0, e.y[0], 0], [0, e.y[1], 0], { col: c.muted, w: 1.5 });
      if (axes === AX2) {
        for (i = Math.ceil(e.x[0] / step) * step; i <= e.x[1] - 0.5; i += step) if (i) g.text(String(i).replace("-", M), [i, 0, 0], { dy: 11, size: 10, col: c.muted, weight: 500 });
        for (i = Math.ceil(e.y[0] / step) * step; i <= e.y[1] - 0.5; i += step) if (i) g.text(String(i).replace("-", M), [0, i, 0], { dx: -11, size: 10, col: c.muted, weight: 500 });
        g.text("x", [e.x[1], 0, 0], { dx: -9, dy: -10, size: 11, col: c.muted, weight: 700 });
        g.text("y", [0, e.y[1], 0], { dx: 11, dy: 9, size: 11, col: c.muted, weight: 700 });
      } else {
        g.line([0, 0, e.z[0]], [0, 0, e.z[1]], { col: c.muted, w: 1.5 });
        g.text("x", [e.x[1], 0, 0], { dx: -9, dy: 9, size: 11, col: c.muted, weight: 700 });
        g.text("y", [0, e.y[1], 0], { dx: 9, dy: 9, size: 11, col: c.muted, weight: 700 });
        g.text("z", [0, 0, e.z[1]], { dx: -10, dy: 6, size: 11, col: c.muted, weight: 700 });
      }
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
      view = { w: 0, h: 0, sc: 1, ox: 0, oy: 0 },
      nodes = {},
      queued = false,
      drag = null,
      REACH = 30,
      b = { cfg: cfg, st: null },
      colours = null;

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

    function dim() {
      return typeof cfg.dim === "function" ? cfg.dim(b.st) : cfg.dim;
    }
    function ext() {
      return cfg.ext(b.st);
    }
    // fit the box to the stage, keeping a band at the top for the prediction and one at the foot for the note
    function layout() {
      var r = stage.getBoundingClientRect(),
        dpr = window.devicePixelRatio || 1,
        a = axesOf(dim()),
        e = ext(),
        mt = 46,
        mb = 30,
        mx = 22,
        lo = [1e9, 1e9],
        hi = [-1e9, -1e9];
      view.w = r.width;
      view.h = r.height;
      for (var i = 0; i < 8; i++) {
        var x = e.x[i & 1],
          y = e.y[(i >> 1) & 1],
          z = e.z[(i >> 2) & 1],
          sx = x * a.x[0] + y * a.y[0] + z * a.z[0],
          sy = x * a.x[1] + y * a.y[1] + z * a.z[1];
        lo = [Math.min(lo[0], sx), Math.min(lo[1], sy)];
        hi = [Math.max(hi[0], sx), Math.max(hi[1], sy)];
      }
      var bw = Math.max(hi[0] - lo[0], 1e-6),
        bh = Math.max(hi[1] - lo[1], 1e-6),
        aw = view.w - 2 * mx,
        ah = view.h - mt - mb;
      view.sc = Math.max(1, Math.min(aw / bw, ah / bh));
      view.ox = mx + (aw - view.sc * bw) / 2 - view.sc * lo[0];
      view.oy = mt + (ah - view.sc * bh) / 2 - view.sc * lo[1];
      if (canvas.width !== Math.round(r.width * dpr)) canvas.width = Math.round(r.width * dpr);
      if (canvas.height !== Math.round(r.height * dpr)) canvas.height = Math.round(r.height * dpr);
    }
    function toPx(p) {
      var a = axesOf(dim());
      return [view.ox + view.sc * (p[0] * a.x[0] + p[1] * a.y[0] + p[2] * a.z[0]), view.oy + view.sc * (p[0] * a.x[1] + p[1] * a.y[1] + p[2] * a.z[1])];
    }
    // the floor point (x, y) at height z that lands on a pixel: the pointer moves a handle across its own level
    function toFloor(px, py, z) {
      var a = axesOf(dim()),
        dx = (px - view.ox) / view.sc - z * a.z[0],
        dy = (py - view.oy) / view.sc - z * a.z[1],
        det = a.x[0] * a.y[1] - a.y[0] * a.x[1];
      return [(dx * a.y[1] - a.y[0] * dy) / det, (a.x[0] * dy - a.x[1] * dx) / det, z];
    }

    /* Handles: SVG nodes made once, moved on every draw, so keyboard focus survives a move. */
    cfg.handles.forEach(function (h, i) {
      var gn = el("g", { class: "pt", tabindex: 0, role: "button", "data-idx": i }, over);
      el("circle", { class: "hit", r: 15 }, gn);
      nodes[h.name] = gn;
      gn.addEventListener("keydown", function (e) {
        if (b.st.locked) return;
        var three = dim() === 3,
          keys = three
            ? { ArrowLeft: [0, -1, 0], ArrowRight: [0, 1, 0], ArrowUp: [-1, 0, 0], ArrowDown: [1, 0, 0], PageUp: [0, 0, 1], PageDown: [0, 0, -1] }
            : { ArrowLeft: [-1, 0, 0], ArrowRight: [1, 0, 0], ArrowUp: [0, 1, 0], ArrowDown: [0, -1, 0] },
          d = keys[e.key],
          big = e.shiftKey ? 3 : 1,
          p = h.get(b.st);
        if (!d) return;
        e.preventDefault();
        h.set(b.st, [p[0] + d[0] * big, p[1] + d[1] * big, p[2] + d[2] * big]);
        changed();
      });
    });
    function placeHandles() {
      var vis = cfg.visible(b.st);
      cfg.handles.forEach(function (h) {
        var n = nodes[h.name],
          show = !b.st.locked && vis.indexOf(h.name) >= 0;
        n.style.display = show ? "" : "none";
        n.setAttribute("tabindex", show ? "0" : "-1");
        if (!show) return;
        var p = toPx(h.get(b.st));
        n.setAttribute("transform", "translate(" + p[0] + " " + p[1] + ")");
        n.setAttribute("aria-label", h.label(b.st) + (dim() === 3 ? " Arrow keys move it across the floor; Page Up and Page Down move it up and down; hold Shift for bigger steps." : " Arrow keys move it; hold Shift for bigger steps."));
      });
    }

    function render() {
      queued = false;
      layout();
      if (!view.w) return;
      var dpr = window.devicePixelRatio || 1,
        st = b.st,
        e = ext(),
        a = axesOf(dim());
      colours = { ink: css("--ink"), muted: css("--muted"), line: css("--line"), paper: css("--paper"), blue: css("--fau-mark"), green: second(), act: css("--act"), font: css("--f-display") || "sans-serif" };
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, view.w, view.h);
      ctx.fillStyle = colours.paper;
      ctx.fillRect(0, 0, view.w, view.h);
      var g = Graphics(ctx, view, colours, a);
      if (cfg.grid !== false) g.floor(e);
      cfg.draw(g, st, e);
      if (st.guess && st.guess.g) ghost(g, st.guess.g, e, st);
      if (!st.locked) {
        var vis = cfg.visible(st);
        cfg.handles.forEach(function (h) {
          if (vis.indexOf(h.name) >= 0) g.dot(h.get(st), { r: 9, hollow: true, col: colours.act });
        });
      }
      // the prediction stays on the stage after the reveal; the result line sits under it
      ctx.textBaseline = "alphabetic";
      ctx.textAlign = "left";
      ctx.font = "700 12px " + colours.font;
      ctx.fillStyle = colours.muted;
      var shown = st.guess ? fit("Your guess: " + st.guess.text, view.w - 24) : "",
        res = st.result && st.t >= 1 ? fit(st.result, view.w - 24) : "";
      if (shown) {
        // a paper backing keeps the lines readable over grid lines that run to the edge of the stage
        var wide = ctx.measureText(shown).width;
        ctx.font = "800 12.5px " + colours.font;
        wide = Math.max(wide, res ? ctx.measureText(res).width : 0);
        ctx.fillStyle = colours.paper;
        ctx.globalAlpha = 0.88;
        ctx.fillRect(6, 3, wide + 12, res ? 38 : 20);
        ctx.globalAlpha = 1;
        ctx.font = "700 12px " + colours.font;
        ctx.fillStyle = colours.muted;
        ctx.fillText(shown, 12, 16);
      }
      if (res) {
        ctx.fillStyle = colours.ink;
        ctx.font = "800 12.5px " + colours.font;
        ctx.fillText(res, 12, 33);
      }
      placeHandles();
      showRows();
      if (note) note.textContent = st.locked ? (cfg.challengeNote || (st.guess && st.t >= 1 ? "Dashed grey: your guess. Dark: the answer." : "Predict first, then press Reveal")) : noteText;
    }
    function fit(str, width) {
      if (ctx.measureText(str).width <= width) return str;
      while (str.length > 4 && ctx.measureText(str + "\u2026").width > width) str = str.slice(0, -1);
      return str + "\u2026";
    }
    // A guess made before the reveal: dashed, labelled, and left on the stage afterwards. Far-off guesses are cut short.
    function ghost(g, gh, e, st) {
      var c = colours,
        reach = Math.max(e.x[1], e.y[1], e.z[1], -e.x[0], -e.y[0], -e.z[0]);
      if (gh.k === "vec") {
        var from = gh.from || O,
          tip = P.add(from, gh.v),
          far = biggest([tip]) > reach;
        if (far) tip = P.add(from, P.scale((reach * 0.95 - biggest([from])) / Math.max(biggest([gh.v]), 1e-9), gh.v));
        g.arrow(from, tip, { col: c.muted, dash: [6, 4], w: 2.5 });
        if (!far) g.dot(tip, { r: 7, hollow: true, col: c.muted, dash: [3, 2] });
        g.tag(far ? "your guess (cut short)" : "your guess", from, tip, { col: c.muted, size: 11, gap: 20 });
      } else if (gh.k === "pt") {
        if (biggest([gh.p]) > reach) return;
        g.dot(gh.p, { r: 9, hollow: true, col: c.muted, dash: [3, 2] });
        g.text("your guess", gh.p, { dy: -17, size: 11, col: c.muted, weight: 700 });
      } else if (gh.k === "ring" && gh.r <= reach * 1.4) {
        g.ring(gh.r, { col: c.muted, dash: [6, 4], w: 2 });
        // low on the right, where the top-left lines of text and the axis labels are not
        g.text("your guess", [gh.r * Math.cos(-0.7), gh.r * Math.sin(-0.7), 0], { dx: -26, dy: 14, size: 11, col: c.muted, weight: 700 });
      } else if (gh.k === "turn") {
        // a guessed angle between u and v: a ray turned that far from u, on the side v is on
        var side = P.cross(st.u, st.v)[2] >= 0 ? 1 : -1, base = Math.atan2(st.u[1], st.u[0]), ang = base + side * gh.a, tip2 = [reach * 0.95 * Math.cos(ang), reach * 0.95 * Math.sin(ang), 0];
        g.line(O, tip2, { col: c.muted, dash: [6, 4], w: 2 });
        g.text("your guess", P.scale(0.6, tip2), { dy: -12, size: 11, col: c.muted, weight: 700 });
      }
    }
    function showRows() {
      if (!rows || b.st.locked) return;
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
      cfg.sync(form, b.st);
      paint();
    }

    /* Dragging: the stage owns the pointer and picks the nearest handle within reach. */
    function nearest(px, py) {
      var best = null,
        bd = REACH,
        vis = cfg.visible(b.st);
      cfg.handles.forEach(function (h) {
        if (vis.indexOf(h.name) < 0) return;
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
    function moveTo(h, p) {
      var at = h.get(b.st),
        q = toFloor(p[0], p[1], at[2]);
      h.set(b.st, q);
      changed();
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

    /* Controls: [data-view] picks the mode, [data-bind] is a number in the state, [data-z] lifts a handle's vector. */
    function fromControls() {
      cfg.read(form, b.st);
      cfg.sync(form, b.st);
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
      cfg.sync(form, b.st);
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

  /* The controls and the state follow each other: sync pushes the state into the form, read pulls it back. */
  function controls(extra) {
    return {
      read: function (f, st) {
        var v = f.querySelector("[data-view]");
        if (v) st.mode = v.value;
        Array.prototype.forEach.call(f.querySelectorAll("[data-bind]"), function (i) {
          st[i.getAttribute("data-bind")] = +i.value;
        });
        Array.prototype.forEach.call(f.querySelectorAll("[data-z]"), function (i) {
          var k = i.getAttribute("data-z");
          st[k] = [st[k][0], st[k][1], +i.value];
        });
        if (extra && extra.read) extra.read(f, st);
      },
      sync: function (f, st) {
        var v = f.querySelector("[data-view]");
        if (v && v.value !== st.mode) {
          v.value = st.mode;
          v.dispatchEvent(new Event("change"));
        }
        Array.prototype.forEach.call(f.querySelectorAll("[data-bind]"), function (i) {
          var k = i.getAttribute("data-bind");
          i.value = st[k];
          var o = f.querySelector('[data-val="' + k + '"]');
          if (o) o.textContent = n2(st[k]);
        });
        Array.prototype.forEach.call(f.querySelectorAll("[data-z]"), function (i) {
          var k = i.getAttribute("data-z");
          i.value = st[k][2];
          var o = f.querySelector('[data-val="z' + k + '"]');
          if (o) o.textContent = n2(st[k][2]);
        });
        Array.prototype.forEach.call(f.querySelectorAll("[data-show]"), function (n) {
          n.hidden = n.getAttribute("data-show").split(" ").indexOf(st.mode) < 0;
        });
        if (extra && extra.sync) extra.sync(f, st);
      },
    };
  }
  // a handle on the vector st[key], snapped to whole numbers and kept inside +-lim
  function handle(name, key, lim, labelFn, zlim) {
    return {
      name: name,
      get: function (st) {
        return st[key];
      },
      set: function (st, p) {
        st[key] = [clamp(Math.round(p[0]), -lim, lim), clamp(Math.round(p[1]), -lim, lim), zlim ? clamp(Math.round(p[2]), -zlim, zlim) : 0];
      },
      label: labelFn,
    };
  }

  /* ---------- challenges: one builder for the fixed and the generated ones ---------- */
  // opt(label, ghost, ok): ghost is the guess drawn on the stage; ok is computed, never typed
  function opt(label, ghost, ok) {
    return { t: label, g: ghost || null, ok: !!ok };
  }
  function gv(v, from) {
    return { k: "vec", v: v, from: from || null };
  }
  function gp(p) {
    return { k: "pt", p: p };
  }
  function gr(r) {
    return { k: "ring", r: r };
  }
  function build(bn, s) {
    var correct = s.opts.filter(function (o) { return o.ok; }),
      ghosts = {};
    if (correct.length !== 1) console.error("Lab: " + s.id + " has " + correct.length + " correct options");
    s.opts.forEach(function (o) { ghosts[o.t] = o.g; });
    return {
      id: s.id,
      short: s.short || s.id,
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
        bn.st.guess = { text: key, g: ghosts[key] || null };
        bn.paint();
      },
      reveal: function () {
        var scene = bn.st;
        return Lab.tween(1700, function (t) {
          if (bn.st !== scene) return;
          scene.t = t;
          bn.paint();
        });
      },
    };
  }
  function distinct(opts) {
    var seen = {};
    return opts.every(function (o) {
      if (seen[o.t]) return false;
      seen[o.t] = true;
      return true;
    }) && opts.filter(function (o) { return o.ok; }).length === 1;
  }
  // Fixed challenges are hand-ordered (LAB-C3): the answer goes to 1-based place `pos`, the slips keep their order.
  function place(s, pos, exp) {
    var right = s.opts.filter(function (o) { return o.ok; })[0],
      wrong = s.opts.filter(function (o) { return !o.ok; });
    wrong.splice(pos - 1, 0, right);
    s.opts = wrong;
    s.rule = rule(exp, s.rule, pos % 3);
    return s;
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
            s.rule = rule(def.id, s.rule, rnd(3));
            return build(bn, s);
          }
        }
        return challenges[rnd(challenges.length)];
      },
    });
  }
  function sectionOf(id) {
    return document.querySelector('[data-experiment="' + id + '"]');
  }
  function fixedList(exp, specs, spots) {
    return specs.map(function (s, i) { return place(s, spots[i], exp); });
  }
  // text of a point list for a scene's frame
  function plane(extraPts) {
    return function (st) {
      return st.challenge ? square(Math.max(4, Math.ceil(biggest(st.pts)) + 1)) : square(st.sandboxSpan || 8);
    };
  }

  /* ================= 5.1 Vectors and operations ================= */
  /* Scene: mode "combo" (a u + b v; the sum is a = b = 1), "diff" (the arrow from the tip of v to the tip of u) or "unit". */
  function addPts(s) {
    var pts = [s.u, s.v];
    if (s.mode === "combo") pts.push(P.add(P.scale(s.a, s.u), P.scale(s.b, s.v)), P.scale(s.a, s.u), P.scale(s.b, s.v));
    if (s.mode === "diff") pts.push(P.sub(s.u, s.v));
    return pts;
  }
  var add = bench({
    id: "add",
    dim: 2,
    defaults: function () {
      return { mode: "combo", u: [3, 1, 0], v: [-1, 2, 0], a: 1, b: 1 };
    },
    ext: function (st) {
      return st.challenge ? square(Math.max(4, Math.ceil(biggest(addPts(st))) + 1)) : square(9);
    },
    visible: function () {
      return ["u", "v"];
    },
    handles: [
      handle("u", "u", 4, function (st) { return "Arrow u ends at " + sh2(st.u) + "."; }),
      handle("v", "v", 4, function (st) { return "Arrow v ends at " + sh2(st.v) + "."; }),
    ],
    read: controls().read,
    sync: controls().sync,
    rows: function (st) {
      var u = st.u, v = st.v;
      if (st.mode === "diff") return [["u " + M + " v", sh2(P.sub(u, v))], ["v " + M + " u", sh2(P.sub(v, u))], ["Distance between the tips", n2(P.norm(P.sub(u, v)))]];
      if (st.mode === "unit") {
        var n = P.norm(u);
        return [["Length \u2016u\u2016", n ? n2(n) : "0"], ["Unit vector", n ? sh2(P.unit(u)) : "none: u is zero"], ["Length of that", n ? "1" : "\u2013"]];
      }
      var r = P.add(P.scale(st.a, u), P.scale(st.b, v));
      return [[st.a === 1 && st.b === 1 ? "u + v" : n2(st.a) + "u + " + n2(st.b) + "v", sh2(r)], ["Its length", n2(P.norm(r))], ["\u2016u\u2016 + \u2016v\u2016", n2(P.norm(u) + P.norm(v))]];
    },
    draw: function (g, st) {
      var c = g.c, u = st.u, v = st.v, t = st.t, mode = st.mode, tip;
      if (mode === "unit") {
        var n = P.norm(u);
        if (!n) return;
        var leg = seg(t, 0, 0.3), up = seg(t, 0.3, 0.6), hy = seg(t, 0.6, 0.75), un = seg(t, 0.75, 1);
        g.ring(1, { col: c.muted, dash: [5, 4] });
        g.arrow(O, u, { col: c.blue, w: 3 });
        g.tag("u", O, u, { col: c.blue });
        g.arrow(O, [u[0], 0, 0], { col: c.muted, w: 2, dash: [5, 4], t: leg, nohead: true });
        g.arrow([u[0], 0, 0], u, { col: c.muted, w: 2, dash: [5, 4], t: up, nohead: true });
        if (up > 0.6) g.text(n2(Math.abs(u[0])), [u[0] / 2, 0, 0], { dy: u[1] >= 0 ? 13 : -13, size: 11, col: c.muted });
        if (up >= 1) g.text(n2(Math.abs(u[1])), [u[0], u[1] / 2, 0], { dx: u[0] >= 0 ? 16 : -16, size: 11, col: c.muted });
        if (hy > 0) g.text("\u2016u\u2016 = " + n2(n), P.scale(0.5, u), { dx: u[0] >= 0 ? -34 : 34, dy: u[1] >= 0 ? -12 : 12, size: 12, col: c.blue, weight: 800 });
        g.arrow(O, P.unit(u), { col: c.ink, w: 4, t: un, head: 9 });
        if (un >= 1) g.text("unit vector " + sh2(P.unit(u)), P.unit(u), { dy: -16, dx: u[0] >= 0 ? 6 : -6, size: 11.5, col: c.ink, weight: 800 });
        return;
      }
      if (mode === "diff") {
        var grow = seg(t, 0, 0.45), slide = seg(t, 0.55, 1), d = P.sub(u, v);
        g.arrow(O, u, { col: c.blue, w: 3 });
        g.arrow(O, v, { col: c.green, w: 3 });
        g.tag("u", O, u, { col: c.blue });
        g.tag("v", O, v, { col: c.green });
        // the arrow between the tips: drawn where it is, then slid to the origin
        var from = P.scale(1 - slide, v), to = P.sub(u, P.scale(slide, v));
        if (slide === 0) g.arrow(v, u, { col: c.ink, w: 4, t: grow });
        else {
          g.arrow(v, u, { col: c.muted, w: 2, dash: [5, 4], alpha: 0.7 });
          g.arrow(from, to, { col: c.ink, w: 4 });
        }
        if (slide >= 1) g.tag("u " + M + " v", O, d, { col: c.ink, gap: 20 });
        return;
      }
      // combo: a u + b v
      var a = st.a, bb = st.b, need = a !== 1 || bb !== 1,
        s1 = need ? seg(t, 0, 0.25) : 1, s2 = need ? seg(t, 0.25, 0.5) : 1,
        sl = seg(t, need ? 0.5 : 0, need ? 0.8 : 0.6), fin = seg(t, need ? 0.8 : 0.6, 1),
        au = P.scale(1 + (a - 1) * s1, u), bv = P.scale(1 + (bb - 1) * s2, v), lab1 = a === 1 ? "u" : n2(a) + "u", lab2 = bb === 1 ? "v" : bb === -1 ? M + "v" : n2(bb) + "v";
      tip = P.add(P.scale(a, u), P.scale(bb, v));
      if (need) {
        g.arrow(O, u, { col: c.blue, w: 1.5, dash: [4, 4], alpha: 0.55 });
        g.arrow(O, v, { col: c.green, w: 1.5, dash: [4, 4], alpha: 0.55 });
      }
      g.arrow(O, au, { col: c.blue, w: 3 });
      g.tag(lab1, O, au, { col: c.blue });
      var off = P.scale(sl, P.scale(a, u));
      if (!need && sl < 1) g.arrow(O, v, { col: c.green, w: 1.5, dash: [4, 4], alpha: 0.6 });
      if (t > (need ? 0.25 : 0) || !need) {
        g.arrow(off, P.add(off, bv), { col: c.green, w: 3 });
        g.tag(lab2, off, P.add(off, bv), { col: c.green });
      }
      if (fin > 0) g.arrow(O, tip, { col: c.ink, w: 4, t: fin });
      if (fin >= 1) g.tag(need ? combo(a, bb, "u", "v") : "u + v", O, tip, { col: c.ink, gap: 24 });
    },
  });

  function addSpec(id, mode, s, prompt, opts, why, ruleName, result) {
    var scene = Object.assign({ mode: mode, a: 1, b: 1, result: result || null }, s);
    return { id: id, ref: "5.1", prompt: prompt, opts: opts, why: why, rule: ruleName, scene: scene };
  }
  function lenOpt(label, r, ok) {
    return opt(label, gr(r), ok);
  }
  function addFixed() {
    var specs = [];
    (function () {
      var u = [6, 0, 0], v = [0, 8, 0], s = P.add(u, v), L = P.norm(s);
      specs.push(addSpec("add-1", "combo", { u: u, v: v },
        "u = (6, 0) and v = (0, 8). How long is the arrow u + v?",
        [lenOpt(n2(L), L, true), lenOpt(n2(P.norm(u) + P.norm(v)), 14), lenOpt(n2(L * L), L * L)],
        "Add matching components: " + V("u") + " + " + V("v") + " = (6, 8). Its length is \u221a(6" + sup(2) + " + 8" + sup(2) + ") = \u221a100 = 10. Lengths do not add: 6 + 8 = 14 would need the two arrows to point the same way, and these two lie along the axes, 90\u00b0 apart. 100 is the squared length; the root is still to be taken.",
        "Length and unit vector", "u + v = (6, 8), length 10"));
    })();
    (function () {
      var u = [5, 2, 0], v = [1, 4, 0], d = P.sub(u, v), e = P.sub(v, u), sum = P.add(u, v);
      specs.push(addSpec("add-2", "diff", { u: u, v: v },
        "u = (5, 2) and v = (1, 4). An arrow is drawn from the tip of v to the tip of u. What are its components?",
        [opt(sh2(d), gv(d), true), opt(sh2(e), gv(e)), opt(sh2(sum), gv(sum))],
        "An arrow from a start to an end is end minus start: " + V("u") + " " + M + " " + V("v") + " = (5 " + M + " 1, 2 " + M + " 4) = (4, " + M + "2). Swapping the two gives (" + M + "4, 2), the arrow running the other way. The sum (6, 6) ends at the far corner of the parallelogram built on the two arrows; it is not the arrow joining the tips.",
        "Vector between two points", "u " + M + " v = " + sh2(d)));
    })();
    (function () {
      var u = [8, 15, 0], n = P.norm(u), unit = P.unit(u), bySum = P.scale(1 / 23, u), bySq = P.scale(1 / 289, u);
      specs.push(addSpec("add-3", "unit", { u: u },
        "u = (8, 15). Which arrow points the same way as u and has length 1?",
        [opt(P.showOver(u, 17, 2), gv(unit), true), opt(P.showOver(u, 23, 2), gv(bySum)), opt(P.showOver(u, 289, 2), gv(bySq))],
        "\u2016u\u2016 = \u221a(8" + sup(2) + " + 15" + sup(2) + ") = \u221a289 = " + n2(n) + ", so divide each component by 17: (" + P.frac(8, 17) + ", " + P.frac(15, 17) + "), whose length is \u221a(" + P.frac(64, 289) + " + " + P.frac(225, 289) + ") = 1. Dividing by 23 = 8 + 15 takes the sum of the components for the length. Dividing by 289 = \u2016u\u2016" + sup(2) + " is the projection recipe; it leaves an arrow of length " + P.frac(1, 17) + ".",
        "Length and unit vector", "unit vector = " + P.showOver(u, 5, 2)));
    })();
    (function () {
      var u = [2, 1, 0], v = [1, 3, 0], r = P.add(P.scale(-2, u), v), dropped = P.sub(v, u), flipped = P.sub(P.scale(2, u), v);
      specs.push(addSpec("add-4", "combo", { u: u, v: v, a: -2, b: 1 },
        "u = (2, 1) and v = (1, 3). Find v " + M + " 2u.",
        [opt(sh2(r), gv(r), true), opt(sh2(dropped), gv(dropped)), opt(sh2(flipped), gv(flipped))],
        "Scale first: 2" + V("u") + " = (4, 2). Then subtract matching components from " + V("v") + ": (1 " + M + " 4, 3 " + M + " 2) = (" + M + "3, 1). Dropping the 2 gives " + V("v") + " " + M + " " + V("u") + " = (" + M + "1, 2). Writing 2" + V("u") + " " + M + " " + V("v") + " = (3, " + M + "1) turns the answer round.",
        "Add and scale", "v " + M + " 2u = " + sh2(r)));
    })();
    return fixedList("add", specs, [2, 3, 1, 2]);
  }
  function nonParallel(u, v) {
    return Math.abs(P.det2(u, v)) > 0;
  }
  function addGenerate() {
    var kind = pick(["len", "diff", "unit", "combo"]), u, v, id = "gen-add-" + kind;
    if (kind === "len") {
      u = [between(-5, 5), between(-5, 5), 0];
      v = [between(-5, 5), between(-5, 5), 0];
      if (!nonParallel(u, v) || P.dot(u, v) === 0) return null;
      var s = P.add(u, v), L = P.norm(s), sumLen = P.norm(u) + P.norm(v);
      return addSpec(id, "combo", { u: u, v: v },
        "u = " + sh2(u) + " and v = " + sh2(v) + ". How long is the arrow u + v? (Two decimal places.)",
        [lenOpt(n2(L), L, true), lenOpt(n2(sumLen), sumLen), lenOpt(n2(L * L), L * L)],
        "Add matching components: " + V("u") + " + " + V("v") + " = " + sh2(s) + ". Its length is \u221a(" + n2(s[0] * s[0]) + " + " + n2(s[1] * s[1]) + ") = \u221a" + n2(L * L) + " \u2248 " + n2(L) + ". The two lengths add to " + n2(sumLen) + " only when the arrows point the same way; " + n2(L * L) + " is the squared length, before the root.",
        "Length and unit vector", "length of u + v = " + n2(L));
    }
    if (kind === "diff") {
      u = [between(-5, 5), between(-5, 5), 0];
      v = [between(-5, 5), between(-5, 5), 0];
      var d = P.sub(u, v), e = P.sub(v, u), sm = P.add(u, v);
      if (same(u, v) || same(u, O) || same(v, O)) return null;
      return addSpec(id, "diff", { u: u, v: v },
        "u = " + sh2(u) + " and v = " + sh2(v) + ". An arrow is drawn from the tip of v to the tip of u. What are its components?",
        [opt(sh2(d), gv(d), true), opt(sh2(e), gv(e)), opt(sh2(sm), gv(sm))],
        "End minus start: " + V("u") + " " + M + " " + V("v") + " = " + sh2(d) + ". " + sh2(e) + " is the arrow from the tip of u to the tip of v. " + sh2(sm) + " ends at the far corner of the parallelogram on u and v: it is the sum.",
        "Vector between two points", "u " + M + " v = " + sh2(d));
    }
    if (kind === "unit") {
      var tri = pick([[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [6, 8, 10], [8, 6, 10], [9, 12, 15]]), sg = [pick([1, -1]), pick([1, -1])];
      u = [sg[0] * tri[0], sg[1] * tri[1], 0];
      var n = tri[2], k = tri[0] + tri[1], sq = n * n;
      return addSpec(id, "unit", { u: u },
        "u = " + sh2(u) + ". Which arrow points the same way as u and has length 1?",
        [opt(P.showOver(u, n, 2), gv(P.unit(u)), true), opt(P.showOver(u, k, 2), gv(P.scale(1 / k, u))), opt(P.showOver(u, sq, 2), gv(P.scale(1 / sq, u)))],
        "\u2016u\u2016 = \u221a(" + tri[0] * tri[0] + " + " + tri[1] * tri[1] + ") = " + n + ", so divide each component by " + n + ". Dividing by " + k + " = " + tri[0] + " + " + tri[1] + " uses the sum of the components as the length; dividing by " + sq + " = " + n + sup(2) + " uses the squared length, leaving an arrow of length " + P.frac(1, n) + ".",
        "Length and unit vector", "unit vector = " + P.showOver(u, n, 2));
    }
    u = [between(-3, 3), between(-3, 3), 0];
    v = [between(-3, 3), between(-3, 3), 0];
    if (!nonParallel(u, v)) return null;
    var a = pick([-3, -2, 2, 3]), bb = pick([-1, 1]), r = P.add(P.scale(a, u), P.scale(bb, v)), dropped = P.add(P.scale(a > 0 ? 1 : -1, u), P.scale(bb, v)), neg = P.scale(-1, r), swap = P.add(P.scale(bb, u), P.scale(a, v));
    if (biggest([r, dropped, neg, swap]) > 9) return null;
    return addSpec(id, "combo", { u: u, v: v, a: a, b: bb },
      "u = " + sh2(u) + " and v = " + sh2(v) + ". Find " + combo(a, bb, "u", "v") + ".",
      [opt(sh2(r), gv(r), true), opt(sh2(dropped), gv(dropped)), opt(sh2(a > 0 ? swap : neg), gv(a > 0 ? swap : neg))],
      "Scale first: " + n2(a) + V("u") + " = " + sh2(P.scale(a, u)) + ". Then add " + (bb < 0 ? M + V("v") : V("v")) + " = " + sh2(P.scale(bb, v)) + ", matching components: " + sh2(r) + ". " + sh2(dropped) + " drops the factor " + Math.abs(a) + "; " + (a > 0 ? sh2(swap) + " puts the two numbers on the wrong arrows." : sh2(neg) + " is the same arrow turned round."),
      "Add and scale", combo(a, bb, "u", "v") + " = " + sh2(r));
  }

  /* ================= 5.2 Dot product and projection ================= */
  /* Scene: mode "shadow" (the dot product as a shadow), "turn" (v turns until the dot product is 0; v is the final arrow),
     "proj" (the shadow and the sideways part) or "angle". */
  function dotPts(s) {
    var pts = [s.u, s.v];
    if (s.mode === "proj" || s.mode === "shadow") pts.push(P.proj(s.v, s.u));
    return pts;
  }
  var dot = bench({
    id: "dot",
    dim: 2,
    defaults: function () {
      return { mode: "shadow", u: [4, 1, 0], v: [2, 3, 0] };
    },
    ext: function (st) {
      return st.challenge ? square(Math.max(4, Math.ceil(biggest(dotPts(st))) + 1)) : square(7);
    },
    visible: function () {
      return ["u", "v"];
    },
    handles: [
      handle("u", "u", 6, function (st) { return "Arrow u ends at " + sh2(st.u) + "."; }),
      handle("v", "v", 6, function (st) { return "Arrow v ends at " + sh2(st.v) + "."; }),
    ],
    read: controls().read,
    sync: controls().sync,
    rows: function (st) {
      var u = st.u, v = st.v, nu = P.norm(u), nv = P.norm(v), d = P.dot(u, v);
      if (!nu || !nv) return [["u \u00b7 v", n2(d)], ["Angle", "needs two non-zero arrows"]];
      var f = P.proj(v, u);
      if (st.mode === "proj") return [["proj" + "\u1d64 v", sh2(f)], ["Sideways part v " + M + " proj", sh2(P.sub(v, f))], ["Sideways part \u00b7 u", n2(P.dot(P.sub(v, f), u))]];
      if (st.mode === "angle") return [["cos \u03b8", n2(d / (nu * nv))], ["Angle \u03b8", P.deg(P.angleDeg(u, v))], ["u \u00b7 v", n2(d)]];
      if (st.mode === "turn") return [["u \u00b7 v", n2(d)], ["Right angle?", Math.abs(d) < 1e-9 ? "yes, u \u00b7 v = 0" : "no"], ["Angle \u03b8", P.deg(P.angleDeg(u, v))]];
      return [["u \u00b7 v", n2(d)], ["Shadow length of v on u", n2(d / nu)], ["\u2016u\u2016 \u00d7 shadow", n2(nu * (d / nu))]];
    },
    draw: function (g, st, e) {
      var c = g.c, u = st.u, v = st.v, t = st.t, mode = st.mode, nu = P.norm(u), s = e.x[1], du = nu ? P.unit(u) : null;
      if (!nu) return;
      g.line(P.scale(-s, du), P.scale(s, du), { col: c.muted, w: 1.2, dash: [2, 5], alpha: 0.8 });
      if (mode === "turn") {
        // v swings from lying along u round to its final place; the dot product is read off all the way
        var ang0 = Math.atan2(u[1], u[0]), ang1 = Math.atan2(v[1], v[0]), nv = P.norm(v), dA = ang1 - ang0;
        if (dA > PI) dA -= 2 * PI;
        if (dA < -PI) dA += 2 * PI;
        var cur = ang0 + dA * t, w = [nv * Math.cos(cur), nv * Math.sin(cur), 0];
        g.arrow(O, u, { col: c.blue, w: 3 });
        g.tag("u", O, u, { col: c.blue });
        g.arc(u, w, 0.9, (P.angleDeg(u, w) * PI) / 180, { col: c.muted, w: 1.5, dash: [3, 3] });
        g.arrow(O, w, { col: c.green, w: 3 });
        g.tag("v", O, w, { col: c.green });
        g.text("u \u00b7 v = " + n2(P.dot(u, w)), P.scale(0.55, w), { dx: w[0] >= 0 ? 26 : -26, dy: w[1] >= 0 ? -12 : 12, size: 12, col: c.ink, weight: 800 });
        if (t >= 1 && Math.abs(P.dot(u, v)) < 1e-9) g.rightAngle(O, du, P.unit(v), 0.45, { col: c.ink });
        return;
      }
      var f = P.proj(v, u), nv2 = P.norm(v), sgn = P.dot(f, u) >= 0 ? 1 : -1, side = P.sub(v, f), hasSide = P.norm(side) > 0.3;
      g.arrow(O, u, { col: c.blue, w: 3 });
      g.tag("u", O, u, { col: c.blue });
      g.arrow(O, v, { col: c.green, w: 3 });
      g.tag("v", O, v, { col: c.green });
      if (mode === "angle") {
        if (!nv2) return;
        var th = (P.angleDeg(u, v) * PI) / 180;
        g.arc(u, v, Math.min(nu, nv2) * 0.4 + 0.3, th * seg(t, 0, 0.8), { col: c.ink, w: 3 });
        if (t >= 0.8) g.text("\u03b8 = " + P.deg(P.angleDeg(u, v)), P.add(P.scale(0.75, du), P.scale(0.75, P.unit(v))), { dy: -2, size: 12.5, col: c.ink, weight: 800 });
        return;
      }
      var drop = seg(t, 0, 0.5), grow = seg(t, 0.5, 1);
      if (mode === "shadow") {
        // the dashed drop lands v on the line along u; the shadow then grows from the origin to the foot
        g.arrow(v, f, { col: c.ink, w: 2, dash: [5, 4], t: drop, nohead: true });
        if (grow > 0) g.arrow(O, f, { col: c.ink, w: 5, t: grow, head: 9 });
        if (grow >= 1) {
          if (hasSide) g.rightAngle(f, P.scale(-sgn, du), P.unit(side), 0.3, { col: c.ink });
          g.text("shadow " + n2(P.dot(u, v) / nu), P.scale(0.5, f), { dy: P.cross(du, v)[2] >= 0 ? 16 : -16, size: 11.5, col: c.ink, weight: 800 });
        }
      } else {
        g.arrow(O, f, { col: c.ink, w: 5, t: seg(t, 0, 0.5), head: 9 });
        if (t > 0.5) g.arrow(f, v, { col: c.muted, w: 2.5, dash: [5, 4], t: seg(t, 0.5, 1), nohead: true });
        if (t >= 1) {
          if (hasSide) g.rightAngle(f, P.scale(-sgn, du), P.unit(side), 0.3, { col: c.ink });
          g.text("sideways part", mix(f, v, 0.5), { dx: P.dot(side, [1, 0, 0]) >= 0 ? 38 : -38, size: 11, col: c.muted, weight: 700 });
        }
      }
    },
  });

  function dotSpec(id, mode, s, prompt, opts, why, ruleName, result) {
    var scene = Object.assign({ mode: mode }, s);
    if (result) scene.result = result;
    return { id: id, ref: "5.2", prompt: prompt, opts: opts, why: why, rule: ruleName, scene: scene };
  }
  function turn(deg) {
    return { k: "turn", a: (deg * PI) / 180 };
  }
  function dotFixed() {
    var specs = [];
    (function () {
      var u = [2, 3, 0], v = [4, -1, 0], d = P.dot(u, v);
      specs.push(dotSpec("dot-1", "shadow", { u: u, v: v },
        "u = (2, 3) and v = (4, \u22121). What is u \u00b7 v?",
        [opt(n2(d), null, true), opt(sh2([u[0] * v[0], u[1] * v[1], 0]), null), opt(n2(Math.abs(u[0] * v[0]) + Math.abs(u[1] * v[1])), null)],
        "Multiply matching components and add: 2\u00b74 + 3\u00b7(" + M + "1) = 8 " + M + " 3 = 5. The dot product is one number, so the pair (8, " + M + "3) is only the products before they are added. Dropping the sign of the second product gives 11, but 3\u00b7(" + M + "1) is " + M + "3.",
        "Dot product", "u \u00b7 v = " + n2(d)));
    })();
    (function () {
      var u = [2, 3, 0], v = [3, -2, 0], neg = P.scale(-1, u), swap = [3, 2, 0];
      specs.push(dotSpec("dot-2", "turn", { u: u, v: v },
        "u = (2, 3). Which arrow stands at a right angle to u?",
        [opt(sh2(v), gv(v), true), opt(sh2(neg), gv(neg)), opt(sh2(swap), gv(swap))],
        "Two arrows are perpendicular exactly when " + V("u") + " \u00b7 " + V("v") + " = 0. Here 2\u00b73 + 3\u00b7(" + M + "2) = 0. The opposite arrow (" + M + "2, " + M + "3) gives " + M + "13: it lies along u, pointing back. Swapping the components gives (3, 2), with dot product 12, so it leans towards u.",
        "Angle and right-angle test", "u \u00b7 v = " + n2(P.dot(u, v))));
    })();
    (function () {
      var u = [3, 4, 0], v = [2, 11, 0], f = P.proj(v, u), side = P.sub(v, f), long = P.scale(P.dot(v, u) / P.norm(u), u);
      specs.push(dotSpec("dot-3", "proj", { u: u, v: v },
        "u = (3, 4) and v = (2, 11). What is the shadow of v on the line along u, written proj\u1d64 v?",
        [opt(sh2(f), gv(f), true), opt(sh2(long), gv(long)), opt(sh2(side), gv(side))],
        "proj" + "<sub>" + V("u") + "</sub> " + V("v") + " = (" + V("v") + " \u00b7 " + V("u") + " \u00f7 \u2016" + V("u") + "\u2016" + sup(2) + ") " + V("u") + " = " + P.frac(50, 25) + " (3, 4) = (6, 8). Dividing by \u2016" + V("u") + "\u2016 = 5 instead of 25 gives 10" + V("u") + " = (30, 40), a shadow far too long. (" + M + "4, 3) is " + V("v") + " " + M + " (6, 8): the part of v at a right angle to u, which is what is left, not the shadow.",
        "Projection", "proj = " + sh2(f)));
    })();
    (function () {
      var u = [2, 1, 0], v = [1, 3, 0], th = P.angleDeg(u, v), sq = (Math.acos(P.dot(u, v) / (P.dot(u, u) * P.dot(v, v))) * 180) / PI, alone = (Math.atan2(v[1], v[0]) * 180) / PI;
      specs.push(dotSpec("dot-4", "angle", { u: u, v: v },
        "u = (2, 1) and v = (1, 3). How large is the angle at the origin between u and v?",
        [opt(P.deg(th), turn(th), true), opt(P.deg(sq), turn(sq)), opt(P.deg(alone), turn(alone))],
        V("u") + " \u00b7 " + V("v") + " = 2 + 3 = 5, \u2016" + V("u") + "\u2016 = \u221a5 and \u2016" + V("v") + "\u2016 = \u221a10, so cos \u03b8 = " + P.frac("5", "\u221a5 \u00b7 \u221a10") + " = " + P.frac("1", "\u221a2") + " and \u03b8 = 45\u00b0. Dividing by the squared lengths gives cos \u03b8 = " + P.frac(5, 50) + " = 0.1, which is 84.3\u00b0. 71.6\u00b0 is the angle of v alone, measured from the x-axis; the angle between the arrows is measured from u, which sits at 26.6\u00b0.",
        "Angle and right-angle test", "\u03b8 = " + P.deg(th)));
    })();
    return fixedList("dot", specs, [3, 1, 2, 3]);
  }
  function dotGenerate() {
    var kind = pick(["num", "perp", "proj", "angle"]), u, v, id = "gen-dot-" + kind;
    if (kind === "num") {
      u = [between(-5, 5), between(-5, 5), 0];
      v = [between(-5, 5), between(-5, 5), 0];
      var p1 = u[0] * v[0], p2 = u[1] * v[1], d = p1 + p2;
      if (!p1 || !p2 || (p1 > 0 === p2 > 0)) return null;
      return dotSpec(id, "shadow", { u: u, v: v },
        "u = " + sh2(u) + " and v = " + sh2(v) + ". What is u \u00b7 v?",
        [opt(n2(d), null, true), opt(sh2([p1, p2, 0]), null), opt(n2(Math.abs(p1) + Math.abs(p2)), null)],
        "Multiply matching components and add: " + n2(u[0]) + "\u00b7" + (v[0] < 0 ? "(" + n2(v[0]) + ")" : n2(v[0])) + " + " + (u[1] < 0 ? "(" + n2(u[1]) + ")" : n2(u[1])) + "\u00b7" + (v[1] < 0 ? "(" + n2(v[1]) + ")" : n2(v[1])) + " = " + n2(p1) + " + " + par(p2) + " = " + n2(d) + ". The pair " + sh2([p1, p2, 0]) + " is only the products before they are added, and " + n2(Math.abs(p1) + Math.abs(p2)) + " drops a minus sign.",
        "Dot product", "u \u00b7 v = " + n2(d));
    }
    if (kind === "perp") {
      u = [between(-4, 4), between(-4, 4), 0];
      if (!u[0] || !u[1]) return null;
      var good = pick([[u[1], -u[0], 0], [-u[1], u[0], 0]]), neg = P.scale(-1, u), swap = [u[1], u[0], 0];
      if (P.dot(neg, u) === 0 || P.dot(swap, u) === 0) return null;
      return dotSpec(id, "turn", { u: u, v: good },
        "u = " + sh2(u) + ". Which arrow stands at a right angle to u?",
        [opt(sh2(good), gv(good), true), opt(sh2(neg), gv(neg)), opt(sh2(swap), gv(swap))],
        "Two arrows are perpendicular exactly when " + V("u") + " \u00b7 " + V("v") + " = 0: here " + n2(u[0]) + "\u00b7" + (good[0] < 0 ? "(" + n2(good[0]) + ")" : n2(good[0])) + " + " + (u[1] < 0 ? "(" + n2(u[1]) + ")" : n2(u[1])) + "\u00b7" + (good[1] < 0 ? "(" + n2(good[1]) + ")" : n2(good[1])) + " = 0. " + sh2(neg) + " lies along u (dot product " + n2(P.dot(neg, u)) + "), and " + sh2(swap) + " has dot product " + n2(P.dot(swap, u)) + ", which is not 0.",
        "Angle and right-angle test", "u \u00b7 v = 0");
    }
    if (kind === "proj") {
      u = pick([[3, 4, 0], [4, 3, 0], [1, 2, 0], [2, 1, 0], [1, 1, 0], [2, 3, 0], [3, -4, 0], [-2, 1, 0]]);
      v = [between(-5, 5), between(-5, 5), 0];
      if (P.dot(u, v) === 0 || P.norm(P.perp(v, u)) < 0.5) return null;
      var f = P.proj(v, u), side = P.perp(v, u), long = P.scale(P.dot(v, u) / P.norm(u), u);
      if (biggest([long]) > 40) return null;
      return dotSpec(id, "proj", { u: u, v: v },
        "u = " + sh2(u) + " and v = " + sh2(v) + ". What is the shadow of v on the line along u, written proj\u1d64 v? (Two decimal places.)",
        [opt(sh2(f), gv(f), true), opt(sh2(long), gv(long)), opt(sh2(side), gv(side))],
        "proj" + "<sub>" + V("u") + "</sub> " + V("v") + " = (" + V("v") + " \u00b7 " + V("u") + " \u00f7 \u2016" + V("u") + "\u2016" + sup(2) + ") " + V("u") + " = " + P.frac(n2(P.dot(v, u)), n2(P.dot(u, u))) + " " + sh2(u) + " = " + sh2(f) + ". Dividing by \u2016" + V("u") + "\u2016 instead of \u2016" + V("u") + "\u2016" + sup(2) + " gives " + sh2(long) + ", too long. " + sh2(side) + " is " + V("v") + " minus the shadow: the sideways part.",
        "Projection", "proj = " + sh2(f));
    }
    u = [between(-5, 5), between(-5, 5), 0];
    v = [between(-5, 5), between(-5, 5), 0];
    if (!nonParallel(u, v) || P.dot(u, v) === 0) return null;
    var th = P.angleDeg(u, v), sq = (Math.acos(P.dot(u, v) / (P.dot(u, u) * P.dot(v, v))) * 180) / PI, sup2 = 180 - th, two = Math.round(th * 10) / 10, xs = [two, Math.round(sq * 10) / 10, Math.round(sup2 * 10) / 10];
    if (new Set(xs).size < 3) return null;
    return dotSpec(id, "angle", { u: u, v: v },
      "u = " + sh2(u) + " and v = " + sh2(v) + ". How large is the angle at the origin between u and v? (One decimal place.)",
      [opt(P.deg(th), turn(th), true), opt(P.deg(sq), turn(sq)), opt(P.deg(sup2), turn(sup2))],
      "cos \u03b8 = " + V("u") + " \u00b7 " + V("v") + " \u00f7 (\u2016" + V("u") + "\u2016 \u2016" + V("v") + "\u2016) = " + n2(P.dot(u, v)) + " \u00f7 (" + n2(P.norm(u)) + " \u00d7 " + n2(P.norm(v)) + ") = " + n2(P.dot(u, v) / (P.norm(u) * P.norm(v))) + ", so \u03b8 = " + P.deg(th) + ". " + P.deg(sq) + " comes from dividing by the squared lengths. " + P.deg(sup2) + " is the supplementary angle, measured with one arrow turned round.",
      "Angle and right-angle test", "\u03b8 = " + P.deg(th));
  }

  /* ================= 5.3 Cross product and area ================= */
  /* Scene: mode "area" (parallelogram, u × v), "tri" (half of it) or "order" (v × u: the right hand turns from v to u). */
  function crossOf(st) {
    return st.mode === "order" ? P.cross(st.v, st.u) : P.cross(st.u, st.v);
  }
  function drawScale(n) {
    return n > 4 ? 4 / n : 1;
  }
  function crossPts(s) {
    var n = crossOf(s), k = drawScale(P.norm(n));
    return [s.u, s.v, P.add(s.u, s.v), P.scale(k, n), P.scale(k, P.cross(s.u, s.v))];
  }
  var cross = bench({
    id: "cross",
    dim: 3,
    defaults: function () {
      return { mode: "area", u: [3, 0, 0], v: [1, 2, 0] };
    },
    ext: function (st) {
      if (st.challenge) return boxAround(crossPts(st), 3);
      return { x: [-4, 4], y: [-4, 4], z: [-5, 5] };
    },
    visible: function () {
      return ["u", "v"];
    },
    handles: [
      handle("u", "u", 3, function (st) { return "Arrow u ends at " + sh3(st.u) + "."; }, 3),
      handle("v", "v", 3, function (st) { return "Arrow v ends at " + sh3(st.v) + "."; }, 3),
    ],
    read: controls().read,
    sync: controls().sync,
    rows: function (st) {
      var n = crossOf(st), k = drawScale(P.norm(n)), first = st.mode === "order" ? "v \u00d7 u" : "u \u00d7 v";
      return [[first, sh3(n)], [st.mode === "tri" ? "Triangle area" : "Parallelogram area", n2(st.mode === "tri" ? P.areaTriangle(st.u, st.v) : P.areaParallelogram(st.u, st.v))], ["Arrow drawn at", k < 1 ? n2(k) + " of its length" : "full length"]];
    },
    draw: function (g, st) {
      var c = g.c, u = st.u, v = st.v, t = st.t, mode = st.mode, n = crossOf(st), k = drawScale(P.norm(n)),
        first = mode === "order" ? v : u, secondV = mode === "order" ? u : v, nameA = mode === "order" ? "v" : "u", nameB = mode === "order" ? "u" : "v",
        sweep = seg(t, 0, 0.5), thumb = seg(t, 0.5, 1);
      g.drop(u);
      g.drop(v);
      if (mode === "order") g.arrow(O, P.scale(k, P.cross(u, v)), { col: c.muted, w: 2, dash: [5, 4], alpha: 0.8 });
      // the shape on the two arrows grows by sliding the second along the first
      var slid = P.scale(sweep, first);
      if (mode === "tri") {
        g.poly([O, first, secondV], { fill: c.blue, alpha: 0.2 * Math.min(1, sweep * 2), stroke: c.blue, w: 1.5 });
        if (sweep > 0.4) g.poly([first, P.add(first, secondV), secondV], { fill: c.muted, alpha: 0.1, stroke: c.muted, dash: [4, 4], w: 1.5 });
      } else {
        g.poly([O, slid, P.add(slid, secondV), secondV], { fill: c.blue, alpha: 0.22, stroke: c.blue, w: 1.5 });
        g.arrow(slid, P.add(slid, secondV), { col: c.green, w: 1.5, dash: [4, 4], alpha: 0.8, nohead: true });
      }
      g.arrow(O, u, { col: c.blue, w: 3 });
      g.arrow(O, v, { col: c.green, w: 3 });
      g.tag("u", O, u, { col: c.blue });
      g.tag("v", O, v, { col: c.green });
      // the right hand curls from the first arrow to the second; the thumb is the result
      var th = (P.angleDeg(first, secondV) * PI) / 180;
      if (th > 0.05 && th < PI - 0.05) g.arc(first, secondV, 0.55, th * seg(t, 0.25, 0.65), { col: c.ink, w: 2.5 });
      if (thumb > 0 && P.norm(n) > 1e-9) {
        g.arrow(O, P.scale(k, n), { col: c.ink, w: 4.5, t: thumb, head: 11 });
        if (thumb >= 1) g.tag(mode === "order" ? "v \u00d7 u" : "u \u00d7 v", O, P.scale(k, n), { col: c.ink, gap: 16 });
      }
      if (P.norm(n) < 1e-9 && t >= 1) g.text("u \u00d7 v = 0: no area", P.scale(0.5, P.add(u, v)), { dy: -16, size: 12, col: c.ink, weight: 800 });
    },
  });

  function crossSpec(id, mode, s, prompt, opts, why, ruleName, result) {
    return { id: id, ref: "5.3", prompt: prompt, opts: opts, why: why, rule: ruleName, scene: Object.assign({ mode: mode, result: result || null }, s) };
  }
  function crossFixed() {
    var specs = [];
    (function () {
      var u = [3, 0, 0], v = [1, 2, 0], A = P.areaParallelogram(u, v), nosine = P.norm(u) * P.norm(v), dd = P.dot(u, v);
      specs.push(crossSpec("cross-1", "area", { u: u, v: v },
        "u = (3, 0, 0) and v = (1, 2, 0) lie on the floor. What is the area of the parallelogram they span?",
        [opt(n2(A), null, true), opt(n2(nosine), null), opt(n2(dd), null)],
        V("u") + " \u00d7 " + V("v") + " = (0\u00b70 " + M + " 0\u00b72, 0\u00b71 " + M + " 3\u00b70, 3\u00b72 " + M + " 0\u00b71) = (0, 0, 6), so the area is \u2016" + V("u") + " \u00d7 " + V("v") + "\u2016 = 6: base 3 times height 2. The product of lengths 3\u221a5 \u2248 6.71 forgets the factor sin \u03b8, which is what the slant takes away. 3 is the dot product, a different number.",
        "Meaning of the cross product", "area = " + n2(A)));
    })();
    (function () {
      var u = [0, 2, 0], v = [3, 0, 0], r = P.cross(v, u), up = P.cross(u, v), sum = P.add(u, v);
      specs.push(crossSpec("cross-2", "order", { u: u, v: v },
        "u = (0, 2, 0) and v = (3, 0, 0) lie on the floor. What is v \u00d7 u?",
        [opt(sh3(r) + ", up", gv(r), true), opt(sh3(up) + ", down", gv(up)), opt(sh3(sum) + ", along the floor", gv(sum))],
        V("u") + " \u00d7 " + V("v") + " = (0\u00b70 " + M + " 0\u00b70, 0\u00b73 " + M + " 0\u00b70, 0\u00b70 " + M + " 2\u00b73) = (0, 0, " + M + "6), and swapping the order flips every component, so " + V("v") + " \u00d7 " + V("u") + " = (0, 0, 6). Check with your right hand: curl the fingers from v (along the x-axis) towards u (along the y-axis) and the thumb points up. (0, 0, " + M + "6) is u \u00d7 v, the same length pointing down; (3, 2, 0) is u + v. A cross product is never in the plane of its two arrows; it stands at a right angle to both.",
        "Cross product rules", "v \u00d7 u = " + sh3(r)));
    })();
    (function () {
      var u = [2, 1, 0], v = [-4, -2, 0], nosine = P.norm(u) * P.norm(v), plus = Math.abs(u[0] * v[1] + u[1] * v[0]);
      specs.push(crossSpec("cross-3", "area", { u: u, v: v },
        "u = (2, 1, 0) and v = (\u22124, \u22122, 0). What is the length \u2016u \u00d7 v\u2016?",
        [opt("0", null, true), opt(n2(nosine), null), opt(n2(plus), null)],
        "The third component is " + V("u") + "<sub>1</sub>" + V("v") + "<sub>2</sub> " + M + " " + V("u") + "<sub>2</sub>" + V("v") + "<sub>1</sub> = 2\u00b7(" + M + "2) " + M + " 1\u00b7(" + M + "4) = " + M + "4 + 4 = 0, and the other two are 0, so the cross product is the zero arrow. Indeed " + V("v") + " = " + M + "2" + V("u") + ", and (k" + V("u") + ") \u00d7 " + V("u") + " = k(" + V("u") + " \u00d7 " + V("u") + ") = 0. 10 is \u2016u\u2016\u2016v\u2016, which ignores the sine; 8 comes from adding the two products instead of subtracting.",
        "Cross product rules", "area = 0"));
    })();
    (function () {
      var u = [2, 0, 0], v = [1, 3, 0], tri = P.areaTriangle(u, v), par = P.areaParallelogram(u, v), nosine = P.norm(u) * P.norm(v) / 2;
      specs.push(crossSpec("cross-4", "tri", { u: u, v: v },
        "u = (2, 0, 0) and v = (1, 3, 0). What is the area of the triangle with these two sides?",
        [opt(n2(tri), null, true), opt(n2(par), null), opt(n2(nosine), null)],
        V("u") + " \u00d7 " + V("v") + " = (0, 0, 6), so the parallelogram has area 6 and the triangle with the same two sides is half of it: 3. 6 forgets the half. 3.16 is \u00bd\u2016u\u2016\u2016v\u2016 = \u221a10, which forgets the sine.",
        "Meaning of the cross product", "triangle = " + n2(tri)));
    })();
    return fixedList("cross", specs, [2, 3, 1, 2]);
  }
  function crossGenerate() {
    var kind = pick(["area", "comp", "order", "tri"]), u, v, id = "gen-cross-" + kind;
    if (kind === "comp") {
      u = [between(-2, 3), between(-2, 3), between(-2, 3)];
      v = [between(-2, 3), between(-2, 3), between(-2, 3)];
      var n = P.cross(u, v), classic = [n[0], -n[1], n[2]], rev = P.scale(-1, n);
      if (P.norm(n) < 1 || P.norm(n) > 8 || n[1] === 0 || same(classic, rev)) return null;
      return crossSpec(id, "area", { u: u, v: v },
        "u = " + sh3(u) + " and v = " + sh3(v) + ". What is u \u00d7 v?",
        [opt(sh3(n), gv(n), true), opt(sh3(classic), gv(classic)), opt(sh3(rev), gv(rev))],
        "Each component leaves out one index and uses the other two, in the cycle 2 and 3, 3 and 1, 1 and 2: (" + n2(u[1]) + "\u00b7" + par(v[2]) + " " + M + " " + par(u[2]) + "\u00b7" + par(v[1]) + ", " + n2(u[2]) + "\u00b7" + par(v[0]) + " " + M + " " + par(u[0]) + "\u00b7" + par(v[2]) + ", " + n2(u[0]) + "\u00b7" + par(v[1]) + " " + M + " " + par(u[1]) + "\u00b7" + par(v[0]) + ") = " + sh3(n) + ". " + sh3(classic) + " keeps the middle component as u\u2081v\u2083 " + M + " u\u2083v\u2081, the wrong way round; " + sh3(rev) + " is v \u00d7 u.",
        "Cross product by components", "u \u00d7 v = " + sh3(n));
    }
    u = [between(-3, 3), between(-3, 3), 0];
    v = [between(-3, 3), between(-3, 3), 0];
    var cz = u[0] * v[1] - u[1] * v[0];
    if (!cz || P.dot(u, v) === 0) return null;
    if (kind === "area") {
      var A = Math.abs(cz), nosine = P.norm(u) * P.norm(v), dd = Math.abs(P.dot(u, v));
      if (new Set([n2(A), n2(nosine), n2(dd)]).size < 3) return null;
      return crossSpec(id, "area", { u: u, v: v },
        "u = " + sh3(u) + " and v = " + sh3(v) + " lie on the floor. What is the area of the parallelogram they span?",
        [opt(n2(A), null, true), opt(n2(nosine), null), opt(n2(dd), null)],
        "The only non-zero component of " + V("u") + " \u00d7 " + V("v") + " is the third: " + par(u[0]) + "\u00b7" + par(v[1]) + " " + M + " " + par(u[1]) + "\u00b7" + par(v[0]) + " = " + n2(cz) + ", so the area is " + n2(A) + ". " + n2(nosine) + " is \u2016u\u2016\u2016v\u2016, which forgets sin \u03b8; " + n2(dd) + " is the size of the dot product, a different number.",
        "Meaning of the cross product", "area = " + n2(A));
    }
    if (kind === "tri") {
      var tri = Math.abs(cz) / 2, par2 = Math.abs(cz), ns = P.norm(u) * P.norm(v) / 2;
      if (new Set([n2(tri), n2(par2), n2(ns)]).size < 3) return null;
      return crossSpec(id, "tri", { u: u, v: v },
        "u = " + sh3(u) + " and v = " + sh3(v) + ". What is the area of the triangle with these two sides?",
        [opt(n2(tri), null, true), opt(n2(par2), null), opt(n2(ns), null)],
        "\u2016" + V("u") + " \u00d7 " + V("v") + "\u2016 = " + n2(par2) + " is the parallelogram; the triangle is half of it: " + n2(tri) + ". " + n2(par2) + " forgets the half; " + n2(ns) + " is \u00bd\u2016u\u2016\u2016v\u2016, which forgets the sine.",
        "Meaning of the cross product", "triangle = " + n2(tri));
    }
    var vu = P.cross(v, u), uv = P.cross(u, v), sm = P.add(u, v);
    return crossSpec(id, "order", { u: u, v: v },
      "u = " + sh3(u) + " and v = " + sh3(v) + " lie on the floor. What is v \u00d7 u?",
      [opt(sh3(vu) + (vu[2] > 0 ? ", up" : ", down"), gv(vu), true), opt(sh3(uv) + (uv[2] > 0 ? ", up" : ", down"), gv(uv)), opt(sh3(sm) + ", along the floor", gv(sm))],
      V("u") + " \u00d7 " + V("v") + " = " + sh3(uv) + ", and swapping the order flips every component: " + V("v") + " \u00d7 " + V("u") + " = " + sh3(vu) + ". " + sh3(sm) + " is u + v, an arrow in the floor; a cross product stands at a right angle to the floor.",
      "Cross product rules", "v \u00d7 u = " + sh3(vu));
  }
  function par(x) {
    return x < 0 ? "(" + n2(x) + ")" : n2(x);
  }

  /* ================= 5.4 Lines in space ================= */
  /* Scene: p, d, and t (point), or q (two points: p and q = p + d), or s with t (on) or s alone (dist). */
  function linePts(s) {
    var pts = [s.p, P.add(s.p, s.d)];
    if (s.mode === "point" || s.mode === "two") pts.push(P.lineAt(s.p, s.d, s.t));
    if (s.mode === "on") pts.push(s.s, P.lineAt(s.p, s.d, s.t));
    if (s.mode === "dist") pts.push(s.s, P.footOnLine(s.p, s.d, s.s));
    return pts;
  }
  var line = bench({
    id: "line",
    dim: 3,
    defaults: function () {
      return { mode: "point", p: [1, 0, 1], d: [2, 1, 1], s: [3, 2, 2], q: [3, 1, 2], tsl: 1.5, t: 1 };
    },
    ext: function (st) {
      if (st.challenge) return boxAround(linePts(st), 3);
      return { x: [-4, 4], y: [-4, 4], z: [-4, 5] };
    },
    visible: function (st) {
      if (st.mode === "two") return ["p", "q"];
      return st.mode === "point" ? ["p", "tip"] : ["p", "tip", "s"];
    },
    handles: [
      handle("p", "p", 3, function (st) { return "Point P is at " + sh3(st.p) + "."; }, 4),
      {
        name: "tip",
        get: function (st) { return P.add(st.p, st.d); },
        set: function (st, q) {
          var tip = [clamp(Math.round(q[0]), -4, 4), clamp(Math.round(q[1]), -4, 4), clamp(Math.round(q[2]), -3, 5)], d = P.sub(tip, st.p);
          if (!same(d, O)) st.d = d;
        },
        label: function (st) { return "Tip of the direction arrow d, at " + sh3(P.add(st.p, st.d)) + " (d = " + sh3(st.d) + ")."; },
      },
      {
        name: "q",
        get: function (st) { return P.add(st.p, st.d); },
        set: function (st, q) {
          var tip = [clamp(Math.round(q[0]), -4, 4), clamp(Math.round(q[1]), -4, 4), clamp(Math.round(q[2]), -3, 5)], d = P.sub(tip, st.p);
          if (!same(d, O)) st.d = d;
        },
        label: function (st) { return "Point Q is at " + sh3(P.add(st.p, st.d)) + "."; },
      },
      handle("s", "s", 4, function (st) { return "Point S is at " + sh3(st.s) + "."; }, 4),
    ],
    read: controls().read,
    sync: controls().sync,
    rows: function (st) {
      var p = st.p, d = st.d;
      if (st.mode === "on") {
        var tt = P.lineParam(p, d, st.s);
        return [["Line", "r(t) = " + sh3(p) + " + t" + sh3(d)], ["S = " + sh3(st.s), tt === null ? "not on the line" : "on the line at t = " + n2(tt)], ["Distance from S", n2(P.distPointLine(p, d, st.s))]];
      }
      if (st.mode === "dist") {
        var foot = P.footOnLine(p, d, st.s);
        return [["Foot of the perpendicular", sh3(foot)], ["Distance \u2016(S \u2212 P) \u00d7 d\u2016 \u00f7 \u2016d\u2016".replace("\u2212", M), n2(P.distPointLine(p, d, st.s))], ["Shadow length of S \u2212 P on d", n2(Math.abs(P.dot(P.sub(st.s, p), d)) / P.norm(d))]];
      }
      return [["Direction d", sh3(d)], ["r(t) at t = " + n2(st.tsl), sh3(P.lineAt(p, d, st.tsl))], [st.mode === "two" ? "Q = P + d" : "P + d (t = 1)", sh3(P.add(p, d))]];
    },
    draw: function (g, st, e) {
      var c = g.c, p = st.p, d = st.d, t = st.t, mode = st.mode, tt = st.challenge ? st.tpar : st.tsl;
      if (mode === "on" && !st.challenge) tt = matchT(p, d, st.s);
      g.drop(p);
      var span = clipLine(p, d, e);
      if (isFinite(span[0]) && span[1] - span[0] > 1e-6) g.line(P.lineAt(p, d, span[0]), P.lineAt(p, d, span[1]), { col: c.muted, w: 2, alpha: 0.9 });
      // numbered marks along the line: each integer t is one more step of d
      for (var k = Math.ceil(span[0]); k <= Math.floor(span[1]); k++) {
        if (k < -3 || k > 6) continue;
        var q = P.lineAt(p, d, k);
        g.dot(q, { r: 2.6, col: c.muted });
        if (k === 0 || k === 1 || k === -1) g.text("t = " + String(k).replace("-", M), q, { dy: 15, dx: 4, size: 10, col: c.muted, weight: 600 });
      }
      g.dot(p, { r: 5, col: c.blue });
      g.text(mode === "two" ? "P" : "p", p, { dx: -13, dy: -9, size: 13, col: c.blue, weight: 800 });
      g.arrow(p, P.add(p, d), { col: c.blue, w: 3.5 });
      g.tag(mode === "two" ? "Q" : "d", p, P.add(p, d), { col: c.blue });
      if (mode === "point" || mode === "two") {
        var run = seg(t, 0, 1), here = P.scale(tt * run, d), X = P.add(p, here);
        g.arrow(p, X, { col: c.green, w: 3, dash: [6, 4], nohead: true });
        g.drop(X);
        g.dot(X, { r: 6.5, col: c.ink });
        g.text(t >= 1 ? "t = " + n2(tt) + ": " + sh3(P.lineAt(p, d, tt)) : "t = " + n2(tt * run), X, { dy: -16, size: 12, col: c.ink, weight: 800 });
      } else if (mode === "on") {
        var s = st.s, go = seg(t, 0, 0.6), gap = seg(t, 0.6, 1), X2 = P.lineAt(p, d, tt * go);
        g.drop(s);
        g.dot(s, { r: 7, hollow: true, col: c.ink });
        g.text("S", s, { dx: 12, dy: -9, size: 13, col: c.ink, weight: 800 });
        g.arrow(p, X2, { col: c.green, w: 3, dash: [6, 4], nohead: true });
        g.dot(X2, { r: 6, col: c.ink });
        var landing = P.lineAt(p, d, tt);
        if (gap > 0) {
          g.arrow(landing, mix(landing, s, gap), { col: c.ink, w: 3, nohead: true });
          if (gap >= 1) g.text(P.norm(P.sub(s, landing)) < 1e-9 ? "S is on the line" : "misses S by " + n2(P.norm(P.sub(s, landing))), mix(landing, s, 0.5), { dx: 36, dy: 4, size: 12, col: c.ink, weight: 800 });
        }
      } else {
        var s2 = st.s, f = P.footOnLine(p, d, s2), a1 = seg(t, 0, 0.5), a2 = seg(t, 0.5, 1);
        g.drop(s2);
        g.dot(s2, { r: 7, hollow: true, col: c.ink });
        g.text("S", s2, { dx: 12, dy: -9, size: 13, col: c.ink, weight: 800 });
        g.arrow(p, mix(p, f, a1), { col: c.green, w: 4, nohead: true });
        if (a1 >= 1) g.dot(f, { r: 5, col: c.green });
        g.arrow(p, mix(p, s2, a1), { col: c.muted, w: 1.5, dash: [3, 4], nohead: true });
        if (a2 > 0) g.arrow(f, mix(f, s2, a2), { col: c.ink, w: 4, nohead: true });
        if (a2 >= 1) {
          var dd = P.unit(d), pd = P.unit(P.sub(s2, f));
          if (dd && pd) g.rightAngle(f, P.scale(P.dot(P.sub(p, f), d) >= 0 ? 1 : -1, dd), pd, 0.3, { col: c.ink });
          g.text("distance " + n2(P.distPointLine(p, d, s2)), mix(f, s2, 0.5), { dx: 40, size: 12, col: c.ink, weight: 800 });
          g.text("shadow " + n2(P.norm(P.sub(f, p))), mix(p, f, 0.5), { dy: 16, size: 11.5, col: c.green, weight: 800 });
        }
      }
    },
  });

  // the t that the biggest component of d asks for, so the walk along the line has somewhere to go
  function matchT(p, d, s) {
    var k = 0;
    for (var i = 1; i < 3; i++) if (Math.abs(d[i]) > Math.abs(d[k])) k = i;
    return (s[k] - p[k]) / d[k];
  }
  function lineSpec(id, mode, s, prompt, opts, why, ruleName, result) {
    return { id: id, ref: "5.4", prompt: prompt, opts: opts, why: why, rule: ruleName, scene: Object.assign({ mode: mode, result: result || null }, s) };
  }
  function lineFixed() {
    var specs = [];
    (function () {
      var p = [1, 0, 2], d = [2, -1, 1], r = P.lineAt(p, d, 2), noP = P.scale(2, d), noT = P.add(p, d);
      specs.push(lineSpec("line-1", "point", { p: p, d: d, tpar: 2 },
        "A line has r(t) = p + t d with p = (1, 0, 2) and d = (2, \u22121, 1). Where is the point at t = 2?",
        [opt(sh3(r), gp(r), true), opt(sh3(noP), gp(noP)), opt(sh3(noT), gp(noT))],
        "r(2) = " + V("p") + " + 2" + V("d") + " = (1 + 4, 0 " + M + " 2, 2 + 2) = (5, " + M + "2, 4). (4, " + M + "2, 2) is 2" + V("d") + " alone: the starting point p is forgotten. (3, " + M + "1, 3) is p + d, the point at t = 1.",
        "Line through a point", "r(2) = " + sh3(r)));
    })();
    (function () {
      var pp = [2, 1, 0], q = [4, 0, 3], d = P.sub(q, pp), r = P.lineAt(pp, d, 2), qa = P.add(pp, P.scale(2, q)), back = P.add(pp, P.scale(2, P.sub(pp, q)));
      specs.push(lineSpec("line-2", "two", { p: pp, d: d, tpar: 2 },
        "A line passes through P = (2, 1, 0) and Q = (4, 0, 3), written so that t = 0 is P and t = 1 is Q. Where is the point at t = 2?",
        [opt(sh3(r), gp(r), true), opt(sh3(qa), gp(qa)), opt(sh3(back), gp(back))],
        "The direction is end minus start: " + V("d") + " = " + V("Q") + " " + M + " " + V("P") + " = (2, " + M + "1, 3). Then r(2) = " + V("P") + " + 2" + V("d") + " = (6, " + M + "1, 6). Using Q itself as the direction gives (10, 1, 6); subtracting the other way, P " + M + " Q, runs the line backwards and gives (" + M + "2, 3, " + M + "6).",
        "Line through two points", "r(2) = " + sh3(r)));
    })();
    (function () {
      var p = [2, 1, 0], d = [1, 2, -1], s = [5, 7, -2], tt = P.lineParam(p, d, s);
      specs.push(lineSpec("line-3", "on", { p: p, d: d, s: s, tpar: 3 },
        "A line has r(t) = (2, 1, 0) + t(1, 2, \u22121). Is the point S = (5, 7, \u22122) on it?",
        [opt("No: no single t fits all three coordinates", null, tt === null), opt("Yes: two coordinates agree at t = 3", null, false), opt("Not enough information: a line needs two points to test against", null, false)],
        "Set (5, 7, " + M + "2) = (2 + t, 1 + 2t, " + M + "t). The first two give t = 3, but the third needs t = 2. One value of t has to serve all three coordinates, so S is not on the line: at t = 3 the line is at (5, 7, " + M + "3), one unit below S. Two matching coordinates are not enough; and the line itself already fixes every point, so no second point is needed.",
        "Line through a point", "S misses the line"));
    })();
    (function () {
      var pp = [0, 1, 0], d = [2, 1, 2], s = [6, 1, 3], dist = P.distPointLine(pp, d, s), shadow = Math.abs(P.dot(P.sub(s, pp), d)) / P.norm(d), toP = P.norm(P.sub(s, pp));
      specs.push(lineSpec("line-4", "dist", { p: pp, d: d, s: s },
        "A line passes through P = (0, 1, 0) with direction d = (2, 1, 2). How far is S = (6, 1, 3) from the line?",
        [opt(n2(dist), null, true), opt(n2(shadow), null), opt(n2(toP), null)],
        V("S") + " " + M + " " + V("P") + " = (6, 0, 3). Its shadow on " + V("d") + " is " + P.frac(18, 9) + " (2, 1, 2) = (4, 2, 4), of length 6. What is left, (6, 0, 3) " + M + " (4, 2, 4) = (2, " + M + "2, " + M + "1), is at a right angle to d and has length 3: that is the distance. Cross-product check: \u2016(6, 0, 3) \u00d7 d\u2016 \u00f7 \u2016d\u2016 = 9 \u00f7 3 = 3. 6 is only the shadow along the line; 6.71 = \u221a45 is the distance from S to the point P, not to the line.",
        "Distance from a point to a line", "distance = " + n2(dist)));
    })();
    return fixedList("line", specs, [1, 2, 3, 2]);
  }
  // (d, w) pairs with w at a right angle to d and both of whole length, for distances that come out exact
  var PERP = [[[2, 1, 2], [2, -2, -1]], [[1, 2, 2], [2, 1, -2]], [[2, 2, 1], [1, -2, 2]], [[3, 4, 0], [-4, 3, 0]], [[3, 4, 0], [0, 0, 5]], [[0, 3, 4], [5, 0, 0]]];
  // the same signed permutation of the axes on both arrows keeps them at a right angle and keeps their lengths
  function rotated(pair) {
    var pm = shuffle([0, 1, 2]), sg = [pick([1, -1]), pick([1, -1]), pick([1, -1])];
    return pair.map(function (v) { return [sg[0] * v[pm[0]], sg[1] * v[pm[1]], sg[2] * v[pm[2]]]; });
  }
  function lineGenerate() {
    var kind = pick(["point", "two", "on", "dist"]), id = "gen-line-" + kind, p, d;
    p = [between(-2, 3), between(-2, 3), between(-2, 3)];
    if (kind === "point") {
      d = [between(-2, 2), between(-2, 2), between(-2, 2)];
      if (same(d, O)) return null;
      var tt = pick([-2, -1, 2, 3]), r = P.lineAt(p, d, tt), noP = P.scale(tt, d), noT = P.add(p, d);
      if (biggest([r]) > 9) return null;
      return lineSpec(id, "point", { p: p, d: d, tpar: tt },
        "A line has r(t) = p + t d with p = " + sh3(p) + " and d = " + sh3(d) + ". Where is the point at t = " + n2(tt) + "?",
        [opt(sh3(r), gp(r), true), opt(sh3(noP), gp(noP)), opt(sh3(noT), gp(noT))],
        "r(" + n2(tt) + ") = " + V("p") + " + " + par(tt) + V("d") + " = " + sh3(p) + " + " + sh3(noP) + " = " + sh3(r) + ". " + sh3(noP) + " is " + par(tt) + V("d") + " alone: the start p is forgotten. " + sh3(noT) + " is p + d, the point at t = 1.",
        "Line through a point", "r(" + n2(tt) + ") = " + sh3(r));
    }
    if (kind === "two") {
      var q = [between(-2, 3), between(-2, 3), between(-2, 3)];
      if (same(p, q)) return null;
      var dd = P.sub(q, p), t2 = pick([2, 3, -1]), r2 = P.lineAt(p, dd, t2), qa = P.add(p, P.scale(t2, q)), back = P.add(p, P.scale(t2, P.sub(p, q)));
      if (biggest([r2]) > 9) return null;
      return lineSpec(id, "two", { p: p, d: dd, tpar: t2 },
        "A line passes through P = " + sh3(p) + " and Q = " + sh3(q) + ", written so that t = 0 is P and t = 1 is Q. Where is the point at t = " + n2(t2) + "?",
        [opt(sh3(r2), gp(r2), true), opt(sh3(qa), gp(qa)), opt(sh3(back), gp(back))],
        "The direction is end minus start: " + V("d") + " = " + V("Q") + " " + M + " " + V("P") + " = " + sh3(dd) + ". Then r(" + n2(t2) + ") = " + V("P") + " + " + par(t2) + V("d") + " = " + sh3(r2) + ". Using Q itself as the direction gives " + sh3(qa) + "; subtracting the other way, P " + M + " Q, runs the line backwards and gives " + sh3(back) + ".",
        "Line through two points", "r(" + n2(t2) + ") = " + sh3(r2));
    }
    if (kind === "on") {
      d = [between(-2, 2), between(-2, 2), between(-2, 2)];
      if (same(d, O) || d[2] === 0 || d[0] === 0 || d[1] === 0) return null;
      var k = pick([-2, 2, 3]), onLine = pick([true, false]), s = P.lineAt(p, d, k), landing = s;
      if (!onLine) s = [s[0], s[1], s[2] + pick([-1, 1])];
      var tOk = P.lineParam(p, d, s);
      if (onLine !== (tOk !== null)) return null;
      var shown = "r(t) = " + sh3(p) + " + t" + sh3(d);
      if (onLine) {
        return lineSpec(id, "on", { p: p, d: d, s: s, tpar: k },
          "A line has " + shown + ". Is the point S = " + sh3(s) + " on it?",
          [opt("Yes: t = " + n2(k) + " fits all three coordinates", null, true), opt("No: it is neither p nor p + d", null), opt("No: it is not a multiple of d", null)],
          "Set S equal to r(t) coordinate by coordinate: " + n2(p[0]) + " + t\u00b7" + par(d[0]) + " = " + n2(s[0]) + " gives t = " + n2(k) + ", and the other two coordinates give the same t. So S is on the line (at t = " + n2(k) + "). The line holds every t, not only p (t = 0) and p + d (t = 1), and its points are p plus a multiple of d, not a multiple of d alone.",
          "Line through a point", "S is on the line");
      }
      return lineSpec(id, "on", { p: p, d: d, s: s, tpar: k },
        "A line has " + shown + ". Is the point S = " + sh3(s) + " on it?",
        [opt("No: no single t fits all three coordinates", null, true), opt("Yes: two coordinates agree at t = " + n2(k), null), opt("Not enough information: a line needs two points to test against", null)],
        "The first two coordinates both give t = " + n2(k) + ", but the third needs t = " + n2((s[2] - p[2]) / d[2]) + ". One value of t has to serve all three coordinates. At t = " + n2(k) + " the line is at " + sh3(landing) + ", one unit from S.",
        "Line through a point", "S misses the line");
    }
    var pair = rotated(pick(PERP)), kk = pick([-3, -2, 2, 3]), w = pair[1];
    d = pair[0];
    s = P.add(P.add(p, w), P.scale(kk, d));
    var dist = P.norm(w), shadow = Math.abs(kk) * P.norm(d), toP = P.norm(P.sub(s, p));
    if (biggest([s]) > 9 || new Set([n2(dist), n2(shadow), n2(toP)]).size < 3) return null;
    return lineSpec(id, "dist", { p: p, d: d, s: s },
      "A line passes through P = " + sh3(p) + " with direction d = " + sh3(d) + ". How far is S = " + sh3(s) + " from the line?",
      [opt(n2(dist), null, true), opt(n2(shadow), null), opt(n2(toP), null)],
      "S " + M + " P = " + sh3(P.sub(s, p)) + ". Its shadow on " + V("d") + " is " + P.frac(n2(P.dot(P.sub(s, p), d)), n2(P.dot(d, d))) + " " + sh3(d) + " = " + sh3(P.proj(P.sub(s, p), d)) + ", of length " + n2(shadow) + ". What is left, " + sh3(P.perp(P.sub(s, p), d)) + ", is at a right angle to d and has length " + n2(dist) + ": that is the distance. " + n2(shadow) + " is only the shadow along the line; " + n2(toP) + " is the distance from S to the point P, not to the line.",
      "Distance from a point to a line", "distance = " + n2(dist));
  }
  /* ================= 5.6 Span and independence ================= */
  /* Scene: mode "reach" (a, b, target T; one line when a and b are parallel), "combine" (c1 a + c2 b) or "box" (u, v, w in space). */
  function spanPts(s) {
    if (s.mode === "box") return [s.u, s.v, s.w, P.add(s.u, s.v)];
    var pts = [s.a, s.b];
    if (s.mode === "reach") pts.push(s.T);
    else pts.push(P.add(P.scale(s.c1, s.a), P.scale(s.c2, s.b)), P.scale(s.c1, s.a));
    return pts;
  }
  var span = bench({
    id: "span",
    dim: function (st) {
      return st.mode === "box" ? 3 : 2;
    },
    defaults: function () {
      return { mode: "combine", a: [2, 1, 0], b: [-1, 2, 0], T: [3, 4, 0], c1: 1, c2: 1, u: [1, 0, 0], v: [0, 2, 0], w: [1, 1, 2] };
    },
    ext: function (st) {
      if (st.mode === "box") return st.challenge ? boxAround(spanPts(st), 3) : { x: [-4, 4], y: [-4, 4], z: [-4, 5] };
      return st.challenge ? square(Math.max(5, Math.ceil(biggest(spanPts(st))) + 1)) : square(10);
    },
    visible: function (st) {
      return st.mode === "box" ? ["u", "v", "w"] : st.mode === "reach" ? ["a", "b", "T"] : ["a", "b"];
    },
    handles: [
      handle("a", "a", 3, function (st) { return "Arrow a ends at " + sh2(st.a) + "."; }),
      handle("b", "b", 3, function (st) { return "Arrow b ends at " + sh2(st.b) + "."; }),
      handle("T", "T", 9, function (st) { return "Target T is at " + sh2(st.T) + "."; }),
      handle("u", "u", 3, function (st) { return "Arrow u ends at " + sh3(st.u) + "."; }, 3),
      handle("v", "v", 3, function (st) { return "Arrow v ends at " + sh3(st.v) + "."; }, 3),
      handle("w", "w", 3, function (st) { return "Arrow w ends at " + sh3(st.w) + "."; }, 3),
    ],
    read: controls().read,
    sync: controls().sync,
    rows: function (st) {
      if (st.mode === "box") {
        var bx = P.box(st.u, st.v, st.w);
        return [["Box product u \u00b7 (v \u00d7 w)", n2(bx)], ["The three arrows are", bx === 0 ? "dependent: the box is flat" : "independent: the box has volume"], ["u \u00d7 v", sh3(P.cross(st.u, st.v))]];
      }
      if (st.mode === "combine") return [["c\u2081a + c\u2082b", sh2(P.add(P.scale(st.c1, st.a), P.scale(st.c2, st.b)))], ["a and b", P.det2(st.a, st.b) === 0 ? "on one line: they reach only a line" : "independent: they reach the plane"], ["Determinant of a, b", n2(P.det2(st.a, st.b))]];
      var c = P.reach2(st.a, st.b, st.T);
      return [["T = " + sh2(st.T), c ? "reachable: c\u2081 = " + n2(c[0]) + ", c\u2082 = " + n2(c[1]) : "not in the span"], ["a and b", P.det2(st.a, st.b) === 0 ? "on one line" : "independent"], ["Determinant of a, b", n2(P.det2(st.a, st.b))]];
    },
    draw: function (g, st, e) {
      var c = g.c, t = st.t, mode = st.mode;
      if (mode === "box") {
        var u = st.u, v = st.v, w = st.w, bx = P.box(u, v, w), flat = Math.abs(bx) < 1e-9;
        [u, v, w].forEach(function (x) { g.drop(x); });
        var f1 = seg(t, 0, 0.4), f2 = seg(t, 0.4, 0.75), f3 = seg(t, 0.75, 1);
        g.poly([O, P.scale(f1, u), P.add(P.scale(f1, u), P.scale(f1, v)), P.scale(f1, v)], { fill: c.blue, alpha: 0.2, stroke: c.blue, w: 1.5 });
        // the rest of the box: the three edges that rise from u, v and u + v
        if (f2 > 0) {
          var uw = P.add(u, w), vw = P.add(v, w), uv = P.add(u, v), all = P.add(uv, w), q = function (a, b) { return mix(a, b, f2); };
          g.line(u, q(u, uw), { col: c.muted, w: 1.5 });
          g.line(v, q(v, vw), { col: c.muted, w: 1.5 });
          g.line(uv, q(uv, all), { col: c.muted, w: 1.5 });
          g.line(w, q(w, uw), { col: c.muted, w: 1.2, dash: [4, 4] });
          g.line(w, q(w, vw), { col: c.muted, w: 1.2, dash: [4, 4] });
          g.line(uw, q(uw, all), { col: c.muted, w: 1.2, dash: [4, 4] });
          g.line(vw, q(vw, all), { col: c.muted, w: 1.2, dash: [4, 4] });
          if (f2 >= 1) g.poly([w, uw, all, vw], { fill: c.act, alpha: 0.12, stroke: c.muted, w: 1.2 });
        }
        g.arrow(O, u, { col: c.blue, w: 3 });
        g.arrow(O, v, { col: c.green, w: 3 });
        g.arrow(O, w, { col: c.ink, w: 3 });
        g.tag("u", O, u, { col: c.blue });
        g.tag("v", O, v, { col: c.green });
        g.tag("w", O, w, { col: c.ink });
        if (f3 > 0) g.caption(flat ? "box product 0: the box is flat" : "box product " + n2(bx) + ": the box has volume", { col: c.ink });
        return;
      }
      var a = st.a, b = st.b, flatPair = Math.abs(P.det2(a, b)) < 1e-9;
      // the skew grid of whole-number multiples of a and b, drawn faint behind everything
      if (!flatPair) {
        var big = e.x[1] * 3;
        for (var k = -6; k <= 6; k++) {
          g.line(P.add(P.scale(k, a), P.scale(-big, b)), P.add(P.scale(k, a), P.scale(big, b)), { col: c.line, w: 1, alpha: 0.9 });
          g.line(P.add(P.scale(k, b), P.scale(-big, a)), P.add(P.scale(k, b), P.scale(big, a)), { col: c.line, w: 1, alpha: 0.9 });
        }
      }
      if (mode === "combine") {
        var ca = P.scale(st.c1, a), cb = P.scale(st.c2, b), tipc = P.add(ca, cb);
        g.arrow(O, a, { col: c.blue, w: 1.5, dash: [4, 4], alpha: 0.6 });
        g.arrow(O, b, { col: c.green, w: 1.5, dash: [4, 4], alpha: 0.6 });
        g.arrow(O, ca, { col: c.blue, w: 3.5 });
        g.arrow(ca, tipc, { col: c.green, w: 3.5 });
        g.arrow(O, tipc, { col: c.ink, w: 4 });
        g.tag("a", O, a, { col: c.blue });
        g.tag("b", O, b, { col: c.green });
        g.dot(tipc, { r: 6, col: c.ink });
        return;
      }
      var T = st.T, co = P.reach2(a, b, T);
      g.arrow(O, a, { col: c.blue, w: 3 });
      g.arrow(O, b, { col: c.green, w: 3 });
      g.tag("a", O, a, { col: c.blue });
      g.tag("b", O, b, { col: c.green });
      g.dot(T, { r: 8, hollow: true, col: c.ink });
      g.text("T", T, { dx: 13, dy: -9, size: 13, col: c.ink, weight: 800 });
      if (!flatPair) {
        var s1 = seg(t, 0, 0.5), s2 = seg(t, 0.5, 1), ca2 = P.scale(co[0] * s1, a), cb2 = P.scale(co[1] * s2, b);
        g.arrow(O, ca2, { col: c.blue, w: 4.5, head: 10 });
        if (s2 > 0) g.arrow(ca2, P.add(ca2, cb2), { col: c.green, w: 4.5, head: 10 });
        if (s1 > 0.3) g.text("c\u2081 = " + n2(co[0] * s1), ca2, { dy: ca2[1] >= 0 ? 18 : -18, dx: 0, size: 11.5, col: c.blue, weight: 800 });
        if (t >= 1) g.text("c\u2082 = " + n2(co[1]), P.add(P.scale(co[0], a), P.scale(0.5 * co[1], b)), { dx: 28, dy: 10, size: 11.5, col: c.green, weight: 800 });
        return;
      }
      // a and b on one line: the span is that line, and T is on it or off it
      var dir = norm0(a) ? a : b, lineDir = P.unit(dir), reach = e.x[1] * 1.6, grow = seg(t, 0, 0.6), miss = seg(t, 0.6, 1);
      if (!lineDir) return;
      g.line(P.scale(-reach * grow, lineDir), P.scale(reach * grow, lineDir), { col: c.ink, w: 4, alpha: 0.5 });
      if (t > 0.3) g.text("the span: one line", P.scale(reach * 0.55, lineDir), { dy: -16, dx: 0, size: 11.5, col: c.ink, weight: 800 });
      if (!co && miss > 0) {
        var foot = P.footOnLine(O, lineDir, T);
        g.arrow(foot, mix(foot, T, miss), { col: c.ink, w: 2.5, dash: [5, 4], nohead: true });
        if (miss >= 1) g.text("T is off the line", mix(foot, T, 0.5), { dx: 44, size: 12, col: c.ink, weight: 800 });
      } else if (co && t >= 1) g.text("T is on the line", T, { dy: 20, size: 12, col: c.ink, weight: 800 });
    },
  });
  function norm0(v) {
    return P.norm(v) > 1e-9;
  }

  function spanSpec(id, mode, s, prompt, opts, why, ruleName, result) {
    return { id: id, ref: "5.6", prompt: prompt, opts: opts, why: why, rule: ruleName, scene: Object.assign({ mode: mode, result: result || null }, s) };
  }
  // one component equation of a combination, such as 2c\u2081 \u2212 3c\u2082 = 5, with the coefficient 1 and zero terms left out
  function eqn(x, y, rhs) {
    var out = "";
    [[x, 1], [y, 2]].forEach(function (q) {
      if (!q[0]) return;
      var body = (Math.abs(q[0]) === 1 ? "" : Math.abs(q[0])) + V("c") + "<sub>" + q[1] + "</sub>";
      out += out ? (q[0] < 0 ? " " + M + " " : " + ") + body : (q[0] < 0 ? M : "") + body;
    });
    return out + " = " + n2(rhs);
  }
  function recipe(T, c1, c2) {
    return sh2(T) + " = " + n2(c1) + "a " + (c2 < 0 ? M + " " + n2(-c2) : "+ " + n2(c2)) + "b";
  }
  function coef(c1, c2) {
    return "c\u2081 = " + n2(c1) + ", c\u2082 = " + n2(c2);
  }
  function spanFixed() {
    var specs = [];
    (function () {
      var a = [2, 1, 0], b = [1, 3, 0], T = [7, 6, 0], c = P.solve2(a, b, T);
      specs.push(spanSpec("span-1", "reach", { a: a, b: b, T: T },
        "a = (2, 1) and b = (1, 3). Which numbers c\u2081 and c\u2082 make c\u2081a + c\u2082b land on (7, 6)?",
        [opt(coef(c[0], c[1]), null, true), opt(coef(c[1], c[0]), null), opt(coef(2, 3), null)],
        "Match both components: 2" + V("c") + "<sub>1</sub> + " + V("c") + "<sub>2</sub> = 7 and " + V("c") + "<sub>1</sub> + 3" + V("c") + "<sub>2</sub> = 6. From the first, " + V("c") + "<sub>2</sub> = 7 " + M + " 2" + V("c") + "<sub>1</sub>; the second gives " + V("c") + "<sub>1</sub> + 21 " + M + " 6" + V("c") + "<sub>1</sub> = 6, so " + V("c") + "<sub>1</sub> = 3 and " + V("c") + "<sub>2</sub> = 1. c\u2081 = 2, c\u2082 = 3 fits the first component only: its second is 2 + 9 = 11. Swapping the two numbers gives (5, 10).",
        "Combination and span", recipe(T, c[0], c[1])));
    })();
    (function () {
      var a = [3, 1, 0], b = [1, -2, 0], T = [3, 8, 0], c = P.solve2(a, b, T);
      specs.push(spanSpec("span-2", "reach", { a: a, b: b, T: T },
        "a = (3, 1) and b = (1, \u22122) are stretched by any numbers c\u2081 and c\u2082 and added. Can c\u2081a + c\u2082b land on (3, 8)?",
        [opt("Yes: " + coef(c[0], c[1]), null, true), opt("No: a coefficient would have to be negative", null), opt("No: (3, 8) lies outside the wedge between a and b", null)],
        "Match both components: 3" + V("c") + "<sub>1</sub> + " + V("c") + "<sub>2</sub> = 3 and " + V("c") + "<sub>1</sub> " + M + " 2" + V("c") + "<sub>2</sub> = 8. Doubling the first gives 6" + V("c") + "<sub>1</sub> + 2" + V("c") + "<sub>2</sub> = 6; adding the second makes the c\u2082 terms cancel, 7" + V("c") + "<sub>1</sub> = 14, so " + V("c") + "<sub>1</sub> = 2 and " + V("c") + "<sub>2</sub> = 3 " + M + " 6 = " + M + "3. Coefficients may be any real numbers, so a negative one just turns its arrow round. Two independent arrows reach every point of the plane, not only the wedge between them.",
        "Combination and span", recipe(T, c[0], c[1])));
    })();
    (function () {
      var a = [1, 2, 0], b = [-3, -6, 0], T = [2, 5, 0];
      specs.push(spanSpec("span-3", "reach", { a: a, b: b, T: T },
        "a = (1, 2) and b = (\u22123, \u22126). Can c\u2081a + c\u2082b land on (2, 5)?",
        [opt("Yes: two arrows always reach the whole plane", null), opt("No: they reach only a line, and (2, 5) is not on it", null, P.reach2(a, b, T) === null), opt("Yes: with a negative coefficient", null)],
        "b = " + M + "3" + V("a") + ", so every combination " + V("c") + "<sub>1</sub>" + V("a") + " + " + V("c") + "<sub>2</sub>" + V("b") + " = (" + V("c") + "<sub>1</sub> " + M + " 3" + V("c") + "<sub>2</sub>)" + V("a") + ", only ever a stretch of (1, 2), so the span is just the line y = 2x. The point (2, 5) has 5 \u2260 2\u00b72, so no coefficients, negative or not, reach it. Two arrows reach the whole plane only when they point along different lines.",
        "Independence", "T is off the line of a and b"));
    })();
    (function () {
      var u = [2, 0, 1], v = [0, 1, 2], w = [2, 1, 3], bx = P.box(u, v, w);
      specs.push(spanSpec("span-4", "box", { u: u, v: v, w: w },
        "u = (2, 0, 1), v = (0, 1, 2) and w = (2, 1, 3) are three arrows in space. Are they independent?",
        [opt("Dependent: w = u + v, so the box they span is flat", null, bx === 0), opt("Independent: no arrow is a multiple of another", null), opt("Independent: three arrows in space always reach everywhere", null)],
        "The box product is " + V("u") + " \u00b7 (" + V("v") + " \u00d7 " + V("w") + ") = (2, 0, 1) \u00b7 (1, 4, " + M + "2) = 0, so the box has no volume and the arrows are dependent: indeed " + V("w") + " = " + V("u") + " + " + V("v") + ". No arrow is a multiple of another, but independence is about the whole list, not pairs. Three arrows reach all of space only when the box product is not 0.",
        "Test for three arrows in space", "box product 0: dependent"));
    })();
    return fixedList("span", specs, [2, 1, 3, 2]);
  }
  function spanGenerate() {
    var kind = pick(["reach", "neg", "line", "box"]), id = "gen-span-" + kind, a, b, c1, c2, T;
    if (kind === "reach" || kind === "neg") {
      a = [between(-3, 3), between(-3, 3), 0];
      b = [between(-3, 3), between(-3, 3), 0];
      if (Math.abs(P.det2(a, b)) < 1) return null;
      c1 = between(-3, 3);
      c2 = between(-3, 3);
      if (!c1 || !c2 || c1 === c2) return null;
      T = P.add(P.scale(c1, a), P.scale(c2, b));
      if (biggest([T]) > 10) return null;
      if (kind === "neg") {
        if (c1 > 0 && c2 > 0) return null;
        return spanSpec(id, "reach", { a: a, b: b, T: T },
          "a = " + sh2(a) + " and b = " + sh2(b) + " are stretched by any numbers c\u2081 and c\u2082 and added. Can c\u2081a + c\u2082b land on " + sh2(T) + "?",
          [opt("Yes: " + coef(c1, c2), null, true), opt("No: a coefficient would have to be negative", null), opt("No: " + sh2(T) + " lies outside the wedge between a and b", null)],
          "Match both components: " + eqn(a[0], b[0], T[0]) + " and " + eqn(a[1], b[1], T[1]) + " give " + coef(c1, c2) + ". Coefficients may be any real numbers; a negative one just turns its arrow round. Two independent arrows reach every point of the plane, not only the wedge between them.",
          "Combination and span", recipe(T, c1, c2));
      }
      var swapped = coef(c2, c1), one = coef(c1 + b[0], c2 - a[0]);
      if (new Set([coef(c1, c2), swapped, one]).size < 3) return null;
      return spanSpec(id, "reach", { a: a, b: b, T: T },
        "a = " + sh2(a) + " and b = " + sh2(b) + ". Which numbers c\u2081 and c\u2082 make c\u2081a + c\u2082b land on " + sh2(T) + "?",
        [opt(coef(c1, c2), null, true), opt(swapped, null), opt(one, null)],
        "Match both components: " + eqn(a[0], b[0], T[0]) + " and " + eqn(a[1], b[1], T[1]) + " give " + coef(c1, c2) + ". " + one + " fits the first component only; swapping the two numbers puts each stretch on the wrong arrow.",
        "Combination and span", recipe(T, c1, c2));
    }
    if (kind === "line") {
      var base = pick([[1, 2, 0], [2, 1, 0], [1, -1, 0], [3, 1, 0], [1, 3, 0], [2, -1, 0]]), k = pick([-3, -2, 2, 3]), m = pick([-2, -1, 1, 2]), off = pick([[0, 1, 0], [1, 0, 0], [0, -1, 0], [-1, 0, 0]]);
      a = base;
      b = P.scale(k, base);
      var on = pick([true, false]);
      T = on ? P.scale(m, base) : P.add(P.scale(m, base), off);
      if (Math.abs(P.det2(base, off)) < 1 && !on) return null;
      if (biggest([T]) > 8) return null;
      var reach = P.reach2(a, b, T) !== null;
      if (reach !== on) return null;
      if (on)
        return spanSpec(id, "reach", { a: a, b: b, T: T },
          "a = " + sh2(a) + " and b = " + sh2(b) + ". Can c\u2081a + c\u2082b land on " + sh2(T) + "?",
          [opt("Yes: " + sh2(T) + " is a multiple of a, for example c\u2081 = " + n2(m) + ", c\u2082 = 0", null, true), opt("No: arrows that point along one line reach nothing new", null), opt("No: two arrows only reach the points of the two arrows", null)],
          "b = " + n2(k) + V("a") + ", so every combination is a stretch of a alone: the span is the line along a, which passes through the origin, and " + sh2(T) + " = " + n2(m) + V("a") + " lies on it. A line is not " + "\u201cnothing new\u201d: it holds every multiple of a, not only a and b themselves.",
          "Independence", sh2(T) + " is on the line");
      return spanSpec(id, "reach", { a: a, b: b, T: T },
        "a = " + sh2(a) + " and b = " + sh2(b) + ". Can c\u2081a + c\u2082b land on " + sh2(T) + "?",
        [opt("No: they reach only a line, and " + sh2(T) + " is not on it", null, true), opt("Yes: two arrows always reach the whole plane", null), opt("Yes: with a negative coefficient", null)],
        "b = " + n2(k) + V("a") + ", so every combination " + V("c") + "<sub>1</sub>" + V("a") + " + " + V("c") + "<sub>2</sub>" + V("b") + " is a stretch of " + sh2(a) + " alone: the span is the line along it, through the origin. " + sh2(T) + " is not a stretch of " + sh2(a) + " (the 2 by 2 determinant is " + n2(P.det2(a, T)) + ", not 0), so no coefficients, negative or not, reach it.",
        "Independence", sh2(T) + " is off the line");
    }
    var u = [between(-2, 2), between(-2, 2), between(-2, 2)], v = [between(-2, 2), between(-2, 2), between(-2, 2)], dep = pick([true, false]), alpha = pick([-2, -1, 1, 2]), beta = pick([-2, -1, 1, 2]), w;
    if (norm0(P.cross(u, v)) === false) return null;
    w = dep ? P.add(P.scale(alpha, u), P.scale(beta, v)) : [between(-2, 2), between(-2, 2), between(-2, 2)];
    var bx = P.box(u, v, w), pairs = [P.cross(u, w), P.cross(v, w)].every(norm0);
    if (dep !== (bx === 0) || !pairs || biggest([u, v, w]) > 4) return null;
    if (dep)
      return spanSpec(id, "box", { u: u, v: v, w: w },
        "u = " + sh3(u) + ", v = " + sh3(v) + " and w = " + sh3(w) + " are three arrows in space. Are they independent?",
        [opt("Dependent: w = " + combo(alpha, beta, "u", "v") + ", so the box is flat", null, true), opt("Independent: no arrow is a multiple of another", null), opt("Independent: three arrows in space always reach everywhere", null)],
        "The box product is " + V("u") + " \u00b7 (" + V("v") + " \u00d7 " + V("w") + ") = " + n2(bx) + ", so the box has no volume and the arrows are dependent: indeed " + V("w") + " = " + combo(alpha, beta, "u", "v", true) + ". No arrow is a multiple of another, but independence is about the whole list, not pairs.",
        "Test for three arrows in space", "box product 0: dependent");
    return spanSpec(id, "box", { u: u, v: v, w: w },
      "u = " + sh3(u) + ", v = " + sh3(v) + " and w = " + sh3(w) + " are three arrows in space. Are they independent?",
      [opt("Independent: the box product is " + n2(bx) + ", not 0", null, true), opt("Dependent: the box product is not 0, so the box has volume", null), opt("Dependent: three arrows in space always overlap", null)],
      "The box product is " + V("u") + " \u00b7 (" + V("v") + " \u00d7 " + V("w") + ") = " + sh3(u) + " \u00b7 " + sh3(P.cross(v, w)) + " = " + n2(bx) + ", which is not 0: the box has volume, so the three arrows are independent. A box with volume is the sign of independence, not of dependence; the dependent case is the flat box, with product 0.",
      "Test for three arrows in space", "box product " + n2(bx) + ": independent");
  }

  /* ================= 5.9 Fourier series ================= */
  var TRACK_Y = -5.65, ORDER_STEP = 1.8;
  function sineName(k, html) {
    return "sin " + (k === 1 ? "" : k) + (html ? V("x") : "x");
  }
  function waveLabel(weights, html) {
    var label = "";
    weights.forEach(function (b, i) {
      if (!b) return;
      var weight = n2(Math.abs(b));
      label += (label ? (b < 0 ? " " + M + " " : " + ") : (b < 0 ? M : "")) +
        (weight === "1" ? "" : weight + " ") + sineName(i + 1, html);
    });
    return label || "0";
  }
  function projectSines(weights) {
    return P.sineProjections(function (x) { return P.sineSum(weights, x); }, weights.length);
  }
  function trackX(order, count) {
    return ORDER_STEP * (order - count / 2);
  }
  function waveTrace(fn, zero, scale, progress) {
    var points = [];
    for (var i = 0; i <= 144; i++) {
      var u = progress * i / 144;
      points.push([12 * u - 6, zero + scale * fn(PI * (2 * u - 1)), 0]);
    }
    return points;
  }
  function waveAxis(g, zero, bottom, top) {
    g.line([-6, zero, 0], [6, zero, 0], { col: g.c.muted, w: 1 });
    g.line([0, bottom, 0], [0, top, 0], { col: g.c.line, w: 1 });
  }
  function waveKey(g, label, x, y, stroke, dash) {
    g.line([x, y, 0], [x + 0.9, y, 0], { col: stroke, dash: dash, w: 2 });
    g.text(label, [x + 0.9, y, 0], { align: "left", dx: 5, size: 12 });
  }
  var fourierControls = controls({
    read: function (f, st) {
      var inputs = Array.from(f.querySelectorAll("[data-own]"));
      inputs.forEach(function (input) { input.setAttribute("aria-invalid", String(!input.validity.valid)); });
      var invalid = inputs.findIndex(function (input) { return !input.validity.valid; });
      f.querySelector("[data-own-msg]").textContent = invalid < 0 ? "" :
        "For " + sineName(invalid + 1) + ", enter a weight from " + inputs[invalid].min.replace("-", M) +
        " to " + inputs[invalid].max + " in steps of " + inputs[invalid].step + ".";
      if (invalid >= 0) return;
      st.weights = inputs.map(function (input) { return input.valueAsNumber; });
      st.coeffs = projectSines(st.weights);
    },
  });
  function syncFourier(f, st) {
    if (!st.inputsReady) {
      // Changing the view dispatches change, so prime the controls before the view is reset.
      f.querySelector("[data-bind=order]").value = st.order;
      f.querySelectorAll("[data-own]").forEach(function (input, i) {
        input.value = st.weights[i];
        input.removeAttribute("aria-invalid");
      });
      f.querySelector("[data-own-msg]").textContent = "";
      st.inputsReady = true;
    }
    fourierControls.sync(f, st);
  }
  var fourier = bench({
    id: "fourier",
    dim: 2,
    grid: false,
    challengeNote: "Dotted: target. Solid: sum. Dashed: your guess.",
    defaults: function () {
      var weights = [3, -1.5, 1, -0.5];
      return { mode: "wave", weights: weights, coeffs: projectSines(weights), order: 1 };
    },
    ext: function () { return square(6.25); },
    visible: function () { return ["order"]; },
    handles: [{
      name: "order",
      get: function (st) { return [trackX(st.order, st.weights.length), TRACK_Y, 0]; },
      set: function (st, p) {
        var count = st.weights.length;
        st.order = clamp(Math.round(count / 2 + p[0] / ORDER_STEP), 0, count);
      },
      label: function (st) { return "Highest order n is " + st.order + "."; },
    }],
    read: fourierControls.read,
    sync: syncFourier,
    rows: function (st) {
      var error = P.sineErrorSquared(st.coeffs, st.order);
      return [
        ["Target f", waveLabel(st.weights)],
        ["Partial sum S" + sb(st.order), waveLabel(st.coeffs.slice(0, st.order))],
        ["Sine projections bₖ = ⟨f, sin kx⟩", st.coeffs.map(function (b, i) { return "b" + sb(i + 1) + " = " + n2(b); }).join(", ")],
        ["Squared error ‖f " + M + " S" + sb(st.order) + "‖²", n2(error)],
      ];
    },
    draw: function (g, st) {
      var c = g.c, guess = st.guess && st.guess.g, top = 2.85, bottom = -2.35;
      var order = st.challenge ? st.from + st.t * (st.order - st.from) : st.order;
      var partial = "S" + (Number.isInteger(order) ? sb(order) : "ₙ");
      var product = st.kind === "orthogonal" && st.t > 0;
      var scale = Math.max(1, st.weights.reduce(function (a, b) { return a + Math.abs(b); }, 0) + (st.extraRange || 0));
      var f = function (x) { return P.sineSum(st.weights, x); };
      var sum = function (x) { return P.sineSum(st.coeffs, x, order); };
      var error = function (x) { return f(x) - sum(x); };
      var upperScale = 1.9 / scale;
      var targetDash = [2, 4], guessDash = [7, 4];
      waveKey(g, "Target f", -6, 5.55, c.ink, targetDash);
      waveKey(g, "Partial sum " + partial, 0, 5.55, c.blue);
      waveAxis(g, top, top - 2.15, top + 2.15);
      if (guess && st.kind === "coefficient") {
        var predicted = function (x) { return P.sineSum(st.coeffs, x, st.from) + guess.value * P.sineAt(st.k, x); };
        g.poly(waveTrace(predicted, top, upperScale, 1), { stroke: c.muted, dash: guessDash, w: 4.5, close: false });
      }
      g.poly(waveTrace(sum, top, upperScale, 1), { stroke: c.blue, w: 3, close: false });
      g.poly(waveTrace(f, top, upperScale, 1), { stroke: c.ink, dash: targetDash, w: 1.5, close: false });
      var squared = st.mode === "squared";
      var zero = squared ? bottom - 1.45 : bottom;
      var lower = product ? function (x) { return error(x) * P.sineAt(st.k, x); } :
        squared ? function (x) { return error(x) * error(x); } : error;
      var lowerLabel = product ? "(f − " + partial + ") · " + sineName(st.k) :
        squared ? "Squared gap (f − " + partial + ")²" : "Remaining wave f − " + partial;
      g.text(lowerLabel, [-6, 0.5, 0], { align: "left", size: 12 });
      if (!st.challenge) {
        g.text("‖f − " + partial + "‖² = " + n2(P.sineErrorSquared(st.coeffs, order)), [6, 0.5, 0], { align: "right", size: 12 });
      }
      waveAxis(g, zero, bottom - 1.8, bottom + 2.1);
      var curve = waveTrace(lower, zero, squared ? 3.35 / (scale * scale) : 1.75 / scale, product ? st.t : 1);
      var area = curve.concat([[curve[curve.length - 1][0], zero, 0], [-6, zero, 0]]);
      g.poly(area, { fill: c.blue, alpha: 0.16 });
      g.poly(curve, { stroke: c.ink, w: 2, close: false });
      [[-6, "−π"], [0, "0"], [6, "π"]].forEach(function (tick) {
        g.text(tick[1], [tick[0], -4.43, 0], { size: 11, col: c.muted });
      });

      if (!st.challenge) {
        var count = st.weights.length;
        g.line([trackX(0, count), TRACK_Y, 0], [trackX(count, count), TRACK_Y, 0], { col: c.muted, w: 1.5 });
        g.text("Order n", [-6, TRACK_Y, 0], { align: "left", size: 11 });
        for (var i = 0; i <= count; i++) {
          g.dot([trackX(i, count), TRACK_Y, 0], { col: c.muted, r: 2 });
          g.text(String(i), [trackX(i, count), TRACK_Y, 0], { dy: 17, size: 11 });
        }
      } else if (guess && st.kind !== "coefficient") {
        var marker = function (value) { return -6 + 12 * value / st.meterMax; };
        g.line([-6, TRACK_Y, 0], [6, TRACK_Y, 0], { col: c.line, w: 1 });
        var end;
        if (st.t > 0) {
          var e2 = P.sineErrorSquared(st.coeffs, order);
          var value = st.kind === "orthogonal" ? st.answerValue : st.kind === "gain" ? st.initialError - e2 : e2;
          end = marker(value);
          g.line([-6, TRACK_Y, 0], [end, TRACK_Y, 0], { col: c.blue, w: 3 });
        }
        g.dot([marker(guess.value), TRACK_Y, 0], { col: c.muted, r: 6, dash: [2, 2], hollow: true });
        if (st.t > 0) g.dot([end, TRACK_Y, 0], { col: c.blue, r: 3 });
        g.text("Guess", [marker(guess.value), TRACK_Y, 0], { dy: -13, size: 11, col: c.muted });
      }
    },
  });

  function fourierSpec(id, kind, weights) {
    var coeffs = projectSines(weights), f = "On [−π, π], keep f(x) = " + waveLabel(weights) + " fixed. ";
    var k, from, order, answer, wrong, prompt, why, result, ruleName = "Fourier series";
    if (kind === "coefficient") {
      order = weights.length;
      from = order - 1;
      k = order;
      var name = "b" + sb(k);
      answer = coeffs[k - 1];
      wrong = [-answer, coeffs[0]];
      prompt = f + "What is the coefficient " + name + " of " + sineName(k) + "?";
      why = "Fourier series gives " + V("b") + "<sub>" + k + "</sub> by taking the scalar product of " + V("f") + " with " + sineName(k, true) +
        ". That sine has length one and the other wave has scalar product zero with it. The signed result is " +
        n2(answer) + ", so reversing that sign flips the added wave.";
      result = name + " = " + n2(answer);
    } else if (kind === "orthogonal") {
      k = 1;
      from = order = k;
      var residual = P.sineResidual(coeffs, order);
      answer = residual[k - 1];
      wrong = [Math.abs(coeffs[k - 1]), Math.abs(residual[residual.length - 1])];
      prompt = f + "With S" + sb(order) + " in place, what is ⟨f − S" + sb(order) + ", " + sineName(k) + "⟩?";
      why = "Use the scalar product of functions on the remaining wave, " + waveLabel(residual, true) +
        ". Multiplying by " + sineName(k, true) + " gives lobes whose signed areas cancel to " + n2(answer) +
        ". The weight " + n2(coeffs[k - 1]) + " belongs to the target before you subtract the partial sum.";
      result = "Scalar product = " + n2(answer);
      ruleName = "Scalar product of functions";
    } else {
      order = 2;
      var gain = kind === "gain";
      from = gain ? order - 1 : 0;
      var before = P.sineErrorSquared(coeffs, from), after = P.sineErrorSquared(coeffs, order);
      var sq = function (value) { return "(" + n2(value) + ")²"; };
      if (gain) {
        answer = before - after;
        wrong = [Math.abs(coeffs[order - 1]), before];
        prompt = f + "By how much does the Fourier squared error ‖f − Sₙ‖² drop from S" + sb(from) + " to S" + sb(order) + "?";
        why = "Fourier series adds " + waveLabel(P.sineResidual(weights.slice(0, order), from), true) + " at this step. " +
          "Its squared length is " + sq(coeffs[order - 1]) + " = " + n2(answer) +
          ", which is the drop in squared error. The higher sine still remains, so the drop is smaller than " + n2(before) + ".";
        result = "Drop in squared error = " + n2(answer);
      } else {
        var tail = coeffs.slice(order);
        answer = after;
        wrong = [P.sineEnergy([Math.abs(tail[0]) + Math.abs(tail[1])]), P.sineEnergy(tail.slice(1))];
        prompt = f + "After keeping S" + sb(order) + ", what is the Fourier squared error ‖f − S" + sb(order) + "‖²?";
        why = "Fourier series matches the first " + order + " harmonics in " + V("S") + "<sub>" + order + "</sub>. The remaining sines are orthogonal with length one, so their squares add to give " +
          tail.map(sq).join(" + ") + " = " + n2(answer) + ". Squaring the sum of their sizes would count cross terms that integrate to zero.";
        result = "Squared error = " + n2(answer);
      }
    }
    var opts = [answer].concat(wrong).map(function (value, i) {
      return opt((kind === "coefficient" ? "b" + sb(k) + " = " : "") + n2(value), { value: value }, i === 0);
    });
    var initialError = P.sineErrorSquared(coeffs, from);
    var scene = { kind: kind, weights: weights, coeffs: coeffs, k: k, from: from, order: order, result: result, answerValue: answer,
      extraRange: kind === "coefficient" ? Math.max(Math.abs(wrong[1]) - Math.abs(answer), 0) : 0,
      initialError: initialError, meterMax: Math.max(answer, wrong[0], wrong[1], kind === "error" ? initialError : 0) * 1.15 };
    return { id: id, ref: "5.9", short: { coefficient: "Signed projection", orthogonal: "Orthogonal remainder", gain: "Error removed", error: "Error left" }[kind],
      prompt: prompt, opts: opts, why: why, rule: ruleName, scene: scene };
  }
  function fourierFixed() {
    return fixedList("fourier", [
      fourierSpec("fourier-1", "coefficient", [3, 0, -2]),
      fourierSpec("fourier-2", "orthogonal", [2, 0, 5]),
      fourierSpec("fourier-3", "gain", [5, -3, 4]),
      fourierSpec("fourier-4", "error", [2, -4, 3, -5]),
    ], [2, 1, 3, 2]);
  }
  function fourierGenerate() {
    var kind = pick(["coefficient", "orthogonal", "gain", "error"]);
    var a = between(2, 9), b = between(2, 9), c = between(2, 9), d = between(2, 9);
    if (a === c) return null;
    var sign = pick([-1, 1]);
    var weights = kind === "coefficient" || kind === "orthogonal" ? [a, 0, sign * c] :
      kind === "gain" ? [a, sign * b, c] : [a, -b, sign * c, -d];
    return fourierSpec("gen-fourier-" + kind, kind, weights);
  }

  /* ---------- register the experiments in chapter order ---------- */
  register(add, { id: "add", title: "5.1 Vectors and operations", section: sectionOf("add") }, addFixed(), addGenerate);
  register(dot, { id: "dot", title: "5.2 Dot product and projection", section: sectionOf("dot") }, dotFixed(), dotGenerate);
  register(cross, { id: "cross", title: "5.3 Cross product and area", section: sectionOf("cross") }, crossFixed(), crossGenerate);
  register(line, { id: "line", title: "5.4 Lines in space", section: sectionOf("line") }, lineFixed(), lineGenerate);
  register(span, { id: "span", title: "5.6 Span and independence", section: sectionOf("span") }, spanFixed(), spanGenerate);
  register(fourier, { id: "fourier", title: "5.9 Fourier series", section: sectionOf("fourier") }, fourierFixed(), fourierGenerate);
})();
