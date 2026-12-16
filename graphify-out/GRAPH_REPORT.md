# Graph Report - Autonomy-Technologies  (2026-12-16)

## Corpus Check
- 143 files · ~730,159 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 12 file(s) not represented in the graph (top: .css 5, (none) 4, .woff2 1)

## Summary
- 2113 nodes · 3919 edges · 122 communities (107 shown, 15 thin omitted)
- Extraction: 88% EXTRACTED · 12% INFERRED · 0% AMBIGUOUS · INFERRED: 475 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `f570bbe7`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- capacitorBench
- Site look: design rules
- stack-fractions.py
- APDR 3 lab: number formats
- APDR 12a lab: Boolean algebra
- MEI 1 lab: logic and sets
- EEI 1 formulas
- APDR 34a lab: floating-point representation
- Lab engine (all labs)
- APDR 2 lab: computers and logic
- APDR 2 guide: lecture source
- APDR 2 guide: topics
- nav.js
- APDR 4 lab: floating point
- MEI formula parser
- Helper notes for AI agents
- Saved question: hosting
- Saved question: learner journey
- re
- Hover tooltips
- Home page design brief
- Concept map
- EEI lab design brief
- Site preview picture
- Course overview: subjects and pages
- APDR 4 formulas
- APDR 3 formulas
- guide-to-tex.py
- MEI 2 lab: real numbers
- Agent instructions
- ch56-lab.js
- APDR 5 lab: memory
- MEI 4 lab: complex numbers
- MEI 1 formulas
- MEI 3 lab: mappings
- Heading effects and reading chip
- mei-ch2-physics.test.js
- MEI 2 formulas
- MEI 3 formulas
- Study guide rules
- EEI 2 lab: currents and resistance
- search.js
- Project roadmap
- Project docs map
- Product truth
- APDR 2 lab: NAND gate models
- apdr/ch5-physics.js
- Page check script
- Home page orb
- Tooling rules
- Worked-solutions rules
- EEI 2 formulas
- MEI 4 formulas: complex arithmetic
- Recently added notice
- ref_node_assert
- Appendix rules
- EEI 3 lab: DC network experiments
- mei/ch6-lab.js
- Tooling: guide checker
- APDR 7 physics: a small Python interpreter
- EEI 3 physics: DC network formulas
- APDR 6 physics: Python semantics and traces
- APDR 6 lab: Python step-by-step experiments
- APDR 7 lab: frames, lists and aliasing
- Generated lab challenge tests
- fieldPlayground
- Lab challenge tests
- eei/ch4-lab.js
- APDR Chapter 9 lab
- deploy
- eei/ch5-lab.js
- APDR Chapter 8 lab
- Saved progress and review schedule
- APDR Chapter 8 recursion and dictionaries
- EEI Chapter 1 physics tests
- guide.js
- APDR 11 inheritance lab
- APDR Chapter 10 lab
- build-search.py
- Fact-check log
- Tree
- ch7a-physics.js
- ch89a-physics.js
- Lab standard
- mei/ch5-physics.js
- .block
- interfaceBench
- mount
- mount
- apdr-ch1011a-physics.test.js
- ref_node_path
- Team roles
- index.js
- CONTRIBUTING.md
- eei-ch5-physics.test.js
- mei/ch6-physics.js
- bug-report.yml
- sw.js
- ch12-physics.js
- content-error.yml
- feature-request.yml
- Contributor Covenant Code of Conduct
- print-sheet.cjs
- eei-ch3-physics.test.js
- mei/ch5-lab.js
- eei-ch4-physics.test.js
- contact_links
- show
- ref_node_fs
- pull_request_template.md
- eei-ch2-physics.test.js
- gaussCylinder
- networks
- COORD
- mei-ch1-physics.test.js
- mei-ch3-physics.test.js
- Markup and notation standard
- apdr-ch56-physics.test.js
- apdr-ch4-physics.test.js

