"""Unit tests for source-register matching and release enforcement."""
import importlib.util
from pathlib import Path
import unittest

TOOL = Path(__file__).resolve().parents[1] / "tools" / "check-sources.py"
SPEC = importlib.util.spec_from_file_location("check_sources", TOOL)
CHECKER = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(CHECKER)


def entry(path, kind, **extra):
    return {"path": path, "kind": kind, "source": "", "note": "test", **extra}


class SourceCheckTests(unittest.TestCase):
    def test_unregistered_path_fails(self):
        errors, _, _ = CHECKER.check_paths([], ["new/page.html"], "warn")
        self.assertTrue(any("no source register entry" in error for error in errors))

    def test_uncleared_block_fails(self):
        errors, _, _ = CHECKER.check_paths([entry("course/**", "uncleared")], ["course/page.html"], "block")
        self.assertTrue(any("uncleared" in error for error in errors))

    def test_uncleared_warn_passes_with_warning(self):
        errors, warnings, _ = CHECKER.check_paths([entry("course/**", "uncleared")], ["course/page.html"], "warn")
        self.assertEqual(errors, [])
        self.assertEqual(len(warnings), 1)

    def test_licensed_entry_with_licence_passes(self):
        errors, _, rows = CHECKER.check_paths([entry("media/**", "licensed", licence="CC-BY-4.0")], ["media/photo.png"], "block")
        self.assertEqual(errors, [])
        self.assertEqual(rows[0][1], "licensed")

    def test_licensed_entry_without_licence_fails(self):
        errors, _, _ = CHECKER.check_paths([entry("media/**", "licensed")], ["media/photo.png"], "block")
        self.assertTrue(any("has no licence" in error for error in errors))


if __name__ == "__main__":
    unittest.main()
