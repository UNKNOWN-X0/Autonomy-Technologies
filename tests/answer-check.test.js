// The practice pages' typed-answer checker: the forms it accepts, the ones it refuses, and every stored answer on a
// practice page (each must read, and must accept itself).
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const A = require("../js/answer-check.js");

const ok = (typed, answer, options) => assert.strictEqual(A.check(typed, answer, options).ok, true, "“" + typed + "” should match “" + answer + "”: " + A.check(typed, answer, options).message);
const no = (typed, answer, options, status) => {
  const r = A.check(typed, answer, options);
  assert.strictEqual(r.ok, false, "“" + typed + "” should not match “" + answer + "”");
  if (status) assert.strictEqual(r.status, status, r.message);
};
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + " ≈ " + b);

test("a + bi in any spacing, with i or j, in any order of terms", () => {
  ok("3+2i", "3 + 2i");
  ok("  3 +2 i ", "3+2i");
  ok("2i + 3", "3 + 2i");
  ok("3 + 2j", "3 + 2i");
  ok("3 − 2i", "3 - 2i"); // the minus sign of the site
  ok("-i", "0 - 1i");
  ok("i", "0 + 1i");
  ok("5", "5 + 0i");
  ok("z = 3 + 2i", "3 + 2i");
  no("3 + 2i", "3 - 2i", null, "wrong");
  no("2 + 3i", "3 + 2i");
  no("3", "3 + 2i");
});

test("fractions, roots, pi and decimals", () => {
  ok("3/4", "0.75");
  ok("1/2 + sqrt(3)/2 i", "0.5 + 0.8660254037844386i");
  ok("√3/2 + i/2", "sqrt(3)/2 + 1/2 i");
  ok("(1+i)/(1-i)", "i");
  ok("(1 + 2i)(3 - i)", "5 + 5i");
  ok("2pi/3", "2*pi/3");
  ok("2π/3", "pi/3 + pi/3");
  ok("sqrt2", "1.4142135623730951");
  ok("sqrt(-4)", "2i");
  ok("i^2", "-1");
  ok("i^11", "-i");
  ok("(1+i)^4", "-4");
  ok("-2^2", "-4"); // the sign binds looser than the power
  ok("2^-1", "1/2");
  ok("(3 + 4i)²", "-7 + 24i");
  no("1.414", "sqrt(2)", null, "wrong"); // a rounded decimal is not the number
  ok("1.414", "sqrt(2)", { tol: 1e-3 }); // unless the question allows it
  ok("0.3333333333", "1/3"); // ten digits are within 1e-9
  no("0.33", "1/3");
});

test("polar form: any angle that is the same mod 2π", () => {
  ok("2e^(i pi/3)", "1 + sqrt(3) i");
  ok("2 e^(i pi/3)", "2e^(i pi/3)", { form: "polar" });
  ok("2e^(i(pi/3 + 2pi))", "2e^(i pi/3)", { form: "polar" });
  ok("2e^{-i 5pi/3}", "2e^(i pi/3)", { form: "polar" });
  ok("sqrt(2) e^(i pi/4)", "1 + i", { form: "polar" });
  ok("√2 ⅇ^(iπ/4)", "1 + i", { form: "polar" });
  ok("exp(i pi)", "-1");
  ok("e^(i pi) + 1", "0");
  ok("e^(2 + i pi/2)", "e^2 i");
  no("2e^(i pi/6)", "2e^(i pi/3)", { form: "polar" }, "wrong");
  no("1 + sqrt(3) i", "2e^(i pi/3)", { form: "polar" }, "form"); // right number, wrong form
  no("2e^(i pi/3)", "1 + sqrt(3) i", { form: "cartesian" }, "form");
  ok("1 + 1.7320508075688772 i", "1 + sqrt(3) i", { form: "cartesian" });
});