## God Nodes (most connected - your core abstractions)
1. `run()` - 32 edges
2. `fieldPlayground()` - 27 edges
3. `Components` - 26 edges
4. `PyError()` - 22 edges
5. `fmt()` - 21 edges
6. `exec()` - 19 edges
7. `update()` - 18 edges
8. `evalE()` - 18 edges
9. `capacitorBench()` - 17 edges
10. `queue()` - 17 edges

## Surprising Connections (you probably didn't know these)
- `Formulas` --references--> `T()`  [INFERRED]
  docs/MARKUP-STANDARD.md → tools/guide-to-tex.py
- `Markup` --references--> `T()`  [INFERRED]
  docs/MARKUP-STANDARD.md → tools/guide-to-tex.py
- `Experiments` --references--> `generate()`  [INFERRED]
  docs/LAB-STANDARD.md → js/apdr/ch12-physics.js
- `Generated challenges (New challenge)` --references--> `generate()`  [INFERRED]
  docs/LAB-STANDARD.md → js/apdr/ch12-physics.js
- `Code` --references--> `instrument()`  [INFERRED]
  STANDARDS.md → js/nav.js

## Import Cycles
- None detected.

## Communities (122 total, 15 thin omitted)

### Community 0 - "capacitorBench"
Cohesion: 0.19
Nodes (19): capacitorBench(), charged(), circuit(), draw(), grow(), guessOn(), nice(), now() (+11 more)

### Community 1 - "Site look: design rules"
Cohesion: 0.04
Nodes (47): Answer key, Buttons, Chapter switcher and tick groups, Colors, Components, Course code square, Course-part switch, Dark mode (+39 more)

### Community 2 - "stack-fractions.py"
Cohesion: 0.17
Nodes (15): atom_open(), convert(), denominator(), find(), is_close(), is_open(), match_back(), match_fwd() (+7 more)

### Community 3 - "APDR 3 lab: number formats"
Cohesion: 0.10
Nodes (46): animate(), arrow(), box(), colours(), columnsShown(), decodeStep(), digits(), drawBases() (+38 more)

### Community 4 - "APDR 12a lab: Boolean algebra"
Cohesion: 0.09
Nodes (50): animate(), arrow(), boolABC(), boolXY(), box(), colours(), drawAnf(), drawGraph() (+42 more)

### Community 5 - "MEI 1 lab: logic and sets"
Cohesion: 0.09
Nodes (40): bindStagePointer(), choose(), coords(), bit(), count(), domainRows(), domainStage(), drawSlider() (+32 more)

### Community 7 - "EEI 1 formulas"
Cohesion: 0.19
Nodes (5): bench(), contributions(), field(), lineWork(), plate()

### Community 8 - "APDR 34a lab: floating-point representation"
Cohesion: 0.13
Nodes (15): challenge(), colors(), draw(), drawColumns(), drawFields(), drawLine(), mix(), mount() (+7 more)

### Community 9 - "Lab engine (all labs)"
Cohesion: 0.17
Nodes (19): bitCells(), render(), wanted(), chevron(), complete(), enhanceAll(), enhanceSelect(), choose() (+11 more)

### Community 10 - "APDR 2 lab: computers and logic"
Cohesion: 0.16
Nodes (33): bits(), box(), colours(), drawAlgorithm(), drawEquivalent(), drawLogic(), drawNand(), drawTiming() (+25 more)

### Community 11 - "APDR 2 guide: lecture source"
Cohesion: 0.67
Nodes (3): APDR lecture slides: Algorithms, programming and data representation; Boolean algebra and logic, Bernhard Kainz, Computers, Algorithms, and Boolean Logic · APDR Chapter 2

### Community 12 - "APDR 2 guide: topics"
Cohesion: 0.20
Nodes (11): Algorithm, Boolean expressions, Boolean laws, De Morgan's laws, Logic gates, NAND, Physical circuits, Program language (+3 more)

