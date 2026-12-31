// Mathematics Chapter 1 (logic and sets): the physics module, every fixed challenge and 300 generated ones per experiment.
// Expected values are written out here by hand (truth tables as letters, sets with JavaScript's own Set, counts by enumeration),
// not with the module under test.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const P = require("../js/maths/ch1-physics.js");

const ROOT = path.join(__dirname, "..");
const T = true, F = false;
// rows in the guide's order: (P,Q) = TT, TF, FT, FF
const TABLE = {
  "P ⇒ Q": [T, F, T, T], "P ∧ Q": [T, F, F, F], "P ∨ Q": [T, T, T, F], "P ⇔ Q": [T, F, F, T],
  "Q ⇒ P": [T, T, F, T], "¬Q ⇒ ¬P": [T, F, T, T], "¬P ∨ Q": [T, F, T, T],
  "¬(P ∧ Q)": [F, T, T, T], "¬P ∨ ¬Q": [F, T, T, T], "¬(P ∨ Q)": [F, F, F, T], "¬P ∧ ¬Q": [F, F, F, T],
  "¬(P ⇒ Q)": [F, T, F, F], "P ∧ ¬Q": [F, T, F, F]
};
const row = (p, q) => (p ? 0 : 2) + (q ? 0 : 1);
const word = (b) => (b ? "True" : "False");

/* ---------- the module ---------- */
test("every named formula matches its hand-written truth table", () => {
  assert.deepStrictEqual(P.FORMULAS.slice().sort(), Object.keys(TABLE).sort());
  for (const [name, col] of Object.entries(TABLE)) {
    assert.deepStrictEqual(P.column(name), col, name);
    P.ROWS.forEach(([p, q], i) => assert.strictEqual(P.truthRow(name, p, q), col[i], name + " row " + i));
  }
  assert.throws(() => P.truthRow("P ⊕ Q", T, T));
});

test("connectives and the conditional: one false row", () => {
  assert.deepStrictEqual(P.ROWS.map(([p, q]) => P.conditional(p, q)), [T, F, T, T]);
  assert.deepStrictEqual(P.ROWS.map(([p, q]) => P.connective("and", p, q)), [T, F, F, F]);
  assert.deepStrictEqual(P.ROWS.map(([p, q]) => P.connective("or", p, q)), [T, T, T, F]);
  assert.deepStrictEqual(P.ROWS.map(([p, q]) => P.connective("iff", p, q)), [T, F, F, T]);
  assert.strictEqual(P.connective("not", F, T), T);
  assert.throws(() => P.connective("xor", T, T));
  P.ROWS.forEach(([p, q], i) => assert.strictEqual(P.rowIndex(p, q), i));
});

test("equivalences of §1.3 hold and the converse and the slips do not", () => {
  const same = [["P ⇒ Q", "¬P ∨ Q"], ["P ⇒ Q", "¬Q ⇒ ¬P"], ["¬(P ∧ Q)", "¬P ∨ ¬Q"], ["¬(P ∨ Q)", "¬P ∧ ¬Q"], ["¬(P ⇒ Q)", "P ∧ ¬Q"]];
  const differ = [["P ⇒ Q", "Q ⇒ P"], ["¬(P ∧ Q)", "¬P ∧ ¬Q"], ["¬(P ∨ Q)", "¬P ∨ ¬Q"], ["P ⇒ Q", "P ∧ Q"]];
  same.forEach(([a, b]) => assert.ok(P.sameFormula(a, b), a + " ≡ " + b));
  differ.forEach(([a, b]) => assert.ok(!P.sameFormula(a, b), a + " ≢ " + b));
  assert.ok(P.equivalent([T, F], [T, F]) && !P.equivalent([T], [T, F]));
});

