// Every lab's challenge data, read by running the real chapter scripts against a stand-in DOM.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");

// An object that answers any property, call or construction, so draw code loads without a browser.
function fake() {
  return new Proxy(function () {}, {
    get: (t, p) => (p === Symbol.toPrimitive ? () => "" : p === "forEach" ? () => {} : p === "length" ? 0 : fake()),
    apply: () => fake(),
    construct: () => fake(),
    set: () => true,
  });
}

function context(extra) {
  // EEI finds its experiments with querySelectorAll, so those selectors must return one element each.
  const document = new Proxy(fake(), { get: (t, p) => (p === "querySelectorAll" ? (sel) => (sel.includes("data-experiment=") ? [fake()] : []) : t[p]) });
  const w = { document, getComputedStyle: fake(), matchMedia: fake(), requestAnimationFrame: () => {}, cancelAnimationFrame: () => {}, addEventListener: () => {}, ResizeObserver: fake(), console, ...extra };
  w.window = w;
  return vm.createContext(w);
}

function labPages() {
  return ["apdr", "eei", "maths"].flatMap((dir) =>
    fs
      .readdirSync(path.join(ROOT, dir))
      .filter((f) => f.endsWith("-lab.html"))
      .map((f) => dir + "/" + f),
  );
}

function loadExperiments(page, extra = {}) {
  const html = fs.readFileSync(path.join(ROOT, page), "utf8");
  const scripts = [...html.matchAll(/<script src="\.\.\/(js\/[^"]+)"/g)].map((m) => m[1]).filter((s) => s !== "js/lab.js" && s !== "js/tooltip.js");
  const defs = [];
  const ctx = context({ Lab: { experiment: (d) => (defs.push(d), {}), tween: () => Promise.resolve(), reduce: true }, ...extra });
  for (const s of scripts) vm.runInContext(fs.readFileSync(path.join(ROOT, s), "utf8"), ctx);
  return defs;
}

function problems(defs) {
  const out = [];
  const seen = new Set();
  for (const d of defs) {
    if (seen.has(d.id)) out.push("duplicate experiment id " + d.id);
    seen.add(d.id);
    const ids = new Set();
    for (const c of d.challenges) {
      const where = d.id + "/" + c.id;
      if (ids.has(c.id)) out.push(where + ": duplicate challenge id");
      ids.add(c.id);
      if (c.options.length < 2 || c.options.length > 4) out.push(where + ": " + c.options.length + " options, needs 2-4");
      if (!c.options.every((o) => Array.isArray(o) && o.length === 2)) out.push(where + ": options must be [key, label] pairs");
      if (new Set(c.options.map((o) => o[0])).size !== c.options.length) out.push(where + ": duplicate option keys");
      if (c.options.filter((o) => o[0] === c.answer).length !== 1) out.push(where + ": answer is not exactly one option");
      if (typeof c.stage !== "function") out.push(where + ": no stage()");
    }
  }
  return out;
}

for (const page of labPages()) {
  test("challenge data: " + page, (t) => {
    const defs = loadExperiments(page);
    assert.ok(defs.length, "no experiments registered");
    const all = defs.flatMap((d) => d.challenges);
    const first = all.filter((c) => c.options[0] && c.options[0][0] === c.answer).length;
    t.diagnostic("answer is option 1 in " + first + " of " + all.length);
    const found = problems(defs);
    assert.strictEqual(found.length, 0, found.length + " problems:\n" + found.join("\n"));
  });
}

test("APDR Chapter 3 fixed keys match independent integer and ASCII answers", () => {
  const defs = loadExperiments("apdr/ch3-data-representation-lab.html");
  assert.deepStrictEqual(Object.fromEntries(defs.flatMap(d => Array.from(d.challenges, c => [c.id, c.answer]))), {
    "decimal-binary": "101110", "binary-decimal": "98", "binary-octal": "55", "binary-hex": "CA",
    "unsigned-pattern": "−1", "sign-magnitude": "−5", "twos-pattern": "−5", "bcd-digits": "0101 1001",
    "ascii-f": "F", "ascii-d": "d", "ascii-word": "Fred", "ascii-unicode": "A",
    "binary-add": "1100101", "binary-multiply": "1111", "binary-divide": "q=101; r=100", "binary-subtract": "1101",
    "positive-overflow": "yes", "negative-overflow": "yes", "mixed-sign": "no", "lower-bound": "yes",
  });
});

function sandboxDocument(id, form) {
  const section = { querySelector: key => key === "form" ? form : fake() };
  return new Proxy(fake(), {
    get: (target, key) => {
      if (key === "querySelector") return selector => selector === `[data-experiment="${id}"]` ? section : fake();
      return Reflect.get(target, key) || fake();
    },
  });
}

