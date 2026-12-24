/* Mathematics Chapter 1 logic and sets: pure finite calculations used by the lab. */
(function (root) {
  "use strict";
  function conditional(p, q) { return !p || q; }
  function connective(op, p, q) {
    if (op === "and") return p && q;
    if (op === "or") return p || q;
    if (op === "iff") return p === q;
    if (op === "not") return !p;
    if (op === "implies") return conditional(p, q);
    throw new Error("Unknown connective: " + op);
  }
  function truthTable() {
    return [[true, true], [true, false], [false, true], [false, false]].map(function (r) {
      return { p: r[0], q: r[1], conditional: conditional(r[0], r[1]), and: r[0] && r[1], or: r[0] || r[1], iff: r[0] === r[1] };
    });
  }
  function equivalent(a, b) { return a.length === b.length && a.every(function (v, i) { return v === b[i]; }); }
  function quantify(values) {
    return { all: values.every(Boolean), some: values.some(Boolean), witness: values.findIndex(Boolean), counterexample: values.findIndex(function (v) { return !v; }) };
  }
  function setOps(universe, a, b) {
    return {
      union: universe.filter(function (x) { return a.includes(x) || b.includes(x); }),
      intersection: universe.filter(function (x) { return a.includes(x) && b.includes(x); }),
      difference: universe.filter(function (x) { return a.includes(x) && !b.includes(x); }),
      complement: universe.filter(function (x) { return !a.includes(x); }),
      demorganUnion: universe.filter(function (x) { return !a.includes(x) && !b.includes(x); }),
      demorganIntersection: universe.filter(function (x) { return !a.includes(x) || !b.includes(x); }),
    };
  }
  function counts(a, b) {
    var subsets = Math.pow(2, a), pairs = a * b;
    return { subsets: subsets, pairs: pairs };
  }
  var api = { conditional: conditional, connective: connective, truthTable: truthTable, equivalent: equivalent, quantify: quantify, setOps: setOps, counts: counts };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MATHS1 = api;
})(this);
