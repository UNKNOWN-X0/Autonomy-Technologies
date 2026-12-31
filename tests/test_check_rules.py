"""The step 2 rules of tools/check-guide.py (#153): one passing and one failing fixture each, the baseline, and the IDs."""
import contextlib
import importlib.util
import io
import json
from pathlib import Path
import re
import tempfile
import unittest
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
TOOL = ROOT / "tools" / "check-guide.py"
SPEC = importlib.util.spec_from_file_location("check_guide", TOOL)
CHECKER = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(CHECKER)

GUIDE, LAB, APPENDIX, OPEN = "eei/ch1-x.html", "eei/ch1-x-lab.html", "eei/appendix-a-x.html", "maths/ch1-x.html"
APDR = "apdr/ch1-x.html"


def found(html, rel=GUIDE, path=None):
    """{rule: [messages]} of the step 2 rules for one page's markup."""
    tree = CHECKER.Tree()
    tree.feed(html)
    rep = CHECKER.Report(rel)
    CHECKER.check_viz(tree.root, html, rep)
    if not rel.endswith("-lab.html"):
        CHECKER.check_rules(rel, path or str(ROOT / rel), tree.root, rep.add)
    else:
        with mock.patch.object(CHECKER, "lab_counts", return_value={}) if path is None else contextlib.nullcontext():
            CHECKER.check_rules(rel, path or str(ROOT / rel), tree.root, rep.add)
    return rep.found.get(rel, {})


def page(body, source="notes", head=""):
    return "<head>%s</head><body data-source='%s'><main>%s</main></body>" % (head, source, body)


def section(body, n=1, attrs="", title=""):
    return "<section id='sec-1%d' %s><h2>%s</h2>%s</section>" % (n, attrs, title or "1.%d Topic" % n, body)


def words(n):
    return " ".join(["word"] * n)


def card(inside="<span class='formula'>y = 2x</span>", title="Sum rule", note=""):
    return "<div class='eq'><strong>%s</strong>%s%s</div>" % (title, inside, note)


def note(text):
    return "<div class='eq-note'>%s</div>" % text


def worked(steps=("Add them.", "Check: it fits."), title="Worked example", cls="worked"):
    return "<div class='%s'><p class='worked-title'>%s</p><ol>%s</ol></div>" % (cls, title, "".join("<li>%s</li>" % s for s in steps))


def recall(question="Which rule applies, and why?"):
    return "<div class='recall'><ol><li>%s</li></ol></div>" % question


def plain(text=None):
    text = text or ("Think of a clock hand that turns round a fixed centre. Four quarter turns bring it back to where it "
                    "started. Twelve steps of one hour each do the same thing.")
    return "<p class='plain'><strong>In plain words:</strong> %s</p>" % text


def figure(cls="viz", extra=""):
    return "<figure class='%s' %s></figure>" % (cls, extra)


def explain(question, answer):
    return ("<section id='explain'><ol><li>%s</li></ol><details class='answers'><ol><li>%s</li></ol></details></section>"
            % (question, answer))


def checklist(items):
    return "<section id='checklist'><ul>%s</ul></section>" % "".join(
        "<li class='check'><input data-k='%s'>%s</li>" % item for item in items)


GOOD_ITEMS = [("s%d" % i, "Do it. (3, 18)") for i in range(8)] + [("derive", "Derivations"), ("exam", "Exam problems")]
NOTES_NOTE = ("<p class='source-note'>Personal study guide, based on the course lecture notes, written in my own words; no lecture "
              "pages or figures reproduced. Not an official FAU publication; check course details against the current notes.</p>")
OPEN_NOTE = "<p class='source-note'><strong>Sources and licence.</strong> OSP. Changes: rewritten.</p>"
META = "<meta name='sources' content='%s'>"

