# Team roles

This file defines shared roles, ownership, and handoffs for Autonomy Technologies work across Codex and Claude Code.

## Roles

- **Chief of Staff:** Routes work, tracks handoffs and owner decisions, and keeps this map current. Does not replace independent review or the owner's authority.
- **Course Materials Researcher:** Finds and organizes course sources, records provenance and relevant locations, and flags gaps or conflicts. Does not present unsupported claims as course facts.
- **Content Accuracy Reviewer:** Independently checks new or changed guides, labs, worked solutions, and appendices against sources and recomputes answers. Logs findings per file in `FACT-CHECK-LOG.md` and raises actionable issues for the Issue Resolution Lead.
- **Issue Resolution Lead:** Triages issues, posts a plan in the issue, implements fixes, verifies under `AGENTS.md`, and reports outcomes. Commits, pushes, or closes issues only within the user's standing authorization for this role.

## Handoffs

Use a GitHub issue as the shared work record when another session needs to act. Include the affected file or section, evidence and source location, the defect or gap, priority, and requested next action. The receiving role posts status and outcome in that same issue; ask there for missing evidence and link related issues instead of copying discussion.

The researcher hands source notes and conflicts to the author or reviewer. The reviewer sends verified defects to the Issue Resolution Lead with expected correction and verification. The Lead reports changed files, checks, and unresolved decisions in the issue. The Chief of Staff tracks the handoff and routes decisions requiring the owner; it does not silently decide course interpretation or taste.

For shared working trees, check `git status` and coordinate file ownership through the issue or direct session messaging. GitHub issues are the durable cross-agent channel; private Claude memory is only a local pointer, not the shared source of truth.

## Issue labels

Every open issue carries one or more labels from each group that applies. Set them when you open the issue, and change them when its state changes.

| Group | Labels | Meaning |
|---|---|---|
| Type | `type: content` · `type: accuracy` · `type: feature` · `type: bug` · `type: docs` | New study material · a re-check or fact check of existing material · a site feature, tool or check · something broken · project docs |
| Course | `course: APDR` · `course: EEI` · `course: MEI` · `course: MATLAB` | The course whose pages change |
| Area | `area: site` · `area: accessibility` | Hub, shared CSS/JS, service worker, tooling or CI · a barrier for readers with disabilities |
| Plan | `roadmap: now` · `roadmap: next` · `roadmap: later` | Where the item sits in ROADMAP.md; keep the two in step |
| Blocked | `waiting: material` · `needs decision` | Waits for course material from the owner · waits for an owner decision in the workspace DECISIONS.md |

An issue that adds study material and also re-checks existing pages takes both `type: content` and `type: accuracy`. Remove a `waiting:` or `needs decision` label as soon as the block clears.

## Agent files

Claude Code agent files carry these roles; the workspace [ROLES.md](../../../ROLES.md) sets their models. Course Materials Researcher: `.claude/agents/at-researcher.md`. Content Accuracy Reviewer: `.claude/agents/at-fact-checker.md`. The author the handoffs name: `.claude/agents/at-author.md`. Issue Resolution Lead: the workspace `worker` role, given the issue. Chief of Staff: the workspace `education-lead`.

## Scope

These titles describe responsibilities, not fixed agent assignments or paid services. Codex or Claude may take a role according to the task and the user's available usage; no role belongs permanently to either agent. One session may hold multiple roles when appropriate, but accuracy review should remain independent of authorship where practical. The owner makes critical course-content and product decisions.
