# Project instructions

This file follows the [Project AGENTS standard](../../STANDARDS.md#project-agents-standard)
and supplements the shared rules in [workspace AGENTS.md](../../AGENTS.md). It records
verified project-specific facts. See [ADD-ONS.md](../../ADD-ONS.md)
for the complete workspace add-on inventory and upkeep notes; it is a catalog,
not a separate workflow guide.

## Project data

- **Graphify:** This repository has a persistent index at `graphify-out/graph.json`. Follow the workspace [Graphify graph standard](../../STANDARDS.md#graphify-graph-standard).
- **Archify:** Diagrams for this repository belong in its `.archify/` folder. Follow the workspace [Archify diagram standard](../../STANDARDS.md#archify-diagram-standard); HTML diagrams are snapshots.
- **Standards:** [STANDARDS.md](STANDARDS.md) holds this project's rules, lessons, checks, and definition of done; [DESIGN.md](DESIGN.md) is the visual authority and [PRODUCT.md](PRODUCT.md) the product truth. For any study page, start at [docs/STANDARD-INDEX.md](docs/STANDARD-INDEX.md): it names the page type, source profile, standards and check command. Read those before changing a page, the hub, the rail, or a lab.

## Local workflow

- **Tests:** `tools/check --level quick` runs the CI checks locally. Use `tools/check --changed --dry-run` to review the standard plan. Unit tests alone are `node --test tests/*.test.js`, also registered in the workspace `scripts/test-all.sh`.
- **Pages:** the HTML is the single source. After changing a page, `python3 -I tools/stack-fractions.py <page>` for any quotient still written with "/", then `tools/page-check.sh <page>` (regenerates the `.tex` and `.pdf`, checks the page, probes it) must pass. The script will become a runner wrapper later. Never commit a `.tex` or `.pdf` you did not regenerate.
- **Graph refresh:** run `scripts/refresh-graph.sh --changed` from the Developer workspace; it holds this project's full refresh command (the one home for it). Plain `graphify update .` is not enough: it skips `tools/graph-describe.py` (plain-English node notes) and `tools/graph-orb.py` (the home-page orb layout). `graph-orb.py` runs without `-I` on purpose, because it needs numpy from the user site-packages, which `-I` hides. Hand-written community names live in `graphify-out/.graphify_labels.json`; `graph-describe.py` lists any community still unnamed (STANDARDS.md, Graph).
- **Browser checks:** the workspace smoke suite finds every page under `apdr/`, `eei/` and `maths/` on disk; `page-check.sh` runs the probe for one page, and `npm run labs` in `BrowserTests` plays every lab (about 40 minutes; run after a lab change). Probe scripts and screenshots go in the session scratchpad, never in the repository.
- **Shared working tree:** another agent session may be editing this repository at the same time. Before committing, read `git diff` hunk by hunk and stage only your own changes, and say what you left out.
- **Releases:** a change students can see adds an entry at the top of `about/version-log.html`; `about/how-to-use.html` describes the current features.
- **Source clearance:** follow the [Source clearance standard](STANDARDS.md#source-clearance) and [docs/SOURCE-PROFILES.md](docs/SOURCE-PROFILES.md), and register published paths in `docs/SOURCES.json`.

## Agents

This project's specialists live in `.claude/agents/` and run on the tiers in the workspace [ROLES.md](../../ROLES.md); the department lead hands them work.

- `at-author`: Author of Autonomy-Technologies study material: guides, labs, exercise solutions and appendices. Use to write or extend a page from source notes, following [docs/STANDARD-INDEX.md](docs/STANDARD-INDEX.md).
- `at-fact-checker`: Content Accuracy Reviewer (docs/TEAM-ROLES.md). Use to verify new or changed guides, labs, worked solutions and appendices: recompute every number, run every code example, check every answer against its question.
- `at-researcher`: Course Materials Researcher (docs/TEAM-ROLES.md). Use to find and organise course sources for a guide, lab or worked solution: provenance, page or slide locations, gaps and conflicts.