# rule: (passing markup, failing markup, page)
CASES = {
    "CORE-A1": (section(card()), section("<div class='eq'><span class='formula'>y</span></div>"), GUIDE),
    "CORE-A2": (section(card("<span class='formula' data-n='1' data-name='A'>a</span><span class='formula' data-n='2' data-name='B'>b</span>")),
                section(card("<span class='formula'>a</span><span class='formula'>b</span>")), GUIDE),
    "CORE-A3": ("<details><summary>Plan</summary><p>%s</p></details>%s" % (words(200), section("")),
                "<p>%s</p>%s" % (words(151), section("")), GUIDE),
    "CORE-A4": (section(card(note=note("Taken on trust here, proved in §1.2.")), title="1.1 A") + section("", 2),
                section(card(note=note("§1.2 shows why.")), title="1.1 A") + section("", 2), GUIDE),
    "CORE-A6": (section(plain()), section(plain("A set is a thing.")), GUIDE),
    "CORE-A7": (section(worked(("a = b = c = d", "p = 1, q = 2, r = 3 and s = 4", "Check: fine."))), section(worked(("a = b = c = d = e", "Check: fine."))), GUIDE),
    "CORE-A8": (section(worked() + worked(("Do one.", "Your turn: finish. <details>4</details>"), cls="worked faded")),
                section(worked()), GUIDE),
    "CORE-A9": (section("<details class='why-works'><summary>Why it works (optional)</summary><h3>Derivation</h3><ol><li>a<li>b<li>c<li>d</ol></details>"),
                section("<h3>Derivation</h3><ol><li>a</li><li>b</li><li>c</li><li>d</li></ol>"), GUIDE),
    "CORE-A10": (section(card() * 3 + worked() + card()), section(card() * 4), GUIDE),
    "CORE-A11": (section(recall()), section(recall("Compute 2 + 2.")), GUIDE),
    "CORE-A12": ("<p class='standfirst'>s</p><p class='path20'><a href='#sec-11'>§1.1</a> (20 min)</p>" + section(""),
                 "<p class='standfirst'>s</p><p class='path20'><a href='#sec-11'>§1.1</a> (21 min)</p>" + section(""), GUIDE),
    "CORE-A13": (section("<p>Multiply both sides by 2. The set is clearly defined.</p>"), section("<p>Obviously x = 3.</p>"), GUIDE),
    "CORE-V1": (section(figure(), attrs="data-needs='viz' data-waive='motion: static'"), section("", attrs="data-needs='viz'"), GUIDE),
    "CORE-V3": (section(figure(), attrs="data-needs='viz' data-waive='motion: a static set diagram is enough'"),
                section(figure(), attrs="data-needs='viz'"), GUIDE),
    "GUIDE-T2": (section("<p class='why'>Next step.</p>" + plain() + card() + worked()),
                 section(card() + plain() + "<p class='why'>Next step.</p>"), GUIDE),
    "GUIDE-T6": (section(worked(("2 + 2 = 4", "Check: 4 is even."))), section(worked(("2 + 2 = 4",))), GUIDE),
    "GUIDE-T7": (section("<p class='method'><strong>Trap:</strong> x</p><p class='method'><strong>Near miss:</strong> y</p>"),
                 section("<p class='method'>Method: x</p>"), GUIDE),
    "GUIDE-T11": (section(card(note=note("<span class='say'>Read it as: “y”.</span> In words: the output."))),
                  section(card(note=note("<span class='say'>Read it as: “y”.</span> The output."))), GUIDE),
    "GUIDE-P9": (explain("Why does it vanish?", "It cancels. Each pair is opposite."), explain("State the law.", "It cancels."), GUIDE),
    "GUIDE-P10": (checklist(GOOD_ITEMS), checklist(GOOD_ITEMS[:7]), GUIDE),
    "SRC-N2": (NOTES_NOTE, "<p class='source-note'>Based on the lecture notes.</p>", GUIDE),
}
OPEN_CASES = {  # rule: (passing, failing), each (main markup, meta IDs)
    "OS-1": ((OPEN_NOTE, "OSP"), ("<p class='source-note'>See credits. OSP.</p>", "OSP")),
    "OS-2": ((OPEN_NOTE, "OSP"), (OPEN_NOTE, "OSP, BEC")),
    "OS-3": ((OPEN_NOTE, "OSP"), (OPEN_NOTE.replace("OSP.", "OSP, NIC."), "OSP, NIC")),
    "OS-6": ((OPEN_NOTE, "OSP"), ("<p>The lecture notes use another sign.</p>" + OPEN_NOTE, "OSP")),
}