test("a plain angle, with an optional period", () => {
  ok("7pi/6", "7pi/6");
  no("-5pi/6", "7pi/6", null, "wrong"); // the principal argument is not the same number
  ok("-5pi/6", "7pi/6", { mod: "2pi" });
  ok("7pi/6 + 4pi", "7pi/6", { mod: 2 * Math.PI });
  no("7pi/6 + pi", "7pi/6", { mod: "2pi" });
  no("i", "0", { mod: "2pi" });
});

test("sets of answers in any order", () => {
  ok("{1, -1}", "{-1, 1}");
  ok("1, -1", "{-1, 1}");
  ok("-1; 1", "1, -1");
  ok("1 and -1", "{1, -1}");
  ok("{1, i, -1, -i}", "{-i, -1, i, 1}");
  ok("±1", "{1, -1}");
  ok("1 ± i", "{1 + i, 1 - i}");
  ok("{sqrt(2)e^(i pi/4), sqrt(2)e^(i 3pi/4)}", "{1 + i, -1 + i}");
  ok("z_1 = 1, z_2 = -1", "{1, -1}");
  ok("{(1+i)/2, 3}", "3, 0.5 + 0.5i");
  no("{1}", "{1, -1}", null, "count");
  no("{1, 1}", "{1, -1}", null, "wrong"); // a repeat does not stand for the other root
  no("{1, -1, i}", "{1, -1}", null, "count");
  no("1, 2", "{1, -1}", null, "wrong");
  no("{1, -1}", "1", null, "count");
});

test("a typo is reported as unreadable, not as wrong", () => {
  no("3 +* 2i", "3 + 2i", null, "unreadable");
  no("3 + 2i)", "3 + 2i", null, "unreadable");
  no("(3 + 2i", "3 + 2i", null, "unreadable");
  no("3 + 2x", "3 + 2i", null, "unreadable");
  no("2 3", "6", null, "unreadable");
  no("1/0", "1", null, "unreadable");
  no("alert(1)", "1", null, "unreadable");
  no("3 + 2i; ", "5", null, "wrong"); // a trailing separator is ignored
  no("", "1", null, "empty");
  no("   ", "1", null, "empty");
  assert.throws(() => A.check("1", "3 +"), A.AnswerError); // a broken stored answer is a bug, not the student's mistake
});

test("evaluate: precedence, implicit products and complex functions", () => {
  const z = A.evaluate("2 + 3i * 2");
  near(z.re, 2);
  near(z.im, 6);
  const w = A.evaluate("(1+i)(1-i)");
  near(w.re, 2);
  near(w.im, 0);
  near(A.evaluate("cos(0)").re, 1);
  near(A.evaluate("sin(pi/2)").re, 1);
  near(A.evaluate("cos(i)").re, Math.cosh(1)); // complex cosine
  near(A.evaluate("2^(1/2)").re, Math.SQRT2);
  near(A.evaluate("e^(i pi/2)").im, 1);
  near(A.evaluate("sqrt 2 / 2").re, Math.SQRT1_2);
  near(A.evaluate("3 sqrt(2)").re, 3 * Math.SQRT2);
});