test("quantified claims over a finite domain stop at the deciding value", () => {
  const q = (kind, domain, pred) => P.quantify(kind, domain, pred);
  let r = q("all", [3, 6, 9, 12, 15], "x is a multiple of 3");
  assert.deepStrictEqual([r.truth, r.decided, r.stop], [T, F, 4]);
  r = q("all", [1, 2, 3, 4, 5], "x² > x"); // 1 > 1 is false: the counterexample is x = 1
  assert.deepStrictEqual([r.truth, r.decided, r.stop], [F, T, 0]);
  r = q("some", [1, 2, 3, 4], "x² = 10"); // 1, 4, 9, 16: none is 10
  assert.deepStrictEqual([r.truth, r.decided, r.stop], [F, F, 3]);
  r = q("some", [1, 2, 3, 4], "x² = 9");
  assert.deepStrictEqual([r.truth, r.decided, r.stop], [T, T, 2]);
  r = q("notall", [1, 3, 5, 7], "x < 5"); // 5 < 5 is false
  assert.deepStrictEqual([r.truth, r.decided, r.stop], [T, T, 2]);
  r = q("notsome", [1, 3, 5, 7], "x is even");
  assert.deepStrictEqual([r.truth, r.decided, r.stop], [T, F, 3]);
});

test("set operations agree with JavaScript's own Set", () => {
  const U = [1, 2, 3, 4, 5, 6], A = [2, 3, 6], B = [3, 4, 6];
  const a = new Set(A), b = new Set(B), u = new Set(U);
  const want = {
    union: [...new Set([...a, ...b])], intersection: [...a].filter((x) => b.has(x)), difference: [...a].filter((x) => !b.has(x)),
    reverse: [...b].filter((x) => !a.has(x)), complement: [...u].filter((x) => !a.has(x)),
    complementUnion: [...u].filter((x) => !a.has(x) && !b.has(x)), unionOfComplements: [...u].filter((x) => !a.has(x) || !b.has(x))
  };
  for (const [op, list] of Object.entries(want)) assert.deepStrictEqual(P.setOp(op, U, A, B), list.sort((x, y) => x - y), op);
  assert.deepStrictEqual(P.setOp("union", U, A, B), [2, 3, 4, 6]);
  assert.deepStrictEqual(P.setOp("complementUnion", U, A, B), [1, 5]);
  // De Morgan: (A ∪ B)ᶜ = Aᶜ ∩ Bᶜ, and (A ∩ B)ᶜ = Aᶜ ∪ Bᶜ
  assert.deepStrictEqual(P.setOp("unionOfComplements", U, A, B), U.filter((x) => !(a.has(x) && b.has(x))));
  assert.strictEqual(P.fmtSet([]), "∅");
  assert.strictEqual(P.fmtSet([1, 4]), "{1, 4}");
});

test("subsets and pairs are listed and counted by enumeration", () => {
  for (let n = 0; n <= 5; n++) {
    const items = ["a", "b", "c", "d", "e"].slice(0, n), list = P.subsets(items);
    assert.strictEqual(list.length, 2 ** n);
    assert.strictEqual(new Set(list.map((s) => s.join(""))).size, 2 ** n, "all distinct");
    assert.ok(list.every((s) => s.every((x) => items.includes(x))));
    assert.strictEqual(P.counts(n, 1).subsets, 2 ** n);
  }
  for (let n = 1; n <= 5; n++) for (let m = 1; m <= 4; m++) {
    let count = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) count++;
    assert.strictEqual(P.pairs([...Array(n).keys()], [...Array(m).keys()]).length, count);
    assert.strictEqual(P.counts(n, m).pairs, count);
  }
  assert.deepStrictEqual(P.pairs([1, 2], ["x", "y"]), [[1, "x"], [1, "y"], [2, "x"], [2, "y"]]);
});

