#!/usr/bin/env python3
"""Add a dated entry to the site version log and update its service-worker version.

Usage: python3 -I tools/release-entry.py VERSION "TITLE" --entry ENTRY.html [--log-rows ROWS.md] [--date YYYY-MM-DD]
ENTRY.html contains one or more <li>...</li> rows for the version-log section.
"""
import argparse
from datetime import date, datetime
from html import escape
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def fail(message):
    print("release-entry: " + message, file=sys.stderr)
    return 1


def main(argv=None):
    parser = argparse.ArgumentParser(description="Add a dated version-log entry and update the service-worker version.")
    parser.add_argument("version", help="new version in X.Y.Z form")
    parser.add_argument("title", help="short release title")
    parser.add_argument("--entry", required=True, help="HTML file containing the version-log list items")
    parser.add_argument("--log-rows", help="Markdown file containing rows to append to the fact-check log")
    parser.add_argument("--date", help="entry date in YYYY-MM-DD form (defaults to today)")
    args = parser.parse_args(argv)

    if not re.fullmatch(r"\d+\.\d+\.\d+", args.version):
        return fail("VERSION must use X.Y.Z form, for example 2.90.22")
    if not args.title.strip():
        return fail("TITLE must not be empty")
    if args.date and not re.fullmatch(r"\d{4}-\d{2}-\d{2}", args.date):
        return fail("--date must use YYYY-MM-DD form")
    try:
        entry = open(args.entry, encoding="utf-8").read().strip()
        if not entry or not re.search(r"<li\b", entry):
            return fail("--entry must contain one or more <li> rows")
        rows = open(args.log_rows, encoding="utf-8").read().strip("\n") if args.log_rows else None
        date_value = datetime.strptime(args.date, "%Y-%m-%d").date() if args.date else date.today()
    except (OSError, ValueError) as error:
        return fail(str(error))

    log_path = os.path.join(ROOT, "about", "version-log.html")
    sw_path = os.path.join(ROOT, "sw.js")
    fact_path = os.path.join(ROOT, "docs", "FACT-CHECK-LOG.md")
    try:
        log = open(log_path, encoding="utf-8").read()
        sw = open(sw_path, encoding="utf-8").read()
        facts = open(fact_path, encoding="utf-8").read() if rows is not None else None
    except OSError as error:
        return fail(str(error))

    anchor = "v" + args.version.replace(".", "-")
    heading_id = "v" + args.version.replace(".", "") + "-t"
    if (re.search(r'<section\b[^>]*\bid="%s"' % re.escape(anchor), log)
            or re.search(r'<h2\b[^>]*>\s*%s(?:\s|<)' % re.escape(args.version), log)):
        return fail("version %s already exists in about/version-log.html" % args.version)
    current = re.search(r'const VERSION = "(\d+\.\d+\.\d+)";', sw)
    if not current:
        return fail('could not find const VERSION = "X.Y.Z" in sw.js')
    if tuple(map(int, args.version.split("."))) <= tuple(map(int, current.group(1).split("."))):
        return fail("version %s must be greater than the current sw.js version %s" % (args.version, current.group(1)))
    first_section = re.search(r'<section\b[^>]*\bid="v[\d-]+"', log)
    if not first_section:
        return fail("could not find the first version section in about/version-log.html")

    title = escape(args.title, quote=False)
    new_link = '<li><a href="#%s">%s %s</a></li>' % (anchor, args.version, title)
    list_pattern = re.compile(r"<ol\b[^>]*>.*?</ol>", re.S)
    lists = []
    for match in list_pattern.finditer(log):
        body = match.group(0)
        first_version = re.search(r'<li\b[^>]*>\s*<a href="#v[\d-]+"', body)
        if first_version:
            point = match.start() + first_version.start()
            lists.append(point)
    if not lists:
        return fail("could not find a version contents list in about/version-log.html")
    for point in reversed(lists):
        log = log[:point] + new_link + log[point:]
    first_section = re.search(r'<section\b[^>]*\bid="v[\d-]+"', log)
    section = ('<section id="%s" aria-labelledby="%s"><h2 id="%s">%s %s</h2>'
               '<p class="log-date">%s</p><ul>%s</ul></section>\n        ' %
               (anchor, heading_id, heading_id, args.version, title,
                date_value.strftime("%-d %B %Y"), entry))
    log = log[:first_section.start()] + section + log[first_section.start():]
    sw = sw[:current.start(1)] + args.version + sw[current.end(1):]
    if rows is not None:
        facts = facts.rstrip("\n") + "\n" + rows + "\n"

    try:
        with open(log_path, "w", encoding="utf-8") as out:
            out.write(log)
        with open(sw_path, "w", encoding="utf-8") as out:
            out.write(sw)
        if rows is not None:
            with open(fact_path, "w", encoding="utf-8") as out:
                out.write(facts)
    except OSError as error:
        return fail("could not write release files: %s" % error)
    print("Added version %s (%s)" % (args.version, date_value.strftime("%-d %B %Y")))
    return 0


if __name__ == "__main__":
    sys.exit(main())
