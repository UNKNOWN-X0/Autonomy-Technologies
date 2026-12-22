/* APDR 16: Git phases, branch history and remote sync, computed from typed commands (Lecture 16, slides 9-16, 20-26, 27-34). */
(function () {
  'use strict';
  var P = window.APDR16, Lab = window.Lab;
  if (!P || !Lab) { console.error('ch16-physics.js or lab.js did not load'); return; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]); }); }
  function paint(canvas, lines, guess) {
    if (!canvas || !canvas.getContext) return;
    var c = canvas.getContext('2d'); if (!c) return;
    var w = canvas.width = Math.max(320, canvas.clientWidth || 600), h = canvas.height = Math.max(240, canvas.clientHeight || 336), css = getComputedStyle(document.body);
    c.fillStyle = css.getPropertyValue('--paper').trim() || '#fff'; c.fillRect(0, 0, w, h);
    var longest = lines.reduce(function (m, l) { return Math.max(m, l.length); }, 1), step = Math.min(26, Math.max(12, (h - 56) / Math.max(1, lines.length))),
      size = Math.max(10, Math.min(15, Math.floor(step * 0.8), Math.floor((w - 32) / (longest * 0.6))));
    c.fillStyle = css.getPropertyValue('--ink').trim() || '#10243d'; c.font = '600 ' + size + 'px ui-monospace, monospace';
    lines.forEach(function (x, i) { c.fillText(x, 16, 24 + i * step, w - 32); });
    if (guess) { c.fillStyle = css.getPropertyValue('--fau-mark').trim() || '#04316A'; c.fillText('Prediction: ' + guess, 16, Math.min(h - 18, 24 + lines.length * step + 12), w - 32); }
    canvas.setAttribute('aria-label', lines.concat(guess ? ['Prediction: ' + guess] : []).join('. '));
  }
  function pad(s, n) { s = String(s); while (s.length < n) s += ' '; return s; }

  /* What the stage shows for each experiment, from the physics module. */
  function phaseLines(text) {
    var m = P.phases(text), lines = ['W working directory · I staging area · L local repo · R remote', 'start: every place holds version 0'];
    m.steps.forEach(function (s, k) { lines.push((k + 1) + ' ' + pad(s.cmd, 7) + 'W' + s.w + ' I' + s.i + ' L' + s.h + ' R' + s.r + ' · ' + s.note); });
    lines.push('git status: ' + m.status.join(' + ') + (m.ahead ? ' · ahead of origin by ' + m.ahead : ''));
    return lines;
  }
  function branchLines(text) {
    var m = P.branches(text), lines = ['start: A ← B ← C, main at C, HEAD on main'];
    m.steps.forEach(function (s, k) { lines.push((k + 1) + ' ' + s.cmd + ' · ' + s.note); });
    lines.push('commits (parents): ' + m.commits.map(function (c) { return c.id + (c.parents.length ? '(' + c.parents.join(',') + ')' : ''); }).join(' '));
    lines.push('branches: ' + Object.keys(m.tips).map(function (b) { return b + ' → ' + m.tips[b]; }).join(' · ') + ' · HEAD → ' + m.head);
    return lines;
  }
  function remoteLines(l, r) {
    var m = P.remote(l, r);
    var lines = ['merge-base: ' + m.mergeBase + ' · local main: ' + m.local + ' · origin/main: ' + m.remote, 'state: ' + m.state + ' (ahead ' + m.ahead + ', behind ' + m.behind + ')',
      'git push now: ' + m.push, 'fetch then merge: ' + m.pull + (m.mergeParents.length ? ' M (parents ' + m.mergeParents.join(' and ') + ')' : ''),
      'local main after the merge: ' + m.result + ' · ahead of origin by ' + m.aheadAfterPull, 'git push after the merge: ' + m.pushAfterPull];
    return lines;
  }
  function startLines(def, row) { return def.start(row); }
  function labelOf(row, choice) { var o = row.options.filter(function (x) { return x[0] === choice; })[0]; return o ? o[1] : choice; }

  var defs = {
    phases: {
      ref: '16.2', start: function (row) { return ['Start: one tracked file; every place holds version 0.', 'Commands: ' + row.seq]; },
      lines: function (row) { return phaseLines(row.seq); },
      rows: [
        { short: 'Edit after add', seq: 'edit, add, edit, commit',
          prompt: 'A clean, pushed file is edited, added, edited again, and then committed with git commit. Which content does the new commit record?',
          options: [['latest', 'The newest content in the working directory'], ['added', 'The content from the moment of git add'], ['both', 'Both edits, merged']],
          derive: function (m) { return m.h < m.w ? 'added' : 'latest'; },
          why: 'git add copies the file content into the staging area at that moment, and git commit records the staging area. The second edit sits only in the working directory (W2), so the commit holds version 1 and git status still lists the file under “Changes not staged for commit”. Stage again to include it.' },
        { short: 'Commit without add', seq: 'edit, commit',
          prompt: 'A tracked file is edited, and you run git commit -m "fix" without git add and without any other option. What happens?',
          options: [['records', 'The edit is committed anyway'], ['stages', 'Git stages the file first, then commits'], ['fails', 'The commit fails: nothing is staged']],
          derive: function (m) { return /fails/.test(m.steps[1].note) ? 'fails' : 'records'; },
          why: 'A commit records the staging area, not the working directory. With nothing staged there is nothing to record, so Git reports that no changes were added and makes no commit. (git commit -a would stage tracked files itself; the lecture does not use it.)' },
        { short: 'Commit is local', seq: 'edit, add, commit',
          prompt: 'A clean, pushed file is edited, added and committed. No push follows. What does the remote repository hold?',
          options: [['old', 'Only the old version: the new commit is local'], ['new', 'The new commit'], ['staged', 'The staged content, without a commit']],
          derive: function (m) { return m.r === 0 ? 'old' : 'new'; },
          why: 'The four phases end with a separate git push. The commit now sits in the local repository (L1) and git status says the branch is ahead of origin by one commit; the remote still holds version 0 until you push.' },
        { short: 'Unstage', seq: 'edit, add, reset',
          prompt: 'A file is edited and added, then you run git reset HEAD file. Where does the edit live now?',
          options: [['gone', 'Nowhere: the file goes back to its old content'], ['work', 'In the working directory only, no longer staged'], ['repo', 'In the local repository']],
          derive: function (m) { return m.w > m.h && m.i === m.h ? 'work' : 'gone'; },
          why: 'git reset HEAD file copies the committed version back into the staging area only. The working directory still holds version 1, so git status lists the file under “Changes not staged for commit”. Nothing is lost and nothing was committed.' }
      ]
    },
    branches: {
      ref: '16.4', start: function (row) { return ['Start: A ← B ← C, main at C, HEAD on main.', 'Commands: ' + row.seq, 'Each commit changes its own file.']; },
      lines: function (row) { return branchLines(row.seq); },
      rows: [
        { short: 'Branch does not switch', seq: 'branch feature, commit',
          prompt: 'On main (A ← B ← C) you run git branch feature and then git commit. Which branch moves to the new commit?',
          options: [['feature', 'feature'], ['main', 'main: git branch alone does not move HEAD'], ['both', 'Both branches']],
          derive: function (m) { return m.tips.main !== 'C' ? 'main' : 'feature'; },
          why: 'git branch only creates the name feature at C. HEAD still points to main, so the new commit D is added to main and feature stays at C. git checkout feature is the command that moves HEAD.' },
        { short: 'Both sides moved', seq: 'branch feature, checkout feature, commit, checkout main, commit, merge feature',
          prompt: 'From A ← B ← C you create feature, commit D on it, go back to main, commit E there, and run git merge feature. Assume the two commits change different files. What does the merge do?',
          options: [['ff', 'Fast-forward: main moves to D'], ['already', 'Nothing: already up to date'], ['merge', 'Creates a merge commit with parents E and D']],
          derive: function (m) { return /^merge commit/.test(m.steps[m.steps.length - 1].note) ? 'merge' : /^fast/.test(m.steps[m.steps.length - 1].note) ? 'ff' : 'already'; },
          why: 'E is not in feature’s history and D is not in main’s, so no pointer can simply move. Git makes a new commit M with two parents, E and D, and main moves to M; feature still names D. If the two commits edit the same lines, Git stops with a conflict instead; the lecture does not cover resolving it.' },
        { short: 'Fast-forward', seq: 'branch feature, checkout feature, commit, checkout main, merge feature',
          prompt: 'feature gets commit D while main stays at C. Back on main you run git merge feature. What does the merge do?',
          options: [['ff', 'Fast-forward: main moves to D, no new commit'], ['merge', 'Creates a merge commit'], ['already', 'Nothing: already up to date']],
          derive: function (m) { return /^fast/.test(m.steps[m.steps.length - 1].note) ? 'ff' : /^merge commit/.test(m.steps[m.steps.length - 1].note) ? 'merge' : 'already'; },
          why: 'main (C) is an ancestor of feature (D), so main has nothing that feature lacks. Git only moves the main pointer to D. No merge commit appears, because there are no two lines of history to join.' },
        { short: 'Merging a branch that is behind', seq: 'branch feature, commit, merge feature',
          prompt: 'feature is created at C and never committed to. A commit D is then made on main, and you run git merge feature on main. What happens?',
          options: [['merge', 'A merge commit with parents D and C'], ['already', 'Nothing: already up to date'], ['ff', 'Fast-forward: main moves back to C']],
          derive: function (m) { return /^Already/.test(m.steps[m.steps.length - 1].note) ? 'already' : /^merge commit/.test(m.steps[m.steps.length - 1].note) ? 'merge' : 'ff'; },
          why: 'feature (C) is already an ancestor of main (D), so everything on feature is already in main. Git reports that it is up to date and changes nothing; it never moves a branch backwards.' }
      ]
    },
    remote: {
      ref: '16.5', start: function (row) { return ['Shared commit B. Only local main adds ' + row.l + '; only the remote adds ' + row.r + '.', '(origin/main is up to date after a fetch.)']; },
      lines: function (row) { return remoteLines(row.l, row.r); },
      rows: [
        { short: 'Push after a remote change', l: 1, r: 1,
          prompt: 'Local main added C and the remote added D, both after B, and you have fetched. What does git push do?',
          options: [['accepted', 'Sends C and moves the remote branch to C'], ['rejected', 'Rejected: the remote holds a commit you lack'], ['merge', 'Git merges D into main and pushes the result']],
          derive: function (m) { return m.push === 'rejected' ? 'rejected' : m.push === 'accepted' ? 'accepted' : 'merge'; },
          why: 'The remote main (D) is not an ancestor of local main (C), so moving the remote branch to C would drop D. Git rejects the push (slide 31). Fetch, merge, then push. Git never merges as part of a push.' },
        { short: 'Behind: the merge step', l: 0, r: 2,
          prompt: 'Local main is at B and origin/main has two commits after B. What does the merge step of git pull do?',
          options: [['merge', 'Creates a merge commit'], ['uptodate', 'Nothing: already up to date'], ['ff', 'Moves main forward to origin/main, with no new commit']],
          derive: function (m) { return m.pull === 'fast-forward' ? 'ff' : m.pull === 'merge commit' ? 'merge' : 'uptodate'; },
          why: 'Local main (B) is an ancestor of origin/main (R2), so nothing is local-only. Git fast-forwards main to R2. A merge commit is needed only when both sides added commits.' },
        { short: 'Ahead: push', l: 2, r: 0,
          prompt: 'Local main has two commits after B and origin/main is still at B. What does git push do?',
          options: [['accepted', 'Sends both commits; the remote moves to the local tip'], ['rejected', 'Rejected: you must pull first'], ['uptodate', 'Everything up-to-date']],
          derive: function (m) { return m.push === 'accepted' ? 'accepted' : m.push === 'rejected' ? 'rejected' : 'uptodate'; },
          why: 'The remote tip B is an ancestor of the local tip L2, so the remote can move forward without losing history: both commits are sent. A pull here would say it is already up to date.' },
        { short: 'Commits ahead after the merge', l: 2, r: 1,
          prompt: 'Local main has L1 and L2 after B, and the fetched origin/main has R1. After the merge, how many commits is local main ahead of origin/main, before any push?',
          options: [['2', '2'], ['3', '3'], ['1', '1']],
          derive: function (m) { return String(m.aheadAfterPull); },
          why: 'The merge adds a new commit M with parents L2 and R1, and R1 is now inside local main. Local main is ahead by L1, L2 and M: 3 commits. The push then succeeds because origin/main (R1) is an ancestor of M.' }
      ]
    }
  };

  function mount(id) {
    var def = defs[id], section = document.querySelector('[data-experiment="' + id + '"]'); if (!section) return;
    var form = section.querySelector('form'), msg = form.querySelector('[data-own-msg]'), canvas = section.querySelector('canvas'),
      seq = form.querySelector('[data-own="seq"]'), lc = form.querySelector('[data-own="local"]'), rc = form.querySelector('[data-own="remote"]');
    function calculate() {
      try {
        paint(canvas, id === 'remote' ? remoteLines(lc.value, rc.value) : id === 'phases' ? phaseLines(seq.value) : branchLines(seq.value));
        msg.textContent = 'Live result from what you typed.';
      } catch (e) { msg.textContent = e.message; paint(canvas, ['Input needs attention.']); }
    }
    var challenges = def.rows.map(function (row, index) {
      var model = id === 'remote' ? P.remote(row.l, row.r) : id === 'phases' ? P.phases(row.seq) : P.branches(row.seq), answer = row.derive(model);
      return { id: id + '-' + (index + 1), short: row.short, ref: def.ref, prompt: row.prompt, options: row.options, answer: answer,
        why: '<p>' + esc(row.why) + '</p>',
        stage: function () { paint(canvas, startLines(def, row)); },
        preview: function (choice) { paint(canvas, startLines(def, row), labelOf(row, choice)); },
        reveal: function (choice) { paint(canvas, def.lines(row), labelOf(row, choice)); return Promise.resolve(); } };
    });
    Lab.experiment({ id: id, title: section.querySelector('h2').textContent, card: section.querySelector('.challenge'), challenges: challenges,
      setup: function (c) { c.stage(); }, sandbox: calculate,
      lock: function (locked) { form.querySelectorAll('input,select,button').forEach(function (x) { x.disabled = locked; }); } });
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    form.addEventListener('keydown', function (e) { if (e.key === 'Enter') e.preventDefault(); });
    ['input', 'change'].forEach(function (name) { form.addEventListener(name, function () { if (!section.querySelector('.challenge .ch-go')) calculate(); }); });
  }
  Object.keys(defs).forEach(mount);
})();
