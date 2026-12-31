/* Mathematics Chapter 6a: complex pairs [real, imaginary], with null for ∞.
   Curves use the guide's equation E|z|² + F x + G y + H = 0. No DOM. */
(function (root) {
  "use strict";

  const C = typeof module === "object" && module.exports ? require("./ch4-physics.js") : root.MATHS4;
  const { add, sub, mul, div, abs, arg, fromPolar, num } = C;
  const zero = [0, 0];
  const one = [1, 0];
  const scale = (z, k) => mul(z, [k, 0]);
  const distance = (a, b) => abs(sub(a, b));
  const squared = ([x, y]) => x * x + y * y;
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1];

  function circle(m, r) {
    return [1, -2 * m[0], -2 * m[1], squared(m) - r * r];
  }

  function line(n, offset) {
    return [0, n[0], n[1], -offset];
  }

  function geometry([E, F, G, H]) {
    const n = [F, G];
    if (E === 0) {
      const unit = scale(n, 1 / abs(n));
      return { kind: "line", mid: scale(unit, -H / abs(n)), along: [-unit[1], unit[0]] };
    }
    return {
      kind: "circle",
      mid: scale(n, -1 / (2 * E)),
      r: Math.sqrt(Math.max(0, squared(n) - 4 * E * H)) / (2 * Math.abs(E)),
    };
  }

  function ratioCurve(a, b, k) {
    const kk = k * k;
    const [F, G] = scale(sub(scale(b, kk), a), 2);
    return [1 - kk, F, G, squared(a) - kk * squared(b)];
  }

  function ratioTrace({ a, b, k }, t, reach) {
    const g = geometry(ratioCurve(a, b, k));
    const start = scale(add(a, scale(b, k)), 1 / (1 + k));
    if (g.kind === "line") return add(start, scale(g.along, reach * t));
    const angle = arg(sub(start, g.mid));
    const halfTurn = t * Math.min(C.TAU, reach / g.r) / 2;
    return add(start, fromPolar(2 * g.r * Math.sin(halfTurn), angle + halfTurn + Math.PI / 2));
  }

  function coefficients({ p, q, s }, c = 1) {
    return { a: scale(p, c), b: scale(sub(q, mul(p, s)), c), c: [c, 0], d: scale(s, -c) };
  }

  function split({ a, b, c, d }) {
    if (abs(c) === 0) return { p: div(b, d), q: div(a, d), s: null };
    return { p: div(a, c), q: div(sub(mul(b, c), mul(a, d)), mul(c, c)), s: div(scale(d, -1), c) };
  }

  function reciprocal(z) {
    if (z === null) return zero;
    return abs(z) === 0 ? null : div(one, z);
  }

  function map({ p, q, s }, z) {
    if (s === null) return z === null ? null : add(p, mul(q, z));
    if (z === null) return p;
    const inverse = reciprocal(sub(z, s));
    return inverse === null ? null : add(p, mul(q, inverse));
  }

  const stepNames = ["Start", "Shift by −s", "Reciprocal", "Turn and stretch", "Shift by p"];

  function stepInput(z) {
    return circle(add(z, [0.65, 0]), 0.65);
  }

  function stepMoves({ p, q, s }) {
    return [
      { shift: scale(s, -1), factor: one },
      null, // reciprocal
      { shift: zero, factor: q },
      { shift: p, factor: one },
    ];
  }

  // Substitute z = (w − shift)/factor in the curve equation.
  function affineCurve([E, F, G, H], { shift, factor }) {
    const L = mul([F, G], factor);
    const [u, v] = sub(L, scale(shift, 2 * E));
    return [E, u, v, E * squared(shift) - dot(L, shift) + H * squared(factor)];
  }

  function reciprocalCurve([E, F, G, H]) {
    // When the pole is on the curve, floating point can leave a tiny non-zero H.
    const tolerance = 16 * Number.EPSILON * Math.max(Math.abs(E), Math.abs(F), Math.abs(G), Math.abs(H));
    return [Math.abs(H) <= tolerance ? 0 : H, F, -G, E];
  }

  function imageCurve(m, curve) {
    if (m.s === null) return affineCurve(curve, { shift: m.p, factor: m.q });
    return stepMoves(m).reduce((eq, move) => move ? affineCurve(eq, move) : reciprocalCurve(eq), curve);
  }

  function stepFigure(m, curve, z, step) {
    for (const move of stepMoves(m).slice(0, step)) {
      if (move) {
        curve = affineCurve(curve, move);
        if (z !== null) z = add(move.shift, mul(move.factor, z));
      } else {
        curve = reciprocalCurve(curve);
        z = reciprocal(z);
      }
    }
    return { curve, z };
  }

  // The displayed affine moves slide, turn and stretch the whole curve.
  // The reciprocal has a discrete change of coordinates, drawn as two exact frames.
  function stepTransition(m, previous, step, t) {
    const move = stepMoves(m)[step - 1];
    if (!move) {
      return { curve: reciprocalCurve(previous.curve), z: reciprocal(previous.z), opacity: t };
    }
    const change = {
      shift: scale(move.shift, t),
      factor: fromPolar(1 + (abs(move.factor) - 1) * t, arg(move.factor) * t),
    };
    return {
      curve: affineCurve(previous.curve, change),
      z: previous.z === null ? null : add(change.shift, mul(change.factor, previous.z)),
      opacity: 1,
    };
  }

  function fixedPoints({ p, q, s }) {
    if (s === null) {
      const divisor = sub(one, q);
      if (abs(divisor) > 0) return [div(p, divisor), null];
      return abs(p) > 0 ? [null] : null; // the identity fixes every point
    }
    // (z − p)(z − s) = q, so z = (p + s ± √((p − s)² + 4q))/2.
    const mid = scale(add(p, s), 0.5);
    const diff = sub(p, s);
    const disc = add(mul(diff, diff), scale(q, 4));
    if (abs(disc) === 0) return [mid];
    const halfRoot = fromPolar(Math.sqrt(abs(disc)) / 2, arg(disc) / 2);
    return [sub(mid, halfRoot), add(mid, halfRoot)];
  }

  function cx(z) {
    return z === null ? "∞" : C.cx(z);
  }

  function polynomial(a, b) {
    const term = C.near(a, one) ? "z" : C.near(a, [-1, 0]) ? "−z" :
      (a[1] ? "(" + cx(a) + ")" : cx(a)) + "z";
    if (abs(b) === 0) return term;
    const negative = b[0] < 0 || (b[0] === 0 && b[1] < 0);
    const value = negative ? scale(b, -1) : b;
    const label = value[0] && value[1] ? "(" + cx(value) + ")" : cx(value);
    return term + (negative ? " − " : " + ") + label;
  }

  function mapText(m, c) {
    if (c) {
      const { a, b, c: bottom, d } = coefficients(m, c);
      return "f(z) = (" + polynomial(a, b) + ") ÷ (" + polynomial(bottom, d) + ")";
    }
    const negative = m.q[0] < 0 || (m.q[0] === 0 && m.q[1] < 0);
    const factor = negative ? scale(m.q, -1) : m.q;
    const numerator = factor[0] && factor[1] ? "(" + cx(factor) + ")" : cx(factor);
    const denominator = polynomial(one, scale(m.s, -1));
    return "f(z) = " + cx(m.p) + (negative ? " − " : " + ") + numerator + " ÷ " + (denominator === "z" ? "z" : "(" + denominator + ")");
  }

  function ratioSpec(id, kind, scene, order) {
    const { a, b, k } = scene;
    const g = geometry(ratioCurve(a, b, k));
    const prefix = "For |z − a| = k|z − b|, use a = " + cx(a) + ", b = " + cx(b) + " and k = " + num(k) + ".";
    const rule = "ratio";
    if (kind === "shape") {
      return spec(id, "Shape at equal distances", "6.8", scene, order, rule,
        prefix + " What shape does z trace?", g.kind, ["line", "circle"],
        "The Distance-ratio circle rule gives a " + g.kind + " when <var>k</var> = " + num(k) + ". Every point on the perpendicular bisector is equally far from a and b.");
    }
    if (kind === "inside") {
      const closer = distance(g.mid, a) < g.r ? "a" : "b";
      return spec(id, "Which mark is inside", "6.8", scene, order, rule,
        prefix + " Which mark is inside the circle?", closer, ["a", "b", "Both"],
        "In the Distance-ratio circle rule, |<var>z</var> − <var>a</var>| is " + num(k) + " times |<var>z</var> − <var>b</var>|. The circle surrounds " + closer + " because its points stay closer to that mark.");
    }
    if (kind === "centre") {
      const unsquared = scale(sub(a, scale(b, k)), 1 / (1 - k));
      return spec(id, "Centre of a ratio circle", "6.8", scene, order, rule,
        prefix + " Where is the centre?", cx(g.mid), [cx(g.mid), cx(unsquared), cx(scale(add(a, b), 0.5))],
        "The centre in the Distance-ratio circle rule uses <var>k</var>², which is " + num(k * k) + " here. It gives " + cx(g.mid) + ". The midpoint belongs to the equal-distance line.");
    }
    return spec(id, "Radius of a ratio circle", "6.8", scene, order, rule,
      prefix + " What is the radius?", num(g.r), [num(g.r), num(k * g.r), num(distance(a, b))],
      "The Distance-ratio circle rule uses <var>k</var> times the distance between the marks, divided by |1 − <var>k</var>²|. Here the distance is " + num(distance(a, b)) + " and the divisor is " + num(Math.abs(1 - k * k)) + ", giving radius " + num(g.r) + ".");
  }

  function poleSpec(id, kind, m, order, extra = {}) {
    const { p, q, s } = m;
    const { start = add(s, [3, 0]), end = s, c } = extra;
    const scene = { m, start, end, hidePole: kind === "input" };
    const prefix = mapText(m, c) + ".";
    const rule = "infinity";
    if (kind === "input") {
      const { a, b } = coefficients(m, c);
      return spec(id, "Find the pole", "6.9", scene, order, rule,
        prefix + " Which input is the pole?", cx(s), [cx(s), cx(div(scale(b, -1), a)), cx(scale(s, -1))],
        "By Values at the pole and at ∞, the pole comes from the bottom. Its value is " + cx(s) + ", where the bottom vanishes and the top is " + cx(scale(q, c)) + ".");
    }
    if (kind === "at-pole") {
      const w = map(m, s);
      return spec(id, "Output at the pole", "6.9", scene, order, rule,
        prefix + " What is f(" + cx(s) + ") on the extended plane?", cx(w), [cx(w), "0", cx(p)],
        "Values at the pole and at ∞ sends " + cx(s) + " to " + cx(w) + ". The bottom becomes zero and the top stays non-zero, so nearby images have large modulus.");
    }
    if (kind === "at-infinity") {
      const w = map(m, null);
      return spec(id, "Output at infinity", "6.9", scene, order, rule,
        prefix + " What is f(∞)?", cx(w), [cx(w), "∞", cx(s)],
        "Values at the pole and at ∞ gives " + cx(w) + " from <var>a</var> divided by <var>c</var>. Far from the pole, the reciprocal term shrinks towards zero.");
    }
    const before = distance(map(m, start), p);
    const after = distance(map(m, end), p);
    const factor = after / before;
    return spec(id, "Distance from the value at infinity", "6.9", scene, order, "split",
      prefix + " The gap |z − s| to the pole drops from " + num(distance(start, s)) + " to " + num(distance(end, s)) + ". What is the new distance |w − p| as a multiple of the old one?",
      "×" + num(factor), ["×" + num(factor), "×" + num(1 / factor), "Unchanged"],
      "The Splitting rule gives |<var>w</var> − <var>p</var>| by dividing |<var>q</var>| by the gap. It grows from " + num(before) + " to " + num(after) + " because the gap is in the denominator.");
  }

  function stepsSpec(id, step, m, z, order) {
    // Translate a small circle with the marked point always on its rim.
    const curve = stepInput(z);
    const scene = { m, curve, z, toStep: step };
    const { p, q, s } = m;
    const at = (n) => stepFigure(m, curve, z, n).z;
    const before = at(step - 1);
    const after = at(step);
    const rule = "split";
    let question, wrong, why;
    if (step === 1) {
      question = "The pole is s = " + cx(s) + " and z = " + cx(z) + ". Where does the first shift send z?";
      wrong = [add(z, s), z];
      why = "The Splitting rule starts by subtracting the pole. Subtract " + cx(s) + " from " + cx(z) + " to get " + cx(after) + ".";
    } else if (step === 2) {
      question = "After the first shift, the point is " + cx(before) + ". Where does the reciprocal send it?";
      wrong = [C.conj(before), scale(before, 1 / squared(before))];
      why = "The Splitting rule applies the reciprocal after the first shift. Divide the conjugate by the squared modulus, " + num(squared(before)) + ", to get " + cx(after) + ".";
    } else if (step === 3) {
      question = "The reciprocal gives " + cx(before) + ". Where does the turn and stretch by q = " + cx(q) + " send it?";
      wrong = [scale(before, abs(q)), mul(before, scale(q, 1 / abs(q)))];
      why = "The Splitting rule next multiplies by <var>q</var>. Multiplying by " + cx(q) + " both turns the point and scales its distance from zero, giving " + cx(after) + ".";
    } else {
      question = mapText(m) + ". Where does z = " + cx(z) + " land after all four steps?";
      wrong = [before, mul(add(at(2), p), q)];
      why = "The Splitting rule gives " + cx(at(1)) + " after the first shift and " + cx(at(2)) + " after the reciprocal. Multiply by " + cx(q) + " to get " + cx(before) + ", then add " + cx(p) + " to get " + cx(after) + ".";
    }
    return spec(id, stepNames[step], "6.10", scene, order, rule,
      question, cx(after), [cx(after), ...wrong.map(cx)], why);
  }

  function inputCurve({ shape, m, offset, r }) {
    return shape === "line" ? line(one, m.s[0] + offset) : circle(add(m.s, [offset, 0]), r);
  }

  function imagesSpec(id, kind, scene, order) {
    const { m, shape, offset, r } = scene;
    const curve = inputCurve(scene);
    const from = geometry(curve);
    const g = geometry(imageCurve(m, curve));
    const prefix = mapText(m) + ".";
    const source = shape === "line" ? "the line Re z = " + cx(from.mid) :
      "the circle with centre " + cx(from.mid) + " and radius " + num(r);
    if (kind === "shape") {
      const on = g.kind === "line";
      return spec(id, "Shape of the image", "6.11", scene, order, "circle",
        prefix + " What shape is the image of " + source + "?", g.kind, ["line", "circle"],
        "By the Circle theorem, the pole " + cx(m.s) + (on ? " lies on " : " sits off ") + "the curve. " +
          (on ? "Its image contains ∞, so it is a line." : "Every point of the image is finite, so it is a circle."));
    }
    if (kind === "radius") {
      return spec(id, "Radius of the image of a line", "6.11", scene, order, "circle",
        prefix + " What is the radius of the image of " + source + "?",
        num(g.r), [num(g.r), num(2 * g.r), "The image is a line"],
        "By the Circle theorem, the line misses the pole and maps to a circle. Points equally far above and below the real axis map to conjugate pairs, so the two real images, " + cx(m.p) + " from ∞ and " + cx(map(m, from.mid)) + " from the point nearest the pole, are opposite ends of a diameter. Half their distance gives radius " + num(g.r) + ".");
    }
    if (kind === "disc") {
      const region = Math.abs(offset) < r ? "Outside the image circle" : "Inside the image circle";
      return spec(id, "Where the disc goes", "6.11", { ...scene, disc: true }, order, "disc",
        prefix + " Where does the inside of " + source + " go?", region,
        ["Outside the image circle", "Inside the image circle"],
        "Where the disc goes depends on the pole, " + cx(m.s) + ". Its distance from the centre is " + num(Math.abs(offset)) + " and the radius is " + num(r) + ", so the inside maps " + (Math.abs(offset) < r ? "outside." : "inside."));
    }
    const roots = fixedPoints(m);
    const pair = (points) => points.map(cx).join(" and ");
    return spec(id, "Fixed points of a map", "6.12", { ...scene, showFixed: true }, order, "fixed",
      prefix + " Which two points stay where they are?", pair(roots),
      [pair(roots), pair([m.s, m.p]), pair(roots.slice().reverse().map((z) => scale(z, -1)))],
      "The Fixed points rule sets f(<var>z</var>) = <var>z</var>. Solving (<var>z</var> − <var>p</var>)(<var>z</var> − <var>s</var>) = <var>q</var> gives " + pair(roots) + ", and each maps to itself.");
  }

  const rules = {
    ratio: ["Distance-ratio circle", "rule-ratio-circle"],
    infinity: ["Values at the pole and at ∞", "rule-infinity"],
    split: ["Splitting rule", "rule-split"],
    circle: ["Circle theorem", "rule-circle-theorem"],
    disc: ["Where the disc goes", "rule-disc"],
    fixed: ["Fixed points", "rule-fixed"],
  };

  function ruleQuestion(key, position) {
    const [answer, href] = rules[key];
    const distractors = key === "split" ? ["infinity", "circle"] :
      key === "infinity" ? ["ratio", "circle"] : ["split", key === "circle" ? "fixed" : "circle"];
    const options = distractors.map((name) => rules[name][0]);
    options.splice(position % (options.length + 1), 0, answer);
    return { answer, href: "#" + href, options };
  }

  function spec(id, short, ref, scene, order, rule, prompt, answer, choices, why) {
    const options = order.map((i) => choices[i]);
    return { id, short, ref, scene, rule: ruleQuestion(rule, options.indexOf(answer)), prompt, answer, options, why };
  }

  function fixed() {
    return {
      ratio: [
        ratioSpec("equal-distances", "shape", { a: [-5, -1], b: [3, 3], k: 1 }, [1, 0]),
        ratioSpec("inside-mark", "inside", { a: [-5, 0], b: [1, 3], k: 2 }, [1, 2, 0]),
        ratioSpec("square-the-ratio", "centre", { a: [-4, 3], b: [5, 0], k: 0.5 }, [1, 2, 0]),
        ratioSpec("radius-from-gap", "radius", { a: [-6, 0], b: [9, 0], k: 4 }, [2, 0, 1]),
      ],
      pole: [
        poleSpec("bottom-zero", "input", { p: [2, -1], q: [4, 2], s: [-3, 2] }, [1, 0, 2], { c: 2 }),
        poleSpec("at-the-pole", "at-pole", { p: [-2, 1], q: [3, 0], s: [1, 2] }, [0, 2, 1]),
        poleSpec("from-infinity", "at-infinity", { p: [3, -2], q: [-2, 1], s: [-2, -1] }, [2, 1, 0], { c: 2, start: [-1, -1], end: null }),
        poleSpec("shrink-the-gap", "gap", { p: [-1, 2], q: [0, 6], s: [2, -1] }, [1, 0, 2], { end: [2.75, -1] }),
      ],
      steps: [
        stepsSpec("first-shift", 1, { p: [-1, 2], q: [0, 3], s: [3, -2] }, [4, 1], [1, 2, 0]),
        stepsSpec("take-reciprocal", 2, { p: [2, 0], q: [0, 4], s: [1, 1] }, [-1, 3], [0, 1, 2]),
        stepsSpec("multiply-by-q", 3, { p: [1, -1], q: [0, 6], s: [-2, 1] }, [-1, 2], [1, 0, 2]),
        stepsSpec("last-shift", 4, { p: [-2, 3], q: [0, -5], s: [2, 1] }, [4, 2], [2, 1, 0]),
      ],
      images: [
        imagesSpec("circle-through-pole", "shape", { m: { p: [0, 1], q: [3, 0], s: [-2, 0] }, shape: "circle", offset: 4.5, r: 4.5 }, [0, 1]),
        imagesSpec("line-to-circle", "radius", { m: { p: [1, 0], q: [4, 0], s: [-1, 0] }, shape: "line", offset: 4, r: 2 }, [1, 2, 0]),
        imagesSpec("inside-to-outside", "disc", { m: { p: [-2, 0], q: [6, 0], s: [1, 0] }, shape: "circle", offset: 1, r: 2 }, [1, 0]),
        imagesSpec("two-fixed-points", "fixed", { m: { p: [2, 0], q: [8, 0], s: [0, 0] }, shape: "circle", offset: 1, r: 3 }, [0, 2, 1]),
      ],
    };
  }

  function generated(id, random = Math.random) {
    const between = (lo, hi) => lo + Math.floor(random() * (hi - lo + 1));
    const k = between(2, 5);
    const s = [between(-4, 3), between(-2, 2)];
    const p = [between(-4, -1), between(1, 3)];
    const q = [0, 2 * k];
    const order = [0, 1, 2];
    let question;
    if (id === "ratio") {
      const a = [between(-5, 0), between(-2, 2)];
      const b = add(a, [(k * k - 1) * between(1, 2) / 2, 0]);
      question = ratioSpec("gen-radius", "radius", { a, b, k }, order);
    } else if (id === "pole") {
      const gap = between(1, 4) / 2;
      question = poleSpec("gen-gap", "gap", { p, q, s }, order, { start: add(s, [gap * k, 0]), end: add(s, [gap, 0]) });
    } else if (id === "steps") {
      question = stepsSpec("gen-steps", 4, { p, q, s }, add(s, [1, between(1, 2)]), order);
    } else {
      const r = between(2, 5);
      const offset = r + between(0, 1);
      question = imagesSpec("gen-curve", "shape", { m: { p, q, s }, shape: "circle", offset, r }, [0, 1]);
    }
    for (const choices of [question.options, question.rule.options]) {
      for (let i = choices.length - 1; i > 0; i--) {
        const j = between(0, i);
        [choices[i], choices[j]] = [choices[j], choices[i]];
      }
    }
    return question;
  }

  const api = { add, sub, mul, abs, arg, fromPolar, scale, distance, num, cx, circle, geometry, ratioCurve, ratioTrace,
    coefficients, split, map, stepNames, stepInput, stepFigure, stepTransition, inputCurve, imageCurve, fixedPoints, mapText, fixed, generated };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MATHS6A = api;
})(this);
