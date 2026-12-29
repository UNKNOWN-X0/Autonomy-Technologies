# Core standard

Rules every study page shares: guide, lab and appendix. A page-type file ([guide](GUIDE-STANDARD.md), [lab](LAB-STANDARD.md), [appendix](APPENDIX-STANDARD.md)) adds only what differs and points here for the rest. Start at the [index](STANDARD-INDEX.md) for the page type, profile and check command; it also explains the Level and Status columns. How things are written is in [MARKUP-STANDARD.md](MARKUP-STANDARD.md); the tools are in [TOOLING-STANDARD.md](TOOLING-STANDARD.md).

**Sections:** [Files and hub](#files-and-hub-h) · [Markup and signs](#markup-and-signs-m) · [Print copy](#print-copy-p) · [Readability](#readability-a) · [Visuals](#visuals-v) · [Acceptance](#acceptance-q)

## Files and hub (H)

| ID | Rule | Level | Check | Status | Good | Bad |
|---|---|---|---|---|---|---|
| CORE-H1 | The HTML is the only source. `.tex` and `.pdf` are generated beside it by `tools/page-check.sh`; never edit one by hand or commit one you did not regenerate. An exam sheet has a printed `.pdf` and no `.tex` | error | `check-guide.py`: stale `.tex`, older `.pdf` | now | `.tex` regenerated in the same commit | a hand-edited `.tex` |
| CORE-H2 | The `<head>` links `assets/favicon.svg`, `assets/favicon-32.png`, `assets/apple-touch-icon.png`, with `../` from a subject or `about/` folder | error | `check-guide.py` | now | the three links copied from a reference page | no icon, so the tab shows a blank globe |
| CORE-H3 | The `<head>` has the share card after the icons: Open Graph tags (`og:type`, `og:site_name`, `og:title`, `og:description`, `og:url`, `og:image` with width, height, alt) and `twitter:card` `summary_large_image`. `og:title` and `og:description` repeat `<title>` and the description meta; `og:url` is the page's absolute address under `https://unknown-x0.github.io/Autonomy-Technologies/`; `og:image` is the absolute `assets/og-image.png` (crawlers ignore relative image paths) | error | `check-guide.py` | now | `og:title` equals `<title>` | `og:url` copied from another page |
| CORE-H4 | `<body class="s-<subject>-<course number>">` matches the hub entry; a guide's `data-key` is `<subject><course number>-ch<N>` | error | `check-guide.py` | now | `s-eei-1`, `eei1-ch1` | `class="guide"` |
| CORE-H5 | A published `data-key` and every `data-k`, experiment `id` and problem id never change: saved ticks and review days live under them | review | reviewer reads the diff | review | a new item gets a new key | `eei1-ch1` renamed |
| CORE-H6 | The hub (`index.html`) links the page in the subject's matching tab with `data-added="YYYY-MM-DD"`, the day the page went online. The page-type file lists the other attributes (`data-key`, `data-total`, `data-lab`, `data-no`, `data-note`) | error | `check-guide.py` | now | `data-added="2026-12-24"` | a page with no hub link |
| CORE-H7 | Every page under `apdr/`, `eei/` or `maths/` is found on disk by the workspace smoke suite; a page elsewhere needs a row in `BrowserTests/tests/smoke.spec.js` | warning | `check-guide.py` | now | a page under `maths/` | a page in `about/` with no smoke row |
| CORE-H8 | No external script, KaTeX, MathJax, formula image or Google Fonts request; the font is the self-hosted Hanken Grotesk. A page reads correctly with JavaScript off | error | `check-guide.py` | now | `../js/guide.js` | `<script src="https://cdn…">` |
| CORE-H9 | The rail's mobile and desktop contents lists are identical, and every contents link has a target | error | `check-guide.py` | now | one `ol` copied to both | a section in one list only |
| CORE-H10 | The page ends with the source note of its profile, from [SOURCE-PROFILES.md](SOURCE-PROFILES.md), then the author credit line copied from the reference page | error | `check-guide.py` (class `source-note`); wording by SRC and OS rules | now | `p.source-note` | no source note |
| CORE-H11 | A change students can see adds an entry at the top of `about/version-log.html`, and `about/how-to-use.html` still describes the current features | review | reviewer | review | a log entry in the same PR | a new page with no entry |

## Markup and signs (M)

| ID | Rule | Level | Check | Status | Good | Bad |
|---|---|---|---|---|---|---|
| CORE-M1 | Every quotient is a stacked fraction (`span.frac`), in formula cards, worked lines and running text. "/" stays only inside exponents and limits, in units (m/s), between words and in code. Run `python3 -I tools/stack-fractions.py <page>` after every edit | error | `tools/page-check.sh` fails on it (`check-guide.py` alone prints it as a warning) | now | `span.frac` of 1 over 2 | `1/2` between numbers |
| CORE-M2 | Each sign is written the one way the [Signs table](MARKUP-STANDARD.md#signs) gives: integral, sum, root, minus, product, relation, prime, index, set and logic signs | warning | `check-guide.py` | now | `−` (U+2212), `≤` | `-` as minus, `<=` |
| CORE-M3 | A formula line holds one relation. Every variable is in `<var>`; functions, units and code stay upright; spaces go round `=`, `≠`, `≈`, `≤`, `≥`, `⇒`, `⇔` and top-level `+`, `−`, `·`, `×` | review | reviewer | review | `<var>a</var> + <var>b</var> = 3` | two relations chained after a semicolon |
| CORE-M4 | Every sum and integral states its limits unless the range is implicit (a closed path ∮) | review | reviewer | review | `∑` from `i=0` to `k` | a bare Σ |
| CORE-M5 | Every label in a picture diagram sits inside the picture, off every line, curve and ring edge, clear of other labels. A label that must cross a line has `vz-halo` on the page and `halo=True` in the PDF | error | `tools/label-check.cjs` (run by `page-check.sh`), BrowserTests diagram-label check | now | label in an empty band beside the line it names | label on the curve |
| CORE-M6 | A diagram's caption names what to look at. A picture never carries a fact the text lacks and never marks an answer the reader is asked to find. A physical arrangement is a `scene` or a 3D view, never a `plot` | review | reviewer | review | caption "Look at the angle between the two arrows" | a plot of a charge layout |
| CORE-M7 | A figure kind changes in `js/guide.js` and `tools/guide-to-tex.py` together, at the same coordinates | review | reviewer; the contact sheet | review | both files in the diff | only `guide.js` changed |

## Print copy (P)

| ID | Rule | Level | Check | Status | Good | Bad |
|---|---|---|---|---|---|---|
| CORE-P1 | The PDF builds from the `.tex` with a clean LaTeX log: no errors, missing characters or overfull boxes | error | `tools/page-check.sh` | now | log with no `Overfull` | a missing glyph |
| CORE-P2 | In the PDF, no box, short list, table or heading splits across pages, and a section that fits on a page is not split | review | contact sheet look | review | whole box on one page | heading alone at a page foot |
| CORE-P3 | Every hidden answer moves to an Answers section at the end of the PDF. The converter adds the author watermark to every page | review | contact sheet look | review | Answers section present | answers inline |

## Readability (A)

Written for a student who is weak at the topic and reads on a phone. Each rule has a limit that can be counted. "Section" means one `section.sec-*`; "card" means `div.eq`. A2, A8, A9, A12 and the `data-needs` marks add markup that the shared CSS and the PDF converter do not draw yet; step 3 adds it together with the pilot pages.

| ID | Rule | Level | Check | Status | Good | Bad |
|---|---|---|---|---|---|---|
| CORE-A1 | Every card's bold title is the name of the rule it states. A set of rules is a table with the columns Name, Formula, Use it when | warning | `check-guide.py`: card has a title; reviewer: the title is a real rule name | now | **Product rule** | **Formulas**, **Rules** |
| CORE-A2 | A card with 2 or more formulas gives each `span.formula` a number and a name, `data-n="1" data-name="Sum"`, shown as "(1) Sum". It holds at most 4 formulas. Text, steps and answers refer to a line by number, "by (2)" | error | `check-guide.py` | now | "(2) Product" and "by (2)" | three unlabelled lines and "the second one" |
| CORE-A3 | The first topic section starts after at most 150 visible words from the title. `cold-start`, `plan` and `route` stay in their fixed order but sit in closed `details`, so only their summaries count | warning | `check-guide.py`; `span.code` and the bodies of closed folds are not counted | now | a closed "Plan your study" fold | four screens of plan before section 1 |
| CORE-A4 | A symbol or term is not used in a card, map node or plain-words line before the section that teaches it, unless its note says "Taken on trust here, proved in §N" | warning | `check-guide.py`: a forward `§` reference in a note without "Taken on trust"; the rest by reviewer; only a `§N.M` that names a later section of the same page is found | now | the quotient formula after its derivation | formula in §1.1, "§1.2 shows why" |
| CORE-A5 | A bold new technical word is followed in the same sentence by a definition of at most 15 words, or links to the subject glossary. Each subject keeps one shared glossary page | review | reviewer | review | **modulus**, the distance from 0 | "lattice" with no gloss |
| CORE-A6 | "In plain words" (`p.plain`) has 2 to 4 sentences of at most 20 words each, 25 to 80 words in all. It gives an everyday picture and one tiny number example, and holds no `<var>` | warning | `check-guide.py`; it counts sentences, words and `<var>`; the picture and number example are the reviewer's | now | "A clock hand turns. Four quarter turns bring it home." | one sentence of symbols |
| CORE-A7 | A worked step changes one thing and names the rule it uses, also for basic algebra: "put k = 1", "powers multiply, so add the exponents (2)". A chain in a step never has more than 2 `=` after its first | warning | reviewer; `check-guide.py` counts `=` per chain, which ends at a comma, full stop, colon, semicolon, ⇒, ⇔ or joining word; folded answers, code, limits and exponents are not counted | now | "Replace i² by −1 (by (3))" | "simplifying gives" over four moves |
| CORE-A8 | After each full worked example comes a `div.worked.faded`: same markup, and its last 1 or 2 `li` start "Your turn:" with the answer in a nested `details` | warning | `check-guide.py`; guide topic sections, examples with numbered steps | now | faded example after the full one | a fully worked example, then recall |
| CORE-A9 | A derivation of more than 3 steps sits in a closed `details.why-works` whose summary starts "Why it works (optional)". The must-know part stands without it | warning | `check-guide.py`; a derivation is found by an `h3` or a worked title starting "Derivation" | now | proof folded | a 9-step proof between two cards |
| CORE-A10 | At most 3 cards in a row before a `div.worked` or `div.recall`. A section has at most 900 words, not counting hidden answers; longer ones split into `h3` subtopics, each with its own recall check | warning | `check-guide.py`; guides; formulas, code and hints are not counted as words either | now | card, card, worked example | six cards in a row |
| CORE-A11 | A recall check has at least 1 question that starts "Which rule" or "Which method" and asks for the reason, not a calculation | warning | `check-guide.py` | now | "Which rule turns this product into a sum, and why?" | five calculations |
| CORE-A12 | A guide has a "20-minute path" `p.path20` right after the standfirst: at most 6 links to section ids, each with minutes, adding to 20 or less | warning | `check-guide.py` | now | "§1.1 (4 min) → §1.2 (6 min) → …" | no path |
| CORE-A13 | No filler that skips a step: "trivially", "obviously", "clearly", "easy to see", "it follows that" without the step | warning | `check-guide.py` word list; "clearly defined" and "not obviously" pass | now | "Multiply both sides by 2" | "obviously, x = 3" |
| CORE-A14 | Plain, direct English with short sentences; British spelling throughout a page; every symbol defined at first use; "you" for instructions | review | reviewer | review | "Add the two angles." | "One adds the angles thereof." |

## Visuals (V)

A diagram is required where the idea is a shape, a set relation, a data structure or a process. An animation is required only where motion is the idea. The author marks both once, from the notes or book, on the topic `section` element: `data-needs="viz"` (a figure is required) and `data-needs="motion"` (a step-through figure is required; it implies `viz`). V2 and V4 to V8 are enforced now by the step-through player (`js/viz-play.js`) and the markup below; `check-guide.py` enforces V1 and V3, the checks on the marks themselves; whether a section should carry a mark is the reviewer's call.

| ID | Rule | Level | Check | Status | Good | Bad |
|---|---|---|---|---|---|---|
| CORE-V1 | A section marked `data-needs="viz"` or `"motion"` holds at least one `figure.viz` or `figure.amap`. The author marks every section whose idea is a geometric object, a set relation, a data structure, a plot, or a figure in the source | error | `check-guide.py`; marks by reviewer | now | marked section with a `scene` | marked section with only text |
| CORE-V2 | A section marked `data-needs="motion"` holds at least one `figure.viz[data-frames]`. Motion marks: rotation, scaling, roots, sorting passes, tree or graph operations, hashing, row operations, a parameter sweep | error | `check-guide.py` | now | roots of unity as a step-through | sorting chapter with a still picture |
| CORE-V3 | A section marked `data-needs="viz"` only, with no `data-frames` figure, gets a warning. A reviewer may waive it with `data-waive="motion: <reason>"` on the section | warning | `check-guide.py` | now | `data-waive="motion: static set diagram is enough"` | warning left unexplained |
| CORE-V4 | Step-through is the default: Prev and Next buttons with a live "Step 2 of 5" readout, a slider for a sweep, and a Play button that only runs after it is pressed. Nothing moves on page load or scroll; starting one figure stops any other | error | BrowserTests viz spec | now | opens on the last frame, buttons idle | loop that starts when scrolled into view |
| CORE-V5 | Under reduced motion no frame is tweened, the figure opens on its final frame, and Prev and Next still work | error | BrowserTests viz spec with `reducedMotion` | now | instant frame swap | a 700 ms fade under reduced motion |
| CORE-V6 | Print and the PDF show a strip of at most 4 key frames with their captions. Without JavaScript the figure draws its final frame | error | `guide-to-tex.py` fails on a frames figure with no printable key frames | now | 3 frames and captions | a blank figure in the PDF |
| CORE-V7 | Each frame has a caption that names the one thing that changed; screen readers announce it (`aria-live="polite"`). Changed parts use the action stroke, unchanged parts the ink stroke | error | `check-guide.py`: every frame has a caption; the colour use by reviewer | now | "7 moves past 4" | frame without caption |
| CORE-V8 | A guide figure has at most 8 frames; a longer trace goes in the lab. Every frame passes the diagram-label check in Chromium and WebKit | error | `check-guide.py`, `tools/label-check.cjs` per frame | now | 6 frames | 14 frames |

**Markup.** One shared player (`js/viz-play.js`, after `js/guide.js`), no new library. The frames are static `figure.viz` data of one kind, so the label check and the PDF reuse each kind's drawer. The figure keeps its ordinary data attributes as the base picture; `data-frames` is a JSON list, and each frame holds a `caption` and the data attributes it changes (names without `data-`). A name ending in `+` adds to the base value with `;` instead of replacing it, so a scene grows one item per frame. `"key": true` marks a frame for the print strip.

```html
<div class="figs">
  <figure class="viz" data-kind="scene" data-play="step"
    data-scene="view|-2|-2|2|2|200; axis|x|-2|2|Re; axis|y|-2|2|Im"
    data-frames='[
      {"caption": "z = 1 sits on the real axis.", "scene+": "arrow|0|0|1|0|seg; dot|1|0"},
      {"caption": "Times i turns it a quarter.", "scene+": "arrow|0|0|0|1|seg; dot|0|1"}]'>
    <figcaption><strong>Times i turns by 90°.</strong> Watch the arrow.</figcaption></figure>
</div>
```

`data-play` is `step` (default: Prev and Next with "Step 2 of 5"), `scrub` (a slider over the frames), `play` (Play and Pause, a frame every 1.4 s, only after it is pressed) or `morph` (as `play`, and the shapes of two frames that draw the same elements glide into each other in 400 ms; frames that do not match swap). The figure opens on its final frame, which is also what a page without the player draws. Under reduced motion every tween and the Play button are left out and Prev and Next swap frames at once. Arrow keys, Home and End step the figure that has focus. Print and the PDF show up to four key frames (the ones marked `key`, else all of them when there are four or fewer, else the first, the last and two between) with their numbered captions. Authors may later write frames as verbs ("rotate 90°", "swap a b") for a helper tool to expand into this data.

## Acceptance (Q)

Every page type adds its own steps to these.

| ID | Rule | Level | Check | Status | Good | Bad |
|---|---|---|---|---|---|---|
| CORE-Q1 | `tools/page-check.sh <page>` passes: the checker exits 0, the `.tex` and `.pdf` are regenerated with a clean log, and the probe is clean in Chromium and WebKit at 390, 1288 and 1440 px in light and dark. Every warning is cleared or has a reason in the PR | error | `tools/page-check.sh` | now | PASS on every line | a warning nobody read |
| CORE-Q2 | The contact sheet shows no split box, no stranded heading and no page holding only a line or two | review | reviewer | review | — | — |
| CORE-Q3 | The 390 px screenshots in both themes show tables scrolling inside their frame and nothing cut off | review | reviewer | review | — | — |
| CORE-Q4 | Every figure is looked at in the browser and zoomed in the PDF: no label on a line or at an edge, sharp arrowheads, smooth curves | review | reviewer | review | — | — |
| CORE-Q5 | `scripts/verify.sh Education/Autonomy-Technologies` passes from the workspace | error | `verify.sh` | now | PASS | a FAIL left in |
| CORE-Q6 | The page has a current row in [FACT-CHECK-LOG.md](FACT-CHECK-LOG.md) for its blob hash | warning | `tools/check` `factlog` warns when a checked file changed | now | log row with the blob hash | edited page, old hash |
| CORE-Q7 | Every number, answer and claim is re-derived by someone other than the author | review | reviewer | review | a second derivation in the PR | the author checking their own numbers |
| CORE-Q8 | Beginner read-through: a reviewer reads two sections at 390 px (§1 and the section with the most cards) as a student who knows only the prerequisites, and lists every undefined word and every skipped step in the PR. The page passes only at zero | review | reviewer | review | "Read-through: 0 items" | "reads fine" with no list |