### Community 13 - "nav.js"
Cohesion: 0.10
Nodes (27): Challenges, fold(), follow(), groupOf(), idOf(), instrument(), lit(), loadChapters() (+19 more)

### Community 14 - "APDR 4 lab: floating point"
Cohesion: 0.11
Nodes (29): animate(), arithmeticResult(), arrow(), box(), challenge(), colours(), drawArithmetic(), drawFraction() (+21 more)

### Community 15 - "MEI formula parser"
Cohesion: 0.23
Nodes (16): bool(), compile(), atom(), expr(), power(), startsAtom(), take(), term() (+8 more)

### Community 16 - "Helper notes for AI agents"
Cohesion: 0.33
Nodes (5): APDR content rule, Autonomy Course Site, Before changing the site, Boundaries, Study materials

### Community 17 - "Saved question: hosting"
Cohesion: 0.40
Nodes (4): Answer, Outcome, Q: How are the static study pages hosted, and what GitHub Pages and Jekyll workflow conditions control publishing?, Source Nodes

### Community 18 - "Saved question: learner journey"
Cohesion: 0.40
Nodes (4): Answer, Outcome, Q: Does the graph cover the learner journey from the course home through the electrostatics and mathematics guides and labs, including local progress state and external assets?, Source Nodes

### Community 19 - "re"
Cohesion: 0.16
Nodes (12): check(), main(), comment_above(), describe(), file_phrase(), find_parents(), from_name(), main() (+4 more)

### Community 22 - "Concept map"
Cohesion: 0.46
Nodes (7): below(), box(), draw(), pulse(), redraw(), select(), stopPulses()

### Community 25 - "Course overview: subjects and pages"
Cohesion: 0.18
Nodes (11): Electrical Engineering I study cards, Mathematics for Engineers I study cards, Study Pages home page, Electrical Engineering I, Electrostatic Fields interactive lab, Electrostatic Fields study guide, GitHub Pages hosting, Jekyll site CI (+3 more)

### Community 26 - "APDR 4 formulas"
Cohesion: 0.18
Nodes (20): binaryValue(), cancellation(), classifySingle(), decimalParts(), decimalRound(), decimalScientific(), decimalSum(), decodeSingle() (+12 more)

### Community 27 - "APDR 3 formulas"
Cohesion: 0.26
Nodes (10): columnSubtract(), convert(), decodeInteger(), decodeTwos(), negatePattern(), parseBase(), parseBits(), toBase() (+2 more)

### Community 28 - "guide-to-tex.py"
Cohesion: 0.13
Nodes (20): amap_data(), amap_label(), amap_tikz(), arrow_t(), big_op(), coord_tikz(), dipole_lines(), math() (+12 more)

### Community 29 - "MEI 2 lab: real numbers"
Cohesion: 0.15
Nodes (27): binaryDraw(), bindSlider(), boundsDraw(), box(), distanceDraw(), distinct(), guess(), inductionDraw() (+19 more)

### Community 30 - "Agent instructions"
Cohesion: 0.50
Nodes (4): Agents, Local workflow, Project data, Project instructions

### Community 31 - "ch56-lab.js"
Cohesion: 0.13
Nodes (15): challenge(), colors(), draw(), drawColumns(), drawFields(), drawLine(), mix(), mount() (+7 more)

### Community 32 - "APDR 5 lab: memory"
Cohesion: 0.26
Nodes (12): box(), challenge(), colours(), draw(), fit(), hx(), label(), line() (+4 more)

### Community 33 - "MEI 4 lab: complex numbers"
Cohesion: 0.12
Nodes (25): ang(), br(), cfmt(), ch(), line(), mix(), node(), num() (+17 more)

### Community 34 - "MEI 1 formulas"
Cohesion: 0.18
Nodes (6): complement(), formatInterval(), intersect(), interval(), member(), setOp()

