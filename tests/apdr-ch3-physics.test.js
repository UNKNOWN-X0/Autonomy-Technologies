// Chapter 3 calculations follow the supplied number and data representation guide.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const P = require("../js/apdr/ch3-physics.js");

test("the five Chapter 3 experiments each have four challenges", () => {
  const source = fs.readFileSync(path.join(__dirname, "../js/apdr/ch3-lab.js"), "utf8");
  for (const id of ["bases", "encodings", "characters", "unsigned", "signed"]) {
    const start = source.indexOf(`Lab.experiment({ id: "${id}"`);
    const end = source.indexOf("\n      ] });", start);
    assert.notEqual(start, -1, `${id} experiment is registered`);
    assert.notEqual(end, -1, `${id} challenge list is closed`);
    // generated practice challenges (ids "gen-…") are extra and not counted
    assert.equal([...source.slice(start, end).matchAll(/\bchallenge\((?!"gen-)/g)].length, 4, `${id} has four challenges`);
  }
});

test("§3.1 worked conversion: decimal 45 is binary 101101", () => {
  assert.equal(P.convert("45", 10, 2).result, "101101");
  assert.equal(P.parseBase("1100010", 2), 98);
  assert.equal(P.convert("101101", 2, 8).result, "55");
  assert.equal(P.convert("11001010", 2, 16).result, "CA");
  assert.throws(() => P.parseBase("102", 2), RangeError);
});

test("§3.2 worked encodings distinguish the same four-bit pattern", () => {
  assert.equal(P.decodeInteger("1111", "unsigned"), 15);
  assert.equal(P.decodeInteger("1111", "sign-magnitude"), -7);
  assert.equal(P.decodeInteger("1111", "ones-complement"), -0);
  assert.equal(P.decodeInteger("1111", "twos-complement"), -1);
  assert.equal(P.decodeInteger("0111", "excess", 8), -1);
  assert.equal(P.encodeBcd(59), "0101 1001");
});

test("§3.3 worked ASCII example decodes 46 72 65 64 as Fred", () => {
  assert.equal(P.decodeAsciiHex("46 72 65 64"), "Fred");
  assert.equal(P.decodeAsciiHex("0x41"), "A");
  assert.throws(() => P.decodeAsciiHex("FF"), RangeError);
});

test("§3.4 worked addition preserves the carry-column result", () => {
  assert.deepEqual(P.unsignedArithmetic("111011", "101010", "add"), { value: 101, bits: "1100101" });
  assert.deepEqual(P.unsignedArithmetic("11101", "101", "divide"), { quotient: 5, remainder: 4, quotientBits: "101", remainderBits: "100" });
  assert.equal(P.unsignedArithmetic("101", "11", "multiply").bits, "1111");
});

test("§3.5 worked example detects signed overflow after fixed-width addition", () => {
  assert.deepEqual(P.twosArithmetic("1001", "1010", "add"), {
    exact: -13, pattern: "0011", decoded: 3, overflow: true, carryOut: true, min: -8, max: 7,
  });
  assert.equal(P.twosArithmetic("1011", "0011", "subtract").pattern, "1000");
  assert.equal(P.twosArithmetic("1011", "0011", "subtract").overflow, false);
  const negatedMinimum = P.twosArithmetic("0000", "1000", "subtract");
  assert.equal(negatedMinimum.pattern, "1000");
  assert.equal(negatedMinimum.decoded, -8);
  assert.equal(negatedMinimum.overflow, true);
  assert.throws(() => P.twosArithmetic("111", "0011", "add"), RangeError);
});

test("unsigned 30-bit operands retain a full product and the exact low bit", () => {
  const max = "1".repeat(30);
  assert.deepEqual(P.unsignedArithmetic(max, max, "multiply"), {
    value: 1152921502459363329n,
    bits: "111111111111111111111111111110000000000000000000000000000001",
  });
  assert.deepEqual(P.unsignedArithmetic("0", max, "multiply"), { value: 0, bits: "0" });
});

test("lab challenge mixed-sign: carry out without overflow", () => {
  const r = P.twosArithmetic("1110", "1011", "add");
  assert.deepEqual([r.pattern, r.decoded, r.carryOut, r.overflow], ["1001", -7, true, false]);
});

test("subtraction carry comes from the adder, A plus the negated subtrahend", () => {
  assert.equal(P.twosArithmetic("1011", "0011", "subtract").carryOut, true);
  assert.equal(P.twosArithmetic("0000", "1000", "subtract").carryOut, false);
  assert.equal(P.negatePattern("1000"), "1000");
  assert.equal(P.negatePattern("0011"), "1101");
  assert.equal(P.negatePattern("0000"), "0000");
});

test("slide 36 rule and the §3.5 addition rule match the exact range at every width", () => {
  for (const n of [3, 4, 5, 8]) {
    const limit = 2 ** n, bits = (v) => v.toString(2).padStart(n, "0");
    for (let i = 0; i < limit; i++) for (let j = 0; j < limit; j++) {
      const a = bits(i), b = bits(j);
      const add = P.twosArithmetic(a, b, "add"), sub = P.twosArithmetic(a, b, "subtract");
      const signedA = i < limit / 2 ? i : i - limit;
      const signedB = j < limit / 2 ? j : j - limit;
      for (const [result, exact] of [[add, signedA + signedB], [sub, signedA - signedB]]) {
        assert.equal(result.overflow, exact < -limit / 2 || exact >= limit / 2);
        assert.equal(result.pattern, bits(exact & (limit - 1)));
      }
    }
  }
});

test("column helpers: §3.4 worked examples", () => {
  const add = P.columnAdd("111011", "101010");
  assert.equal(add.sum, "1100101");
  assert.deepEqual(add.carries, [0, 0, 1, 0, 1, 1, 1]);
  assert.equal(P.columnSubtract("1000101", "10011").diff, "0110010");
  assert.equal(P.columnSubtract("1010101", "11100").diff, "0111001"); // slide 28
  assert.throws(() => P.columnSubtract("1", "10"), RangeError);
  assert.deepEqual(P.partialProducts("11101", "111"), ["11101", "111010", "1110100"]);
  assert.equal(P.unsignedArithmetic("1111", "111", "multiply").bits, "1101001");
  assert.equal(P.unsignedArithmetic("11101", "111", "multiply").bits, "11001011"); // slide 29
  const d = P.unsignedArithmetic("110101", "101", "divide");
  assert.deepEqual([d.quotientBits, d.remainderBits], ["1010", "11"]);
});

test("column operations accept spaced bits and reject missing or malformed operands", () => {
  assert.equal(P.columnAdd("11 11", "1").sum, "10000");
  assert.equal(P.columnSubtract("11 11", "1").diff, "1110");
  assert.deepEqual(P.partialProducts("1 01", "1 01"), ["101", "10100"]);
  for (const fn of [P.columnAdd, P.columnSubtract, P.partialProducts]) {
    assert.throws(() => fn("", "1"), RangeError);
    assert.throws(() => fn("12", "1"), RangeError);
  }
});

test("guide answers: practice 8, 14, 17, 18, 21, 22, 24, 25, 26", () => {
  assert.equal(P.convert("110111", 2, 8).result, "67");
  assert.equal(P.encodeBcd(83), "1000 0011");
  assert.equal(P.convert("83", 10, 2).result, "1010011");
  assert.equal(P.unsignedArithmetic("110", "101", "multiply").bits, "11110");
  assert.equal(P.twosArithmetic("0110", "0011", "add").decoded, -7);
  assert.equal(P.unsignedArithmetic("1001010", "10111", "subtract").bits, "110011");
  const p22 = P.twosArithmetic("11111100", "11111001", "add");
  assert.deepEqual([p22.pattern, p22.decoded, p22.carryOut, p22.overflow], ["11110101", -11, true, false]);
  assert.equal(P.unsignedArithmetic("1011", "111", "multiply").bits, "1001101");
  assert.equal(P.negatePattern("00001111"), "11110001");
  const p26 = P.twosArithmetic("0011", "1000", "subtract");
  assert.deepEqual([p26.pattern, p26.decoded, p26.overflow], ["1011", -5, true]);
});

test("guide worked and exam examples: §3.5 and exam 2, 3", () => {
  const w = P.twosArithmetic("11111110", "11111011", "add");
  assert.deepEqual([w.pattern, w.decoded, w.carryOut, w.overflow], ["11111001", -7, true, false]);
  const e2 = P.twosArithmetic("1100", "0110", "add");
  assert.deepEqual([e2.pattern, e2.decoded, e2.carryOut, e2.overflow], ["0010", 2, true, false]);
  const a = P.convert("C8", 16, 2).result, b = P.convert("9C", 16, 2).result;
  assert.deepEqual([P.parseBits(a), P.parseBits(b)], [200, 156]);
  const sum = P.twosArithmetic(a, b, "add"), diff = P.twosArithmetic(a, b, "subtract");
  assert.deepEqual([sum.pattern, sum.exact, sum.overflow], ["01100100", -156, true]);
  assert.deepEqual([diff.pattern, diff.exact, diff.carryOut, diff.overflow], ["00101100", 44, true, false]);
});
