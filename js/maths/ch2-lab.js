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
  function sup(n) { return String(n).replace(/\d/g, function (d) { return "⁰¹²³⁴⁵⁶⁷⁸⁹".charAt(+d); }); }
  function fmt(n) { return String(n).replace("-", "−"); }
  function intervalText(a, r) { var x = P.interval(a, r); return "(" + fmt(x[0]) + ", " + fmt(x[1]) + ")"; }
  function c(id, ref, prompt, answer, wrong, why, ruleName, stage) {
    var opts = shuffle([[answer, answer], [wrong[0], wrong[0]], [wrong[1], wrong[1]]]);
    return { id: id, short: id, ref: ref, prompt: prompt, options: opts, answer: answer, why: why, rule: rule(ruleName, rnd(3)), scene: stage };
  }
  // Fixed challenges are hand-ordered (LAB-C3): put the answer at 1-based position pos and offset the rule list to match.
  function place(spec, pos) {
    var right = spec.options.filter(function (o) { return o[0] === spec.answer; }), wrong = spec.options.filter(function (o) { return o[0] !== spec.answer; });
    wrong.splice(pos - 1, 0, right[0]); spec.options = wrong; spec.rule = rule(spec.rule.answer, pos % 3);
    return spec;
  }
  function distanceText(a) { return a === 0 ? "|x|" : a < 0 ? "|x + " + (-a) + "|" : "|x − " + a + "|"; }
  function inner(a) { return a === 0 ? "x" : a < 0 ? "x + " + (-a) : "x − " + a; }
  function distanceSpec(id, prompt, a, r, wrong, why) {
    return c(id, "2.2", prompt, intervalText(a, r), wrong, why, "Close to", { kind: "line", a: a, r: r, span: Math.max(Math.abs(a) + r + 2, 6) });
  }
  function intervalSpec(id, a, r) {
    var flipped = intervalText(-a, r), plain = intervalText(0, r);
    return distanceSpec(id, "For " + distanceText(a) + " < " + r + ", which open interval is exactly the set of solutions?", a, r, [flipped, plain],
      "Rule (2) with X = " + inner(a) + " and r = " + r + " turns " + distanceText(a) + " < " + r + " into " + fmt(a - r) + " < x < " + fmt(a + r) + ", so the solution set is " + intervalText(a, r) + ". " + flipped + " reads the centre with the wrong sign; " + plain + " ignores the centre.");
  }
  function sumSpec(id, start, end, slope, offset) {
    var term = function (k) { return slope * k + offset; }, val = P.sumRange(start, end, term), count = end - start + 1, ks = P.sumRange(start, end, function (k) { return k; });
    return c(id, "2.3", "Add the " + count + " terms " + fmt(term(start)) + ", " + fmt(term(start + 1)) + ", …, " + fmt(term(end)) + " (the term for index k is " + (slope === 1 ? "" : slope) + "k" + (offset < 0 ? " − " + (-offset) : offset > 0 ? " + " + offset : "") + ", k from " + start + " to " + end + "). What is the total?", fmt(val), [fmt(val - term(end)), fmt(val + term(end + 1))],
      "Both ends of the index are included, so there are " + count + " terms. Splitting the sum (rule 2) and taking out the constant (rule 1) gives " + slope + " × " + ks + (offset === 0 ? "" : (offset < 0 ? " − " : " + ") + Math.abs(offset) + " × " + count) + " = " + fmt(val) + ". Stopping one term early or adding one extra term gives a different total.", "Sum of terms", { kind: "bars", start: start, end: end, slope: slope, offset: offset, total: val });
  }
  /* Induction claims whose first true case is not 1. holds() is the claim, text() prints one case, start is the claim's first value. */
  var CLAIMS = {
    sq: { f: function (n) { return n * n < Math.pow(2, n); }, op: "<", l: function (n) { return n * n; }, r: function (n) { return Math.pow(2, n); }, name: "n² < 2ⁿ" },
    cube: { f: function (n) { return Math.pow(2, n) > n * n * n; }, op: ">", l: function (n) { return Math.pow(2, n); }, r: function (n) { return n * n * n; }, name: "2ⁿ > n³" },
    fact: { f: function (n) { return P.factorial(n) > Math.pow(2, n); }, op: ">", l: function (n) { return P.factorial(n); }, r: function (n) { return Math.pow(2, n); }, name: "n! > 2ⁿ" },
    tri: { f: function (n) { return Math.pow(3, n) > 2 * n + 10; }, op: ">", l: function (n) { return Math.pow(3, n); }, r: function (n) { return 2 * n + 10; }, name: "3ⁿ > 2n + 10" }
  };
  function claimCheck(cl, n) { return "Check n = " + n + ": " + cl.l(n) + " " + cl.op + " " + cl.r(n) + "."; }
  function baseSpec(id, key) {
    var cl = CLAIMS[key], m = P.claimStart(cl.f, 40), one = claimCheck(cl, 1), before = claimCheck(cl, m - 1);
    return c(id, "2.4", "Claim: " + cl.name + " for every integer n ≥ " + m + ". Which check starts the chain?", claimCheck(cl, m), [one, before],
      "The chain starts where the claim does, at n = " + m + ", and " + cl.l(m) + " " + cl.op + " " + cl.r(m) + " is true there. n = 1 is only a habit: it says nothing about n = " + m + ". n = " + (m - 1) + " is not part of the claim and the statement fails there (" + cl.l(m - 1) + " is not " + (cl.op === "<" ? "below " : "above ") + cl.r(m - 1) + ").",
      "Principle of induction", { kind: "domino", mode: "chain", base: m, n: m + 6, claim: key });
  }
  function exampleSpec(id) {
    return c(id, "2.4", "n² + n + 41 is prime for n = 1, 2, 3, 4, 5 (43, 47, 53, 61, 71). Does that prove it is prime for every n ≥ 1?", "No: five true cases never show that case k forces case k + 1.",
      ["Yes: five cases in a row is a pattern that cannot break.", "Only if the base case n = 1 is also checked."],
      "Checked cases are not a proof, because nothing says case k hands truth to case k + 1. The claim even fails at n = 40: 40² + 40 + 41 = 1681 = 41², which is not prime. An induction step has to work for every k, not only for the ones tried.",
      "Principle of induction", { kind: "domino", mode: "checked", base: 1, n: 7, reach: 5 });
  }
  function backwardsSpec(id) {
    return c(id, "2.4", "To prove 1 + 3 + 5 + ··· + (2n − 1) = n² for every n ≥ 1, a student writes: “Assume the formula holds at k + 1. Remove the last term 2k + 1 and it becomes k².” What is wrong?",
      "It assumes the case it needs to reach and runs from k + 1 down to k.", ["Nothing: with n = 1 checked, this proves every case.", "The last term at k + 1 is 2k − 1, not 2k + 1."],
      "The step may assume the claim at k and must reach k + 1. This student assumed the case still to be shown, so no domino is pushed. The forward step is k² + (2k + 1) = (k + 1)², using the claim at k. The last term at k + 1 really is 2(k + 1) − 1 = 2k + 1.",
      "Principle of induction", { kind: "domino", mode: "backwards", base: 1, n: 7 });
  }
  function hypothesisSpec(id) {
    return c(id, "2.4", "Proving that 6 divides 7ⁿ − 1 for every n ≥ 1: the base case holds (7 − 1 = 6), and the step writes 7ᵏ⁺¹ − 1 = 7(7ᵏ − 1) + 6. Which fact lets you finish?",
      "The hypothesis that 6 divides 7ᵏ − 1.", ["The base case: 6 divides 7 − 1.", "7ᵏ⁺¹ − 1 is even, so 6 divides it."],
      "The step may use the claim at k. If 6 divides 7ᵏ − 1, then 7(7ᵏ − 1) is a multiple of 6, and adding 6 keeps it one, so 6 divides 7ᵏ⁺¹ − 1. The base case is a different case and cannot stand in for k; being even is not enough, since 14 is even and 6 does not divide it. Example: k = 2 gives 7³ − 1 = 342 = 7 · 48 + 6 with 48 = 7² − 1.",
      "Principle of induction", { kind: "domino", mode: "chain", base: 1, n: 7 });
  }
  function power(letter, e) { return e === 0 ? "" : letter + (e === 1 ? "" : sup(e)); }
  function pascalSpec(id, n, k) {
    var right = P.choose(n, k), pool = [P.choose(n, k + 1), P.choose(n, k - 1), P.choose(n - 1, k), P.choose(n - 1, k - 1), right + 1], wrong = [];
    pool.forEach(function (v) { if (v !== right && v > 0 && wrong.indexOf(v) < 0 && wrong.length < 2) wrong.push(v); });
    var ans = String(right);
    return c(id, "2.5", "In (a + b)" + sup(n) + ", what is the coefficient of " + power("a", n - k) + power("b", k) + "?", ans,
      [String(wrong[0]), String(wrong[1])],
      "The exponents must add to " + n + ", so this term uses row " + n + ", position " + k + " (counting both from 0). Its coefficient is C(" + n + ", " + k + ") = " + ans + ". Pascal’s identity builds each inner entry by adding the two above it; taking a neighbour or the row above is the usual slip.", "Binomial theorem", { kind: "pascal", n: n, k: k, row: P.pascalRow(n) });
  }
  function stamps(count, value) { return count + " " + value + "-stamp" + (count === 1 ? "" : "s"); }
  function stampSpec(id, n) {
    var rep = P.stampRepresentation(n), ans = stamps(rep.four, "four") + " + " + stamps(rep.five, "five");
    return c(id, "2.6", "Can " + n + " be made from 4-value and 5-value stamps, using any number of each? Choose a construction.", ans,
      ["No: it is impossible.", stamps(rep.four + 1, "four") + " + " + stamps(rep.five, "five")],
      "A construction is " + n + " = 4·" + rep.four + " + 5·" + rep.five + ". Every amount from 12 up can be made: 12, 13, 14 and 15 are built directly, and any larger amount is a 4-stamp plus the amount 4 less, which is at least 12. That step reaches back four cases, which is why it needs strong induction.", "Strong induction", { kind: "stamps", n: n, four: rep.four, five: rep.five });
  }
  function fixed(id) {
    var list, at;
    if (id === "distance") {
      list = [intervalSpec("distance-1", 4, 2), intervalSpec("distance-2", -3, 2),
        distanceSpec("distance-3", "Which set is exactly the solution set of |x − 5| < 3?", 5, 3, ["[2, 8]", "(−∞, 2) ∪ (8, ∞)"],
          "Rule (2) gives 2 < x < 8, and the strict < keeps both ends out: (2, 8). [2, 8] answers ≤, and the two outer rays answer |x − 5| > 3. Check the end x = 8: |8 − 5| = 3, which is not below 3."),
        distanceSpec("distance-4", "Which open interval is exactly the solution set of |2x − 6| < 4?", 3, 2, ["(−1, 7)", "(2, 10)"],
          "Rule (2) gives −4 < 2x − 6 < 4. Add 6: 2 < 2x < 10. Divide every part by 2: 1 < x < 5, so (1, 5), with centre 3 and radius 2. Halving only the 6 gives (−1, 7); not halving the 6 gives (2, 10). Check the end x = 1: |2 − 6| = 4, not below 4.")];
      at = [2, 1, 3, 2];
    } else if (id === "sums") { list = [sumSpec("sum-1", 1, 4, 2, 1), sumSpec("sum-2", 2, 5, 3, -1), sumSpec("sum-3", 1, 5, 1, 0), sumSpec("sum-4", 3, 6, 2, -2)]; at = [2, 3, 1, 2]; }
    else if (id === "induction") { list = [exampleSpec("ind-1"), baseSpec("ind-2", "sq"), backwardsSpec("ind-3"), hypothesisSpec("ind-4")]; at = [2, 1, 3, 2]; }
    else if (id === "pascal") { list = [pascalSpec("pascal-1", 4, 2), pascalSpec("pascal-2", 5, 1), pascalSpec("pascal-3", 6, 3), pascalSpec("pascal-4", 7, 2)]; at = [3, 2, 1, 3]; }
    else { list = [stampSpec("stamp-1", 12), stampSpec("stamp-2", 13), stampSpec("stamp-3", 17), stampSpec("stamp-4", 22)]; at = [2, 3, 1, 2]; }
    return list.map(function (spec, i) { return place(spec, at[i]); });
  }
  function generated(id) {
    if (id === "distance") return intervalSpec("gen-distance", pick([-5, -4, -2, 1, 3, 5]), 1 + rnd(4));
    if (id === "sums") { var st = 1 + rnd(3), sl = 1 + rnd(4), off = Math.max(rnd(5) - 2, 1 - sl * st); return sumSpec("gen-sum", st, 5 + rnd(4), sl, off); }
    if (id === "induction") { var key = pick(["sq", "cube", "fact", "tri"]); return baseSpec("gen-ind", key); }
    if (id === "pascal") { var n = 4 + rnd(6); return pascalSpec("gen-pascal", n, 1 + rnd(n - 1)); }
    return stampSpec("gen-stamp", 12 + rnd(28));
  }
  function colours() {
    var s = getComputedStyle(document.body);
    return { ink: s.getPropertyValue("--ink").trim() || "#17202b", line: s.getPropertyValue("--line").trim() || "#9aa7b5", blue: s.getPropertyValue("--fau-mark").trim() || "#1764aa", paper: s.getPropertyValue("--paper").trim() || "#fff" };
  }
  function draw(canvas, scene, progress, guess) {
    if (!canvas || !canvas.getContext) return;
    var rect = canvas.getBoundingClientRect(), w = Math.max(300, rect.width || 600), h = Math.max(220, rect.height || 300), dpr = window.devicePixelRatio || 1, ctx = canvas.getContext("2d"), co = colours(), H = h - 72, mid = w / 2;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h); ctx.fillStyle = co.paper; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = co.line; ctx.fillStyle = co.ink; ctx.lineWidth = 2; ctx.font = "600 15px sans-serif";
    function line(x1, y1, x2, y2, col, width) { ctx.strokeStyle = col || co.ink; ctx.lineWidth = width || 2; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
    function text(t, x, y, col) { ctx.fillStyle = col || co.ink; ctx.fillText(String(t), x, y); }
    // The student's prediction stays on screen above the stage note, wrapped to two lines.
    if (guess) {
      ctx.font = "600 14px sans-serif";
      var words = ("Your prediction: " + guess).split(" "), rows = [""], at = 0;
      words.forEach(function (word) { var tryRow = rows[at] ? rows[at] + " " + word : word; if (rows[at] && ctx.measureText(tryRow).width > w - 36) { rows.push(word); at++; } else rows[at] = tryRow; });
      rows.slice(0, 2).forEach(function (row, i) { text(row, 18, h - 58 + i * 18, co.ink); });
      ctx.font = "600 15px sans-serif";
    }
    if (scene.kind === "line") {
      var left = 44, right = w - 42, y = H * .55, span = scene.span || 6, sx = (right - left) / (2 * span), centreX = mid + scene.a * sx, x1 = centreX - scene.r * sx * progress, x2 = centreX + scene.r * sx * progress;
      text("open ends: the boundary is excluded", 18, 30);
      line(left, y, right, y);
      if (progress > 0) { line(x1, y, x2, y, co.blue, 8); line(x1, y - 10, x1, y + 10, co.blue); line(x2, y - 10, x2, y + 10, co.blue); }
      ctx.beginPath(); ctx.arc(centreX, y, 7, 0, 2 * PI); ctx.fillStyle = co.blue; ctx.fill();
      text("a = " + fmt(scene.a), centreX - 24, y - 22);
      if (progress >= 1) { text("left end " + fmt(scene.a - scene.r), x1 - 38, y + 36); text("right end " + fmt(scene.a + scene.r), x2 - 38, y + 36); }
    } else if (scene.kind === "bars") {
      var count = scene.end - scene.start + 1, bw = Math.min(48, (w - 50) / count - 8), max = scene.slope * scene.end + scene.offset, shownTotal = 0, yb = H - 34;
      for (var j = 0; j < count; j++) { var v = scene.slope * (scene.start + j) + scene.offset, bh = (yb - 56) * v / max, x = 25 + j * (bw + 8), shown = (j + 1) / count <= progress; if (shown) shownTotal += v; ctx.fillStyle = shown ? co.blue : co.line; ctx.globalAlpha = shown ? 1 : .22; ctx.fillRect(x, yb - bh, bw, bh); ctx.globalAlpha = 1; text(v, x + 4, yb + 18); }
      text("running total = " + shownTotal, 22, 34);
    } else if (scene.kind === "domino") {
      var total = 7, gap = (w - 60) / total, baseY = H * .72, mode = scene.mode || "chain", reach = mode === "checked" ? scene.reach : mode === "backwards" ? 0 : total;
      if (mode === "checked") { text("Tried by hand: n = " + scene.base + " to " + (scene.base + reach - 1), 24, 30); text("No link from case " + (scene.base + reach - 1) + " to case " + (scene.base + reach), 24, 56); }
      else if (mode === "backwards") { text("The proof starts at case k + 1 and works down", 24, 30); text("Nothing pushes the first domino", 24, 56); }
      else { text("First case: n = " + scene.base + " is checked", 24, 30); text("Link: each case hands the claim on", 24, 56); }
      for (var d = 0; d < total; d++) {
        var down = d < reach && progress > d / total;
        ctx.save(); ctx.translate(28 + d * gap, baseY); ctx.rotate(down ? .58 : 0); ctx.fillStyle = down ? co.blue : co.line; ctx.fillRect(-6, -52, 12, 52); ctx.restore();
        text(scene.base + d, 22 + d * gap, baseY + 22, d === 0 ? co.blue : co.ink);
        if (mode === "backwards" && d > 0) { var ax = 28 + d * gap - gap * .45, ay = baseY - 26; line(ax, ay, ax - gap * .4, ay, co.ink, 2); line(ax - gap * .4, ay, ax - gap * .4 + 7, ay - 5, co.ink, 2); line(ax - gap * .4, ay, ax - gap * .4 + 7, ay + 5, co.ink, 2); }
      }
    } else if (scene.kind === "pascal") {
      var built = Math.floor(scene.n * progress), colW = Math.min(46, (w - 40) / (scene.n + 1)), rowH = Math.min(28, (H - 54) / scene.n);
      ctx.font = "600 " + (colW < 38 ? 12 : 15) + "px sans-serif"; ctx.textAlign = "center";
      for (var r = 0; r <= built; r++) for (var k = 0; k <= r; k++) { var tx = mid + (k - r / 2) * colW, ty = 24 + r * rowH; text(P.choose(r, k), tx, ty, r === scene.n && k === scene.k ? co.blue : co.ink); }
      ctx.font = "600 15px sans-serif"; ctx.textAlign = "left";
      text(progress >= 1 ? "row " + scene.n + ", position " + scene.k + ": " + P.choose(scene.n, scene.k) : "Building row " + scene.n, 20, H - 8);
    } else {
      text("Stamps worth 4 and 5", 22, 30); text(progress >= 1 ? scene.n + " = 4 × " + scene.four + " + 5 × " + scene.five : "Target: " + scene.n, 22, 58);
      var perRow = Math.max(1, Math.floor((w - 30) / 56));
      for (var q = 0; q < Math.floor((scene.four + scene.five) * progress); q++) { var xq = 22 + (q % perRow) * 56, yq = 76 + Math.floor(q / perRow) * 46; ctx.fillStyle = q < scene.four ? co.blue : co.ink; ctx.fillRect(xq, yq, 46, 34); text(q < scene.four ? "4" : "5", xq + 17, yq + 23, co.paper); }
    }
  }
  function register(id, title, section) {
    var exp = document.querySelector('[data-experiment="' + id + '"]'), canvas = exp && exp.querySelector("canvas"), handles = exp && exp.querySelector("svg.handles"), form = exp && exp.querySelector("form.controls"), current = null, prog = 0, shownGuess = null;
    function paint() {
      var scene = current || fixed(id)[0].scene;
      draw(canvas, scene, prog, shownGuess);
      if (handles && stage && id === "distance") placeHandle();
      if (id === "distance" && form && scene.kind === "line") {
        var control = form.querySelector("[data-control]"), output = form.querySelector("output");
        if (control) control.value = String(scene.a);
        if (output) output.textContent = fmt(scene.a);
      }
    }
    /* The number-line centre: the stage owns the pointer (nearest handle within 30 px, as LAB-I2); the SVG circle is for keyboard focus and screen readers. */
    var stage = exp && exp.querySelector(".stage"), node = null, drag = null, explore = false;
    function centreXY() {
      var b = stage.getBoundingClientRect(), w = Math.max(300, b.width), span = current.span || 6;
      return { x: w / 2 + current.a * ((w - 86) / (2 * span)), y: (Math.max(220, b.height) - 72) * .55, unit: (w - 86) / (2 * span), left: b.left, top: b.top };
    }
    function setCentre(a) { current.a = Math.max(-6, Math.min(6, Math.round(a))); paint(); }
    function placeHandle() {
      var on = explore && current && current.kind === "line";
      if (!node) {
        node = document.createElementNS(NS, "circle"); node.setAttribute("r", "13"); node.setAttribute("tabindex", "0"); node.setAttribute("role", "slider"); node.setAttribute("aria-label", "Interval centre a; left and right arrow keys move it, Shift for two steps");
        node.setAttribute("aria-valuemin", "-6"); node.setAttribute("aria-valuemax", "6"); handles.appendChild(node);
        node.addEventListener("keydown", function (e) { if (!explore || !current || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return; e.preventDefault(); setCentre(current.a + (e.key === "ArrowLeft" ? -1 : 1) * (e.shiftKey ? 2 : 1)); node.focus({ preventScroll: true }); });
        stage.addEventListener("pointerdown", function (e) { if (!explore || !current || drag) return; var g = centreXY(); if (Math.hypot(e.clientX - g.left - g.x, e.clientY - g.top - g.y) > 30) return; e.preventDefault(); try { stage.setPointerCapture(e.pointerId); } catch (err) {} drag = e.pointerId; node.focus({ preventScroll: true }); });
        stage.addEventListener("pointermove", function (e) { if (drag !== e.pointerId || !current) return; var g = centreXY(); setCentre(current.a + (e.clientX - g.left - g.x) / g.unit); });
        ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (name) { stage.addEventListener(name, function (e) { if (drag === e.pointerId) drag = null; }); });
      }
      stage.classList.toggle("can-grab", on); node.style.display = on ? "" : "none"; node.setAttribute("tabindex", on ? "0" : "-1");
      if (!on) return;
      var g = centreXY(); node.setAttribute("cx", String(g.x)); node.setAttribute("cy", String(g.y)); node.setAttribute("aria-valuenow", String(current.a)); node.setAttribute("aria-valuetext", "centre " + fmt(current.a));
    }
    function specChallenge(s) { return { id: s.id, short: s.short, ref: s.ref, prompt: s.prompt, options: s.options, answer: s.answer, why: s.why, rule: s.rule, data: Object.assign({}, s.scene),
      stage: function () { explore = false; current = Object.assign({}, s.scene); prog = 0; shownGuess = null; paint(); }, preview: function (key) { shownGuess = key; paint(); }, reveal: function () { return Lab.tween(1500, function (t) { prog = t; paint(); }); } }; }
    var challenges = fixed(id).map(specChallenge);
    Lab.experiment({ id: id, title: title, card: exp.querySelector(".challenge"), lock: function () {}, setup: function (x) { x.stage(); },
      sandbox: function () {
        var defaults = { distance: { kind: "line", a: 0, r: 3, span: 10 }, sums: { kind: "bars", start: 1, end: 6, slope: 2, offset: 1, total: P.sumRange(1, 6, function (k) { return 2 * k + 1; }) }, induction: { kind: "domino", base: 1, n: 6 }, pascal: { kind: "pascal", n: 5, k: 2, row: P.pascalRow(5) }, stamps: { kind: "stamps", n: 20, four: P.stampRepresentation(20).four, five: P.stampRepresentation(20).five } };
        explore = true; current = Object.assign({}, defaults[id]); prog = 1; shownGuess = null; paint();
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
  register("stamps", "2.6 Strong induction", "2.6");
})();