### Community 35 - "MEI 3 lab: mappings"
Cohesion: 0.12
Nodes (33): bindSlider(), compositionDraw(), elementaryDraw(), fmt(), graphDraw(), line(), mappingDraw(), node() (+25 more)

### Community 36 - "Heading effects and reading chip"
Cohesion: 0.23
Nodes (14): decode(), frame(), decodeAll(), fit(), fitAll(), fitFormulas(), glyph(), readout() (+6 more)

### Community 37 - "mei-ch2-physics.test.js"
Cohesion: 0.22
Nodes (7): assert, fs, labChallenges(), labDefs(), path, test, vm

### Community 39 - "MEI 3 formulas"
Cohesion: 0.14
Nodes (4): discriminant(), relationValues(), roots(), squarePreimages()

### Community 40 - "Study guide rules"
Cohesion: 0.18
Nodes (11): Acceptance, Content rules, Decisions, Files, Labs, Page structure, Practice and testing, Principles (+3 more)

### Community 41 - "EEI 2 lab: currents and resistance"
Cohesion: 0.18
Nodes (18): angle(), challenge(), draw(), marker(), text(), fmt(), getControls(), mount() (+10 more)

### Community 42 - "search.js"
Cohesion: 0.13
Nodes (21): buttons(), createButton(), icon(), init(), load(), open(), prefixMatch(), render() (+13 more)

### Community 43 - "Project roadmap"
Cohesion: 0.29
Nodes (6): Direction, Later, Next, Not planned, Now, Roadmap

### Community 45 - "Product truth"
Cohesion: 0.20
Nodes (10): Accessibility & Inclusion, Brand Commitments, Capabilities and Constraints, Evidence on Hand, Operating Context, Platform, Product, Product Principles (+2 more)

### Community 46 - "APDR 2 lab: NAND gate models"
Cohesion: 0.36
Nodes (4): nand(), nandAnd(), nandCircuit(), nandOr()

### Community 47 - "apdr/ch5-physics.js"
Cohesion: 0.20
Nodes (6): moduleConfiguration(), rowsToBytes(), assert, fs, path, test

### Community 48 - "Page check script"
Cohesion: 0.48
Nodes (6): fail(), pass(), PATH, page-check.sh script, skip(), warn()

### Community 49 - "Home page orb"
Cohesion: 0.54
Nodes (7): draw(), frame(), kick(), load(), readColours(), reduced(), token()

### Community 50 - "Tooling rules"
Cohesion: 0.29
Nodes (7): Acceptance, Batch checks, Normal authoring workflow, Source and generated files, Tool changes, Tool roles, Tooling standard

### Community 51 - "Worked-solutions rules"
Cohesion: 0.40
Nodes (5): Acceptance, Exercise solutions standard, Files and source, Learning sequence, Page frame

### Community 52 - "EEI 2 formulas"
Cohesion: 0.12
Nodes (5): Acceptance, EEI Chapter 2 lab: Stationary Currents, Experiments (in chapter order), Scope and files, conductivity()

### Community 53 - "MEI 4 formulas: complex arithmetic"
Cohesion: 0.19
Nodes (11): add(), arg(), conj(), div(), exp(), fromPolar(), log(), mul() (+3 more)

### Community 54 - "Recently added notice"
Cohesion: 0.36
Nodes (7): age(), remember(), seen(), show(), dismiss(), esc(), when()

### Community 55 - "ref_node_assert"
Cohesion: 0.10
Nodes (12): assert, test, assert, test, assert, test, assert, test (+4 more)

### Community 56 - "Appendix rules"
Cohesion: 0.50
Nodes (4): Acceptance, Appendix standard, Exam sheets, Page

### Community 57 - "EEI 3 lab: DC network experiments"
Cohesion: 0.18
Nodes (31): arrow(), dot(), drawDivider(), drawKirchhoff(), drawPower(), drawSource(), drawSuper(), flow() (+23 more)

