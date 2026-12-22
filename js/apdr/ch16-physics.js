/* Small Git models for APDR Lecture 16. No DOM; loaded by the browser and by node.
   phases(text):   one file through edit, add, reset, commit and push (slides 9, 13, 14, 16).
   branches(text): commits, branch names, HEAD, checkout and merge (slides 20-26); every commit
                   is taken to change its own file, so a merge never conflicts.
   remote(l, r):   local-only and remote-only commits after the shared commit B (slides 27-34).
   Each model was compared with real Git (2.50) in temporary repositories; see docs/FACT-CHECK-LOG.md. */
(function (root) {
  'use strict';
  function split(text, max, what) {
    var parts = String(text).split(/[,;\n]+/).map(function (x) { return x.trim().replace(/\s+/g, ' '); }).filter(Boolean);
    if (!parts.length) throw new Error('Type at least one command.');
    if (parts.length > max) throw new Error('Use at most ' + max + ' ' + what + '.');
    return parts;
  }
  function integer(value, name) {
    var s = String(value).trim();
    if (!/^\d+$/.test(s)) throw new Error(name + ' must be a whole number from 0 to 4.');
    var n = Number(s);
    if (n > 4) throw new Error(name + ' must be from 0 to 4.');
    return n;
  }

  /* One tracked file. Version 0 is committed and pushed at the start; every edit writes a new version.
     w: working directory, i: staging area (index), h: local repository (HEAD), r: remote repository. */
  function phases(text) {
    var cmds = split(text, 12, 'commands'), w = 0, i = 0, h = 0, r = 0, counter = 0, ahead = 0, steps = [];
    cmds.forEach(function (raw) {
      var c = raw.toLowerCase(), note;
      if (c === 'edit') { w = ++counter; note = 'working directory now holds version ' + w; }
      else if (c === 'add') { note = i === w ? 'nothing new to stage' : 'staging area now holds version ' + w; i = w; }
      else if (c === 'reset') { note = i === h ? 'nothing was staged' : 'unstaged; the working directory keeps version ' + w; i = h; }
      else if (c === 'commit') {
        if (i === h) note = 'fails: nothing is staged, so there is nothing to commit';
        else { h = i; ahead++; note = 'new commit records version ' + h + ' in the local repository'; }
      } else if (c === 'push') {
        if (!ahead) note = 'Everything up-to-date';
        else { r = h; note = ahead + (ahead === 1 ? ' commit' : ' commits') + ' sent; remote now holds version ' + r; ahead = 0; }
      } else throw new Error('"' + raw + '" is not one of edit, add, reset, commit, push.');
      steps.push({ cmd: c, note: note, w: w, i: i, h: h, r: r, ahead: ahead });
    });
    var staged = i !== h, unstaged = w !== i;
    return { steps: steps, w: w, i: i, h: h, r: r, ahead: ahead, staged: staged, unstaged: unstaged,
      status: (staged ? ['Changes to be committed'] : []).concat(unstaged ? ['Changes not staged for commit'] : []).concat(!staged && !unstaged ? ['nothing to commit, working tree clean'] : []) };
  }

  /* Commits A, B, C on main; HEAD is main. New commits are D, E, F, ... (not M); merge commits are M, M2, M3, ... */
  var LETTERS = 'DEFGHIJKLNOPQRSTUVWXYZ';
  function branches(text) {
    var cmds = split(text, 14, 'commands'), parents = { A: [], B: ['A'], C: ['B'] }, order = ['A', 'B', 'C'],
      tips = { main: 'C' }, head = 'main', nextLetter = 0, merges = 0, steps = [];
    function isAncestor(a, b) {
      var seen = {}, stack = [b];
      while (stack.length) { var x = stack.pop(); if (x === a) return true; if (!seen[x]) { seen[x] = true; stack = stack.concat(parents[x]); } }
      return false;
    }
    function add(id, ps) { parents[id] = ps; order.push(id); }
    cmds.forEach(function (raw) {
      var m = /^(branch|checkout|merge)\s+([a-z][a-z0-9-]{0,11})$/i.exec(raw), c = m ? m[1].toLowerCase() : raw.toLowerCase(), name = m ? m[2].toLowerCase() : '', note;
      if (c === 'commit' && !m) {
        var id = LETTERS.charAt(nextLetter++);
        add(id, [tips[head]]); tips[head] = id; note = 'new commit ' + id + '; ' + head + ' moves to ' + id;
      } else if (c === 'branch' && m) {
        if (tips[name]) throw new Error('Branch "' + name + '" already exists.');
        tips[name] = tips[head]; note = 'branch ' + name + ' created at ' + tips[name] + '; HEAD still on ' + head;
      } else if (c === 'checkout' && m) {
        if (!tips[name]) throw new Error('There is no branch "' + name + '" to check out.');
        head = name; note = 'HEAD now on ' + head + ' (at ' + tips[head] + ')';
      } else if (c === 'merge' && m) {
        if (!tips[name]) throw new Error('There is no branch "' + name + '" to merge.');
        var cur = tips[head], other = tips[name];
        if (isAncestor(other, cur)) note = 'Already up to date: ' + name + ' (' + other + ') is already inside ' + head;
        else if (isAncestor(cur, other)) { tips[head] = other; note = 'fast-forward: ' + head + ' moves to ' + other + '; no new commit'; }
        else { var mid = merges ? 'M' + (merges + 1) : 'M'; merges++; add(mid, [cur, other]); tips[head] = mid; note = 'merge commit ' + mid + ' with parents ' + cur + ' and ' + other; }
      } else throw new Error('"' + raw + '" is not one of: commit, branch NAME, checkout NAME, merge NAME.');
      steps.push({ cmd: raw, note: note, head: head, tips: JSON.parse(JSON.stringify(tips)) });
    });
    return { commits: order.map(function (id) { return { id: id, parents: parents[id] }; }), tips: tips, head: head, steps: steps };
  }

  /* After B, local main has l more commits (L1..Ll) and origin/main has r more (R1..Rr); origin/main is up to date
     with the remote after a fetch. A pull is fetch plus merge; bare "git pull" on diverged histories refuses in current Git (2.50) unless told how. */
  function remote(localCount, remoteCount) {
    var l = integer(localCount, 'Local commits'), r = integer(remoteCount, 'Remote commits'), local = l ? 'L' + l : 'B', remoteTip = r ? 'R' + r : 'B';
    var state = !l && !r ? 'in sync' : !r ? 'local ahead' : !l ? 'local behind' : 'diverged';
    var pull = !r ? 'already up to date' : !l ? 'fast-forward' : 'merge commit';
    var push = !r ? (l ? 'accepted' : 'everything up-to-date') : 'rejected';
    var after = !r ? local : !l ? remoteTip : 'M';
    var aheadAfterPull = !r ? l : !l ? 0 : l + 1;
    return { base: 'B', mergeBase: 'B', local: local, remote: remoteTip, localCount: l, remoteCount: r, state: state, pull: pull, push: push,
      result: after, aheadAfterPull: aheadAfterPull, pushAfterPull: aheadAfterPull ? 'accepted' : 'everything up-to-date',
      mergeParents: pull === 'merge commit' ? [local, remoteTip] : [], ahead: l, behind: r };
  }

  var api = { integer: integer, phases: phases, branches: branches, remote: remote };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.APDR16 = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
