# Tooling standard

This standard describes the authoring and verification tools for the AutonomyTechnologies course site. It complements the content standards; the [index](STANDARD-INDEX.md) lists them by page type, and [CORE-STANDARD.md](CORE-STANDARD.md) holds the rules every page shares. A rule that a tool enforces is named in that rule's Check column.

## Tool roles

| Tool | Role | Inputs and outputs |
|---|---|---|
| `tools/check` | Select and run checks across the project | Reads the presets in `tools/check.json`. Writes reports, logs, and build artifacts under `check-out/`. |
| `tools/page-check.sh` | Run a page's whole acceptance pipeline | Regenerates the `.tex` and `.pdf` from the HTML, scans the LaTeX log, renders a contact sheet, runs the checker (errors and a quotient written with "/" fail), and runs the workspace probe. Prints PASS/FAIL/SKIP, with the probed URL on the probe line; `--no-pdf` and `--no-probe` skip steps. Run from a git worktree, it serves that checkout on a free loopback port for the probe, so it never checks the main folder's copy; BrowserTests comes from `$BROWSERTESTS` or `~/Developer/BrowserTests` (the same for `print-sheet.cjs`). It is the one explicit generation command; the checker itself stays read-only. |
| `js/viz-play.js` | Run the step-through diagrams (the player for `figure.viz[data-frames]`) | Loaded after `js/guide.js`, which draws every figure and shares its drawers as `window.siteViz.build`. Reads `data-frames`, draws the final frame, and adds Prev and Next, a slider, or Play and Pause by `data-play`; one `requestAnimationFrame` loop sets SVG attributes for a morph; `siteViz.show(figure, k)` and `siteViz.count(figure)` serve the label check and tests. Its parsing is covered by `tests/viz-play.test.js`; the fixture page `tests/viz-fixture.html` (not published) holds one figure of each type for the BrowserTests spec `viz-play.spec.js`. |
| `tools/guide-to-tex.py` | Convert a course page to printable LaTeX | Reads one HTML source and writes one `.tex` file at the explicit destination. Appendix equation cards can include a local raster image with its caption; LaTeX resolves the image path from the subject folder. The HTML remains authoritative. A step-through figure (`data-frames`) prints as a strip of up to four key frames with numbered captions, and the build stops on a frames figure that does not parse or has no frame to print. |
| `latexmk -xelatex` | Build the printable copy | Reads the generated `.tex` and writes the `.pdf`; run from the subject folder so relative assets resolve. |
| `tools/stack-fractions.py` | Turn quotients written with “/” into stacked fractions | Rewrites the named pages in place and lists function quotients such as sin x/cos x to convert by hand. `--list` previews changes and `--check` fails if a slash quotient remains. Both flags leave source files intact. |
| `tools/print-sheet.cjs` | Print an exam sheet (`<main data-print="sheet">`) to its A4 PDF with Chromium | `node tools/print-sheet.cjs <page> [--fit]`: `--fit` writes the largest fitting `--pt` per side into the page; fails when a side overflows or the PDF has more pages than sides. Uses the workspace BrowserTests Playwright install; `tools/page-check.sh` runs it for sheet pages. |
| `tools/sheet-diag.cjs` | Inspect an exam sheet's card positions and column overflow in print media | `node tools/sheet-diag.cjs <page> [--side <section-id>] [--pt <n>] [--json]`; reports per-column card tops, heights and bottoms, plus cards in extra columns. Uses the BrowserTests Playwright install. |
| `tools/label-check.cjs` | Check diagram labels against lines, picture bounds, and other labels | `node tools/label-check.cjs <page>` runs the BrowserTests geometry rule in Chromium and WebKit, one step stricter: a halo lets a label cross a line but not leave the picture or overlap another label; a step-through figure (`data-frames`) is checked at every frame, through `window.siteViz.show`; `page-check.sh` runs it for pages containing `figure class="viz`. |
| `tools/fig-shots.cjs` | Capture each diagram's containing card or section | `node tools/fig-shots.cjs <page> <outdir> [--print] [--scale 4]`; screenshots are numbered in document order. |
| `tools/check-guide.py` | Validate a guide, lab, practice page, or appendix page against the applicable standard | Reads the page and linked project files; prints errors and warnings. Exit 0 means no errors; warnings still need review. Each message starts with the rule's ID, or `TOOL`. Counting the challenges of a lab (LAB-C8) runs Node. Rule tests are in `tests/test_check_rules.py`. Step-through figures: `data-frames` parses, every frame has a caption, at most 8 frames and 4 key frames, a known `data-play`, `viz-play.js` loaded, and a section marked `data-needs="motion"` holds one (CORE-V2, V7, V8); tests in `tests/test_check_viz.py`. |
| `tools/check-sources.py` | Check the source register against the files staged for GitHub Pages | Uses `docs/SOURCES.json`; the most specific matching glob classifies each published file. `--report` prints counts by kind. `enforce: warn` reports uncleared files; `enforce: block` fails until they are cleared. |
| `tools/release-entry.py` | Add a dated version-log entry and update the service-worker version | `python3 -I tools/release-entry.py VERSION "TITLE" --entry ENTRY.html [--log-rows ROWS.md] [--date YYYY-MM-DD]`; the entry file contains `<li>` rows. It updates the first version section and both contents lists, and appends optional fact-check rows. |
| `node --test` | Check pure subject calculations, lab challenge data, and generators | Reads the `tests/` suite and shared JavaScript modules; makes no site build output. The `unit` check also runs the checkers' own Python tests (`tests/test_*.py`) with `unittest`. |
| BrowserTests smoke suite | Check static routes and shared browser behaviors | Lives in the workspace `BrowserTests/`; it finds every page under `apdr/`, `eei/` and `maths/` on disk, and `scripts/verify.sh Education/Autonomy-Technologies` runs this project's subset. |
| BrowserTests probe (`npm run probe -- <page>`) | The Interface change standard matrix for one page | Chromium and WebKit at 390, 1288 and 1440 px, light and dark; overflow and errors per combination; screenshots in the session scratchpad. `page-check.sh` runs it. |

