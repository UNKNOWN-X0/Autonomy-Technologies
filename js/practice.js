/* Practice pages (docs/PRACTICE-STANDARD.md). Builds the typed-answer box of each Level 1 question from its
   <div class="answer-check" data-answer="…" hidden>: the field, a Check button and a result line. Optional attributes:
   data-form ("polar" or "cartesian"), data-mod (a period such as 2pi), data-tol and data-kind ("bool" or "set"). The comparison is in
   js/answer-check.js. Worked it and Redo, and the study day they log, come from js/guide.js. Without script the box
   stays hidden and the hints and answer below the question still work. The two hints of a question become a row of two
   buttons; each opens a panel under the row, full width. Without script they stay as two closed details. */
(function () {
  var A = window.answerCheck;
  if (!A) return;
  document.querySelectorAll(".answer-check[data-answer]").forEach(function (box, n) {
    var id = "answer-" + n,
      form = document.createElement("form"),
      label = document.createElement("label"),
      input = document.createElement("input"),
      button = document.createElement("button"),
      result = document.createElement("p");
    form.className = "answer-form";
    form.noValidate = true;
    label.htmlFor = id;
    label.textContent = "Your answer";
    input.type = "text";
    input.id = id;
    input.autocomplete = "off";
    input.spellcheck = false;
    input.setAttribute("autocapitalize", "off");
    input.setAttribute("autocorrect", "off");
    input.setAttribute("aria-describedby", id + "-result");
    button.type = "submit";
    button.className = "btn";
    button.textContent = "Check";
    result.className = "answer-result";
    result.id = id + "-result";
    result.setAttribute("role", "status");
    form.append(label, input, button);
    box.append(form, result);
    box.hidden = false;
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var r = A.check(input.value, box.dataset.answer, { form: box.dataset.form, mod: box.dataset.mod, tol: box.dataset.tol, kind: box.dataset.kind });
      result.textContent = r.message;
      result.dataset.state = r.ok ? "correct" : r.status === "wrong" ? "wrong" : "retry";
      input.setAttribute("aria-invalid", String(!r.ok && r.status === "wrong"));
    });
    input.addEventListener("input", function () {
      result.textContent = "";
      delete result.dataset.state;
      input.removeAttribute("aria-invalid");
    });
  });

  var made = 0;
  document.querySelectorAll("details.hint").forEach(function (first) {
    if (!first.parentNode) return; // already moved into an earlier pair
    var prev = first.previousElementSibling;
    if (prev && prev.classList.contains("hint")) return; // not the first of its pair
    var set = [first], next = first.nextElementSibling;
    while (next && next.matches("details.hint")) {
      set.push(next);
      next = next.nextElementSibling;
    }
    var box = document.createElement("div"),
      row = document.createElement("div");
    box.className = "hint-box";
    row.className = "hint-row";
    row.setAttribute("role", "group");
    row.setAttribute("aria-label", "Hints");
    box.appendChild(row);
    var panels = set.map(function (d) {
      var id = "hint-" + ++made,
        button = document.createElement("button"),
        panel = document.createElement("div"),
        summary = d.querySelector("summary");
      button.type = "button";
      button.className = "hint-toggle";
      button.textContent = summary ? summary.textContent.trim() : "Hint";
      button.setAttribute("aria-expanded", "false");
      button.setAttribute("aria-controls", id);
      panel.className = "hint-panel";
      panel.id = id;
      panel.hidden = true;
      Array.prototype.slice.call(d.childNodes).forEach(function (node) {
        if (node !== summary) panel.appendChild(node);
      });
      button.addEventListener("click", function () {
        var open = button.getAttribute("aria-expanded") !== "true";
        button.setAttribute("aria-expanded", String(open));
        panel.hidden = !open;
      });
      row.appendChild(button);
      return panel;
    });
    panels.forEach(function (panel) {
      box.appendChild(panel);
    });
    first.parentNode.insertBefore(box, first);
    set.forEach(function (d) {
      d.remove();
    });
  });
})();
