const test = require("node:test");
const assert = require("node:assert/strict");
const C = require("../js/apdr/ch7a-physics.js");

test("memory traces distinguish shared mutation, copy, and rebinding", () => {
  assert.match(C.memory("alias").join(" "), /both names/);
  assert.match(C.memory("copy").join(" "), /distinct/);
  assert.match(C.memory("rebind").join(" "), /a still points/);
  assert.throws(() => C.memory("bad"), RangeError);
});

test("type-system, abstraction, and ownership models report their rules", () => {
  assert.match(C.classify("forms").join(" "), /parametric/);
  assert.match(C.abstraction("mangling").join(" "), /remains possible/);
  assert.match(C.lifetime("cycle").join(" "), /weak_ptr/);
});

test("compiler traces separate the pipeline, SSA merge, and bytecode", () => {
  assert.match(C.compiler("phi").join(" "), /selects the incoming value/);
  const pipeline = C.compiler("pipeline");
  assert.ok(pipeline.findIndex(row => row.startsWith("IR generation")) > pipeline.findIndex(row => row.startsWith("Parsing")));
  assert.ok(pipeline.findIndex(row => row.startsWith("IR generation")) < pipeline.findIndex(row => row.startsWith("IR is optimized")));
  assert.match(C.compiler("python")[0], /CPython.*bytecode/);
});

test("factorial trace includes the base call and rejects out-of-range inputs", () => {
  const trace = C.factorial(4).join(" ");
  assert.match(trace, /fact\(4\) → fact\(3\) → fact\(2\) → fact\(1\) → fact\(0\)/);
  assert.match(trace, /Result: 24/);
  assert.equal(C.factorial(0).at(-1), "Result: 1");
  assert.equal(C.factorial(12).at(-1), "Result: 479001600");
  assert.throws(() => C.factorial(""), RangeError);
  assert.throws(() => C.factorial(-1), RangeError);
  assert.throws(() => C.factorial(13), RangeError);
});

test("trace selectors reject inherited JavaScript property names", () => {
  for (const trace of [C.memory, C.classify, C.abstraction, C.lifetime, C.compiler]) {
    assert.throws(() => trace("constructor"), RangeError);
  }
});
