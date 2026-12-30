# Project standards

The rules every change to the course site has to meet, and how to check them. Each fact lives in one file:

| File | Owns |
|---|---|
| [PRODUCT.md](PRODUCT.md) | What the site is, who it serves, what it must never claim |
| [DESIGN.md](DESIGN.md) | The visual system: tokens, type, components, motion, named rules |
| **STANDARDS.md** (this file) | Engineering rules, lessons from past mistakes, checks, definition of done |
| [docs/STANDARD-INDEX.md](docs/STANDARD-INDEX.md) | The entry point for any page: its type, source profile, the standards that apply and the check command |
| [docs/CORE-STANDARD.md](docs/CORE-STANDARD.md) | The rules every study page shares (files, hub, markup, readability, visuals, acceptance), each with an ID, a level and a check |
| [docs/SOURCE-PROFILES.md](docs/SOURCE-PROFILES.md) | Where content may come from: the `notes` and `open` profiles, their source notes and the originality rules ([docs/OPEN-SOURCES.md](docs/OPEN-SOURCES.md) is the book list) |
| [docs/MARKUP-STANDARD.md](docs/MARKUP-STANDARD.md) | How maths, signs and diagrams are written (reference for CORE) |
| [docs/GUIDE-STANDARD.md](docs/GUIDE-STANDARD.md) · [docs/LAB-STANDARD.md](docs/LAB-STANDARD.md) · [docs/PRACTICE-STANDARD.md](docs/PRACTICE-STANDARD.md) · [docs/APPENDIX-STANDARD.md](docs/APPENDIX-STANDARD.md) | What only a study guide, a lab, a practice page, and an appendix must contain |
| [docs/TOOLING-STANDARD.md](docs/TOOLING-STANDARD.md) | The authoring and verification tools and how to change them |
| [README.md](README.md) | What a visitor or contributor needs first: what is inside, how to study, how to add a page |
| [AGENTS.md](AGENTS.md) | Agent-only facts: index locations, refresh and test commands, boundaries |

