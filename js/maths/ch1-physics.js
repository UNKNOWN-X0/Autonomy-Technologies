/* Mathematics Chapter 1 (logic and sets): pure finite calculations used by the lab. No DOM.
   Truth values are booleans; a truth-table row is [P, Q] in the guide's order TT, TF, FT, FF. */
(function (root) {
  "use strict";
  var ROWS = [[true, true], [true, false], [false, true], [false, false]];
  function conditional(p, q) { return !p || q; }
  function connective(op, p, q) {
    if (op === "and") return p && q;
    if (op === "or") return p || q;
    if (op === "iff") return p === q;
    if (op === "not") return !p;
    if (op === "implies") return conditional(p, q);
    throw new Error("Unknown connective: " + op);
  }
  // Named formulas of P and Q, written as the guide writes them.
  var FORMULA = {
    "P ⇒ Q": function (p, q) { return conditional(p, q); },
    "P ∧ Q": function (p, q) { return p && q; },
    "P ∨ Q": function (p, q) { return p || q; },
    "P ⇔ Q": function (p, q) { return p === q; },
    "Q ⇒ P": function (p, q) { return conditional(q, p); },
    "¬Q ⇒ ¬P": function (p, q) { return conditional(!q, !p); },
    "¬P ∨ Q": function (p, q) { return !p || q; },
    "¬(P ∧ Q)": function (p, q) { return !(p && q); },
    "¬P ∨ ¬Q": function (p, q) { return !p || !q; },
    "¬(P ∨ Q)": function (p, q) { return !(p || q); },
    "¬P ∧ ¬Q": function (p, q) { return !p && !q; },
    "¬(P ⇒ Q)": function (p, q) { return !conditional(p, q); },
    "P ∧ ¬Q": function (p, q) { return p && !q; }
  };
  function truthRow(name, p, q) {
    if (!FORMULA[name]) throw new Error("Unknown formula: " + name);
    return FORMULA[name](p, q);
  }
  function column(name) { return ROWS.map(function (r) { return truthRow(name, r[0], r[1]); }); }
  function rowIndex(p, q) { return (p ? 0 : 2) + (q ? 0 : 1); }
  function equivalent(a, b) { return a.length === b.length && a.every(function (v, i) { return v === b[i]; }); }
  function sameFormula(a, b) { return equivalent(column(a), column(b)); }

  // Each pair names the two wires into a NAND gate. Gates refer only to inputs and earlier outputs.
  var CIRCUITS = {
    nand: [["P", "Q"]],
    not: [["P", "P"]],
    left: [["P", "Q"], ["P", "G1"]],
    right: [["P", "Q"], ["G1", "Q"]],
    onlyP: [["P", "Q"], ["P", "G1"], ["G2", "G2"]],
    onlyQ: [["P", "Q"], ["G1", "Q"], ["G2", "G2"]],
    both: [["P", "Q"], ["G1", "G1"]]
  };
  function nandTrace(wiring, p, q) {
    var signals = { P: p, Q: q };
    return wiring.map(function (sources, i) {
      var name = "G" + (i + 1), inputs = sources.map(function (wire) { return signals[wire]; });
      var out = !connective("and", inputs[0], inputs[1]);
      signals[name] = out;
      return { name: name, sources: sources, inputs: inputs, out: out };
    });
  }
  function nandRows(wiring) {
    return ROWS.map(function (row) {
      var trace = nandTrace(wiring, row[0], row[1]);
      return { p: row[0], q: row[1], trace: trace, out: trace[trace.length - 1].out };
    });
  }

  // Quantified claims over a finite domain. kind: all, some, notall (¬∀), notsome (¬∃).
  // A scan stops at the first deciding value: a counterexample for ∀, a witness for ∃.
  var PRED = {
    "x is even": function (x) { return x % 2 === 0; },
    "x is a multiple of 3": function (x) { return x % 3 === 0; },
    "x² > x": function (x) { return x * x > x; },
    "x² = 9": function (x) { return x * x === 9; },
    "x² = 10": function (x) { return x * x === 10; },
    "x < 5": function (x) { return x < 5; },
    "x > 2": function (x) { return x > 2; }
  };
  function quantify(kind, domain, pred) {
    var values = domain.map(PRED[pred]), universal = kind === "all" || kind === "notall";
    var stop = values.findIndex(function (v) { return universal ? !v : v; });
    var decided = stop >= 0;
    var all = values.every(Boolean), some = values.some(Boolean);
    var truth = { all: all, some: some, notall: !all, notsome: !some }[kind];
    return { values: values, stop: decided ? stop : values.length - 1, decided: decided, truth: truth };
  }

  // Set operations on a finite universe. U, A and B are arrays of numbers.
  var SETOP = {
    union: ["A ∪ B", function (a, b) { return a || b; }],
    intersection: ["A ∩ B", function (a, b) { return a && b; }],
    difference: ["A − B", function (a, b) { return a && !b; }],
    reverse: ["B − A", function (a, b) { return b && !a; }],
    complement: ["Aᶜ", function (a) { return !a; }],
    complementUnion: ["(A ∪ B)ᶜ", function (a, b) { return !(a || b); }],
    unionOfComplements: ["Aᶜ ∪ Bᶜ", function (a, b) { return !a || !b; }]
  };
  function setOp(op, u, a, b) {
    return u.filter(function (x) { return SETOP[op][1](a.indexOf(x) >= 0, b.indexOf(x) >= 0); });
  }
  function fmtSet(list) { return list.length ? "{" + list.join(", ") + "}" : "∅"; }

  // Counting: 2^n subsets, n·m ordered pairs. Lists for the stage.
  function counts(n, m) { return { subsets: Math.pow(2, n), pairs: n * m }; }
  function subsets(items) {
    var out = [];
    for (var mask = 0; mask < Math.pow(2, items.length); mask++) out.push(items.filter(function (_, i) { return (mask >> i) & 1; }));
    return out;
  }
  function pairs(a, b) {
    var out = [];
    a.forEach(function (x) { b.forEach(function (y) { out.push([x, y]); }); });
    return out;
  }

  var api = { ROWS: ROWS, SETOP: SETOP, FORMULAS: Object.keys(FORMULA), PREDICATES: Object.keys(PRED), conditional: conditional, connective: connective,
    truthRow: truthRow, column: column, rowIndex: rowIndex, equivalent: equivalent, sameFormula: sameFormula, quantify: quantify, setOp: setOp, fmtSet: fmtSet,
    counts: counts, subsets: subsets, pairs: pairs, CIRCUITS: CIRCUITS, nandTrace: nandTrace, nandRows: nandRows };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MATHS1 = api;
})(this);
