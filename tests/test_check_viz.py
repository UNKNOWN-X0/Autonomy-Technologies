"""Unit tests for the step-through figure rules in tools/check-guide.py (CORE-V2, V7, V8)."""
import importlib.util
import json
from pathlib import Path
import unittest

TOOL = Path(__file__).resolve().parents[1] / "tools" / "check-guide.py"
SPEC = importlib.util.spec_from_file_location("check_guide", TOOL)
CHECKER = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(CHECKER)

PLAYER = '<script src="../js/viz-play.js"></script>'


def frames(n, **extra):
    return json.dumps([dict({"caption": "frame %d" % i}, **extra) for i in range(n)])


def figure(raw, play=None):
    attrs = ' data-play="%s"' % play if play else ""
    return "<div class='figs'><figure class='viz' data-kind='scene'%s data-frames='%s'><figcaption>c</figcaption></figure></div>" % (attrs, raw)


def errors(html):
    tree = CHECKER.Tree()
    tree.feed(html)
    rep = CHECKER.Report("page")
    CHECKER.check_viz(tree.root, html, rep)
    return rep.errors


class VizChecks(unittest.TestCase):
    def test_valid_figure_passes(self):
        self.assertEqual(errors("<main>%s</main>%s" % (figure(frames(5), "morph"), PLAYER)), [])

    def test_page_without_frames_is_not_checked(self):
        self.assertEqual(errors("<main><figure class='viz' data-kind='venn'></figure></main>"), [])

    def test_unparsable_frames_fail(self):
        self.assertTrue(any("not valid JSON" in e for e in errors("<main>%s</main>%s" % (figure("[{oops"), PLAYER))))

    def test_one_frame_fails(self):
        self.assertTrue(any("at least two" in e for e in errors("<main>%s</main>%s" % (figure(frames(1)), PLAYER))))

    def test_frame_without_caption_fails(self):
        raw = json.dumps([{"caption": "one"}, {"scene": "x"}])
        self.assertTrue(any("frame 2 has no caption" in e for e in errors("<main>%s</main>%s" % (figure(raw), PLAYER))))

    def test_blank_caption_fails(self):
        raw = json.dumps([{"caption": "one"}, {"caption": "  "}])
        self.assertTrue(any("no caption" in e for e in errors("<main>%s</main>%s" % (figure(raw), PLAYER))))

    def test_more_than_eight_frames_fail_and_eight_pass(self):
        self.assertEqual(errors("<main>%s</main>%s" % (figure(frames(8)), PLAYER)), [])
        self.assertTrue(any("at most 8" in e for e in errors("<main>%s</main>%s" % (figure(frames(9)), PLAYER))))

    def test_too_many_key_frames_fail(self):
        self.assertTrue(any("key frames" in e for e in errors("<main>%s</main>%s" % (figure(frames(6, key=True)), PLAYER))))

    def test_unknown_play_type_fails(self):
        self.assertTrue(any("data-play" in e for e in errors("<main>%s</main>%s" % (figure(frames(3), "spin"), PLAYER))))

    def test_figure_outside_figs_fails(self):
        html = "<main><figure class='viz' data-kind='scene' data-frames='%s'></figure></main>%s" % (frames(3), PLAYER)
        self.assertTrue(any("div.figs" in e for e in errors(html)))

    def test_missing_player_script_fails(self):
        self.assertTrue(any("viz-play.js" in e for e in errors("<main>%s</main>" % figure(frames(3)))))

    def test_motion_section_needs_a_step_figure(self):
        bare = "<main><section id='sec-a' data-needs='motion'><p>text</p></section></main>"
        self.assertTrue(any("sec-a" in e and "CORE-V2" in e for e in errors(bare)))
        still = "<main><section id='sec-a' data-needs='motion'><div class='figs'><figure class='viz' data-kind='venn'></figure></div></section></main>"
        self.assertTrue(any("CORE-V2" in e for e in errors(still)))
        good = "<main><section id='sec-a' data-needs='motion'>%s</section></main>%s" % (figure(frames(3)), PLAYER)
        self.assertEqual(errors(good), [])

    def test_figure_in_another_section_does_not_count(self):
        html = "<main><section id='sec-a' data-needs='motion'></section><section id='sec-b'>%s</section></main>%s" % (figure(frames(3)), PLAYER)
        self.assertTrue(any("sec-a" in e for e in errors(html)))

    def test_viz_only_mark_is_left_alone(self):
        self.assertEqual(errors("<main><section id='sec-a' data-needs='viz'><p>text</p></section></main>"), [])


if __name__ == "__main__":
    unittest.main()
