(function () {
  // Chapter rows follow each other in as their subject scrolls into view.
  document.querySelectorAll(".subjects .chapters").forEach(function (list) {
    list.querySelectorAll(".chapter").forEach(function (c, i) {
      c.style.setProperty("--c", Math.min(i, 6));
    });
  });
  // Progress rules (counts, spaced review) live in js/progress.js.
  var P = window.siteProgress;
  function read(key, fallback) {
    return P.read(P.local, key, fallback);
  }
  // Guide skills first, then lab experiments after a small gap. --i staggers the fill animation.
  function ticksHTML(c) {
    var html = "",
      n = 0,
      guide = c.total - c.lab;
    function bars(done, count, first) {
      for (var i = 0; i < count; i++) {
        var cls = (i < done ? "on" : "") + (first && i === 0 ? " lab-start" : "");
        html += "<i" + (cls.trim() ? ' class="' + cls.trim() + '"' : "") + (i < done ? ' style="--i:' + n++ + '"' : "") + "></i>";
      }
    }
    bars(c.guideDone, guide, false);
    if (c.lab) bars(c.labDone, c.lab, true);
    return html;
  }
  function tickTip(c) {
    return c.lab ? c.guideDone + " of " + (c.total - c.lab) + " guide skills · " + c.labDone + " of " + c.lab + " lab experiments" : c.done + " of " + c.total + " chapter skills ticked";
  }
  function solutionProgress(key, total) {
    var counts = P.countSolved(read(key + "-checks", {}));
    return counts.worked + " of " + total + " worked" + (counts.redo ? " · " + counts.redo + " to redo" : "");
  }

  // A chapter's Lab and Practice buttons sit in the subject's own tabs (data-no is the chapter's number); the review board
  // shows them next to the guide button.
  function partLinks(li) {
    var html = "";
    Array.prototype.forEach.call(li.closest("li.subject").querySelectorAll('.parts a[data-title][data-no="' + li.dataset.no + '"]'), function (a) {
      html += '<a class="btn" href="' + a.getAttribute("href") + '">' + a.textContent + "</a>";
    });
    return html;
  }

  var chapters = Array.prototype.map.call(document.querySelectorAll("li.chapter[data-key]"), function (li) {
    var key = li.dataset.key;
    var total = +li.dataset.total || 0;
    var checks = read(key + "-checks", {});
    var lab = +li.dataset.lab || 0;
    var n = P.count(checks, total, lab);
    var log = read(key + "-log", { days: [] });
    // A chapter's practice page is the link in its subject's Practice tab with data-key "<chapter key>-practice". It keeps
    // its own ticks and study days; its days join the chapter's, so practising keeps the review schedule moving. Its badge
    // (questions marked Worked it) is drawn on the Practice tab's row, further down.
    var practice = document.querySelector('.parts a[data-key="' + key + '-practice"][data-total]'),
      days = Array.isArray(log.days) ? log.days.slice() : [],
      done = n.done;
    if (practice) {
      var plog = read(practice.dataset.key + "-log", { days: [] });
      (Array.isArray(plog.days) ? plog.days : []).forEach(function (d) {
        if (days.indexOf(d) === -1) days.push(d);
      });
      done += P.countSolved(read(practice.dataset.key + "-checks", {})).worked;
    }
    var r = P.review(days, done);
    var item = {
      li: li,
      code: li.dataset.code,
      course: li.dataset.course,
      title: li.querySelector(".title").textContent,
      links: li.querySelector(".go").innerHTML + partLinks(li),
      done: n.done,
      total: total,
      lab: lab,
      labDone: n.labDone,
      guideDone: n.guideDone,
      state: r.state,
      since: r.since,
      gap: r.gap,
      weight: r.weight,
    };
    li.classList.toggle("started", item.state !== "new");
    li.querySelector(".ticks").innerHTML = ticksHTML(item) + "<b>" + item.done + "/" + total + "</b>";
    li.querySelector(".ticks").classList.toggle("mastered", total > 0 && item.done === total);
    li.querySelector(".ticks").dataset.tip = tickTip(item);
    li.setAttribute("aria-label", li.querySelector(".title").textContent + ": " + item.done + " of " + total + " chapter skills ticked");
    return item;
  });

  // The route is lit down to the furthest chapter in each semester that has been started.
  function topIn(el, root) {
    var y = 0;
    for (; el && el !== root; el = el.offsetParent) y += el.offsetTop;
    return y;
  }
  function route() {
    document.querySelectorAll(".subjects").forEach(function (ul) {
      var last = null;
      ul.querySelectorAll("li.chapter.started").forEach(function (li) {
        last = li;
      });
      // a folded subject hides its chapters, so the route then stops at the subject's tile
      var at = last && !last.offsetParent ? last.closest("li.subject").querySelector(".code") : last && (last.querySelector(".no") || last);
      ul.querySelectorAll("li.chapter.here").forEach(function (li) {
        li.classList.remove("here");
      });
      if (last && last.offsetParent) last.classList.add("here");
      // stopping at a tile (chapters folded away or another tab open) gets its own stop square, so the line ends on purpose
      ul.classList.toggle("route-at-tile", !!last && !last.offsetParent);
      if (!ul.querySelector(".route-stop")) {
        var stop = document.createElement("li");
        stop.className = "route-stop";
        stop.setAttribute("aria-hidden", "true");
        ul.appendChild(stop);
      }
      if (!ul.querySelector(".route-pulse")) {
        var pulse = document.createElement("li");
        pulse.className = "route-pulse";
        pulse.setAttribute("aria-hidden", "true");
        ul.appendChild(pulse);
      }
      ul.style.setProperty("--route-lit", at ? topIn(at, ul) + at.offsetHeight / 2 + "px" : "0px");
    });
  }
  var queued = false;
  function reroute() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () {
      queued = false;
      route();
    });
  }
  // The hub is drawn from saved progress once. Coming Back from a guide (the browser restores this page from its
  // cache without running scripts) or a tick in another tab would leave it stale, so reload when progress changed.
  var drawn = P.signature(P.local);
  function stale() {
    if (P.signature(P.local) !== drawn) location.reload();
  }
  window.addEventListener("pageshow", function (e) {
    if (e.persisted) stale();
  });
  window.addEventListener("storage", function (e) {
    if (e.key && /-(checks|log)$/.test(e.key)) stale();
  });
  route();
  window.addEventListener("resize", reroute);
  window.addEventListener("load", reroute);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(reroute);

  // Course parts act as tabs. The part marked data-route (Lecture, or Guides) keeps the chapter route; the others list their
  // pages as rows shaped like chapter rows (number, title, what it covers, a button), or say that nothing is posted yet.
  // Each <a> in a part carries data-no and data-note. A link with data-title is one chapter's page of that kind (a Lab, a
  // Practice page): its row is titled with the chapter, its button is the link's own text, and a link with data-key and
  // data-total gets the "Practice: N of M worked" badge. The chosen tab is remembered per subject (hub-tabs).
  var tabMemory = read("hub-tabs", {});
  document.querySelectorAll("li.subject").forEach(function (sub, si) {
    var parts = sub.querySelector("ul.parts"),
      chapters = sub.querySelector("ol.chapters");
    // a single part (MATLAB's "Course · not started yet") is a status, not a choice, so it stays a plain chip
    if (!parts || !chapters || parts.children.length < 2) return;
    var code = ((sub.querySelector(".code") || {}).textContent || "course").trim(),
      panels = document.createElement("div"),
      tabs = [],
      views = [],
      labels = [];
    parts.setAttribute("role", "tablist");
    parts.setAttribute("aria-label", code + " course parts");
    panels.className = "part-panels";
    parts.parentNode.insertBefore(panels, parts.nextSibling);

    Array.prototype.slice.call(parts.children).forEach(function (item, pi) {
      var links = Array.prototype.slice.call(item.querySelectorAll("a[href]")),
        label = item.dataset.tab || item.textContent.trim(),
        key = "part-" + si + "-" + pi,
        tab = document.createElement("button"),
        panel = document.createElement("div");
      tab.type = "button";
      tab.className = "part-tab";
      tab.id = key + "-tab";
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-controls", key + "-panel");
      tab.setAttribute("aria-selected", "false");
      tab.tabIndex = -1;
      tab.textContent = label;
      // what the subject's fold counts on this tab: "route" is the chapter list, otherwise the rows' noun ("lab")
      tab.dataset.noun = item.hasAttribute("data-route") ? "route" : item.dataset.noun || (item.dataset.kind || label).toLowerCase();
      item.setAttribute("role", "presentation");
      item.replaceChildren(tab);

      panel.className = "part-panel";
      panel.id = key + "-panel";
      panel.setAttribute("role", "tabpanel");
      panel.setAttribute("aria-labelledby", tab.id);
      panel.hidden = true;
      if (item.hasAttribute("data-route")) {
        panel.appendChild(chapters);
      } else if (links.length) {
        var list = document.createElement("ol");
        list.className = "part-list";
        links.forEach(function (a, ri) {
          var row = document.createElement("li"),
            title = a.textContent.split(":").slice(1).join(":").trim() || a.textContent.trim(),
            btn = document.createElement("a");
          row.className = "part-item";
          btn.className = "btn primary";
          btn.href = a.getAttribute("href");
          if (a.dataset.title) {
            title = a.dataset.title; // a chapter's own page: titled with the chapter, button named for the page ("Lab")
            btn.textContent = a.textContent.trim();
            btn.setAttribute("aria-label", label + " for chapter " + (a.dataset.no || ri + 1) + ": " + title);
          } else {
            btn.textContent = title; // "Worked solutions", as a chapter row's button says "Study guide"
            btn.setAttribute("aria-label", a.textContent.trim());
          }
          row.innerHTML = '<span class="no"></span><div class="what"><h4 class="title"></h4><p></p></div><div class="go"></div>';
          row.querySelector(".no").textContent = a.dataset.no || String(ri + 1);
          row.querySelector(".title").textContent = a.dataset.title || label + " " + (a.dataset.no || ri + 1);
          row.querySelector("p").textContent = a.dataset.note || "";
          if (a.dataset.key && a.dataset.total) {
            var progress = (a.dataset.title ? label + ": " : "") + solutionProgress(a.dataset.key, +a.dataset.total),
              badge = document.createElement("span");
            badge.className = "solution-progress-badge";
            badge.textContent = progress;
            badge.setAttribute("aria-label", progress);
            row.querySelector(".what").appendChild(badge);
          }
          row.querySelector(".go").appendChild(btn);
          list.appendChild(row);
        });
        panel.appendChild(list);
      } else {
        var empty = document.createElement("p");
        empty.className = "part-empty";
        empty.textContent = "No " + label.toLowerCase() + " material is posted here yet.";
        panel.appendChild(empty);
      }
      panels.appendChild(panel);
      tabs.push(tab);
      views.push(panel);
      labels.push(label);
      tab.addEventListener("click", function () { select(pi, false, true); });
      tab.addEventListener("keydown", function (event) {
        var next = { ArrowRight: (pi + 1) % tabs.length, ArrowLeft: (pi + tabs.length - 1) % tabs.length, Home: 0, End: tabs.length - 1 }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        select(next, true, true);
      });
    });
    function select(index, focus, save) {
      tabs.forEach(function (tab, i) {
        tab.setAttribute("aria-selected", String(i === index));
        tab.tabIndex = i === index ? 0 : -1;
        views[i].hidden = i !== index;
      });
      // the "N chapters" fold belongs to the route's list only
      sub.classList.toggle("part-other", tabs[index].dataset.noun !== "route");
      sub.dispatchEvent(new CustomEvent("parttab")); // the fold below relabels itself for the open tab
      if (focus) tabs[index].focus();
      if (save) {
        tabMemory[code] = labels[index];
        try { localStorage.setItem("hub-tabs", JSON.stringify(tabMemory)); } catch (e) {}
      }
      reroute();
    }
    var saved = labels.indexOf(tabMemory[code]);
    select(saved >= 0 ? saved : 0, false, false);
  });
  reroute();

  // Subjects fold what they show: the chapter list, or with tabs (above) the open tab's rows. Until any chapter is started
  // everything is open; after that a subject you have started opens by default and the rest start folded. A subject you
  // open or fold yourself stays that way (saved here), whichever tab is open. The button names what it folds
  // ("2 chapters", "4 exercises") and steps aside on a tab with nothing to fold.
  var folds = read("hub-folds", {}),
    anyStarted = !!document.querySelector("li.chapter.started");
  document.querySelectorAll("li.subject").forEach(function (sub, n) {
    var list = sub.querySelector("ol.chapters"),
      target = sub.querySelector(".part-panels") || list,
      about = sub.querySelector(".about"),
      code = (sub.querySelector(".code") || {}).textContent;
    if (!target || !list || !list.querySelector("li.chapter") || !about) return;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "subject-fold";
    target.id = target.id || "fold-" + n;
    btn.setAttribute("aria-controls", target.id);
    about.appendChild(btn);
    function label() {
      var tab = sub.querySelector('.part-tab[aria-selected="true"]'),
        name = tab ? tab.dataset.noun : "route",
        count = name === "route" ? list.querySelectorAll("li.chapter").length : sub.querySelectorAll(".part-panel:not([hidden]) .part-item").length,
        noun = name === "route" ? "chapter" : name;
      btn.hidden = !count;
      btn.textContent = count + " " + (count === 1 ? noun : /ix$/.test(noun) ? noun.slice(0, -2) + "ices" : noun + "s"); // "2 appendices"
      // a tab with nothing to fold (Tutorial: "nothing posted yet") always shows its message
      target.hidden = count ? !isOpen : false;
    }
    var isOpen = true;
    function set(open) {
      isOpen = open;
      target.hidden = !open;
      btn.setAttribute("aria-expanded", String(open));
      sub.classList.toggle("folded", !open);
    }
    set(code in folds ? folds[code] : !anyStarted || !!sub.querySelector("li.chapter.started"));
    label();
    sub.addEventListener("parttab", label);
    btn.addEventListener("click", function () {
      set(!isOpen);
      folds[code] = isOpen;
      target.classList.toggle("opening", !target.hidden);
      setTimeout(function () {
        target.classList.remove("opening");
      }, 300);
      try {
        localStorage.setItem("hub-folds", JSON.stringify(folds));
      } catch (e) {}
      reroute();
    });
  });
  route();

  var order = { overdue: 0, due: 1, new: 2, fresh: 3 };
  chapters.sort(function (a, b) {
    return order[a.state] - order[b.state] || b.weight - a.weight;
  });

  var rows = document.getElementById("rows");
  var started = chapters.some(function (c) {
    return c.state !== "new";
  });
  radar(); // drawn for everyone; with nothing started it is an empty sweep
  if (!started) {
    rows.hidden = true;
    tips();
    return;
  }
  document.getElementById("board-empty").hidden = true;

  // First hub visit of the session: a signal line sweeps down the screen once and each started chapter's route stop
  // fills as the line reaches it. Content stays visible throughout; only the stops and the line move.
  (function sweep() {
    var SPAN = 600;
    if (window.scrollY > 0) return;
    if (window.siteReduceMotion ? window.siteReduceMotion() : window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!document.documentElement.animate) return;
    try {
      if (sessionStorage.getItem("hub-swept")) return;
      sessionStorage.setItem("hub-swept", "1");
    } catch (e) {
      return;
    }
    var root = document.documentElement,
      stops = Array.prototype.slice.call(document.querySelectorAll("li.chapter.started"));
    if (!stops.length) return;
    root.classList.add("sweeping");
    // Stops below the fold fill the first time they scroll into view, so the route reads as reached as you go.
    var waiting = stops.length,
      seen = "IntersectionObserver" in window ? new IntersectionObserver(reach) : null;
    function light(li) {
      if (li.classList.contains("lit")) return;
      li.classList.add("lit");
      if (--waiting === 0) root.classList.remove("sweeping");
    }
    function reach(entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        seen.unobserve(e.target);
        light(e.target);
      });
    }
    function go() {
      var line = document.createElement("div"),
        h = window.innerHeight;
      line.className = "sweep-line";
      line.setAttribute("aria-hidden", "true");
      document.body.appendChild(line);
      stops.forEach(function (li) {
        var r = li.getBoundingClientRect(),
          at = r.top + r.height / 2;
        if (at < h) setTimeout(function () { light(li); }, (Math.max(at, 0) / h) * SPAN);
        else if (seen) seen.observe(li);
        else light(li);
      });
      line
        .animate([{ transform: "translateY(0)" }, { transform: "translateY(" + h + "px)" }], { duration: SPAN, easing: "linear", fill: "forwards" })
        .finished.then(function () { line.remove(); }, function () { line.remove(); });
    }
    // Arriving from another page of the site means a page transition is playing: wait it out, so two sweeps never overlap.
    var inside = document.referrer.indexOf(location.origin) === 0;
    setTimeout(go, inside ? 450 : 0);
  })();

  function ago(n) {
    return n === 0 ? "today" : n === 1 ? "yesterday" : n + " days ago";
  }
  function when(c) {
    if (c.state === "new") return { big: "—", small: "not started" };
    if (c.since === null) return { big: "now", small: "first review" };
    if (c.state === "fresh") return { big: "in " + (c.gap - c.since) + " d", small: "reviewed " + ago(c.since) };
    var late = c.since - c.gap;
    if (late > 0) return { big: late + " d", small: "overdue · reviewed " + ago(c.since) };
    return { big: "due", small: "reviewed " + ago(c.since) };
  }

  rows.innerHTML = chapters
    .map(function (c) {
      var w = when(c);
      return (
        '<li class="row ' + c.state + '" data-key="' + c.li.dataset.key + '">' +
        '<p class="gap"><b>' + w.big + "</b><span>" + w.small + "</span></p>" +
        '<span class="code ' + c.course + '">' + c.code + "</span>" +
        '<h3 class="ch">' + c.title + "</h3>" +
        '<p class="count"><span class="ticks' + (c.total > 0 && c.done === c.total ? " mastered" : "") + '" aria-hidden="true" data-tip="' + tickTip(c) + '">' + ticksHTML(c) + "</span>" +
        "<span>" + c.done + " / " + c.total + " skills</span></p>" +
        '<div class="go">' + c.links + "</div>" +
        "</li>"
      );
    })
    .join("");

  tips();
  settle();
  foldBoard();

  // The board shows what is due first. Chapters not due yet (new or fresh) fold under one button when something is due;
  // when nothing is due, the fresh ones show and only the new ones fold.
  function foldBoard() {
    var all = Array.prototype.slice.call(rows.children),
      due = all.filter(function (r) {
        return r.classList.contains("due") || r.classList.contains("overdue");
      }),
      keep = due.length ? due : all.filter(function (r) {
        return r.classList.contains("fresh");
      }),
      rest = all.filter(function (r) {
        return keep.indexOf(r) < 0;
      });
    if (!keep.length || !rest.length) return;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "board-more";
    btn.setAttribute("aria-controls", "rows");
    rows.parentNode.insertBefore(btn, rows.nextSibling);
    function set(open) {
      rest.forEach(function (r) {
        r.hidden = !open;
      });
      btn.setAttribute("aria-expanded", String(open));
      btn.textContent = open ? "Show only what is " + (due.length ? "due" : "reviewed") : "Show all " + all.length + " chapters";
    }
    set(false);
    btn.addEventListener("click", function () {
      set(rest[0].hidden);
    });
  }

  // The board settles: when a review has moved a chapter from due to fresh since the last visit,
  // its row slides from its old place (FLIP) and its gap value counts up to the new interval.
  function settle() {
    var prev = null,
      now = { order: [], state: {} };
    chapters.forEach(function (c) {
      var k = c.li.dataset.key;
      now.order.push(k);
      now.state[k] = c.state;
    });
    try {
      prev = JSON.parse(sessionStorage.getItem("board-last"));
      sessionStorage.setItem("board-last", JSON.stringify(now));
    } catch (e) {}
    if (!prev || !prev.order || !prev.state) return;
    if (window.siteReduceMotion ? window.siteReduceMotion() : window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!rows.animate) return;
    var els = {},
      heights = {};
    Array.prototype.forEach.call(rows.children, function (r) {
      els[r.dataset.key] = r;
      heights[r.dataset.key] = r.offsetHeight;
    });
    var oldTop = {},
      y = 0;
    prev.order.forEach(function (k) {
      if (!els[k]) return;
      oldTop[k] = y;
      y += heights[k];
    });
    var newTop = 0;
    now.order.forEach(function (k) {
      var el = els[k],
        h = heights[k],
        was = prev.state[k];
      if (el && oldTop[k] !== undefined && was !== undefined && oldTop[k] !== newTop) {
        el.animate([{ transform: "translateY(" + (oldTop[k] - newTop) + "px)" }, { transform: "none" }], { duration: 400, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
      }
      if (el && (was === "due" || was === "overdue") && now.state[k] === "fresh") countUp(el.querySelector(".gap b"));
      newTop += h || 0;
    });
  }
  function countUp(b) {
    var m = b && /^in (\d+) d$/.exec(b.textContent);
    if (!m) return;
    var to = +m[1],
      t0 = null;
    function step(t) {
      if (t0 === null) t0 = t;
      var p = Math.min((t - t0) / 400, 1);
      b.textContent = "in " + Math.round(to * p) + " d";
      if (p < 1) requestAnimationFrame(step);
    }
    b.textContent = "in 0 d";
    requestAnimationFrame(step);
    setTimeout(function () {
      b.textContent = "in " + to + " d";
    }, 450);
  }

  // Radar behind the sign field: a sweep turns over a range grid and each started chapter is a contact on it. The angle
  // is the subject (one sector each, in hub order) and the range is how far into that subject the chapter sits, so the
  // contacts spread outward as you work through a subject. A contact flares as the sweep passes over it.
  function radar() {
    var field = document.querySelector("header.field");
    if (!field) return;
    var SPIN = 6,
      box = document.createElement("div"),
      sweep = document.createElement("div"),
      subjects = Array.prototype.slice.call(document.querySelectorAll("li.subject"));
    box.className = "radar";
    box.setAttribute("aria-hidden", "true");
    sweep.className = "radar-sweep";
    // The grid is inline SVG (rings, crosshairs, bearing ticks), which every engine paints the same way.
    var NS = "http://www.w3.org/2000/svg",
      svg = document.createElementNS(NS, "svg"),
      grid = "";
    svg.setAttribute("viewBox", "0 0 200 200");
    svg.setAttribute("class", "radar-grid");
    [25, 50, 75, 99].forEach(function (r) {
      grid += '<circle cx="100" cy="100" r="' + r + '"/>';
    });
    grid += '<path d="M100 1V199M1 100H199"/>';
    for (var deg = 0; deg < 360; deg += 10) {
      var rr = (deg * Math.PI) / 180,
        inner = deg % 30 ? 95 : 91;
      grid +=
        '<line class="tick" x1="' + (100 + Math.sin(rr) * inner).toFixed(2) + '" y1="' + (100 - Math.cos(rr) * inner).toFixed(2) +
        '" x2="' + (100 + Math.sin(rr) * 99).toFixed(2) + '" y2="' + (100 - Math.cos(rr) * 99).toFixed(2) + '"/>';
    }
    svg.innerHTML = grid;
    box.appendChild(svg);
    box.appendChild(sweep);
    var furthest = [];
    document.querySelectorAll(".subjects").forEach(function (ul) {
      var all = ul.querySelectorAll("li.chapter.started");
      if (all.length) furthest.push(all[all.length - 1]);
    });
    subjects.forEach(function (sub, si) {
      var chaps = sub.querySelectorAll("li.chapter");
      chaps.forEach(function (li, ci) {
        if (!li.classList.contains("started")) return;
        var a = ((si + 0.2 + (0.6 * (ci + 1)) / (chaps.length + 1)) / subjects.length) * 360,
          r = 0.22 + (0.7 * (ci + 1)) / (chaps.length + 1),
          rad = (a * Math.PI) / 180,
          blip = document.createElement("span");
        blip.className = "blip" + (furthest.indexOf(li) > -1 ? " here" : "");
        blip.style.left = 50 + Math.sin(rad) * r * 50 + "%";
        blip.style.top = 50 - Math.cos(rad) * r * 50 + "%";
        blip.style.animationDelay = ((a / 360) * SPIN).toFixed(2) + "s";
        box.appendChild(blip);
      });
    });
    field.insertBefore(box, field.firstChild);
  }

  // Tooltips (shown by js/tooltip.js). Runs whether or not any chapter has been started.
  function tips() {
    var names = {};
    document.querySelectorAll("li.subject").forEach(function (sub) {
      var code = sub.querySelector(".code"),
        name = sub.querySelector("h3"),
        module = sub.querySelector(".module");
      if (!code || !name) return;
      names[code.textContent.trim()] = name.textContent.trim();
      code.dataset.tip = name.textContent.trim() + (module ? " · " + module.textContent.split("·")[0].trim() : "");
      sub.querySelectorAll(".parts li").forEach(function (part) {
        if (part.querySelector(".part-tab")) return; // tabs say what they hold when opened
        part.dataset.tip = part.classList.contains("has") ? "Material available" : "No material yet";
      });
    });
    document.querySelectorAll("#rows .code").forEach(function (code) {
      var name = names[code.textContent.trim()];
      if (name) code.dataset.tip = name;
    });
    document.querySelectorAll(".semesters a").forEach(function (a) {
      a.dataset.tip = "Jump to " + a.textContent.replace(/\s+/g, " ").trim().replace(/^\d+\s*/, "");
    });
  }
})();
