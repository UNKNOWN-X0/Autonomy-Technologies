#!/usr/bin/env python3
"""Check that every GitHub Pages file has a source-register classification."""
import argparse
import fnmatch
import json
from pathlib import Path
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parent.parent
REGISTER = ROOT / "docs" / "SOURCES.json"
KINDS = {"original", "licensed", "permission", "uncleared", "infrastructure"}
PUBLISH_EXCLUDE = re.compile(r"^(\.|tests/|tools/|docs/|graphify-out/)|^[^/]+\.md$")


def specificity(pattern):
    """Rank globs by literal characters, then path depth and literal segments."""
    segments = pattern.split("/")
    literal = sum(ch not in "*?[" for ch in pattern)
    literal_segments = sum(not any(ch in segment for ch in "*?[") for segment in segments)
    return literal, literal_segments, len(segments)


def check_paths(entries, paths, enforce):
    errors, warnings, classifications = [], [], []
    if enforce not in ("warn", "block"):
        return ["enforce must be 'warn' or 'block'"], warnings, classifications
    for path in sorted(paths):
        matches = [entry for entry in entries if fnmatch.fnmatchcase(path, entry.get("path", ""))]
        if not matches:
            errors.append(f"{path}: no source register entry")
            continue
        top = max(specificity(entry["path"]) for entry in matches)
        winners = [entry for entry in matches if specificity(entry["path"]) == top]
        if len(winners) != 1:
            errors.append(f"{path}: ambiguous register entries: " + ", ".join(e["path"] for e in winners))
            continue
        entry = winners[0]
        kind = entry.get("kind")
        if kind not in KINDS:
            errors.append(f"{path}: invalid kind {kind!r} in {entry['path']}")
            continue
        if kind == "licensed" and not str(entry.get("licence", "")).strip():
            errors.append(f"{path}: licensed entry {entry['path']} has no licence")
        classifications.append((path, kind, entry["path"]))
        if kind == "uncleared":
            message = f"{path}: uncleared ({entry['path']})"
            if enforce == "block":
                errors.append(message)
            else:
                warnings.append(message)
    return errors, warnings, classifications


def published_paths():
    result = subprocess.run(["git", "ls-files", "-z"], cwd=ROOT, check=True, stdout=subprocess.PIPE)
    return [path.decode("utf-8") for path in result.stdout.split(b"\0") if path and not PUBLISH_EXCLUDE.search(path.decode("utf-8"))]


def load_register(path=REGISTER):
    data = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(data.get("entries"), list):
        raise ValueError("register entries must be an array")
    for i, entry in enumerate(data["entries"], 1):
        if not isinstance(entry, dict) or not all(key in entry for key in ("path", "kind", "source", "note")):
            raise ValueError(f"entry {i} must have path, kind, source, and note")
        if not isinstance(entry["path"], str) or not entry["path"]:
            raise ValueError(f"entry {i} has an empty path")
    return data


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--report", action="store_true", help="print file counts by source kind")
    args = parser.parse_args(argv)
    try:
        data = load_register()
        errors, warnings, rows = check_paths(data["entries"], published_paths(), data.get("enforce"))
    except (OSError, ValueError, subprocess.CalledProcessError, json.JSONDecodeError) as error:
        print(f"sources: {error}", file=sys.stderr)
        return 1
    if args.report:
        print(f"{'KIND':14} {'FILES':>6}")
        for kind in sorted(KINDS):
            print(f"{kind:14} {sum(row[1] == kind for row in rows):6}")
        print(f"{'TOTAL':14} {len(rows):6}")
    for warning in warnings:
        print(f"WARN {warning}")
    for error in errors:
        print(f"FAIL {error}", file=sys.stderr)
    if errors:
        return 1
    print(f"PASS sources: {len(rows)} published files classified (enforce={data['enforce']})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
