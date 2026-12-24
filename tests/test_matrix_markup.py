"""tools/guide-to-tex.py turns span.mat into LaTeX matrices (bracketed, determinant bars, augmented)."""
import importlib.util
from pathlib import Path
import unittest

TOOL = Path(__file__).resolve().parents[1] / "tools" / "guide-to-tex.py"
SPEC = importlib.util.spec_from_file_location("guide_to_tex", TOOL)
G = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(G)


def mat(cls, rows):
    body = "".join('<span class="mr">%s</span>' % "".join("<span>%s</span>" % c for c in r) for r in rows)
    return '<span class="mat%s" data-c="%d">%s</span>' % (cls, len(rows[0]), body)


def tex(html):
    tree = G.Tree()
    tree.feed("<p>%s</p>" % html)
    return G.inline(tree.root.kids[0])


class MatrixMarkup(unittest.TestCase):
    def test_bracketed(self):
        out = tex(mat("", [["1", "2"], ["3", "4"]]))
        self.assertIn(r"\begin{bmatrix}1 & 2 \\ 3 & 4\end{bmatrix}", out)

    def test_determinant_bars(self):
        self.assertIn(r"\begin{vmatrix}", tex(mat(" det", [["1", "2"], ["3", "4"]])))

    def test_augmented_has_bar_before_last_column(self):
        out = tex(mat(" aug", [["1", "1", "5"], ["2", "−1", "1"]]))
        self.assertIn(r"\begin{array}{cc|c}", out)
        self.assertIn("-1", out)

    def test_cells_keep_variables_and_fractions(self):
        out = tex(mat("", [["<var>x</var>"], ['<span class="frac"><span>1</span><span>3</span></span>']]))
        self.assertIn(r"\dfrac{1}{3}", out)


if __name__ == "__main__":
    unittest.main()