class Rules(unittest.TestCase):
    def test_guide_rules(self):
        for rule, (good, bad, rel) in CASES.items():
            with self.subTest(rule=rule):
                self.assertNotIn(rule, found(page(good), rel))
                self.assertIn(rule, found(page(bad), rel))

    def test_open_profile_rules(self):
        for rule, (good, bad) in OPEN_CASES.items():
            with self.subTest(rule=rule):
                self.assertNotIn(rule, found(page(good[0], "open", META % good[1]), OPEN))
                self.assertIn(rule, found(page(bad[0], "open", META % bad[1]), OPEN))

    def test_source_profile_agrees_with_the_path(self):
        self.assertNotIn("SRC-B2", found(page("", "notes"), GUIDE))
        self.assertNotIn("SRC-B2", found(page("", "open"), OPEN))
        self.assertIn("SRC-B2", found("<body><main></main></body>", GUIDE))
        self.assertIn("SRC-B2", found(page("", "notes"), OPEN))
        self.assertIn("SRC-B2", found(page("", "open"), GUIDE))
        self.assertNotIn("SRC-B2", found(page("", "notes"), "matlab/ch1-x.html"))
        self.assertIn("SRC-B2", found(page("", "open"), "matlab/ch1-x.html"))

    def test_apdr_notes_can_omit_the_profile(self):
        for html in (page(NOTES_NOTE), "<body><main>%s</main></body>" % NOTES_NOTE):
            self.assertFalse({"SRC-B2", "SRC-N2", "OS-1"} & found(html, APDR).keys())
        self.assertIn("SRC-B2", found(page(NOTES_NOTE, ""), APDR))

    def test_apdr_open_needs_a_licensed_entry_and_forbids_slips(self):
        register = CHECKER.sources.load_register()
        note = OPEN_NOTE.replace("OSP.", "FAX.")
        html = page(note, "open", META % "FAX")
        self.assertIn("SRC-B2", found(html, APDR))  # the real APDR wildcard is uncleared
        with mock.patch.object(CHECKER.sources, "load_register", return_value={"entries": [], "enforce": "warn"}):
            self.assertIn("SRC-B2", found(html, APDR))
        register["entries"].append({"path": APDR, "kind": "licensed", "licence": "CC-BY-NC-SA-4.0"})
        with mock.patch.object(CHECKER.sources, "load_register", return_value=register):
            rules = {"SRC-B2", "SRC-N2", "OS-1", "OS-2", "OS-3", "OS-6"}
            self.assertFalse(rules & found(html, APDR).keys())
            self.assertNotIn("OS-2", found(page(OPEN_NOTE.replace("OSP.", "A fax and MITLICENSE examples."), "open", META % ""), APDR))
            slips = "<section id='slips'><h2>Slips in the notes</h2></section>"
            self.assertIn("OS-6", found(page(slips + note, "open", META % "FAX"), APDR))
            self.assertNotIn("OS-6", found(page(slips + NOTES_NOTE), APDR))

    def test_slips_warning_follows_the_apdr_guide_profile(self):
        with tempfile.TemporaryDirectory() as folder, mock.patch.object(CHECKER, "ROOT", folder), \
                mock.patch.object(CHECKER, "open_sources", return_value=({"OSP"}, set())):
            path = Path(folder, APDR)
            path.parent.mkdir()
            Path(folder, "index.html").touch()
            path.write_text(page(OPEN_NOTE, "open", META % "OSP"), encoding="utf-8")
            self.assertFalse(any(w.startswith("SRC-N4") for w in CHECKER.check(path).warnings))
            path.write_text(page(NOTES_NOTE), encoding="utf-8")
            self.assertTrue(any(w.startswith("SRC-N4") for w in CHECKER.check(path).warnings))

    def test_computing_source_ids_are_approved(self):
        approved, banned = CHECKER.open_sources()
        computing = set("FAX KUP MITL MITC MITD MITP MITK THP CPH".split())
        self.assertLessEqual(computing, approved)
        self.assertFalse(computing & banned)

    def test_rules_apply_only_to_their_page_types(self):
        html = page(section(card() * 4))
        self.assertIn("CORE-A10", found(html, GUIDE))
        self.assertNotIn("CORE-A10", found(html, APPENDIX))
        self.assertNotIn("CORE-A10", found(html, "eei/ch1-x-practice.html"))
        self.assertIn("CORE-A6", found(page(plain("Short.")), APPENDIX))
        self.assertNotIn("CORE-A6", found(page(plain("Short.")), LAB))

    def experiments(self, n, intro="You need: §<a href='ch1-x.html#sec-11'>1.1</a>. Goal."):
        return page("".join("<section class='experiment' id='exp-%d'><p>%s</p></section>" % (i, intro) for i in range(n)))

    def test_lab_experiments_and_intro(self):
        self.assertNotIn("LAB-E1", found(self.experiments(4), LAB))
        self.assertIn("LAB-E1", found(self.experiments(3), LAB))
        self.assertNotIn("LAB-E4", found(self.experiments(4), LAB))
        self.assertIn("LAB-E4", found(self.experiments(4, "Drag the charge."), LAB))

    def test_lab_challenges_are_read_from_the_lab_script(self):
        with tempfile.TemporaryDirectory() as folder:
            lab = Path(folder, "eei", "ch1-x-lab.html")
            lab.parent.mkdir()
            Path(folder, "js").mkdir()
            html = page("") + "<script src='x'></script><script src=\"../js/lab-ch1.js\"></script>"
            lab.write_text(html, encoding="utf-8")
            for count, expected in ((4, False), (3, True)):
                Path(folder, "js", "lab-ch1.js").write_text(
                    "Lab.experiment({id: 'a', challenges: Array.from({length: %d})});" % count, encoding="utf-8")
                self.assertEqual("LAB-C8" in found(html, LAB, str(lab)), expected, count)


