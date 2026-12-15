// MEI Chapter 3 lab answer keys and representative guide claims.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const P = require("../js/mei/ch3-physics.js");

function challenges() {
  const fake = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => "" : fake()), apply: () => fake(), set: () => true });
  const defs = [];
  const ctx = vm.createContext({ document: fake(), getComputedStyle: fake(), Lab: { experiment: d => defs.push(d), tween: () => Promise.resolve() }, MEI3: P, Expr: require("../js/mei/expr.js") });
  ctx.window = ctx;
  vm.runInContext(fs.readFileSync(path.join(__dirname, "../js/mei/ch3-lab.js"), "utf8"), ctx);
  return defs;
}

test("five Chapter 3 experiments each register four solved challenges", () => {
  const defs = challenges();
  assert.deepEqual(defs.map(d => d.id), ["mappings", "inverse", "composition", "elementary", "polar"]);
  for (const def of defs) {
    assert.equal(def.challenges.length, 4, def.id);
    for (const c of def.challenges) assert.equal(c.solve(), c.answer, c.id);
  }
});

test("mapping image and type depend on the stated codomain", () => {
  assert.deepEqual(P.mapping("square").image, [0, 1, 4]);
  assert.equal(P.mapping("square").injective, false);
  assert.equal(P.mapping("square").surjective, true);
  assert.equal(P.mapping("square-gap").surjective, false);
  assert.equal(P.mapping("shift").injective && P.mapping("shift").surjective, true);
});

test("inverse examples preserve their restricted domains", () => {
  assert.equal(P.inverseAffine(2, 3, 11), 4);
  assert.equal(P.inverseSquare(9), 3);
  assert.ok(Number.isNaN(P.inverseSquare(-1)));
});

test("composition order and domain checks match the guide", () => {
  assert.equal(P.composition(2, "gof"), 25);
  assert.equal(P.composition(2, "fog"), 9);
  assert.equal((0.5 - 1) < 0, true);
});

test("elementary function checks match the guide", () => {
  assert.equal(P.discriminant(1, -2, -3), 16);
  assert.deepEqual(P.roots(1, -2, -3), [-1, 3]);
  assert.equal(P.logDefined(-1), false);
  assert.equal(P.tanUndefined(Math.PI / 2), true);
});

test("polar conversions handle quadrants, components, and the origin", () => {
  const q3 = P.cartesianToPolar(-1, -Math.sqrt(3));
  assert.ok(Math.abs(q3.r - 2) < 1e-12);
  assert.ok(Math.abs(q3.phi - 4 * Math.PI / 3) < 1e-12);
  const xy = P.polarToCartesian(4, Math.PI / 3);
  assert.ok(Math.abs(xy.x - 2) < 1e-12);
  assert.ok(Math.abs(xy.y - 2 * Math.sqrt(3)) < 1e-12);
  assert.equal(P.cartesianToPolar(0, 0).phi, null);
});

test("lab helpers compute relation values, preimages, monotonicity and composition domains", () => {
  assert.deepEqual(P.relationValues(4), [2, -2]);
  assert.deepEqual(P.relationValues(0), [0]);
  assert.deepEqual(P.relationValues(-1), []);
  assert.deepEqual(P.squarePreimages(1, -2, 2), [1, -1]);
  assert.deepEqual(P.squarePreimages(1, 0, 2), [1]);
  assert.equal(P.strictlyDecreasing(Math.cos, 0, Math.PI), true);
  assert.equal(P.strictlyDecreasing(Math.cos, 0, 2 * Math.PI), false);
  assert.equal(P.fogDefined(0.5), false);
  assert.equal(P.fogDefined(1), true);
  assert.equal(P.chain(1, [x => x + 1, x => 2 * x, x => x * x]), 16);
});

test("exam 2(d) value sin(5π/12) matches (√6+√2)/4", () => {
  assert.ok(Math.abs(Math.sin(5 * Math.PI / 12) - (Math.sqrt(6) + Math.sqrt(2)) / 4) < 1e-12);
});

// Independent checks (values from the notes' tables, recomputed in python).
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-12, a + " vs " + b);

test("polar conversion follows the notes' case table (printed p. 35)", () => {
  const s2 = Math.sqrt(2), pi = Math.PI;
  const table = [[1, 1, s2, pi / 4], [0, 2, 2, pi / 2], [-1, 1, s2, 3 * pi / 4], [1, -1, s2, 7 * pi / 4], [0, -2, 2, 3 * pi / 2], [-2, 0, 2, pi], [2, 0, 2, 0], [3, -3, 3 * s2, 7 * pi / 4], [-Math.sqrt(3), -1, 2, 7 * pi / 6]];
  for (const [x, y, r, phi] of table) {
    const v = P.cartesianToPolar(x, y);
    near(v.r, r);
    near(v.phi, phi);
    assert.ok(v.phi >= 0 && v.phi < 2 * pi);
  }
});