test("a vector is an ordered list of real numbers (kind vector)", () => {
  const v = { kind: "vector" };
  ok("(1, 2, 3)", "(1,2,3)", v);
  ok("1, 2, 3", "(1, 2, 3)", v);
  ok("[1, 2, 3]", "(1, 2, 3)", v); // a square bracket is a bracket
  ok("u = (1, 2, 3)", "(1, 2, 3)", v);
  ok("(−4, 7, −1)", "(-4, 7, -1)", v); // the minus sign of the site
  ok("(2/15, -2/3, 11/15)", "(2/15, -2/3, 11/15)", v);
  ok("(0.1333333333333333333, -0.6666666666666666, 0.7333333333333333)", "(2/15, -2/3, 11/15)", v);
  ok("(4sqrt(5)/9, 0, 1)", "(sqrt(80)/9, 0, 1)", v);
  ok("(1, 2, 3,)", "(1, 2, 3)", v); // a trailing comma
  ok("(3.0, 22.5, −7.5)", "(3, 45/2, -15/2)", v);
  ok("(0.5, 1)", "(1/2, 1)", { kind: "vector", tol: 0.01 });
  ok("(0.499, 1.004)", "(1/2, 1)", { kind: "vector", tol: 0.01 });
  no("(3, 2, 1)", "(1, 2, 3)", v, "wrong"); // the order is part of the answer
  no("(1, 2, 4)", "(1, 2, 3)", v, "wrong");
  no("(-1, -2, -3)", "(1, 2, 3)", v, "wrong");
  no("(1, 2)", "(1, 2, 3)", v, "count");
  no("(1, 2, 3, 4)", "(1, 2, 3)", v, "count");
  no("6", "(1, 2, 3)", v, "count");
  no("(1, 2, 3", "(1, 2, 3)", v, "unreadable");
  assert.match(A.check("(1, 2, 3", "(1, 2, 3)", v).message, /bracket is not closed/); // names the real fault
  no("(1,, 3)", "(1, 2, 3)", v, "unreadable");
  no("(1, 2, i)", "(1, 2, 0)", v, "unreadable"); // a component is real
  no("(1, 2, three)", "(1, 2, 3)", v, "unreadable");
  no("", "(1, 2, 3)", v, "empty");
  assert.match(A.check("(1, 2)", "(1, 2, 3)", v).message, /3 components/);
  assert.throws(() => A.check("(1, 2, 3)", "(1, 2, 3", v), A.AnswerError);
  // without the kind the same list is an unordered set of numbers, as before
  ok("3, 2, 1", "1, 2, 3");
});

test("true and false, alone or as a list in order (kind bool)", () => {
  const b = { kind: "bool" };
  ok("true", "true", b);
  ok("T", "true", b);
  ok(" yes ", "T", b);
  ok("F", "false", b);
  ok("no", "false", b);
  ok("T, T, F", "T, T, F", b);
  ok("t t f", "T, T, F", b);
  ok("{T; T; F}", "T, T, F", b);
  ok("T and F", "T, F", b);
  ok("TRUE, false", "T, F", b);
  no("false", "true", b, "wrong");
  no("T, F, T", "T, T, F", b, "wrong"); // the order is part of the answer
  no("T, T", "T, T, F", b, "count");
  no("T", "T, F", b, "count");
  no("maybe", "T", b, "unreadable");
  no("1", "T", b, "unreadable");
  no("T, x", "T, F", b, "unreadable");
  no("", "T", b, "empty");
  assert.throws(() => A.check("T", "maybe", b), A.AnswerError);
});

test("a set of plain things in any order (kind set)", () => {
  const s = { kind: "set" };
  ok("{a, d}", "{a, d}", s);
  ok("{d,a}", "{a, d}", s);
  ok("a, d", "{a, d}", s);
  ok("a and d", "{a, d}", s);
  ok("A = {A, D}", "{a, d}", s); // case is ignored; a leading name is dropped
  ok("{ a , d , }", "{a, d}", s);
  ok("{a, a, d}", "{a, d}", s); // a member written twice is still one member
  ok("{6, 7}", "{7, 6}", s);
  ok("{2.0, −3}", "{-3, 2}", s); // numbers are numbers and the site's minus counts
  ok("{(a, 2), (a, 5), (b, 2), (b, 5)}", "{(a,2),(a,5),(b,2),(b,5)}", s);
  ok("{(b,5),(a,5),(b,2),(a,2)}", "{(a, 2), (a, 5), (b, 2), (b, 5)}", s);
  ok("{[a, 2], [a, 5]}", "{(a, 2), (a, 5)}", s);
  ok("{(T, T, F), (F, T, F)}", "{(t,t,f),(f,t,f)}", s);
  ok("{(F,T,F)}", "(F, T, F)", s); // one member, with or without braces
  ok("∅", "{}", s);
  ok("{ }", "∅", s);
  ok("empty set", "{}", s);
  no("{a}", "{a, d}", s, "count");
  no("{a, d, e}", "{a, d}", s, "count");
  no("{a, e}", "{a, d}", s, "wrong");
  no("{(2, a), (5, a)}", "{(a, 2), (a, 5)}", s, "wrong"); // an ordered pair is not its reverse
  no("{(a, 2), (a, 5), (b, 2)}", "{(a, 2), (a, 5), (b, 2), (b, 5)}", s, "count");
  no("{}", "{a}", s, "count");
  no("{a, d", "{a, d}", s, "unreadable");
  no("{(a, 2}, d}", "{a, d}", s, "unreadable");
  no("{a,, d}", "{a, d}", s, "unreadable");
  no("a, d)", "{a, d}", s, "unreadable");
  no("", "{a}", s, "empty");
});

