# From Fundamentals to AI Apocalypse

[![Live site](https://img.shields.io/badge/live%20site-GitHub%20Pages-2ea44f?logo=github)](https://unknown-x0.github.io/Autonomy-Technologies/)
[![Checks](https://github.com/UNKNOWN-X0/Autonomy-Technologies/actions/workflows/checks.yml/badge.svg)](https://github.com/UNKNOWN-X0/Autonomy-Technologies/actions/workflows/checks.yml)
[![JavaScript](https://img.shields.io/badge/JavaScript-vanilla-F7DF1E?logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![License: MIT and CC BY-NC-SA 4.0](https://img.shields.io/badge/license-MIT%20%2B%20CC%20BY--NC--SA%204.0-blue)](LICENSE-CONTENT.md)

Study guides, interactive labs and practice questions for the Autonomy Technologies programme at FAU Erlangen-Nürnberg: programming and algorithms, mathematics, and electrical engineering. Independent study material, not an official FAU publication.

**[Open From Fundamentals to AI Apocalypse →](https://unknown-x0.github.io/Autonomy-Technologies/)** · [What changed](https://unknown-x0.github.io/Autonomy-Technologies/about/version-log.html) · [Report a mistake](https://github.com/UNKNOWN-X0/Autonomy-Technologies/issues/new/choose)

![From Fundamentals to AI Apocalypse](assets/preview.png)

## Features

- **Study guides:** one per chapter, with worked examples, recall checks, practice problems, an exam checklist and a printable PDF. In the PDF the answers sit at the end, so you can try the questions first.
- **Interactive labs:** predict the result, say how sure you are, then reveal it. Most experiments keep making new challenges, and every lab has a free sandbox.
- **Practice pages:** graded questions in three levels, with typed answers checked at Level 1, two hints and full solutions. Every maths chapter has one.
- **Review schedule:** the home page lists the chapters that are due, most overdue first. The gap grows from 1 day to 1 week to 1 month.
- **Search:** find sections, definitions, examples and exercises from any page.
- **Progress you keep:** ticks and review days stay in your browser, and you can export and import them as a file.
- **Every screen:** phone, tablet, desktop and paper, in light or dark mode.

## Getting started

### Use it online

Open the [site](https://unknown-x0.github.io/Autonomy-Technologies/) and choose a chapter on the home page. There is nothing to install and no account.

### Run it yourself

There is no build step. Serve the folder and open `http://127.0.0.1:8000`:

```sh
git clone https://github.com/UNKNOWN-X0/Autonomy-Technologies.git
cd Autonomy-Technologies
python3 -m http.server 8000 --bind 127.0.0.1
```

## Usage

### Subjects

| Semester | Code | Subject | What is there |
| --- | --- | --- | --- |
| 1 | APDR | Algorithms, programming, and data representation | A guide and a lab for each chapter, basic and advanced |
| 1 | EEI | Electrical Engineering I | A guide and a lab for each chapter, and two appendices |
| 1 | MATHS I | Mathematics I | A guide, a lab and a practice page for each chapter |
| 1 | MATLAB | Introduction to MATLAB | Not started yet |

The [roadmap](ROADMAP.md) says what comes next.

### How to study with it

1. Read one section of a guide, then cover its formulas and write them from memory.
2. Solve the practice problems before you open the answers.
3. In the lab, commit to a prediction before you reveal the result.
4. Tick a skill only when you can do it without notes.
5. Start the next session with **Review today** on the home page.

[How to use the site](https://unknown-x0.github.io/Autonomy-Technologies/about/how-to-use.html) explains every feature.

### Where the content comes from

Every page names its sources. The maths pages are written from [openly licensed textbooks](docs/OPEN-SOURCES.md). The APDR and EEI pages are personal study material based on course lectures; APDR is being [rewritten from open sources](https://github.com/UNKNOWN-X0/Autonomy-Technologies/issues/140). Check anything exam-relevant against your own course materials.

## Privacy

Checklist ticks, worked-solution states, review days, and display choices (theme, folded panels, open tabs) are kept in your browser's local storage; **Settings** exports them to a file and imports them back. Nothing is sent anywhere: there are no accounts and no analytics. The site fonts are self-hosted.

## Development

### Working on a page

The site is plain HTML, CSS and JavaScript. Each page's HTML is the single source. After editing a page, one command regenerates its print copy and checks everything a script can check:

```sh
tools/page-check.sh eei/ch1-electrostatic-fields.html
```

It writes the `.tex` with `tools/guide-to-tex.py`, builds the `.pdf` with `latexmk -xelatex` (TeX Live with the New Computer Modern fonts, `environ`, and `tcolorbox`), scans the LaTeX log, renders a contact sheet of every page, runs `tools/check-guide.py` against the page's standard, and probes the page in Chromium and WebKit at three widths in light and dark. Then look at the contact sheet and the screenshots.

The script also rebuilds the search index. To refresh only the index:

```sh
python3 -I tools/build-search.py
```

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

## Project structure

```text
index.html        Home page: review schedule, semesters, subjects
apdr/ eei/ maths/ One folder per subject: each chapter's guide, its generated .tex and .pdf,
                  its lab, its practice page if there is one, and the subject's appendices
about/            How to use the site, and the version log
css/  js/         Shared by every page of a kind; chapter scripts live in js/<subject>/
tests/            Physics, lab-challenge, generator, progress, and answer-check tests (node --test)
tools/            Offline helpers, not loaded by the site: check, page-check.sh, check-guide.py,
                  guide-to-tex.py, print-sheet.cjs, stack-fractions.py, graph-describe.py,
                  graph-orb.py
docs/             The standards: MARKUP, GUIDE, LAB, PRACTICE, APPENDIX, TOOLING and more; start at STANDARD-INDEX.md
assets/           preview.png (the screenshot above), graph-orb.json (written by graph-orb.py)
```

The font, Hanken Grotesk, is self-hosted. Formulas are plain HTML, so they show without JavaScript and in print.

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