### Community 58 - "mei/ch6-lab.js"
Cohesion: 0.29
Nodes (17): arrow(), challenge(), context(), draw(), fmt(), loadCase(), mat(), ownCase() (+9 more)

### Community 59 - "Tooling: guide checker"
Cohesion: 0.12
Nodes (16): all_nodes(), answers_of(), check(), check_appendix(), check_exercise(), check_files(), check_icons(), check_lab() (+8 more)

### Community 60 - "APDR 7 physics: a small Python interpreter"
Cohesion: 0.11
Nodes (52): BreakSig(), checkInt(), ContinueSig(), describe(), eq(), floorDiv(), integer(), iterItems() (+44 more)

### Community 61 - "EEI 3 physics: DC network formulas"
Cohesion: 0.11
Nodes (3): divider(), par(), superpose()

### Community 62 - "APDR 6 physics: Python semantics and traces"
Cohesion: 0.12
Nodes (36): apply(), checkInt(), evaluate(), floatDivmod(), floorDiv(), fmtFloat(), intDivmod(), num() (+28 more)

### Community 63 - "APDR 6 lab: Python step-by-step experiments"
Cohesion: 0.16
Nodes (27): colours(), drawExpr(), drawSlice(), drawTrace(), exprSpec(), exprState(), field(), fitSize() (+19 more)

### Community 64 - "APDR 7 lab: frames, lists and aliasing"
Cohesion: 0.18
Nodes (28): applyOps(), arrow(), clip(), colours(), draw(), field(), fitSize(), fmtList() (+20 more)

### Community 65 - "Generated lab challenge tests"
Cohesion: 0.20
Nodes (10): assert, context(), defsOf(), fake(), fs, labs, path, ROOT (+2 more)

### Community 66 - "fieldPlayground"
Cohesion: 0.15
Nodes (27): fieldPlayground(), arrowHead(), clamp(), cm(), draw(), endDrag(), equipotentials(), fieldLines() (+19 more)

### Community 67 - "Lab challenge tests"
Cohesion: 0.18
Nodes (11): assert, context(), fake(), fs, loadExperiments(), path, ROOT, runEngine() (+3 more)

### Community 68 - "eei/ch4-lab.js"
Cohesion: 0.09
Nodes (40): boundaryPrompt(), coilPrompt(), contourReadout(), drawBoundary(), drawCoil(), drawForce(), drawGap(), drawing() (+32 more)

### Community 69 - "APDR Chapter 9 lab"
Cohesion: 0.67
Nodes (3): mount(), make(), paint()

### Community 70 - "deploy"
Cohesion: 0.05
Nodes (41): if, needs, runs-on, steps, runs-on, steps, cancel-in-progress, group (+33 more)

### Community 71 - "eei/ch5-lab.js"
Cohesion: 0.11
Nodes (41): barPrompt(), barVoltage(), coilPrompt(), drawAlternator(), drawBar(), drawCoupled(), drawing(), arrow() (+33 more)

### Community 72 - "APDR Chapter 8 lab"
Cohesion: 0.17
Nodes (9): field(), integer(), mount(), buildChallenge(), live(), paint(), showSpec(), options() (+1 more)

### Community 73 - "Saved progress and review schedule"
Cohesion: 0.12
Nodes (16): mount(), build(), live(), paint(), s(), spec(), exportData(), importData() (+8 more)

### Community 74 - "APDR Chapter 8 recursion and dictionaries"
Cohesion: 0.20
Nodes (7): flattenTrace(), visit(), mostCommon(), naiveCalls(), normalize(), palindromeTrace(), wordsOften()

### Community 75 - "EEI Chapter 1 physics tests"
Cohesion: 0.25
Nodes (3): assert, src2, test

### Community 76 - "guide.js"
Cohesion: 0.16
Nodes (14): svg(), arrow(), charge(), curve(), el(), head(), label(), logToday() (+6 more)