The tools are local authoring and verification helpers. The published site is static HTML, CSS, JavaScript, and generated PDFs; `tools/` is not loaded by the site. GitHub Pages serves the static files as they are (`.nojekyll`). The CI workflow (`.github/workflows/checks.yml`) runs `tools/check --level quick --no-cache` alongside actionlint. The page checker skips PDF-age checks in CI.

## Batch checks

- `tools/check` defaults to quick. `--changed` defaults to standard and compares the working tree, including untracked files, with `origin/main` or the revision supplied with `--base`. For changes under `css/` or in shared scripts under `js/`, standard probes the hub and one guide and one lab per course. Edit `standard.shared_browser_sample` in `tools/check.json` to change those pages. `lab-quick` uses the labs in that sample. Other site-wide browser inputs, such as a regenerated search index, add the sample to the affected pages. Full uses every page and lab after a site-wide edit. Print builds in a changed run target edited print sources and affected figures.
- `--only tex,pdf` selects checks directly. `--skip pdf` removes a check from the selection. `--pages 'eei/ch2-*.html'` limits page checks. Repository-wide checks retain their own inputs. Use `--dry-run` to record the plan without executing the checks.
- BrowserTests defaults to `~/Developer/BrowserTests`. Use `BROWSERTESTS` to point to a different install. The main checkout uses the workspace preview on port 8765. Other checkouts start a preview on a free loopback port and pass its URL to the probe. The lab player only discovers and serves labs from the main checkout, so both lab checks skip elsewhere until Developer-Workspace#30.
- Standard probes two engines at 390 and 1440 px. Full adds 1288 px. The probe currently runs light and dark for each engine and width pair. `--engines` and `--widths` change the matrix, and `--themes` prints a SKIP note until Developer-Workspace#30. The reload check always uses WebKit. The phone and desktop lab checks use four Playwright workers by default with `--fully-parallel`. Use `--workers N` to change the worker count.
- The runner caches successful checks by input content. `--no-cache` forces fresh execution. Input changes since the newest recorded fact-check are warnings. `report.json` holds the latest result, and `history.jsonl` records each run under `check-out/`. The report links each result to its logs and artifacts. Sub-command output streams into its log as it arrives, and the lab checks show live test progress with an ETA.
- The runner builds print artifacts under `check-out/` for verification. Run `tools/page-check.sh` to regenerate the published copies beside their HTML. It will become a wrapper around the runner later.

## The baseline

