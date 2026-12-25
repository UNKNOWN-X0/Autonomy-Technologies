/* Practice pages (docs/PRACTICE-STANDARD.md). Builds the typed-answer box of each Level 1 question from its
   <div class="answer-check" data-answer="…" hidden>: the field, a Check button and a result line. Optional attributes:
   data-form ("polar" or "cartesian"), data-mod (a period such as 2pi) and data-tol. The comparison is in
   js/answer-check.js. Worked it and Redo, and the study day they log, come from js/guide.js. Without script the box
   stays hidden and the hints and answer below the question still work. */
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
    form.append(label, input, button, result);
    box.appendChild(form);
    box.hidden = false;
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var r = A.check(input.value, box.dataset.answer, { form: box.dataset.form, mod: box.dataset.mod, tol: box.dataset.tol });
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
})();
