// Step-through diagrams: a figure.viz with data-frames is a list of frames of one picture kind, drawn by the same
// drawers as every other figure.viz (js/guide.js, shared as window.siteViz). docs/CORE-STANDARD.md (V rules) and
// docs/MARKUP-STANDARD.md describe the markup:
//   <figure class="viz" data-kind="scene" data-play="step" data-scene="view|…; axis|…"
//     data-frames='[{"caption": "z = 1 + i", "scene+": "dot|1|1"}, {"caption": "…", "scene": "…"}]'>…</figure>
// A frame holds a caption and the data attributes it changes (names without "data-"); a name ending in "+" adds to the
// figure's value instead of replacing it. data-play: step (default, Prev and Next), scrub (a slider), play (Play and
// Pause) or morph (play, with a tween of at most 400 ms between frames of the same shape).
// Nothing moves until a control is pressed. One requestAnimationFrame loop sets SVG attributes (no SMIL, no CSS
// transitions on geometry, which Safari handles unevenly). Under reduced motion the figure still opens on its final
// frame, steps swap instantly and Play is left out. Print shows a strip of up to four key frames with their captions.
(function (root) {
  "use strict";
  var MODES = ["step", "scrub", "play", "morph"],
    TWEEN_MS = 400,
    PLAY_MS = 1400,
    STRIP_MAX = 4;

  function camel(k) {
    return k.replace(/-([a-z])/g, function (m, c) {
      return c.toUpperCase();
    });
  }

  // data-frames as written in the page: a JSON list of two or more objects, each with a caption. Returns the frames
  // ({ caption, key, set }) or an error text; tools/check-guide.py applies the same rules.
  function parseFrames(raw) {
    var list;
    try {
      list = JSON.parse(raw);
    } catch (e) {
      return { frames: [], error: "data-frames is not valid JSON" };
    }
    if (!Array.isArray(list) || list.length < 2) return { frames: [], error: "data-frames needs a list of at least two frames" };
    var frames = [];
    for (var i = 0; i < list.length; i++) {
      var f = list[i];
      if (!f || typeof f !== "object" || Array.isArray(f)) return { frames: [], error: "frame " + (i + 1) + " is not an object" };
      if (typeof f.caption !== "string" || !f.caption.trim()) return { frames: [], error: "frame " + (i + 1) + " has no caption" };
      var set = {};
      Object.keys(f).forEach(function (k) {
        if (k !== "caption" && k !== "key") set[k] = String(f[k]);
      });
      frames.push({ caption: f.caption.trim(), key: !!f.key, set: set });
    }
    return { frames: frames, error: "" };
  }

  // The data one frame draws from: the figure's own data attributes (camel-cased as `dataset` gives them), then the
  // frame's changes. "name+" appends to the value so far with ";" (a scene or a list of lines grows one item at a time).
  function frameData(base, frame) {
    var d = Object.assign({}, base);
    Object.keys(frame.set).forEach(function (k) {
      if (k.slice(-1) !== "+") d[camel(k)] = frame.set[k];
    });
    Object.keys(frame.set).forEach(function (k) {
      if (k.slice(-1) !== "+") return;
      var name = camel(k.slice(0, -1));
      d[name] = d[name] ? d[name].replace(/;\s*$/, "") + ";" + frame.set[k] : frame.set[k];
    });
    return d;
  }

  // The frames print as a strip: the ones marked "key": true (at most four), else all of them up to four, else the first,
  // the last and two between. Indices in order.
  function keyFrames(frames, max) {
    max = max || STRIP_MAX;
    var n = frames.length,
      marked = [];
    frames.forEach(function (f, i) {
      if (f.key) marked.push(i);
    });
    if (marked.length) return marked.slice(0, max);
    if (n <= max) return frames.map(function (f, i) {
      return i;
    });
    var out = [];
    for (var j = 0; j < max; j++) {
      var i = Math.round((j * (n - 1)) / (max - 1));
      if (out.indexOf(i) < 0) out.push(i);
    }
    return out;
  }

  // A function of t (0 to 1) between two attribute values that hold the same numbers in the same places ("10 20 L 30 40"),
  // or null when they differ in shape and cannot be tweened.
  var NUM = /-?\d*\.?\d+(?:e[-+]?\d+)?/gi;
  function lerpAttr(a, b) {
    var na = String(a).match(NUM),
      nb = String(b).match(NUM);
    if (!na || !nb || na.length !== nb.length || String(a).replace(NUM, "#") !== String(b).replace(NUM, "#")) return null;
    var parts = String(a).split(NUM);
    return function (t) {
      var out = parts[0];
      for (var i = 0; i < na.length; i++) out += +(+na[i] + (nb[i] - na[i]) * t).toFixed(2) + parts[i + 1];
      return out;
    };
  }

  // The system ease-out cubic-bezier(0.16, 1, 0.3, 1), solved for x by bisection.
  function ease(t) {
    var x1 = 0.16, y1 = 1, x2 = 0.3, y2 = 1;
    function at(s, a, b) {
      return 3 * a * s * (1 - s) * (1 - s) + 3 * b * s * s * (1 - s) + s * s * s;
    }
    var lo = 0, hi = 1, s = t;
    for (var i = 0; i < 24; i++) {
      s = (lo + hi) / 2;
      if (at(s, x1, x2) < t) lo = s;
      else hi = s;
    }
    return at(s, y1, y2);
  }

  var api = { parseFrames: parseFrames, frameData: frameData, keyFrames: keyFrames, lerpAttr: lerpAttr, ease: ease };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof document === "undefined") return;

  var viz = root.siteViz;
  if (!viz || !viz.build) return;
  // geometry that is interpolated between frames; anything else that differs switches halfway
  var GEOMETRY = /^(x|y|x1|x2|y1|y2|cx|cy|r|rx|ry|dx|dy|width|height|points|d|transform|stroke-width|opacity)$/;
  var tween = null, // the one running tween: { ctl, ops, next, t0 }
    playing = null, // the one figure that is playing
    raf = 0;

  function reduced() {
    return typeof root.siteReduceMotion === "function" ? root.siteReduceMotion() : root.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  // What changes between two drawings of the same shape: every attribute of every element, in document order. A
  // different element count or order is a different shape, and the frame swaps instead.
  function makePlan(from, to) {
    var ops = [];
    if (from.length !== to.length) return null;
    for (var s = 0; s < from.length; s++) {
      var A = [from[s]].concat([].slice.call(from[s].querySelectorAll("*"))),
        B = [to[s]].concat([].slice.call(to[s].querySelectorAll("*")));
      if (A.length !== B.length) return null;
      for (var i = 0; i < A.length; i++) {
        var a = A[i], b = B[i];
        if (a.tagName !== b.tagName) return null;
        if (!a.children.length && a.textContent !== b.textContent) ops.push({ el: a, text: b.textContent });
        var names = {};
        [].forEach.call(a.attributes, function (x) { names[x.name] = 1; });
        [].forEach.call(b.attributes, function (x) { names[x.name] = 1; });
        Object.keys(names).forEach(function (n) {
          var va = a.getAttribute(n), vb = b.getAttribute(n);
          if (va === vb) return;
          var fn = va !== null && vb !== null && GEOMETRY.test(n) ? lerpAttr(va, vb) : null;
          ops.push({ el: a, name: n, fn: fn, to: vb });
        });
      }
    }
    return ops;
  }

  function apply(ops, t) {
    ops.forEach(function (o) {
      if (o.text !== undefined) {
        if (t >= 0.5) o.el.textContent = o.text;
      } else if (o.fn) o.el.setAttribute(o.name, o.fn(t));
      else if (t >= 0.5) {
        if (o.to === null) o.el.removeAttribute(o.name);
        else o.el.setAttribute(o.name, o.to);
      }
    });
  }

  function finishTween() {
    if (!tween) return;
    var t = tween;
    tween = null;
    t.ctl.swap(t.next);
  }

  function pause(ctl) {
    if (playing !== ctl) return;
    playing = null;
    ctl.paint();
  }

  function frame(ts) {
    raf = 0;
    if (tween) {
      if (tween.t0 === null) tween.t0 = ts;
      var t = Math.min(1, (ts - tween.t0) / TWEEN_MS);
      if (t >= 1) finishTween();
      else apply(tween.ops, ease(t));
    }
    if (playing && !tween && ts - playing.last >= PLAY_MS) {
      var c = playing;
      c.last = ts;
      c.go(c.cur + 1, true);
      if (c.cur >= c.n - 1) pause(c);
    }
    if (tween || playing) raf = requestAnimationFrame(frame);
  }
  function wake() {
    if (!raf) raf = requestAnimationFrame(frame);
  }
  // starting one figure stops any other
  function claim(ctl) {
    if (playing && playing !== ctl) pause(playing);
    if (tween && tween.ctl !== ctl) finishTween();
  }
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) return;
    if (playing) pause(playing);
    finishTween();
  });

  function setup(fig, fi) {
    var parsed = parseFrames(fig.getAttribute("data-frames") || ""),
      cap = fig.querySelector("figcaption");
    if (parsed.error) {
      fig.setAttribute("data-viz-error", parsed.error);
      return;
    }
    var frames = parsed.frames,
      n = frames.length,
      mode = MODES.indexOf(fig.dataset.play) >= 0 ? fig.dataset.play : "step",
      base = Object.assign({}, fig.dataset),
      ctl = { cur: n - 1, n: n, last: 0, svgs: [], go: go, swap: swap, paint: paint };
    delete base.frames;
    delete base.play;
    function draw(k, id) {
      return viz.build(id || fi + "-" + k, frameData(base, frames[k]), frames[k].caption);
    }

    // controls, then the live caption line, in front of the figure's own caption
    function button(act, text) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "btn viz-btn";
      b.setAttribute("data-act", act);
      b.textContent = text;
      return b;
    }
    var bar = document.createElement("div"),
      count = document.createElement("span"),
      live = document.createElement("p"),
      prev, next, play, slider;
    bar.className = "viz-ctl";
    bar.setAttribute("role", "group");
    bar.setAttribute("aria-label", "Step through this diagram");
    count.className = "viz-count";
    live.className = "viz-step";
    live.setAttribute("aria-live", "polite");
    if (mode === "scrub") {
      slider = document.createElement("input");
      slider.type = "range";
      slider.min = 1;
      slider.max = n;
      slider.step = 1;
      slider.className = "viz-range";
      slider.setAttribute("aria-label", "Step");
      bar.appendChild(slider);
      slider.addEventListener("input", function () {
        claim(ctl);
        go(+slider.value - 1, false);
      });
    } else {
      prev = button("prev", "Prev");
      next = button("next", "Next");
      bar.appendChild(prev);
      bar.appendChild(next);
      prev.addEventListener("click", function () {
        claim(ctl);
        pause(ctl);
        go(ctl.cur - 1, true);
      });
      next.addEventListener("click", function () {
        claim(ctl);
        pause(ctl);
        go(ctl.cur >= n - 1 ? 0 : ctl.cur + 1, true);
      });
      if (mode === "play" || mode === "morph") {
        play = button("play", "Play");
        play.hidden = reduced();
        bar.appendChild(play);
        play.addEventListener("click", function () {
          if (reduced()) return;
          if (playing === ctl) return pause(ctl);
          claim(ctl);
          if (ctl.cur >= n - 1) go(0, false);
          playing = ctl;
          ctl.last = performance.now();
          paint();
          wake();
        });
      }
    }
    bar.appendChild(count);
    fig.insertBefore(bar, cap);
    fig.insertBefore(live, cap);

    function insertSvgs(list) {
      list.forEach(function (svg) {
        fig.insertBefore(svg, bar);
      });
    }
    function swap(list) {
      ctl.svgs.forEach(function (svg) {
        if (svg.parentNode === fig) fig.removeChild(svg);
      });
      ctl.svgs = list;
      insertSvgs(list);
    }
    function paint() {
      var text = "Step " + (ctl.cur + 1) + " of " + n;
      count.textContent = text;
      live.textContent = frames[ctl.cur].caption;
      if (slider) {
        slider.value = ctl.cur + 1;
        slider.setAttribute("aria-valuetext", text + ": " + frames[ctl.cur].caption);
      } else {
        prev.setAttribute("aria-disabled", ctl.cur === 0 ? "true" : "false");
        next.textContent = ctl.cur >= n - 1 ? "Step through" : "Next";
        if (play) play.textContent = playing === ctl ? "Pause" : "Play";
      }
      ctl.svgs.forEach(function (svg) {
        svg.setAttribute("aria-label", frames[ctl.cur].caption);
      });
    }
    // Show frame k. With animate, a morph tweens from the frame on screen; every other mode, and every figure under
    // reduced motion, swaps at once.
    function go(k, animate) {
      k = Math.max(0, Math.min(n - 1, k));
      if (k === ctl.cur && !tween) return;
      finishTween();
      var to = draw(k);
      ctl.cur = k;
      if (animate && mode === "morph" && !reduced()) {
        var ops = makePlan(ctl.svgs, to);
        if (ops && ops.length) {
          tween = { ctl: ctl, ops: ops, next: to, t0: null };
          paint();
          wake();
          return;
        }
      }
      swap(to);
      paint();
    }
    fig.addEventListener("keydown", function (e) {
      if (e.target === slider || e.altKey || e.ctrlKey || e.metaKey) return;
      var step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
      if (step === undefined && e.key !== "Home" && e.key !== "End") return;
      e.preventDefault();
      claim(ctl);
      pause(ctl);
      go(e.key === "Home" ? 0 : e.key === "End" ? n - 1 : ctl.cur + step, true);
    });

    // the figure opens on its final frame, with every control idle
    insertSvgs((ctl.svgs = draw(n - 1)));
    paint();

    // print: a strip of key frames, built the first time the page is about to print
    ctl.strip = function () {
      if (fig.classList.contains("has-strip")) return;
      var strip = document.createElement("div");
      strip.className = "viz-strip";
      keyFrames(frames).forEach(function (k) {
        var shot = document.createElement("div"),
          text = document.createElement("p"),
          svgs = draw(k, fi + "-p" + k);
        shot.className = "viz-shot";
        if (svgs[0]) {
          svgs[0].setAttribute("aria-hidden", "true");
          svgs[0].removeAttribute("role");
          shot.appendChild(svgs[0]);
        }
        text.textContent = k + 1 + ". " + frames[k].caption; // numbered as the frame is, as in the PDF
        shot.appendChild(text);
        strip.appendChild(shot);
      });
      fig.insertBefore(strip, cap);
      fig.classList.add("has-strip");
    };
    fig.vizCtl = ctl;
    return ctl;
  }

  var figures = [];
  document.querySelectorAll("figure.viz[data-frames]").forEach(function (fig, fi) {
    var ctl = setup(fig, fi);
    if (ctl) figures.push(ctl);
  });
  function strips() {
    figures.forEach(function (ctl) {
      ctl.strip();
    });
  }
  window.addEventListener("beforeprint", strips);
  if (window.matchMedia) {
    var printing = window.matchMedia("print");
    (printing.addEventListener ? printing.addEventListener.bind(printing, "change") : printing.addListener.bind(printing))(function (e) {
      if (e.matches) strips();
    });
  }

  // for tools and tests: show frame k of a figure at once; how many frames it has
  viz.show = function (fig, k) {
    if (fig.vizCtl) {
      finishTween();
      fig.vizCtl.go(k, false);
    }
  };
  viz.count = function (fig) {
    return fig.vizCtl ? fig.vizCtl.n : 0;
  };
})(typeof window !== "undefined" ? window : this);