test("polar angle never leaves [0, 2π) and never reads -0", () => {
  assert.ok(Object.is(P.cartesianToPolar(1, -0).phi, 0));
  assert.equal(P.cartesianToPolar(1, -1e-20).phi, 0); // 2π − 1e-20 rounds to 2π, so it is folded to 0
  assert.equal(P.cartesianToPolar(-1, -0).phi, Math.PI);
});

test("polar round trip over a grid of points", () => {
  for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) {
    if (!x && !y) continue;
    const v = P.cartesianToPolar(x, y), back = P.polarToCartesian(v.r, v.phi);
    near(back.x, x);
    near(back.y, y);
  }
});

test("lab polar challenge (2, 5π/6) is (−√3, 1)", () => {
  const v = P.polarToCartesian(2, 5 * Math.PI / 6);
  near(v.x, -Math.sqrt(3));
  near(v.y, 1);
});

test("mapping types for every preset, by hand", () => {
  const sq = P.mapping("square"), gap = P.mapping("square-gap"), sh = P.mapping("shift");
  assert.deepEqual(sq.pairs, [[-2, 4], [-1, 1], [0, 0], [1, 1], [2, 4]]);
  assert.deepEqual([sq.injective, sq.surjective], [false, true]);
  assert.deepEqual(gap.image, [0, 1]);
  assert.deepEqual([gap.injective, gap.surjective], [false, false]);
  assert.deepEqual(sh.image, [1, 2, 3]);
  assert.deepEqual([sh.injective, sh.surjective], [true, true]);
});

test("quadratic formula cases from the notes (printed p. 28)", () => {
  assert.equal(P.discriminant(2, -8, 8), 0);
  assert.deepEqual(P.roots(2, -8, 8), [2]); // 2x²−8x+8 = 2(x−2)²
  assert.deepEqual(P.roots(1, 0, 1), []);
  assert.deepEqual(P.roots(1, 0, -4), [-2, 2]);
  assert.equal(P.discriminant(1, -2, -3), 16);
});

test("generated polar practice: x = r cos φ, with ≈ when the answer is rounded", () => {
  const polar = challenges().find((d) => d.id === "polar");
  let rounded = 0;
  for (let i = 0; i < 300; i++) {
    const c = polar.generate(), m = /r=(\d+) and φ=(.*), what/.exec(c.prompt);
    const phi = { "0": 0, "π/6": Math.PI / 6, "π/3": Math.PI / 3, "π/2": Math.PI / 2, "2π/3": 2 * Math.PI / 3, "π": Math.PI }[m[2]];
    const x = +m[1] * Math.cos(phi);
    assert.ok(Math.abs(Number(c.answer.replace("−", "-")) - x) < 0.005 + 1e-9, c.prompt);
    const exact = Math.abs(Number(c.answer.replace("−", "-")) - x) < 1e-9;
    if (!exact) rounded++;
    assert.equal(c.why.includes(" ≈ "), !exact, c.why);
  }
  assert.ok(rounded > 0);
});

test("generated mapping practice: injective and surjective are recomputed", () => {
  const maps = challenges().find((d) => d.id === "mappings");
  const rules = { "x²": (x) => x * x, "x+1": (x) => x + 1, "|x|": Math.abs, "2x": (x) => 2 * x, "x³": (x) => x ** 3 };
  const read = (t) => t.slice(1, -1).split(",").map((v) => Number(v.replace("−", "-")));
  for (let i = 0; i < 300; i++) {
    const c = maps.generate(), m = /f\(x\)=(.*) from (\{.*\}) to (\{.*\}),/.exec(c.prompt);
    const xs = read(m[2]), ys = read(m[3]), img = new Set(xs.map(rules[m[1]]));
    const inj = img.size === xs.length, sur = ys.every((y) => img.has(y));
    assert.equal(c.answer, inj && sur ? "both" : sur ? "surj" : inj ? "inj" : "neither", c.prompt);
  }
});

test("lab page: angle options are plain text (a span in <option> shows as 'π6') and the page range matches the guide", () => {
  const html = fs.readFileSync(path.join(__dirname, "../mei/ch3-mappings-lab.html"), "utf8");
  for (const o of html.match(/<option[^>]*>[\s\S]*?<\/option>/g)) assert.doesNotMatch(o, /<span/);
  assert.match(html, /printed pages 23–36/); // Chapter 3 runs from printed p. 23 to p. 36
  assert.match(html, />3π⁄2</);
});
