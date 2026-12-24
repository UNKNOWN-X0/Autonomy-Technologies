/* Mathematics Chapter 2 lab. Challenge answers and sandbox calculations come from MATHS2. */
(function () {
  "use strict";
  var P = window.MATHS2, PI = Math.PI, NS = "http://www.w3.org/2000/svg";
  var RULES = {
    "Close to": "rule-close-to", "Triangle inequality": "rule-triangle",
    "Sum of terms": "rule-sum-of-terms", "Split": "rule-split", "Shift": "rule-shift",
    "Principle of induction": "rule-induction", "Pascal’s identity": "rule-pascal",
    "Binomial theorem": "rule-binomial-theorem", "Strong induction": "rule-strong-induction"
  };
  function rnd(n) { return Math.floor(Math.random() * n); }
  function pick(a) { return a[rnd(a.length)]; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  var RULE_OPTIONS = {
    "Close to": ["Triangle inequality", "Reverse triangle"],
    "Sum of terms": ["Split", "Shift"],
    "Principle of induction": ["Strong induction", "Sum of terms"],
    "Binomial theorem": ["Pascal’s identity", "Principle of induction"],
    "Strong induction": ["Principle of induction", "Bernoulli’s inequality"]
  };
  function rule(answer, at) { var a = RULE_OPTIONS[answer].slice(); a.splice(Math.min(at, a.length), 0, answer); return { options: a, answer: answer, href: "#" + RULES[answer] }; }
  function fmt(n) { return String(n).replace("-", "−"); }
  function intervalText(a, r) { var x = P.interval(a, r); return "(" + fmt(x[0]) + ", " + fmt(x[1]) + ")"; }
  function c(id, ref, prompt, answer, wrong, why, ruleName, stage) {
    var opts = shuffle([[answer, answer], [wrong[0], wrong[0]], [wrong[1], wrong[1]]]);
    return { id: id, short: id, ref: ref, prompt: prompt, options: opts, answer: answer, why: why, rule: rule(ruleName, rnd(3)), scene: stage };
  }
  function intervalSpec(id, a, r) {
    var correct = intervalText(a, r), wrong1 = "(" + fmt(a - r) + ", " + fmt(a) + ")", wrong2 = "(" + fmt(a) + ", " + fmt(a + r) + ")";
    return c(id, "2.2", "For |x − " + fmt(a) + "| < " + r + ", which open interval contains every solution?", correct, [wrong1, wrong2], "The distance from x to " + fmt(a) + " is |x − " + fmt(a) + "|. The strict inequality gives " + fmt(a - r) + " < x < " + fmt(a + r) + ", so the endpoints are " + correct + ".", "Close to", { kind: "line", a: a, r: r });
  }
  function sumSpec(id, start, end, slope, offset) {
    var val = P.sumRange(start, end, function (k) { return slope * k + offset; });
    return c(id, "2.3", "Add the terms " + (slope + offset) + ", " + (2 * slope + offset) + ", …, " + (slope * end + offset) + ". What is the total?", fmt(val), [fmt(val - slope), fmt(val + end)], "The index includes both ends. Add each term once: the running total finishes at " + val + ". Splitting or regrouping the same terms does not change that total.", "Sum of terms", { kind: "bars", start: start, end: end, slope: slope, offset: offset, total: val });
  }
  function inductionSpec(id, base, n) {
    var good = "Base n = " + base + "; prove P(k) ⇒ P(k + 1).";
    return c(id, "2.4", "To prove 1 + 2 + ··· + n = n(n + 1)/2 for all n ≥ " + base + ", which setup is enough?", good,
      ["Check n = " + base + " only.", "Assume P(k + 1) and prove P(k)."],
      "The base case verifies the first value: at n = " + base + " both sides are " + (base * (base + 1) / 2) + ". The step assumes the statement at k and adds k + 1 to reach the formula at k + 1; together these link every later case.", "Principle of induction", { kind: "domino", base: base, n: n, progress: 0 });
  }
  function pascalSpec(id, n, k) {
    var ans = String(P.choose(n, k));
    return c(id, "2.5", "In (a + b)^" + n + ", what is the coefficient of a^" + (n - k) + " b^" + k + "?", ans,
      [String(P.choose(n, k) + 1), "0"],
      "The exponents must add to " + n + ", so this term uses row " + n + ", position " + k + ". Its coefficient is C(" + n + ", " + k + ") = " + ans + ". Pascal’s identity builds each inner entry by adding the two above it.", "Binomial theorem", { kind: "pascal", n: n, k: k, row: P.pascalRow(n) });
  }
  function stampSpec(id, n) {
    var rep = P.stampRepresentation(n), ans = rep.four + " four-stamps + " + rep.five + " five-stamps";
    return c(id, "2.6", "Can " + n + " be made from 4-value and 5-value stamps? Choose a construction.", ans,
      ["No: it is impossible.", (rep.four + 1) + " four-stamps + " + rep.five + " five-stamps"],
      "A construction is " + n + " = 4·" + rep.four + " + 5·" + rep.five + ". For every amount at least 12, checking the four starting cases and then subtracting 4 reaches an earlier amount; this is the strong-induction step.", "Strong induction", { kind: "stamps", n: n, four: rep.four, five: rep.five });
  }
  function fixed(id) {
    if (id === "distance") return [intervalSpec("distance-1", 2, 3), intervalSpec("distance-2", -1, 4), intervalSpec("distance-3", 3, 2), intervalSpec("distance-4", 0, 5)];
    if (id === "sums") return [sumSpec("sum-1", 1, 4, 2, 1), sumSpec("sum-2", 2, 5, 3, -1), sumSpec("sum-3", 1, 5, 1, 0), sumSpec("sum-4", 3, 6, 2, -2)];
    if (id === "induction") return [inductionSpec("ind-1", 1, 5), inductionSpec("ind-2", 2, 6), inductionSpec("ind-3", 0, 4), inductionSpec("ind-4", 3, 7)];
    if (id === "pascal") return [pascalSpec("pascal-1", 4, 2), pascalSpec("pascal-2", 5, 1), pascalSpec("pascal-3", 6, 3), pascalSpec("pascal-4", 7, 2)];
    return [stampSpec("stamp-1", 12), stampSpec("stamp-2", 13), stampSpec("stamp-3", 17), stampSpec("stamp-4", 22)];
  }
  function generated(id) {
    if (id === "distance") return intervalSpec("gen-distance", pick([-4, -2, 1, 3, 5]), 1 + rnd(5));
    if (id === "sums") return sumSpec("gen-sum", 1 + rnd(3), 5 + rnd(4), 1 + rnd(4), rnd(5) - 2);
    if (id === "induction") return inductionSpec("gen-ind", 1 + rnd(4), 4 + rnd(5));
    if (id === "pascal") { var n = 4 + rnd(6); return pascalSpec("gen-pascal", n, 1 + rnd(n - 1)); }
    return stampSpec("gen-stamp", 12 + rnd(28));
  }
  function colours() {
    var s = getComputedStyle(document.body);
    return { ink: s.getPropertyValue("--ink").trim() || "#17202b", line: s.getPropertyValue("--line").trim() || "#9aa7b5", blue: s.getPropertyValue("--fau-mark").trim() || "#1764aa", paper: s.getPropertyValue("--paper").trim() || "#fff" };
  }
  function draw(canvas, scene, progress, guess) {
    if (!canvas || !canvas.getContext) return;
    var rect = canvas.getBoundingClientRect(), w = Math.max(300, rect.width || 600), h = Math.max(220, rect.height || 300), dpr = window.devicePixelRatio || 1, ctx = canvas.getContext("2d"), co = colours();
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h); ctx.fillStyle = co.paper; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = co.line; ctx.fillStyle = co.ink; ctx.lineWidth = 2; ctx.font = "600 15px sans-serif";
    function line(x1, y1, x2, y2, col, width) { ctx.strokeStyle = col || co.ink; ctx.lineWidth = width || 2; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
    function text(t, x, y, col) { ctx.fillStyle = col || co.ink; ctx.fillText(String(t), x, y); }
    var mid = w / 2;
    if (guess) { ctx.fillStyle = co.ink; ctx.fillText("Your prediction: " + guess, 18, h - 8); }
    if (scene.kind === "line") {
      var left = 44, right = w - 42, y = h * .62, span = Math.max(Math.abs(scene.a) + scene.r + 2, 6), sx = (right - left) / (2 * span), centreX = mid + scene.a * sx, x1 = centreX - scene.r * sx * progress, x2 = centreX + scene.r * sx * progress;
      line(left, y, right, y); if (progress > 0) { line(x1, y, x2, y, co.blue, 8); line(x1, y - 10, x1, y + 10, co.blue); line(x2, y - 10, x2, y + 10, co.blue); }
      ctx.beginPath(); ctx.arc(mid + scene.a * sx, y, 7, 0, 2 * PI); ctx.fillStyle = co.blue; ctx.fill();
      text("a − r = " + fmt(scene.a - scene.r), x1 - 35, y + 36); text("a = " + fmt(scene.a), mid + scene.a * sx - 24, y - 22); text("a + r = " + fmt(scene.a + scene.r), x2 - 35, y + 36); text("open ends: the boundary is excluded", 18, 30);
      if (guess) { ctx.setLineDash([5, 4]); line(left, y - 15, right, y - 15, "#777", 1); ctx.setLineDash([]); }
    } else if (scene.kind === "bars") {
      var count = scene.end - scene.start + 1, bw = Math.min(48, (w - 50) / count - 8), max = scene.slope * scene.end + scene.offset, shownTotal = 0;
      for (var j = 0; j < count; j++) { var v = scene.slope * (scene.start + j) + scene.offset, bh = (h - 105) * v / max, x = 25 + j * (bw + 8), shown = (j + 1) / count <= progress; if (shown) shownTotal += v; ctx.fillStyle = shown ? co.blue : co.line; ctx.globalAlpha = shown ? 1 : .22; ctx.fillRect(x, h - 48 - bh, bw, bh); ctx.globalAlpha = 1; text(v, x + 4, h - 27); }
      text("running total = " + shownTotal, 22, 38);
    } else if (scene.kind === "domino") {
      var total = 7, gap = (w - 60) / total;
      for (var d = 0; d < total; d++) { var down = progress > d / total; ctx.save(); ctx.translate(28 + d * gap, h * .66); ctx.rotate(down ? .58 : 0); ctx.fillStyle = down ? co.blue : co.line; ctx.fillRect(-6, -52, 12, 52); ctx.restore(); }
      text("Base case P(" + scene.base + ") checked directly", 24, 35); text("step: case k reaches case k + 1", 24, h - 24);
    } else if (scene.kind === "pascal") {
      var built = Math.floor(scene.n * progress);
      for (var r = 0; r <= built; r++) for (var k = 0; k <= r; k++) { var tx = mid + (k - r / 2) * 46, ty = 35 + r * 30; text(P.choose(r, k), tx - 10, ty, r === scene.n ? co.blue : co.ink); }
      text(progress >= 1 ? "row " + scene.n + " coefficient at k = " + scene.k + ": " + P.choose(scene.n, scene.k) : "Building row " + scene.n, 20, h - 14);
    } else {
      var stamps = [4, 5];
      text("available values: 4 and 5", 22, 34); text("Four base cases, then add a 4-stamp", 22, 62);
      for (var q = 0; q < Math.min(14, Math.floor((scene.four + scene.five) * progress)); q++) { var xq = 40 + (q % 7) * 72, yq = 100 + Math.floor(q / 7) * 76; ctx.fillStyle = q < scene.four ? co.blue : co.line; ctx.fillRect(xq, yq, 46, 34); text(q < scene.four ? "4" : "5", xq + 17, yq + 23, "#fff"); }
      if (progress >= 1) text(scene.n + " = 4 × " + scene.four + " + 5 × " + scene.five, 22, h - 25); else text("Target: " + scene.n, 22, h - 25);
    }
  }
  function register(id, title, section) {
    var exp = document.querySelector('[data-experiment="' + id + '"]'), canvas = exp && exp.querySelector("canvas"), handles = exp && exp.querySelector("svg.handles"), form = exp && exp.querySelector("form.controls"), current = null, prog = 0, shownGuess = null;
    function paint() {
      var scene = current || fixed(id)[0].scene;
      draw(canvas, scene, prog, shownGuess);
      if (handles && id === "distance") placeHandle();
      if (id === "distance" && form && scene.kind === "line") {
        var control = form.querySelector("[data-control]"), output = form.querySelector("output");
        if (control) control.value = String(scene.a);
        if (output) output.textContent = fmt(scene.a);
      }
    }
    function placeHandle() {
      var node = handles.querySelector("circle"); if (!node) { node = document.createElementNS(NS, "circle"); node.setAttribute("r", "10"); node.setAttribute("tabindex", "0"); node.setAttribute("role", "slider"); node.setAttribute("aria-label", "Interval centre; use left and right arrow keys"); handles.appendChild(node); }
      var r = current && current.kind === "line" ? current.r : 2, a = current && current.kind === "line" ? current.a : 0;
      var svgBox = handles.getBoundingClientRect(), width = svgBox.width || 600, height = svgBox.height || 300, span = Math.max(Math.abs(a) + r + 2, 6); node.setAttribute("cx", String(width / 2 + a * ((width - 86) / (2 * span)))); node.setAttribute("cy", String(height * .62)); node.setAttribute("fill", "var(--fau-mark)"); node.setAttribute("aria-valuenow", String(a)); node.setAttribute("aria-valuemin", String(-span)); node.setAttribute("aria-valuemax", String(span)); node.setAttribute("aria-valuetext", "centre " + fmt(a));
      if (!node.dataset.bound) { node.dataset.bound = "1"; var dragging = false;
        node.addEventListener("pointerdown", function (e) { dragging = true; if (node.setPointerCapture) node.setPointerCapture(e.pointerId); e.preventDefault(); });
        node.addEventListener("pointermove", function (e) { if (!dragging || !current) return; var b = handles.getBoundingClientRect(), spanNow = Math.max(Math.abs(current.a) + current.r + 2, 6); current.a = Math.round(Math.max(-spanNow, Math.min(spanNow, ((e.clientX - b.left) - b.width / 2) / ((b.width - 86) / (2 * spanNow)) ))); node.setAttribute("aria-valuenow", String(current.a)); paint(); });
        ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (name) { node.addEventListener(name, function () { dragging = false; }); });
        node.addEventListener("keydown", function (e) { if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return; e.preventDefault(); current.a += (e.key === "ArrowLeft" ? -1 : 1) * (e.shiftKey ? 2 : 1); paint(); });
      }
    }
    function specChallenge(s) { return { id: s.id, short: s.short, ref: s.ref, prompt: s.prompt, options: s.options, answer: s.answer, why: s.why, rule: s.rule, data: Object.assign({}, s.scene),
      stage: function () { current = Object.assign({}, s.scene); prog = 0; shownGuess = null; paint(); }, preview: function (key) { shownGuess = key; paint(); }, reveal: function () { return Lab.tween(1500, function (t) { prog = t; paint(); }); } }; }
    var challenges = fixed(id).map(specChallenge);
    Lab.experiment({ id: id, title: title, card: exp.querySelector(".challenge"), lock: function () {}, setup: function (x) { x.stage(); },
      sandbox: function () {
        var defaults = { distance: { kind: "line", a: 0, r: 3 }, sums: { kind: "bars", start: 1, end: 6, slope: 2, offset: 1, total: P.sumRange(1, 6, function (k) { return 2 * k + 1; }) }, induction: { kind: "domino", base: 1, n: 6 }, pascal: { kind: "pascal", n: 5, k: 2, row: P.pascalRow(5) }, stamps: { kind: "stamps", n: 20, four: P.stampRepresentation(20).four, five: P.stampRepresentation(20).five } };
        current = Object.assign({}, defaults[id]); prog = 1; paint();
      },
      challenges: challenges, generate: function () { return specChallenge(generated(id)); } });
    if (form) { form.addEventListener("input", function () { if (!current) return; var el = form.querySelector("[data-control]"); if (!el) return; var v = +el.value; if (id === "distance") current.a = v;
      else if (id === "sums") { current.end = v; current.total = P.sumRange(current.start, v, function (k) { return current.slope * k + current.offset; }); }
      else if (id === "induction") current.base = v;
      else if (id === "pascal") { current.n = v; current.k = Math.min(current.k, v); current.row = P.pascalRow(v); }
      else { current.n = v; var rep = P.stampRepresentation(v); current.four = rep ? rep.four : 0; current.five = rep ? rep.five : 0; }
      var out = form.querySelector("output"); if (out) out.textContent = String(v); paint(); }); }
    window.addEventListener("resize", paint);
  }
  register("distance", "2.2 Absolute value", "2.2");
  register("sums", "2.3 Sums and products", "2.3");
  register("induction", "2.4 Mathematical induction", "2.4");
  register("pascal", "2.5 Binomial coefficients and the binomial theorem", "2.5");
  register("stamps", "2.6 Strong induction and Bernoulli’s inequality", "2.6");
})();
