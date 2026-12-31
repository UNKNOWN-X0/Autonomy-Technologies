"""PRACTICE-F7 in tools/check-guide.py: the "Find a question by topic" block and its section titles."""
import importlib.util
from pathlib import Path
import re
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("check_guide", ROOT / "tools" / "check-guide.py")
CHECKER = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(CHECKER)

GUIDE = ("<section id='cold-start'><h2>Which tool</h2></section><section id='sec-11'><h2>1.1 Sets</h2></section>"
         "<section id='sec-12'><h2>1.2 Maps</h2></section>")


def block(rows=("§1.1 Sets", "§1.2 Maps"), details="", summary="Find a question by topic"):
    return "<nav class='find-topic'><details %s><summary>%s</summary><ul>%s</ul></details></nav>" % (
        details, summary, "".join("<li>%s</li>" % row for row in rows))


def errors(body, guide=GUIDE):
    tree = CHECKER.Tree()
    tree.feed("<main>%s</main>" % body)
    rep = CHECKER.Report("maths/ch1-x-practice.html")
    CHECKER.check_topics(CHECKER.find(tree.root, lambda n: n.tag == "main"), guide, rep)
    return rep.errors


def page(nav):
    return "<section id='how'></section>%s<section id='level-1'></section>" % nav


class TopicList(unittest.TestCase):
    def test_a_complete_block_passes(self):
        self.assertEqual(errors(page(block())), [])

    def test_a_page_without_the_block_fails(self):
        self.assertIn("missing nav.find-topic", errors(page(""))[0])

    def test_the_block_sits_before_level_1(self):
        moved = "<section id='how'></section><section id='level-1'></section>" + block()
        self.assertIn("between #how and #level-1", errors(moved)[0])

    def test_the_fold_is_closed_and_named(self):
        self.assertTrue(errors(page(block(details="open"))))
        self.assertTrue(errors(page(block(summary="Topics"))))

    def test_a_missing_renamed_or_reordered_section_fails(self):
        self.assertIn("missing ['§1.2 Maps']", errors(page(block(rows=("§1.1 Sets",))))[0])
        self.assertIn("extra ['§1.2 Functions']", errors(page(block(rows=("§1.1 Sets", "§1.2 Functions"))))[0])
        self.assertIn("wrong order", errors(page(block(rows=("§1.2 Maps", "§1.1 Sets"))))[0])

    def test_every_maths_practice_page_matches_its_guide(self):
        pages = sorted((ROOT / "maths").glob("ch*-practice.html"))
        self.assertTrue(pages)
        for path in pages:
            html = path.read_text(encoding="utf-8")
            guide = (path.parent / re.search(r'data-guide="([^"]*)"', html).group(1)).read_text(encoding="utf-8")
            tree = CHECKER.Tree()
            tree.feed(html)
            rep = CHECKER.Report(path.name)
            CHECKER.check_topics(CHECKER.find(tree.root, lambda n: n.tag == "main"), guide, rep)
            self.assertEqual(rep.errors, [], path.name)


class QuestionLabel(unittest.TestCase):
    """The topic list is built from the labels, so PRACTICE-L4 must refuse a question without a section of its chapter."""

    def label_errors(self, old, new):
        rel = "maths/ch1-logic-and-sets-practice.html"
        html = (ROOT / rel).read_text(encoding="utf-8")
        self.assertIn(old, html)
        with tempfile.TemporaryDirectory() as folder:
            page, guide = Path(folder, Path(rel).name), "ch1-logic-and-sets.html"
            page.write_text(html.replace(old, new, 1), encoding="utf-8")
            Path(folder, guide).write_text((ROOT / "maths" / guide).read_text(encoding="utf-8"), encoding="utf-8")
            return [e for e in CHECKER.check_practice(str(page), rel, CHECKER.Report(rel)).errors if e.startswith("PRACTICE-L4")]

    def test_a_label_needs_a_section_the_guide_has(self):
        label = 'L1.1 · <a href="ch1-logic-and-sets.html#sec-11">§1.1</a>'
        self.assertEqual(self.label_errors(label, label), [])
        self.assertTrue(self.label_errors(label, "L1.1"))
        self.assertTrue(self.label_errors(label, label.replace("§1.1", "§2.1")))


class LevelCounts(unittest.TestCase):
    """PRACTICE-L6: the upper limits of Level 1 and Level 2."""

    def count_warnings(self, level, wanted):
        rel = "maths/ch1-logic-and-sets-practice.html"
        html = (ROOT / rel).read_text(encoding="utf-8")
        start = html.index('<section id="level-%d"' % level)
        end = html.index("</section>", start)
        first = html.index("<h3", start)
        have = html[start:end].count("<h3")
        block = html[first:html.index("<h3", first + 1)]
        extra = "".join(block.replace("p-l%d-1" % level, "p-l%d-%d" % (level, n)).replace("L%d.1 " % level, "L%d.%d " % (level, n))
                        for n in range(have + 1, wanted + 1))
        with tempfile.TemporaryDirectory() as folder:
            page, guide = Path(folder, Path(rel).name), "ch1-logic-and-sets.html"
            page.write_text(html[:end] + extra + html[end:], encoding="utf-8")
            Path(folder, guide).write_text((ROOT / "maths" / guide).read_text(encoding="utf-8"), encoding="utf-8")
            rep = CHECKER.check_practice(str(page), rel, CHECKER.Report(rel))
        return [w for w in rep.warnings if w.startswith("PRACTICE-L6") and "Level %d has %d" % (level, wanted) in w]

    def test_level_1_takes_34_questions_and_warns_at_35(self):
        self.assertEqual(self.count_warnings(1, 34), [])
        self.assertTrue(self.count_warnings(1, 35))

    def test_level_2_takes_17_questions_and_warns_at_18(self):
        self.assertEqual(self.count_warnings(2, 17), [])
        self.assertTrue(self.count_warnings(2, 18))


if __name__ == "__main__":
    unittest.main()