test("APDR Karnaugh sandbox shows the constant zero when the last minterm is cleared", () => {
  const minterms = { value: "2", addEventListener(type, cb) { this[type] = cb; } };
  const dontCares = { value: "5", addEventListener() {} };
  const output = {};
  const nodes = { '[data-own="m"]': minterms, '[data-own="dc"]': dontCares, '[data-out="result"]': output };
  const form = { querySelector: key => nodes[key] || fake() };
  loadExperiments("apdr/ch12a-boolean-algebra-lab.html", { document: sandboxDocument("kmap", form) });
  minterms.input();
  assert.strictEqual(output.textContent, "A′BC′");
  minterms.value = "";
  minterms.input();
  assert.strictEqual(output.textContent, "0");
});

test("APDR IEEE sandbox encodes decimal text directly and displays negative zero", () => {
  const task = { value: "encode" }, value = { value: "1.00000005960464477539062500000000001" }, out = {};
  const nodes = { "[data-task]": task, "[data-value]": value, '[data-out="result"]': out };
  const form = {
    querySelector: key => nodes[key] || fake(),
    addEventListener(type, handler) { this[type] = handler; },
  };
  loadExperiments("apdr/ch4-floating-point-numbers-lab.html", { document: sandboxDocument("ieee", form) });
  form.input();
  assert.strictEqual(out.textContent, "0x3F800001 · normalised");
  task.value = "decode";
  value.value = "80000000";
  form.input();
  assert.strictEqual(out.textContent, "−0 · negative zero");
});

function runEngine(challenge, setup) {
  const errors = [];
  const ctx = context({ console: { error: (m) => errors.push(m) } });
  vm.runInContext(fs.readFileSync(path.join(ROOT, "js/progress.js"), "utf8"), ctx);
  ctx.window.siteProgress = ctx.siteProgress;
  vm.runInContext(fs.readFileSync(path.join(ROOT, "js/lab.js"), "utf8"), ctx);
  ctx.window.Lab.experiment({ id: "x", title: "X", card: fake(), lock() {}, setup, sandbox() {}, challenges: [{ id: "c", short: "", ref: "1.1", prompt: "", options: [], answer: "a", why: "", ...challenge }] });
  return errors;
}

test("engine guard stays quiet when setup calls stage once", () => {
  let calls = 0;
  const errors = runEngine({ stage: () => calls++ }, (c) => c.stage());
  assert.deepStrictEqual([calls, errors], [1, []]);
});

test("engine guard reports a setup that skips stage, without calling it", () => {
  let calls = 0;
  const errors = runEngine({ stage: () => calls++ }, () => {});
  assert.strictEqual(calls, 0);
  assert.match(errors[0], /x\/c: setup did not call/);
});

test("engine guard reports a challenge with no stage", () => {
  assert.match(runEngine({}, () => {})[0], /x\/c: challenge has no stage/);
});

test("Mathematics Chapter 1 fixed challenges match independent logic, quantifier, set and counting calculations", () => {
  const defs = loadExperiments("maths/ch1-logic-and-sets-lab.html");
  const check = (d, c) => {
    const x = c.data;
    let answer;
    if (d.id === "logic") {
      answer = c.id === "false-antecedent" || c.id === "inclusive-or" ? "True" : "False";
      if (c.id === "false-antecedent") assert.equal(x.p, false);
      if (c.id === "one-false-row") assert.equal(x.p && !x.q, true);
      if (c.id === "inclusive-or") assert.equal(x.p || x.q, true);
      if (c.id === "iff-mismatch") assert.notEqual(x.p, x.q);
    } else if (d.id === "equivalent") {
      if (c.id === "row-tt") answer = String(!x.p || x.q) === "true" ? "True" : "False";
      else if (c.id === "row-tf") answer = (!x.p || x.q) ? "True" : "False";
      else if (c.id === "negated-and") answer = !(x.p && x.q) ? "True" : "False";
      else answer = (x.q || !x.p) ? "True" : "False";
    } else if (d.id === "quantifiers") {
      if (c.id === "all-true" || c.id === "counterexample") answer = x.values.every(Boolean) ? "True" : "False";
      else answer = x.values.some(Boolean) ? "True" : "False";
    } else if (d.id === "sets") {
      const u=x.u,a=x.a,b=x.b;
      const values = x.op === "union" ? u.filter(v=>a.includes(v)||b.includes(v)) : x.op === "intersection" ? u.filter(v=>a.includes(v)&&b.includes(v)) : x.op === "difference" ? u.filter(v=>a.includes(v)&&!b.includes(v)) : u.filter(v=>!a.includes(v)&&!b.includes(v));
      answer = "{" + values.join(",") + "}";
    } else {
      answer = String(x.kind === "subsets" ? 2 ** x.a : x.a * x.b);
    }
    assert.equal(c.answer, answer, d.id + "/" + c.id + ": " + c.prompt);
  };
  for (const d of defs) for (const c of d.challenges) check(d,c);
});
