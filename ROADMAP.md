# Roadmap

Open directions for the study site. Each item leaves this file when it ships and becomes a version-log entry; git keeps finished plans. Every item has an issue with its plan.

## Direction

Cover the whole Autonomy Technologies degree, semester by semester, with material that makes recall and exam practice the default: guides to read and test yourself on, labs to predict and check. Stay static, public, and free to host on GitHub Pages, with progress kept in the student's own browser.

### Milestones

Each [milestone](https://github.com/UNKNOWN-X0/Autonomy-Technologies/milestones) is the version that ships its issues. Now, Next and Later below say what comes first; the milestone says what ships together.

| Version | What it gives you | Issues |
| --- | --- | --- |
| [v3.3.2 Maths I tidy-up](https://github.com/UNKNOWN-X0/Autonomy-Technologies/milestone/1) | The last small rule breaks in the maths pages are gone | [#235](https://github.com/UNKNOWN-X0/Autonomy-Technologies/issues/235) |
| [v3.4.0 APDR part 1: computers and data](https://github.com/UNKNOWN-X0/Autonomy-Technologies/milestone/2) | New Chapters 1 to 5, each with a guide, a lab and a practice page | [#232](https://github.com/UNKNOWN-X0/Autonomy-Technologies/issues/232), [#234](https://github.com/UNKNOWN-X0/Autonomy-Technologies/issues/234), [#236](https://github.com/UNKNOWN-X0/Autonomy-Technologies/issues/236) |
| [v3.5.0 APDR part 2: programming](https://github.com/UNKNOWN-X0/Autonomy-Technologies/milestone/3) | New Chapters 6 to 12: Python, functions, collections, recursion, testing, classes and Git | [#237](https://github.com/UNKNOWN-X0/Autonomy-Technologies/issues/237) |
| [v3.6.0 APDR part 3: algorithms and data structures](https://github.com/UNKNOWN-X0/Autonomy-Technologies/milestone/4) | New Chapters 13 to 17: efficiency, sorting, trees, graphs and hash maps | [#238](https://github.com/UNKNOWN-X0/Autonomy-Technologies/issues/238) |
| [v3.7.0 APDR advanced chapters, part 1](https://github.com/UNKNOWN-X0/Autonomy-Technologies/milestone/5) | New Chapters 2a, 4a, 5a, 8a, 9a, 11a and 11b | [#239](https://github.com/UNKNOWN-X0/Autonomy-Technologies/issues/239) |
| [v3.8.0 APDR advanced chapters, part 2](https://github.com/UNKNOWN-X0/Autonomy-Technologies/milestone/6) | New Chapters 11c, 13a, 14a, 15a, 16a and 17a; all of APDR is cleared | [#240](https://github.com/UNKNOWN-X0/Autonomy-Technologies/issues/240), [#140](https://github.com/UNKNOWN-X0/Autonomy-Technologies/issues/140) |
| [v3.9.0 EEI rebuilt, every source cleared](https://github.com/UNKNOWN-X0/Autonomy-Technologies/milestone/7) | EEI Chapters 1 to 5 under the new page rules, and no uncleared file on the site | [#241](https://github.com/UNKNOWN-X0/Autonomy-Technologies/issues/241), [#141](https://github.com/UNKNOWN-X0/Autonomy-Technologies/issues/141), [#138](https://github.com/UNKNOWN-X0/Autonomy-Technologies/issues/138), [#134](https://github.com/UNKNOWN-X0/Autonomy-Technologies/issues/134) |
| [Semester 1: new course material](https://github.com/UNKNOWN-X0/Autonomy-Technologies/milestone/8) | EEI Chapter 6 and MATLAB, when the course delivers them | [#79](https://github.com/UNKNOWN-X0/Autonomy-Technologies/issues/79), [#12](https://github.com/UNKNOWN-X0/Autonomy-Technologies/issues/12) |
| [v4.0.0 Semester 2](https://github.com/UNKNOWN-X0/Autonomy-Technologies/milestone/9) | The semester 2 subjects get their hub rows and first pages | [#13](https://github.com/UNKNOWN-X0/Autonomy-Technologies/issues/13) |

Every issue has a `type:` label, a `course:` label when it belongs to one course, one or two `area:` labels for the part of the project, and a `roadmap:` label that matches its section here. `waiting: material` means the course has not supplied the material yet; `blocked` means another issue, a PR or a reply comes first.

## Now

**APDR by topic: new Chapters 1 and 2** (stated 2026-12-31, [#232](https://github.com/UNKNOWN-X0/Autonomy-Technologies/issues/232)). APDR followed the lecture weeks, so some topics were split and some chapters held two. It is written again from open sources in 17 main and 13 advanced chapters that follow the topics. The first two are Algorithms and computers, and Logic and circuits. *Done when* both are live with a guide, a lab and a practice page, and the old Chapter 2 forwards to them.

**The rule question in every new lab** (stated 2026-12-31, [#234](https://github.com/UNKNOWN-X0/Autonomy-Technologies/issues/234)). A lab should ask which named rule explains each result, but nothing checks it. *Done when* the checker fails a new lab without the question.

**Source clearance for APDR and EEI** (stated 2026-12-24, [#140](https://github.com/UNKNOWN-X0/Autonomy-Technologies/issues/140) and [#141](https://github.com/UNKNOWN-X0/Autonomy-Technologies/issues/141), part of [#134](https://github.com/UNKNOWN-X0/Autonomy-Technologies/issues/134)). The worked solutions are withdrawn. APDR is being rewritten from open sources; the EEI guides and labs stay while the lecturers' replies are awaited. *Done when* every APDR and EEI file is registered, none is uncleared and the source check blocks a release that breaks this.

## Next

**APDR by topic: Chapters 3 to 12** (stated 2026-12-31, [#236](https://github.com/UNKNOWN-X0/Autonomy-Technologies/issues/236) and [#237](https://github.com/UNKNOWN-X0/Autonomy-Technologies/issues/237)). Numbers and memory, then programming in Python. *Done when* each chapter is live with its practice page and has no recorded rule break.

**Maths: the last small rule breaks** (stated 2026-12-31, [#235](https://github.com/UNKNOWN-X0/Autonomy-Technologies/issues/235)). The checker's baseline still lists 108 on 11 pages. *Done when* no maths page has an entry in it.

**Electrical Engineering I: the rest of the course** (stated 2026-12-14, [#79](https://github.com/UNKNOWN-X0/Autonomy-Technologies/issues/79)). Chapters 1 to 5 have guides and labs checked against the course slides. The lectures have reached Chapter 5, so the rest waits for the course. *Done when* each chapter the course delivers has a guide and a lab checked against its slides.

**Introduction to MATLAB course material** (stated 2026-11-19, [#12](https://github.com/UNKNOWN-X0/Autonomy-Technologies/issues/12)). The only semester 1 subject without pages. The course starts around 20 February 2027; its form is decided once the material is known. *Done when* the subject has a hub row and pages for the material the course supplies, fact-checked against it.

## Later

**APDR by topic: Chapters 13 to 17 and the advanced chapters** (stated 2026-12-31, [#238](https://github.com/UNKNOWN-X0/Autonomy-Technologies/issues/238), [#239](https://github.com/UNKNOWN-X0/Autonomy-Technologies/issues/239) and [#240](https://github.com/UNKNOWN-X0/Autonomy-Technologies/issues/240)). Algorithms and data structures first, then the thirteen advanced chapters, which build on them. *Done when* every old APDR page forwards to a new one and all of APDR is cleared.

**EEI Chapters 1 to 5 under the new page rules** (stated 2026-12-31, [#241](https://github.com/UNKNOWN-X0/Autonomy-Technologies/issues/241)). They were written before the page rules for beginners. The source question ([#141](https://github.com/UNKNOWN-X0/Autonomy-Technologies/issues/141)) decides whether they are revised or rewritten. *Done when* every EEI page passes the page rules and is cleared.

**Semester 2** (stated 2026-11-19, [#13](https://github.com/UNKNOWN-X0/Autonomy-Technologies/issues/13)). System-level Programming (92328), Mathematics II (62767), Machine Learning for Engineers I (95067), Electrical Engineering II (92316), and the Electrical Engineering Laboratory (92319). Electrical Engineering II continues its semester 1 colour family. *Done when* each subject has a hub row and pages for its supplied material.

## Not planned

**Accounts, server sync, or analytics.** Progress stays in the browser, with export and import as the backup; the site stays static and private.

**The FAU logo.** It is a protected trademark; the site is not an official FAU publication.
