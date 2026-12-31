/* Typed-answer checker for the practice pages (docs/PRACTICE-STANDARD.md). It reads what a student types as a real or
   complex number, or a set of them, and compares it with the stored answer in any equivalent form. No DOM, so
   tests/answer-check.test.js runs it in Node; js/practice.js builds the answer box around it.

   Accepted: a + bi with i or j and any spacing; fractions 3/4; sqrt(2) or √2; pi or π; exp(), cos(), sin();
   powers with ^ (exponents in brackets: e^(i pi/3)); polar form r e^(i φ), where any angle that is the same mod 2π
   gives the same number; ² and ³; × · ÷ −; ± (two answers); sets in braces, or separated by commas, semicolons or
   "and", in any order.
   How it compares: both sides are evaluated in double precision and must agree to 1e-9 (relative above size 1), so an
   exact form, an equivalent form and a decimal typed to ten digits all pass, and a rounded decimal fails unless the
   question sets its own tolerance. This file never evaluates typed text as JavaScript.

   Other kinds of answer, chosen by options.kind (data-kind on the page):
   "bool" is true or false (T, F, yes, no), or a list of them in order, as in a truth-table column;
   "set" is a set of things that are not numbers, such as {a, c, e}, {(1, 2), (3, 4)} or {(T, F, T)}, in any order,
   compared by their spelling (case, spaces and the sign − ignored); numbers in it are compared as numbers;
   "vector" is an ordered list of real numbers, (a, b, c), compared place by place;
   "digits" is a digit string with significant leading zeros, ignoring case, separators and a valid base prefix;
   "text" is one line of program output, with case and spacing preserved except for trailing spaces and blank lines. */