/* ---------- the lab, run against a stand-in page ---------- */
function fake() {
  return new Proxy(function () {}, {
    get: (t, p) => (p === Symbol.toPrimitive ? () => "" : p === "forEach" ? () => {} : p === "length" ? 0 : fake()),
    apply: () => fake(),
    construct: () => fake(),
    set: () => true,
  });
}
function loadDefs(random) {
  const defs = [];
  const document = new Proxy(fake(), { get: (t, p) => (p === "querySelectorAll" ? () => [] : t[p]) });
  const math = Object.create(Math);
  if (random) math.random = random;
  const w = { document, Math: math, getComputedStyle: fake(), requestAnimationFrame: () => {}, addEventListener: () => {}, ResizeObserver: fake(), console, Lab: { experiment: (d) => (defs.push(d), {}), tween: () => Promise.resolve(), reduce: true } };
  w.window = w;
  const ctx = vm.createContext(w);
  for (const s of ["js/maths/ch1-physics.js", "js/maths/ch1-lab.js"]) vm.runInContext(fs.readFileSync(path.join(ROOT, s), "utf8"), ctx);
  return defs;
}
const defs = loadDefs();
const byId = (id) => defs.find((d) => d.id === id);
const guide = fs.readFileSync(path.join(ROOT, "maths/ch1-logic-and-sets.html"), "utf8");
const lab = fs.readFileSync(path.join(ROOT, "maths/ch1-logic-and-sets-lab.html"), "utf8");

// The independent answer for one challenge's data, from the hand-written tables and plain Set arithmetic.
const PRED = { "x is even": (x) => x % 2 === 0, "x is a multiple of 3": (x) => x % 3 === 0, "x² > x": (x) => x * x > x, "x² = 9": (x) => x * x === 9, "x² = 10": (x) => x * x === 10, "x < 5": (x) => x < 5, "x > 2": (x) => x > 2 };
function expected(d, c) {
  const x = c.data;
  if (d.id === "logic" || d.id === "equivalent") return word(TABLE[x.target][row(x.p, x.q)]);
  if (d.id === "gates") {
    const columns = {
      nand: [0, 1, 1, 1], not: [0, 0, 1, 1], left: [1, 0, 1, 1], right: [1, 1, 0, 1],
      onlyP: [0, 1, 0, 0], onlyQ: [0, 0, 1, 0], both: [1, 0, 0, 0]
    };
    const col = columns[x.circuit];
    if (!x.seek) return String(col[row(x.p, x.q)]);
    const rows = ["P = 1, Q = 1", "P = 1, Q = 0", "P = 0, Q = 1", "P = 0, Q = 0"];
    const witnesses = rows.filter((_, i) => col[i] === 1);
    assert.strictEqual(witnesses.length, 1, c.id);
    for (const [option] of c.options) assert.ok(rows.includes(option), c.id + ": every option is an input pair");
    return witnesses[0];
  }
  if (d.id === "quantifiers") {
    const ok = x.domain.map(PRED[x.pred]);
    return word({ all: ok.every(Boolean), some: ok.some(Boolean), notall: !ok.every(Boolean), notsome: !ok.some(Boolean) }[x.kind]);
  }
  if (d.id === "sets") {
    const a = new Set(x.a), b = new Set(x.b), keep = {
      union: (v) => a.has(v) || b.has(v), intersection: (v) => a.has(v) && b.has(v), difference: (v) => a.has(v) && !b.has(v), reverse: (v) => b.has(v) && !a.has(v),
      complement: (v) => !a.has(v), complementUnion: (v) => !(a.has(v) || b.has(v)), unionOfComplements: (v) => !a.has(v) || !b.has(v)
    }[x.op];
    const out = x.u.filter(keep);
    return out.length ? "{" + out.join(", ") + "}" : "∅";
  }
  let count = 0;
  if (x.kind === "subsets") { const go = (i) => { if (i === x.n) { count++; return; } go(i + 1); go(i + 1); }; go(0); } // each member in or out
  else for (let i = 0; i < x.n; i++) for (let j = 0; j < x.m; j++) count++;
  return String(count);
}

