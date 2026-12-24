/* Mathematics Chapter 1 lab: logic and sets. Needs js/maths/ch1-physics.js (MATHS1) and js/lab.js (Lab).
   Every truth value, set and count on the page, in the pictures, the options and the explanations, comes from MATHS1. */
(function () {
  "use strict";
  var P = window.MATHS1;
  var RULE = {
    "Conditional": "#rule-conditional",
    "Connectives": "#rule-connectives",
    "Contrapositive rule": "#rule-contrapositive",
    "Conditional as “or”": "#rule-conditional-or",
    "Negated conditional": "#rule-negated-conditional",
    "De Morgan, and": "#rule-demorgan-and",
    "De Morgan, or": "#rule-demorgan-or",
    "Quantified statements": "#rule-quantified-statements",
    "Negating “for every”": "#rule-negating-for-every",
    "Negating “there exists”": "#rule-negating-for-every",
    "Set operations": "#rule-set-operations",
    "De Morgan, union": "#rule-demorgan-union",
    "Power set count": "#rule-power-set-count",
    "Product count": "#rule-product-count"
  };
  var TEST = {
    union: "x ∈ A or x ∈ B", intersection: "x ∈ A and x ∈ B", difference: "x ∈ A and x ∉ B", reverse: "x ∈ B and x ∉ A",
    complement: "x ∉ A", complementUnion: "x ∉ A and x ∉ B", unionOfComplements: "x ∉ A or x ∉ B"
  };
  var U = [1, 2, 3, 4, 5, 6];
  var MEMBERS_A = ["p", "q", "r", "s", "t"], FIRST = [1, 2, 3, 4, 5], SECOND = ["w", "x", "y", "z"];

  /* ---------- helpers ---------- */
  function el(tag, cls, text, parent) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function pick(list) { return list[rnd(list.length)]; }
  function shuffle(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function V(s) { return "<var>" + s + "</var>"; }
  function tv(b) { return b ? "T" : "F"; }
  function word(b) { return b ? "True" : "False"; }
  function subset(list, keep) { return list.filter(function () { return Math.random() < keep; }); }
  // names[0] is the answer; `at` is where it sits in the displayed list, set by hand so the place varies
  function rule(answer, others, at) {
    var list = others.slice(0, 2);
    list.splice(Math.min(at, list.length), 0, answer);
    return { options: list, answer: answer, href: RULE[answer] };
  }
  function place(answer, wrong, at) {
    var list = wrong.slice();
    list.splice(Math.min(at, list.length), 0, answer);
    return list;
  }
  function pairs(list) { return list.map(function (x) { return [x, x]; }); }
  var TRUE_FIRST = pairs(["True", "False"]), FALSE_FIRST = pairs(["False", "True"]);

  /* ---------- the four pictures. Each draws a model at step k of steps(model); a guess shows beside the result ---------- */
  function badge(stage, guess) {
    if (guess) el("p", "logic-guess", "Your prediction: " + guess, stage);
  }
  function note(stage, text) { el("p", "stage-result", text, stage); }

  // Truth table: four rows fill in one by one, then the row of the case lights up.
  function tableSteps() { return 5; }
  function drawTable(stage, m, k, guess) {
    var full = k >= 5, t, head, body;
    stage.textContent = "";
    el("p", "stage-lead", m.lead, stage);
    var wrap = el("div", "logic-scroll", null, stage);
    t = el("table", "logic-table", null, wrap);
    el("caption", null, "Truth table, T for true and F for false", t);
    head = el("tr", null, null, el("thead", null, null, t));
    ["P", "Q"].concat(m.cols).forEach(function (h) { el("th", h === m.target ? "target" : "", h, head).scope = "col"; });
    body = el("tbody", null, null, t);
    P.ROWS.forEach(function (r, i) {
      var tr = el("tr", i === m.row ? "given" + (full ? " hit" : "") : "", null, body);
      [r[0], r[1]].forEach(function (b) { el("td", "v " + (b ? "t" : "f"), tv(b), tr); });
      m.cols.forEach(function (name) {
        var shown = i < k, v = P.truthRow(name, r[0], r[1]);
        el("td", "v " + (shown ? (v ? "t" : "f") : "u") + (name === m.target ? " target" : ""), shown ? tv(v) : "?", tr);
      });
    });
    note(stage, full ? m.result : "Predict first. After Reveal the whole table fills in and your row lights up.");
    badge(stage, guess);
  }
  function tableModel(d) {
    var row = P.rowIndex(d.p, d.q), v = P.truthRow(d.target, d.p, d.q);
    var parts = d.cols.map(function (c) { return c + " = " + tv(P.truthRow(c, d.p, d.q)); });
    return { lead: "Your row: P = " + tv(d.p) + ", Q = " + tv(d.q), cols: d.cols, target: d.target, row: row, value: v,
      result: "Row " + (row + 1) + " (P = " + tv(d.p) + ", Q = " + tv(d.q) + "): " + parts.join(", ") + "." };
  }

  // Quantifier: the domain is scanned left to right and stops at the first value that decides the claim.
  function quantSteps(m) { return m.res.stop + 2; }
  function claimText(kind, pred) {
    var core = { all: "for every x in D, ", some: "for some x in D, ", notall: "not (for every x in D, ", notsome: "not (for some x in D, " }[kind];
    return core + pred + (kind.indexOf("not") === 0 ? ")" : "");
  }
  function quantModel(d) {
    var res = P.quantify(d.kind, d.domain, d.pred), universal = d.kind === "all" || d.kind === "notall", at = d.domain[res.stop], line;
    if (universal) line = res.decided ? "x = " + at + " fails the test. That single failure breaks “for every”, so the scan stops." : "No value fails, so “for every” stands.";
    else line = res.decided ? "x = " + at + " passes the test. That single success settles “for some”, so the scan stops." : "No value passes, so “for some” fails.";
    if (d.kind === "notall" || d.kind === "notsome") line += " Its negation is " + word(res.truth).toLowerCase() + ".";
    return { lead: "D = " + P.fmtSet(d.domain) + " · test: " + d.pred, domain: d.domain, res: res, result: line + " The claim is " + word(res.truth).toLowerCase() + "." };
  }
  function drawQuant(stage, m, k, guess) {
    stage.textContent = "";
    el("p", "stage-lead", m.lead, stage);
    var board = el("div", "logic-board", null, stage);
    m.domain.forEach(function (x, i) {
      var seen = i < k && i <= m.res.stop, skipped = k >= quantSteps(m) && i > m.res.stop;
      var cls = "logic-cell" + (seen ? (m.res.values[i] ? " pass" : " fail") : skipped ? " skip" : "") + (seen && i === m.res.stop && m.res.decided ? " found" : "");
      var c = el("span", cls, null, board);
      el("b", null, "x = " + x, c);
      el("span", null, seen ? (m.res.values[i] ? "✓ passes" : "✗ fails") : skipped ? "not needed" : "?", c);
    });
    note(stage, k >= quantSteps(m) ? m.result : "Predict first. After Reveal the values are tested one at a time and the scan stops when the claim is decided.");
    badge(stage, guess);
  }

  // Sets: each element of U is tested in turn and joins the result or not.
  function setSteps(m) { return m.u.length + 1; }
  function setModel(d) {
    var out = P.setOp(d.op, d.u, d.a, d.b), name = P.SETOP[d.op][0];
    return { u: d.u, a: d.a, b: d.b, op: d.op, out: out,
      lead: "U = " + P.fmtSet(d.u) + " · A = " + P.fmtSet(d.a) + " · B = " + P.fmtSet(d.b) + " · test for " + name + ": " + TEST[d.op],
      result: name + " = " + P.fmtSet(out) + "." };
  }
  function drawSets(stage, m, k, guess) {
    stage.textContent = "";
    el("p", "stage-lead", m.lead, stage);
    var board = el("div", "logic-board sets", null, stage);
    m.u.forEach(function (x, i) {
      var inA = m.a.indexOf(x) >= 0, inB = m.b.indexOf(x) >= 0, tested = i < k, inOut = m.out.indexOf(x) >= 0;
      var c = el("span", "logic-cell" + (tested ? (inOut ? " pass" : " fail") : ""), null, board);
      el("b", null, String(x), c);
      el("span", null, (inA ? "A" : "") + (inA && inB ? " " : "") + (inB ? "B" : "") || "neither", c);
      if (tested) el("span", null, inOut ? "✓ in" : "✗ out", c);
    });
    note(stage, k >= setSteps(m) ? m.result : "Predict first. After Reveal each element is tested and the ones that pass are kept.");
    badge(stage, guess);
  }

  // Counting: the subsets or the pairs appear one by one and are counted.
  function listOf(d) {
    if (d.kind === "subsets") return P.subsets(MEMBERS_A.slice(0, d.n)).map(function (s) { return s.length ? "{" + s.join(",") + "}" : "∅"; });
    return P.pairs(FIRST.slice(0, d.n), SECOND.slice(0, d.m)).map(function (p) { return "(" + p[0] + "," + p[1] + ")"; });
  }
  function countModel(d) {
    var c = P.counts(d.n, d.m), items = listOf(d), subsets = d.kind === "subsets", total = subsets ? c.subsets : c.pairs;
    var product = subsets ? new Array(d.n).fill(2).join(" × ") : d.n + " × " + d.m;
    return { kind: d.kind, items: items, n: d.n, m: d.m, total: total,
      lead: subsets ? "A = " + P.fmtSet(MEMBERS_A.slice(0, d.n)) + " · each member is in or out of a subset" : "A = " + P.fmtSet(FIRST.slice(0, d.n)) + " · B = " + P.fmtSet(SECOND.slice(0, d.m)) + " · pairs (a, b)",
      result: product + " = " + total + (subsets ? " subsets" : " ordered pairs") + "." };
  }
  function countSteps(m) { return m.items.length + 1; }
  function drawCount(stage, m, k, guess) {
    stage.textContent = "";
    el("p", "stage-lead", m.lead, stage);
    var board = el("div", "logic-board count" + (m.kind === "pairs" ? " grid" : ""), null, stage);
    if (m.kind === "pairs") board.style.gridTemplateColumns = "repeat(" + m.m + ", minmax(0, 1fr))";
    m.items.forEach(function (s, i) { if (i < k) el("span", "logic-cell pass", s, board); });
    el("p", "stage-note", Math.min(k, m.items.length) + " of " + m.items.length + " listed", stage);
    note(stage, k >= countSteps(m) ? m.result : "Predict first. After Reveal every " + (m.kind === "subsets" ? "subset" : "pair") + " is listed and counted.");
    badge(stage, guess);
  }

  var KIND = {
    logic: { model: tableModel, draw: drawTable, steps: tableSteps },
    equivalent: { model: tableModel, draw: drawTable, steps: tableSteps },
    quantifiers: { model: quantModel, draw: drawQuant, steps: quantSteps },
    sets: { model: setModel, draw: drawSets, steps: setSteps },
    counting: { model: countModel, draw: drawCount, steps: countSteps }
  };

  /* ---------- the questions. Every answer is computed from the physics module ---------- */
  function rowText(d) { return "At P = " + tv(d.p) + ", Q = " + tv(d.q) + ": " + d.cols.map(function (c) { return V(c) + " = " + tv(P.truthRow(c, d.p, d.q)); }).join(", ") + "."; }
  function logicWhy(d) {
    var v = P.truthRow(d.target, d.p, d.q), lesson = {
      "P ⇒ Q": d.p && !d.q ? "This is the one row that breaks the promise: the hypothesis happens and the conclusion fails." : d.p ? "The hypothesis happens and the conclusion holds, so the promise is kept." : "The hypothesis is false, so the promise is never tested and the conditional stays true, whatever " + V("Q") + " is.",
      "P ∧ Q": "“And” is true only when both parts are true.",
      "P ∨ Q": d.p && d.q ? "This “or” is inclusive: when both parts hold it still holds, and it fails only when both parts fail." : "“Or” fails only when both parts fail.",
      "P ⇔ Q": d.p === d.q ? "A biconditional is true whenever the two sides match, even when both are false." : "A biconditional is false when the two sides differ."
    }[d.target];
    return rowText(d) + " " + lesson;
  }
  function challengeOf(kind, s) {
    var K = KIND[kind], st = { model: null, k: 0, guess: null };
    function stage() { return document.querySelector('[data-experiment="' + kind + '"] .stage'); }
    function paint() { K.draw(stage(), st.model, st.k, st.guess); }
    var c = {
      id: s.id, short: s.short, ref: s.ref, prompt: s.prompt, options: s.options, answer: s.answer, why: s.why, rule: s.rule, data: s.data,
      stage: function () { st.model = K.model(s.data); st.k = 0; st.guess = null; paint(); },
      preview: function (key) { st.guess = key; paint(); },
      reveal: function () {
        return Lab.tween(1500, function (t) { st.k = Math.round(t * K.steps(st.model)); paint(); });
      }
    };
    return c;
  }

  function logicSpec(id, short, prompt, op, p, q, options, rl) {
    var d = { target: op, cols: [op], p: p, q: q };
    return { id: id, short: short, ref: "1.1", prompt: prompt, data: d, options: options, answer: word(P.truthRow(op, p, q)), why: logicWhy(d), rule: rl };
  }
  var LOGIC_RULES = ["Conditional", "Connectives"];
  function logicFixed() {
    return [
      logicSpec("false-antecedent", "P ⇒ Q with P false", "The promise P ⇒ Q reads “If you finish the form, you get a receipt.” You never finish the form and you get no receipt. Is P ⇒ Q true or false?", "P ⇒ Q", false, false, FALSE_FIRST, rule("Conditional", LOGIC_RULES.slice(1), 0)),
      logicSpec("broken-promise", "P ⇒ Q with P true, Q false", "Same promise: “If you finish the form, you get a receipt.” This time you finish the form and no receipt arrives. Is P ⇒ Q true or false?", "P ⇒ Q", true, false, FALSE_FIRST, rule("Conditional", LOGIC_RULES.slice(1), 1)),
      logicSpec("inclusive-or", "P ∨ Q with both true", "P: “the soup is hot”. Q: “the soup is salty”. The soup is both hot and salty. Is P ∨ Q, “hot or salty”, true or false?", "P ∨ Q", true, true, TRUE_FIRST, rule("Connectives", LOGIC_RULES.slice(0, 1), 1)),
      logicSpec("iff-both-false", "P ⇔ Q with both false", "P: “the door is open”. Q: “the alarm is on”. The door is shut and the alarm is off. Is P ⇔ Q true or false?", "P ⇔ Q", false, false, FALSE_FIRST, rule("Connectives", LOGIC_RULES.slice(0, 1), 0))
    ];
  }
  function logicGen() {
    var op = pick(["P ⇒ Q", "P ∧ Q", "P ∨ Q", "P ⇔ Q"]), p = Math.random() < 0.5, q = Math.random() < 0.5;
    var s = logicSpec("gen-logic", "generated " + op, "P is " + (p ? "true" : "false") + " and Q is " + (q ? "true" : "false") + ". Is " + op + " true or false?", op, p, q,
      shuffle(TRUE_FIRST), rule(op === "P ⇒ Q" ? "Conditional" : "Connectives", op === "P ⇒ Q" ? ["Connectives"] : ["Conditional"], rnd(2)));
    return s;
  }

  function equivSpec(id, short, prompt, cols, target, p, q, options, lesson, rl) {
    var d = { target: target, cols: cols, p: p, q: q };
    return { id: id, short: short, ref: "1.3", prompt: prompt, data: d, options: options, answer: word(P.truthRow(target, p, q)), why: rowText(d) + " " + lesson, rule: rl };
  }
  var EQ_RULES = ["Contrapositive rule", "Conditional as “or”", "Negated conditional", "De Morgan, and", "De Morgan, or"];
  var EQ_RULE_OF = { "¬P ∨ Q": "Conditional as “or”", "Q ⇒ P": "Contrapositive rule", "¬Q ⇒ ¬P": "Contrapositive rule", "¬(P ∧ Q)": "De Morgan, and", "¬P ∨ ¬Q": "De Morgan, and",
    "¬(P ∨ Q)": "De Morgan, or", "¬P ∧ ¬Q": "De Morgan, or", "¬(P ⇒ Q)": "Negated conditional", "P ∧ ¬Q": "Negated conditional" };
  function eqRule(answer, at) { return rule(answer, EQ_RULES.filter(function (r) { return r !== answer; }), at); }
  function equivFixed() {
    return [
      equivSpec("converse", "the converse at P = T, Q = F", "P ⇒ Q is false when P = T and Q = F. At that same row, is the converse Q ⇒ P true or false?", ["P ⇒ Q", "Q ⇒ P"], "Q ⇒ P", true, false, TRUE_FIRST,
        "Here the conditional is false but its converse is true, so reversing a conditional changes the claim. Only the contrapositive " + V("¬Q ⇒ ¬P") + ", which reverses and negates, always matches " + V("P ⇒ Q") + ".", eqRule("Contrapositive rule", 0)),
      equivSpec("negated-and", "¬(P ∧ Q) at P = T, Q = T", "At P = T and Q = T, is ¬(P ∧ Q) true or false?", ["P ∧ Q", "¬(P ∧ Q)", "¬P ∨ ¬Q"], "¬(P ∧ Q)", true, true, TRUE_FIRST,
        "¬(P ∧ Q) is true as soon as one part is false, which is what " + V("¬P ∨ ¬Q") + " says (De Morgan). With both parts true it is false. Negating each part but keeping “and” is the slip.", eqRule("De Morgan, and", 1)),
      equivSpec("or-form", "¬P ∨ Q at P = F, Q = F", "At P = F and Q = F, is ¬P ∨ Q true or false?", ["¬P ∨ Q", "P ⇒ Q"], "¬P ∨ Q", false, false, TRUE_FIRST,
        "With P false, ¬P is true, so the “or” is true whatever " + V("Q") + " is. Its column matches " + V("P ⇒ Q") + " row for row, so a conditional can be rewritten as “not P, or Q”.", eqRule("Conditional as “or”", 0)),
      equivSpec("negated-conditional", "¬(P ⇒ Q) at P = T, Q = F", "At P = T and Q = F, is ¬(P ⇒ Q) true or false?", ["P ⇒ Q", "¬(P ⇒ Q)", "P ∧ ¬Q"], "¬(P ⇒ Q)", true, false, FALSE_FIRST,
        "The conditional is false in that row, so its negation is true. The negation is " + V("P ∧ ¬Q") + ", the one row where the promise breaks, not another conditional.", eqRule("Negated conditional", 2))
    ];
  }
  var EQ_FORMULAS = ["¬P ∨ Q", "Q ⇒ P", "¬Q ⇒ ¬P", "¬(P ∧ Q)", "¬P ∨ ¬Q", "¬(P ∨ Q)", "¬P ∧ ¬Q", "¬(P ⇒ Q)", "P ∧ ¬Q"];
  function equivGen() {
    var f = pick(EQ_FORMULAS), p = Math.random() < 0.5, q = Math.random() < 0.5, same = P.sameFormula(f, "P ⇒ Q");
    return equivSpec("gen-equivalent", "generated " + f, "At P = " + tv(p) + " and Q = " + tv(q) + ", is " + f + " true or false?", ["P ⇒ Q", f], f, p, q, shuffle(TRUE_FIRST),
      same ? f + " is equivalent to " + V("P ⇒ Q") + ": its column matches row for row." : f + " is not equivalent to " + V("P ⇒ Q") + ": the columns differ in at least one row.",
      eqRule(EQ_RULE_OF[f], rnd(3)));
  }

  function quantSpec(id, short, d, options, lesson, rl) {
    var res = P.quantify(d.kind, d.domain, d.pred);
    return { id: id, short: short, ref: "1.4", prompt: "Domain D = " + P.fmtSet(d.domain) + ". Is “" + claimText(d.kind, d.pred) + "” true or false?", data: d, options: options, answer: word(res.truth),
      why: lesson(d, res, d.domain[res.stop]), rule: rl };
  }
  var Q_RULES = ["Quantified statements", "Negating “for every”", "Negating “there exists”"];
  function qRule(answer, at) { return rule(answer, Q_RULES.filter(function (r) { return r !== answer; }), at); }
  function quantWhy(d, res, at) {
    var universal = d.kind === "all" || d.kind === "notall";
    var scan = res.decided ? "The scan stops at " + V("x") + " = " + at + "." : "The scan checks all " + d.domain.length + " values.";
    var core = universal ? (res.decided ? "“For every” needs all values to pass, so one failing value breaks it." : "“For every” holds when no value fails.") : (res.decided ? "“For some” needs one value to pass, and this one does." : "“For some” fails when every value fails.");
    var neg = d.kind === "notall" ? " The negation of “for every” is “for some value the test fails”, so it holds exactly when a counterexample exists." : d.kind === "notsome" ? " The negation of “for some” is “for every value the test fails”." : "";
    return scan + " " + core + neg;
  }
  function quantFixed() {
    return [
      quantSpec("all-pass", "∀ with every value passing", { kind: "all", domain: [3, 6, 9, 12, 15], pred: "x is a multiple of 3" }, TRUE_FIRST, quantWhy, qRule("Quantified statements", 0)),
      quantSpec("one-counterexample", "∀ with one failing value", { kind: "all", domain: [1, 2, 3, 4, 5], pred: "x² > x" }, TRUE_FIRST, quantWhy, qRule("Negating “for every”", 1)),
      quantSpec("no-witness", "∃ with no witness", { kind: "some", domain: [1, 2, 3, 4], pred: "x² = 10" }, FALSE_FIRST, quantWhy, qRule("Negating “there exists”", 2)),
      quantSpec("negated-every", "¬∀ with a counterexample", { kind: "notall", domain: [1, 3, 5, 7], pred: "x < 5" }, FALSE_FIRST, quantWhy, qRule("Negating “for every”", 0))
    ];
  }
  function quantGen() {
    var kind = pick(["all", "some", "notall", "notsome"]), domain = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4).sort(function (x, y) { return x - y; });
    var d = { kind: kind, domain: domain, pred: pick(P.PREDICATES) };
    var s = quantSpec("gen-quantifier", "generated " + kind, d, shuffle(TRUE_FIRST), quantWhy, qRule(kind === "all" ? "Quantified statements" : kind === "notsome" || kind === "some" ? "Negating “there exists”" : "Negating “for every”", rnd(3)));
    return s;
  }

  function setPrompt(d) { return "U = " + P.fmtSet(d.u) + ", A = " + P.fmtSet(d.a) + ", B = " + P.fmtSet(d.b) + ". Which set is " + P.SETOP[d.op][0] + "?"; }
  function setWhy(d, wrong) {
    var out = P.setOp(d.op, d.u, d.a, d.b), name = P.SETOP[d.op][0];
    return "Go through U and keep " + V("x") + " when " + TEST[d.op] + ". That keeps " + name + " = " + P.fmtSet(out) + ". The other two options are the results of " + wrong.map(function (w) { return P.SETOP[w][0] + " (" + P.fmtSet(P.setOp(w, d.u, d.a, d.b)) + ")"; }).join(" and ") + ", which test something else.";
  }
  function setSpec(id, short, d, wrong, at, rl) {
    var answer = P.fmtSet(P.setOp(d.op, d.u, d.a, d.b)), sets = place(d.op, wrong, at).map(function (op) { return P.fmtSet(P.setOp(op, d.u, d.a, d.b)); });
    return { id: id, short: short, ref: "1.5", prompt: setPrompt(d), data: d, options: pairs(sets), answer: answer, why: setWhy(d, wrong), rule: rl };
  }
  var S_RULES = ["Set operations", "De Morgan, union"];
  function setsFixed() {
    var A = [2, 3, 6], B = [3, 4, 6];
    return [
      setSpec("union", "A ∪ B", { u: U, a: A, b: B, op: "union" }, ["intersection", "difference"], 1, rule("Set operations", ["De Morgan, union"], 0)),
      setSpec("intersection", "A ∩ B", { u: U, a: A, b: B, op: "intersection" }, ["union", "difference"], 2, rule("Set operations", ["De Morgan, union"], 1)),
      setSpec("difference", "A − B", { u: U, a: A, b: B, op: "difference" }, ["intersection", "reverse"], 0, rule("Set operations", ["De Morgan, union"], 0)),
      setSpec("de-morgan-union", "(A ∪ B)ᶜ", { u: U, a: A, b: B, op: "complementUnion" }, ["unionOfComplements", "union"], 1, rule("De Morgan, union", ["Set operations"], 1))
    ];
  }
  var SET_OPS = ["union", "intersection", "difference", "reverse", "complement", "complementUnion", "unionOfComplements"];
  function setsGen() {
    for (var tries = 0; tries < 60; tries++) {
      var a = subset(U, 0.5), b = subset(U, 0.5), op = pick(SET_OPS);
      var answer = P.fmtSet(P.setOp(op, U, a, b)), seen = [answer], wrong = [];
      if (a.length < 2 || b.length < 2) continue;
      shuffle(SET_OPS).forEach(function (w) {
        var text = P.fmtSet(P.setOp(w, U, a, b));
        if (w !== op && seen.indexOf(text) < 0 && wrong.length < 2) { seen.push(text); wrong.push(w); }
      });
      if (wrong.length < 2 || P.setOp(op, U, a, b).length === 0) continue;
      return setSpec("gen-set", "generated " + P.SETOP[op][0], { u: U, a: a, b: b, op: op }, wrong, rnd(3),
        rule(op === "complementUnion" ? "De Morgan, union" : "Set operations", [op === "complementUnion" ? "Set operations" : "De Morgan, union"], rnd(2)));
    }
    return setsFixed()[0];
  }

  // wrong: [[value, what the slip did], ...]; the explanation names each slip beside its number
  function countSpec(id, short, d, wrong, at) {
    var c = P.counts(d.n, d.m), subsets = d.kind === "subsets", total = subsets ? c.subsets : c.pairs;
    var list = place(total, wrong.map(function (w) { return w[0]; }), at);
    var prompt = subsets ? "A = " + P.fmtSet(MEMBERS_A.slice(0, d.n)) + ". How many subsets does A have?"
      : "A = " + P.fmtSet(FIRST.slice(0, d.n)) + " and B = " + P.fmtSet(SECOND.slice(0, d.m)) + ". How many ordered pairs are in A × B?";
    var slips = " The other options come from " + wrong.map(function (w) { return w[1] + " (" + w[0] + ")"; }).join(" and ") + ".";
    var why = subsets ? "Each of the " + d.n + " members either goes into a subset or stays out, and the choices multiply: " + new Array(d.n).fill(2).join(" × ") + " = " + total + ", counting ∅ and A itself." + slips
      : "Each of the " + d.n + " first coordinates pairs with all " + d.m + " second coordinates: " + d.n + " × " + d.m + " = " + total + "." + slips;
    return { id: id, short: short, ref: "1.6", prompt: prompt, data: d, options: pairs(list.map(String)), answer: String(total), why: why,
      rule: rule(subsets ? "Power set count" : "Product count", [subsets ? "Product count" : "Power set count"], at === 0 ? 1 : 0) };
  }
  function countFixed() {
    return [
      countSpec("subsets-four", "subsets of a 4-member set", { kind: "subsets", n: 4, m: 0 }, [[8, "adding 2 per member"], [14, "leaving out ∅ and A"]], 1),
      countSpec("pairs-two-three", "pairs from 2 and 3 members", { kind: "pairs", n: 2, m: 3 }, [[8, "raising 2 to the power 3"], [5, "adding the sizes"]], 2),
      countSpec("subsets-five", "subsets of a 5-member set", { kind: "subsets", n: 5, m: 0 }, [[25, "squaring the number of members"], [10, "adding 2 per member"]], 0),
      countSpec("pairs-three-four", "pairs from 3 and 4 members", { kind: "pairs", n: 3, m: 4 }, [[7, "adding the sizes"], [81, "raising 3 to the power 4"]], 1)
    ];
  }
  function countGen() {
    if (Math.random() < 0.5) { var n = pick([3, 5]); return countSpec("gen-subsets", "generated subsets", { kind: "subsets", n: n, m: 0 }, [[2 * n, "adding 2 per member"], [n * n, "squaring the number of members"]], rnd(3)); }
    var a = 2 + rnd(3), b = 2 + rnd(3);
    if (a === b) b = a === 4 ? 2 : a + 1;
    return countSpec("gen-pairs", "generated pairs", { kind: "pairs", n: a, m: b }, [[a + b, "adding the sizes"], [Math.pow(a, b), "raising " + a + " to the power " + b]], rnd(3));
  }

  /* ---------- sandboxes: buttons only, so touch, mouse and keyboard all work ---------- */
  var SANDBOX = {
    logic: {
      start: function () { return { p: true, q: false, op: "P ⇒ Q" }; },
      press: function (s, b) { if (b.act === "p") s.p = !s.p; else if (b.act === "q") s.q = !s.q; else if (b.op) s.op = b.op; },
      data: function (s) { return { target: s.op, cols: [s.op], p: s.p, q: s.q }; }
    },
    equivalent: {
      pairs: [["P ⇒ Q", "¬P ∨ Q"], ["P ⇒ Q", "¬Q ⇒ ¬P"], ["P ⇒ Q", "Q ⇒ P"], ["¬(P ∧ Q)", "¬P ∨ ¬Q"], ["¬(P ∨ Q)", "¬P ∧ ¬Q"], ["¬(P ⇒ Q)", "P ∧ ¬Q"], ["¬(P ∧ Q)", "¬P ∧ ¬Q"]],
      start: function () { return { p: true, q: false, pair: 0 }; },
      press: function (s, b) { if (b.act === "p") s.p = !s.p; else if (b.act === "q") s.q = !s.q; else if (b.act === "pair") s.pair = (s.pair + 1) % SANDBOX.equivalent.pairs.length; },
      data: function (s) { var pr = SANDBOX.equivalent.pairs[s.pair]; return { target: pr[1], cols: pr, p: s.p, q: s.q }; }
    },
    quantifiers: {
      start: function () { return { kind: "all", pred: 0 }; },
      press: function (s, b) { if (b.kind) s.kind = b.kind; else if (b.act === "pred") s.pred = (s.pred + 1) % P.PREDICATES.length; },
      data: function (s) { return { kind: s.kind, domain: [1, 2, 3, 4, 5], pred: P.PREDICATES[s.pred] }; }
    },
    sets: {
      start: function () { return { mem: [1, 3, 3, 2, 0, 0], op: "union" }; },
      press: function (s, b) { if (b.elem != null) s.mem[+b.elem] = (s.mem[+b.elem] + 1) % 4; else if (b.op) s.op = b.op; },
      data: function (s) {
        return { u: U, a: U.filter(function (x, i) { return s.mem[i] === 1 || s.mem[i] === 3; }), b: U.filter(function (x, i) { return s.mem[i] === 2 || s.mem[i] === 3; }), op: s.op };
      }
    },
    counting: {
      start: function () { return { kind: "subsets", n: 3, m: 2 }; },
      press: function (s, b) {
        if (b.kind) s.kind = b.kind;
        else if (b.act === "n+") s.n = Math.min(5, s.n + 1);
        else if (b.act === "n-") s.n = Math.max(1, s.n - 1);
        else if (b.act === "m+") s.m = Math.min(4, s.m + 1);
        else if (b.act === "m-") s.m = Math.max(1, s.m - 1);
      },
      data: function (s) { return { kind: s.kind, n: s.n, m: s.m }; }
    }
  };
  var MEM_TEXT = ["neither set", "A only", "B only", "A and B"];

  function register(kind, title, fixed, gen) {
    var section = document.querySelector('[data-experiment="' + kind + '"]'), K = KIND[kind], S = SANDBOX[kind], state = null, live = false;
    var form = section.querySelector("form");
    function stage() { return section.querySelector(".stage"); }
    function msg(text) { var m = section.querySelector("[data-own-msg]"); if (m) m.textContent = text; }
    function show() {
      var d = S.data(state), model = K.model(d);
      if (kind === "equivalent") model.result += " " + (P.sameFormula(d.cols[0], d.cols[1]) ? "The two columns agree in all four rows, so they are equivalent." : "The two columns differ in at least one row, so they are not equivalent.");
      K.draw(stage(), model, K.steps(model), null);
      msg(model.result);
      Array.prototype.forEach.call(section.querySelectorAll("form button"), function (b) {
        if (b.dataset.op || b.dataset.kind) b.setAttribute("aria-pressed", b.dataset.op === state.op && b.dataset.op || b.dataset.kind === state.kind && b.dataset.kind ? "true" : "false");
        if (b.dataset.act === "p") b.textContent = "P is " + (state.p ? "true" : "false");
        if (b.dataset.act === "q") b.textContent = "Q is " + (state.q ? "true" : "false");
        if (b.dataset.act === "pair") b.textContent = "Next pair: " + d.cols[0] + " and " + d.cols[1];
        if (b.dataset.act === "pred") b.textContent = "Next test: " + d.pred;
        if (b.dataset.elem != null) b.textContent = b.dataset.elem * 1 + 1 + ": " + MEM_TEXT[state.mem[+b.dataset.elem]];
      });
    }
    if (form) form.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest("button") : null;
      if (!b || !live) return;
      S.press(state, b.dataset);
      show();
      if (b.focus) b.focus({ preventScroll: true });
    });
    var challenges = fixed.map(function (s) { return challengeOf(kind, s); });
    Lab.experiment({
      id: kind, title: title, card: section.querySelector(".challenge"),
      lock: function (on) { live = !on; },
      setup: function (c) { c.stage(); },
      sandbox: function () { state = S.start(); live = true; show(); },
      challenges: challenges,
      generate: function () { return challengeOf(kind, gen()); }
    });
  }

  register("logic", "1.1–1.2 Statements and connectives", logicFixed(), logicGen);
  register("equivalent", "1.3 Equivalent statements", equivFixed(), equivGen);
  register("quantifiers", "1.4 Predicates and quantifiers", quantFixed(), quantGen);
  register("sets", "1.5 Set operations", setsFixed(), setsGen);
  register("counting", "1.6 Power sets and products", countFixed(), countGen);
})();
