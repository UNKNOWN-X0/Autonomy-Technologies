# Approved open sources

This is the list of approved sources for maths pages and rebuilt APDR pages. Use the versions shown and cite each source by its ID. To add, remove or change the version of a source, open a PR that changes this file after checking its licence on the publisher's own site.

Maths licences checked 2026-12-24 (#136). The checks here are a reading of public licence texts, not legal advice.

## Rules

The originality rules (credit note, approved IDs, register, review before publishing, own words, site licence) are OS-1 to OS-6 in [SOURCE-PROFILES.md](SOURCE-PROFILES.md#profile-open-original-work). CC BY-NC text without ShareAlike is acceptable. Write examples and code for the page and leave out code under other licences. MIT OpenCourseWare slides contain third-party figures outside the course licence. Draw every figure for the page.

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

### Computing sources (APDR)

Licences checked 2026-12-30.

| ID | Book | Version | Licence | Use for |
|---|---|---|---|---|
| FAX | *forall x: Calgary* ([book](https://forallx.openlogicproject.org/)) | Calgary edition | CC BY 4.0 | Logic, truth tables |
| KUP | Kuphaldt, *Lessons in Electric Circuits*, vol. IV Digital ([book](https://www.ibiblio.org/kuphaldt/electricCircuits/Digital/)) | Vol. IV Digital | CC BY 4.0 | Number systems, gates, Boolean algebra |
| MITL | MIT OpenCourseWare [6.100L](https://ocw.mit.edu/courses/6-100l-introduction-to-cs-and-programming-using-python-fall-2022/) | Fall 2022 | CC BY-NC-SA 4.0 | Algorithms, Python |
| MITC | MIT OpenCourseWare [6.004](https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/) | Spring 2017 | CC BY-NC-SA 4.0 | Encodings, gates, timing, multiplication |
| MITD | MIT OpenCourseWare [6.111](https://ocw.mit.edu/courses/6-111-introductory-digital-systems-laboratory-spring-2006/) | Spring 2006 | CC BY-NC-SA 4.0 | Binary arithmetic, glitches |
| MITP | MIT OpenCourseWare [6.172](https://ocw.mit.edu/courses/6-172-performance-engineering-of-software-systems-fall-2018/) | Fall 2018 | CC BY-NC-SA 4.0 | Bit operations |
| MITK | MIT OpenCourseWare [6.087](https://ocw.mit.edu/courses/6-087-practical-programming-in-c-january-iap-2010/) | IAP 2010 | CC BY-NC-SA 4.0 | C operators |
| THP | Downey, *Think Python* ([book](https://allendowney.github.io/ThinkPython/)) | 3rd edition | CC BY-NC-SA 4.0 | Python, kinds of error |
| CPH | Laaksonen, *Competitive Programmer's Handbook* ([draft](https://cses.fi/book/book.pdf)) | Draft of 3 July 2018 | CC BY-NC-SA 4.0 ([README](https://github.com/pllk/cphb#readme)) | Modular integers, shifts |

KUP Chapter 2 has two errors. `011` in three-bit two's complement is +3, and the four-bit range is −8 to 7.

## Check before use

| ID | Book | Why |
|---|---|---|
| NIC | Nicholson, *Linear Algebra with Applications* ([LibreTexts](https://math.libretexts.org/Bookshelves/Linear_Algebra/Linear_Algebra_with_Applications_(Nicholson))) | Listed as CC BY-NC-SA 4.0 on LibreTexts only; the publisher's site could not be reached. Needed for one result at most (orthogonal maps preserve length), which we can prove ourselves |

Licence evidence for KUT, checked 2026-12-24 on the public LibreTexts pages (Chapter 5 rebuild, #147): the book's landing page says it is shared under a CC BY 4.0 licence and was authored, remixed or curated by Ken Kuttler (Lyryx), and its metadata tags read `license:ccby` and `licenseversion:40`, with the source given as lyryx.com/first-course-linear-algebra. The section 4.7 page repeats the CC BY 4.0 statement. Only the text is used: the cover image is CC BY-SA 4.0 and is not reused. NIC is not used for Chapter 5; the Cauchy-Schwarz inequality is taken from KUT Theorem 4.7.1 instead.

Two other licence checks are still open. Confirm both before the first page that uses these sources is published:

- **KUT:** checked 2026-12-24 (#148): the LibreTexts book page states "shared under a CC BY 4.0 license" (tags `license:ccby`, `licenseversion:40`; author Ken Kuttler, Lyryx edition), and the Lyryx 2023-B-D edition on BCcampus lists CC BY 4.0. The Lyryx PDF's own front matter was not opened, so KUT is used from the LibreTexts copy only. One older Internet Archive record of the 2014 edition carries a different label; we do not use that edition.
- **SZ:** the 2013 PDF prints no licence line. The evidence is the LibreTexts licence tag and the authors' archived licence badge.

## Do not adapt

| Book | Licence | Why |
|---|---|---|
| Hefferon, *Linear Algebra* | CC BY-SA 3.0 US or GFDL | Share-alike without NonCommercial: it can't be combined into a CC BY-NC-SA page. Link as further reading only |
| Hammack, *Book of Proof* | CC BY-NC-ND 4.0 | No derivatives. Link as further reading only |
| Any course's lecture notes, exercise sheets or solutions | All rights reserved | Not an open source. Never a source for public pages, unless the author gives written permission (recorded as `permission` in SOURCES.json) |

## Facts only

You may link to official documentation for Python 3.14, NumPy, C, LLVM and Rust and restate its facts in your own words. These references need no ID. Leave the documentation's text and code in the original. For a topic without an open source, derive the result yourself and check it by running it. Closed pages may be named as further reading only.

## Credit template

Fill in this note at the bottom of every open-profile maths or APDR page. Use each source's uppercase ID as a separate word.

> **Sources and licence.** Written for this site in our own words, with our own examples and exercises. Standard results as presented in *Source title* by Author (ID, licence, link)[; *Source 2* …]. Changes: results restated, new examples, exercises, figures and layout; no text copied. This page is licensed CC BY-NC-SA 4.0.
