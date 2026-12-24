(function () {
  // Site settings: theme, motion and text size. This file loads in <head>, before the page paints, so a chosen theme
  // never flashes the other one first. Choices are saved in this browser only.
  var script = document.currentScript || document.querySelector('script[src$="settings.js"]'),
    serviceWorker = typeof navigator !== "undefined" && navigator.serviceWorker,
    securePage = typeof location !== "undefined" && (location.protocol === "https:" || /^(localhost|127(?:\.\d{1,3}){3})$/.test(location.hostname));
  if (script && serviceWorker && securePage) {
    var workerURL = new URL("../sw.js", script.src),
      workerScope = new URL("../", script.src).pathname;
    serviceWorker.register(workerURL.href, { scope: workerScope }).catch(function () {});
  }
  var KEY = "site-settings",
    root = document.documentElement,
    prefs = {};
  try {
    prefs = JSON.parse(localStorage.getItem(KEY)) || {};
  } catch (e) {}
  function apply() {
    if (prefs.theme === "light" || prefs.theme === "dark") root.dataset.theme = prefs.theme;
    else delete root.dataset.theme;
    if (prefs.motion === "reduced") root.dataset.motion = "reduced";
    else delete root.dataset.motion;
    if (prefs.text === "large") root.dataset.text = "large";
    else delete root.dataset.text;
  }
  apply();
  // A folded contents rail (js/nav.js) is applied here too, before the page paints.
  try {
    if (localStorage.getItem("rail-folded") === "1") root.classList.add("rail-folded");
  } catch (e) {}
  // The HUD layer (js/hud.js) and the "Recently added" notice (js/whatsnew.js) ride along with this file, so pages
  // need no extra script tag.
  if (document.currentScript) {
    var me = document.currentScript.src;
    ["hud.js", "whatsnew.js", "search.js"].forEach(function (name) {
      var s = document.createElement("script");
      s.src = me.replace(/settings\.js(\?.*)?$/, name);
      document.head.appendChild(s);
    });
  }
  // Every script asks this instead of the media query, so the site setting and the system setting both count.
  window.siteReduceMotion = function () {
    return root.dataset.motion === "reduced" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  };

  // Sound cues, off unless the student turns them on in Settings. Each cue is a few short, quiet tones made with the
  // Web Audio API, so there are no audio files to download or cache. Browsers (Safari above all) only let audio start
  // from a tap or key press, so the context is created or resumed on the first one; a cue fired later (a lab verdict
  // after its reveal) then plays too.
  var audio = null;
  var CUES = {
    // [frequency in Hz, start in s, length in s, wave]
    tick: [[880, 0, 0.07, "sine"], [1320, 0.05, 0.08, "sine"]],
    untick: [[660, 0, 0.06, "sine"], [440, 0.04, 0.07, "sine"]],
    redo: [[523, 0, 0.08, "triangle"], [392, 0.07, 0.1, "triangle"]],
    correct: [[660, 0, 0.09, "sine"], [990, 0.08, 0.14, "sine"]],
    wrong: [[247, 0, 0.12, "triangle"], [196, 0.1, 0.16, "triangle"]],
    complete: [[523, 0, 0.1, "sine"], [659, 0.08, 0.1, "sine"], [784, 0.16, 0.1, "sine"], [1047, 0.24, 0.22, "sine"]],
  };
  function soundOn() {
    return prefs.sound === "on";
  }
  function context() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!audio) {
      try {
        audio = new AC();
      } catch (e) {
        return null;
      }
    }
    if (audio.state === "suspended") audio.resume().catch(function () {});
    return audio;
  }
  ["pointerdown", "keydown"].forEach(function (type) {
    document.addEventListener(type, function () {
      if (soundOn()) context();
    }, true);
  });
  window.siteSound = function (name) {
    var cue = CUES[name];
    if (!cue || !soundOn() || document.hidden) return;
    var ac = context();
    if (!ac) return;
    var t0 = ac.currentTime + 0.01;
    cue.forEach(function (n) {
      var osc = ac.createOscillator(),
        gain = ac.createGain(),
        start = t0 + n[1],
        end = start + n[2];
      osc.type = n[3];
      osc.frequency.value = n[0];
      // A quick rise and a smooth fall, so no tone clicks.
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.07, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);
      osc.connect(gain);
      gain.connect(ac.destination); // two calls: older Safari's connect() returns nothing to chain on
      osc.start(start);
      osc.stop(end + 0.02);
    });
  };

  var GROUPS = [
    ["theme", "Theme", [["system", "System"], ["light", "Light"], ["dark", "Dark"]]],
    ["motion", "Motion", [["system", "System"], ["reduced", "Reduced"]]],
    ["text", "Text size", [["default", "Default"], ["large", "Large"]]],
    ["sound", "Sound", [["off", "Off"], ["on", "On"]]],
  ];
  function gear() {
    var NS = "http://www.w3.org/2000/svg",
      svg = document.createElementNS(NS, "svg"),
      p = document.createElementNS(NS, "path"),
      c = document.createElementNS(NS, "circle");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "20");
    svg.setAttribute("height", "20");
    svg.setAttribute("aria-hidden", "true");
    // Eight identical teeth computed around the centre, so the outline is exactly symmetric.
    var d = "",
      pt = function (r, deg) {
        var a = ((deg - 90) * Math.PI) / 180;
        return (12 + r * Math.cos(a)).toFixed(2) + " " + (12 + r * Math.sin(a)).toFixed(2);
      };
    for (var t = 0; t < 8; t++) {
      var a = t * 45;
      d += (t ? "L" : "M") + pt(7.3, a - 13) + "L" + pt(10, a - 8) + "L" + pt(10, a + 8) + "L" + pt(7.3, a + 13);
    }
    p.setAttribute("d", d + "Z");
    c.setAttribute("cx", "12");
    c.setAttribute("cy", "12");
    c.setAttribute("r", "3");
    [p, c].forEach(function (el) {
      el.setAttribute("fill", "none");
      el.setAttribute("stroke", "currentColor");
      el.setAttribute("stroke-width", "1.8");
      el.setAttribute("stroke-linejoin", "miter");
      svg.appendChild(el);
    });
    return svg;
  }
  // Small drawn marks for each choice, in the site's square vocabulary (currentColor, so they follow the segment).
  var ICONS = {
    "theme-system": '<rect x="3.5" y="3.5" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M3.5 16.5 16.5 3.5V16.5Z" fill="currentColor"/>',
    "theme-light": '<rect x="3.5" y="3.5" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.6"/>',
    "theme-dark": '<rect x="3.5" y="3.5" width="13" height="13" fill="currentColor" stroke="currentColor" stroke-width="1.6"/>',
    "motion-system": '<rect x="1.5" y="8" width="4" height="4" fill="currentColor" opacity=".3"/><rect x="7" y="8" width="4" height="4" fill="currentColor" opacity=".6"/><rect x="12.5" y="7" width="6" height="6" fill="currentColor"/>',
    "motion-reduced": '<rect x="7" y="7" width="6" height="6" fill="currentColor"/>',
    "text-default": '<text x="10" y="14.5" text-anchor="middle" font-size="11" font-weight="800" fill="currentColor" font-family="Hanken Grotesk, system-ui, sans-serif">Aa</text>',
    "sound-off": '<rect x="2.5" y="7" width="4" height="6" fill="currentColor"/><path d="M6.5 7 11 3.5v13L6.5 13Z" fill="currentColor"/><path d="M13.5 7.5l4 5m0-5-4 5" stroke="currentColor" stroke-width="1.6"/>',
    "sound-on": '<rect x="2.5" y="7" width="4" height="6" fill="currentColor"/><path d="M6.5 7 11 3.5v13L6.5 13Z" fill="currentColor"/><rect x="13" y="8" width="2" height="4" fill="currentColor"/><rect x="16.5" y="6" width="2" height="8" fill="currentColor"/>',
    "text-large": '<text x="10" y="16" text-anchor="middle" font-size="15" font-weight="800" fill="currentColor" font-family="Hanken Grotesk, system-ui, sans-serif">Aa</text>',
  };
  function icon(key) {
    var s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 20 20");
    s.setAttribute("width", "18");
    s.setAttribute("height", "18");
    s.setAttribute("aria-hidden", "true");
    s.innerHTML = ICONS[key] || "";
    return s;
  }
  // What is in effect now, in words: "Dark (from your device) · Full motion · Default text".
  function status() {
    var dark = window.matchMedia("(prefers-color-scheme: dark)").matches,
      theme = prefs.theme ? (prefs.theme === "dark" ? "Dark" : "Light") : (dark ? "Dark" : "Light") + " (from your device)",
      motion = window.siteReduceMotion() ? "Reduced motion" + (prefs.motion ? "" : " (from your device)") : "Full motion",
      text = prefs.text === "large" ? "Large text" : "Default text",
      sound = soundOn() ? "Sound on" : "Sound off";
    return theme + " · " + motion + " · " + text + " · " + sound;
  }
  // The control console (owner's request, 2026-11-11: upgrade the settings, in the rail's instrument style). Four
  // corner brackets frame the panel and close in as it opens; a live line under the heading says what is in effect;
  // each choice carries a small drawn mark; a reticle glides to the chosen segment; the motion row shows a signal
  // square that travels only while motion is on. Reduced motion keeps every state and drops the movement.
  function build() {
    var dlg = document.createElement("dialog"),
      form = document.createElement("form"),
      head = document.createElement("div"),
      h = document.createElement("h2"),
      x = document.createElement("button"),
      now = document.createElement("p"),
      close = document.createElement("button");
    dlg.className = "settings";
    dlg.setAttribute("aria-labelledby", "settings-h");
    form.method = "dialog";
    head.className = "settings-head";
    h.id = "settings-h";
    h.textContent = "Settings";
    // the heading takes the first focus, so opening the panel does not ring the close button
    h.tabIndex = -1;
    h.setAttribute("autofocus", "");
    x.className = "settings-x";
    x.value = "close";
    x.setAttribute("aria-label", "Close settings");
    x.innerHTML = '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M4 4 16 16M16 4 4 16" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
    head.appendChild(h);
    head.appendChild(x);
    form.appendChild(head);
    now.className = "settings-now";
    now.setAttribute("aria-live", "polite");
    form.appendChild(now);
    var locks = [];
    function place(seg, lock) {
      var on = seg.querySelector("input:checked");
      if (!on || !seg.offsetWidth) return;
      var lab = on.parentNode;
      lock.style.left = lab.offsetLeft - 6 + "px";
      lock.style.width = lab.offsetWidth + 12 + "px";
    }
    function refresh() {
      now.textContent = status();
      locks.forEach(function (l) { place(l[0], l[1]); });
    }
    GROUPS.forEach(function (g) {
      var fs = document.createElement("fieldset"),
        lg = document.createElement("legend"),
        seg = document.createElement("div"),
        lock = document.createElement("span");
      lg.textContent = g[1];
      seg.className = "seg";
      lock.className = "seg-lock";
      lock.setAttribute("aria-hidden", "true");
      fs.appendChild(lg);
      g[2].forEach(function (o) {
        var lab = document.createElement("label"),
          input = document.createElement("input"),
          span = document.createElement("span");
        input.type = "radio";
        input.name = g[0];
        input.value = o[0];
        input.checked = (prefs[g[0]] || g[2][0][0]) === o[0];
        input.addEventListener("change", function () {
          if (o[0] === g[2][0][0]) delete prefs[g[0]];
          else prefs[g[0]] = o[0];
          try {
            localStorage.setItem(KEY, JSON.stringify(prefs));
          } catch (e) {}
          apply();
          refresh();
          if (g[0] === "sound" && o[0] === "on") window.siteSound("tick");
          lock.classList.remove("lock-in");
          void lock.offsetWidth;
          lock.classList.add("lock-in");
        });
        span.appendChild(icon(g[0] + "-" + o[0]));
        span.appendChild(document.createTextNode(o[1]));
        lab.appendChild(input);
        lab.appendChild(span);
        seg.appendChild(lab);
      });
      seg.appendChild(lock);
      locks.push([seg, lock]);
      fs.appendChild(seg);
      if (g[0] === "motion") {
        var demo = document.createElement("div");
        demo.className = "motion-demo";
        demo.setAttribute("aria-hidden", "true");
        demo.appendChild(document.createElement("i"));
        fs.appendChild(demo);
      }
      form.appendChild(fs);
    });
    var note = document.createElement("p");
    note.className = "settings-note";
    note.textContent = "Saved in this browser. System follows your device's own setting.";
    form.appendChild(note);
    var offline = document.createElement("p");
    offline.className = "settings-note offline-availability";
    offline.setAttribute("aria-live", "polite");
    offline.textContent = serviceWorker ? "Checking offline availability…" : "Offline support requires HTTPS or localhost.";
    form.appendChild(offline);
    function showOfflineCount(count) {
      offline.textContent = "Available offline: " + count + (count === 1 ? " page." : " pages.");
    }
    function refreshOfflineCount() {
      if (!serviceWorker) return;
      serviceWorker.ready.then(function (registration) {
        var worker = serviceWorker.controller || registration.active;
        if (!worker) return;
        var channel = new MessageChannel();
        channel.port1.onmessage = function (event) { if (event.data && Number.isFinite(event.data.count)) showOfflineCount(event.data.count); };
        worker.postMessage({ type: "offline-count" }, [channel.port2]);
      }).catch(function () { offline.textContent = "Offline availability could not be read."; });
    }
    if (serviceWorker) {
      serviceWorker.addEventListener("message", function (event) {
        if (event.data && event.data.type === "offline-count") showOfflineCount(event.data.count);
      });
      serviceWorker.addEventListener("controllerchange", refreshOfflineCount);
      refreshOfflineCount();
    }
    // Progress backup: Safari may clear a site's saved data after 7 days without a visit, and ticks never leave
    // this browser, so a file carries them to safety or to another device. Only on pages that load js/progress.js.
    var P = window.siteProgress;
    if (P) {
      var fsP = document.createElement("fieldset"),
        lgP = document.createElement("legend"),
        row = document.createElement("p"),
        out = document.createElement("button"),
        inn = document.createElement("button"),
        pick = document.createElement("input"),
        said = document.createElement("p");
      lgP.textContent = "Progress";
      row.className = "settings-links";
      out.type = inn.type = "button";
      out.className = inn.className = "btn";
      out.textContent = "Export progress";
      inn.textContent = "Import progress";
      pick.type = "file";
      pick.accept = "application/json,.json";
      pick.hidden = true;
      said.className = "settings-note";
      said.setAttribute("aria-live", "polite");
      said.textContent = "Ticks, worked-solution states, review days and lab answers, as a file. Import merges a file into this browser.";
      out.addEventListener("click", function () {
        var a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([JSON.stringify(P.exportData(P.local), null, 1)], { type: "application/json" }));
        a.download = "study-progress-" + P.stamp() + ".json";
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
        said.textContent = "Saved " + a.download + ". Keep it somewhere safe.";
      });
      inn.addEventListener("click", function () {
        pick.click();
      });
      pick.addEventListener("change", function () {
        var f = pick.files && pick.files[0];
        pick.value = "";
        if (!f) return;
        f.text().then(function (txt) {
          var n = P.importData(P.local, JSON.parse(txt));
          said.textContent = n ? "Merged " + n + " saved entries. Reloading…" : "Nothing new in that file.";
          if (n) setTimeout(function () { location.reload(); }, 900);
        }).catch(function () {
          said.textContent = "That file is not a progress file from this site.";
        });
      });
      row.appendChild(out);
      row.appendChild(inn);
      fsP.appendChild(lgP);
      fsP.appendChild(row);
      fsP.appendChild(said);
      fsP.appendChild(pick);
      form.appendChild(fsP);
    }
    // How to use and the Version log, linked from the folder this script was loaded from.
    var base = (document.currentScript || {}).src || (document.querySelector('script[src$="settings.js"]') || {}).src;
    if (base) {
      var links = document.createElement("p");
      links.className = "settings-links";
      [["about/how-to-use.html", "How to use"], ["about/changes-2026-12.html", "What changed"], ["about/version-log.html", "Version log"]].forEach(function (l) {
        var a = document.createElement("a");
        a.className = "btn";
        a.href = new URL("../" + l[0], base).href;
        a.textContent = l[1];
        links.appendChild(a);
      });
      form.appendChild(links);
    }
    close.className = "btn primary";
    close.value = "close";
    close.textContent = "Done";
    form.appendChild(close);
    dlg.appendChild(form);
    // A click on the backdrop closes it, like Escape does.
    dlg.addEventListener("click", function (e) {
      if (e.target === dlg) dlg.close();
    });
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", refresh);
    window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", refresh);
    dlg.refresh = function () { refresh(); refreshOfflineCount(); };
    document.body.appendChild(dlg);
    return dlg;
  }
  function button(dlg) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "settings-btn";
    b.setAttribute("aria-label", "Settings");
    b.dataset.tip = "Theme, motion, text size and progress backup";
    b.appendChild(gear());
    b.addEventListener("click", function () {
      if (dlg.showModal) dlg.showModal();
      dlg.refresh();
    });
    return b;
  }
  document.addEventListener("DOMContentLoaded", function () {
    if (!window.HTMLDialogElement) return;
    var dlg = build(),
      home = document.querySelector("nav.toc a.home"),
      sems = document.querySelector("header .semesters");
    if (home) {
      // Guides and labs: the button sits beside "All semesters".
      var row = document.createElement("div");
      row.className = "home-row";
      home.parentNode.insertBefore(row, home);
      row.appendChild(home);
      row.appendChild(button(dlg));
    } else if (sems) {
      var tools = sems.closest(".field-tools");
      if (!tools) {
        tools = document.createElement("div");
        tools.className = "field-tools";
        sems.parentNode.insertBefore(tools, sems);
        tools.appendChild(sems);
      }
      tools.appendChild(button(dlg));
    }
  });
})();