class Baseline(unittest.TestCase):
    def report(self, a13=0, a2=0):
        rep = CHECKER.Report(GUIDE)
        for _ in range(a13):
            rep.add("CORE-A13", "filler")
        for _ in range(a2):
            rep.add("CORE-A2", "card")
        return rep

    def test_more_than_the_baseline_reports_at_the_rule_level(self):
        rep = self.report(a13=2, a2=1)
        rep.apply_baseline({GUIDE: {"CORE-A13": 1}})
        self.assertEqual(rep.errors, ["CORE-A2 card"])
        self.assertEqual(rep.warnings, ["CORE-A13 filler", "CORE-A13 filler", "CORE-A13 2 found, the baseline allows 1"])
        self.assertEqual(rep.summary, [])

    def test_equal_to_the_baseline_is_one_summary_line(self):
        rep = self.report(a13=2, a2=1)
        rep.apply_baseline({GUIDE: {"CORE-A13": 2, "CORE-A2": 1}})
        self.assertEqual((rep.errors, rep.warnings), ([], []))
        self.assertEqual(rep.summary, ["baseline: 3 known (CORE-A2 1, CORE-A13 2)"])

    def test_fewer_fails_with_the_command_that_lowers_it(self):
        rep = self.report(a13=1)
        rep.apply_baseline({GUIDE: {"CORE-A13": 2}})
        self.assertEqual(len(rep.errors), 1)
        self.assertIn("python3 -I tools/check-guide.py --shrink-baseline %s" % GUIDE, rep.errors[0])

    def test_shrink_lowers_and_removes_but_never_raises_or_adds(self):
        other = "eei/ch2-stationary-currents.html"
        rep = self.report(a13=1, a2=5)
        rep.add("CORE-A7", "new")
        with tempfile.TemporaryDirectory() as folder:
            file = Path(folder, "baseline.json")
            file.write_text(json.dumps({GUIDE: {"CORE-A13": 3, "CORE-A2": 2, "CORE-A6": 1}, other: {"CORE-A13": 1},
                                        "eei/ch9-gone.html": {"CORE-A13": 1}}))
            with mock.patch.object(CHECKER, "BASELINE", str(file)), mock.patch.object(CHECKER, "check", return_value=rep), \
                    mock.patch.object(CHECKER.os.path, "exists", lambda p: "gone" not in p), \
                    contextlib.redirect_stdout(io.StringIO()):
                CHECKER.shrink_baseline([])
            after = json.loads(file.read_text())
        self.assertEqual(after[GUIDE], {"CORE-A13": 1, "CORE-A2": 2})
        self.assertEqual(after[other], {"CORE-A13": 1})  # not among the checked report's pages
        self.assertNotIn("eei/ch9-gone.html", after)

    def test_recorded_baseline_holds_only_step_2_rules_of_existing_pages(self):
        baseline = json.loads((ROOT / "tools/check-baseline.json").read_text(encoding="utf-8"))
        for name, counts in baseline.items():
            self.assertTrue((ROOT / name).is_file(), name)
            self.assertLessEqual(set(counts), set(CHECKER.NEW_RULES), name)
            self.assertTrue(all(n > 0 for n in counts.values()), name)


class Ids(unittest.TestCase):
    ID = re.compile(r"\b(?:CORE|GUIDE|LAB|PRACTICE|WORKED|APPX|SHEET|SRC|OS)-[A-Z]?\d+\b")

    def rows(self):
        rows = {}
        for doc in (ROOT / "docs").glob("*.md"):
            for line in doc.read_text(encoding="utf-8").splitlines():
                cells = [c.strip() for c in line.split("|")]
                if len(cells) > 2 and self.ID.fullmatch(cells[1]):
                    rows.setdefault(cells[1], cells)
        return rows

    def test_every_id_in_the_checker_is_a_rule_in_docs(self):
        used = set(self.ID.findall(TOOL.read_text(encoding="utf-8")))
        self.assertGreater(len(used), 30)
        self.assertEqual(used - set(self.rows()), set())

    def test_step_2_levels_and_status_match_the_rule_rows(self):
        rows = self.rows()
        for rule, level in CHECKER.NEW_RULES.items():
            self.assertIn(level, rows[rule], rule)
            self.assertIn("now", rows[rule], rule)


if __name__ == "__main__":
    unittest.main()