(function (root) {
  var TOL = 1e-9,
    TWO_PI = 2 * Math.PI,
    WORDS = ["sqrt", "exp", "cos", "sin", "pi", "e", "i", "j"],
    FUNCS = { sqrt: 1, exp: 1, cos: 1, sin: 1 };

  function AnswerError(message) {
    this.message = message;
  }
  AnswerError.prototype = Object.create(Error.prototype);
  AnswerError.prototype.name = "AnswerError";

  // ---- complex numbers as {re, im} ----
  function c(re, im) {
    return { re: re, im: im || 0 };
  }
  function add(a, b) {
    return c(a.re + b.re, a.im + b.im);
  }
  function sub(a, b) {
    return c(a.re - b.re, a.im - b.im);
  }
  function mul(a, b) {
    return c(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
  }
  function div(a, b) {
    var d = b.re * b.re + b.im * b.im;
    return c((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d);
  }
  function abs(a) {
    return Math.hypot(a.re, a.im);
  }
  function exp(a) {
    var m = Math.exp(a.re);
    return c(m * Math.cos(a.im), m * Math.sin(a.im));
  }
  function log(a) {
    return c(Math.log(abs(a)), Math.atan2(a.im, a.re));
  }
  function sqrt(a) {
    var r = Math.sqrt(abs(a)),
      t = Math.atan2(a.im, a.re) / 2;
    return c(r * Math.cos(t), r * Math.sin(t));
  }
  function cos(a) {
    return c(Math.cos(a.re) * Math.cosh(a.im), -Math.sin(a.re) * Math.sinh(a.im));
  }
  function sin(a) {
    return c(Math.sin(a.re) * Math.cosh(a.im), Math.cos(a.re) * Math.sinh(a.im));
  }
  function pow(a, b) {
    if (b.im === 0 && Number.isInteger(b.re) && Math.abs(b.re) <= 1024) {
      var n = Math.abs(b.re),
        r = c(1, 0),
        base = a;
      while (n) {
        if (n & 1) r = mul(r, base);
        base = mul(base, base);
        n = Math.floor(n / 2);
      }
      return b.re < 0 ? div(c(1, 0), r) : r;
    }
    if (a.re === 0 && a.im === 0) return b.im === 0 && b.re > 0 ? c(0, 0) : c(NaN, NaN);
    return exp(mul(b, log(a)));
  }

  // ---- reading the text ----
  // One spelling for every sign and bracket; letters are lower-cased.
  function normalise(s) {
    return String(s)
      .toLowerCase()
      .replace(/[−–—]/g, "-")
      .replace(/[×·⋅∙]/g, "*")
      .replace(/÷/g, "/")
      .replace(/√/g, "sqrt")
      .replace(/π/g, "pi")
      .replace(/ⅇ/g, "e")
      .replace(/²/g, "^2")
      .replace(/³/g, "^3")
      .replace(/[{[]/g, "(")
      .replace(/[}\]]/g, ")");
  }
  function tokenize(s) {
    var out = [],
      i = 0,
      m;
    while (i < s.length) {
      var ch = s[i];
      if (/\s/.test(ch)) {
        i++;
      } else if ((m = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i)))) {
        out.push({ t: "num", v: parseFloat(m[1]) });
        i += m[1].length;
      } else if ((m = /^[a-z]+/.exec(s.slice(i)))) {
        // a run such as "2pii" or "sqrt3i" is cut into known words
        var run = m[0],
          j = 0;
        while (j < run.length) {
          var hit = null;
          for (var w = 0; w < WORDS.length && !hit; w++) {
            // WORDS is ordered so that exp is tried before e and pi before i
            if (run.substr(j, WORDS[w].length) === WORDS[w]) hit = WORDS[w];
          }
          if (!hit) throw new AnswerError("“" + run.slice(j) + "” is not understood: use i, pi, e, sqrt, exp, cos, sin");
          out.push(FUNCS[hit] ? { t: "fn", v: hit } : { t: "name", v: hit });
          j += hit.length;
        }
        i += run.length;
      } else if ("+-*/^()".indexOf(ch) >= 0) {
        out.push({ t: ch });
        i++;
      } else {
        throw new AnswerError("“" + ch + "” is not understood in an answer");
      }
    }
    return out;
  }
  // The grammar, loosest to tightest: sum, product (also by writing side by side), sign, power, atom.
  function evaluate(text) {
    var toks = tokenize(normalise(text)),
      p = 0;
    if (!toks.length) throw new AnswerError("nothing typed");
    function peek() {
      return toks[p];
    }
    function startsAtom(k) {
      return !!k && (k.t === "num" || k.t === "name" || k.t === "fn" || k.t === "(");
    }
    function expr() {
      var v = term();
      while (peek() && (peek().t === "+" || peek().t === "-")) {
        var op = toks[p++].t,
          w = term();
        v = op === "+" ? add(v, w) : sub(v, w);
      }
      return v;
    }
    function term() {
      var v = unary();
      for (;;) {
        var k = peek();
        if (k && (k.t === "*" || k.t === "/")) {
          p++;
          var w = unary();
          v = k.t === "*" ? mul(v, w) : div(v, w);
        } else if (startsAtom(k)) {
          if (k.t === "num" && toks[p - 1].t === "num") throw new AnswerError("two numbers side by side: put × or an operator between them");
          v = mul(v, unary());
        } else return v;
      }
    }
    function unary() {
      var k = peek();
      if (k && k.t === "-") {
        p++;
        var v = unary();
        return c(-v.re, -v.im);
      }
      if (k && k.t === "+") {
        p++;
        return unary();
      }
      return power();
    }
    function power() {
      var base = atom();
      if (peek() && peek().t === "^") {
        p++;
        return pow(base, unary());
      }
      return base;
    }
    function atom() {
      var k = toks[p++];
      if (!k) throw new AnswerError("the answer ends too early");
      if (k.t === "num") return c(k.v, 0);
      if (k.t === "name") return k.v === "i" || k.v === "j" ? c(0, 1) : k.v === "pi" ? c(Math.PI, 0) : c(Math.E, 0);
      if (k.t === "(") {
        var v = expr();
        if (!peek() || peek().t !== ")") throw new AnswerError("a bracket is not closed");
        p++;
        return v;
      }
      if (k.t === "fn") {
        var arg = peek() && peek().t === "(" ? atom() : power(),
          f = { sqrt: sqrt, exp: exp, cos: cos, sin: sin }[k.v];
        return f(arg);
      }
      throw new AnswerError("unexpected “" + k.t + "”");
    }
    var v = expr();
    if (p < toks.length) throw new AnswerError("unexpected “" + (toks[p].t === "num" ? toks[p].v : toks[p].t) + "”");
    if (!isFinite(v.re) || !isFinite(v.im)) throw new AnswerError("that is not a number (a division by zero?)");
    return v;
  }

  // Splits at commas and semicolons that are outside brackets.
  function splitTop(s) {
    var out = [],
      depth = 0,
      cur = "";
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if ("({[".indexOf(ch) >= 0) depth++;
      else if (")}]".indexOf(ch) >= 0) depth--;
      if (depth === 0 && (ch === "," || ch === ";")) {
        out.push(cur);
        cur = "";
      } else cur += ch;
    }
    out.push(cur);
    return out;
  }
  // "±" stands for both signs: each one doubles the list.
  function plusMinus(s) {
    var i = s.indexOf("±");
    if (i < 0) return [s];
    var head = s.slice(0, i),
      tail = s.slice(i + 1);
    return plusMinus(head + "+" + tail).concat(plusMinus(head + "-" + tail));
  }
  // A leading name such as "z =", "z_1 =" or "S =" is dropped; a bare "=" anywhere else is an error in evaluate().
  function dropName(s) {
    return s.replace(/^\s*[a-zA-Zα-ωΑ-Ω][\w₀-₉]*\s*=(?!=)/, "");
  }
  function wrapped(s) {
    if (s[0] !== "{") return false;
    var depth = 0;
    for (var i = 0; i < s.length; i++) {
      if (s[i] === "{") depth++;
      else if (s[i] === "}" && --depth === 0) return i === s.length - 1;
    }
    return false;
  }

  // parse(text) → { values: [{re, im}, …], isSet } or throws AnswerError. A list of one value is that value.
  function parse(text) {
    var s = dropName(String(text == null ? "" : text).trim()).trim();
    if (!s) throw new AnswerError("nothing typed");
    s = s.replace(/\s+(?:and|or)\s+/gi, ",");
    if (wrapped(s)) s = s.slice(1, -1);
    var parts = splitTop(s),
      values = [];
    parts.forEach(function (part, n) {
      if (!part.trim()) {
        if (n === parts.length - 1 && n > 0) return; // a trailing comma
        throw new AnswerError("an empty place in the list");
      }
      plusMinus(dropName(part)).forEach(function (one) {
        values.push(evaluate(one));
      });
    });
    return { values: values, isSet: values.length > 1 };
  }

  function near(a, b, tol, mod) {
    var scale = tol * Math.max(1, abs(b));
    if (abs(sub(a, b)) <= scale) return true;
    if (mod && Math.abs(a.im) <= scale && Math.abs(b.im) <= scale) {
      var k = Math.round((a.re - b.re) / mod);
      return Math.abs(a.re - b.re - k * mod) <= scale;
    }
    return false;
  }
  // Each stored value must meet a different typed value; one is enough when the lists are the same length.
  function matchAll(typed, expected, tol, mod) {
    var free = typed.slice();
    return expected.every(function (e) {
      for (var i = 0; i < free.length; i++) {
        if (near(free[i], e, tol, mod)) {
          free.splice(i, 1);
          return true;
        }
      }
      return false;
    });
  }
  function list(n) {
    return n === 1 ? "1 value" : n + " values";
  }

  // ---- vectors (data-kind "vector", options.kind "vector") ----
  // A vector answer is an ordered list of real numbers, written (a, b, c) or a, b, c; the order is part of the answer, so
  // (3, 2, 1) is not (1, 2, 3). A bracket round the whole list is dropped and a leading name such as "u =" too; each
  // component is read like any other answer, and the comparison is made place by place at the same tolerance.
  function bracketed(s) {
    if ("([".indexOf(s[0]) < 0) return false;
    var depth = 0;
    for (var i = 0; i < s.length; i++) {
      if ("([{".indexOf(s[i]) >= 0) depth++;
      else if (")]}".indexOf(s[i]) >= 0 && --depth === 0) return i === s.length - 1;
    }
    return false;
  }
  function vectorText(text, options) {
    if (!options || options.kind !== "vector") return text;
    var s = dropName(String(text == null ? "" : text).trim()).trim();
    if (bracketed(s)) return s.slice(1, -1);
    // an opening bracket that never closes: say so, instead of the later complaint about a comma
    if ("([".indexOf(s[0]) >= 0 && s.split(/[([{]/).length > s.split(/[)\]}]/).length) throw new AnswerError("a bracket is not closed");
    return s;
  }
  function real(values) {
    return values.every(function (v) {
      return Math.abs(v.im) < 1e-12;
    });
  }
  function inOrder(a, b, tol) {
    return a.every(function (v, k) {
      return near(v, b[k], tol, 0);
    });
  }

  // ---- true / false answers and sets of plain things (options.kind "bool" and "set") ----
  var BOOL = { t: true, true: true, yes: true, f: false, false: false, no: false };
  function parseBool(text) {
    var s = String(text == null ? "" : text).trim().toLowerCase();
    if (!s) throw new AnswerError("nothing typed");
    s = s.replace(/^[a-z][\w]*\s*=\s*/, "").replace(/[{}[\]()]/g, " ").replace(/\band\b/g, " ");
    var words = s.split(/[\s,;]+/).filter(Boolean);
    return words.map(function (w) {
      if (!Object.prototype.hasOwnProperty.call(BOOL, w)) throw new AnswerError("“" + w + "” is not true or false: type T or F");
      return BOOL[w];
    });
  }
  function checkBool(typed, answer) {
    var want = parseBool(answer), got;
    try {
      got = parseBool(typed);
    } catch (err) {
      if (!(err instanceof AnswerError)) throw err;
      return { ok: false, status: "unreadable", message: "I cannot read that: " + err.message + "." };
    }
    if (got.length !== want.length) {
      return { ok: false, status: "count", message: "This question has " + (want.length === 1 ? "1 value" : want.length + " values") + " in its answer; you gave " + got.length + "." };
    }
    for (var i = 0; i < want.length; i++) if (got[i] !== want[i]) return { ok: false, status: "wrong", message: "Not yet." };
    return { ok: true, status: "correct", message: "Correct." };
  }
  // One spelling for each member of a set: no spaces, one minus, round brackets, numbers as numbers.
  function memberKey(part) {
    var k = part.toLowerCase().replace(/[−–—]/g, "-").replace(/\s+/g, "").replace(/[[]/g, "(").replace(/[\]]/g, ")");
    return /^-?(\d+\.?\d*|\.\d+)$/.test(k) ? String(parseFloat(k)) : k;
  }
  function parseSet(text) {
    var s = String(text == null ? "" : text).trim();
    if (!s) throw new AnswerError("nothing typed");
    s = s.replace(/^\s*[a-zA-Zα-ωΑ-Ω][\w₀-₉]*\s*=(?!=)/, "").trim();
    if (/^(∅|\{\s*\}|empty\s*set|emptyset|empty|none)$/i.test(s)) return [];
    if (wrapped(s)) s = s.slice(1, -1);
    s = s.replace(/\s+and\s+/gi, ",");
    var open = [], i, ch, at;
    for (i = 0; i < s.length; i++) {
      ch = s[i];
      if ("({[".indexOf(ch) >= 0) open.push(ch);
      else if ((at = ")}]".indexOf(ch)) >= 0 && open.pop() !== "({[".charAt(at)) throw new AnswerError("a bracket does not match");
    }
    if (open.length) throw new AnswerError("a bracket is not closed");
    var parts = splitTop(s), keys = [];
    parts.forEach(function (part, n) {
      if (!part.trim()) {
        if (n === parts.length - 1 && n > 0) return; // a trailing comma
        throw new AnswerError("an empty place in the list");
      }
      var key = memberKey(part);
      if (keys.indexOf(key) < 0) keys.push(key); // a member written twice is still one member
    });
    return keys;
  }
  function checkSet(typed, answer) {
    var want = parseSet(answer), got;
    try {
      got = parseSet(typed);
    } catch (err) {
      if (!(err instanceof AnswerError)) throw err;
      return { ok: false, status: "unreadable", message: "I cannot read that: " + err.message + "." };
    }
    if (got.length !== want.length) {
      return { ok: false, status: "count", message: "This set has " + (want.length === 1 ? "1 member" : want.length + " members") + "; you gave " + (got.length === 1 ? "1" : got.length) + "." };
    }
    for (var i = 0; i < want.length; i++) if (got.indexOf(want[i]) < 0) return { ok: false, status: "wrong", message: "Not yet." };
    return { ok: true, status: "correct", message: "Correct." };
  }

  function digitText(text) {
    return String(text == null ? "" : text).toLowerCase().replace(/[\s_]/g, "");
  }
  function stripBasePrefix(s) {
    return /^(0b[01]+|0o[0-7]+|0x[0-9a-f]+)$/.test(s) ? s.slice(2) : s;
  }
  function checkDigits(typed, answer) {
    var rawGot = digitText(typed), rawWant = digitText(answer), digits = /^[0-9a-f]+$/;
    // A hexadecimal string can start with 0b even when it has no prefix.
    if (rawGot === rawWant && digits.test(rawGot)) return { ok: true, status: "correct", message: "Correct." };
    var got = stripBasePrefix(rawGot), want = stripBasePrefix(rawWant);
    if (!digits.test(want)) throw new AnswerError("the stored answer needs digits from 0 to 9 or A to F");
    if (!digits.test(got)) return { ok: false, status: "unreadable", message: "I cannot read that: use digits from 0 to 9 or A to F." };
    if (got === want || got === rawWant || rawGot === want) return { ok: true, status: "correct", message: "Correct." };
    return { ok: false, status: "wrong", message: got.length === want.length ? "Not yet." : "Not yet. Check the number of digits." };
  }

  function outputText(text) {
    return String(text == null ? "" : text).replace(/\r\n?/g, "\n").replace(/[ \t]+(?=\n|$)/g, "").replace(/\n+$/, "");
  }
  function checkText(typed, answer) {
    var got = outputText(typed), want = outputText(answer);
    if (got === want) return { ok: true, status: "correct", message: "Correct." };
    var spacingOrCase = got.toLowerCase().replace(/[ \t]/g, "") === want.toLowerCase().replace(/[ \t]/g, "");
    return { ok: false, status: "wrong", message: spacingOrCase ? "Not yet. Check capitals and spaces." : "Not yet." };
  }

  // check(typed, answer, options) → { ok, status, message }. status: correct, wrong, form, count, unreadable, empty.
  // options.tol   tolerance, default 1e-9
  // options.mod   a real answer counts when it differs by a whole number of this (2π for an angle); a number or text
  // options.kind  "bool", "set", "vector", "digits" or "text" (see the top of the file)
  // options.form  "polar" asks for r e^(iφ) (no cos, sin or a + bi), "cartesian" asks for a + bi (no e^, cos, sin)
  function check(typed, answer, options) {
    options = options || {};
    if (["bool", "set", "digits", "text"].indexOf(options.kind) >= 0) {
      if (!String(typed == null ? "" : typed).trim()) return { ok: false, status: "empty", message: "Type an answer first." };
      if (options.kind === "bool") return checkBool(typed, answer);
      if (options.kind === "set") return checkSet(typed, answer);
      if (options.kind === "digits") return checkDigits(typed, answer);
      return checkText(typed, answer);
    }
    var tol = options.tol > 0 ? +options.tol : TOL,
      mod = options.mod ? (typeof options.mod === "number" ? options.mod : evaluate(options.mod).re) : 0,
      want = parse(vectorText(answer, options)),
      got;
    if (!String(typed == null ? "" : typed).trim()) return { ok: false, status: "empty", message: "Type an answer first." };
    try {
      got = parse(vectorText(typed, options));
    } catch (err) {
      if (!(err instanceof AnswerError)) throw err;
      return { ok: false, status: "unreadable", message: "I cannot read that: " + err.message + "." };
    }
    if (options.kind === "vector" && !(real(got.values) && real(want.values))) {
      return { ok: false, status: "unreadable", message: "I cannot read that: every part of a vector is a real number." };
    }
    if (got.values.length !== want.values.length) {
      return options.kind === "vector"
        ? { ok: false, status: "count", message: "This vector has " + want.values.length + " components; you gave " + got.values.length + "." }
        : { ok: false, status: "count", message: "This question has " + list(want.values.length) + " in its answer; you gave " + list(got.values.length) + "." };
    }
    var raw = String(typed).toLowerCase();
    if (options.form === "polar" && !/e\s*\^|exp\s*\(|ⅇ/.test(raw)) {
      return { ok: false, status: "form", message: "Write the answer in polar form, as r e^(i θ)." };
    }
    if (options.form === "cartesian" && /e\s*\^|exp|cos|sin|ⅇ/.test(raw)) {
      return { ok: false, status: "form", message: "Write the answer as a + b i." };
    }
    if (options.kind === "vector" ? inOrder(got.values, want.values, tol) : matchAll(got.values, want.values, tol, mod)) return { ok: true, status: "correct", message: "Correct." };
    return { ok: false, status: "wrong", message: "Not yet." };
  }

  var api = { check: check, parse: parse, evaluate: evaluate, AnswerError: AnswerError, TOL: TOL, TWO_PI: TWO_PI };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.answerCheck = api;
})(this);