### Community 77 - "APDR 11 inheritance lab"
Cohesion: 0.67
Nodes (3): mount(), challenge(), paint()

### Community 78 - "APDR Chapter 10 lab"
Cohesion: 0.67
Nodes (3): mount(), challenge(), paint()

### Community 79 - "build-search.py"
Cohesion: 0.11
Nodes (12): build(), add(), clean(), descendants(), Element, main(), PageParser, coord_pieces() (+4 more)

### Community 84 - "Lab standard"
Cohesion: 0.08
Nodes (26): Acceptance, Decisions, Experiments, Files, Generated challenges (New challenge), Lab standard, Layout, Links to and from the guide (+18 more)

### Community 85 - "mei/ch5-physics.js"
Cohesion: 0.38
Nodes (10): add(), coordinates(), cross(), det2(), diff(), dot(), norm(), planeDistance() (+2 more)

### Community 86 - ".block"
Cohesion: 0.19
Nodes (6): Conv, est(), find(), grow_delims(), inline(), main()

### Community 87 - "interfaceBench"
Cohesion: 0.25
Nodes (13): interfaceBench(), arrowTo(), draw(), fixScale(), guess(), now(), paint(), comp() (+5 more)

### Community 88 - "mount"
Cohesion: 0.38
Nodes (4): mount(), build(), live(), paint()

### Community 89 - "mount"
Cohesion: 0.38
Nodes (4): mount(), build(), live(), paint()

### Community 90 - "apdr-ch1011a-physics.test.js"
Cohesion: 0.50
Nodes (3): trace(), assert, test

### Community 91 - "ref_node_path"
Cohesion: 0.09
Nodes (19): assert, fs, path, test, assert, { execFileSync, spawnSync }, fs, output (+11 more)

### Community 92 - "Team roles"
Cohesion: 0.29
Nodes (6): Agent files, Handoffs, Issue labels, Roles, Scope, Team roles

### Community 93 - "index.js"
Cohesion: 0.11
Nodes (15): ago(), countUp(), foldBoard(), go(), light(), reach(), read(), reroute() (+7 more)

### Community 94 - "CONTRIBUTING.md"
Cohesion: 0.13
Nodes (10): Contributing, Report a problem, Send a change, Content licence, What this licence does not cover, Fonts, Third-party notices, Reporting a vulnerability (+2 more)

### Community 95 - "eei-ch5-physics.test.js"
Cohesion: 0.22
Nodes (5): assert, fs, path, test, vm

### Community 96 - "mei/ch6-physics.js"
Cohesion: 0.36
Nodes (6): determinant(), inverse(), map(), multiply(), shape(), solve()

### Community 97 - "bug-report.yml"
Cohesion: 0.14
Nodes (13): description, label, options, body, attributes, id, type, validations (+5 more)

### Community 98 - "sw.js"
Cohesion: 0.36
Nodes (8): assetResponse(), fetchPage(), isSaved(), keepSaved(), pageResponse(), pagesAvailable(), SHELL, tellClients()

### Community 99 - "ch12-physics.js"
Cohesion: 0.25
Nodes (5): assert, fs, path, test, vm

### Community 101 - "content-error.yml"
Cohesion: 0.15
Nodes (12): description, label, body, attributes, id, type, validations, description (+4 more)

### Community 102 - "feature-request.yml"
Cohesion: 0.15
Nodes (12): description, label, body, attributes, id, type, validations, description (+4 more)

### Community 103 - "Contributor Covenant Code of Conduct"
Cohesion: 0.17
Nodes (12): 1. Correction, 2. Warning, 3. Temporary Ban, 4. Permanent Ban, Attribution, Contributor Covenant Code of Conduct, Enforcement, Enforcement Guidelines (+4 more)

### Community 104 - "print-sheet.cjs"
Cohesion: 0.17
Nodes (9): args, { chromium }, fit, fs, os, page, path, pdf (+1 more)

