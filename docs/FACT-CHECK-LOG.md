# Fact-check log

Pages and lab scripts whose content has been checked against the facts: every definition, rule, worked example, practice answer, exam answer, "slips in the notes" claim and lab challenge (prompt, keyed answer, explanation). Numbers were recomputed, not just read.

**How to use it:** a row holds the file's git blob hash at the time of the check. If `git hash-object <file>` still prints that hash, the file has not changed and needs no second look. If it differs, only the edit since then needs checking; add a new row when done. Script-only edits (for example a new `<script>` tag) change the hash without touching content: check the diff and re-record.

```sh
# list checked files that changed since their check
while IFS='|' read -r _ f h _; do f=$(echo $f); h=$(echo $h); [ -f "$f" ] && [ "$(git hash-object "$f" | cut -c1-12)" != "$h" ] && echo "changed: $f"; done < <(grep '^| [a-z]' docs/FACT-CHECK-LOG.md)
```

| File | Blob | Checked | Result |
|---|---|---|---|
| mei/ch1-statements-logic-sets.html | c7830bb0485f | 2026-11-18 | Pass, no errors found |
| js/mei/ch1-lab.js | e4026b841e58 | 2026-11-18 | Pass, no errors found |
| mei/ch2-real-numbers.html | 57b303423b55 | 2026-11-18 | Pass, no errors found |
| js/mei/ch2-lab.js | fecd7d8ce3ea | 2026-11-18 | Pass, no errors found |
| mei/ch3-mappings.html | 52187c61460d | 2026-11-18 | Pass, no errors found |
| js/mei/ch3-lab.js | ea937395f1b7 | 2026-11-18 | Pass, no errors found |
| mei/ch4-complex-numbers.html | 076860fc4d6f | 2026-11-18 | Pass, no errors found |
| js/mei/ch4-lab.js | f44639451f8d | 2026-11-18 | Pass, no errors found |
| mei/ch1-statements-logic-sets-lab.html | 14788c22b6d3 | 2026-11-18 | Pass; footer page range fixed to 1–11 to match the guide |
| mei/ch2-real-numbers-lab.html | 12792e5c05be | 2026-11-18 | Pass |
| mei/ch3-mappings-lab.html | 44203fef40ef | 2026-11-18 | Pass |
| mei/ch4-complex-numbers-lab.html | 5fae6e75a783 | 2026-11-18 | Pass |
| apdr/ch2-computers.html | e59f2b85b99d | 2026-11-18 | Pass, no errors found |
| js/apdr/ch2-lab.js | fa150f9e449b | 2026-11-18 | Pass, no errors found |
| apdr/ch2-computers-lab.html | 783894f08f69 | 2026-11-18 | Pass, no errors found |
| apdr/ch3-data-representation.html | 91fd975fb7ab | 2026-11-18 | Pass, no errors found |
| js/apdr/ch3-lab.js | 20cd14b35c82 | 2026-11-20 | Previously fact-checked challenges unchanged; empty readout placeholders now use an ellipsis. |
| apdr/ch3-data-representation-lab.html | 9c7629520cf1 | 2026-11-20 | Previously fact-checked content unchanged; empty readout placeholders now use an ellipsis. |
| apdr/ch34a-integer-and-floating-point.html | b84f5b2fc185 | 2026-11-18 | Pass, no errors found |
| js/apdr/ch34-lab.js | 2c099865cd67 | 2026-11-18 | Pass, no errors found |
| apdr/ch34a-integer-and-floating-point-lab.html | b02acd7a4a49 | 2026-11-18 | Pass, no errors found |
| apdr/ch4-floating-point-numbers.html | 220ae2ba84f8 | 2026-11-18 | Pass, no errors found |
| js/apdr/ch4-lab.js | 9125950cb3e3 | 2026-11-18 | Pass, no errors found |
| apdr/ch4-floating-point-numbers-lab.html | ca9bb154e731 | 2026-11-18 | Pass, no errors found |
| apdr/ch5-memory-organisation.html | 22d02a1e679b | 2026-11-18 | Pass, no errors found |
| js/apdr/ch5-lab.js | 1729b778334b | 2026-11-18 | Pass, no errors found |
| apdr/ch5-memory-organisation-lab.html | cc9916107222 | 2026-11-18 | Pass, no errors found |
| apdr/ch6-branching-and-iteration.html | 001cf7198fb1 | 2026-11-18 | Pass; Python results re-run in Python 3 |
| js/apdr/ch6-lab.js | 93a879b5e5c8 | 2026-11-18 | Pass; Python results re-run in Python 3 |
| apdr/ch6-branching-and-iteration-lab.html | 2be95e2d663b | 2026-11-18 | Pass; Python results re-run in Python 3 |
| apdr/ch7-functions-tuples-lists.html | 0c4f0adee920 | 2026-11-18 | Pass; Python results re-run in Python 3 |
| js/apdr/ch7-lab.js | 49c208979c62 | 2026-11-18 | Pass; Python results re-run in Python 3 |
| apdr/ch7-functions-tuples-lists-lab.html | 7382bbd45340 | 2026-11-18 | Pass; Python results re-run in Python 3 |
| apdr/ch12a-boolean-algebra.html | 5a852c79bbab | 2026-11-18 | Pass; OBDD sizes, Post-class counts and K-map covers recomputed |
| js/apdr/ch12-lab.js | ea2623f1040f | 2026-11-18 | Pass; OBDD sizes, Post-class counts and K-map covers recomputed |
| apdr/ch12a-boolean-algebra-lab.html | 745f928d5340 | 2026-11-18 | Pass; OBDD sizes, Post-class counts and K-map covers recomputed |
| apdr/ch8-recursion-dictionaries.html | c0f3a3c2c72a | 2026-11-19 | Pass; source and answers checked against all 46 slides; documented corrections for slides 13, 19, 32, 34 and 40–43 |
| js/apdr/ch8-physics.js | 7fc5afd9cd54 | 2026-11-19 | Pass; multiplication, Fibonacci, palindrome, frequency and nested-list models checked |
| js/apdr/ch8-lab.js | 68d72ac235bf | 2026-11-19 | Pass; fixed and generated challenge answers, explanations and input limits checked |
| apdr/ch8-recursion-dictionaries-lab.html | b37c20dd43d3 | 2026-11-19 | Pass; six experiment links, script wiring, hub counts and rendered layout checked |
| apdr/ch9-testing-debugging.html | fd7b8e3c641f | 2026-11-19 | Pass; source, exception semantics, all practice answers and both exam solutions checked against 35 slides |
| js/apdr/ch9-lab.js | 1c5b7a31015d | 2026-11-19 | Pass; all 24 challenge answers and explanations checked against the lecture |
| apdr/ch9-testing-debugging-lab.html | 3a863ea9dce2 | 2026-11-19 | Pass; six experiment links, stage wiring and guide references checked |
| apdr/ch10-object-oriented-programming.html | db104e1ed936 | 2026-11-19 | Pass; all 21 slides, worked examples, 20 practice answers and both exam solutions checked |
| js/apdr/ch10-lab.js | 8b70dfdcc534 | 2026-11-19 | Pass; all 24 challenge answers and explanations checked |
| apdr/ch10-object-oriented-programming-lab.html | 6ee8fdd3e2f4 | 2026-11-19 | Pass; six experiment links, stage wiring and guide references checked |
| apdr/ch11-classes-inheritance.html | 5051b524fada | 2026-11-19 | Pass; all 22 slides, inheritance traces, 20 practice answers and both exam solutions checked; documented malformed source examples and Rabbit root edge case |
| js/apdr/ch11-lab.js | 6f7057cbd9c5 | 2026-11-19 | Pass; all 24 challenge answers and explanations checked |
| apdr/ch11-classes-inheritance-lab.html | a9ba8ee1091d | 2026-11-19 | Pass; six experiment links, guide references and Dog example input verified; fixed malformed quoted value |
| eei/ch1-electrostatic-fields.html | 7970d8196aef | 2026-11-18 | Pass; all 38 practice and both exam answers recomputed; fixed: uniqueness theorem was called the reason field lines cannot cross (the reason is that E has one direction at each point) |
| js/eei/ch1-lab.js | 33e8dc315479 | 2026-11-20 | Previously fact-checked challenges unchanged; empty readout placeholders now use an ellipsis. |
| eei/ch1-electrostatic-fields-lab.html | 835c9cca2b67 | 2026-11-20 | Previously fact-checked content unchanged; empty readout placeholders now use an ellipsis. |
| eei/ch2-stationary-currents.html | 6b74416c71cc | 2026-11-18 | Pass, no errors found |
| js/eei/ch2-lab.js | a81adf8ac0df | 2026-11-20 | Previously fact-checked challenges unchanged; empty readout placeholders now use an ellipsis. |
| eei/ch2-stationary-currents-lab.html | 2bb536a39889 | 2026-11-20 | Previously fact-checked content unchanged; empty readout placeholders now use an ellipsis. |
| eei/ch3-dc-networks.html | d9c879826cf5 | 2026-11-18 | Pass; node systems, bridge and exam answers recomputed |
| js/eei/ch3-lab.js | 676198ec1501 | 2026-11-18 | Pass; node systems, bridge and exam answers recomputed |
| eei/ch3-dc-networks-lab.html | e0cc7bab7d8f | 2026-11-18 | Pass; node systems, bridge and exam answers recomputed |
| apdr/ch8-recursion-dictionaries.html | e9bec796a010 | 2026-11-19 | Pass; fib call counts and dictionary traces re-run in Python 3; fixed two self-check problem citations |
| js/apdr/ch8-lab.js | 68d72ac235bf | 2026-11-19 | Pass; fib call counts and dictionary traces re-run in Python 3 |
| apdr/ch8-recursion-dictionaries-lab.html | b37c20dd43d3 | 2026-11-19 | Pass; fib call counts and dictionary traces re-run in Python 3 |
| apdr/ch9-testing-debugging.html | ca891621d308 | 2026-11-19 | Pass after fixes: unescaped n<10 broke problem 4 for parsers; self-check citations and one section ref corrected |
| js/apdr/ch9-lab.js | 5e24846571d0 | 2026-11-19 | Pass after fixes: every question now has two real wrong options (was an explanation sentence plus 'No tests needed'); explanations escaped (text after '<' was cut off); first ref is 9.1 |
| apdr/ch9-testing-debugging-lab.html | 3a863ea9dce2 | 2026-11-19 | Pass, no errors found |
| apdr/ch10-object-oriented-programming.html | 8529bf3c8fea | 2026-11-19 | Pass after fixes: practice 16 asked about class vs instance attributes but its answer was about garbage collection (question now matches); self-check citations corrected |
| js/apdr/ch10-lab.js | e948aaf5ee77 | 2026-11-19 | Pass; explanations now escaped |
| apdr/ch10-object-oriented-programming-lab.html | 6ee8fdd3e2f4 | 2026-11-19 | Pass, no errors found |
| apdr/ch11-classes-inheritance.html | 5051b524fada | 2026-11-19 | Pass, no errors found |
| js/apdr/ch11-lab.js | a4efe9a36327 | 2026-11-19 | Pass; explanations now escaped |
| apdr/ch11-classes-inheritance-lab.html | a9ba8ee1091d | 2026-11-19 | Pass, no errors found |
| eei/exercise-1-worked-solutions.html | ab94b259a17d | 2026-11-19 | Pass; numeric answers and code recomputed |
| eei/exercise-2-worked-solutions.html | bd431a3a9b31 | 2026-11-19 | Pass; numeric answers and code recomputed |
| eei/exercise-3-worked-solutions.html | 4f0ee284ca16 | 2026-11-19 | Pass; numeric answers and code recomputed |
| eei/exercise-4-worked-solutions.html | bbc98c3e9522 | 2026-11-19 | Pass; numeric answers and code recomputed |
| eei/tutorial-1-worked-solutions.html | c55ef74a4e2c | 2026-11-19 | Pass; numeric answers and code recomputed |
| eei/tutorial-2-worked-solutions.html | 6187e57ed37a | 2026-11-19 | Pass; numeric answers and code recomputed |
| eei/tutorial-3-worked-solutions.html | fd862f2fc482 | 2026-11-19 | Pass; numeric answers and code recomputed |
| eei/tutorial-4-worked-solutions.html | 0245d360c664 | 2026-11-19 | Pass; numeric answers and code recomputed |
| eei/tutorial-5-worked-solutions.html | 1c05002e3b54 | 2026-11-19 | Pass; numeric answers and code recomputed |
| eei/tutorial-6-worked-solutions.html | 1acaeba996b4 | 2026-11-19 | Pass; numeric answers and code recomputed |
| apdr/exercise-0-worked-solutions.html | ea6288947060 | 2026-11-19 | Pass; numeric answers and code recomputed |
| apdr/exercise-1-worked-solutions.html | 23925c2822ea | 2026-11-19 | Pass; numeric answers and code recomputed |
| apdr/exercise-2-worked-solutions.html | eea9de15ccd6 | 2026-11-19 | Pass; numeric answers and code recomputed |
| apdr/blackboard-exercise-2-worked-solutions.html | 85d50f630838 | 2026-11-19 | Pass; numeric answers and code recomputed |
| apdr/blackboard-exercise-3-worked-solutions.html | 5d7b17485a43 | 2026-11-19 | Pass; numeric answers and code recomputed |
| mei/exercise-1-worked-solutions.html | 740cb1a40f5a | 2026-11-19 | Pass; numeric answers and code recomputed |
| mei/exercise-2-worked-solutions.html | 1787eb31af9f | 2026-11-19 | Pass; numeric answers and code recomputed |
| mei/exercise-3-worked-solutions.html | a141e91fd634 | 2026-11-19 | Pass; numeric answers and code recomputed |
| mei/exercise-4-worked-solutions.html | 0220b7d0a87f | 2026-11-19 | Pass after fix: 4b(i) said 4 − (t − 3)² falls without bound as t → 0⁺; it tends to −5 there (range unchanged) |
| mei/exercise-5-worked-solutions.html | 75efbc270eae | 2026-11-19 | Pass; numeric answers and code recomputed |
| eei/appendix-a-coordinate-systems.html | 9861f4c00c16 | 2026-11-19 | Pass; every example recomputed |
| eei/appendix-b-mathematical-tools.html | af2dd40cf06a | 2026-11-19 | Pass; every example recomputed |
| apdr/ch56a-numbers-memory-models.html | 97a1416254bb | 2026-11-20 | Pass after fixes on codex/apdr-1011a (a7181d3): duplicate slip removed, self-check citations |
| js/apdr/ch56-lab.js | 57f87472b82f | 2026-11-20 | Pass, no errors found (branch codex/apdr-1011a) |
| apdr/ch56a-numbers-memory-models-lab.html | 0a03307515d1 | 2026-11-20 | Pass, no errors found (branch codex/apdr-1011a) |
| apdr/ch7a-advanced-concepts.html | 94cb9ddb2b92 | 2026-11-20 | Pass after fix on codex/apdr-1011a (a7181d3): self-check citations |
| js/apdr/ch7a-lab.js | 1c7b27ff4cd9 | 2026-11-20 | Pass, no errors found (branch codex/apdr-1011a) |
| apdr/ch7a-advanced-concepts-lab.html | 543eb5ef469d | 2026-11-20 | Pass, no errors found (branch codex/apdr-1011a) |
| apdr/ch89a-concurrency-metaprogramming.html | d18878c16a45 | 2026-11-20 | Pass after fix on codex/apdr-1011a (a7181d3): self-check citations |
| js/apdr/ch89a-lab.js | 3d9ea2ceec00 | 2026-11-20 | Pass after fix (a7181d3): a correct answer had been offered as a wrong option |
| apdr/ch89a-concurrency-metaprogramming-lab.html | b07a162c3735 | 2026-11-20 | Pass, no errors found (branch codex/apdr-1011a) |
| apdr/ch1011a-advanced-object-oriented-programming.html | a5db726f7167 | 2026-11-20 | Pass after fix on codex/apdr-1011a (a7181d3): self-check citations |
| js/apdr/ch1011a-lab.js | 540b7ae890f5 | 2026-11-20 | Pass after fix (a7181d3): dict literal {x: 1} → {'x': 1} |
| apdr/ch1011a-advanced-object-oriented-programming-lab.html | 565d6d828c84 | 2026-11-20 | Pass, no errors found (branch codex/apdr-1011a) |
| apdr/ch56a-numbers-memory-models.html | 246ba26b9040 | 2026-11-20 | Re-recorded after merge: only the module number changed (23131 → 92313) |
| apdr/ch56a-numbers-memory-models-lab.html | 69bb6543fffe | 2026-11-20 | Re-recorded after merge: only the module number changed (23131 → 92313) |
| apdr/ch7a-advanced-concepts.html | c08699f932a5 | 2026-11-20 | Re-recorded after merge: only the module number changed (23131 → 92313) |
| apdr/ch7a-advanced-concepts-lab.html | 2670b7f1f226 | 2026-11-20 | Re-recorded after merge: only the module number changed (23131 → 92313) |
| apdr/ch89a-concurrency-metaprogramming.html | a21c38b55bd7 | 2026-11-20 | Re-recorded after merge: only the module number changed (23131 → 92313) |
| apdr/ch89a-concurrency-metaprogramming-lab.html | 3710a017def7 | 2026-11-20 | Re-recorded after merge: only the module number changed (23131 → 92313) |
| apdr/ch1011a-advanced-object-oriented-programming.html | e2af36855895 | 2026-11-20 | Re-recorded after merge: only the module number changed (23131 → 92313) |
| apdr/ch1011a-advanced-object-oriented-programming-lab.html | c1095eff53b1 | 2026-11-20 | Re-recorded after merge: only the module number changed (23131 → 92313) |
| apdr/blackboard-exercise-4-worked-solutions.html | 8e18bbaa9a0c | 2026-11-30 | Correct; code run |
| apdr/blackboard-exercise-5-worked-solutions.html | 514d2175c1b4 | 2026-11-30 | Correct; escaped two raw `<` in the dream() code |
| apdr/blackboard-exercise-6-worked-solutions.html | 96459cdb55a0 | 2026-11-30 | Correct; all printed outputs re-run |
| apdr/exercise-3-worked-solutions.html | 1c648c9cfa44 | 2026-11-30 | Correct; float32 decoder matched struct on 20k words; escaped raw `<` and wrote 2^(8w) as a superscript in Task 10 |
| apdr/exercise-4-worked-solutions.html | 0bdac70525e9 | 2026-11-30 | Correct; sustained-run and interpolation code run |
| eei/exercise-5-worked-solutions.html | 69e0bdbad2dc | 2026-11-30 | Correct; electrode and bent-conductor resistances rederived |
| eei/exercise-6-worked-solutions.html | 0b4b6245baf1 | 2026-11-30 | Correct; shunt ratios, superposition currents (nodal check) and bridge balance rederived |
| mei/exercise-6-worked-solutions.html | 2721dd7eec5c | 2026-11-30 | Correct; every root, power, region and gate table recomputed |
| mei/appendix-a-trigonometry.html | cbdc982b97fc | 2026-11-30 | Correct; all identities checked |
| mei/appendix-b-calculation-rules.html | b5d2a3c98aea | 2026-11-30 | Correct; rules and worked examples checked |
| mei/appendix-x-exam-sheet-i.html | 6d3319f712aa | 2026-11-30 | Correct; escaped three raw `<` (region boundary, truncation) |
| apdr/blackboard-exercise-2-worked-solutions.html | e94f0ac5c5ef | 2026-12-07 | Re-recorded: script or markup change only; page text unchanged |
| apdr/blackboard-exercise-3-worked-solutions.html | 2b8094a3f566 | 2026-12-07 | Re-recorded: script or markup change only; page text unchanged |
| apdr/blackboard-exercise-4-worked-solutions.html | 24959c0b45f5 | 2026-12-07 | Re-recorded: script or markup change only; page text unchanged |
| apdr/blackboard-exercise-5-worked-solutions.html | 0340869bce0a | 2026-12-07 | Re-recorded: script or markup change only; page text unchanged |
| apdr/blackboard-exercise-6-worked-solutions.html | cb358199561d | 2026-12-07 | Re-recorded: script or markup change only; page text unchanged |
| apdr/ch10-object-oriented-programming-lab.html | 709a07875568 | 2026-12-07 | Re-recorded: module number corrected (742d39a); content unchanged |
| apdr/ch10-object-oriented-programming.html | 8293f3aa611c | 2026-12-07 | Re-recorded: module number corrected (742d39a); content unchanged |
| apdr/ch1011a-advanced-object-oriented-programming-lab.html | 5db6f7380af1 | 2026-12-07 | Re-recorded: script or markup change only; page text unchanged |
| apdr/ch1011a-advanced-object-oriented-programming.html | 04ee8c9012ef | 2026-12-07 | Re-recorded: script or markup change only; page text unchanged |
| apdr/ch11-classes-inheritance-lab.html | 9f03ba022404 | 2026-12-07 | Re-recorded: module number corrected (742d39a); content unchanged |
| apdr/ch11-classes-inheritance.html | a36c2612bd98 | 2026-12-07 | Re-recorded: module number corrected (742d39a); content unchanged |
| apdr/ch12a-boolean-algebra-lab.html | bd9151b3f0ba | 2026-12-07 | Re-recorded: module number corrected (742d39a); content unchanged |
| apdr/ch12a-boolean-algebra.html | eda4ea8d537f | 2026-12-07 | Re-recorded: module number corrected (742d39a); content unchanged |
| apdr/ch2-computers-lab.html | 802ceee1555a | 2026-12-07 | Re-recorded: module number corrected (742d39a); content unchanged |
| apdr/ch2-computers.html | ef7ddffae5bb | 2026-12-07 | Re-recorded: module number corrected (742d39a); content unchanged |
| apdr/ch3-data-representation-lab.html | 3c0190c561c9 | 2026-12-07 | Re-recorded: module number corrected, empty readouts show … instead of —; content unchanged |
| apdr/ch3-data-representation.html | 4b6ecfb6b8d6 | 2026-12-07 | Re-recorded: module number corrected (742d39a); content unchanged |
| apdr/ch34a-integer-and-floating-point-lab.html | 5110fe9804c2 | 2026-12-07 | Re-recorded: module number corrected (742d39a); content unchanged |
| apdr/ch34a-integer-and-floating-point.html | 4f8566e47f70 | 2026-12-07 | Re-recorded: module number corrected (742d39a); content unchanged |
| apdr/ch4-floating-point-numbers-lab.html | 28ec843005ea | 2026-12-07 | Re-recorded: module number corrected (742d39a); content unchanged |
| apdr/ch4-floating-point-numbers.html | 7872b9e8e4ad | 2026-12-07 | Re-recorded: module number corrected (742d39a); content unchanged |
| apdr/ch5-memory-organisation-lab.html | f3a6842e7f6b | 2026-12-07 | Re-recorded: module number corrected (742d39a); content unchanged |
| apdr/ch5-memory-organisation.html | 034428255e38 | 2026-12-07 | Re-recorded: module number corrected (742d39a); content unchanged |
| apdr/ch56a-numbers-memory-models-lab.html | cefc348ed11c | 2026-12-07 | Re-recorded: script or markup change only; page text unchanged |
| apdr/ch56a-numbers-memory-models.html | 99d4b1ff40b0 | 2026-12-07 | Re-recorded: script or markup change only; page text unchanged |
| apdr/ch6-branching-and-iteration-lab.html | 418e2940a731 | 2026-12-07 | Re-recorded: module number corrected (742d39a); content unchanged |
| apdr/ch6-branching-and-iteration.html | 5a90ded6ff2a | 2026-12-07 | Re-recorded: module number corrected (742d39a); content unchanged |
| apdr/ch7-functions-tuples-lists-lab.html | 69ab36e34e18 | 2026-12-07 | Re-recorded: module number corrected (742d39a); content unchanged |
| apdr/ch7-functions-tuples-lists.html | 8483a7ce811d | 2026-12-07 | Re-recorded: module number corrected (742d39a); content unchanged |
| apdr/ch7a-advanced-concepts-lab.html | 1175ffa21baf | 2026-12-07 | Re-recorded: script or markup change only; page text unchanged |
| apdr/ch7a-advanced-concepts.html | 219df7b89d2d | 2026-12-07 | Re-recorded: script or markup change only; page text unchanged |
| apdr/ch8-recursion-dictionaries-lab.html | e920a5368741 | 2026-12-07 | Re-recorded: module number corrected (742d39a); content unchanged |
| apdr/ch8-recursion-dictionaries.html | 66e3d0daa7e0 | 2026-12-07 | Re-recorded: module number corrected (742d39a); content unchanged |
| apdr/ch89a-concurrency-metaprogramming-lab.html | fd157015abc8 | 2026-12-07 | Re-recorded: script or markup change only; page text unchanged |
| apdr/ch89a-concurrency-metaprogramming.html | fcb923695ec9 | 2026-12-07 | Re-recorded: script or markup change only; page text unchanged |
| apdr/ch9-testing-debugging-lab.html | b5ae8135d5c8 | 2026-12-07 | Re-recorded: module number corrected (742d39a); content unchanged |
| apdr/ch9-testing-debugging.html | 116afb094373 | 2026-12-07 | Re-recorded: module number corrected (742d39a); content unchanged |
| apdr/exercise-0-worked-solutions.html | b43354cd9c03 | 2026-12-07 | Re-recorded: task labels shortened (function names dropped from the summary line); content unchanged |
| eei/appendix-a-coordinate-systems.html | ce386ea5b886 | 2026-12-07 | Re-recorded: script or markup change only; page text unchanged |
| eei/appendix-b-mathematical-tools.html | 4cdc2ab92197 | 2026-12-07 | Re-recorded: script or markup change only; page text unchanged |
| eei/ch1-electrostatic-fields-lab.html | a3d2292ad300 | 2026-12-07 | Re-recorded: module number corrected, empty readouts show … instead of —; content unchanged |
| eei/ch1-electrostatic-fields.html | 3290ba91f5ad | 2026-12-07 | Re-recorded: module number corrected (742d39a); content unchanged |
| eei/ch2-stationary-currents-lab.html | db10eaf8bf35 | 2026-12-07 | Re-recorded: module number corrected, empty readouts show … instead of —; content unchanged |
| eei/ch2-stationary-currents.html | 51afa74282fb | 2026-12-07 | Re-recorded: module number corrected (742d39a); content unchanged |
| eei/ch3-dc-networks-lab.html | ba7d90e979f7 | 2026-12-07 | Re-recorded: module number corrected (742d39a); content unchanged |
| eei/ch3-dc-networks.html | 6131f69c8c97 | 2026-12-07 | Re-recorded: module number corrected (742d39a); content unchanged |
| eei/exercise-1-worked-solutions.html | f3f8ad94968f | 2026-12-07 | Re-recorded: script or markup change only; page text unchanged |
| eei/exercise-2-worked-solutions.html | 2f9a38c58213 | 2026-12-07 | Re-recorded: script or markup change only; page text unchanged |
| eei/exercise-3-worked-solutions.html | bd826708c1b6 | 2026-12-07 | Re-recorded: script or markup change only; page text unchanged |
| eei/exercise-4-worked-solutions.html | 34c4dafeb2e2 | 2026-12-07 | Re-recorded: script or markup change only; page text unchanged |
| eei/exercise-5-worked-solutions.html | 9f85e1a42ffa | 2026-12-07 | Re-recorded: script or markup change only; page text unchanged |
| eei/exercise-6-worked-solutions.html | 99de4ec60613 | 2026-12-07 | Re-recorded: script or markup change only; page text unchanged |
| eei/tutorial-1-worked-solutions.html | 09bf04e1c6c8 | 2026-12-07 | Re-recorded: script or markup change only; page text unchanged |
| eei/tutorial-2-worked-solutions.html | 768172fcbd31 | 2026-12-07 | Re-recorded: script or markup change only; page text unchanged |
| eei/tutorial-3-worked-solutions.html | 5a9932bd9857 | 2026-12-07 | Re-recorded: script or markup change only; page text unchanged |
| eei/tutorial-4-worked-solutions.html | 9620c266d259 | 2026-12-07 | Re-recorded: script or markup change only; page text unchanged |
| eei/tutorial-5-worked-solutions.html | 74766b46dde8 | 2026-12-07 | Re-recorded: script or markup change only; page text unchanged |
| eei/tutorial-6-worked-solutions.html | 92733f988956 | 2026-12-07 | Re-recorded: script or markup change only; page text unchanged |
| mei/appendix-a-trigonometry.html | be35df8ad4fd | 2026-12-07 | Re-recorded: script or markup change only; page text unchanged |
| mei/appendix-b-calculation-rules.html | 1f87e25ddbb7 | 2026-12-07 | Re-recorded: script or markup change only; page text unchanged |
| mei/appendix-x-exam-sheet-i.html | ca5b80dc055a | 2026-12-07 | Re-recorded: script or markup change only; page text unchanged |
| mei/ch1-statements-logic-sets-lab.html | b828b0caaa0d | 2026-12-07 | Re-recorded: module number corrected (742d39a); content unchanged |
| mei/ch1-statements-logic-sets.html | f8cdb822650d | 2026-12-07 | Re-recorded: module number corrected (742d39a); content unchanged |
| mei/ch2-real-numbers-lab.html | 2873fbd99e2e | 2026-12-07 | Re-recorded: module number corrected (742d39a); content unchanged |
| mei/ch2-real-numbers.html | e722e5f6c1d2 | 2026-12-07 | Re-recorded: module number corrected, links to Appendix B and Appendix X added; content unchanged |
| mei/ch3-mappings-lab.html | 8d540d8f7d8a | 2026-12-07 | Re-recorded: module number corrected (742d39a); content unchanged |
| mei/ch3-mappings.html | c940f6ac20f6 | 2026-12-07 | Re-recorded: module number corrected (742d39a); content unchanged |
| mei/ch4-complex-numbers-lab.html | 6835d71c4f69 | 2026-12-07 | Re-recorded: module number corrected (742d39a); content unchanged |
| mei/ch4-complex-numbers.html | 5c5c7b49e9b3 | 2026-12-07 | Re-recorded: module number corrected (742d39a); content unchanged |
| mei/exercise-1-worked-solutions.html | 958480fea434 | 2026-12-07 | Re-recorded: script or markup change only; page text unchanged |
| mei/exercise-2-worked-solutions.html | 8e8dc016e8c9 | 2026-12-07 | Re-recorded: script or markup change only; page text unchanged |
| mei/exercise-3-worked-solutions.html | 726701a54eb3 | 2026-12-07 | Re-recorded: script or markup change only; page text unchanged |
| mei/exercise-4-worked-solutions.html | f4fedb8f152f | 2026-12-07 | Re-recorded: script or markup change only; page text unchanged |
| mei/exercise-5-worked-solutions.html | a089888f594d | 2026-12-07 | Re-recorded: script or markup change only; page text unchanged |
| mei/exercise-6-worked-solutions.html | 34e58fa3d32b | 2026-12-07 | Re-recorded: script or markup change only; page text unchanged |
| apdr/exercise-1-worked-solutions.html | 5f79701697c5 | 2026-12-08 | Correct; page code passes the Week 01 public and hidden tests (40/40); format rules (PNG chunks, GIF blocks, ZIP EOCD, UTF-8 ranges) checked |
| apdr/exercise-2-worked-solutions.html | a3454746ad69 | 2026-12-08 | Correct; code 40/40 on Week 02 tests; ULP, Kahan and n = 3/4/10 stress values recomputed; justification now asks for the index audit_drift reports |
| apdr/exercise-3-worked-solutions.html | 46f7e63629b9 | 2026-12-08 | Correct; code 40/40 on Week 03 tests; new Task 4 tie rule and checksum example checked |
| apdr/exercise-4-worked-solutions.html | d9a8f4bdeac0 | 2026-12-08 | Correct; code 40/40 on Week 04 tests; written justification checked |
| apdr/exercise-5-worked-solutions.html | 899076a08255 | 2026-12-08 | Correct; code 40/40 on Week 05 tests; concatenation timing claim reproduced (0.35 s for 20,000) |
| apdr/exercise-6-worked-solutions.html | 1d90d68b0566 | 2026-12-08 | Correct; code 40/40 on Week 06 tests; 29 naive vs 19 memoized calls reproduced on the sample chart |
| apdr/blackboard-exercise-7-worked-solutions.html | 45bb3cb7aee2 | 2026-12-08 | Correct; trace, 21/22 midpoint counts, factorial crossover at 25 and 12 d 25 min 36 s recomputed; index/element sentence reworded |
| mei/ch5-vector-spaces.html | c52ad31fe09c | 2026-12-08 | Correct; every example, practice answer and exam answer recomputed; self-check citation (9, 18) → (9) |
| mei/ch5-vector-spaces-lab.html | 48fd7a43a244 | 2026-12-08 | Pass |
| js/mei/ch5-lab.js | b3eb6ff05a37 | 2026-12-08 | Pass; all 16 challenges and keyed answers checked |
| mei/ch6-matrices.html | 597a1ef3cc3c | 2026-12-08 | Correct; every product, inverse, determinant, eigen and least-squares result recomputed; three repeated notes removed, plan counts 28 problems |
| mei/ch6-matrices-lab.html | 2d894930f4e8 | 2026-12-08 | Pass |
| js/mei/ch6-lab.js | d45293cd7f21 | 2026-12-08 | Pass; all 24 challenges checked; negatives now print with a true minus and brackets in products |
| mei/exercise-7-worked-solutions.html | 81f7a3c06a8c | 2026-12-08 | Correct; zeros, logarithm branches, dependence relation, roots and Möbius parts recomputed; 7.13 e reworded |
| mei/exercise-8-worked-solutions.html | 0fe8af743760 | 2026-12-08 | Correct; norms, Gram–Schmidt, square vertex, L² norms, sampled scalar product recomputed; max-norm bisector checked on a grid |
| eei/tutorial-7-worked-solutions.html | eed749a78cd3 | 2026-12-14 | Pass. Checked Tasks 11–12 against the sheet and independent nodal solves. Clarified the DC equivalent and restored its voltage arrows. |
| eei/tutorial-8-worked-solutions.html | d5b420562cb3 | 2026-12-14 | Pass. Checked Tasks 13–14 against the sheet and independent nodal solves. Restored figure values, voltage and capacitor labels, and corrected the topic links. |
| eei/ch4-stationary-magnetic-fields.html | 57070956863d | 2026-12-14 | Pass after clarifying field and linkage assumptions, slide slips including the gap-only approximation, and answer and self-check wording. All numeric answers verified. |
| eei/ch4-stationary-magnetic-fields-lab.html | 2d9c9ba1d06b | 2026-12-14 | Pass after clarifying signed axes, model assumptions and generated practice. Checked the six experiments and their guide references. |
| js/eei/ch4-lab.js | 3c65ef98b9fd | 2026-12-14 | Pass after correcting explanation precision and staged readouts. Recomputed all 24 fixed keys and 50 generated samples per experiment in Python, plus all 345 parameter combinations. |
| js/eei/ch4-physics.js | 3260a574ee55 | 2026-12-14 | Pass. Verified every formula, unit and sign convention against the guide and printed slides 263–265, 273, 286–288, 298–301, 315–319, 322–323 and 330–334. |
| eei/ch4-stationary-magnetic-fields.html | 7f9aa8c586a7 | 2026-12-14 | Pass. Verified six new lab destinations and their section placement. Five link lines are the only changes since 57070956863d. |
| eei/exercise-7-worked-solutions.html | 70f341fa3cde | 2026-12-14 | Pass. Recomputed Tasks 16–17 and their plots. Restored the coaxial figure labels and clarified the current-density boundary markers. |
| eei/exercise-8-worked-solutions.html | 4f56902d0bf5 | 2026-12-14 | Pass. Recomputed Tasks 18–19, including winding signs, fluxes, field plot and inductances. Restored source dimensions in the core figures. |
| eei/tutorial-9-worked-solutions.html | 63f08ba64d29 | 2026-12-14 | Pass. Recomputed both Task 15 fields, the sheet jump and every plot sample. No content corrections needed. |
| eei/ch5-time-varying-electromagnetic-field.html | aa587e3f4c0c | 2026-12-14 | Pass after clarifying flux and voltage references, transformer limits and dot signs, slide slips, and practice and self-check wording. All numerical results verified. |
| eei/ch5-time-varying-electromagnetic-field-lab.html | e35d41470c2d | 2026-12-14 | Pass after widening the coupled-coils section to §5.4.1–5.4.2 (the dot rule is in §5.4.2) and stating the stage assumptions (100 ms current ramps, 100 ms primary-voltage ramp, same time window for the doubled frequency). Checked the six experiments and their guide references. |
| js/eei/ch5-lab.js | 330d51f8ec40 | 2026-12-14 | Pass after rewording two explanations, an ambiguous prompt, article slips and the dot-challenge references. Recomputed all 24 fixed keys, every readout, and all 852 distinct generated challenges (answers, option sets and explanation numbers) in Python. |
| js/eei/ch5-physics.js | 562da76c99a0 | 2026-12-14 | Pass. Verified every formula, unit and sign convention against the guide and printed slides 347–354, 357, 361–363, 365–367, 377–378, 384–388, 391–396, 398 and 401–403. No corrections needed. |
| eei/ch5-time-varying-electromagnetic-field.html | 16eaa2750496 | 2026-12-14 | Pass. Verified the five lab-link lines and their six anchors; they are the only changes since aa587e3f4c0c. |
| eei/exercise-9-worked-solutions.html | 579e1e791f5b | 2026-12-14 | Pass after centring the top and bottom resistors in the loop figure as on the sheet and clarifying the current caption. Recomputed Tasks 20–21: both voltmeter paths and signs, the two plotted curves, node potentials, 70 W and 41 μJ. |
| eei/exercise-10-worked-solutions.html | 00cb59dae773 | 2026-12-14 | Pass after redrawing n(t) in the Task 23 figure to match the formulas and noting where the sheet's own figure disagrees. Recomputed R, L11, M, k, the signed M′ and k′, the dot convention, both field plots and the rotating-coil flux and voltage. |
| eei/tutorial-10-worked-solutions.html | 1618deb7185b | 2026-12-14 | Pass after correcting the direction of the i2-only flux (down the left return, up the right) and the symmetry wording. Re-derived the winding sense from the 600 dpi figure: M = 0, L11 = 2N1²/R_mG, L22 = 2N2²/R_mG, triangle peak UT/L11. |
| eei/tutorial-11-worked-solutions.html | eb1d0949e03a | 2026-12-14 | Pass. Recomputed flux, voltage, current, both side forces, the half-wavelength case, the power balance and all five plots. No content corrections needed. |
| js/eei/ch1-physics.js | ebcef6129bf5 | 2026-12-14 | Pass. Checked slides 8, 13–19, 35–47, 53, 60–63, 70–73, 79, 85–88, 96–104 and 109–112 against the guide and independent Python values. Fixed point-charge singularities and the empty-gap calculation. |
| js/eei/ch2-physics.js | 25aeb76163b8 | 2026-12-14 | Pass. Checked slides 119–125, 128–134, 139, 143, 147–150 and 154–156 against the guide and independent Python values. No formula corrections needed. |
| js/eei/ch3-physics.js | 8d03f73de9ab | 2026-12-14 | Pass. Checked slides 167, 172–176, 186–196, 200–227 and 230–248 against the guide and independent Python values. Fixed open-load power and the efficiency limit. |
| js/eei/ch1-lab.js | 81feddf9ff96 | 2026-12-14 | Verified point-charge overlap and recovery in a stand-in DOM with all overlays enabled. Checked all 20 fixed answers against the formulas. Browser verification was blocked by the sandbox. |
| eei/ch1-electrostatic-fields.html | 68a42ce5c93c | 2026-12-14 | Link-only edit: worked-solution links in the study plan and practice intro; content unchanged since the previous row. |
| eei/ch2-stationary-currents.html | 631a9ddfdb4e | 2026-12-14 | Link-only edit: worked-solution links in the study plan and practice intro; content unchanged since the previous row. |
| eei/ch3-dc-networks.html | 3beb68fca437 | 2026-12-14 | Link-only edit: worked-solution links in the study plan and practice intro; content unchanged since the previous row. |
| eei/ch4-stationary-magnetic-fields.html | 119996f85460 | 2026-12-14 | Link-only edit: worked-solution links in the study plan and practice intro; content unchanged since the previous row. |
| eei/ch5-time-varying-electromagnetic-field.html | 6122df38e248 | 2026-12-14 | Link-only edit: worked-solution links in the study plan and practice intro; content unchanged since the previous row. |
| eei/ch1-electrostatic-fields.html | bfd2762856ed | 2026-12-14 | Checked slides 3–112 across §§1.1–1.14. Corrected charge ratios, signed work, Gauss/interface wording and slab fields. Verified the numbered slips against rendered slides and recomputed practice. |
| eei/ch1-electrostatic-fields-lab.html | 8b1683e4983c | 2026-12-14 | Checked five experiments and 20 fixed challenges against the deck. Corrected voltage convention, metal-slab explanation, density notation and signed interface arrows in ch1-lab.js. |
| eei/exercise-1-worked-solutions.html | 5878cb56dae6 | 2026-12-14 | Checked Tasks 1–3 and figures on pp. 1–2. Kept the stated loop orientation and clarified that the vortex integral has the sign of H₀ in that orientation. |
| eei/exercise-2-worked-solutions.html | 2f9a38c58213 | 2026-12-14 | Checked Tasks 4–6 and figures on pp. 7–8. Force ratio recomputed as 2.27 × 10³⁹. Task 6c retains both readings of the unspecified starting point. |
| eei/exercise-3-worked-solutions.html | 177b8e6f2ed7 | 2026-12-14 | Checked Tasks 7–8 and figures on pp. 13–14. Corrected the potential direction in 8a and made the fixed-voltage work assumptions explicit in 8d. |
| eei/exercise-4-worked-solutions.html | 100c38f62e9d | 2026-12-14 | Checked Tasks 9–10 and figures on pp. 20–21. Corrected the signed capacitance prompt and transcribed the bore and exterior limits explicitly. |
| eei/tutorial-1-worked-solutions.html | 26c24103bcc3 | 2026-12-14 | Checked Tasks 1–3 and the angular table on pp. 1–2. Restored given values and directions in the prompts, and recomputed conversions and coordinates. |
| eei/tutorial-2-worked-solutions.html | 768172fcbd31 | 2026-12-14 | Checked Tasks 4–5 on p. 3. Integrated both charge-density profiles with the sheet’s bounds and confirmed the results. |
| eei/tutorial-3-worked-solutions.html | edc5070243c8 | 2026-12-14 | Checked Tasks 6–7 and figures on pp. 4–5. Matched the force-subscript convention and clarified coordinates and separations. Recomputed the force balance. |
| eei/tutorial-4-worked-solutions.html | f72dbcf814fa | 2026-12-14 | Corrected Task 8e–g using Fig. 4.1 on p. 6. The air and overlap strips form parallel series stacks. Confirmed the linear capacitance and both endpoints. |
| eei/tutorial-5-worked-solutions.html | 3940ec1fa8da | 2026-12-14 | Checked Task 9 and Fig. 5.1 on p. 7. Clarified tangential field continuity, moved the field sketch into the answer, restored numerical givens and recomputed 228 pF. |
| eei/ch3-dc-networks.html | e4a714519d0f | 2026-12-14 | Slides 161–249 checked and eight slips verified on rendered slides. Filled coverage gaps, clarified notation and signs, and recomputed examples, practice and exams. |
| eei/ch3-dc-networks-lab.html | aa6a7dc64635 | 2026-12-14 | Five experiments checked against slides 172–233. Corrected KVL wire, signed-current explanation and divider animation. Verified 20 fixed and 1,500 sampled generated challenges. |
| eei/exercise-6-worked-solutions.html | 7d1d755b3a7e | 2026-12-14 | Sheet pp. 34–35, Figs. 6.1–6.4 checked. Restored switch, reference arrows and adjustable bridge contact. Recomputed Tasks 13–15 and expanded both bridge voltages. |
| js/eei/ch1-lab.js | 2d6522e70736 | 2026-12-14 | Re-checked against the supplied Chapter 1 slides with the lab page (#68 item 6); drawing and explanation fixes, answer keys unchanged. |
| js/eei/ch3-lab.js | a391c6c26e7c | 2026-12-14 | Re-checked against the supplied Chapter 3 slides with the lab page (#68 item 6); drawing and explanation fixes, answer keys unchanged. |
| eei/ch2-stationary-currents.html | db803fdbac3d | 2026-12-14 | Slides 113–159 re-checked and 12 new figures and captions verified (directions, angles, plot values 0.9571 and 1.0507, tolerance interval). Added dI/dt, n_E, DC and displacement-current remark, R(T), integral Ohm's law, mechanical analogy and five verified slips; self-check refraction item now cites exam 2c. |
| eei/ch2-stationary-currents-lab.html | db10eaf8bf35 | 2026-12-14 | Re-checked against slides 117–156; section refs and prompts match, no change needed. |
| js/eei/ch2-lab.js | 59e39e3c26e7 | 2026-12-14 | All 24 fixed challenges recomputed against the slides; answers unchanged. Carrier density now written nE as on slide 131. Note: wire-length and wire-area start and end in the same state, so their reveal shows no change. |
| eei/exercise-5-worked-solutions.html | 77b2c369e24f | 2026-12-14 | Sheet pp. 27–28 and Figs. 5.1–5.2 checked; all answers recomputed and unchanged. Task 11 now says V1 and V2 are the inner and outer electrode potentials, as U12 on the sheet. |
| eei/tutorial-6-worked-solutions.html | a45d48b15d19 | 2026-12-14 | Task 10 and Fig. 6.1 on p. 8 checked; J, E, U12 and R unchanged. Connected-topic links corrected (resistance is §2.2.3, not §2.2.4) and §2.3 added. |
| eei/tutorial-12-worked-solutions.html | 2e8398947416 | 2026-12-14 | Pass against PDF pp. 16–17. Recomputed all nine answers and clarified signed phase and the 21b quadrant correction. |
| eei/tutorial-13-worked-solutions.html | ebfc90f468bc | 2026-12-14 | Pass against PDF pp. 18–19. Verified both circuits, references, all seven answers and phasor coordinates, and added the 23c scale bars. |
| eei/ch2-stationary-currents.html | 5a1930d0f367 | 2026-12-14 | Verified practice 5 (0.030 V/m), derived practice 25 (60° from the normal) from slides 136 and 147–150, and checked plan and self-check references. |
| eei/ch2-stationary-currents-lab.html | 04a987001a97 | 2026-12-14 | Corrected signed flux and electron drift, specified the laminar pipe model, and clarified drag and heat; checked against slides 119–125, 129, 137–139 and 153–159. |
| js/eei/ch2-lab.js | 94cb8fd1b0a8 | 2026-12-14 | Verified start and reveal resistances of 0.020 → 0.040 Ω and 0.080 → 0.020 Ω against slide 139 and confirmed the keyed ratios 2 and 0.25. |
| eei/ch3-dc-networks-lab.html | 53c3a1ded1ef | 2026-12-14 | Aligned the pipe analogy with the source polarity and signed junction and loop balances on slides 186–196, and clarified hydraulic losses. |
| apdr/ch10-object-oriented-programming-lab.html | 23b164f35cac | 2026-12-15 | Navigation-only edits since the previous row (692b16a Guide/Lab rail switch, bc5a3f6 skill-count folding); content unchanged. |
| apdr/ch10-object-oriented-programming.html | 6ab7b5e87783 | 2026-12-15 | Navigation-only edits since the previous row (692b16a Guide/Lab rail switch, bc5a3f6 skill-count folding); content unchanged. |
| apdr/ch1011a-advanced-object-oriented-programming.html | 2c229ea5f0bd | 2026-12-15 | Navigation-only edits since the previous row (692b16a Guide/Lab rail switch, bc5a3f6 skill-count folding); content unchanged. |
| apdr/ch11-classes-inheritance-lab.html | f08376b47ce1 | 2026-12-15 | Navigation-only edits since the previous row (692b16a Guide/Lab rail switch, bc5a3f6 skill-count folding); content unchanged. |
| apdr/ch11-classes-inheritance.html | dea7f4a51292 | 2026-12-15 | Navigation-only edits since the previous row (692b16a Guide/Lab rail switch, bc5a3f6 skill-count folding); content unchanged. |
| apdr/ch2-computers.html | 8c3d898fadcf | 2026-12-15 | Navigation-only edits since the previous row (692b16a Guide/Lab rail switch, bc5a3f6 skill-count folding); content unchanged. |
| apdr/ch3-data-representation.html | 20ce955560a1 | 2026-12-15 | Navigation-only edits since the previous row (692b16a Guide/Lab rail switch, bc5a3f6 skill-count folding); content unchanged. |
| apdr/ch34a-integer-and-floating-point.html | a1c286fec4bd | 2026-12-15 | Navigation-only edits since the previous row (692b16a Guide/Lab rail switch, bc5a3f6 skill-count folding); content unchanged. |
| apdr/ch4-floating-point-numbers.html | 8e08c3cd91b0 | 2026-12-15 | Navigation-only edits since the previous row (692b16a Guide/Lab rail switch, bc5a3f6 skill-count folding); content unchanged. |
| apdr/ch5-memory-organisation.html | 316103c6baa5 | 2026-12-15 | Navigation-only edits since the previous row (692b16a Guide/Lab rail switch, bc5a3f6 skill-count folding); content unchanged. |
| apdr/ch56a-numbers-memory-models.html | e2fdac227fb1 | 2026-12-15 | Navigation-only edits since the previous row (692b16a Guide/Lab rail switch, bc5a3f6 skill-count folding); content unchanged. |
| apdr/ch6-branching-and-iteration.html | 2224a1e6f9d0 | 2026-12-15 | Navigation-only edits since the previous row (692b16a Guide/Lab rail switch, bc5a3f6 skill-count folding); content unchanged. |
| apdr/ch7-functions-tuples-lists.html | 150d3091992e | 2026-12-15 | Navigation-only edits since the previous row (692b16a Guide/Lab rail switch, bc5a3f6 skill-count folding); content unchanged. |
| apdr/ch7a-advanced-concepts.html | 9e05e372b5cc | 2026-12-15 | Navigation-only edits since the previous row (692b16a Guide/Lab rail switch, bc5a3f6 skill-count folding); content unchanged. |
| apdr/ch8-recursion-dictionaries.html | 4a7e94c86e4f | 2026-12-15 | Navigation-only edits since the previous row (692b16a Guide/Lab rail switch, bc5a3f6 skill-count folding); content unchanged. |
| apdr/ch89a-concurrency-metaprogramming.html | 3ef7378a5c1b | 2026-12-15 | Navigation-only edits since the previous row (692b16a Guide/Lab rail switch, bc5a3f6 skill-count folding); content unchanged. |
| apdr/ch9-testing-debugging-lab.html | 98c18b237f02 | 2026-12-15 | Navigation-only edits since the previous row (692b16a Guide/Lab rail switch, bc5a3f6 skill-count folding); content unchanged. |
| apdr/ch9-testing-debugging.html | 201c51081d42 | 2026-12-15 | Navigation-only edits since the previous row (692b16a Guide/Lab rail switch, bc5a3f6 skill-count folding); content unchanged. |
| js/apdr/ch2-physics.js | ebef08128940 | 2026-12-15 | Checked Newton updates, Boolean tables, NAND and delay. Fixed intermediate overflow in the update and residual. |
| js/apdr/ch3-physics.js | eee4cd1e563a | 2026-12-15 | Checked bases, encodings, ASCII, column arithmetic and signed overflow. Preserved exact 30-bit products and validated column inputs. |
| js/apdr/ch34-physics.js | a174cec1b203 | 2026-12-15 | Checked integer rules, binary fractions, spacing and IEEE fields. Uses the corrected decimal cancellation, quadratic and Sterbenz calculations. |
| js/apdr/ch4-physics.js | 408e8afe2352 | 2026-12-15 | Checked binary32 and binary64 boundaries with struct, Decimal and Fraction. Fixed rounding, special values, normalisation, and shared stability calculations. |
| js/apdr/ch5-physics.js | 0ea47bac79a1 | 2026-12-15 | Checked address capacities, bank and row selection, chip and module capacity, and byte order through the supported boundaries. |
| js/apdr/ch56-physics.js | f210145019af | 2026-12-15 | Checked the shared numeric rules, cache mapping, AMAT, MESI and store buffering. A read miss now distinguishes whether another cache holds a copy. |
| js/apdr/ch6-physics.js | 61877127c154 | 2026-12-15 | Checked arithmetic, string and loop traces against CPython. Fixed nonfinite arithmetic, code-point indexing, zero divisors and the empty-loop trace. |
| js/apdr/ch7-physics.js | c6aade835526 | 2026-12-15 | Ran guide and lab programs against CPython. Fixed tuple generation, string and range semantics, scope, augmented assignment, docstrings and syntax errors. |
| js/apdr/ch7a-physics.js | 51849bfee414 | 2026-12-15 | Checked Python and C++ traces plus factorial from 0 to 12. Fixed blank input, inherited selectors, IR generation and CPython wording. |
| js/apdr/ch89a-physics.js | 1907847a5d26 | 2026-12-15 | Checked scheduling, decorators, metaclasses and testing traces. Clarified GIL scope, decorator evaluation order and autospec, and validated selectors. |
| js/apdr/ch1011a-physics.js | bcbedde8e109 | 2026-12-15 | Checked aliasing, descriptors, protocols, C3 and design traces. Fixed lookup precedence, super() search and inherited selectors. |
| js/apdr/ch12-physics.js | d389aff41ae2 | 2026-12-15 | Checked Boolean tables, ANF, OBDDs and minimal covers against Python. Fixed the transition model and variable-order validation. |
| js/apdr/ch4-lab.js | 809c4614427a | 2026-12-15 | Preserves decimal sandbox input for IEEE encoding and decimal arithmetic. Displays signed zero and handles special fields. Fixed keys verified. |
| js/apdr/ch34-lab.js | c22d062946ca | 2026-12-15 | Uses exact decimal text in fraction expansion and cancellation, and shows the computed discriminant. Fixed keys verified. |
| js/apdr/ch56-lab.js | 00908dc3afba | 2026-12-15 | Uses exact decimal text in cancellation and shows the computed discriminant. Fixed keys verified. |
| js/apdr/ch12-lab.js | c3c782de7a2d | 2026-12-15 | An empty minterm list shows the constant zero function. Fixed keys verified. |
| apdr/ch10-object-oriented-programming.html | 0b1332bf0a31 | 2026-12-15 | Rechecked against 10_Object_Oriented_Programming.pdf (21 slides): added slides 3-4, 6-10, 12-13, 18, 21 content, full Coordinate class run in python3; slips rewritten and labelled (slides 14, 17, 16/18, 19 confirmed on render; 6 uncertain); false slide-19 underscore slip removed |
| apdr/ch10-object-oriented-programming-lab.html | 23b164f35cac | 2026-12-15 | Rechecked against slides; unchanged, experiments agree |
| js/apdr/ch10-lab.js | e948aaf5ee77 | 2026-12-15 | All 24 challenges checked against slides and python3 (distance 5, 1/2+1/3=5/6, inverse 5/3); unchanged |
| apdr/ch1011a-advanced-object-oriented-programming.html | f47ba25eb777 | 2026-12-15 | Rechecked against Lecture 1011a.pdf: source note renamed; added missing deck topics (everything-is-object, interning, PyLongObject size, GIL, generational GC, LSP, duck typing, variance formula, generics, metaclass chain, reflection, vtable, inline cache, Borg vs singleton, observer, mixin, GoF decorator, factory vs constructor, class decorators, conclusion); slips relabelled and 7 slips added (slides 5, 7, 9, 35, 42, 49, 50), all checked on rendered slides and by running the code; broken #exp-dispatch link removed |
| apdr/ch1011a-advanced-object-oriented-programming-lab.html | 9f1933838dae | 2026-12-15 | Source note names Lecture 1011a.pdf; design experiment extended to 11.1 with a pairwise-dispatch case; challenges agree with slides |
| js/apdr/ch1011a-lab.js | a20fd926f60b | 2026-12-15 | Added design-dispatch challenge (singledispatch uses first argument only, slide 35); other challenges agree with slides |
| js/apdr/ch1011a-physics.js | fd5384fdcc9a | 2026-12-15 | Added design/dispatch trace; other traces agree with slides |
| apdr/ch11-classes-inheritance.html | 72e911449366 | 2026-12-15 | Re-checked against 11_Classes and Inheritance.pdf: added class definition/__init__/self/object, dot notation, __str__ output, Dog/Shepherd method details, zfill getter, OOP summary; slips relabelled and extended (slides 6, 7, 13, 14, 16-19, 21 checked rendered); all examples run in python3 |
| apdr/ch11-classes-inheritance-lab.html | f08376b47ce1 | 2026-12-15 | Re-checked against the deck; unchanged, no discrepancies |
| js/apdr/ch11-lab.js | a4efe9a36327 | 2026-12-15 | All 24 challenges agree with the slides and the python3 runs; unchanged |
| apdr/ch12a-boolean-algebra.html | 74e88892f1d8 | 2026-12-15 | Re-checked against Lecture 12a.pdf (48 slides): content matches; Python examples rerun; source note renamed to Lecture 12a.pdf; slips rewritten with Error / Notation clash / Uncertain labels, at most three sentences each, all confirmed on rendered slides |
| apdr/ch12a-boolean-algebra-lab.html | 1043aa59222e | 2026-12-15 | Re-checked against Lecture 12a.pdf: experiments and options agree; source note renamed to Lecture 12a.pdf |
| js/apdr/ch12-lab.js | c3c782de7a2d | 2026-12-15 | Re-checked against Lecture 12a.pdf: challenge answers and explanations recomputed; no change |
| js/apdr/ch12-physics.js | d389aff41ae2 | 2026-12-15 | Re-checked: ANF, OBDD, minimiser and hazard maths agree with the slides; no change |
| apdr/ch2-computers.html | e33eeb705ba2 | 2026-12-15 | Rechecked against 02_computers.pdf (slides 1-49): numbers, tables, circuits, slide cites and source note correct; added slide 2/13/21-22/28 content; slips section rewritten as labelled Error/Notation clash/Uncertain items, each confirmed on rendered slides 5, 7, 9, 10, 18, 20, 24, 31, 35, 40, 42, 49. |
| apdr/ch2-computers-lab.html | 802ceee1555a | 2026-12-15 | Checked against deck and challenge dump: no change needed. |
| js/apdr/ch2-lab.js | fa150f9e449b | 2026-12-15 | 16 challenges recomputed (sqrt 4.167/4.003, residual 49/36, umbrella, NAND builds, delay model); slide 31 and 48 cites correct; no change. |
| js/apdr/ch2-physics.js | ebef08128940 | 2026-12-15 | Rules match slides (sqrt step, umbrella, NAND NOT/AND/OR); no change. |
| apdr/ch3-data-representation.html | 25529174887f | 2026-12-15 | Re-checked against 03_data_representation.pdf (41 slides); fixed carry rule (total 3 writes 1, carries 1), one's complement hardware row, octal/hex remark; slips relabelled Error/Uncertain and slide 39 and 40 slips added; all practice and exam answers recomputed |
| apdr/ch3-data-representation-lab.html | 3c0190c561c9 | 2026-12-15 | Re-checked against the deck, no change needed |
| js/apdr/ch3-lab.js | 20cd14b35c82 | 2026-12-15 | All 20 challenges and why-texts recomputed against the deck, no change needed |
| js/apdr/ch3-physics.js | eee4cd1e563a | 2026-12-15 | Conversion, encoding, BCD, ASCII and arithmetic functions agree with the deck, no change needed; node tests pass |
| apdr/ch34a-integer-and-floating-point.html | 229c8404bcf7 | 2026-12-15 | Rechecked against Lecture 34a (41 slides, rendered): all deck sections taught, worked examples and Python/C-trace outputs rerun and match; fixed 4.5 x−y==0 to "for finite x and y", source note and slips intro name "Lecture 34a", slips relabelled Error/Notation clash/Uncertain and confirmed on rendered slides, added slide 15 slip, dropped slide 17 non-slip |
| apdr/ch34a-integer-and-floating-point-lab.html | 8808d78ea80e | 2026-12-15 | Challenges and sandbox match slides 2–23 (ranges, excess-4, ε, cancellation 80%, Sterbenz, FMA, IEEE fields); source note now names "Lecture 34a"; no memory experiments by design |
| js/apdr/ch34-lab.js | c22d062946ca | 2026-12-15 | Rechecked against Lecture 34a: all 24 challenge answers and generators agree with the slides; unchanged |
| js/apdr/ch34-physics.js | a174cec1b203 | 2026-12-15 | Rechecked: thin wrapper over ch3/ch4 physics; unchanged, tests pass |
| apdr/ch4-floating-point-numbers.html | 253b0cee6994 | 2026-12-15 | Rechecked against 04_floating_point_numbers.pdf (50 slides, rendered); worked examples now use slide 8, 16 and 34 numbers, aliases (slide 5), overflow examples (slide 37), rounding wording (slide 35) fixed; slips relabelled Error, Notation clash or Uncertain with new slide 35 entry; all practice and exam answers and Python examples re-run |
| apdr/ch4-floating-point-numbers-lab.html | 28ec843005ea | 2026-12-15 | Checked against the deck: five experiments cover 4.1 to 4.5, source note names 04_floating_point_numbers.pdf; no change |
| js/apdr/ch4-lab.js | 809c4614427a | 2026-12-15 | Every challenge and generator re-derived against the slides (gaps, fractions, 42.6875, BEC0 0000, special values); no change; node tests pass (382) |
| js/apdr/ch4-physics.js | 408e8afe2352 | 2026-12-15 | Calculations match the slides (rounding half-up decimal, ties-to-even binary, IEEE fields); cancellation, stableQuadratic and Sterbenz helpers go beyond the deck but are unused by the guide; no change |
| apdr/ch5-memory-organisation.html | d7d5641a7d6d | 2026-12-15 | Re-checked against 05_memory_organisation.pdf (42 slides): added slide 4/7-9/11 memory places, cache and typical-range table, slides 14-18 addressing, slides 19-20 endian lists and etymology, slides 24-27 views, slide 31 alignment, slides 39-42 interleave examples and uses; exam 1 byte/word wording fixed; self-check item capacity (16 to 17); slips section added (slides 28-29 string error, 7/30 and 18 notation clashes); source note correct |
| apdr/ch5-memory-organisation-lab.html | f3a6842e7f6b | 2026-12-15 | Re-checked against the slides: experiments and challenges agree; unchanged |
| js/apdr/ch5-lab.js | 2487fe8eaeac | 2026-12-15 | Re-checked against the slides: answers agree; aligned-access challenge prompt reworded (it gave away its answer) |
| js/apdr/ch5-physics.js | 0ea47bac79a1 | 2026-12-15 | Re-checked: capacity, endian, module and interleave rules agree with slides 30, 24-27, 33-37, 39 and 41; unchanged |
| apdr/ch56a-numbers-memory-models.html | 6780097ce812 | 2026-12-15 | Re-checked against Lecture 56a.pdf: added missing deck topics (V=Cin xor Cout, ring/phi map, Booth, shifts, rounding modes, ULP, summation and Kahan, 1-cos(x), memory wall and latency table, cache design, stride, DAXPY, packed structs, MESI table and trace, SC/TSO/store buffers, fences, memory orders, acquire/release, false sharing, takeaways); x-y==0 iff x==y now for finite operands; subnormal speed wording matches p17; practice 71-77 added; source note names Lecture 56a.pdf; slips rewritten and checked on rendered pages; examples run in python3 and C. |
| apdr/ch56a-numbers-memory-models-lab.html | f44c154ff4aa | 2026-12-15 | Re-checked: challenges (AMAT, set mapping, SoA, MESI E/S/M, TSO store buffering) agree with the deck; source note now names Lecture 56a.pdf. |
| js/apdr/ch56-lab.js | 40302b3cbc8a | 2026-12-15 | Re-checked: challenge text agrees with the deck; header comment said Chapter 34a, now 56a. |
| js/apdr/ch56-physics.js | e770ccb244e7 | 2026-12-15 | Re-checked: AMAT, cache set, MESI read and store-buffering helpers agree with the deck; header comment said Chapter 34a, now 56a. |
| apdr/ch6-branching-and-iteration.html | e3808764c17f | 2026-12-15 | Re-checked against the supplied 06_branching_and_iterations.pdf (all 40 slides; every Python example and answer re-run in Python 3). Slips relabelled Error, Uncertain; slide 32 for-vs-while bullet added; slide 39 and 40 cheer examples and the crossed-out lines described accurately. |
| apdr/ch6-branching-and-iteration-lab.html | 418e2940a731 | 2026-12-15 | Re-checked against the slides; experiments cover 6.2, 6.4, 6.7, 6.8 and 6.9; source note names the deck correctly; unchanged. |
| js/apdr/ch6-lab.js | efe31764e62d | 2026-12-15 | All 20 fixed challenge keys and explanations re-run in Python 3 and agree with the slides; one explanation reworded (slide 10 rows vs one Python precedence level). |
| js/apdr/ch6-physics.js | 61877127c154 | 2026-12-15 | Re-checked against the slides' programs (sum loops, break and continue, x/y branch); unchanged since the previous row. |
| apdr/ch7-functions-tuples-lists.html | aeb3f91244fb | 2026-12-15 | Re-checked against 07_abstraction_functions_tupels_lists.pdf (39 slides): all sections covered; all Python 3 examples, practice, exam answers re-run; fixed slide-35 near miss (b = 2 is not on the slide), scoped the argument-count and name-lookup claims (default arguments, enclosing scopes), added the nickname picture (slide 34); slips list relabelled, added slide 9 parameter/argument clash and slide 15-16 "cannot modify" error, slide 15 message wording moved to the trap |
| apdr/ch7-functions-tuples-lists-lab.html | 69ab36e34e18 | 2026-12-15 | Re-checked against the slides and guide: experiments and challenges agree; no change |
| js/apdr/ch7-lab.js | 9641f4fb92b4 | 2026-12-15 | Challenges re-checked against slides 29-31 and 35-39; four-removals prompt now says the list is one that fits the lecture's results (slide 29 does not show it) |
| js/apdr/ch7-physics.js | c6aade835526 | 2026-12-15 | Lecture programs match slides 9-16, 21-22, 39; interpreter checked against Python 3 (floor division with negatives, ZeroDivisionError, += on lists); tests/apdr-ch7-physics.test.js pass; no change |
| apdr/ch7a-advanced-concepts.html | 6896c0ca21b3 | 2026-12-15 | Rechecked against Lecture 7a.pdf: added missing slide content (memory/type/abstraction/memory-management/compiler/recursion/induction detail, fact_tail, tree height), name-mangling rule fixed, slips rewritten and confirmed on rendered slides 25, 29, 61, 67, source note names deck; Python examples run |
| apdr/ch7a-advanced-concepts-lab.html | 5112063a4cc8 | 2026-12-15 | Challenges and experiments agree with slides; source note now names "Lecture 7a.pdf" |
| js/apdr/ch7a-lab.js | 1c7b27ff4cd9 | 2026-12-15 | Checked against slides, no change |
| js/apdr/ch7a-physics.js | 8563316fd8ac | 2026-12-15 | Mangling trace now notes dunder names such as __init__ are not mangled; tests pass |
| apdr/ch8-recursion-dictionaries.html | 387de0442c23 | 2026-12-15 | Rechecked against 08_recursion_and_dictionaries.pdf (46 slides): added mult_iter loop, most_common_words, list-vs-dict and iteration-vs-recursion points; corrected Fibonacci base-case/call-count text (18,454,929 and 67 for the guide's bases); fixed practice 17 (words_often return value, now with 'd': 1); slips relabelled and extended (slides 22, 30-32, 34, 39, 41-42); Python examples run |
| apdr/ch8-recursion-dictionaries-lab.html | e920a5368741 | 2026-12-15 | Rechecked against the deck, no change needed; experiments and wording agree with slides |
| js/apdr/ch8-lab.js | 68d72ac235bf | 2026-12-15 | Rechecked against the deck, no change needed; challenge answers verified (mult, fib, palindrome, dict, frequency, flatten) |
| js/apdr/ch8-physics.js | 7fc5afd9cd54 | 2026-12-15 | Rechecked against the deck, no change needed; naiveCalls/memoCalls match the guide's 0-based bases (18,454,929 and 67 at n=34) |
| apdr/ch89a-concurrency-metaprogramming.html | bd291fec410f | 2026-12-15 | Rechecked vs Lecture 89a.pdf: renumbered to deck sections 1.1-1.5, 2.1-2.5, 3.1; added slide examples with run output, cross-language metaprogramming and testing tools; GIL rule made per-interpreter; slips list rebuilt (8 verified); 6 practice problems added; source note names the supplied deck |
| apdr/ch89a-concurrency-metaprogramming-lab.html | daa4aa5f5a42 | 2026-12-15 | Experiments agree with slides; section labels renumbered to deck numbering; source note names the supplied deck |
| js/apdr/ch89a-lab.js | b452c4e9486c | 2026-12-15 | Challenges agree with slides; guide refs renumbered so lab links reach existing anchors (old refs pointed at missing ids) |
| js/apdr/ch89a-physics.js | 1907847a5d26 | 2026-12-15 | Checked, unchanged; traces agree with slides and run output (async lost update 1 vs 2) |
| apdr/ch9-testing-debugging.html | 6e1c2221ec63 | 2026-12-15 | Rechecked against 09_testing_debugging.pdf (35 slides): added missing slide content (soup analogy, random testing, extreme-case table, glass-box guidelines, easy error messages, SyntaxError/IOError, do/don't list, exceptions as control flow with get_ratios, flag-vs-default avg policies, where to use assertions); replaced three unfounded slips with two rendered-slide slips (slides 30-31 printed averages, slide 29 message); Python examples run |
| js/apdr/ch9-lab.js | 5e24846571d0 | 2026-12-15 | Rechecked against 09_testing_debugging.pdf; 24 challenges agree with the slides; unchanged |
| apdr/ch9-testing-debugging-lab.html | 98c18b237f02 | 2026-12-15 | Rechecked against 09_testing_debugging.pdf and the guide section refs; unchanged |
| apdr/blackboard-exercise-2-worked-solutions.html | 5279c0c55dc6 | 2026-12-15 | 16 subparts. Diff verified against sheet and key. Recomputed arithmetic, encodings and Boolean rows. Paraphrased majority note and rebuilt print exports. |
| apdr/blackboard-exercise-3-worked-solutions.html | 25344a445b21 | 2026-12-15 | 12 subparts. Diff verified against sheet and key. Recomputed word and byte interleaving and endianness. |
| apdr/blackboard-exercise-4-worked-solutions.html | 9a58b481988b | 2026-12-15 | 7 subparts. Distinguished the worksheet TypeError from intended behaviour, ran all three snippets with stubs and rebuilt print exports. Hub still lists 6. |
| apdr/blackboard-exercise-5-worked-solutions.html | a4f45b962a22 | 2026-12-15 | 7 subparts. Diff verified against sheet and key. Recomputed factorial, ran dream trace and checked all 36 shaded triangle positions. |
| apdr/blackboard-exercise-6-worked-solutions.html | e354d1226ecb | 2026-12-15 | 29 subparts. Diff verified against sheet and key. Ran samples and reproduced the original exceptions and withdrawal edge case. |
| apdr/blackboard-exercise-7-worked-solutions.html | d7b16172c3aa | 2026-12-15 | 19 subparts. Diff verified against sheet and key. Ran binary search and translated matrix pseudocode. Recomputed FFT and growth counts. |
| apdr/blackboard-exercise-8-worked-solutions.html | 3a8af6fc6b83 | 2026-12-15 | 10 subparts. Full sheet and key fact check. Ran all code, matched traces and counts, refined the complexity explanation and rebuilt print exports. Hub link pending. |
| mei/exercise-1-worked-solutions.html | 393e3dcf6d66 | 2026-12-15 | Independent recheck of all changed items against sheet 1 and official solutions: figure, truth-value and 1.4/1.5 notes verified; no fault. |
| mei/exercise-2-worked-solutions.html | d8013484a21f | 2026-12-15 | Independent recheck vs sheet 2 key; recomputed 62.6859% and completed square; fixed malformed nested strong in 7a check line (my edit). |
| mei/exercise-3-worked-solutions.html | e75cd902ee33 | 2026-12-15 | Independent recheck vs sheet 3 key; induction, inverse branches, composition restrictions and Pascal step recomputed; no fault. |
| mei/exercise-4-worked-solutions.html | bb3bccb1bb63 | 2026-12-15 | Independent recheck vs sheet 4 key; sign slip in key's union expansion and (*) equality slip confirmed on rendered key pages; no fault. |
| mei/exercise-5-worked-solutions.html | fb75bdbafe92 | 2026-12-15 | Independent recheck vs sheet 5 key; exact angle alpha for 5.1c, 5.10 key mislabel and rounded 5.8c bounds recomputed; figures rendered; no fault. |
| mei/exercise-6-worked-solutions.html | c59e54ffc0d8 | 2026-12-15 | Independent recheck vs sheet 6 key; e^{-i} exclusion confirmed against lecture notes Def 4.15 p. 49 (branch [0,2pi)); no fault. |
| mei/exercise-7-worked-solutions.html | 9c68b402e51e | 2026-12-15 | Independent recheck vs sheet 7 key; 7.1a/b, 7.9c reference, 7.13 notes and new open-dot figure verified; no fault. |
| mei/exercise-8-worked-solutions.html | 91fe0db0d215 | 2026-12-15 | Independent recheck vs sheet 8 key; max-norm bisector argument, Mobius products, sampled orthogonality and Gram-Schmidt norms recomputed; no fault. |
| mei/ch1-statements-logic-sets.html | 6db5d36a8815 | 2026-12-15 | independent re-check vs notes pp. 1-11 and renders of pp. 3, 4, 7; truth table, worked examples, practice 34-35 recomputed; 9 slips confirmed; no change |
| mei/ch2-real-numbers.html | 28703eee59e5 | 2026-12-15 | independent re-check vs notes pp. 11-22 and render of p. 18; axioms, binary, induction, Bernoulli, practice 26-29 recomputed (sympy); 5 slips confirmed; no change |
| mei/ch3-mappings.html | 7ab722ccc9fd | 2026-12-15 | independent re-check vs notes pp. 23-36 and renders of pp. 29, 33; inverse-trig, ln quotient, polar map, practice 25-27 recomputed; 5 slips confirmed; dropped W(e) slip confirmed absent from rendered p. 33; no change |
| mei/ch4-complex-numbers.html | 2c08b1fc9725 | 2026-12-15 | independent re-check vs notes pp. 37-52 and render of p. 43; root-set rules, factoring, coil example, practice 25-27 recomputed; slips confirmed; fixed p. 44 slip label to Uncertain and reworded |
| mei/ch5-vector-spaces.html | 57d6636f9083 | 2026-12-15 | independent re-check vs notes pp. 53-75 and renders of pp. 62-65, 74; Cauchy-Schwarz, complex product, Gram-Schmidt, plane forms, Fourier recomputed; 7 slips confirmed on render; no change |
| mei/ch6-matrices.html | f1ee26eee7d0 | 2026-12-15 | independent re-check vs notes pp. 76-119 and text of pp. 78, 99, 101, 105-114, 116; least squares, eigen, inertia (20.81/56.38 halved) recomputed; 9 slips confirmed; fixed principal-minor test to exactly-when (Thm 2.52) |
| mei/appendix-a-trigonometry.html | e4aecee4a483 | 2026-12-15 | All 40 identities checked with sympy and numeric spot checks, no errors; added shift/period rules (notes Thm 3.10(v), p. 31) and a notes cross-reference (Thms 3.9-3.11, pp. 30-32) |
| mei/appendix-b-calculation-rules.html | 4c2cc260c11c | 2026-12-15 | All sum/product rules and worked numbers (20, 4^5, 30, 3840) checked by brute force, no errors; clarified index-shift wording, noted that the notes (p. 18) print the telescoping product as a_m/a_n instead of a_m/a_(n+1) |
| mei/appendix-x-exam-sheet-i.html | 7ef63b26f2ba | 2026-12-15 | Side 1 formulas and worked numbers checked with sympy/python against notes Ch1-3 and sheets 1-4, no math errors; fixed SS label 1.6a to 1.6 (sheet 1 has no subparts) |
| js/mei/ch1-physics.js | baceff1d76c7 | 2026-12-15 | Checked against notes pp. 1-11; intervals, sets, vote verified exhaustively; no change |
| js/mei/ch1-lab.js | 52c929c451ba | 2026-12-15 | All 24 keys and 4000 generated challenges recomputed; fixed vote-decides explanation (pair terms need not all need C) |
| mei/ch1-statements-logic-sets-lab.html | b828b0caaa0d | 2026-12-15 | Text and page range (printed 1-11) match notes and guide; no change |
| js/mei/ch2-physics.js | 2f569845f233 | 2026-12-15 | Checked against notes pp. 11-22; distanceInterval rounded to remove float noise (0.1+0.2) |
| js/mei/ch2-lab.js | 9b65269f3c60 | 2026-12-15 | 20 keys and 6000 generated challenges recomputed; strict and outside reveals now match their answers, induction n control works, prediction shown |
| mei/ch2-real-numbers-lab.html | 2873fbd99e2e | 2026-12-15 | Text and page range (printed 11-22) match notes and guide; no change |
| js/mei/ch3-physics.js | 1a346710c5c1 | 2026-12-15 | Checked against notes pp. 23-36; cartesianToPolar folds -0 and 2π into [0,2π) |
| js/mei/ch3-lab.js | 8f7763a95638 | 2026-12-15 | 20 keys and 8000 generated challenges recomputed; polar stage fits r=4, no -0.00, set inputs deduplicated, rounded answers marked ≈ |
| mei/ch3-mappings-lab.html | 40eebeb48ffb | 2026-12-15 | Page range corrected to printed 23-36; angle options now readable text (π⁄6) |
| js/mei/ch4-physics.js | 1d75965a90a1 | 2026-12-15 | Checked every export against notes pp. 37–52 and recomputed in python (arg in [0, 2π), de Moivre, roots, exp, ln with the notes' strip); no change; tests now cover edge cases |
| js/mei/ch4-lab.js | c1e45516aa44 | 2026-12-15 | All 20 fixed and 7,500 generated challenges re-derived in python: keys and feedback correct; angle label now exact (2π/5, not 1.26 rad); e^z overflow guard |
| mei/ch4-complex-numbers-lab.html | 470ff107d8df | 2026-12-15 | Angle select showed "5π4" (stacked fraction inside option); now "5π⁄4"; source-note pages 36–51 corrected to 37–52 |
| js/mei/ch5-physics.js | 9f2c8a72e615 | 2026-12-15 | Checked against notes pp. 53–75 and sympy; fixed det2 and cross giving 1e-17 for parallel typed decimals (e.g. (0.1, 0.3), (0.3, 0.9)) |
| js/mei/ch5-lab.js | 07f475c5f4a8 | 2026-12-15 | 16 fixed and 6,000 generated challenges re-derived in python: keys and feedback correct; ASCII minus in labels and noise digits in sandbox notes cleaned |
| mei/ch5-vector-spaces-lab.html | 0611e201b775 | 2026-12-15 | Text and source note (printed pp. 53–75) match the notes and the checked guide; complex scalar product conjugates the second slot as on p. 63; no change |
| js/mei/ch6-physics.js | 6fa4599e5119 | 2026-12-15 | Checked against notes pp. 76–119 and sympy; determinant snaps rounding noise to 0 (typed singular decimals), inverse uses it, empty matrices rejected |
| js/mei/ch6-lab.js | 61dc1082dbda | 2026-12-15 | 24 fixed and 9,000 generated challenges re-derived in sympy: keys correct; "What is x in Ax = b?" reworded to name the first unknown |
| mei/ch6-matrices-lab.html | 5b151f493b19 | 2026-12-15 | Text and source note (printed pp. 76–119) match the notes and the checked guide; no change |
| mei/appendix-x-ii-exam-sheet-ii.html | db3ad399491a | 2026-12-15 | New Exam Sheet II (Ex 5–8, Ch4–6), written by Codex. Independent fact check: every side-1 rule checked with sympy or numerically and cited to printed notes pages; every side-2 method run on a Sheet 5–8 subpart against the official solution; 9 rule conditions corrected, pointers remapped one card per subpart; print-only quotes (Aristotle tr. Ross, Epictetus tr. Long) checked against the MIT Classics and Gutenberg texts |
| mei/appendix-x-exam-sheet-i.html | f42630ba999b | 2026-12-15 | Standfirst links to Exam Sheet II; refit to 6.75/7.2 pt; rules and methods unchanged since the 2.90.16 check |
| mei/appendix-x-ii-exam-sheet-ii.html | 95e005b1a761 | 2026-12-16 | Nine print diagrams added (polar form, argument by quadrant, roots of unity, loci, projection, parallelogram, Gram–Schmidt, plane distance, linear map); independent review checked every figure geometrically and every cut line against Sheets 5–8; reviewer faults fixed (x−y label, θ arc, Gram–Schmidt subtracted vector and right angle, n = 6, φ = on axis values); vector-space quantifier restored; conjugate bars moved inside the letter tag |
| mei/appendix-x-exam-sheet-i.html | dcdc73cb4387 | 2026-12-16 | Eleven print diagrams added: seven from the fact-checked Ch1–3 guides (A \ B, |x − 3| < 2, unit circle, sup, Pascal, f and f⁻¹, polar), the exp/ln plot with eˣ, ln x and y = x labels, and three new ones (y = x² with y = 1 for injectivity, the open diamond |x| + |y − 2| < 5, three parabolas for Δ > 0, = 0, < 0); independent review checked each figure and label; its faults fixed (De Morgan and implication Venns dropped as off-card or unlabelled, axes drawn over the diamond fill, labels added); card text unchanged |
| mei/exercise-9-worked-solutions.html | 8a4463f133c9 | 2026-12-16 | New Exercise 9 (35 subparts, no official solutions), written by Codex. Independent Claude fact check: every answer and row operation recomputed with sympy, givens read off the sheet PDF; fixed 9.1a (EA undefined), 9.5b (four-unknown matrix, unique solution (−4, 1, 1, 1)), 9.6 (((α−β)/α, 1) for α ≠ 0, α + β ≠ 0), 9.8c (c = 2b − a, flat hexagon); 9.8a and 9.13a figures redrawn; proof gaps closed; theorem numbers match the notes |
| eei/tutorial-12-worked-solutions.html | c2de3bd28c9c | 2026-12-16 | Punctuation only (#104): 30 em dashes in headings and labels became colons; wording diff reviewed, no number, symbol or equation changed since the 2026-12-14 pass |
| eei/tutorial-13-worked-solutions.html | ad219e280c59 | 2026-12-16 | Punctuation only (#104): 20 em dashes in headings and labels became colons; wording diff reviewed, no number, symbol or equation changed since the 2026-12-14 pass |
| mei/appendix-x-ii-exam-sheet-ii.html | 5156acb53eee | 2026-12-16 | Side 1 rewritten with memory aids (package 4 of #108): operation table for conjugate, modulus and argument, roots/exp/ln table, one circle figure with the arctan quadrant offsets, pivot dictionary, row-operation table, merged kernel/image/solutions card, projection as the shared figure, Möbius c = 0 cases, (AB)ᵀ = BᵀAᵀ, conjugate-symmetric scalar product. Author checked every changed formula against MathEng-I.pdf (pp. 39–45, 48–51, 55–67, 78–99) and numerically (square-root signs, ln(zw) with m, arctan offsets, fixed points, 2×2 inverse); independent fact check: at-fact-checker, PASS WITH FIXES, all fixes applied (Möbius ∞ wording, "if solvable" for uniqueness, 2×2 inverse matrix, ℂⁿ scalar product, nonzero conditions on z/w and 1/z, real a, b in the square-root rule, conj g(z) wording, "The logarithm" note, arctan range, n×n for det(λA), parallelogram qualifier, basis-from-count wording, [A|b] solutions, r, s > 0 for arg, no-break relations) |
| mei/appendix-x-ii-exam-sheet-ii.html | e3382d4c0124 | 2026-12-16 | Side 2 rewritten to point at side 1 (package 5a of #108): "S1 · card" pointers replace repeated rules, one "Always check" line, cos and sin card reduced to Sheet 7.6a, Gram–Schmidt figure dropped, the two Möbius cards merged, Hesse form on the lines and planes card, duplicate eq-note removed from the matrix-of-a-linear-map card. author-checked; independent fact check: at-fact-checker, PASS WITH FIXES, fixes applied (F1–F7, F9); side-1 wording fixed (Möbius c=0 line, non-strict inequality); matrix cards reordered for a larger size |
| apdr/ch12-program-efficiency.html | e858e032e621 | 2026-12-21 | Independent check against Lecture 12 (printed slide numbers and rendered slides 18, 21, 27, 38). Every count, trace and answer recomputed in python (mysum 13/4/19 steps, while-factorial 23 and 28, for-factorial 14 and 23, both searches, isSubset 5/8/14/10, all 20 practice answers and both exam solutions), every code example run, plot points and table values (2^100, 2^1000 digits, n log n) rechecked; slips list agrees with the slides; no errors found |
| js/apdr/ch12e-lab.js | 3635133c6602 | 2026-12-21 | All 20 challenge keys and explanations recomputed against the guide: correct. Fixed the stage painting "Result: …" (the answer) before the prediction; it now appears at the reveal. Sandbox only echoes the typed text and does not compute (not a wrong value; reported to the owner) |
| apdr/ch12-program-efficiency-lab.html | 69d8236b1134 | 2026-12-21 | Text, guide links and source note match the checked guide; no change |
| apdr/ch13-program-efficiency.html | aef72580303a | 2026-12-21 | Independent check against Lecture 13 (printed slides 4–41 verified on the rendered deck; the deck's printed numbers run one above the PDF page from page 3). Faults fixed: worked example "range sizes 8, 3, 1" (is 8, 4, 2, 1) and "three comparisons" (three halvings); log-linear worked example said the logarithm's increase doubled (3 to 6 doubles, n log n grows 2000-fold); power-set near miss said the call count is exponential (it is n + 1 calls, the copying is exponential); explain model answer "below 2n" (below n); Python costs: length and append are plain O(1) on slide 41, "append average case" and the implementation-dependent sentence were not on the slide, dictionary worst case is index, store, length, delete and iteration; self-check problem numbers did not match the practice list and the derivation and exam items were missing; practice 9 and exam A1 made unambiguous. Added the slide 34 recurrence to 13.4, the formula map and the derivations. Slips: the slide 34 off-by-one is a real slip (t0 + (2^n − 1) + nc is 2^n + nc for t0 = 1, checked by python); the slide 39 point is a qualification on slide 38 that slide 39 already makes itself, so it now cites slides 38–39; added the O versus best-case point (slide 37), the c notation clash, and a probable slide 41 slip (dictionary length O(n)) |
| js/apdr/ch13e-lab.js | d6590a947d71 | 2026-12-21 | All 20 challenges recomputed (counts, distractors, explanations); fixed the fib(2) prompt wording (root plus two base calls). Typed-input path run in Chromium and WebKit against brute force for every experiment (n = 1 to 30; list length up to 1,000,000): all correct. Faults fixed: default list length 64 was rejected by a 1 to 30 limit, so the bisect sandbox opened on an error; the stage showed the answer and the explanation before the prediction; a live result overwrote the first challenge on load; copied-entries count used floor halves (18 for n = 20) where the worst case of the lecture's code is 21 (now 21, checked against the code for n up to 1000) |
| apdr/ch13-program-efficiency-lab.html | d737189cb0b2 | 2026-12-21 | Loaded the Chapter 12 script (../js/apdr/ch12e-lab.js), so no experiment mounted; now loads ch13e-lab.js. Standfirst described Lecture 12 (search cases, nested scans) and the meta description claimed Python operation costs; both now match the five experiments. Text, guide links and source note otherwise match the checked guide |
| apdr/ch1213a-advanced-program-complexity.html | 3a9dbf3a0c5f | 2026-12-21 | Independent check against Lecture 1213a (printed slides equal PDF pages 1–89; slides 8, 21, 25, 40, 44, 52, 54–56, 63 verified on the rendered deck). Recomputed in python: doubling copies 15 and 31, 240/8 = 30 blocks, p = 0.7879 for (1/2)^p + (1/3)^p = 1 and 0.694 for (1/2)^p + (1/4)^p = 1, level sums for 2T(n/2) + n log n (Θ(n log² n)), T(n−1) + n, T(n−1) + log n, T(√n) + log n, 3T(n/4) + n log n, Amdahl 50.25, 7.02 and limit 20, Gustafson 99.01, crossover 100n log₂n vs 2n² at 439; all 24 practice answers, both exam solutions and the self-check problem numbers match. Lecture code (searches, tiled multiply, cProfile, timeit, GIL threads, Pool, slots, cycle collection, stable sort) run. Faults fixed: the slips list claimed slide 56 swaps n log n for n/log n (the exercise on slide 54 is n/log n; the real error is the closing Θ(n), which is Θ(n log log n)); the slide 63 entry quoted a sentence that is not on that slide (now the diagram's nested ovals and missing labels); the notation clash cited slide 55 (is slides 21 and 40); the slide 70–71 entry was not a slip (replaced by slide 78: timeit turns off garbage collection). Added slips: slide 8 credit, slides 44–46 o/ω versus polynomial gap, slide 52 example 3 (p ≈ 0.694, not 1). Gaps filled from the lecture: accounting charge 3 and potential 2k − m, union-find, splay trees and hash tables, matrix I/O cost, growth hierarchy and crossover, Master cases 1 and 3 with the 3T(n/4) example. ASCII ^ and _ and slash quotients replaced by sub/sup and stacked fractions; self-check wording. Open for the author at the time: recall questions were the same two generic prompts in every section (fixed below); many variables in older text are not in &lt;var&gt; (text touched since uses it). Follow-up 2026-12-21: every recall check now has 2–3 section-specific questions with answers recomputed (8-entry resize 9 operations, credit m/2 × 2 = m, 1000/10 = 100 transfers, ratio log n, 5n + 3 classes, binary search 10 steps for n = 1000, 8T(n/2) + n² = Θ(n³), N·L = 10 240 for L = 10, sum at p = 1 is 3/4, 3T(n/4) + n log n, Θ(n log log n), introsort depth 18 for n = 1000, Amdahl 3.08 and 3.7 Gustafson); new text checked against the rendered slides 15, 25, 33, 51, 66, 75 and the text of 32, 34, 49, 50, 73: tiled multiply code, slide 25 table (values as printed, 2 significant figures), searches and sum_slow/sum_fast, the slide 51 decision guide, small-integer range −5 to 256, minrun without a value, depth 2⌊log₂ n⌋ and size ≤ 16 (“for example”). New slips: slides 15 and 17 (B used for both tile size and block size), slide 25 (“five orders” is 5 × 10⁴), slide 49 (0.787 truncates 0.7879).  |
| apdr/ch1213a-advanced-program-complexity-lab.html | b935bcb92dc6 | 2026-12-21 | Text, guide links, ranges, defaults (16, 1000, 6, 4, 8, all inside their ranges) and source note match the checked guide; loads ch1213a-lab.js; no change Follow-up 2026-12-21: now also loads ch1213a-physics.js before lab.js; text unchanged. |
| js/apdr/ch1213a-lab.js | 1b88516a559c | 2026-12-21 | All 20 challenges checked (prompt, keyed answer, distractors, explanation) against the guide and the lecture; stage shows only the prompt and the guess before Reveal (screenshot and canvas text, Chromium and WebKit). Sandboxes recomputed from typed input in Chromium and WebKit (appends 1–1024, n 1–10⁶, levels 1–20, threads, workers 1–256) against independent code, invalid input shows the message; no console errors. Faults fixed: recursion-tree sandbox multiplied the level count by itself (now N = 2^L, work per level N, total N × L); parallel sandbox hard-coded s = 0.05 so the s = 0.01, N = 100 challenge (50.25) could not be reproduced (now also shows s = 0.01); two prompts reworded (doubling array named; the worst-case question no longer ambiguous) Follow-up 2026-12-21: maths moved to ch1213a-physics.js (outputs identical for amortised, bounds, master and parallel; the s = 0.01, N = 100 value 50.25 and Gustafson 99.01 are tested); the CPython sandbox now computes from the typed thread count (n × 10⁷ loop steps from slide 70, GIL elapsed n × one run, ideal 1 × one run, I/O waits overlap per slide 69), checked in Chromium and WebKit for n = 7 with no console errors. The 20 challenges are unchanged. |
| js/apdr/ch1213a-physics.js | 0a18b519d0df | 2026-12-21 | New module; every function recomputed independently (doubling copies 15 and 31 and below 2n for n up to 1024, n log₂ n against n^1.5 at 1000, N × L totals, Amdahl 50.25, 7.02 and 3.08, Gustafson 99.01 and 3.7, crossover 439) and tested in tests/apdr-ch1213a-physics.test.js |
| apdr/ch14-searching-sorting.html | 363a6114f5df | 2026-12-21 | Independent check against Lecture 14 (printed slide number = PDF page, slide 1 an unnumbered cover; slides 16, 18, 19, 26–28, 47, 50, 52–58, 60 and 61 verified on the rendered deck). Every count and trace recomputed by running the lecture code in python (bubble 30 for n = 6 and 12 for [9, 6, 3, −2], selection 15 and first pass of [7, 3, 5, 1], merge 5/7/16 comparisons, first-pivot quicksort 6, bisect_search2 on [4, 1, 8, 2] and 1024 items, all 20 practice answers and both exam solutions). Faults fixed: cold-start bubble bound (n(n − 1)/2, lecture code gives n(n − 1)); selection recall (n(n − 1)/2, code gives n(n + 1)/2); self-check item "choice" cited 16, 17 (selection, halving) instead of 5, 10 (stability, space); "Both take Θ(n²)" (bubble is Θ(n) sorted); practice 11 said "no guarantee" although 8 is found by luck (now 8 vs 4); exam A1 "about 10" (11 probes at most); exam B1 "first three" (code compares all pairs); "Lecture 12/13" drawn as a fraction; merge-sort stability and space rows now follow slides 27 and 61; unclear counting rules stated. Topics added: slide 3 implicit searches, slides 8–9 index passing, 18 loop invariant, 29 depth-first, 30–47 example, 54–58 pivot rules and in-place partition. Slips list rebuilt: slides 16, 18, 19, 27 and 61, 50, 53 and 57, 61 (merge space), 60 and 61 (heap), 61 (Python); the slide 60 row of the first draft cited the wrong slide for the table rows. Bare variables wrapped in var. Open point: heap sort best case and the Θ(1) in-place quicksort space (recursion stack ignored) are the slide's figures |
| apdr/ch14-searching-sorting-lab.html | a14423b3e170 | 2026-12-21 | Text, guide links and source note match the checked guide; defaults (2…12 target 8; 5, 1, 4, 2, 8; 8, 3, 6, 1, 7, 2; 8, 2, 9, 1, 7, 4) are inside their ranges and every sandbox computes from the typed list; loads ch14-physics.js then lab.js then ch14-lab.js. Fixed claims the page could not show (merge "recursive splitting", "search steps", "merge traces") |
| js/apdr/ch14-lab.js | 2a1facf37198 | 2026-12-21 | All 16 challenges checked (prompt, keyed answer, distractors, explanation) against the guide and the lecture; stage shows only the starting list or merge pair before Reveal (canvas text, Chromium and WebKit). Sandboxes recomputed from typed input in Chromium and WebKit (223 lists each, 1–12 values, against the lecture code in python): all correct. Faults fixed: the page threw def.lock is not a function, so no experiment mounted; the styled dropdown fires only change, so changing the algorithm or method did not recalculate; empty entries ("1,,2") were read as 0; a 12-value sort trace ran off the canvas and hid the totals; "Sorted precondition" used target 6, which binary search finds by luck (now 1, and the reveal shows the wrong binary answer); merge challenges revealed a different sort from the one asked; the quicksort reveal showed 9 comparisons for a question whose answer is 5 |
| js/apdr/ch14-physics.js | 709a726f675e | 2026-12-21 | Every function compared with the lecture code in python on 400 random lists (with and without duplicates, 0–12 items) and on bisect_search2 for 1–39 items: counts equal. Fixed: bubble sort stopped after n − 1 passes (slide 16 repeats until a pass with no swap: n passes, 30 for n = 6, not 25); merge used ≤ where slide 27 uses < (counts differ with equal values). Added mergeLists; tests now cover guide practice 1, 2, 4, 6, 7, 11, 12, 16 and exam A1, B1 |
