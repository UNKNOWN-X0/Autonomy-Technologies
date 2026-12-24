/* Mathematics Chapter 1 lab. Challenge answers are derived through MATHS1. */
(function () {
  "use strict";
  var P = window.MATHS1;
  var RULE = {
    "Conditional": "#rule-conditional", "Connectives": "#rule-connectives",
    "Conditional as “or”": "#rule-conditional-or", "Negated conditional": "#rule-negated-conditional", "De Morgan, and": "#rule-demorgan-and",
    "Contrapositive rule": "#rule-contrapositive", "Negating “for every”": "#rule-negating-for-every",
    "Negating “there exists”": "#rule-negating-there-exists", "Set operations": "#rule-set-operations",
    "De Morgan, union": "#rule-demorgan-union", "De Morgan, intersection": "#rule-demorgan-intersection",
    "Power set count": "#rule-power-set-count", "Product count": "#rule-product-count"
  };
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function options(answer, wrong) { var values = [answer]; wrong.forEach(function (x) { if (x !== answer && values.indexOf(x) < 0 && values.length < 3) values.push(x); }); return shuffle(values).map(function (x) { return [x, x]; }); }
  function make(def, item, generated) {
    var state = { item: item, progress: 0, choice: null }, stage = def.section.querySelector(".stage");
    function draw() {
      stage.innerHTML = "";
      stage.setAttribute("data-phase", state.progress >= 1 ? "revealed" : "predict");
      var lead = document.createElement("p"); lead.className = "stage-lead"; lead.textContent = item.visual; stage.appendChild(lead);
      var grid = document.createElement("div"); grid.className = "logic-board";
      (item.cells || []).forEach(function (x) { var cell = document.createElement("span"); cell.className = "logic-cell"; cell.textContent = x; grid.appendChild(cell); });
      stage.appendChild(grid);
      var result = document.createElement("p"); result.className = "stage-result"; result.textContent = state.progress >= 1 ? item.mechanism : "Make your prediction, then reveal the rule."; stage.appendChild(result);
      var status = document.createElement("p"); status.className = "stage-note"; status.textContent = "The stage changes after Reveal."; stage.appendChild(status);
      if (state.choice) { var badge = document.createElement("p"); badge.className = "logic-guess"; badge.textContent = "Your prediction: " + state.choice; stage.appendChild(badge); }
    }
    function challenge() {
      var answer = item.answer;
      return {
        id: item.id, short: item.short, ref: item.ref, prompt: item.prompt, options: item.options,
        answer: answer, why: item.why, rule: { answer: item.rule, options: item.ruleOptions || [item.rule, "Connectives", "Conditional"], href: RULE[item.rule] }, data: item.data,
        stage: draw,
        preview: function (key) {
          state.choice = key;
          stage.setAttribute("data-guess", key);
          var old = stage.querySelector(".logic-guess");
          if (old) old.remove();
          var badge = document.createElement("p"); badge.className = "logic-guess"; badge.textContent = "Your prediction: " + key; stage.appendChild(badge);
        },
        reveal: function () { return Lab.tween(1500, function (t) { state.progress = t; draw(); }); }
      };
    }
    return challenge();
  }
  function item(id, ref, prompt, answer, wrong, visual, mechanism, why, rule, data) {
    return { id: id, ref: ref, short: prompt.slice(0, 42), prompt: prompt, answer: answer, options: options(answer, wrong), visual: visual, mechanism: mechanism,
      why: why, rule: rule, data: data, ruleOptions: [rule, "Connectives", "Conditional"] };
  }
  function register(id, title, fixed, gen, initial) {
    var section = document.querySelector('[data-experiment="' + id + '"]'), current = initial;
    function stageChallenge(c) { current = c.data; section.querySelector(".stage").innerHTML = ""; }
    function sandbox() { current = Object.assign({}, initial); drawSandbox(); bindSandbox(); }
    function bindSandbox() {
      var form = section.querySelector("form");
      Array.prototype.forEach.call(form.querySelectorAll("button"), function (button) {
        button.onclick = function () {
          if (button.hasAttribute("data-p")) current.p = !current.p;
          else if (button.hasAttribute("data-q")) current.q = !current.q;
          else if (button.hasAttribute("data-rule")) current.ruleMode = ((current.ruleMode || 0) + 1) % 3;
          else if (id === "equivalent") current.row = ((current.row || 0) + 1) % 4;
          else if (id === "quantifiers") current.values[0] = !current.values[0];
          else if (id === "sets") current.region = ((current.region || 0) + 1) % 4;
          else current.a = current.a % 4 + 1;
          if (id === "logic") {
            var ops = ["conditional", "and", "or"], op = ops[current.ruleMode || 0];
            current.visual = "P = " + (current.p ? "T" : "F") + " · Q = " + (current.q ? "T" : "F");
            current.mechanism = op + " result: " + (P.connective(op === "conditional" ? "implies" : op, current.p, current.q) ? "true" : "false") + ".";
            form.querySelector("[data-p]").textContent = "P: " + (current.p ? "true" : "false");
            form.querySelector("[data-q]").textContent = "Q: " + (current.q ? "true" : "false");
            form.querySelector("[data-rule]").textContent = "Connective: " + op;
          } else if (id === "equivalent") { current.visual = "Truth-table row " + (current.row + 1); current.mechanism = "P ⇒ Q and ¬P ∨ Q agree on every row."; }
          else if (id === "quantifiers") { current.visual = "Predicate values: " + current.values.map(function (v) { return v ? "T" : "F"; }).join(" · "); var q = P.quantify(current.values); current.mechanism = "Every: " + q.all + " · Some: " + q.some; }
          else if (id === "sets") { current.visual = ["Union", "Intersection", "Difference", "Complement"][current.region]; current.mechanism = "Membership follows or, and, and not across the universe."; }
          else { current.visual = "A has " + current.a + " members; B has " + current.b + "."; current.mechanism = "Subsets: " + P.counts(current.a, current.b).subsets + " · ordered pairs: " + P.counts(current.a, current.b).pairs; }
          drawSandbox(); bindSandbox();
        };
      });
    }
    function drawSandbox() {
      var stage = section.querySelector(".stage"); stage.innerHTML = "";
      var p = document.createElement("p"); p.className = "stage-lead"; p.textContent = "Explore freely: " + current.visual; stage.appendChild(p);
      var board = document.createElement("div"); board.className = "logic-board"; (current.cells || []).forEach(function (x) { var b = document.createElement("span"); b.className = "logic-cell"; b.textContent = x; board.appendChild(b); }); stage.appendChild(board);
      var out = document.createElement("p"); out.className = "stage-result"; out.textContent = current.mechanism; stage.appendChild(out);
    }
    var challenges = fixed.map(function (x) { var c = make({ section: section }, x); c.stage = function () { stageChallenge(c); drawChallenge(c); }; return c; });
    function drawChallenge(c) { var s = section.querySelector(".stage"); s.innerHTML = ""; s.setAttribute("data-phase", "predict"); var p = document.createElement("p"); p.className = "stage-lead"; p.textContent = c.data.visual; s.appendChild(p); var board = document.createElement("div"); board.className = "logic-board"; (c.data.cells || []).forEach(function (x) { var cell = document.createElement("span"); cell.className = "logic-cell"; cell.textContent = x; board.appendChild(cell); }); s.appendChild(board); var r = document.createElement("p"); r.className = "stage-result"; r.textContent = "Predict first; the mechanism appears after Reveal."; s.appendChild(r); }
    challenges.forEach(function (c) { var old = c.reveal; c.reveal = function () { var s = section.querySelector(".stage"); s.setAttribute("data-phase", "revealed"); s.classList.add("revealing"); return Lab.tween(1500, function () { s.classList.remove("revealing"); }); }; });
    Lab.experiment({ id: id, title: title, card: section.querySelector(".challenge"), lock: function () {}, setup: function (c) { c.stage(); }, sandbox: sandbox, challenges: challenges,
      generate: function () { return make({ section: section }, gen(), true); } });
  }
  var fixed = {
    logic: [
      item("false-antecedent", "1.1", "If P is false and Q is false, what is P ⇒ Q?", "True", ["False", "Cannot tell"], "P = F · Q = F", "The conditional is true: its only false row is T ⇒ F.", "A false hypothesis means the conditional is not broken. The result is true even though Q is false.", "Conditional", { p: false, q: false }),
      item("one-false-row", "1.1", "If P is true and Q is false, what is P ⇒ Q?", "False", ["True", "Both values"], "P = T · Q = F", "This is the single false row for a conditional.", "The hypothesis happens but the conclusion fails, so the promise is broken.", "Conditional", { p: true, q: false }),
      item("inclusive-or", "1.2", "P and Q are both true. What is P ∨ Q?", "True", ["False", "It depends"], "P = T · Q = T", "Inclusive or is true when one or both parts are true.", "The inclusive disjunction accepts both true inputs; it fails only at F,F.", "Connectives", { p: true, q: true }),
      item("iff-mismatch", "1.2", "P is true and Q is false. What is P ⇔ Q?", "False", ["True", "Cannot tell"], "P = T · Q = F", "A biconditional is true only when the values match.", "The two sides differ, so the biconditional is false.", "Connectives", { p: true, q: false })
    ],
    equivalent: [
      item("row-tt", "1.3", "For P=T, Q=T, what value does ¬P ∨ Q have?", "True", ["False", "It differs from P ⇒ Q"], "¬P = F · Q = T", "F ∨ T is T, matching P ⇒ Q.", "The conditional as ‘or’ rule replaces P ⇒ Q with ¬P ∨ Q; this row agrees.", "Conditional as “or”", { p: true, q: true }),
      item("row-tf", "1.3", "For P=T, Q=F, what value does ¬P ∨ Q have?", "False", ["True", "It differs from P ⇒ Q"], "¬P = F · Q = F", "F ∨ F is F, matching P ⇒ Q.", "Only the T,F row makes the conditional and its ‘or’ form false.", "Conditional as “or”", { p: true, q: false }),
      item("negated-and", "1.3", "P and Q are true. What is ¬(P ∧ Q)?", "False", ["True", "Cannot tell"], "P ∧ Q = T · then negate", "Negation flips the conjunction from T to F.", "De Morgan, and gives ¬P ∨ ¬Q; both negated parts are false here.", "De Morgan, and", { p: true, q: true }),
      item("contrapositive", "1.3", "If P⇒Q is false, what value has ¬Q⇒¬P?", "False", ["True", "Cannot tell"], "P = T · Q = F · ¬Q = T · ¬P = F", "The contrapositive has the same truth value as the original.", "The false row stays false after reversing the order and negating both parts.", "Contrapositive rule", { p: true, q: false })
    ],
    quantifiers: [
      item("all-true", "1.4", "On D={2,4,6}, every value is even. Is ∀x∈D, even(x) true?", "True", ["False", "Cannot tell"], "2 ✓ · 4 ✓ · 6 ✓", "Each domain value satisfies the predicate.", "A universal statement needs every value to pass; all three do.", "Negating “for every”", { values: [true, true, true] }),
      item("counterexample", "1.4", "On D={1,2,3}, every value is greater than 1. Is it true?", "False", ["True", "Cannot tell"], "1 ✗ · 2 ✓ · 3 ✓", "x=1 is a counterexample.", "One failing value is enough to make a universal statement false.", "Negating “for every”", { values: [false, true, true] }),
      item("witness", "1.4", "On D={1,2,3}, does some value have square 4?", "True", ["False", "Cannot tell"], "1²=1 · 2²=4 · 3²=9", "x=2 is a witness; an existential claim is true.", "The prompt's correct classification is True because 2²=4.", "Negating “there exists”", { values: [false, true, false] }),
      item("empty-witness", "1.4", "On D={2,4,6}, does some value equal 5?", "False", ["True", "Cannot tell"], "2 ≠ 5 · 4 ≠ 5 · 6 ≠ 5", "No value is a witness, so the existential claim is false.", "An existential statement needs one witness; none of these values works.", "Negating “there exists”", { values: [false, false, false] })
    ],
    sets: [
      item("union", "1.5", "U={1,2,3,4,5}, A={1,2,4}, B={2,3}. What is A∪B?", "{1,2,3,4}", ["{2}", "{1,4}"], "A only · overlap · B only", "Union keeps every element in either set, once.", "Membership uses inclusive or: 1,2,3,4 belong to at least one set.", "Set operations", { u: [1,2,3,4,5], a: [1,2,4], b: [2,3], op: "union" }),
      item("intersection", "1.5", "A={1,2,4}, B={2,3}. What is A∩B?", "{2}", ["{1,2,3,4}", "∅"], "Only the shared region", "Intersection keeps elements in both sets.", "Membership uses and: only 2 belongs to A and B.", "Set operations", { u: [1,2,3,4,5], a: [1,2,4], b: [2,3], op: "intersection" }),
      item("difference", "1.5", "A={1,2,4}, B={2,3}. What is A−B?", "{1,4}", ["{2}", "{1,2,3,4}"], "A only · not the overlap", "Keep members of A that are not in B.", "Difference is membership in A and not membership in B.", "Set operations", { u: [1,2,4], a: [1,2,4], b: [2,3], op: "difference" }),
      item("demorgan", "1.5", "U={1,2,3,4,5}, A={1,2,4}, B={2,3}. What is (A∪B)ᶜ?", "{5}", ["{2}", "{1,4}"], "Outside both circles", "Outside the union means outside A and outside B.", "De Morgan, union turns the complement of a union into the intersection of complements.", "De Morgan, union", { u: [1,2,3,4,5], a: [1,2,4], b: [2,3], op: "demorganUnion" })
    ],
    counting: [
      item("subsets-two", "1.6", "A has 2 members. How many subsets does A have?", "4", ["2", "6"], "each member: in / out", "Two independent choices give 2²=4 subsets.", "Each member is either included or left out, so the power set has 2² members.", "Power set count", { a: 2, b: 3, kind: "subsets" }),
      item("pairs-two-three", "1.6", "A has 2 members and B has 3. How many ordered pairs are in A×B?", "6", ["5", "8"], "2 first choices × 3 second choices", "Each first coordinate pairs with all 3 second coordinates: 2·3=6.", "The product count multiplies the set sizes; pair order assigns A first and B second.", "Product count", { a: 2, b: 3, kind: "pairs" }),
      item("subsets-three", "1.6", "A has 3 members. How many subsets does A have?", "8", ["6", "9"], "three in / out switches", "Two choices for each of 3 members gives 2³=8.", "The power set count is 2 to the number of members.", "Power set count", { a: 3, b: 2, kind: "subsets" }),
      item("pairs-three-four", "1.6", "A has 3 members and B has 4. How many ordered pairs are in A×B?", "12", ["7", "16"], "3 first choices × 4 second choices", "There are 3·4=12 ordered pairs.", "Every member of A combines with every member of B, so multiply the counts.", "Product count", { a: 3, b: 4, kind: "pairs" })
    ]
  };
  function generator(kind) {
    var a = 1 + Math.floor(Math.random() * 4), b = 1 + Math.floor(Math.random() * 4), answer, prompt, rule, mode;
    if (kind === "counting") {
      mode = Math.random() < 0.5 ? "subsets" : "pairs";
      answer = mode === "subsets" ? Math.pow(2, a) : a * b;
      prompt = mode === "subsets" ? "A has " + a + " members. How many subsets?" : "A has " + a + " members and B has " + b + ". How many ordered pairs in A×B?";
      rule = mode === "subsets" ? "Power set count" : "Product count";
      return item("gen-count-" + mode, "1.6", prompt, String(answer), [String(answer + 1), String(Math.max(1, answer - 1))], "count the independent choices", mode === "subsets" ? "Each member has two membership choices." : "Each first coordinate pairs with every second coordinate.", "The count follows the independent choices in the power set or product.", rule, { a: a, b: b, kind: mode });
    }
    if (kind === "logic" || kind === "equivalent") {
      var p = Math.random() < 0.5, qv = Math.random() < 0.5;
      answer = kind === "logic" ? (P.conditional(p, qv) ? "True" : "False") : (!p || qv ? "True" : "False");
      rule = kind === "logic" ? "Conditional" : "Conditional as “or”";
      prompt = kind === "logic" ? "P is " + (p ? "true" : "false") + " and Q is " + (qv ? "true" : "false") + ". What is P ⇒ Q?" : "For P=" + (p ? "T" : "F") + ", Q=" + (qv ? "T" : "F") + ", what is ¬P ∨ Q?";
      return item("gen-logic", kind === "logic" ? "1.1" : "1.3", prompt, answer, [answer === "True" ? "False" : "True", "Cannot tell"], "P = " + (p ? "T" : "F") + " · Q = " + (qv ? "T" : "F"), "Read the truth values through the connective.", "The result follows by evaluating the named connective on the displayed inputs.", rule, { p: p, q: qv });
    }
    if (kind === "sets") {
      var u = [1,2,3,4,5], aa = u.filter(function () { return Math.random() < 0.5; }), bb = u.filter(function () { return Math.random() < 0.5; });
      mode = ["union", "intersection", "difference", "complement", "demorganUnion"][Math.floor(Math.random() * 5)];
      var sr = P.setOps(u, aa, bb), sv = sr[mode];
      answer = "{" + sv.join(",") + "}";
      var names = { union:"A∪B", intersection:"A∩B", difference:"A−B", complement:"Aᶜ", demorganUnion:"(A∪B)ᶜ" };
      rule = mode === "demorganUnion" ? "De Morgan, union" : "Set operations";
      prompt = "U={" + u.join(",") + "}, A={" + aa.join(",") + "}, B={" + bb.join(",") + "}. Find " + names[mode] + ".";
      return item("gen-set-" + mode, "1.5", prompt, answer, ["∅", "{" + u.filter(function (v) { return !sv.includes(v); }).join(",") + "}"], "Check membership in each region", "The operation selects exactly the members satisfying its membership test.", "Apply the membership condition to every element of the stated universe.", rule, { u:u, a:aa, b:bb, op:mode });
    }
    var vals = Array.from({ length: 3 }, function () { return Math.random() < 0.5; });
    answer = P.quantify(vals).all ? "True" : "False";
    return item("gen-quantifier", "1.4", "For D={1,2,3}, a predicate has values " + vals.map(function (v) { return v ? "T" : "F"; }).join(", ") + ". Is the universal claim true?", answer, [answer === "True" ? "False" : "True", "Cannot tell"], "check every domain value", answer === "True" ? "Every value passes." : "A counterexample fails.", "A universal claim is true exactly when every domain value satisfies the predicate.", "Negating “for every”", { values: vals, kind: "all" });
  }
  function section(id, title, initial) { register(id, title, fixed[id], function () { return generator(id); }, initial); }
  section("logic", "Statements and connectives", fixed.logic[0]);
  section("equivalent", "Equivalent statements", fixed.equivalent[0]);
  section("quantifiers", "Predicates and quantifiers", fixed.quantifiers[0]);
  section("sets", "Set operations", fixed.sets[0]);
  section("counting", "Power sets and products", fixed.counting[0]);
})();
