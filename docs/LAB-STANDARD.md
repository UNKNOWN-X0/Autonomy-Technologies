# Lab standard

What "done" means for a chapter lab: a page of predict-then-reveal experiments beside the chapter's guide. Shared rules (head, hub, markup, readability, visuals, acceptance) are in [CORE-STANDARD.md](CORE-STANDARD.md), the guide's in [GUIDE-STANDARD.md](GUIDE-STANDARD.md), the visual system in [DESIGN.md](../DESIGN.md). Start at the [index](STANDARD-INDEX.md).

**Reference lab:** [EEI Chapter 1, Electrostatic Fields](../eei/ch1-electrostatic-fields-lab.html); its design brief is `.impeccable/surfaces/eei-ch1-lab.md`. **Check:** `tools/page-check.sh <subject>/ch<N>-<topic>-lab.html`, then the lab player (LAB-Q2).

**Sections:** [Principles](#principles) · [Files and page](#files-and-page) · [Experiments](#experiments) · [Challenges](#challenges) · [Generated](#generated-challenges) · [Stage](#stage-and-interaction) · [Layout and motion](#layout-and-motion) · [Tests](#tests) · [Acceptance](#acceptance) · [Updating](#updating-a-lab)

## Principles

Generation: the student commits to a prediction before anything moves. Calibration: every prediction carries a confidence (sure, think so, guessing), and "sure but wrong" answers are collected as the ideas to revisit first. Show the mechanism: the reveal animates what causes the result, not only the number. One idea per challenge: each isolates one likely misconception. Explore any time: each challenge card has **Explore freely**, which opens the sandbox at once, and **Back to challenge N** returns; finishing all challenges still ticks the skill.

## Files and page

| ID | Rule | Level | Check | Status | Good | Bad |
|---|---|---|---|---|---|---|
| LAB-F1 | Files: `<subject>/ch<N>-<topic>-lab.html` beside its guide; `js/<subject>/ch<N>-physics.js` (formulas, no DOM) and `js/<subject>/ch<N>-lab.js` (the experiments); `tests/<subject>-ch<N>-physics.test.js`. The shared engine `js/lab.js` and `css/lab.css` are extended, never copied into a chapter | error | `check-guide.py` (engine files); review (copies) | now | one engine | `lab-copy.js` |
| LAB-F2 | `<body class="s-<subject>-<n> lab" data-key="<guide key>" data-guide="<guide file>" data-skills="<guide checklist count>">`: sharing the key lands lab progress in the guide's store | error | `check-guide.py` | now | the guide's key | a new key |
| LAB-F3 | Scripts in order: `../js/progress.js` (right after `../js/settings.js`), the physics module, `../js/lab.js`, the lab script, `../js/tooltip.js` | error | `check-guide.py` | now | that order | `lab.js` before the physics module |
| LAB-F4 | Blocks in order: standfirst; "How the lab works" (`#how`); one section per experiment; "Your results" (`#lab-results`); the source note for the lab's own [profile](SOURCE-PROFILES.md) ([CORE-H10](CORE-STANDARD.md#files-and-hub-h)); a `<noscript>` note linking the guide. The shell, header sign and Guide, Lab switch are the guide's with Lab current; the rail lists How the lab works, an "Experiments" group, Your results; the header line reads "x of N guide skills · y of M lab experiments" | error | `check-guide.py` | now | `#lab-results` present | no results block |
| LAB-F5 | The guide's hub entry has `data-lab` equal to the experiment count and a `data-total` that adds the guide's checklist and `data-lab` ([GUIDE-S3](GUIDE-STANDARD.md#files)). The lab's own text follows [CORE-M1](CORE-STANDARD.md#markup-and-signs-m): a script that writes a quotient into HTML builds `span.frac`; text set with `textContent` keeps "/" | error | `check-guide.py` | now | `data-lab` 5 | `data-lab` not raised |
| LAB-F6 | "How the lab works" names the first thing to do: the first control to press is labelled "Step 1: tap …" and is visible above the stage at 390 px without scrolling | review | reviewer on the 390 px screenshot | review | "Step 1: tap an option" | controls hidden until the end |

## Experiments

| ID | Rule | Level | Check | Status | Good | Bad |
|---|---|---|---|---|---|---|
| LAB-E1 | 4 to 7 experiments per chapter, in the chapter's order. An experiment shows something that moves or changes; pure definitions and static facts stay in the guide | warning | `check-guide.py` counts | now | 5 experiments | 9 experiments |
| LAB-E2 | Title: the section numbers, the topic, then what it shows ("1.10 Gauss's law: a charged cylinder"); the rail and results use the short form ("1.10 Gauss's law") | review | reviewer | review | — | — |
| LAB-E3 | Markup: `<section class="experiment" id="exp-<name>" data-experiment="<name>">` with an `h2`, an intro paragraph, an optional analogy card and a `.bench` holding `.stage`, `.side > .challenge` and `.side > form.controls` | error | `check-guide.py` | now | all parts | no `.controls` |
| LAB-E4 | The intro starts "You need: §…" with the guide sections the experiment rests on, as links, then one sentence of goal ("You will see why …"). The first challenge can be answered from the intro alone | warning | `check-guide.py`: line and links present; first-challenge test by reviewer | now | "You need: §1.3, §1.4." | an intro that assumes §1.9 |
| LAB-E5 | The engine id is `Lab.experiment({ id, title, card, lock, setup, sandbox, challenges, generate })`. The `id` becomes the hub skill `lab-<id>` and never changes once published | error | `tests/lab-challenges.test.js` (duplicates); review (renames) | now | `id: "gauss"` | `gauss` renamed |
| LAB-E6 | An experiment counts on the hub (`lab-<id>` in `<prefix>-checks`) as soon as its last fixed challenge is answered, with or without the sandbox; a reload, **Explore freely** or **New challenge** never loses the tick. Generated challenges never save or change a tick. The logic lives in `js/progress.js` with tests in `tests/progress.test.js` | error | `tests/progress.test.js`, lab player | now | — | — |
| LAB-E7 | An analogy card, `details.analogy`, is optional: a picture, a two-column mapping table, then "Holds:" and "Breaks:" lines. It is left out where no analogy has a "Breaks:" line a reviewer accepts | review | reviewer | review | series capacitors: none | an analogy with no "Breaks:" |

## Challenges

| ID | Rule | Level | Check | Status | Good | Bad |
|---|---|---|---|---|---|---|
| LAB-C1 | Each challenge has `id` (stable), `short`, `ref` (guide section), `prompt`, `options` (2 to 4 `[key, label]` pairs), `answer` (exactly one option), `stage()`, optional `preview(choice)`, `reveal()` returning a promise, and `why` (HTML) | error | `tests/lab-challenges.test.js` | now | one correct option | two options with the same key |
| LAB-C8 | Exactly 4 fixed challenges per experiment | error | `check-guide.py`; it runs the lab's scripts through `tools/lab-load.cjs` (needs Node) | now | 4 challenges | 3 challenges |
| LAB-C2 | The prompt is one concrete situation with numbers and one question, and names what is held fixed (battery connected or disconnected, no surface charge) | review | reviewer | review | "9 V battery, still connected" | "what happens?" |
| LAB-C3 | Options are short, mutually exclusive, each a plausible belief. The correct option's position varies across challenges by hand ordering, with keys unchanged | review | `lab-challenges.test.js` reports how often option 1 is right | review | answer in positions 2, 1, 3, 2 | always option 1 |
| LAB-C4 | The experiment's `setup(c)` calls `c.stage()`; the engine does not. The engine logs a console error when a challenge has no `stage()` or `setup` skips it | error | engine guard tests | now | — | — |
| LAB-C5 | `preview` shows the guess on the stage before the reveal (ghost marker, dashed direction, label on a gauge) and it stays next to the result | review | reviewer | review | dashed guess arrow | no mark of the guess |
| LAB-C6 | `why` is 2 or 3 sentences: the rule, the numbers that come out, the misconception it corrects. After each reveal the card also asks one "Which rule explains this?" with 2 to 4 named rules from the guide's cards ([CORE-A1](CORE-STANDARD.md#readability-a)), and links that card | error | `lab-challenges.test.js` for the question's data | step 2 | "Which rule explains this? Gauss's law / …" | a verdict with no rule named |
| LAB-C7 | Order: the most common misconception first, a combining one last | review | reviewer | review | — | — |

## Generated challenges

`generate()` returns a fresh challenge in the same shape, offered as **New challenge** once the fixed ones are done. Add it where the question is a calculation or classification that random values can vary; leave it out where the fixed questions are about one idea or one picture (timing limits, Gauss surfaces, numerical stability).

| ID | Rule | Level | Check | Status | Good | Bad |
|---|---|---|---|---|---|---|
| LAB-G1 | Built with the lab's own factory (`challenge()`, `spec()`, `standard()`), `id` starting `gen-`; the answer is computed from the physics module, never typed; the `why` uses the generated numbers | error | `tests/lab-generators.test.js` (300 per experiment: one correct, distinct options) | now | computed answer | typed answer |
| LAB-G2 | Options: the right one plus up to two distinct wrong ones, shuffled; each wrong one is a real slip (bits in the wrong order, averaging instead of the update rule, a dropped carry). A wrong option is never also correct; where an answer has several forms (a K-map cover) wrong options come from a different function | error | `lab-generators.test.js` | now | wrong option = dropped carry | a second form of the right answer |
| LAB-G3 | Values that collide or trivialise the question are redrawn: palindromic bit patterns, equal capacitors, `−0`, an exponent field of exactly 127, g² = x. `stage()` sets every field the drawing reads, so the drawing matches the prompt. Prompts are plain with their numbers; superscripts are Unicode (2⁻²³); long bit strings stay on the stage | error | `lab-generators.test.js` | now | — | — |

## Stage and interaction

| ID | Rule | Level | Check | Status | Good | Bad |
|---|---|---|---|---|---|---|
| LAB-I1 | Drawing: a canvas for fields, plots and heatmaps; an SVG overlay only for focusable handles. Redraw on change through one `requestAnimationFrame` queue, never a loop. Colours come from CSS tokens at draw time: `--fau-mark` (blue), `--course`, `--ink`, `--muted`, `--line`, `--paper` | review | reviewer; lab player in both themes | review | token colour | hard-coded `#00f` |
| LAB-I2 | Dragging: `.stage` listens for pointer events and picks the nearest object within about 30 px, so a drag survives redraws in Safari | error | lab player in WebKit | now | drag keeps going across redraws | drag drops at a redraw |
| LAB-I7 | Every draggable object also moves with the arrow keys (Shift for bigger steps) and keeps focus while it moves | review | reviewer | review | arrow keys move it | mouse only |
| LAB-I3 | Readouts carry units with SI prefixes through `fmt()` in tabular figures; where a comparison is the point they show factors ("×2", "×½", "unchanged") | review | reviewer | review | "×2" | raw floats |
| LAB-I4 | `sandbox()` clears every challenge-only field; Replay re-renders the first challenge from a clean state | error | lab player | now | — | — |
| LAB-I5 | "Or try your own": where presets limit what can be tried, a `fieldset.own` with typed inputs (`data-own`) checked as you type, one `[data-own-msg]` line saying what is wrong and how to fix it. Rules go through `js/expr.js` (no `eval`). Results update as you type; a button exists only for a step taken on purpose. Bit fields carry `data-bitcells` (cells toggle one bit, a gap every four, counted from the binary point); `data-bitcells="<control>=<value>"` shows them only while that control holds that value. Boolean rules use `Expr.bool(text, "CWR")`. Dropdowns built after load call `Lab.enhance(select)`. Clickable stage cells mirror a typed field and the stage gets the `clicks` class | review | reviewer; `tests/expr.test.js` | review | typed rule, live result | an "Evaluate" button for an instant sum |
| LAB-I6 | Where a setup takes effort (the EEI charge layout), Save and Restore keep it in `localStorage` under `<prefix>-layout`, read in `try`/`catch`, malformed data ignored. Tooltips (`data-tip`) only repeat what is visible | review | reviewer | review | — | — |

## Layout and motion

| ID | Rule | Level | Check | Status | Good | Bad |
|---|---|---|---|---|---|---|
| LAB-L1 | Nothing is pinned: no sticky stage. Under 640 px the card, stage and controls stack in that order and the stage scrolls into view on Reveal. No page scrolls sideways at 390, 1288 or 1440 px | error | lab player; probe | now | stack order card, stage, controls | sticky stage over the buttons |
| LAB-L5 | Wider than 640 px the card sits beside the stage at equal height before and after the reveal: the question block and verdict share one grid cell sized to the longest wording; stage minimum about 336 px, 448 px with gauges or plots | review | probe screenshots | review | no jump at the reveal | card grows by 60 px |
| LAB-L2 | The compact card: options as a list, the confidence switch and Reveal on one row; after the reveal "You said … (confidence). Answer …" and the explanation replace the question block. Sandbox controls are hidden during a challenge and appear under the stage in columns after the challenges or **Explore freely** | review | reviewer | review | — | — |
| LAB-L3 | Control boxes share one style: 2 px ink border, 40 px tall, 15em wide at most, in a label column on wide screens. `js/lab.js` replaces every `.controls select` with its own listbox dropdown (arrows, Home, End, Enter, Escape, type to jump); the native select stays hidden and keeps `value` and `change`. CSS naming `> select` also names `> .cselect`. The one box style is the shared block at the end of `css/lab.css`; delete old box styles instead of overriding | review | reviewer | review | — | — |
| LAB-M1 | Every reveal ends in a verdict with the stage on screen | error | lab player | now | — | — |
| LAB-M3 | The reveal animates from the starting state to the result in 1.2 to 2 s with the system ease-out and leaves the guess on screen. Supporting motion stays small (charge flowing while Q changes, a verdict fading in) | review | reviewer | review | 1.6 s | 4 s |
| LAB-M2 | Under reduced motion the reveal jumps to the final state with every value, trail and marker drawn, and the guess still visible. Animated lab stages follow [CORE-V4 and V5](CORE-STANDARD.md#visuals-v) | error | lab player reduced-motion pass | now | — | — |

## Tests

| ID | Rule | Level | Check | Status | Good | Bad |
|---|---|---|---|---|---|---|
| LAB-T1 | The physics module is plain, loaded by browser and node (`module.exports` or a global), no DOM. It uses the notes' or book's conventions and the guide's constants | review | reviewer | review | — | — |
| LAB-T2 | The tests cover every challenge's numbers and at least one worked or practice answer of the guide per experiment, each named after its source ("practice 24", "lab challenge two-paths"). Line integrals and sums that should agree are computed numerically and the agreement is tested | error | `node --test tests/*.test.js` | now | — | — |

## Acceptance

Run [CORE-Q1 to Q8](CORE-STANDARD.md#acceptance-q). A lab adds:

| ID | Rule | Level | Check | Status | Good | Bad |
|---|---|---|---|---|---|---|
| LAB-Q1 | `node --test tests/*.test.js` passes, including `lab-challenges.test.js` and `lab-generators.test.js` | error | `scripts/verify.sh` | now | — | — |
| LAB-Q2 | The lab player passes: from the workspace `BrowserTests`, `npm run labs` (about 40 minutes; one lab: `npx playwright test --project labs-chromium --grep <lab file>`). It plays every fixed challenge at 1280 px in Chromium and WebKit, replays, goes through **Explore freely** and back, presses **New challenge** and **Another challenge**, plays the first challenge at 390 px and again with reduced motion, and logs no console or page errors and no sideways scroll. Not part of `verify.sh`; run it when a lab changes | error | `npm run labs` | now | — | — |
| LAB-Q3 | By hand: drag with the mouse and by touch, use the arrow keys and every control of each changed sandbox, and read a few generated prompts and explanations for sense | review | reviewer | review | — | — |

## Updating a lab

- **New challenge:** give it a new `id`; students who finished the experiment see it once and keep their tick. Keep 4 per experiment by retiring one.
- **New experiment:** add its section, contents entry and guide link, and raise `data-lab` and `data-total` in the same change.
- **Renamed experiment:** change titles freely, never the `id`.
- **2026-11-04 (owner):** the sandbox opens any time through **Explore freely**. **2026-11-05:** generated challenges exist wherever random values vary a calculation or classification.