Pages written before the rules of rollout step 2 ([#153](https://github.com/UNKNOWN-X0/Autonomy-Technologies/issues/153)) break many of them. `tools/check-baseline.json` records how many times each page broke each of those rules, `{page: {rule ID: count}}`. It covers the step 2 rules only (`NEW_RULES` in `tools/check-guide.py`); every other check fails as before.

| Violations on the page | Result |
|---|---|
| more than the baseline | each one is printed at the rule's level, so an error fails |
| equal | one line, `baseline: 7 known (CORE-A6 3, GUIDE-T7 4)`, no failure |
| fewer | a failure that gives the command to lower the count |

- A page with no entry, which includes every new page, must be clean.
- After fixing violations run `python3 -I tools/check-guide.py --shrink-baseline <page>` and commit the file. Without a page it covers every entry and drops the entries of deleted pages.
- Counts only go down. The tool has no option that raises or adds one; do not edit the file by hand to let a new violation through.
- A count does not say which violation is the old one. When a rule goes over its count, the checker lists all of that rule's violations on the page.

## Source and generated files

- The HTML is the single source and `.tex` and `.pdf` are generated beside it with the same stem ([CORE-H1](CORE-STANDARD.md#files-and-hub-h)).
- Shared figure markup and math conversions must render consistently in `js/guide.js` and `tools/guide-to-tex.py`; update both renderers when changing a shared diagram or notation.
- Keep converter and checker behavior aligned with the page types and markup described by the content standards. A rule that can be checked reliably belongs in `tools/check-guide.py`; subjective content review remains a human acceptance step.
- `tools/check-guide.py` runs guide-only rules only for study-page paths; other pages receive the site-wide external-font check and the note `not a study page; only site-wide checks ran`. If a page has a `.tex`, the checker warns about literal non-ASCII characters absent from both PDF fonts. The cached ranges in `tools/newcm-pdf-cmap.txt` come from `NewCM10-Book.otf` and `NewCMMath-Book.otf`; regenerate them with `python3 -I tools/check-guide.py --refresh-font-cmap` (requires `kpsewhich` and `otfinfo`).
- The glyph pre-check applies to text-mode TeX only; it skips `\\[…\\]`, `$…$`, `\\(…\\)`, and `\\ensuremath{…}` because math uses the unicode-math fallback.
- Run fact-check scripts that import SymPy with plain `python3`, from a scratch directory outside the repository. `python3 -I` excludes user site-packages, where SymPy is installed, and plain Python is safe from repo-local import shadowing when run outside the repo.
- Do not add a dependency for a small helper. Prefer the Python standard library and existing project or workspace tools. If a new runtime dependency is necessary, document its purpose and exact local setup in `README.md` and record the setup change in the workspace log.

## Normal authoring workflow

From the repository root, one command runs the pipeline for a page:

```sh
tools/page-check.sh eei/ch1-electrostatic-fields.html
```

It is the same as running these by hand:

```sh
python3 -I tools/guide-to-tex.py eei/ch1-electrostatic-fields.html eei/ch1-electrostatic-fields.tex
(cd eei && latexmk -xelatex ch1-electrostatic-fields.tex && latexmk -c ch1-electrostatic-fields.tex)
python3 -I tools/check-guide.py eei/ch1-electrostatic-fields.html
```

Use the matching subject path and filename for the page being changed. For a batch, enumerate only intended source pages and skip `*-lab.html`; do not rebuild unrelated outputs. Then run the checks required by that page's content standard, such as `node --test`, BrowserTests, and the workspace graph refresh after code changes.

## Tool changes

Before changing a tool, identify every page type and caller it serves. Preserve existing source files and unrelated working-tree changes. Make the smallest change that keeps the tool's input/output contract stable.

- Converter changes must preserve HTML source authority, explicit source/destination paths, UTF-8 handling, page structure, answers handling, and supported figure/math rendering. Appendix card images must resolve from the subject folder and stay within the text measure. Keep rendered geometry in step with the browser renderer.
- Checker changes must report the affected page clearly, distinguish errors from warnings, and fail with a nonzero exit only for errors. Add checks only when the required fact is deterministic from repository files.
- A new tool must have a clear purpose, documented invocation, bounded inputs and outputs, useful failure messages, and one focused self-check or test when its logic is non-trivial.
- Do not make a checker silently rewrite pages or generated files. Keep validation read-only; make generation an explicit command.

## Acceptance

1. The relevant page checker exits 0 and every warning has been reviewed.
2. Generated TeX is current with the HTML, and the PDF builds without LaTeX errors or missing-character messages.
3. The PDF is visually inspected when the page's content standard requires it; a successful compiler exit alone does not verify layout.
4. Required page tests and browser checks pass as specified in the relevant content standard.
5. The final diff contains only intended tool, documentation, and generated-file changes; existing user edits remain intact.
