# Source profiles

Where a page's content may come from decides its source note, whether it may have a slips block, and which originality rules apply. There are two profiles. A page names its profile on its body, `<body data-source="notes">` or `<body data-source="open">`. It must agree with the path, `maths/` is `open` and every other subject `notes` (SRC-B2); on a page that names neither, the path decides which rules apply. The source note itself is required by [CORE-H10](CORE-STANDARD.md#files-and-hub-h). Rule format, levels and statuses: [STANDARD-INDEX.md](STANDARD-INDEX.md#how-rules-are-written). The book list is data and stays in [OPEN-SOURCES.md](OPEN-SOURCES.md).

| | `notes` | `open` |
|---|---|---|
| Applies to | `apdr/`, `eei/`, `matlab/` | `maths/` |
| Authority for scope, notation, signs | the current lecture notes | the approved books, at the versions in OPEN-SOURCES.md |
| Source note | the course-notes note (SRC-N2) | the credit note "Sources and licence" (OS-1) |
| "Slips in the notes" block | allowed, only for verified slips | not allowed |
| Register kind in `docs/SOURCES.json` | `uncleared` until its audit | `licensed` |
| Originality rules | not applicable | OS-1 to OS-6 |

## Both profiles

| ID | Rule | Level | Check | Status | Good | Bad |
|---|---|---|---|---|---|---|
| SRC-B1 | The page is written in your own words with your own examples and exercises. No text passage, figure or exercise sheet of the source is copied; figures are redrawn | review | reviewer | review | a redrawn figure | a pasted table |
| SRC-B2 | `data-source` is `notes` or `open` and agrees with the page's path and register entry | error | `check-guide.py`; the register kind is compared for `open` pages only, which must be `licensed` | now | `data-source="open"` in `maths/` | `notes` in `maths/` |

## Profile `notes` (APDR, EEI, MATLAB)

| ID | Rule | Level | Check | Status | Good | Bad |
|---|---|---|---|---|---|---|
| SRC-N1 | The current lecture notes are the authority for scope, notation and sign conventions. Where the notes are inconsistent, follow the definition and point to the slips list | review | reviewer against the notes | review | the notes' symbol σ<sub>A</sub> | a symbol the notes do not use |
| SRC-N2 | The source note says: personal study guide, based on the course's lecture notes, written in your own words, no lecture pages or figures reproduced, not an official FAU publication, check course details against the current notes. A lab carries the same note | error | `check-guide.py`; each point is found by its key phrase; an appendix may call itself a personal reference | now | the note from the reference page | "Sources and licence" on an APDR page |
| SRC-N3 | A result the notes do not state is added only when it follows directly from the notes' own relations, and the text says so: "(This rule follows directly from …; the notes only mention …)" | review | reviewer | review | the sentence above | an unmarked extra rule |
| SRC-N4 | The slips block `#slips`, headed exactly "Slips in the notes", exists only when verified slips exist | error | `check-guide.py` (heading; a missing block is a warning) | now | one verified slip, block present | block of guesses |
| SRC-N6 | Each slip entry cites the printed page, was checked against the rendered notes and never rests on text extraction alone. Every place the guide silently corrects the notes has an entry. An uncertain slip is worded as uncertain, and an error is told apart from a notation clash | review | reviewer | review | "p. 14: reads …; for the next step it must be …" | a slip found only in extracted text |
| SRC-N5 | No invented statistics, exam claims or "this always comes up". The self-check is framed as chapter learning goals | review | reviewer | review | "You can compute …" | "this is always on the exam" |

## Profile `open` (maths): original work

New maths pages are written only from the books in [OPEN-SOURCES.md](OPEN-SOURCES.md), "Use these", at the versions listed. Changing that list takes its own PR, after the licence is checked on the publisher's site. The site stays non-commercial, with no ads, sponsor links or paid access, because several sources are NonCommercial; a page is licensed CC BY-NC-SA 4.0, and a CC BY-NC-SA 3.0 source is published onward under 4.0 (section 4(b) of the 3.0 licence).

| ID | Rule | Level | Check | Status | Good | Bad |
|---|---|---|---|---|---|---|
| OS-1 | The page ends with a "Sources and licence" credit note built from the credit template in OPEN-SOURCES.md: each source used with its licence and a link, a "Changes:" line, and the page licence. A shared credits page does not replace it | error | `check-guide.py`: heading and "Changes:" | now | the filled template | one line "see credits" |
| OS-2 | Every source is cited by its OPEN-SOURCES ID at the listed version. The page's `<meta name="sources" content="OSP, BEC">` names the same IDs as the credit note | error | `check-guide.py` parses the meta and the note | now | meta `OSP, BEC, OSC2` and a note naming the same three | a note naming a book the meta lacks |
| OS-3 | No ID from "Check before use" or "Do not adapt". An ID with an open licence check (KUT, SZ) is used only after the check is recorded in OPEN-SOURCES.md | error | `check-guide.py`; it reads the meta and the source note; that the KUT and SZ licence check is recorded is the reviewer's | now | OSP | NIC, Hefferon |
| OS-4 | Every published path is in `docs/SOURCES.json` with kind `licensed`; `maths/**` is never `uncleared`. An unregistered file fails the check today, and `block` is already the effective setting for `maths/` because nothing there is `uncleared` | error | `tools/check-sources.py` | now | `maths/**` licensed | a new file outside every entry |
| OS-5 | Before publishing, a reviewer other than the author checks the page's originality (structure, order, examples, numbers, wording) against other known material on the topic and against the book exercises used, rewrites any overlap, and logs the review with reviewer and date in FACT-CHECK-LOG.md | warning | reviewer | review | log row "originality review: …, <date>" | author reviewing their own page |
| OS-6 | No notes-profile wording on an open page: no FAU source note, no `#slips` block, no "the lecture notes" as authority, no exercise or figure taken from them | error | `check-guide.py`; it looks for `#slips` and for "lecture notes" or "lecture slides"; exercises and figures are the reviewer's | now | scope from OSP | "the notes print …" |
