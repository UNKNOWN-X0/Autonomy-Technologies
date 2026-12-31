# From Fundamentals to AI Apocalypse

[![Live site](https://img.shields.io/badge/live%20site-GitHub%20Pages-2ea44f?logo=github)](https://unknown-x0.github.io/Autonomy-Technologies/)
[![Checks](https://github.com/UNKNOWN-X0/Autonomy-Technologies/actions/workflows/checks.yml/badge.svg)](https://github.com/UNKNOWN-X0/Autonomy-Technologies/actions/workflows/checks.yml)
[![JavaScript](https://img.shields.io/badge/JavaScript-vanilla-F7DF1E?logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![License: MIT and CC BY-NC-SA 4.0](https://img.shields.io/badge/license-MIT%20%2B%20CC%20BY--NC--SA%204.0-blue)](LICENSE-CONTENT.md)

Study guides and interactive labs for the Autonomy Technologies programme at FAU Erlangen-Nürnberg, built up semester by semester for the whole degree. This independent study material uses lecture notes or approved open sources, according to the [page's source profile](docs/SOURCE-PROFILES.md), and is not an official FAU publication.

**[Open From Fundamentals to AI Apocalypse →](https://unknown-x0.github.io/Autonomy-Technologies/)**

![From Fundamentals to AI Apocalypse](assets/preview.png)

## Features

- **Study guides:** one per chapter, each with practice problems, an exam checklist, and a printable PDF whose answers move to the end so the questions can be tried first.
- **Interactive labs:** predict, say how sure you are, then reveal; after four fixed challenges, **New challenge** keeps generating fresh ones in most experiments, and **Explore freely** opens the sandbox.
- **Practice pages:** graded questions beside a chapter (listed in the Practice tab of the Mathematics card on the hub), in three levels, with typed answers marked at Level 1, two hints, and worked solutions; a list finds the questions on one section.
- **Appendices:** reference sheets that belong to no single chapter.
- **Search:** find sections, definitions, examples and exercises from the hub or any page; search loads its local index only when opened.
- **Spaced review:** **Review today** on the home page lists every chapter you have started, most overdue first; the gap grows from 1 day to 1 week to 1 month.
- **Progress you keep:** checklist ticks, worked-solution states, and review days are saved in your browser, and Settings exports or imports them as a file.
- **Every screen:** phone and desktop, light or dark (from your system or Settings), and clean printing.
- **Optional sound:** short, quiet tones for a ticked skill, a worked problem, a lab answer and a finished experiment; off until turned on in Settings, made in the browser with no audio files.

## Getting started

### Use it online

Open the [site](https://unknown-x0.github.io/Autonomy-Technologies/) and start on the home page.

### Run it yourself

Serve the folder and open it through the server:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

## Usage

### Subjects

The home page has one section per semester. Each subject shows its module number, its course parts and, once they exist, its chapters with a study guide and a lab, plus appendices.

| Semester | Code | Subject | Module | Course parts |
| --- | --- | --- | --- | --- |
| 1 | APDR | Algorithms, programming, and data representation | 92313 | Lecture |
| 1 | EEI | Electrical Engineering I | 92315 | Lecture, appendices |
| 1 | MATLAB | Introduction to MATLAB | 92317 | Course (not started yet) |

What exists for each subject is listed on the home page; every guide also has a printable PDF.

### How to study with it

1. Read one section of a guide, then cover its formulas and write them out from memory.
2. Do the matching practice problems, then open **Show answer key** to check.
3. Try the same idea in the lab: predict, say how sure you are, then reveal. After the four fixed challenges, **New challenge** keeps generating fresh ones in most experiments, and **Explore freely** opens the sandbox at any time.
4. Tick the exam checklist as each skill sticks, or press **Log today's review** under the checklist. Ticks and review days are saved in your browser.
5. Start each session on the home page: **Review today** lists every chapter you have started, most overdue first. The gap before a chapter is due again grows with each review: 1 day, then 1 week, then 1 month.

Every page works on phone and desktop, follows your system's light or dark mode (or your choice under Settings, the gear beside **All semesters**), and prints cleanly.

Check anything exam-relevant against your course materials.

## Privacy

Checklist ticks, worked-solution states, review days, and display choices (theme, folded panels, open tabs) are kept in your browser's local storage; **Settings** exports them to a file and imports them back. Nothing is sent anywhere: there are no accounts and no analytics. The site fonts are self-hosted.

## Development

### Search index

The search index is generated from authored pages and checked by `tools/check-guide.py`; `tools/page-check.sh` rebuilds it. To refresh it directly:

```sh
python3 -I tools/build-search.py
```

### Working on a page

The HTML is the single source. After editing a page, one command regenerates its print copy and checks everything a script can check:

```sh
tools/page-check.sh eei/ch1-electrostatic-fields.html
```

It writes the `.tex` with `tools/guide-to-tex.py`, builds the `.pdf` with `latexmk -xelatex` (TeX Live with the New Computer Modern fonts, `environ`, and `tcolorbox`), scans the LaTeX log, renders a contact sheet of every page, runs `tools/check-guide.py` against the page's standard, and probes the page in Chromium and WebKit at three widths in light and dark. Then look at the contact sheet and the screenshots.

Every PDF carries a faint author watermark, and every answer block moves to an Answers section at the end so the questions can be tried first.

### Adding pages

- **A study guide, lab, practice, or appendix page:** start at [docs/STANDARD-INDEX.md](docs/STANDARD-INDEX.md), which names its standards, the reference page to copy and the check to pass. Copy the reference page's `<head>` whole, then point its `og:title`, `og:description` and `og:url` share tags at the new page, so a pasted link shows the page's own preview card. Its hub entry carries `data-added` with the day it goes online, so it shows in the "Recently added" notice for two weeks; the [markup standard](docs/MARKUP-STANDARD.md) says how maths, signs, and diagrams are written.
- **A new semester or subject:** in `index.html`, copy the `<section class="semester">` or `<li class="subject">` block (the templates are in comments there); a new subject also needs its colour family in `css/system.css`. A course part with material gets the class `has`.
- **A release:** add an entry at the top of [about/version-log.html](about/version-log.html) and update [about/how-to-use.html](about/how-to-use.html) if a feature works differently. Commit; once the checks pass on `main`, GitHub Pages updates the site within a minute or two.

### Design

One sign system, modelled on German systematic signage: FAU blue sign fields, square subject code signs in one colour family per subject, a strict grid, no rounded corners or shadows, and motion only where something changed. [DESIGN.md](DESIGN.md) is the full system; `css/system.css` implements it and every page loads it first. The FAU logo is not used; it is a protected trademark.

### Hosting

Published by **GitHub Pages** through `.github/workflows/checks.yml`, with no Jekyll build. Every push and pull request lints the workflows with a pinned, checksum-verified `actionlint`, then runs the quick preset with a fresh check of every input. CI skips PDF-age checks because a fresh checkout dates every file the same. On `main`, the `deploy` job publishes the tracked site files only after the checks pass. The repository must stay public for free Pages hosting. The pages need their `css/`, `js/` and `assets/` folders.

## Tests

```sh
tools/check --level quick
tools/check --changed --base origin/main --dry-run
tools/check --level standard --changed
```

Quick runs markup, fractions, unit tests, search, offline checks, and fact-check hash warnings. CI runs quick with `--no-cache`. Standard adds TeX and PDF builds for changed print pages, browser probes, and the phone lab player. Full adds contact sheets, a wider browser matrix, the WebKit reload probe, and the desktop lab player. Use `tools/check --list` to see the registry and presets.

`--changed` defaults to `origin/main` and includes working-tree changes and untracked files. For shared CSS or JavaScript edits, standard probes the hub plus one guide and one lab per course and runs the phone lab player on the sampled labs. Full covers every page and lab after a shared edit. Use `--only` and `--skip` with comma-separated check IDs and `--pages 'eei/ch2-*.html'` to narrow page checks. Reports, timings, logs, and generated artifacts live under `check-out/`. See the [tooling standard](docs/TOOLING-STANDARD.md#batch-checks) for browser setup and cache details.

`tools/page-check.sh` still runs the per-page authoring pipeline. It will become a wrapper around the runner later.

## Project structure

```text
index.html        Home page: review schedule, semesters, subjects
apdr/ eei/ maths/ One folder per subject: each chapter's guide (the HTML is the single source),
                  its generated .tex and .pdf, its lab, and the subject's appendices
about/            How to use the site, and the version log
css/  js/         Shared by every page of a kind; chapter scripts live in js/<subject>/
tests/            Physics, lab-challenge, generator, progress, and answer-check tests (node --test)
tools/            Offline helpers, not loaded by the site: check, page-check.sh, check-guide.py,
                  guide-to-tex.py, print-sheet.cjs, stack-fractions.py, graph-describe.py,
                  graph-orb.py
docs/             The standards: MARKUP, GUIDE, LAB, PRACTICE, APPENDIX, EXERCISE-SOLUTIONS (withdrawn), TOOLING
assets/           preview.png (the screenshot above), graph-orb.json (written by graph-orb.py)
```

No build step: plain HTML, CSS, and JavaScript, with self-hosted Hanken Grotesk, formulas as plain HTML, and a search index generated from the authored pages.

## Project documents

| File | What it covers |
| --- | --- |
| [PRODUCT.md](PRODUCT.md) | What the site is for and what it must never claim |
| [NOTICE.md](NOTICE.md) | Third-party font attribution and licence |
| [DESIGN.md](DESIGN.md) | The sign system: tokens, type, components, motion |
| [STANDARDS.md](STANDARDS.md) | The rules every change meets |
| [ROADMAP.md](ROADMAP.md) | What is planned next, with an issue per item |
| [docs/](docs/) | What each kind of page contains: markup, guide, lab, practice, appendix, tooling |
| [docs/TEAM-ROLES.md](docs/TEAM-ROLES.md) | Shared agent roles and cross-session handoffs |
| [about/version-log.html](about/version-log.html) | Release history |
| [CONTRIBUTING.md](CONTRIBUTING.md) | How to report a mistake or send a change |
| [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) | Contributor Covenant 2.1 and how to report conduct |
| [SECURITY.md](SECURITY.md) | How to report a vulnerability privately |
| [LICENSE-CONTENT.md](LICENSE-CONTENT.md) | Which licence covers code and which covers study content |

## Contributing

Found a wrong formula or a broken page? Open an issue from the templates; [CONTRIBUTING.md](CONTRIBUTING.md) explains how to report a mistake or send a change.

## License

Code: MIT. See [LICENSE](LICENSE). Study content: CC BY-NC-SA 4.0. See [LICENSE-CONTENT.md](LICENSE-CONTENT.md).
