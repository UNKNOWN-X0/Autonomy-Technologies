# Study guide standard

What "done" means for a study guide: one chapter of one subject, written from its source, as a web page with a generated PDF. Shared rules (files, head, hub, markup, readability, visuals, acceptance) are in [CORE-STANDARD.md](CORE-STANDARD.md); source and slips rules by profile are in [SOURCE-PROFILES.md](SOURCE-PROFILES.md); this file holds what only a guide has. Start at the [index](STANDARD-INDEX.md).

**Reference guide:** [EEI Chapter 1, Electrostatic Fields](../eei/ch1-electrostatic-fields.html). Copy its structure and markup, not its physics. **Check:** `tools/page-check.sh <subject>/ch<N>-<topic>.html`.

**Sections:** [Principles](#principles) · [Files](#files) · [Page structure](#page-structure) · [Topic sections](#topic-sections) · [Practice](#practice-and-testing) · [Acceptance](#acceptance) · [Updating](#updating-a-guide)

## Principles

Each rule below serves one study principle from the ultimate-study skill: retrieve, don't reread (questions before explanation, a recall check ending every section); space it out (the plan returns on day 1, 3, 7, 14, and ticks count only on a later day); mix it up (shuffled practice); calibrate (every answer names the section to revisit); chunk and solve cold (derivations listed for rebuilding on blank paper, worked steps that say why); desirable difficulty (exam problems chain sections, hints reveal one step at a time).

## Files

| ID | Rule | Level | Check | Status | Good | Bad |
|---|---|---|---|---|---|---|
| GUIDE-S1 | The page is `<subject>/ch<N>-<topic>.html` (`<N>` may end in one lowercase letter, such as `12a`), with the `.pdf` and `.tex` beside it with the same stem | error | `check-guide.py` | now | `eei/ch1-electrostatic-fields.html` | `eei/chapter1.html` |
| GUIDE-S2 | It loads `../css/system.css`, `../css/guide.css`, `../js/progress.js` right after `../js/settings.js`, then `../js/guide.js` and `../js/tooltip.js`. There is no per-chapter stylesheet; chapter-specific CSS goes into `css/guide.css` only if every guide can use it. A `data-tip` is short and never the only place a fact lives | error | `check-guide.py` | now | shared assets only | `css/ch1.css` |
| GUIDE-S3 | The hub entry is one `<li class="chapter">` with `data-key` equal to the guide's key, `data-total` equal to its checklist items plus its lab experiments, `data-lab` equal to the experiment count, a link to the guide and to the lab, and `data-added` ([CORE-H6](CORE-STANDARD.md#files-and-hub-h)) | error | `check-guide.py` | now | `data-total` 18 + 5 = 23 | `data-total` not updated after a new lab experiment |

## Page structure

The blocks come in this order; ids are fixed because the rail, the checker and the PDF converter rely on them.

| Order | Block | Id | Required content |
|---|---|---|---|
| 1 | Sign header | — | subject code, chapter title as `h1`, course line `Subject · Module <number> · Chapter <N>`, empty review meta line |
| 2 | Standfirst, 20-minute path, downloads | — | one or two sentences on what the chapter builds; `p.path20` ([CORE-A12](CORE-STANDARD.md#readability-a)); links to the PDF and the `.tex` |
| 3 | Start from memory | `cold-start` | at least 4 prompts answered before reading, each with a short hidden answer in a `details.answers` |
| 4 | How to use this guide | `plan` | the dated plan: day 0, 1, 3, 7, 14 and the day before the exam, each step naming parts of this guide; plus the "when stuck" rule |
| 5 | How the chapter fits together | `route` | a concept map (`div.cmap[data-cmap]`, `../js/concept-map.js`): each `li.cm-node` has `data-id`, `data-deps`, `data-sec`, a title with its section and a `.cm-why` line "Rests on: …"; then a table matching question types to the tool that answers them. A formula appears in the map only if its section has taught it ([CORE-A4](CORE-STANDARD.md#readability-a)) |
| 6 | Topic sections | `sec-<N><M>` | one per numbered section of the source, in its order (`sec-11` for 1.1, `sec-110` for 1.10) |
| 7 | Formula map and units | `formula-map` | every core relation with its SI unit, then a "Check every answer" box covering units, signs and limiting cases |
| 8 | Derive it cold | `derivations` | the chapter's derivations, each ending with a `sec-ref` to where it is worked |
| 9 | Explain it | `explain` | at least 6 "why" questions with hidden model answers |
| 10 | Mixed practice | `practice` | see [Practice](#practice-and-testing) |
| 11 | Exam-style problems | `exam` | at least 2 multi-part problems, each with a hidden worked answer |
| 12 | Slips in the notes | `slips` | profile `notes` only, only when verified slips exist ([SRC-N4](SOURCE-PROFILES.md#profile-notes-apdr-eei-matlab)) |
| 13 | Self-check | `checklist` | see [Practice](#practice-and-testing) |
| 14 | Source note | — | the note for the guide's own profile ([CORE-H10](CORE-STANDARD.md#files-and-hub-h)); the lab carries the note for its own profile |

| ID | Rule | Level | Check | Status | Good | Bad |
|---|---|---|---|---|---|---|
| GUIDE-S4 | Blocks 3 to 13 appear in the order above, and ids `cold-start`, `plan`, `route`, `formula-map`, `derivations`, `explain`, `practice`, `exam`, `checklist` exist | error | `check-guide.py` (order, ids) | now | `plan` before the topic sections | exam before practice |
| GUIDE-S5 | The rail's `nav.toc` lists blocks 4 and 6 to 13 in that order, in the desktop list and in the mobile `details.mobile-toc`; the rail folds like the other chapters and has the Guide, Lab switch when a lab exists | error | `check-guide.py` | now | two identical lists | `plan` missing from the mobile list |

## Topic sections

| ID | Rule | Level | Check | Status | Good | Bad |
|---|---|---|---|---|---|---|
| GUIDE-T1 | The `h2` starts with the source's number and title | error | `check-guide.py` | now | `1.9 Voltage` | `Voltage` |
| GUIDE-T2 | Parts follow in this order: `h2`; `p.why` (one or two sentences linking to the previous section); `p.plain` ([CORE-A6](CORE-STANDARD.md#readability-a), before any symbol); cards; explanation; worked example; traps; `div.recall` | error | `check-guide.py`; the order of `p.why`, `p.plain`, cards, worked example and traps; the explanation is not judged | now | `p.plain` before the first card | cards before plain words |
| GUIDE-T3 | New terms are bold in the plain-words paragraph, in words only, so the cards put symbols on ideas the student holds | review | reviewer | review | **voltage**, the push per unit charge | a symbol in the plain words |
| GUIDE-T4 | A section with exercisable content has at least one card (`div.eq` or a table of relations), and every card holds a `.formula` | error | `check-guide.py` | now | a card with a `.formula` | a card holding only prose |
| GUIDE-T11 | A card that introduces notation starts its note with `span.say` "Read it as: …" saying the formula aloud, then "In words: …" saying what each part does | warning | `check-guide.py`; it judges cards that have a `span.say`, and cards with no note | now | "Read it as: the image of f is …" | a card with no note |
| GUIDE-T5 | Mapping topics (sets, injective and surjective, inverses, composition) put `div.arrows` right after the cards, one `figure.amap` for a case that has the property and one that just fails it, each caption naming what to look at. Every other picture topic follows [CORE-V1](CORE-STANDARD.md#visuals-v): sets as Venn, intervals on a number line, bits as labelled cells, angles on the unit circle, fields as field lines, hierarchies as a ladder | review | reviewer; `data-needs` marks | review | amap pair | a mapping topic with no arrows |
| GUIDE-T6 | A section with calculations has at least one worked example: numbered steps, numbers carried with units, and a last step that starts "Check:" with a sanity check | error | `check-guide.py`; "calculations" means a full worked step with "=" and arithmetic, a fraction, root, sum or integral, or a card formula with "=" and one of the last four; "Check by …:" counts | now | "Check: 3 V is under the 12 V supply" | an example ending at the number |
| GUIDE-T7 | Each section has at least 1 `p.method` starting **Trap:**, **Sign check:** or **Memory hook:**, and one **Near miss:** (an example that almost fits the definition or rule and fails, with the reason and the fix) | warning | `check-guide.py` | now | **Near miss:** 0.999… | no near miss |
| GUIDE-T8 | A section's recall check has at least 2 questions about that section only and one hidden answer each | error | `check-guide.py` | now | 3 questions, 3 answers | 1 question |
| GUIDE-T12 | The recall check is the last block of its section, after the lab link | warning | `check-guide.py` | now | recall last | a note after the recall |
| GUIDE-T9 | A section with a lab experiment ends, before its recall check, with `<p class="lab-link">` to that experiment | warning | `check-guide.py`: an experiment with no guide link | now | link to `#exp-gauss` | experiment never linked |
| GUIDE-T10 | Section length, card runs and folded proofs follow [CORE-A9 and CORE-A10](CORE-STANDARD.md#readability-a); the PDF moves a subtopic to the next page whole | warning | `check-guide.py`, reported as CORE-A9 and CORE-A10; the PDF page break is not checked | now | `h3` subtopics under 900 words | one 1,400-word section |

## Practice and testing

| ID | Rule | Level | Check | Status | Good | Bad |
|---|---|---|---|---|---|---|
| GUIDE-P1 | Mixed practice has at least 20 problems and at least one for every topic section with exercisable content. The intro states the number | error | `check-guide.py` (20; intro is a warning) | now | "24 problems" | 14 problems |
| GUIDE-P2 | Interleaved: at most 2 problems in a row from the same section | error | `check-guide.py` | now | sections 3, 1, 4, 3 | 2, 2, 2 |
| GUIDE-P3 | One hidden answer per problem, in order, with the key working, direction or sign where relevant, and a `span.sec-ref` naming the section to revisit. Problems carry no `sec-ref` | error | `check-guide.py` | now | answer with working and `§1.4` | answer "42" |
| GUIDE-P4 | At least 3 of these 5 kinds of problem appear: numeric, sign or direction, "what happens if" scaling, limit or consistency check, short conceptual. Numbers use the constants stated in the practice intro, avoid a worked example's numbers, and are rounded to three significant figures unless the data justify more | review | reviewer | review | 4 kinds | numeric problems only |
| GUIDE-P5 | Worked-solution pages are not published, so the plan and the practice intro link none | review | reviewer | review | no link to a solutions page | a link to an unpublished solutions page |
| GUIDE-P6 | Explain it has at least 6 questions, each with a hidden model answer | error | `check-guide.py` | now | 6 and 6 | 5 questions |
| GUIDE-P9 | Explain-it questions start "Why" or "When"; model answers are 2 or 3 sentences | warning | `check-guide.py` | now | "Why does the field vanish inside?" | "State Gauss's law." |
| GUIDE-P7 | Exam-style problems chain at least two sections named in `span.sec-ref`s, have 3 to 5 parts that build on each other, state a 20-minute budget, and have a worked answer in a `details.answers` with one numbered step per part | error | `check-guide.py` (parts match answers; chaining is a warning) | now | 4 parts, 4 steps, `§1.2 §1.5` | one-part exam problem |
| GUIDE-P8 | Every self-check item is an `li.check` with a short, unique `data-k` that is never renamed, and each practice problem it names exists | error | `check-guide.py` | now | `data-k="gauss"` | two items with `data-k="a"` |
| GUIDE-P10 | The self-check has 10 to 20 items, one per skill; each names the practice problems that prove it, `(3, 18, 29)`, plus one item for the derivations and one for the exam problems | error | `check-guide.py`; a problem reference is a bracket such as `(3, 18)`, `(practice 14)` or `(exam 1)`; the derivation and exam items are found by `data-k` or wording | now | 16 items | 7 items |

## Acceptance

Run [CORE-Q1 to Q8](CORE-STANDARD.md#acceptance-q). A guide adds:

| ID | Rule | Level | Check | Status | Good | Bad |
|---|---|---|---|---|---|---|
| GUIDE-Q1 | The checker's hub and rail checks pass: the contents lists match, the hub `data-total` matches the checklist plus the lab, every `sec-ref` points to a section that exists | error | `check-guide.py` | now | — | — |
| GUIDE-Q2 | Every practice answer, worked example and exam answer was re-derived independently; each slip claim was checked against the rendered notes | review | reviewer; FACT-CHECK-LOG row | review | — | — |

## Updating a guide

- **The source changes** (new term, renumbered sections, corrected formulas): update the affected sections, practice answers and slips list, then rerun the acceptance steps. Keep every `data-k` and the storage key.
- **Adding problems:** append them so existing numbers stay valid, then update the count in the intro, the plan and the self-check references.
- **Adding or removing a checklist item:** update `data-total` in `index.html` in the same change; the checker fails until they match.
- **2026-11-04 (owner):** every topic section opens with "In plain words" before any symbols, because the guides were hard to follow without another book.