### Community 105 - "eei-ch3-physics.test.js"
Cohesion: 0.25
Nodes (5): assert, fs, path, test, vm

### Community 106 - "mei/ch5-lab.js"
Cohesion: 0.24
Nodes (10): colour(), display(), draw(), vec(), el(), mn(), r6(), sandbox() (+2 more)

### Community 107 - "eei-ch4-physics.test.js"
Cohesion: 0.13
Nodes (6): assert, fake(), fs, path, test, vm

### Community 108 - "contact_links"
Cohesion: 0.33
Nodes (5): blank_issues_enabled, contact_links, about, name, url

### Community 109 - "show"
Cohesion: 0.28
Nodes (3): alternator(), inducedVoltage(), stripLoop()

### Community 110 - "ref_node_fs"
Cohesion: 0.17
Nodes (8): assert, fs, row(), rows(), test, assert, fs, test

### Community 112 - "eei-ch2-physics.test.js"
Cohesion: 0.22
Nodes (7): assert, definitions(), fake(), fs, path, test, vm

### Community 113 - "gaussCylinder"
Cohesion: 0.28
Nodes (13): gaussCylinder(), at(), draw(), fixScale(), paint(), curve(), X(), Y() (+5 more)

### Community 114 - "networks"
Cohesion: 0.38
Nodes (11): networks(), cap(), charge(), draw(), fixScale(), label(), now(), paint() (+3 more)

### Community 115 - "COORD"
Cohesion: 0.36
Nodes (10): COORD(), add(), arc(), axis(), dot(), fit(), midLabel(), pr() (+2 more)

### Community 116 - "mei-ch1-physics.test.js"
Cohesion: 0.22
Nodes (8): assert, cube, fs, labChallenges(), labDefs(), path, test, vm

### Community 117 - "mei-ch3-physics.test.js"
Cohesion: 0.25
Nodes (5): assert, fs, path, test, vm

### Community 118 - "Markup and notation standard"
Cohesion: 0.29
Nodes (7): Decisions, Diagrams, Formulas, Markup, Markup and notation standard, PDF, Signs

### Community 121 - "apdr-ch4-physics.test.js"
Cohesion: 0.40
Nodes (4): assert, fs, path, test

## Knowledge Gaps
- **11 isolated node(s):** `PATH`, `Study Pages preview showing Electrical Engineering 1 and Mathematics for Engineers I course cards`, `Jekyll site CI`, `LaTeX, Pandoc, and KaTeX publishing pipeline`, `Active-recall study workflow` (+6 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 705 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **15 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Work-memory lessons

**Preferred sources** — corroborated by past sessions; start here.
- `GitHub Pages hosting` (2× useful, score=1.999999899) _(code changed — re-verify)_

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Lab standard` connect `Lab standard` to `Project docs map`, `nav.js`?**
  _High betweenness centrality (0.195) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `run()` (e.g. with `ch7-physics.js` and `integer()`) actually correct?**
  _`run()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **What connects `PATH`, `Study Pages preview showing Electrical Engineering 1 and Mathematics for Engineers I course cards`, `Jekyll site CI` to the rest of the system?**
  _11 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Site look: design rules` be split into smaller, more focused modules?**
  _Cohesion score 0.0425531914893617 - nodes in this community are weakly interconnected._
- **Are the 3 inferred relationships involving `fieldPlayground()` (e.g. with `eei/ch1-lab.js` and `endDrag()`) actually correct?**
  _`fieldPlayground()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **Should `APDR 3 lab: number formats` be split into smaller, more focused modules?**
  _Cohesion score 0.09941944847605225 - nodes in this community are weakly interconnected._
- **Should `APDR 12a lab: Boolean algebra` be split into smaller, more focused modules?**
  _Cohesion score 0.09292929292929293 - nodes in this community are weakly interconnected._