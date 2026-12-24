# Approved open sources

This is the fixed list of books that new maths pages under `maths/` may be written from. Use only these sources, at the version shown, and cite them with the IDs below. To add, remove or change the version of a source, open a PR that changes this file, after checking its licence on the publisher's own site.

Licences checked: 2026-12-24 (#136). This is a reading of public licence texts, not legal advice.

## Rules

- **Site licence:** every page is published under CC BY-NC-SA 4.0 (see [LICENSE-CONTENT.md](../LICENSE-CONTENT.md)). The site stays non-commercial, with no ads, sponsor links or paid access, because several sources are NonCommercial.
- **Write, don't copy:** each page is an adaptation in our own words, with our own examples, exercises and numbering. Figures are redrawn, never copied.
- **Credit on every page:** the "Sources and licence" note lists each source used, its licence with a link, and a "Changes:" line. A shared credits page doesn't replace the note on the page.
- **Clean room:** authors work from these sources only. Before a page is published, a reviewer compares it against the withdrawn course material in the private copy and rewrites any overlap in structure, examples or wording.
- **Register:** every published file is listed in [SOURCES.json](SOURCES.json) before it ships. `tools/check-sources.py` enforces this.
- **3.0 sources:** CC BY-NC-SA 3.0 sources are published onward under CC BY-NC-SA 4.0. Section 4(b) of the 3.0 licence allows a later version with the same elements.

## Use these

| ID | Book | Version | Licence | Use for |
|---|---|---|---|---|
| SUN | Sundstrom, *Mathematical Reasoning: Writing and Proof* ([book](https://gvsuoer.github.io/sundstrom-textbook/frontmatter.html)) | Version 3, March 2020 (PreTeXt) | CC BY-NC-SA 3.0 | Logic, sets, proof, induction, functions (injective and surjective) |
| OSA | OpenStax, *College Algebra 2e* ([book](https://openstax.org/books/college-algebra-2e)) | 2021-12-21 | CC BY-NC-SA 4.0 | Numbers, inequalities, sequences and sums, binomial theorem |
| OSP | OpenStax, *Precalculus 2e*, Abramson et al. ([book](https://openstax.org/books/precalculus-2e)) | 2021-12-21 | CC BY-NC-SA 4.0 | Functions, polynomials, exponentials and logarithms, trigonometry, polar form, complex numbers |
| OSC2, OSC3 | OpenStax, *Calculus Volume 2* and *Volume 3* ([Vol. 2](https://openstax.org/books/calculus-volume-2), [Vol. 3](https://openstax.org/books/calculus-volume-3)) | 2016-03-30 | CC BY-NC-SA 4.0 | Taylor series for Euler's formula (Vol. 2 §6.3–6.4); vectors, lines and planes, cross product (Vol. 3 §2.1–2.5) |
| SZ | Stitz and Zeager, *Precalculus* ([LibreTexts](https://math.libretexts.org/Bookshelves/Precalculus/Precalculus_(Stitz-Zeager))) | 3rd corrected edition, 4 July 2013 (not the renumbered 2024 edition) | CC BY-NC-SA 3.0 | Second source for functions, binomial theorem, complex zeros, matrices |
| LEB | Lebl, *Basic Analysis I* ([book](https://www.jirka.org/ra/)) | v6.3, 15 May 2026 | CC BY-NC-SA 4.0 (dual-licensed; we use this one) | Numbers and inequalities. Mark derivatives as such |
| KUT | Kuttler, *A First Course in Linear Algebra*, Lyryx edition ([LibreTexts](https://math.libretexts.org/Bookshelves/Linear_Algebra/A_First_Course_in_Linear_Algebra_(Kuttler))) | LibreTexts copy | CC BY 4.0 | Linear systems, matrices, determinants, vectors, linear maps, eigenvalues, complex numbers (ch. 6) |
| AUS | Austin, *Understanding Linear Algebra* ([book](https://davidaustinm.github.io/ula/ula.html)) | 2023 update | CC BY 4.0 | Second source for linear algebra: eigenvalues, orthogonality, least squares |
| BEC | Beck, Marchesi, Pixton and Sabalka, *A First Course in Complex Analysis* ([book](https://matthbeck.github.io/complex.html)) | v1.6, August 2025 or later only | CC BY 4.0 | Complex exponential, sine and cosine; further reading for the proof of the Fundamental Theorem of Algebra |
| OLP | Open Logic Project ([about](https://openlogicproject.org/about/)) | current build | CC BY 4.0 | Cross-check for logic and sets |

## Check before use

| ID | Book | Why |
|---|---|---|
| NIC | Nicholson, *Linear Algebra with Applications* ([LibreTexts](https://math.libretexts.org/Bookshelves/Linear_Algebra/Linear_Algebra_with_Applications_(Nicholson))) | Listed as CC BY-NC-SA 4.0 on LibreTexts only; the publisher's site could not be reached. Needed for one result at most (orthogonal maps preserve length), which we can prove ourselves |

Two other licence checks are still open. Confirm both before the first page that uses these sources is published:

- **KUT:** check the Lyryx PDF's own licence line.
- **SZ:** the 2013 PDF prints no licence line. The evidence is the LibreTexts licence tag and the authors' archived licence badge.

## Do not adapt

| Book | Licence | Why |
|---|---|---|
| Hefferon, *Linear Algebra* | CC BY-SA 3.0 US or GFDL | Share-alike without NonCommercial: it can't be combined into a CC BY-NC-SA page. Link as further reading only |
| Hammack, *Book of Proof* | CC BY-NC-ND 4.0 | No derivatives. Link as further reading only |
| Any course's lecture notes, exercise sheets or solutions | All rights reserved | Not an open source. Never a source for public pages, unless the author gives written permission (recorded as `permission` in SOURCES.json) |

## Credit template

Put this at the bottom of every page, filled in:

> **Sources and licence.** Written for this site in our own words, with our own examples and exercises. Standard results as presented in *Book title* by Author (Licence, link)[; *Book 2* …]. Changes: results restated, new examples, exercises, figures and layout; no text copied. This page is licensed CC BY-NC-SA 4.0.