When two files disagree, the owner above wins and the other is fixed. For any page, start at the [standard index](docs/STANDARD-INDEX.md); this file does not restate page rules. The workspace [Code change](../../STANDARDS.md#code-change-standard) and [Interface change](../../STANDARDS.md#interface-change-standard) standards apply underneath these.

## Invariants

- **The HTML is the single source.** Every `.tex` and `.pdf` is generated from its page by `tools/guide-to-tex.py` and `latexmk`; never edit them by hand, and never commit one you did not regenerate.
- **Static and dependency-free.** Plain HTML, CSS, and classic JavaScript served as files; no build step or package install. Tests run on Node's own runner.
- **Progress stays in the browser.** Checklist progress and settings live in `localStorage` under the page's `data-key`; nothing is sent anywhere.
- **Every page carries the site icon links and a share card** in its `<head>`, and `tools/check-guide.py` fails a page that misses or contradicts them ([CORE-H2 and CORE-H3](docs/CORE-STANDARD.md#files-and-hub-h)). A GitHub Pages project site has no `/favicon.ico` at the domain root, so a page without the links shows a blank globe. Redraw the icon by editing `assets/favicon.svg` and rendering the PNGs and `favicon.ico` from it. `offline.html` has no share card because it is never shared.
- **Every student-facing page has a smoke row** ([CORE-H7](docs/CORE-STANDARD.md#files-and-hub-h)).

## Code

How the hub, the rail, and the labs are built, and what a change must respect.

- **Hub states.** `js/index.js` returns early when nothing is started (`if (!started)`), so a feature every visitor should see is called before that return. A chapter counts as started once its `<key>-log` has a study day. The workspace smoke test "hub renders for a first visit and with progress" loads the hub both ways; a new feature for every visitor adds its own assertion there.
- **Headings and scripts.** `js/hud.js` (loaded by `js/settings.js`) runs after DOMContentLoaded, after `guide.js` and `nav.js` have read heading text. Anything that changes headings or adds UI near them stays outside the `h2` element.
- **Part tabs, Labs and Practice.** A subject's `ul.parts` is its tab list. The part marked `data-route` (Lecture; Maths calls it Guides, with `data-kind="Guide"`) keeps the chapter route; every other part lists one row per link. A link with `data-title` is one chapter's page of that kind: `data-no` is the chapter's number (it joins the link to its chapter row), `data-title` the row title, `data-note` the line under it, `data-added` the day it went online, and the link's text the button ("Lab", "Practice"). Adding a Mathematics chapter is its chapter row (Study guide button only) plus one link in Labs and one in Practice. `js/index.js` builds the tabs, `js/nav.js` attaches the lab and practice links to their chapter by `data-no` (they are not rows of their own), and `js/whatsnew.js` names them "Lab" and "Practice" and leaves them out when they went online with their guide.
- **Practice link.** A Practice tab link with `data-key="<chapter key>-practice"` and `data-total` is the chapter's practice page: `js/index.js` draws its "Practice: N of M worked" badge on the tab's row and joins its study days to the chapter's own days for the spaced review, and `js/nav.js` reads the lab and practice links by their `-lab.html` and `-practice.html` endings, not by position (cache key `nav-chapters-6`). Its Worked it and Redo states live under its own key; the guide's skill count and pruning never see them ([PRACTICE-F2](docs/PRACTICE-STANDARD.md#files-and-page)).
- **Hub route stops.** Route stops are pseudo-elements on each row's `.no` (number), not on the row, so they stay level with the number when a phone row stacks its buttons; `route()` ends the lit stretch on that number too. The lit line is `.subjects::after`, which paints after every child, so anything that must sit on top of it (the `.route-stop` at a subject tile) needs its own `z-index`. A row type added to a subject's panels (like `.part-item`) gets `.no::before` stops in the same selector list as chapters.
- **Hub tabs and folding.** `js/index.js` builds the course-part tabs first, then the subject folds, which fold `.part-panels` (whatever tab is open) and relabel on the `parttab` event. Only subjects with more than one part get tabs. Exercise rows use `li.part-item`, never `li.chapter`: progress, the radar, and the route count every `li.chapter`.
- **Rail Chapters list.** `js/nav.js` reads the hub and builds the list as nested `details`: this page's subject first and open, one fold per kind (`chapter` shows as Lectures, then each `data-tab` kind) with a count, and only the fold holding this page open. A subject with chapters only has no kind fold, and each chapter with a lab or practice page is a `.fold-ch` fold of its Guide, Lab and Practice links. Open folds are saved in localStorage `nav-folds` only when the reader toggles them (opening a fold in code fires its own `toggle`, which is skipped; chapter folds are never saved), and `reveal()` scrolls the rail or sheet, never the page. A field added to the parsed list needs a new `nav-chapters-<n>` cache key, or old tabs keep the stale shape.
- **Rail instrument.** The readout, stations, reticle, and group counts (`instrument()` in `js/nav.js`) count only the links inside the rail's own `ol` (`stations`): `links` also holds a second copy of the entries elsewhere in the rail, which doubled every count once. The reticle is an `li.rail-lock` appended to that `ol` and placed from `lit()`, so anything that moves an entry (folding, resizing) must call `lit()`.
- **Recently added.** `js/whatsnew.js` (loaded by `js/settings.js`, like `hud.js`) fetches `index.html` itself, never the live hub document, because `js/index.js` rebuilds the exercise links into rows and drops their attributes. It lists every chapter row and hub link with `data-added` from the last 14 days that `whats-new-seen` (localStorage, the hrefs dismissed) does not hold, newest first, three at most (two on a phone). `data-added` is the day the page goes online ([CORE-H6](docs/CORE-STANDARD.md#files-and-hub-h)). The lab player in BrowserTests hides the notice, which would otherwise cover controls at phone width.
- **Lab engine in Node.** `tests/` run `js/lab.js` and the lab scripts in a stand-in DOM without timers, so top-level code in them guards browser-only calls (`typeof setTimeout === "function"`) and must not throw when an element is missing.
- **Wrapped controls.** `js/lab.js` wraps each `.controls select` in `span.cselect`, so CSS written as `.field-row > select` or `:has(> select)` must also name `> .cselect`. Lab code keeps reading and setting the hidden native select; set `.value` and the button label follows.
- **One control style.** Control boxes are styled once in the shared block at the end of `css/lab.css`; an older, more specific rule (such as `.controls .own input`) silently wins over it, so delete old box styles instead of adding overrides.
- **Stacked fractions.** Every quotient is a `span.frac` ([CORE-M1](docs/CORE-STANDARD.md#markup-and-signs-m)); `python3 -I tools/stack-fractions.py <page>` converts what it can and lists function quotients (sin x/cos x, ln x/ln a) to stack by hand, whole function into each side.

## Graph

- **Community names** in `graphify-out/.graphify_labels.json` are written by hand in plain words ("EEI 1 lab: fields and capacitors"), because the owner reads the graph page. They survive refreshes while a community keeps most of its members; a new or reshaped community falls back to a file or function name. After a refresh, `tools/graph-describe.py` lists every community with no name in that file; name each one there and run `graphify cluster-only .` (no LLM labelling: it would need a paid backend), then `python3 -I tools/graph-describe.py`.
- **Node notes.** `tools/graph-describe.py` gives every node a plain-English note on graph.html (hover and the node panel), from the code comment above it, its name, and a hand-written description of its file; the workspace refresh runs it after each update. When it prints "add a plain description to FILES", add the new file to its `FILES` table; a well-connected node with a vague note gets a line in `OVERRIDES`. A clear comment above a new function is the best source.

## Lessons

- **Stale Safari cache.** When a change the owner reports as missing renders in Playwright WebKit, ask for a reload with ⌘⌥R before debugging further.
- **Measure, do not eyeball.** Sideways overflow and the left and right gaps of measure-capped blocks are measured (the probe reports overflow; gaps from the screenshots), not judged from a thumbnail.

## Checks

In this order, for the parts a change touches:

1. **Page:** `tools/page-check.sh <page>` for every guide, lab, or appendix page changed, with the acceptance steps of [CORE-Q](docs/CORE-STANDARD.md#acceptance-q) and its page-type file (the index names both).
2. **Project:** `scripts/verify.sh Education/Autonomy-Technologies` from the workspace: the tests, scaffold drift, graph freshness, and the smoke tests for this project.
3. **Labs:** after a lab change, the lab player from the workspace `BrowserTests`: `npm run labs` (about 40 minutes for every lab in both engines; `npx playwright test --project labs-chromium --grep <lab file>` for one lab in one engine). Not part of verify.sh.
4. **Graph:** `scripts/refresh-graph.sh --changed` from the workspace after code changes; then the Graph section above.
5. **Hub or shared code** (`js/`, `css/`): probe `index.html` and one guide and one lab, because every page shares them.

## Source clearance

New subject material starts private. Publish it only when it is original, covered by a compatible licence, or supported by written permission. Register each published path in [docs/SOURCES.json](docs/SOURCES.json) before it reaches the Pages build. The register's `enforce` setting is `warn` while existing course material is audited; change it to `block` after those audits, so any uncleared published file fails the quick checks.

Which sources a page may use depends on its profile: `notes` pages follow the lecture notes, and new `maths/` pages are written only from the books in [docs/OPEN-SOURCES.md](docs/OPEN-SOURCES.md), under the originality rules OS-1 to OS-6 in [docs/SOURCE-PROFILES.md](docs/SOURCE-PROFILES.md). Changing the book list takes its own PR, after the licence is checked on the publisher's site.

## Definition of done

- The invariants hold and the change meets the workspace Code change standard; an interface change also meets the Interface change standard.
- Every check above that applies ran, or the report says which did not and why.
- A release that changes what students see adds an entry at the top of `about/version-log.html`, and `about/how-to-use.html` still describes the current features.
- Use `X.Y.Z` (major.minor.patch) for every version in the log and service-worker cache. Keep historical entries in that format too; use `.0` when normalizing a version that had no patch component. Increment the patch for small content or documentation updates, the minor for backward-compatible features, and the major for incompatible changes.
- README, PRODUCT, DESIGN, and the `docs/` standards that describe the changed behavior were updated in the same change.