test("the lab has six experiments of four fixed challenges each, in the guide's order", () => {
  assert.deepStrictEqual(defs.map((d) => d.id), ["logic", "equivalent", "gates", "quantifiers", "sets", "counting"]);
  defs.forEach((d) => assert.strictEqual(d.challenges.length, 4, d.id));
});

test("the fixed answers are the worked values", () => {
  const got = Object.fromEntries(defs.flatMap((d) => d.challenges.map((c) => [d.id + "/" + c.id, c.answer])));
  assert.deepStrictEqual(got, {
    "logic/false-antecedent": "True", "logic/broken-promise": "False", "logic/inclusive-or": "True", "logic/iff-both-false": "True",
    "equivalent/converse": "True", "equivalent/negated-and": "False", "equivalent/or-form": "True", "equivalent/negated-conditional": "True",
    "gates/nand-mixed": "1", "gates/nand-tied": "0", "gates/nand-chain": "1", "gates/nand-witness": "P = 0, Q = 1",
    "quantifiers/all-pass": "True", "quantifiers/one-counterexample": "False", "quantifiers/no-witness": "False", "quantifiers/negated-every": "True",
    "sets/union": "{2, 3, 4, 6}", "sets/intersection": "{3, 6}", "sets/difference": "{2}", "sets/de-morgan-union": "{1, 5}",
    "counting/subsets-four": "16", "counting/pairs-two-three": "6", "counting/subsets-five": "32", "counting/pairs-three-four": "12"
  });
});

test("lab NAND challenges have the expected signal at every gate", () => {
  const expected = {
    "nand-mixed": [[[F, T], T]],
    "nand-tied": [[[T, T], F], [[T, F], T], [[T, T], F]],
    "nand-chain": [[[T, T], F], [[T, F], T]],
    "nand-witness": [[[F, T], T], [[T, T], F], [[F, F], T]]
  };
  for (const { id, data } of byId("gates").challenges) {
    const wiring = P.CIRCUITS[data.circuit];
    const trace = data.seek ? P.nandRows(wiring).find((r) => r.out).trace : P.nandTrace(wiring, data.p, data.q);
    assert.deepStrictEqual(trace.map(({ inputs, out }) => [inputs, out]), expected[id], id);
  }
  assert.deepStrictEqual(P.nandRows(P.CIRCUITS.onlyQ).map((r) => r.out), [F, F, T, F]);
});

test("§1.3 worked example: the NAND implementation of P ⇒ Q gives T, F, T, T", () => {
  const wiring = [["Q", "Q"], ["P", "G1"]];
  assert.deepStrictEqual(P.nandRows(wiring).map((r) => r.out), TABLE["P ⇒ Q"]);
  assert.deepStrictEqual(P.nandTrace(wiring, T, F).map(({ inputs, out }) => [inputs, out]), [[[F, F], T], [[T, T], F]]);
});

// a challenge is well formed when it has one correct option, plausible slips, a rule on the guide and numbers in its explanation
function wellFormed(d, c, where) {
  assert.strictEqual(c.answer, expected(d, c), where);
  assert.ok(c.options.length >= 2 && c.options.length <= 4, where + " options");
  assert.strictEqual(new Set(c.options.map((o) => o[0])).size, c.options.length, where + " repeats an option");
  assert.strictEqual(c.options.filter((o) => o[0] === c.answer).length, 1, where + " answer is not exactly one option");
  assert.ok(c.prompt && c.why && c.short, where + " prompt, why, short");
  assert.ok(c.rule.options.includes(c.rule.answer) && new Set(c.rule.options).size === c.rule.options.length, where + " rule options");
  assert.ok(c.rule.options.length >= 2 && c.rule.options.length <= 4, where + " rule option count");
  assert.ok(guide.includes('id="' + c.rule.href.slice(1) + '"'), where + " rule anchor " + c.rule.href + " is not in the guide");
  assert.ok(guide.includes('id="sec-' + c.ref.replace(".", "") + '"'), where + " guide section " + c.ref);
  assert.ok(typeof c.stage === "function" && typeof c.reveal === "function" && typeof c.preview === "function", where + " stage, reveal, preview");
}

