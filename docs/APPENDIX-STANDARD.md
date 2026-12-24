# Appendix standard

What "done" means for an appendix: reference material that belongs to no chapter, such as a formula collection or a coordinate-system summary, as a web page with a generated PDF. Shared rules are in [CORE-STANDARD.md](CORE-STANDARD.md); the frame is defined in [EXERCISE-SOLUTIONS-STANDARD.md](EXERCISE-SOLUTIONS-STANDARD.md); start at the [index](STANDARD-INDEX.md).

**Reference page:** [EEI Appendix A, Coordinate systems](../eei/appendix-a-coordinate-systems.html). **Check:** `tools/page-check.sh <subject>/appendix-<letter>-<topic>.html`.

## Appendix

| ID | Rule | Level | Check | Status | Good | Bad |
|---|---|---|---|---|---|---|
| APPX-1 | The page is `<subject>/appendix-<letter>-<topic>.html`. It uses the frame in EXERCISE-SOLUTIONS-STANDARD.md (rail with the brand, sign header, downloads, source note; no Guide, Lab switch) and sections `#sec-a1`, `#sec-a2`, … of formula cards, tables and figures | error | `check-guide.py` | now | `eei/appendix-a-coordinate-systems.html` | a Guide, Lab switch |
| APPX-2 | It has formula cards (`div.eq`), no recall checks, no practice and no hidden answers, so its PDF has no Answers section | error | `check-guide.py` | now | cards only | a `details.answers` |
| APPX-3 | The source is rearranged and explained in your own words and its figures are redrawn; its table or pictures are never reproduced ([SRC-B1](SOURCE-PROFILES.md#both-profiles)) | review | reviewer | review | — | — |
| APPX-4 | On the hub it is a row in the subject's Appendix tab: `<a href="…" data-added="YYYY-MM-DD" data-no="A" data-note="what it covers">Appendix A: Topic</a>` | error | `check-guide.py` | now | `data-no="A"` | no `data-note` |

## Exam sheets

An exam sheet is an appendix for an exam that allows one sheet of notes, named in order (Exam Sheet I, II, …) at `<subject>/appendix-<letter>-exam-sheet-<roman>.html`. Chromium prints its PDF, not LaTeX, because a dense sheet needs flexible packing and real tables: `node tools/print-sheet.cjs <page> --fit`.

| ID | Rule | Level | Check | Status | Good | Bad |
|---|---|---|---|---|---|---|
| SHEET-1 | Markup: `<main data-print="sheet">`; one `section.sheet-side` per printed side (`#sec-b1`, `#sec-b2`, …) with an `h2`, an optional `p.sheet-meta` and a `div.sheet-cards`; each card is `div.eq.sheet-card` with a bold title first, then formula lines, short paragraphs, lists or ruled tables (`div.tw > table`). The source note sits inside the last side. The page loads `../css/sheet.css` after `guide.css` and the condensed print face; the only download is the PDF, with no `.tex` | error | `check-guide.py` | now | one `sheet-side` per side | a `.tex` beside it |
| SHEET-2 | In print each side is one A4 page in four ruled columns, equal 4 mm margins, 3 mm gaps; its type size is the `--pt` value in the side's `style`. The PDF has exactly one page per side. `--fit` writes the largest size, in 0.05 pt steps, at which the cards fit; without `--fit` the tool fails when a side overflows | error | `tools/print-sheet.cjs` | now | 2 sides, 2 pages | 3 pages |
| SHEET-3 | A side never drops below 6.5 pt: if it would, cut or move material rather than print smaller | error | `tools/print-sheet.cjs` | now | `--pt` 6.9 | `--pt` 5.8 |
| SHEET-4 | Cards do not split across columns; long topics divide into coherent formula families; list markers stay inside the column, clear of its rule. Print line heights stay 1.18 (cards), 1.22 (formula lines), 1.25 (titles), the Exam Sheet Density Exception in DESIGN.md; raise them only together with cutting material | review | contact sheet; reviewer | review | — | — |
| SHEET-5 | Side 1 holds the rules and side 2 the question types and reusable methods, with their conditions and checks. Each rule is in the fewest words that still say it correctly, with the condition that makes it true (a ≠ 0, x ≥ −1), one formula per line | review | reviewer | review | "ln x defined for x > 0" | a rule with no condition |
| SHEET-6 | Each side carries the faint diagonal author watermark. A sourced quote may use spare column space, in a print-only `figure.sheet-quote`, without pushing study content to another page | review | reviewer | review | — | — |
| SHEET-7 | Read both printed sides at 100 % zoom: no stranded card title, no clipped table, every fraction legible | review | reviewer | review | — | — |

## Acceptance

Run [CORE-Q1 to Q8](CORE-STANDARD.md#acceptance-q); every formula and figure was checked against the source and redrawn, not reproduced.