test("digit strings keep leading zeros and accept a valid optional prefix (kind digits)", () => {
  const d = { kind: "digits" };
  ok(" 0b 00_101 ", "00101", d);
  ok("0O0071", "0071", d);
  ok("001A", "0x001a", d);
  ok("0X00_aF", "00AF", d);
  ok("0x010", "0b010", d); // compare spelling, regardless of the prefix's base
  ok("0 b_7f", "0B7F", d);
  ok("0b", "0B", d); // with no digits after it, 0b is not a prefix
  ok("0B0101", "0B0101", d); // a spelling match can also look like a valid prefix
  ok("0x0B7F", "0B7F", d);
  ok("0x0B0101", "0B0101", d);
  no("7F", "0B7F", d, "wrong");
  no("102", "0B102", d, "wrong"); // 102 has an invalid binary digit, so 0B is part of the spelling
  no("0b101", "00101", d, "wrong");
  no("000101", "00101", d, "wrong");
  assert.match(A.check("0b101", "00101", d).message, /check the number of digits/i);
  no("0o89", "89", d, "unreadable");
  no("0x", "00", d, "unreadable");
  no("0x1g", "01", d, "unreadable");
  no("-001", "001", d, "unreadable");
  no("1 + 1", "2", d, "unreadable");
  no("", "001", d, "empty");
  assert.throws(() => A.check("01", "0x1g", d), A.AnswerError);
});

test("program output preserves case and spacing within a line (kind text)", () => {
  const t = { kind: "text" };
  ok("Total:  42  \r\n \r\n", "Total:  42", t);
  ok("  indented", "  indented  ", t);
  ok("<b>print('Ready')</b>", "<b>print('Ready')</b>", t);
  for (const typed of ["total:  42", "Total: 42", " Total:  42", "TOTAL:42"]) {
    const r = A.check(typed, "Total:  42", t);
    assert.strictEqual(r.status, "wrong");
    assert.match(r.message, /check capitals and spaces/i);
    assert.doesNotMatch(r.message, /Total:  42/);
  }
  no("\nTotal:  42", "Total:  42", t, "wrong");
  no("Total:\n42", "Total:  42", t, "wrong");
  no("1 + 1", "2", t, "wrong");
  no("", "Ready", t, "empty");
});

test("every stored answer on a practice page reads and accepts itself", () => {
  const dir = path.join(__dirname, "..", "maths");
  fs.readdirSync(dir).filter((f) => /-practice\.html$/.test(f)).forEach((file) => {
    const html = fs.readFileSync(path.join(dir, file), "utf8");
    const boxes = html.match(/<div class="answer-check"[^>]*>/g) || [];
    boxes.forEach((tag) => {
      const attr = (name) => {
        const m = new RegExp(" data-" + name + '="([^"]*)"').exec(tag);
        return m ? m[1].replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&") : null;
      };
      const answer = attr("answer");
      assert.ok(answer, file + ": an answer box without data-answer: " + tag);
      const options = { form: attr("form") || undefined, mod: attr("mod") || undefined, tol: attr("tol") || undefined, kind: attr("kind") || undefined };
      const r = A.check(answer, answer, options);
      assert.strictEqual(r.ok, true, file + ": “" + answer + "” does not accept itself: " + r.message);
    });
  });
});
