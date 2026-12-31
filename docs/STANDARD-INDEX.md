# Standard index

The one entry point to the page standards. Find your page in the first table, read the files in its "Read" column, run its check. Anything not listed here is a code or hub change and follows [STANDARDS.md](../STANDARDS.md).

## Which standards apply

| Page path | Page type | Profile | Read, in this order | Check |
|---|---|---|---|---|
| `{eei,matlab}/ch<N>-<topic>.html` | Guide | `notes` | [CORE](CORE-STANDARD.md) · [MARKUP](MARKUP-STANDARD.md) · [GUIDE](GUIDE-STANDARD.md) · [SOURCE-PROFILES](SOURCE-PROFILES.md) | `tools/page-check.sh <page>` |
| `apdr/ch<N>-<topic>.html` | Guide | `notes` or `open` | same four files | `tools/page-check.sh <page>` |
| `maths/ch<N>-<topic>.html` | Guide | `open` | same four files | `tools/page-check.sh <page>` |
| `<subject>/ch<N>-<topic>-lab.html` | Lab | per page, see below | CORE · MARKUP · [LAB](LAB-STANDARD.md) · SOURCE-PROFILES | `tools/page-check.sh <lab>`, then `npm run labs` from the workspace `BrowserTests` |
| `<subject>/ch<N>-<topic>-practice.html` | Practice | per page, see below | CORE · MARKUP · [PRACTICE](PRACTICE-STANDARD.md) · SOURCE-PROFILES | `tools/page-check.sh <page>` |
| `<subject>/appendix-<letter>-<topic>.html` | Appendix | per page, see below | CORE · MARKUP · [APPENDIX](APPENDIX-STANDARD.md) · SOURCE-PROFILES | `tools/page-check.sh <page>` |
| `<subject>/appendix-<letter>-exam-sheet-<roman>.html` | Exam sheet (an appendix) | per page, see below | the appendix files, section "Exam sheets" | `tools/page-check.sh <page>` (prints the PDF with `tools/print-sheet.cjs`) |
| `about/*.html`, `index.html` | Site page | none | [DESIGN.md](../DESIGN.md) · [STANDARDS.md](../STANDARDS.md) | `tools/page-check.sh <page>` (probe only) |
| `js/`, `css/`, `tools/`, `tests/` | Code | none | [STANDARDS.md](../STANDARDS.md) · [TOOLING](TOOLING-STANDARD.md) | `tools/check --level quick --no-cache`, then `scripts/verify.sh Education/Autonomy-Technologies` |
| `docs/SOURCES.json`, `docs/OPEN-SOURCES.md` | Source register | none | SOURCE-PROFILES | `python3 -I tools/check-sources.py` |

A new page type needs a row here and its own standard before its first page ships. No worked-solutions pages are published (withdrawn 2026-12-25); the standard file stays because the appendix frame is defined there.

## Source profile

The profile decides which source note a page carries, whether it may have a "Slips in the notes" block, and which originality rules apply. Each page declares its profile on its body. Maths requires `open`, EEI and MATLAB require `notes`, and APDR allows either under SRC-B2. An APDR page without `data-source` uses `notes`. See the [profile rules](SOURCE-PROFILES.md) and [approved sources](OPEN-SOURCES.md).

## How rules are written

Every rule is a table row with a permanent ID: file prefix, group letter, number (`CORE-A6`). IDs are never reused or renumbered; a retired rule keeps its row marked "retired". A checker message reads `warning CORE-A6 #sec-12: …`, and an author searches the standards for the ID. `TOOL` marks a check that no rule row covers.

| Column | Meaning |
|---|---|
| Level | `error`: the check fails the page. `warning`: the checker lists it, and the PR clears it or gives a reason. `review`: a reviewer step, no tool. Every rule has one level |
| Check | The tool that tests it or the reviewer step. Rules are numeric or markup-based: a count, a limit or a named element, never a judgment word |
| Status | `now`: enforced today by the named tool. `step 2`: the checker rule is planned in the rollout step of that number (the level is the target; today it is review). `review`: stays a reviewer step. The animation player is in (`js/viz-play.js`), so the V rules that need it are `now` |
| Good, Bad | A short pair that shows the line between pass and fail; `—` where the rule is a plain presence check |

The reviewer's checklist for a page is its `review` rows in CORE plus those of its page-type file; no more than ten per page type.

## Rule prefixes

| Prefix | File | Groups |
|---|---|---|
| `CORE` | [CORE-STANDARD](CORE-STANDARD.md) | H files and hub · M markup and signs · P print copy · A readability · V visuals · Q acceptance |
| `GUIDE` | [GUIDE-STANDARD](GUIDE-STANDARD.md) | S structure · T topic section · P practice · C content |
| `LAB` | [LAB-STANDARD](LAB-STANDARD.md) | F files · E experiments · C challenges · G generated · I interaction · L layout · M motion · T tests · Q acceptance |
| `PRACTICE` | [PRACTICE-STANDARD](PRACTICE-STANDARD.md) | F files and page · L levels · Q question parts and acceptance · A answer box · P progress · S source rule |
| `WORKED` | [EXERCISE-SOLUTIONS-STANDARD](EXERCISE-SOLUTIONS-STANDARD.md) (withdrawn; kept for the appendix frame) | F frame · S solutions · Q acceptance |
| `APPX`, `SHEET` | [APPENDIX-STANDARD](APPENDIX-STANDARD.md) | appendix · exam sheet |
| `SRC`, `OS` | [SOURCE-PROFILES](SOURCE-PROFILES.md) | notes profile · open profile |

[MARKUP-STANDARD](MARKUP-STANDARD.md) and [TOOLING-STANDARD](TOOLING-STANDARD.md) are reference: how things are written and which tool does what. Their rules are cited from CORE.
