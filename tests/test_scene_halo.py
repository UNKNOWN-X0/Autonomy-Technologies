"""A scene label on a filled region gets a halo in that region's colour, not a white box (tools/guide-to-tex.py)."""
import importlib.util
from pathlib import Path
import unittest

TOOL = Path(__file__).resolve().parents[1] / "tools" / "guide-to-tex.py"
SPEC = importlib.util.spec_from_file_location("guide_to_tex", TOOL)
G = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(G)


def halo(shape, at="5|5"):
    """The fill colour behind the one label of a 10 by 10 scene that holds `shape`."""
    out = str(G.scene_tikz("view|0|0|10|10|200; %s; label|%s|L|c" % (shape, at)))
    node = out[out.rindex(r"\node["):]
    return node.split("fill=")[1].split(",")[0]


class SceneHalo(unittest.TestCase):
    def test_takes_the_colour_of_the_region_under_the_label(self):
        for shape in ("rect|2|2|8|8|fill", "circle|5|5|3|fill", "sector|5|3|0|4|45|135|fill",
                      "path|2,2 8,2 8,8 2,8|fill"):
            with self.subTest(shape):
                self.assertEqual(halo(shape), "FAUblue!25")
        self.assertEqual(halo("rect|2|2|8|8|light"), "Paperblue")

    def test_stays_white_off_a_fill(self):
        for shape in ("rect|2|2|8|8|line", "rect|0|0|2|2|fill", "circle|5|5|3|dash", "sector|5|3|0|4|225|315|fill",
                      "path|2,2 8,2 8,8 2,8|dash", "rect|2|2|8|8|fill; rect|3|3|7|7|bg"):
            with self.subTest(shape):
                self.assertEqual(halo(shape), "white")


if __name__ == "__main__":
    unittest.main()
