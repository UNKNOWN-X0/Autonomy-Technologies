/* APDR Lecture 18a: advanced hashing models (universal families, GF(2) matrices, Robin Hood, Hopscotch, mixers). No DOM. */
(function (root) {
  'use strict';
  var MASK = 0xffffffff;

  function whole(n, name, min, max) {
    if (typeof n !== 'number' || !Number.isSafeInteger(n) || n < min || (max != null && n > max)) {
      throw new Error(name + ' must be a whole number from ' + min + (max != null ? ' to ' + max : ' upwards') + '.');
    }
  }
  function isPrime(p) {
    if (!Number.isSafeInteger(p) || p < 2) return false;
    if (p % 2 === 0) return p === 2;
    for (var d = 3; d * d <= p; d += 2) if (p % d === 0) return false;
    return true;
  }

  /* ---------- 18.1 and 18.3: universal families and Carter-Wegman ---------- */
  function checkCW(a, b, p, m, allowZero) {
    whole(p, 'Prime p', 2, 2147483647); whole(m, 'Table size m', 1); whole(a, 'a', allowZero ? 0 : 1); whole(b, 'b', 0);
    if (!isPrime(p)) throw new Error('p must be a prime number.');
    if (m > p) throw new Error('Table size m must not exceed p.');
    if (a >= p) throw new Error('a must be below p.');
    if (b >= p) throw new Error('b must be below p.');
  }
  // the value in Z_p before the final reduction: (a x + b) mod p
  function cwField(x, a, b, p, allowZero) {
    whole(x, 'Key x', 0); checkCW(a, b, p, 1, allowZero);
    if (x >= p) throw new Error('Key x must be below p.');
    return Number((BigInt(a) * BigInt(x) + BigInt(b)) % BigInt(p));
  }
  function cw(x, a, b, p, m, allowZero) {
    checkCW(a, b, p, m, allowZero);
    return cwField(x, a, b, p, allowZero) % m;
  }
  // exact count over every h(a,b), a in 1..p-1 and b in 0..p-1, of the functions that put x and y in one bucket
  function cwCollisions(x, y, p, m) {
    whole(p, 'Prime p', 2, 211);
    if (!isPrime(p)) throw new Error('p must be a prime number.');
    whole(m, 'Table size m', 1);
    if (m > p) throw new Error('Table size m must not exceed p.');
    whole(x, 'Key x', 0, p - 1); whole(y, 'Key y', 0, p - 1);
    if (x === y) throw new Error('Keys x and y must be different.');
    var count = 0, fieldEqual = 0;
    for (var a = 1; a < p; a++) for (var b = 0; b < p; b++) {
      var gx = (a * x + b) % p, gy = (a * y + b) % p;
      if (gx === gy) fieldEqual++;
      if (gx % m === gy % m) count++;
    }
    return { count: count, total: p * (p - 1), fieldEqual: fieldEqual };
  }
  // a short exact fraction text, lowest terms
  function gcd(a, b) { while (b) { var t = a % b; a = b; b = t; } return a; }
  function ratio(n, d) { var g = gcd(n, d) || 1; return (n / g) + '/' + (d / g); }

  /* ---------- 18.2: matrix over GF(2) ---------- */
  function parity(n) { var p = 0; while (n) { p ^= 1; n &= n - 1; } return p; }
  function checkMatrix(rows, u) {
    whole(u, 'Key width u', 1, 30);
    if (!Array.isArray(rows) || rows.length < 1 || rows.length > 20) throw new Error('Give 1 to 20 row masks.');
    rows.forEach(function (r) { if (!Number.isSafeInteger(r) || r < 0 || r >= Math.pow(2, u)) throw new Error('Every row mask must fit in ' + u + ' bits.'); });
  }
  // row i of the matrix is the mask rows[i]; bit j of a mask is x(j+1), so the right-most digit is x1
  function matrix(rows, x, u) {
    checkMatrix(rows, u); whole(x, 'Key', 0, Math.pow(2, u) - 1);
    return rows.reduce(function (h, row, i) { return h | (parity(row & x) << i); }, 0);
  }
  function bitString(n, width) { var s = n.toString(2); while (s.length < width) s = '0' + s; return s; }
  function matrixFamilySize(b, u) { whole(b, 'Output bits b', 1, 20); whole(u, 'Key bits u', 1, 40); return Math.pow(2, b * u); }

  /* ---------- 18.4: Robin Hood and linear probing (circular table) ---------- */
  function psl(home, index, m) { whole(m, 'Capacity', 1); whole(home, 'Home', 0, m - 1); whole(index, 'Index', 0, m - 1); return (index - home + m) % m; }
  function robinDecision(incoming, resident) { whole(incoming, 'Incoming PSL', 0); whole(resident, 'Resident PSL', 0); return incoming > resident; }
  function checkItems(m, items) {
    whole(m, 'Capacity', 2, 64);
    if (!Array.isArray(items) || items.length < 1) throw new Error('Give at least one key.');
    if (items.length >= m) throw new Error('Give fewer keys than the capacity, so a free bucket remains.');
    var seen = {};
    items.forEach(function (it) {
      if (seen[it.key]) throw new Error('Key ' + it.key + ' appears twice.');
      seen[it.key] = true; whole(it.home, 'Home of ' + it.key, 0, m - 1);
    });
  }
  // inserts the keys in order with the Robin Hood rule; returns the table and every swap
  function robinInsertAll(m, items) {
    checkItems(m, items);
    var table = new Array(m).fill(null), swaps = [];
    items.forEach(function (it) {
      var cur = { key: it.key, home: it.home, psl: 0 }, i = it.home;
      for (var steps = 0; steps <= m; steps++) {
        var slot = table[i];
        if (slot === null) { table[i] = cur; return; }
        if (slot.psl < cur.psl) {
          swaps.push({ index: i, incoming: cur.key, resident: slot.key, incomingPsl: cur.psl, residentPsl: slot.psl });
          table[i] = cur; cur = slot;
        }
        i = (i + 1) % m; cur = { key: cur.key, home: cur.home, psl: cur.psl + 1 };
      }
      throw new Error('Table is full.');
    });
    return { table: table, swaps: swaps };
  }
  function linearInsertAll(m, items) {
    checkItems(m, items);
    var table = new Array(m).fill(null);
    items.forEach(function (it) {
      var i = it.home, d = 0;
      while (table[i] !== null) { i = (i + 1) % m; d++; }
      table[i] = { key: it.key, home: it.home, psl: d };
    });
    return { table: table };
  }
  // search with the early exit of slide 80: stop at an empty bucket or a resident whose PSL is below the distance;
  // probes counts every bucket read, including the empty one that ends an unsuccessful search
  function robinFind(table, home, key) {
    var m = table.length, i = home, d = 0, probes = 0;
    whole(home, 'Home', 0, m - 1);
    while (d < m) {
      probes++;
      if (table[i] === null) return { found: false, index: -1, probes: probes, reason: 'empty bucket' };
      if (table[i].key === key) return { found: true, index: i, probes: probes };
      if (table[i].psl < d) return { found: false, index: -1, probes: probes, reason: 'resident PSL ' + table[i].psl + ' is below distance ' + d };
      i = (i + 1) % m; d++;
    }
    return { found: false, index: -1, probes: probes, reason: 'every bucket was probed' };
  }
  function linearFind(table, home, key) {
    var m = table.length, i = home, d = 0, probes = 0;
    whole(home, 'Home', 0, m - 1);
    while (d < m) {
      probes++;
      if (table[i] === null) return { found: false, index: -1, probes: probes, reason: 'empty bucket' };
      if (table[i].key === key) return { found: true, index: i, probes: probes };
      i = (i + 1) % m; d++;
    }
    return { found: false, index: -1, probes: probes, reason: 'every bucket was probed' };
  }
  function pslStats(table) {
    var v = table.filter(function (s) { return s !== null; }).map(function (s) { return s.psl; });
    var total = v.reduce(function (a, b) { return a + b; }, 0);
    return { total: total, max: Math.max.apply(null, v), n: v.length };
  }

  /* ---------- 18.5: Hopscotch (circular table, forward distances) ---------- */
  function dist(from, to, m) { return (to - from + m) % m; }
  function hopPositions(bitmap, home, H, m) {
    whole(m, 'Capacity', 1); whole(home, 'Home', 0, m - 1); whole(H, 'Neighborhood H', 1, Math.min(m, 30));
    whole(bitmap, 'Bitmap', 0, Math.pow(2, H) - 1);
    var out = [];
    for (var d = 0; d < H; d++) if (Math.floor(bitmap / Math.pow(2, d)) % 2 === 1) out.push((home + d) % m);
    return out;
  }
  function hopInsertAll(m, H, items) {
    checkItems(m, items); whole(H, 'Neighborhood H', 1, Math.min(m, 30));
    var B = new Array(m).fill(null), hop = new Array(m).fill(0), hops = [], placed = [];
    var homeOf = {};
    for (var n = 0; n < items.length; n++) {
      var it = items[n], i = it.home; homeOf[it.key] = it.home;
      var f = i, steps = 0;
      while (B[f] !== null && steps < m) { f = (f + 1) % m; steps++; }
      if (B[f] !== null) return { B: B, hop: hop, hops: hops, placed: placed, failed: it.key, reason: 'no empty bucket' };
      while (dist(i, f, m) >= H) {
        var moved = false;
        for (var back = H - 1; back >= 1; back--) {
          var p = (f - back + m) % m;
          if (B[p] === null) continue;
          var h = homeOf[B[p]];
          if (dist(h, f, m) < H) {
            hops.push({ key: B[p], from: p, to: f, home: h });
            hop[h] -= Math.pow(2, dist(h, p, m)); hop[h] += Math.pow(2, dist(h, f, m));
            B[f] = B[p]; B[p] = null; f = p; moved = true; break;
          }
        }
        if (!moved) return { B: B, hop: hop, hops: hops, placed: placed, failed: it.key, reason: 'no key can hop' };
      }
      B[f] = it.key; hop[i] += Math.pow(2, dist(i, f, m)); placed.push({ key: it.key, index: f });
    }
    return { B: B, hop: hop, hops: hops, placed: placed, failed: null };
  }
  function hopFind(state, home, key, H) {
    var m = state.B.length, positions = hopPositions(state.hop[home], home, H, m), probes = 0;
    for (var k = 0; k < positions.length; k++) { probes++; if (state.B[positions[k]] === key) return { found: true, index: positions[k], probes: probes }; }
    return { found: false, index: -1, probes: probes };
  }

  /* ---------- 18.6 and 18.7: mixers and avalanche ---------- */
  function check32(x) { whole(x, 'Input', 0, MASK); return x >>> 0; }
  function hash32(x) {
    x = check32(x);
    x ^= x >>> 16; x = Math.imul(x, 0x7feb352d) >>> 0; x ^= x >>> 15; x = Math.imul(x, 0x846ca68b) >>> 0; x ^= x >>> 16;
    return x >>> 0;
  }
  // the lecture's toy hash of slide 128: x times a constant, kept to 32 bits
  function toy32(x) { x = check32(x); return Math.imul(x, 0x9e3779b1) >>> 0; }
  function fn(name) {
    if (name === 'mixer') return hash32;
    if (name === 'toy') return toy32;
    throw new Error('Unknown hash function.');
  }
  function popcount(n) { n = n >>> 0; var c = 0; while (n) { n &= n - 1; c++; } return c; }
  function hamming(a, b) { whole(a, 'First hash', 0, MASK); whole(b, 'Second hash', 0, MASK); return popcount((a ^ b) >>> 0); }
  function flip(x, bit) { whole(bit, 'Input bit', 0, 31); return (check32(x) ^ Math.pow(2, bit)) >>> 0; }
  // one flip: both hashes, the mask of changed output bits and how many changed
  function avalanche(name, x, bit) {
    var h = fn(name), f = flip(x, bit), a = h(x), b = h(f), mask = (a ^ b) >>> 0;
    return { flipped: f, h0: a, h1: b, mask: mask, changed: popcount(mask) };
  }
  // average over the keys x, x+1, ..., x+count-1 (wrapping at 2^32): mean changed bits and the lowest changed bit seen
  function avalancheAverage(name, x, bit, count) {
    whole(count, 'Samples', 1, 5000); check32(x);
    var h = fn(name), total = 0, lowest = 32, seen = 0;
    for (var k = 0; k < count; k++) {
      var key = (x + k) >>> 0, mask = (h(key) ^ h(flip(key, bit))) >>> 0;
      total += popcount(mask); seen |= mask;
      for (var j = 0; j < 32; j++) if ((mask >>> j) & 1) { if (j < lowest) lowest = j; break; }
    }
    return { mean: total / count, lowest: lowest, neverFlipped: 32 - popcount(seen), count: count };
  }
  // the byte-string hash of slides 112 to 114 with 64-bit wraparound; returns the value as a BigInt
  function hashBytes(bytes) {
    var M64 = (1n << 64n) - 1n, h = 0x9e3779b97f4a7c15n, i = 0, n = bytes.length;
    bytes.forEach(function (b) { whole(b, 'Byte', 0, 255); });
    while (i + 8 <= n) {
      var chunk = 0n;
      for (var k = 7; k >= 0; k--) chunk = (chunk << 8n) | BigInt(bytes[i + k]);
      h ^= chunk; h = (h * 0xff51afd7ed558ccdn) & M64; h ^= h >> 32n; i += 8;
    }
    var tail = 0n, shift = 0n;
    while (i < n) { tail |= BigInt(bytes[i]) << shift; shift += 8n; i++; }
    h ^= tail; h = (h * 0xc4ceb9fe1a85ec53n) & M64; h ^= h >> 33n;
    return h;
  }
  function choose(n, k) { whole(n, 'n', 0, 60); whole(k, 'k', 0, n); var r = 1; for (var i = 1; i <= k; i++) r = r * (n - k + i) / i; return Math.round(r); }
  function factorial(n) { whole(n, 'n', 0, 15); var r = 1; for (var i = 2; i <= n; i++) r *= i; return r; }
  // hash evaluations made by the slide-127 avalanche_correlation: one per sample plus one per flipped bit
  function avalancheCalls(samples, bits) { whole(samples, 'Samples', 1); whole(bits, 'Bits', 1); return samples * (bits + 1); }

  var api = {
    isPrime: isPrime, cwField: cwField, cw: cw, cwCollisions: cwCollisions, ratio: ratio,
    parity: parity, matrix: matrix, bitString: bitString, matrixFamilySize: matrixFamilySize,
    psl: psl, robinDecision: robinDecision, robinInsertAll: robinInsertAll, linearInsertAll: linearInsertAll,
    robinFind: robinFind, linearFind: linearFind, pslStats: pslStats,
    hopPositions: hopPositions, hopInsertAll: hopInsertAll, hopFind: hopFind,
    hash32: hash32, toy32: toy32, hashBytes: hashBytes, popcount: popcount, hamming: hamming, flip: flip, avalanche: avalanche, avalancheAverage: avalancheAverage,
    choose: choose, factorial: factorial, avalancheCalls: avalancheCalls
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.APDR18A = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
