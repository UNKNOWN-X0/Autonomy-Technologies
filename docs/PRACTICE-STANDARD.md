# Practice standard

What "done" means for a practice page: a page of graded questions beside a chapter's guide and lab, in three levels, with hints, answers and worked solutions folded away, and typed answers marked automatically at Level 1. Shared rules are in [CORE-STANDARD.md](CORE-STANDARD.md); how things are written is in [MARKUP-STANDARD.md](MARKUP-STANDARD.md); start at the [index](STANDARD-INDEX.md).

**Reference page:** [Mathematics Chapter 4, Complex Numbers Practice](../maths/ch4-complex-numbers-practice.html). **Check:** `tools/page-check.sh <subject>/ch<N>-<topic>-practice.html`. The page frame is the one the worked-solutions pages had ([WORKED-S1 to S5](EXERCISE-SOLUTIONS-STANDARD.md#solutions)); this file reuses those rules by reference and adds the levels, the answer box and the source rule.

**Sections:** [Files and page](#files-and-page) · [Levels](#levels) · [Case studies](#case-studies) · [Question parts](#question-parts) · [Answer box](#answer-box) · [Progress](#progress) · [Source rule](#source-rule) · [Acceptance](#acceptance)

## Files and page

| ID | Rule | Level | Check | Status | Good | Bad |
|---|---|---|---|---|---|---|
| PRACTICE-F1 | The file is `<subject>/ch<N>-<topic>-practice.html` beside its guide, with the guide's `<topic>`. The `.tex` and `.pdf` are generated beside it ([CORE-H1](CORE-STANDARD.md#files-and-hub-h)); the PDF carries the questions first and every answer at the back, and the converter leaves the hints and the answer box out | error | `check-guide.py` (links, stale `.tex`) | now | `maths/ch4-complex-numbers-practice.html` | `maths/ch4-exercises.html` |
| PRACTICE-F2 | `<body class="s-<subject>-<n>" data-key="<guide key>-practice" data-guide="<guide file>" data-source="open">`. The key never changes once published ([CORE-H5](CORE-STANDARD.md#files-and-hub-h)). The practice page keeps its own ticks and study days under that key; it does not share the guide's store, so the guide's skill count and its pruning are untouched | error | `check-guide.py` | now | `maths1-ch4-practice` | the guide's own key |
| PRACTICE-F3 | The head, share card, rail and header are the guide's ([CORE-H2, H3, H8, H9](CORE-STANDARD.md#files-and-hub-h)). The rail's `chapter-switch` reads Guide, Lab (when the chapter has one), Practice, with Practice current; the guide and the lab link to the practice page from the same switch. Scripts load in this order: `../js/guide.js`, `../js/answer-check.js`, `../js/practice.js`, `../js/tooltip.js`, `../js/nav.js` | error | `check-guide.py` | now | the switch on the Chapter 4 pages | a guide with no link to its practice page |
| PRACTICE-F4 | Blocks in order: header sign, standfirst, downloads, "How practice works" (`#how`, a four-step `ol.route` and a closed "How to type an answer" fold), `#level-1`, `#level-2`, `#level-3`, the source note ([CORE-H10](CORE-STANDARD.md#files-and-hub-h)). The rail lists `#how`, a "Levels" group and the three levels | error | `check-guide.py` | now | the Chapter 4 page | levels out of order |
| PRACTICE-F5 | The hub lists the page as a button in the chapter row's `.go`, after Lab: `<a class="btn" href="…-practice.html" data-key="<practice key>" data-total="<questions>" data-tip="…">Practice</a>`. `data-total` is the number of questions on the page. The hub has no `data-added` on it, as for a lab | error | `check-guide.py` | now | `data-total="6"` for six questions | `data-total` not updated after a question was added |
| PRACTICE-F6 | A PDF is built for every practice page. Hints are for the screen and are left out of it ([CORE-P3](CORE-STANDARD.md#print-copy-p) puts every hidden answer in an Answers section, filed under the question's own label) | error | `tools/page-check.sh` | now | "L1.1 · §4.1" under Answers | hints printed as sections |

## Levels

Each level is one `section` with an `h2`, a one-line intro, then its questions as `h3`. Questions are numbered in order within the level.

| ID | Rule | Level | Check | Status | Good | Bad |
|---|---|---|---|---|---|---|
| PRACTICE-L1 | `#level-1`, titled "Level 1: Use the rule". About 8 questions. Each applies one formula or theorem from the guide directly and has a short exact answer, typed into the answer box | error | `check-guide.py` | now | "Compute (2 + 3i)(1 − i)" | a three-step problem |
| PRACTICE-L2 | `#level-2`, titled "Level 2: Work it out". About 5 questions with several steps or a proof, at the difficulty of a self-study sheet, and no hint open. At least 2 are proofs, each marked `data-type="proof"` on its `h3`. No typed-answer box | error | `check-guide.py` | now | "Prove that |zw| = |z||w|" | five one-line computations |
| PRACTICE-L3 | `#level-3`, titled "Level 3: In the field". Exactly 2 case studies per chapter, each a robot or vehicle scenario with plausible numbers and units, built to the rules in [Case studies](#case-studies). Each case study is one `h3` question | error | `check-guide.py`; plausibility by reviewer | now | "A hospital delivery robot on a ring corridor …" | a bare computation with a story pasted on, or three unrelated short scenarios |
| PRACTICE-L4 | A question's label is the level and number, then the guide sections it uses: `L1.3 · §4.3`. Each section is a link into the guide, and the guide has it. A Level 3 label names every section used by its parts, and at least four | error | `check-guide.py` | now | `L3.1 · §4.2, §4.3, §4.4, §4.5, §4.6` | `Question 7` |
| PRACTICE-L5 | The difficulty ramps inside a level, and consecutive questions in a level do not all come from one section | review | reviewer | review | L1.1 §4.1, L1.2 §4.2, L1.3 §4.1 | eight questions from §4.4 in a row |
| PRACTICE-L6 | The counts: Level 1 has 6 to 10 questions, Level 2 has 4 to 6 of which at least 2 are proofs, Level 3 has exactly 2 case studies. A page with fewer is a draft and the checker lists it | warning | `check-guide.py` | now | 8, 5 and 2 questions | 2 questions at Level 1 |

## Case studies

A Level 3 question is a case study: one scenario told once, then lettered parts that lead one to the next, so the student uses several chapter ideas in a single piece of work. The case study is one `h3` (one Worked it and Redo, one count in `data-total`); each part keeps the question frame of [Question parts](#question-parts).

| ID | Rule | Level | Check | Status | Good | Bad |
|---|---|---|---|---|---|---|
| PRACTICE-C1 | The `h3` is `id="p-l3-<n>"` with the same `data-p`, followed by one `p.try-first` that tells the scenario once, with its plan axes and units, and asks for a sketch. The `h3` label lists every section the parts use, at least four | error | `check-guide.py` | now | `L3.1 · §4.2, §4.3, §4.4, §4.5, §4.6` | the scenario repeated in every part |
| PRACTICE-C2 | The scenario is followed by 5 to 7 parts, each a `div.case-part` with `id="p-l3-<n><letter>"` (`p-l3-1a`, `p-l3-1b`, …), lettered in order from (a). A part starts with an `h4` carrying `data-part` with the same id and reading "(a) · §4.3" with a link for each section it uses. Fewer than 5 parts is an error and more than 7 a warning. The part ids never change once published | error | `check-guide.py` | now | `<h4 data-part="p-l3-1a">(a) · §4.3</h4>` | one long question with sub-questions in the same paragraph |
| PRACTICE-C3 | Each part has its own `p.part-prompt`, an optional typed box, "Hint 1: the rule" and "Hint 2: the set-up" (the same rules as [PRACTICE-Q4](#question-parts)), and one closed `details.answers` with `p.final-answer`, `div.worked` whose last step starts "Check:", and `p.misconception` ([PRACTICE-Q5, Q6](#question-parts)). The parts are laid out in that order: prompt, carry-on, box, hints, answer | error | `check-guide.py` | now | a Check step in every part | a part with no worked steps |
| PRACTICE-C4 | Later parts use earlier answers, and a student who missed one can still go on: a part that needs an earlier result has `p.carry-on` reading "If you did not get (b), use …" and gives that value. It names only earlier parts. At least one part in a case study has a carry-on | error | `check-guide.py` | now | "If you did not get (a), use P = 8e^(iπ/3)." | a part that cannot be started without the previous answer |
| PRACTICE-C5 | A part with a short answer has a typed box ([Answer box](#answer-box)); a part whose answer is an explanation or a long expression has none. A number with units is typed without the units, and the prompt says so or names the unit; a rounded answer states its decimal places and sets `data-tol` | error | `check-guide.py`, `tests/answer-check.test.js` | now | "to two decimal places", `data-tol="0.005"` | a box for a part that asks "why" |
| PRACTICE-C6 | After the last part, one `div.what-used` with an `h4` "What you used" and a `ul` with one row per part, "(a) §4.3 …", each naming the sections that part used as links. The rows together name exactly the sections in the `h3` label | error | `check-guide.py` | now | "(c) §4.4 De Moivre's formula …" | a list of sections with no link to parts |
| PRACTICE-C7 | Numbers are plausible and carry units (a robot on an 8 m ring, a 24 V motor, a 20 m mast); every answer, every worked step and every Check is recomputed independently ([PRACTICE-Q7](#question-parts)). The case studies of one chapter use different sections as their lead and do not repeat each other's ideas | review | reviewer | review | one case with polar form and roots, one with a quadratic and an exponential | two cases that are the same chain with new numbers |

## Question parts

The frame is the worked-solutions frame: [WORKED-S1](EXERCISE-SOLUTIONS-STANDARD.md#solutions) (a prompt, then the answer closed, in `details.answers` holding `.worked` with a direct `ol.method-list`), [WORKED-S2](EXERCISE-SOLUTIONS-STANDARD.md#solutions) (the two hint tiers), [WORKED-S3 to S5](EXERCISE-SOLUTIONS-STANDARD.md#solutions) (one move per step, a last step that starts "Check:", equations on their own lines). Parts, in this order:

| ID | Rule | Level | Check | Status | Good | Bad |
|---|---|---|---|---|---|---|
| PRACTICE-Q1 | The `h3` has `id="p-l<level>-<n>"` and the same value in `data-p` ([WORKED-F3](EXERCISE-SOLUTIONS-STANDARD.md#frame-and-files)); both never change once published, because saved states live under them. `js/guide.js` adds the Worked it and Redo buttons after it | error | `check-guide.py` | now | `id="p-l1-3" data-p="p-l1-3"` | a renumbered question |
| PRACTICE-Q2 | A `p.try-first` starting "Try first:" states the problem. It names no section and no method; the label above is the only pointer | error | `check-guide.py` | now | "Try first: Compute …" | "Use the product rule from §4.4 to …" |
| PRACTICE-Q3 | Level 1 only: a `div.answer-check` with `hidden` and `data-answer`, see [the answer box](#answer-box). It sits between the prompt and the hints | error | `check-guide.py` | now | `data-answer="5 + i"` | a box on a proof |
| PRACTICE-Q4 | Two closed `details.hint`, in this order: "Hint 1: the rule" names the rule or theorem and nothing else; "Hint 2: the set-up" gives the set-up (the unknowns, the first step) without the result | error | `check-guide.py` | now | Hint 1: "multiply out, then use i² = −1" | the answer as the first hint |
| PRACTICE-Q5 | One closed `details.answers`. It holds `p.final-answer` ("Answer: …"), then `div.worked` with a direct `ol.method-list` whose last `li` starts "Check:" with an independent check ([WORKED-S4](EXERCISE-SOLUTIONS-STANDARD.md#solutions)); a Level 3 part follows the same rule inside its case study ([PRACTICE-C3](#case-studies)), and every answer ends with the misconception line | error | `check-guide.py` | now | "Check: the moduli multiply" | an answer that ends at the number |
| PRACTICE-Q6 | **Misconception targeted.** Every question names the one slip it is built to catch, in `p.misconception` inside the answer, starting "Misconception targeted:" and naming the slip in at least 6 words. It is a visible note, not a data attribute. Reason: shown after the student has tried, it tells them what the question was testing without hinting at the trap beforehand, and it stays readable to a reviewer, in the PDF's Answers section and in search, where an attribute would be invisible to all three. A reviewer counts how often each slip repeats across the page | error | `check-guide.py` (presence, length); wording by reviewer | now | "Treating i² as +1, which turns the real part into −1" | "Common mistakes" with no named slip |
| PRACTICE-Q7 | The answer is checked, not trusted. Every answer and every figure in the page is recomputed independently of its author ([CORE-Q7](CORE-STANDARD.md#acceptance-q)); each Level 1 `data-answer` is also read by `js/answer-check.js` in `tests/answer-check.test.js`, which fails when a stored answer does not accept itself | error | `node --test tests/*.test.js`; reviewer | now | a second derivation in the PR | the author checking their own numbers |

## Answer box

`js/practice.js` builds a field, a Check button and a result line inside each `div.answer-check`. Without JavaScript the box stays hidden and the hints and the answer still work ([CORE-H8](CORE-STANDARD.md#files-and-hub-h)). `js/answer-check.js` reads what is typed; no typed text is ever run as code.

| ID | Rule | Level | Check | Status | Good | Bad |
|---|---|---|---|---|---|---|
| PRACTICE-A1 | The stored answer is written in the same syntax the student types: `a + bi` with `i` or `j`, fractions `3/4`, `sqrt(2)`, `pi`, `e^(i pi/3)`, a set as `{…}`. Both sides are evaluated in double precision and must agree to 1e-9 (relative above size 1), so an exact form, an equivalent form and a decimal typed to ten digits all pass | error | `tests/answer-check.test.js` | now | `data-answer="sqrt(2) e^(i pi/4)"` | a decimal rounded to three places |
| PRACTICE-A2 | A polar answer `r e^(iφ)` accepts every angle that is the same point (φ and φ + 2π), because the number is compared, not the text. `data-form="polar"` also requires an `e^` or `exp` in what was typed, so `1 + i` is refused for "write in polar form"; `data-form="cartesian"` refuses it. The checker does not test that r > 0; the hint or the answer says so | error | `tests/answer-check.test.js` | now | `2e^(i(pi/3 + 2pi))` for `2e^(i pi/3)` | `data-form` missing on a polar-form question |
| PRACTICE-A3 | A plain angle answer is a real number and is compared as one. `data-mod="2pi"` accepts it up to whole turns; leave it off when the question asks for the principal argument, so that 7π/6 and −5π/6 differ | error | `tests/answer-check.test.js` | now | `data-mod="2pi"` on "an argument of z" | `data-mod` on "the principal argument" |
| PRACTICE-A4 | An answer with several values is a set, in any order, as `{a, b, …}`, as `a, b, …` or joined by "and". `±` stands for both signs. A repeated value does not stand for a missing one, and a wrong number of values says so | error | `tests/answer-check.test.js` | now | `{1, i, -1, -i}` for the 4th roots of 1 | the same root typed twice |
| PRACTICE-A5 | A line the checker cannot read says "I cannot read that" and what is wrong; it is never reported as a wrong answer. The result never shows the stored answer. `data-tol` sets a looser tolerance for a question that says "to 3 decimal places" and states it in the prompt | error | `tests/answer-check.test.js` | now | "I cannot read that: a bracket is not closed." | "Wrong" for a typo |
| PRACTICE-A6 | Marking the box correct does not tick the question. Worked it and Redo are the student's own call ([WORKED-F3](EXERCISE-SOLUTIONS-STANDARD.md#frame-and-files)) | review | reviewer | review | the tick stays with the student | an automatic tick |

## Progress

| ID | Rule | Level | Check | Status | Good | Bad |
|---|---|---|---|---|---|---|
| PRACTICE-P1 | Worked it and Redo are stored by `js/guide.js` under `data-key + "-checks"` as `{<question id>: "worked" or "redo"}`, and each press logs a study day under `data-key + "-log"`, through the rules in `js/progress.js` (`countSolved`, `logDay`). The backup export and import carry them already | error | `tests/progress.test.js`; the probe | now | `{"p-l1-1": "worked"}` | a second store |
| PRACTICE-P2 | The hub reads the same two keys for the chapter row: a badge "Practice: N of M worked" (`solutionProgress`, the Exercise-row badge), and the practice study days join the chapter's own days for the spaced review (`P.review`), so practising a chapter starts and keeps its review. Questions marked Redo do not count as worked | review | reviewer on the hub in the browser | review | badge "Practice: 3 of 6 worked · 1 to redo" | a badge that ignores Redo |
| PRACTICE-P3 | Adding or removing a question changes `data-total` on the hub link in the same change. A published question is never renumbered or removed; a retired one keeps its id, marked in a comment | review | reviewer; `check-guide.py` for the total | now | a new question gets the next id | `p-l1-3` reused for another question |

## Source rule

| ID | Rule | Level | Check | Status | Good | Bad |
|---|---|---|---|---|---|---|
| PRACTICE-S1 | A `maths/` practice page follows the `open` profile ([SOURCE-PROFILES.md](SOURCE-PROFILES.md), OS-1 to OS-6): written from the open books in [OPEN-SOURCES.md](OPEN-SOURCES.md) in the author's own words, with the credit note and the `sources` meta of [OS-1, OS-2](SOURCE-PROFILES.md#profile-open-maths-the-clean-room). The questions are new: their numbers, wording and structure are the author's | error | `check-guide.py` (credit note); reviewer | now | numbers chosen for the page | a book's exercise with the numbers changed |
| PRACTICE-S2 | No question is modelled on a course exercise sheet, tutorial or past exam, and none is taken from the withdrawn worked-solutions pages. The course sheets are never opened as a template while writing | review | reviewer | review | a scenario written for this page | a sheet's task with a new story |
| PRACTICE-S3 | Before publishing, a reviewer other than the author compares the page with the private copy of the withdrawn course material and with the book exercises it drew on, rewrites any overlap in structure, examples or wording, and logs the comparison with reviewer and date in [FACT-CHECK-LOG.md](FACT-CHECK-LOG.md) ([OS-5](SOURCE-PROFILES.md#profile-open-maths-the-clean-room)). The author's own comparison does not count | warning | reviewer | review | a log row "clean-room: …, <date>" | the author's own check |

## Acceptance

Run [CORE-Q1 to Q8](CORE-STANDARD.md#acceptance-q); the page-type steps below add to them.

| ID | Rule | Level | Check | Status | Good | Bad |
|---|---|---|---|---|---|---|
| PRACTICE-Q8 | In the probe screenshots at 390 px, the answer box, its result line, the hints and an open answer fit without sideways scrolling. Every hint, answer and step control is opened once, and the answer box is tried with a right answer, a wrong one and a typo | review | reviewer; `tools/page-check.sh` probe | review | all three results seen | only the right answer tried |