test("every fixed challenge recomputes, and its wrong options are real slips", () => {
  for (const d of defs) for (const c of d.challenges) {
    wellFormed(d, c, d.id + "/" + c.id);
    if (d.id === "sets" || d.id === "counting") assert.ok(c.why.includes(c.answer), c.id + ": the explanation names the answer");
  }
  // sets: each wrong option is the set another operation gives, never the answer written another way
  for (const c of byId("sets").challenges) {
    const x = c.data, sets = c.options.map((o) => o[0]);
    assert.strictEqual(new Set(sets).size, 3, c.id);
    const a = new Set(x.a), b = new Set(x.b);
    assert.ok(x.a.some((v) => b.has(v)) && x.a.some((v) => !b.has(v)) && x.b.some((v) => !a.has(v)), c.id + ": A and B overlap and each has its own members");
  }
  // counting: the slips are 2n and n² for subsets (n = 4 uses 2n and 2ⁿ − 2, because n² would equal 2ⁿ), and n + m and n^m for pairs; n = 2 is never used for subsets
  for (const c of byId("counting").challenges) {
    const { kind, n, m } = c.data, wrong = Array.from(c.options, (o) => +o[0]).filter((v) => String(v) !== c.answer).sort((p, q) => p - q);
    if (kind === "subsets") { assert.ok(n !== 2); assert.deepStrictEqual(wrong, (n === 4 ? [2 * n, 2 ** n - 2] : [2 * n, n * n]).sort((p, q) => p - q)); }
    else assert.deepStrictEqual(wrong, [n + m, n ** m].sort((p, q) => p - q));
  }
  // the correct answer is not always option 1
  for (const d of defs) assert.ok(d.challenges.some((c) => c.options[0][0] !== c.answer), d.id + ": vary the answer position");
});

test("300 generated challenges per experiment recompute and stay well formed", () => {
  for (const d of defs) for (let n = 0; n < 300; n++) {
    const c = d.generate();
    wellFormed(d, c, d.id + " generated #" + n);
    assert.ok(/^gen-/.test(c.id), c.id);
  }
});

test("generators finish under a constant random source", () => {
  for (const value of [0, 0.5, 0.999]) {
    const dd = loadDefs(() => value);
    for (const d of dd) wellFormed(d, d.generate(), d.id + " at random " + value);
  }
});

test("generated set questions never empty the answer and never repeat a set under two names", () => {
  const d = byId("sets");
  for (let n = 0; n < 300; n++) {
    const c = d.generate();
    assert.notStrictEqual(c.answer, "∅");
    assert.strictEqual(new Set(c.options.map((o) => o[0])).size, c.options.length);
  }
});

test("the guide links every experiment, and the lab's experiment ids and contents match", () => {
  const want = { "sec-11": ["logic"], "sec-12": ["logic"], "sec-13": ["equivalent", "gates"], "sec-14": ["quantifiers"], "sec-15": ["sets"], "sec-16": ["counting"] };
  for (const [sec, ids] of Object.entries(want)) {
    const i = guide.indexOf('<section id="' + sec + '"'), j = guide.indexOf("</section>", i);
    for (const id of ids) assert.ok(i >= 0 && guide.slice(i, j).includes("ch1-logic-and-sets-lab.html#exp-" + id), sec + " links to " + id);
  }
  for (const d of defs) {
    assert.ok(lab.includes('id="exp-' + d.id + '"') && lab.includes('data-experiment="' + d.id + '"'), d.id + " section");
    assert.ok(lab.includes('href="#exp-' + d.id + '"'), d.id + " in the contents");
  }
  // The guide checker covers the hub's data-lab and data-total together.
});
