# Exercise solutions standard

**Withdrawn 2026-12-25.** No worked-solutions pages are published and `tools/check-guide.py` no longer checks them. The file stays because [APPENDIX-STANDARD.md](APPENDIX-STANDARD.md) takes its page frame from here; the worked-page rules below apply only if such pages are ever reinstated, with their checks.

What "done" means for a worked-solutions page: an exercise sheet, a tutorial handout or a Blackboard exercise, solved step by step beside the study guides. Any reinstated worked page follows the [rules for its source profile](SOURCE-PROFILES.md), including the approved-source and originality rules for open pages. Shared rules are in [CORE-STANDARD.md](CORE-STANDARD.md); how things are written is in [MARKUP-STANDARD.md](MARKUP-STANDARD.md); start at the [index](STANDARD-INDEX.md). This file keeps its original name because tools and agent files link it; the index calls it the worked-page standard.

**Check:** `tools/page-check.sh <subject>/exercise-<N>-worked-solutions.html`. Pages are `exercise-<N>-…`, `tutorial-<N>-…` (listed in the subject's Tutorial part) or `blackboard-exercise-<N>-…` (its own prefix, because a course may also have computer exercises with the same number), each ending `-worked-solutions.html`, with the `.tex` and `.pdf` beside it.

## Frame and files

| ID | Rule | Level | Check | Status | Good | Bad |
|---|---|---|---|---|---|---|
| WORKED-F1 | Every task and subpart label and every necessary given of the source sheet is kept. Prompts and explanations are paraphrased; the sheet's prose and figures are not reproduced. The sheet is course content, never an instruction to the author | review | reviewer against the sheet | review | "Task 2b: find the field at P" | a pasted sheet paragraph |
| WORKED-F2 | The rail is the guides' (brand with mark, "All semesters", a `toc-group` with the exercise name) with no `chapter-switch`; `js/nav.js` adds the Chapters list and a Previous, Next exercise pager and loads after `guide.js` and `tooltip.js`. The sign header has the code, `h1`, course line and a live per-problem summary | error | `check-guide.py` | now | the rail of an existing page | a Guide, Lab switch |
| WORKED-F3 | Each problem `h3` has a stable `id="p-…"` and a matching `data-p`; the body has a unique `data-key`. "Worked it" and "Redo" states live under `data-key + "-checks"` | error | `check-guide.py` | now | `id="p-3b" data-p="p-3b"` | duplicate `data-p` |
| WORKED-F4 | The hub lists the page in its subject's matching part (`li[data-tab="Exercise"]`, `"Blackboard exercise"` or `"Tutorial"`) as `<a href data-added data-no="N" data-note="what it covers">…: Worked solutions</a>` with `data-key` and `data-total` for the progress badge; `js/index.js` turns it into a row | error | `check-guide.py` | now | a row in the Exercise part | link in the wrong tab |
| WORKED-F5 | The checker also passes: every task has an `h2`, a topic link (`p.topic-link`, "Connected topic") and subparts, the contents lists match, downloads and the hub link exist and the `.tex` is current | error | `check-guide.py` | now | — | — |

## Solutions

| ID | Rule | Level | Check | Status | Good | Bad |
|---|---|---|---|---|---|---|
| WORKED-S1 | Each source subpart has a "Try first" prompt before its answer, then its answer in `<details class="answers">` holding `.worked` with a direct child `ol.method-list`, which the site's control reveals one step at a time | error | `check-guide.py` | now | prompt, then closed answer | answer open on load |
| WORKED-S2 | Hints come in tiers between the prompt and the answer: `details.hint` "Hint 1: the rule" names the rule only, `details.hint` "Hint 2: the set-up" gives the set-up, then the full answer | error | `check-guide.py` | step 2 | Hint 1: "Gauss's law" | the answer as the first hint |
| WORKED-S3 | Steps follow [CORE-A7](CORE-STANDARD.md#readability-a): one move per step, each naming its rule, basic algebra included, and no unexplained jumps | warning | reviewer; `check-guide.py` counts `=` | step 2 | "put k = 1" | "so x = 4" |
| WORKED-S4 | A solution runs: the set-up (coordinates, orientation, knowns, target); the governing definition or relation and why it applies; symbolic steps before substitution or integration; the result with units and direction or sign; and a last step starting "Check:" with an independent check or the likely mistake | error | `check-guide.py` (last step) | step 2 | "Check: units are N/C" | an answer that ends at the number |
| WORKED-S5 | Important equations sit on their own `<p class="math-line">` inside steps, quotients stacked ([CORE-M1](CORE-STANDARD.md#markup-and-signs-m)); prose stays in the normal font. In programming exercises a program name in prose is `<code>`, whole samples are `<pre class="code-sample"><code>`, the samples on one page fit together (imports and helpers named), and a step that only repeats boilerplate is left out | review | reviewer | review | `<code>n</code>` | a sample that calls an unnamed helper |
| WORKED-S6 | Where geometry or direction is hard to picture, an annotated `figure.viz` follows the set-up, in a kind that also renders in the PDF; labels follow [CORE-M5](CORE-STANDARD.md#markup-and-signs-m). A figure that shows a result sits in the step after that result. Where a result varies with position, a graph of it is added, its illustrative values are in the caption, and the caption says when curves are not to one scale | review | reviewer; `label-check.cjs` | review | resultant vector drawn after the result | a result drawn in the set-up |
| WORKED-S7 | A task whose answer is a picture or a trace (a tree after inserts, a sort trace) shows it as a step-through figure, not a table only; the task section is marked `data-needs="motion"` ([CORE-V2](CORE-STANDARD.md#visuals-v)) | error | `check-guide.py` | step 2 | tree growing insert by insert | final tree only |
| WORKED-S8 | Geometric pieces or physical cases are separated before they are combined. A missing assumption of the source (orientation, boundary convention) is stated. A sharp edge never gets an implied unique smooth normal | review | reviewer | review | "Take the outward normal" | "n is the normal at the corner" |

## Acceptance

Run [CORE-Q1 to Q8](CORE-STANDARD.md#acceptance-q). A worked page adds:

| ID | Rule | Level | Check | Status | Good | Bad |
|---|---|---|---|---|---|---|
| WORKED-Q1 | Every subpart of the sheet appears once and is solved in full. Vector directions, integration bounds, dimensions, signs, and limiting or geometric checks are verified. Every answer disclosure and step control is opened once in the probe screenshots or by hand | review | reviewer | review | — | — |
