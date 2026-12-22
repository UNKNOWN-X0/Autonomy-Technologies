/* APDR Lecture 18: dictionaries, modulo buckets, separate chaining, load factor, resizing and string hashes. No DOM. */
(function (root) {
  'use strict';
  var PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29];
  var MAX_KEY = 999999999999;

  function isKey(k) { return typeof k === 'number' && Number.isInteger(k) && k >= 0 && k <= MAX_KEY; }
  function checkCapacity(c) {
    if (typeof c !== 'number' || !Number.isInteger(c) || c < 1) throw new Error('Capacity must be a whole number of at least 1.');
  }
  // The lecture's rule (slide 14) covers keys and sizes above zero; a key of 0 gives 0.
  function index(key, capacity) {
    if (!isKey(key)) throw new Error('Keys must be whole numbers from 0 to ' + MAX_KEY + '.');
    checkCapacity(capacity);
    return key % capacity;
  }
  function plural(n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); }
  function list(items) {
    if (items.length < 2) return items.join('');
    return items.slice(0, -1).join(', ') + ' and ' + items[items.length - 1];
  }
  // n/c written to six decimals, rounded half up with integer arithmetic so every engine agrees.
  function ratio(n, c) {
    var scaled = Math.floor((2 * n * 1000000 + c) / (2 * c)), whole = Math.floor(scaled / 1000000), frac = String(scaled % 1000000);
    while (frac.length < 6) frac = '0' + frac;
    frac = frac.replace(/0+$/, '');
    return frac ? whole + '.' + frac : String(whole);
  }
  function loadFactor(n, c) { checkCapacity(c); return n / c; }

  /* ArrayMap and LinkedMap: linear scans of pairs written here as their keys (slides 5 and 6). */
  function scan(keys, key) {
    var i = keys.indexOf(key);
    return i < 0 ? { found: false, position: -1, comparisons: keys.length } : { found: true, position: i, comparisons: i + 1 };
  }
  // kind is 'array' or 'linked'; op is 'get', 'put' or 'remove'. The list is front first for a linked map.
  function listOp(kind, op, keys, key) {
    var s = scan(keys, key), next = keys.slice(), action;
    if (op === 'get') action = s.found ? 'found' : 'miss';
    else if (op === 'put') {
      if (s.found) action = 'replace';
      else if (kind === 'array') { next.push(key); action = 'append'; }
      else { next.unshift(key); action = 'front'; }
    } else if (op === 'remove') {
      if (!s.found) action = 'miss';
      else if (kind === 'array') {
        var last = next.pop();
        if (s.position < next.length) next[s.position] = last;
        action = s.position === keys.length - 1 ? 'dropLast' : 'swapLast';
      } else { next.splice(s.position, 1); action = 'unlink'; }
    } else throw new Error('Operation must be get, put or remove.');
    return { keys: next, comparisons: s.comparisons, position: s.position, found: s.found, action: action };
  }

  /* Separate chaining (slides 21 to 25): a new key goes at the end of its chain; the slides do not fix the position. */
  function buckets(keys, capacity) {
    checkCapacity(capacity);
    var table = [];
    for (var i = 0; i < capacity; i++) table.push([]);
    keys.forEach(function (key) {
      var chain = table[index(key, capacity)];
      if (chain.indexOf(key) === -1) chain.push(key);
    });
    return table;
  }
  function lookup(table, key) {
    var b = index(key, table.length), chain = table[b].slice(), at = chain.indexOf(key);
    return { bucket: b, chain: chain, found: at !== -1, comparisons: at === -1 ? chain.length : at + 1 };
  }
  function longestChain(table) { return table.reduce(function (m, chain) { return Math.max(m, chain.length); }, 0); }
  function count(table) { return table.reduce(function (n, chain) { return n + chain.length; }, 0); }

  // Resizing (slide 28): grow the array, then take every pair from the old table in bucket order and place it by the new length.
  function rehash(table, capacity) {
    var next = [];
    for (var i = 0; i < capacity; i++) next.push([]);
    table.forEach(function (chain) { chain.forEach(function (key) { next[index(key, capacity)].push(key); }); });
    return next;
  }
  function milli(threshold) {
    var m = Math.round(threshold * 1000);
    if (typeof threshold !== 'number' || !isFinite(threshold) || m < 100 || m > 10000 || Math.abs(threshold * 1000 - m) > 1e-9) throw new Error('Resize threshold must be a number from 0.1 to 10 with at most three decimals.');
    return m;
  }
  // The slide says to resize when the load factor hits a constant such as 1; "hits" is read here as reaching or passing it.
  function resize(keys, capacity, threshold, growth) {
    checkCapacity(capacity);
    var m = milli(threshold);
    if (typeof growth !== 'number' || !Number.isInteger(growth) || growth < 2 || growth > 10) throw new Error('Growth factor must be a whole number from 2 to 10.');
    var n = new Set(keys).size, table = buckets(keys, capacity), start = table, cap = capacity, steps = [];
    while (n * 1000 >= m * cap) {
      if (cap * growth > 100000) throw new Error('This would need more than 100000 buckets; raise the threshold or lower the growth factor.');
      steps.push({ from: cap, to: cap * growth, load: ratio(n, cap) });
      cap *= growth;
      table = rehash(table, cap);
    }
    var moved = [], stayed = [];
    start.forEach(function (chain) {
      chain.forEach(function (key) {
        var from = index(key, capacity), to = index(key, cap);
        if (from === to) stayed.push(key); else moved.push({ key: key, from: from, to: to });
      });
    });
    return { n: n, capacity: cap, oldCapacity: capacity, before: ratio(n, capacity), after: ratio(n, cap), steps: steps, table: table, start: start, moved: moved, stayed: stayed };
  }

  /* Hash functions for strings (slide 32): length, sum of character codes, and a prime-power product. */
  function stringFeatures(words, capacity) {
    checkCapacity(capacity);
    return words.map(function (word) {
      var sum = 0, product = BigInt(1);
      for (var i = 0; i < word.length; i++) {
        var code = word.charCodeAt(i);
        if (code > 126 || code < 32) throw new Error('Use plain keyboard characters only.');
        sum += code;
        product *= BigInt(PRIMES[i]) ** BigInt(code);
      }
      var text = product.toString();
      return { word: word, length: word.length, sum: sum, digits: text.length, lead: text.charAt(0) + '.' + text.slice(1, 4) + '×10^' + (text.length - 1), product: text, lengthBucket: word.length % capacity, sumBucket: sum % capacity };
    });
  }
  function groups(items, valueOf) {
    var seen = {}, order = [];
    items.forEach(function (x) {
      var v = valueOf(x);
      if (!(v in seen)) { seen[v] = []; order.push(v); }
      seen[v].push(x);
    });
    return order.filter(function (v) { return seen[v].length > 1; }).map(function (v) { return { value: v, items: seen[v] }; });
  }

  /* Parsers shared by the lab and the tests. */
  function parseKeys(text, max) {
    var parts = String(text).split(/[\s,;]+/).filter(Boolean);
    if (!parts.length || parts.length > max || parts.some(function (x) { return !/^\d{1,12}$/.test(x); })) throw new Error('Enter 1 to ' + max + ' whole-number keys (0 or more), separated by commas.');
    var out = parts.map(Number);
    if (new Set(out).size !== out.length) throw new Error('A dictionary holds each key once: remove the repeated key.');
    return out;
  }
  function parseWhole(text, lo, hi, name) {
    var t = String(text).trim();
    if (!/^\d{1,6}$/.test(t) || Number(t) < lo || Number(t) > hi) throw new Error(name + ' must be a whole number from ' + lo + ' to ' + hi + '.');
    return Number(t);
  }
  function parseTokens(text, max) {
    var parts = String(text).split(/[\s,;]+/).filter(Boolean);
    if (!parts.length || parts.length > max || parts.some(function (x) { return !/^[A-Za-z0-9]{1,6}$/.test(x); })) throw new Error('Enter 1 to ' + max + ' keys of up to 6 letters or digits, separated by commas.');
    if (new Set(parts).size !== parts.length) throw new Error('A dictionary holds each key once: remove the repeated key.');
    return parts;
  }
  function parseWords(text, max) {
    var parts = String(text).split(/[\s,;]+/).filter(Boolean);
    if (!parts.length || parts.length > max || parts.some(function (x) { return !/^[A-Za-z0-9]{1,10}$/.test(x); })) throw new Error('Enter 1 to ' + max + ' words of up to 10 letters or digits, separated by commas.');
    if (new Set(parts).size !== parts.length) throw new Error('Enter each word once.');
    return parts;
  }
  function parseThreshold(text) {
    var t = String(text).trim();
    if (!/^\d{1,2}(\.\d{1,3})?$/.test(t)) throw new Error('Resize threshold must be a number from 0.1 to 10 with at most three decimals.');
    var v = Number(t);
    milli(v);
    return v;
  }

  var api = {
    index: index, ratio: ratio, loadFactor: loadFactor, scan: scan, listOp: listOp, buckets: buckets, lookup: lookup,
    longestChain: longestChain, count: count, rehash: rehash, resize: resize, stringFeatures: stringFeatures, groups: groups,
    parseKeys: parseKeys, parseWhole: parseWhole, parseTokens: parseTokens, parseWords: parseWords, parseThreshold: parseThreshold,
    plural: plural, list: list
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.APDR18 = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
