// The pure parts of js/viz-play.js: reading data-frames, merging a frame into the figure's data, picking the key frames
// that print, and the numbers a morph interpolates. The player itself is checked in a browser (BrowserTests viz-play.spec.js).
const test = require("node:test");
const assert = require("node:assert");
const V = require("../js/viz-play.js");

const two = '[{"caption": "one", "scene+": "dot|1|1"}, {"caption": " two ", "scene": "x", "key": true}]';

test("parseFrames reads captions, key marks and the changed data", () => {
  const r = V.parseFrames(two);
  assert.strictEqual(r.error, "");
  assert.strictEqual(r.frames.length, 2);
  assert.deepStrictEqual(r.frames[0], { caption: "one", key: false, set: { "scene+": "dot|1|1" } });
  assert.deepStrictEqual(r.frames[1], { caption: "two", key: true, set: { scene: "x" } });
});

test("parseFrames rejects what the checker rejects", () => {
  assert.match(V.parseFrames("[{oops").error, /not valid JSON/);
  assert.match(V.parseFrames("{}").error, /at least two/);
  assert.match(V.parseFrames('[{"caption": "only"}]').error, /at least two/);
  assert.match(V.parseFrames('[{"caption": "a"}, 3]').error, /frame 2 is not an object/);
  assert.match(V.parseFrames('[{"caption": "a"}, {"scene": "x"}]').error, /frame 2 has no caption/);
  assert.match(V.parseFrames('[{"caption": "a"}, {"caption": "   "}]').error, /frame 2 has no caption/);
});

test("frameData replaces a value, and name+ adds to it", () => {
  const base = { kind: "scene", scene: "view|0|0|1|1; axis|x|0|1", xr: "0 1" };
  const [a, b] = V.parseFrames('[{"caption": "a", "scene+": "dot|1|1"}, {"caption": "b", "scene": "dot|0|0", "x-r": "0 5"}]').frames;
  assert.strictEqual(V.frameData(base, a).scene, "view|0|0|1|1; axis|x|0|1;dot|1|1");
  assert.strictEqual(V.frameData(base, b).scene, "dot|0|0");
  assert.strictEqual(V.frameData(base, b).xR, "0 5"); // dataset names are camel-cased
  assert.strictEqual(base.scene, "view|0|0|1|1; axis|x|0|1"); // the figure's own data is not changed
  assert.strictEqual(V.frameData({}, a).scene, "dot|1|1"); // adding to nothing is just the item
});

test("keyFrames: marked ones, else all up to four, else spread first to last", () => {
  const f = (n, keys = []) => Array.from({ length: n }, (_, i) => ({ key: keys.includes(i) }));
  assert.deepStrictEqual(V.keyFrames(f(3)), [0, 1, 2]);
  assert.deepStrictEqual(V.keyFrames(f(4)), [0, 1, 2, 3]);
  assert.deepStrictEqual(V.keyFrames(f(8)), [0, 2, 5, 7]);
  assert.deepStrictEqual(V.keyFrames(f(8, [6, 1])), [1, 6]);
  assert.strictEqual(V.keyFrames(f(8, [0, 1, 2, 3, 4, 5])).length, 4);
});

test("lerpAttr moves numbers and refuses a change of shape", () => {
  assert.strictEqual(V.lerpAttr("0 10", "10 20")(0.5), "5 15");
  assert.strictEqual(V.lerpAttr("M0 0L10 -10", "M10 0L20 10")(0.5), "M5 0L15 0");
  assert.strictEqual(V.lerpAttr("1,2 3,4", "1,2 3,4")(1), "1,2 3,4");
  assert.strictEqual(V.lerpAttr("0 0 L 5 5", "0 0 5 5"), null);
  assert.strictEqual(V.lerpAttr("0 0 5 5", "0 0 5"), null);
  assert.strictEqual(V.lerpAttr("none", "10"), null);
});

test("ease starts at 0, ends at 1, and rises monotonically", () => {
  assert.ok(Math.abs(V.ease(0)) < 1e-6);
  assert.ok(Math.abs(V.ease(1) - 1) < 1e-6);
  let last = -1;
  for (let t = 0; t <= 1; t += 0.05) { const v = V.ease(t); assert.ok(v >= last); last = v; }
});
