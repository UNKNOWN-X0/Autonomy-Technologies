"""Check a study guide (docs/GUIDE-STANDARD.md) and its lab, if any (docs/LAB-STANDARD.md), or an appendix page.

Usage: python3 -I tools/check-guide.py eei/ch1-electrostatic-fields.html eei/ch1-electrostatic-fields-lab.html [...]
       python3 -I tools/check-guide.py --shrink-baseline [page ...]
Prints every problem found and exits 1 if any errors remain. Warnings do not fail the check.
Each message starts with the ID of the rule it enforces (docs/), or TOOL where no rule row covers it.
The rules in NEW_RULES are counted per page against tools/check-baseline.json: only more violations than the baseline are
reported; fewer fail until --shrink-baseline lowers the count. Nothing here raises or adds a count.
"""
import importlib.util
import json
import os
import re
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location("g2t", os.path.join(ROOT, "tools", "guide-to-tex.py"))
g2t = importlib.util.module_from_spec(spec)
spec.loader.exec_module(g2t)
Node, Tree, find = g2t.Node, g2t.Tree, g2t.find
spec = importlib.util.spec_from_file_location("stackfrac", os.path.join(ROOT, "tools", "stack-fractions.py"))
stackfrac = importlib.util.module_from_spec(spec)
spec.loader.exec_module(stackfrac)
spec = importlib.util.spec_from_file_location("sources", os.path.join(ROOT, "tools", "check-sources.py"))
sources = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sources)

REQUIRED = ["cold-start", "plan", "route", "formula-map", "derivations", "explain", "practice", "exam", "checklist"]
MIN_PROBLEMS, MIN_EXPLAIN, MIN_EXAM, MIN_COLD = 20, 6, 2, 4
# Block order from GUIDE-STANDARD's page structure table; every sec-* topic section ranks as "topic".
ORDER = ["cold-start", "plan", "route", "topic", "formula-map", "derivations", "explain", "practice", "exam", "slips", "checklist"]
SLIPS_TITLE = "Slips in the notes"
FONT_CMAP = os.path.join(ROOT, "tools", "newcm-pdf-cmap.txt")
BASELINE = os.path.join(ROOT, "tools", "check-baseline.json")
# Rules added in rollout step 2 (#153), at the Level of their rows in docs/.
NEW_RULES = {rule: "warning" for rule in (
    "CORE-A1 CORE-A3 CORE-A4 CORE-A6 CORE-A7 CORE-A8 CORE-A9 CORE-A10 CORE-A11 CORE-A12 CORE-A13 CORE-V3 "
    "GUIDE-T7 GUIDE-T11 GUIDE-P9 LAB-E1 LAB-E4").split()}
NEW_RULES.update({rule: "error" for rule in (
    "CORE-A2 CORE-V1 GUIDE-T2 GUIDE-T6 GUIDE-P10 LAB-C8 SRC-B2 SRC-N2 OS-1 OS-2 OS-3 OS-6").split()})
# A fresh checkout (GitHub sets CI) gives every file the same new date, so PDF-age checks only mean something locally.
DATES = not os.environ.get("CI")


def all_nodes(node, pred):
    out = []
    for k in node.kids:
        if isinstance(k, Node):
            if pred(k):
                out.append(k)
            out.extend(all_nodes(k, pred))
    return out


def direct(node, tag):
    return [k for k in node.kids if isinstance(k, Node) and k.tag == tag]


def items(node):
    return direct(node, "li") if node else []


def answers_of(node):
    det = find(node, lambda n: n.tag == "details" and "answers" in n.cls)
    return items(find(det, lambda n: n.tag == "ol")) if det else None


def rule_order(rule):
    """CORE-A2 before CORE-A10."""
    return [int(part) if part.isdigit() else part for part in re.split(r"(\d+)", rule)]


class Report:
    def __init__(self, name):
        self.name, self.errors, self.warnings, self.note = name, [], [], None
        # step 2 rules: the pages checked (a guide brings its lab), {page: {rule: [messages]}} and the summary lines
        self.pages, self.found, self.summary = [name], {}, []

    def err(self, rule, msg):
        self.errors.append("%s %s" % (rule, msg))

    def warn(self, rule, msg):
        self.warnings.append("%s %s" % (rule, msg))

    def add(self, rule, msg, page=None):
        """A violation of a step 2 rule; apply_baseline decides what is printed."""
        self.found.setdefault(page or self.name, {}).setdefault(rule, []).append(msg)

    def apply_baseline(self, baseline):
        for page in self.pages:
            found, known, same = self.found.get(page, {}), baseline.get(page, {}), []
            where = "" if page == self.name else page + ": "
            for rule in sorted(set(found) | set(known), key=rule_order):
                msgs, n = found.get(rule, []), known.get(rule, 0)
                emit = self.warn if NEW_RULES.get(rule) == "warning" else self.err
                if len(msgs) > n:
                    for msg in msgs:
                        emit(rule, where + msg)
                    if n:
                        emit(rule, "%s%d found, the baseline allows %d" % (where, len(msgs), n))
                elif len(msgs) < n:
                    self.err(rule, "%s%d found, the baseline records %d: lower it with "
                             "python3 -I tools/check-guide.py --shrink-baseline %s" % (where, len(msgs), n, page))
                elif n:
                    same.append((rule, n))
            if same:
                self.summary.append("baseline: %s%d known (%s)" % (where, sum(n for _, n in same),
                                                                   ", ".join("%s %d" % item for item in same)))


def check_smoke(path, rep):
    """The workspace smoke suite finds every page under apdr/, eei/ and maths/ on disk; any other page needs a row."""
    rel = os.path.relpath(path, ROOT)
    if rel.split("/")[0] in ("apdr", "eei", "maths"):
        return
    smoke = os.path.join(ROOT, "..", "..", "BrowserTests", "tests", "smoke.spec.js")
    if os.path.exists(smoke) and os.path.basename(path) not in open(smoke, encoding="utf-8").read():
        rep.warn("CORE-H7", "BrowserTests smoke.spec.js does not list %s (pages outside apdr/, eei/, maths/ need a staticPages row)" % os.path.basename(path))


ICONS = ('href="../assets/favicon.svg"', 'href="../assets/favicon-32.png"', 'href="../assets/apple-touch-icon.png"')


def check_icons(html, name, rep):
    """Every page names the site icon as an SVG, a 32px PNG (Safari's tab) and an Apple touch icon; a page without them
    shows the browser's blank globe, because a GitHub Pages project site has no /favicon.ico at the domain root."""
    missing = [i.split('"')[1].split("/")[-1] for i in ICONS if i not in html]
    if missing:
        rep.err("CORE-H2", "%s does not link the site icon (%s): copy the three icon links from any page's <head>" % (name, ", ".join(missing)))
    check_share(html, name, rep)


SITE = "https://unknown-x0.github.io/Autonomy-Technologies/"


def check_share(html, name, rep):
    """Every page carries a share card (Open Graph and Twitter tags), so a pasted link shows a preview instead of a bare
    URL. og:title and og:description repeat the page's <title> and description, and og:url is the page's own address."""
    def meta(attr, key):
        m = re.search(r'<meta %s="%s" content="([^"]*)"' % (attr, re.escape(key)), html)
        return m.group(1) if m else None
    if meta("property", "og:image") != SITE + "assets/og-image.png" or meta("name", "twitter:card") != "summary_large_image":
        rep.err("CORE-H3", "%s has no share card: copy the og: and twitter: meta tags from any page's <head>" % name)
        return
    title = re.search(r"<title>(.*?)</title>", html, re.S)
    desc = re.search(r'<meta\s+name="description"\s+content="(.*?)"', html, re.S)
    if title and meta("property", "og:title") != " ".join(title.group(1).split()):
        rep.err("CORE-H3", "%s og:title differs from <title>" % name)
    if desc and meta("property", "og:description") != " ".join(desc.group(1).split()):
        rep.err("CORE-H3", "%s og:description differs from the description meta" % name)
    if meta("property", "og:url") != SITE + name:
        rep.err("CORE-H3", "%s og:url should be %s%s" % (name, SITE, name))


def check_files(root, html, path, page_dir, rep, link_rule):
    """Shared by guides and exercises: local links resolve, downloads exist, the .tex is fresh and the PDF newer.
    link_rule is the rule of this page type that asks for the download links."""
    check_icons(html, os.path.relpath(path, ROOT), rep)
    for a in all_nodes(root, lambda n: n.tag in ("a", "link", "script")):
        ref = a.attrs.get("href") or a.attrs.get("src")
        if not ref or re.match(r"(https?:|data:|#|mailto:)", ref):
            continue
        if not os.path.exists(os.path.normpath(os.path.join(page_dir, ref.split("#")[0]))):
            rep.err("TOOL", "broken local link: %s" % ref)
    # every integral sign uses the operator markup, so the page draws one sign shape everywhere (GUIDE-STANDARD.md)
    body = re.sub(r"<(script|title|style)\b.*?</\1>", "", html, flags=re.S)
    body = re.sub(r'<span class="op-sym">[∫∮∬∯∭]', "", body)
    body = re.sub(r"<[^>]*>", "", body)  # a sign inside an attribute does not count
    bare = len(re.findall(r"[∫∮∬∯∭]", body))
    if bare > 0:
        rep.warn("CORE-M2", "%d integral sign(s) outside <span class=\"op op-int\"><span class=\"op-sym\">…</span>…</span>" % bare)
    # the other signs with a fixed markup (GUIDE-STANDARD.md, Signs): roots, primes, subscripts
    plain = re.sub(r"<(script|title|style)\b.*?</\1>", "", html, flags=re.S)
    roots = len(re.findall(r"√", re.sub(r"<[^>]*>", "", re.sub(r'<span class="root">√', "", plain))))
    if roots:
        rep.warn("CORE-M2", "%d square root(s) outside <span class=\"sqrt\"><span class=\"root\">√</span><span class=\"rad\">…</span></span>" % roots)
    maths = re.findall(r'<span class="formula">(.*?)</span>(?=<span class="(?:formula|eq-note)"|</div>)|<p class="math-line">(.*?)</p>', html, re.S)
    primes = sum(re.sub(r"<[^>]*>", "", a + b).count("'") for a, b in maths)
    if primes:
        rep.warn("CORE-M2", "%d straight apostrophe(s) in formulas: write a prime as ′ (U+2032)" % primes)
    # quotients are stacked (span.frac) in display lines and running text alike; "/" stays only in exponents,
    # limits, units and between words (GUIDE-STANDARD.md, Signs). tools/stack-fractions.py converts what is left.
    slashes = stackfrac.find(html)
    if slashes:
        rep.warn("CORE-M1", "%d quotient(s) written with \"/\" (%s): stack them, python3 -I tools/stack-fractions.py <page>" % (len(slashes), ", ".join(slashes[:4])))
    subs = re.findall(r"[₀-₉]", plain)
    if subs:
        rep.warn("CORE-M2", "%d Unicode subscript digit(s) (the PDF font has none): use <sub> in text, x_{12} in figure data" % len(subs))
    # the remaining Signs rows that a regex can check (docs/MARKUP-STANDARD.md, Signs); code in a card is not maths
    mtext = " ".join(re.sub(r"<[^>]*>", " ", re.sub(r"<code\b.*?</code>", " ", a + b, flags=re.S)) for a, b in maths)
    # a hyphen between numbers or brackets is a minus; between letters it is a word (two’s-complement, 7-bit)
    hyphens = len(re.findall(r"(?<=[\d)\]])\s*-\s*(?=[\d(])", mtext))
    if hyphens:
        rep.warn("CORE-M2", "%d hyphen(s) used as minus in formulas: write − (U+2212)" % hyphens)
    greek = len(re.findall(r"[ΣΠ](?!m\()", mtext))
    if greek:
        rep.warn("CORE-M2", "%d Greek Σ/Π in formulas: use the n-ary signs ∑ and ∏ with op op-sum markup (Σm(…) is a name and is fine)" % greek)
    # C and MATLAB lines in a card keep their own characters (Signs); they carry ; or a type word or an → gloss
    # a superscript that is only an asterisk is the complex conjugate (EEI notation x*), not a product
    stars = sum(s.count("*") for s in (re.sub(r"<[^>]*>", " ", re.sub(r"<code\b.*?</code>|<sup>\*</sup>", " ", a + b, flags=re.S)) for a, b in maths)
                if ";" not in s and "→" not in s and not re.search(r"\b(int|void|char|double|float)\b|\*\s*\(|^\s*\*\s*\w", s))
    if stars:
        rep.warn("CORE-M2", "%d asterisk(s) in formulas: write a product as · or ×" % stars)
    ascii_rel = len(re.findall(r"&lt;=|&gt;=|!=|-&gt;|=&gt;|<=|>=|->|=>", mtext))
    if ascii_rel:
        rep.warn("CORE-M2", "%d ASCII relation(s) or arrow(s) in formulas (<=, >=, !=, ->, =>): use ≤ ≥ ≠ → ⇒" % ascii_rel)
    stem = os.path.splitext(path)[0]
    base = os.path.basename(stem)
    if 'data-print="sheet"' in html:
        # an exam sheet is printed by Chromium (tools/print-sheet.cjs), not converted to LaTeX: a PDF, no .tex
        if 'href="%s.pdf"' % base not in html:
            rep.err("SHEET-1", "download link to %s.pdf missing" % base)
        if os.path.exists(stem + ".tex"):
            rep.err("SHEET-1", "%s.tex exists, but an exam sheet has no LaTeX source: delete it" % base)
        if not os.path.exists(stem + ".pdf") or DATES and os.path.getmtime(stem + ".pdf") < os.path.getmtime(path) - 1:
            rep.err("CORE-H1", "%s.pdf is missing or older than the page: run node tools/print-sheet.cjs %s" % (base, os.path.relpath(path, ROOT)))
        return
    for ext in (".pdf", ".tex"):
        if 'href="%s%s"' % (base, ext) not in html:
            rep.err(link_rule, "download link to %s%s missing" % (base, ext))
    tex, pdf = stem + ".tex", stem + ".pdf"
    if os.path.exists(tex):
        unsupported = sorted({ord(ch) for ch in text_mode_tex(open(tex, encoding="utf-8").read())
                              if ord(ch) > 127 and not font_supports(ord(ch))})
        if unsupported:
            chars = ", ".join("%s (U+%04X)" % (chr(cp), cp) for cp in unsupported)
            rep.warn("CORE-P1", "PDF text contains characters outside the NewCM fonts: %s" % chars)
        with tempfile.TemporaryDirectory() as d:
            fresh = os.path.join(d, "fresh.tex")
            g2t.main(path, fresh)
            if open(fresh, encoding="utf-8").read() != open(tex, encoding="utf-8").read():
                rep.err("CORE-H1", "%s is stale: regenerate it with tools/guide-to-tex.py" % os.path.relpath(tex, ROOT))
    if DATES and os.path.exists(pdf) and os.path.exists(tex) and os.path.getmtime(pdf) < os.path.getmtime(tex) - 1:
        rep.err("CORE-H1", "%s is older than its .tex: rebuild the PDF" % os.path.relpath(pdf, ROOT))


VIZ_PLAY = ("step", "scrub", "play", "morph")
MAX_FRAMES, MAX_KEY_FRAMES = 8, 4


def viz_frames(raw):
    """The rules of parseFrames in js/viz-play.js: a JSON list of at least two objects, each with a caption.
    Returns (frames, problem)."""
    try:
        frames = json.loads(raw)
    except ValueError:
        return [], "data-frames is not valid JSON"
    if not isinstance(frames, list) or len(frames) < 2:
        return [], "data-frames needs a list of at least two frames"
    for i, frame in enumerate(frames, 1):
        if not isinstance(frame, dict):
            return [], "frame %d is not an object" % i
        if not isinstance(frame.get("caption"), str) or not frame["caption"].strip():
            return [], "frame %d has no caption" % i
    return frames, ""


def check_viz(root, html, rep):
    """Step-through figures (CORE-V2, V7, V8): data-frames parses, every frame has a caption, at most 8 frames and 4
    key frames, a known data-play, viz-play.js loaded; a section marked data-needs="motion" holds one."""
    figures = all_nodes(root, lambda n: n.tag == "figure" and "viz" in n.cls and "data-frames" in n.attrs)
    ok = []
    for n, fig in enumerate(figures, 1):
        name = "figure.viz[data-frames] %d" % n
        frames, problem = viz_frames(fig.attrs["data-frames"])
        if problem:
            rep.err("CORE-V2", "%s: %s" % (name, problem))
            continue
        ok.append(fig)
        if len(frames) > MAX_FRAMES:
            rep.err("CORE-V8", "%s has %d frames; a guide figure has at most %d, so move a longer trace to the lab" % (name, len(frames), MAX_FRAMES))
        if sum(1 for f in frames if f.get("key")) > MAX_KEY_FRAMES:
            rep.err("CORE-V6", "%s marks more than %d key frames for print" % (name, MAX_KEY_FRAMES))
        if fig.attrs.get("data-play", "step") not in VIZ_PLAY:
            rep.err("CORE-V4", "%s: data-play must be one of %s" % (name, ", ".join(VIZ_PLAY)))
        if not fig.attrs.get("data-kind"):
            rep.err("TOOL", "%s has no data-kind" % name)
        if not (fig.parent is not None and "figs" in fig.parent.cls):
            rep.err("CORE-V6", "%s must sit in a div.figs, or the PDF leaves it out" % name)
    if figures and "js/viz-play.js" not in html:
        rep.err("CORE-V4", "page has step-through figures but does not load ../js/viz-play.js after guide.js")
    for mark in all_nodes(root, lambda n: {"viz", "motion"} & set((n.attrs.get("data-needs") or "").split())):
        pictures = all_nodes(mark, lambda n: n.tag == "figure" and ("viz" in n.cls or "amap" in n.cls))
        if not pictures:
            rep.add("CORE-V1", "%s is marked data-needs but holds no figure.viz or figure.amap" % where(mark))
        elif ("motion" not in mark.attrs["data-needs"].split() and not any("data-frames" in f.attrs for f in pictures)
              and not re.match(r"motion:\s*\S", mark.attrs.get("data-waive", ""))):
            rep.add("CORE-V3", '%s is marked data-needs="viz" and has no step-through figure; add one or '
                    'data-waive="motion: <reason>"' % where(mark))
    for mark in all_nodes(root, lambda n: "motion" in (n.attrs.get("data-needs") or "").split()):
        sec = mark
        while sec is not None and sec.tag != "section":
            sec = sec.parent
        sec = sec or mark
        if not any(find(sec, lambda x, f=f: x is f) for f in ok):
            rep.err("CORE-V2", '%s is marked data-needs="motion" but holds no valid figure.viz[data-frames]'
                    % ("section #" + sec.attrs["id"] if sec.attrs.get("id") else "<%s>" % sec.tag))


APPENDIX = re.compile(r"([a-z]+)/appendix-([a-z])-[a-z0-9-]+\.html")


def check_appendix(path, rel, rep):
    """Reference appendix pages (docs/GUIDE-STANDARD.md, Appendix pages): the shared page frame, then sections
    #sec-a1, #sec-a2, … of formula cards and figures, no hidden answers, and a hub link in the subject's Appendix tab."""
    html = open(path, encoding="utf-8").read()
    t = Tree()
    t.feed(html)
    root, page_dir = t.root, os.path.dirname(os.path.abspath(path))
    check_viz(root, html, rep)
    check_rules(rel, path, root, rep.add)
    for need in ('<html lang="en">', 'name="viewport"', 'name="description"', "<title>"):
        if need not in html:
            rep.err("TOOL", "head is missing %s" % need)
    for asset in ("../css/system.css", "../css/guide.css", "../js/settings.js", "../js/progress.js", "../js/guide.js", "../js/tooltip.js", "../js/nav.js"):
        if asset not in html:
            rep.err("APPX-1", "page does not load %s" % asset)
    body = find(root, lambda n: n.tag == "body")
    if not body or not re.search(r"\bs-[a-z]+-\d\b", body.attrs.get("class", "")):
        rep.err("CORE-H4", '<body> needs a subject class such as class="s-eei-1"')
    toc = find(root, lambda n: n.tag == "nav" and "toc" in n.cls)
    if not toc or not find(toc, lambda n: "brand" in n.cls and find(n, lambda m: m.tag == "svg")):
        rep.err("APPX-1", "the rail needs the site brand with its mark, as on the guides")
    if toc and find(toc, lambda n: "chapter-switch" in n.cls):
        rep.err("APPX-1", "appendix pages have no Guide | Lab switch; nav.js adds the course list and pager")
    main = find(root, lambda n: n.tag == "main")
    head = find(main, lambda n: n.tag == "header" and "sign" in n.cls)
    for part in ("h1", "code", "course"):
        if not head or not find(head, lambda n, p=part: n.tag == p or p in n.cls):
            rep.err("APPX-1", "sign header is missing its %s" % part)
    secs = [x for x in all_nodes(main, lambda n: n.tag == "section") if re.fullmatch(r"sec-[a-z]\d+", x.attrs.get("id", ""))]
    if not secs:
        rep.err("APPX-1", "no appendix sections (#sec-a1, #sec-a2, …) found")
    for x in secs:
        if not find(x, lambda n: n.tag == "h2"):
            rep.err("APPX-1", "#%s has no h2" % x.attrs["id"])
    if not find(main, lambda n: n.tag == "div" and "eq" in n.cls):
        rep.err("APPX-2", "an appendix collects formulas: it needs formula cards (div.eq)")
    if find(main, lambda n: n.tag == "details" and "answers" in n.cls):
        rep.err("APPX-2", "an appendix is reference material: it has no hidden answers")
    lists = [[a.attrs.get("href") for a in all_nodes(o, lambda n: n.tag == "a")] for o in all_nodes(toc, lambda n: n.tag == "ol")] if toc else []
    if len(lists) == 2 and lists[0] != lists[1]:
        rep.err("CORE-H9", "the mobile and desktop contents lists differ")
    ids = {x.attrs["id"] for x in secs}
    for href in set(sum(lists, [])):
        if href.startswith("#") and href[1:] not in ids:
            rep.err("CORE-H9", "contents link %s has no target" % href)
    for sid in ids - {h[1:] for h in sum(lists, []) if h.startswith("#")}:
        rep.warn("TOOL", "#%s is not in the contents" % sid)
    check_files(root, html, path, page_dir, rep, "SHEET-1" if 'data-print="sheet"' in html else "APPX-1")
    if not find(main, lambda n: "source-note" in n.cls):
        rep.err("CORE-H10", "missing the source note (personal material, not an official FAU publication)")
    hub = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
    link = re.search(r'<a href="%s"([^>]*)>' % re.escape(rel), hub)
    if not link:
        rep.err("CORE-H6", "index.html does not link to %s from its subject's Appendix tab" % rel)
    elif "data-note=" not in link.group(1) or "data-no=" not in link.group(1):
        rep.err("APPX-4", "the hub link to %s needs data-no and data-note (its letter and what it covers)" % rel)
    if link and not re.search(r'data-added="\d{4}-\d\d-\d\d"', link.group(1)):
        rep.err("CORE-H6", "the hub link to %s needs data-added=\"YYYY-MM-DD\", the day it went online (js/whatsnew.js)" % rel)
    check_smoke(path, rep)
    return rep


def check(path):
    rep = Report(os.path.relpath(path, ROOT))
    with open(path, encoding="utf-8") as page:
        html = page.read()
    if re.search(r"https?://fonts\.(?:googleapis|gstatic)\.com", html, re.I):
        rep.err("CORE-H8", "external Google Fonts request found; use the self-hosted Hanken Grotesk font")
    rel = os.path.relpath(path, ROOT)
    if not is_study_page(rel):
        rep.note = "not a study page; only site-wide checks ran"
        return rep
    if APPENDIX.fullmatch(rel):
        return check_appendix(path, rel, rep)
    if PRACTICE.fullmatch(rel):
        return check_practice(path, rel, rep)
    t = Tree()
    t.feed(html)
    root = t.root
    page_dir = os.path.dirname(os.path.abspath(path))
    check_viz(root, html, rep)
    profile = check_rules(rel, path, root, rep.add)

    # --- files and naming
    rel = os.path.relpath(path, ROOT)
    m = re.fullmatch(r"([a-z]+)/ch(\d+[a-z]?)-[a-z0-9-]+\.html", rel)
    if not m:
        rep.err("GUIDE-S1", "file must live at <subject>/ch<N>-<topic>.html (N may include a letter suffix, e.g. 12a), got %s" % rel)
    stem = os.path.splitext(path)[0]

    # --- head and shell
    for need in ('<html lang="en">', 'name="viewport"', 'name="description"', "<title>"):
        if need not in html:
            rep.err("TOOL", "head is missing %s" % need)
    for asset in ("../css/system.css", "../css/guide.css", "../js/progress.js", "../js/guide.js", "../js/tooltip.js", "../js/nav.js"):
        if asset not in html:
            rep.err("TOOL" if asset.endswith("nav.js") else "GUIDE-S2", "page does not load %s" % asset)
    if re.search(r'<script[^>]+src="https?://', html) or "katex" in html.lower():
        rep.err("CORE-H8", "external scripts or KaTeX found; formulas must be plain HTML")
    body = find(root, lambda n: n.tag == "body")
    key = body.attrs.get("data-key", "") if body else ""
    if not body or not re.search(r"\bs-[a-z]+-\d\b", body.attrs.get("class", "")):
        rep.err("CORE-H4", '<body> needs a subject class such as class="s-eei-1"')
    if not re.fullmatch(r"[a-z]+\d-ch\d+[a-z]?", key):
        rep.err("CORE-H4", '<body data-key> must look like "eei1-ch1", got "%s"' % key)

    main = find(root, lambda n: n.tag == "main")
    head = find(main, lambda n: n.tag == "header" and "sign" in n.cls)
    for part in ("h1", "code", "course"):
        if not head or not find(head, lambda n: n.tag == part or part in n.cls):
            rep.err("TOOL", "sign header is missing its %s" % part)

    # --- sections and navigation
    sections = {s.attrs.get("id"): s for s in all_nodes(main, lambda n: n.tag == "section")}
    for sid in REQUIRED:
        if sid not in sections:
            rep.err("GUIDE-S4", "missing required section #%s" % sid)
    topic = [s for sid, s in sections.items() if sid and sid.startswith("sec-")]
    latest = None
    for sid in sections:
        block = "topic" if sid and sid.startswith("sec-") else sid
        if block not in ORDER:
            continue
        if latest and ORDER.index(block) < ORDER.index(latest):
            rep.err("GUIDE-S4", "section #%s must come before #%s" % (sid, latest))
        else:
            latest = block
    if not topic:
        rep.err("GUIDE-S4", "no topic sections (#sec-…) found")
    navs = all_nodes(root, lambda n: n.tag == "nav")
    check_rail_groups(html, rel, rep, "GUIDE-S5", lab=os.path.exists(stem + "-lab.html"))
    if navs:
        lists = [o for o in all_nodes(navs[0], lambda n: n.tag == "ol")]
        targets = [[a.attrs.get("href") for a in all_nodes(o, lambda n: n.tag == "a")] for o in lists]
        if len(targets) == 2 and targets[0] != targets[1]:
            rep.err("CORE-H9", "the mobile and desktop contents lists differ")
        for href in set(sum(targets, [])):
            if href.startswith("#") and href[1:] not in sections:
                rep.err("CORE-H9", "contents link %s has no target" % href)
        linked = {h[1:] for h in sum(targets, []) if h.startswith("#")}
        for sid in list(sections):
            if sid and sid not in linked and sid not in ("cold-start", "route"):
                rep.warn("GUIDE-S5", "section #%s is not in the contents" % sid)

    # --- cold start
    cold = sections.get("cold-start")
    if cold:
        qs = items(find(cold, lambda n: n.tag == "ol"))
        ans = answers_of(cold)
        if len(qs) < MIN_COLD:
            rep.err("TOOL", "cold start has %d prompts, needs at least %d" % (len(qs), MIN_COLD))
        if ans is None or len(ans) != len(qs):
            rep.err("TOOL", "cold start needs a hidden answer for every prompt")

    # --- topic sections
    numbers = {}
    for s in topic:
        h2 = find(s, lambda n: n.tag == "h2")
        title = h2.text().strip() if h2 else s.attrs.get("id")
        mnum = re.match(r"(\d+\.\d+)(?:\.\d+)*\s", title)
        if not mnum:
            rep.err("GUIDE-T1", "topic heading must start with its number: %r" % title)
        else:
            numbers[mnum.group(1)] = s
        recall = [k for k in s.kids if isinstance(k, Node) and "recall" in k.cls]
        has_content = len(s.text()) > 900
        if not recall and has_content:
            rep.err("GUIDE-T8", "%s has no recall check" % title)
        for r in recall:
            qs = items(find(r, lambda n: n.tag == "ol"))
            ans = answers_of(r)
            if len(qs) < 2:
                rep.err("GUIDE-T8", "%s: recall check needs at least 2 questions" % title)
            if ans is None or len(ans) != len(qs):
                rep.err("GUIDE-T8", "%s: recall check answers (%s) do not match questions (%d)" % (title, None if ans is None else len(ans), len(qs)))
            if s.kids and [k for k in s.kids if isinstance(k, Node)][-1] is not r:
                rep.warn("GUIDE-T12", "%s: recall check should be the last block of the section" % title)
        if not all_nodes(s, lambda n: "eq" in n.cls or "tw" in n.cls) and has_content:
            rep.warn("GUIDE-T4", "%s has no formula card" % title)
        for eq in all_nodes(s, lambda n: "eq" in n.cls):
            if not find(eq, lambda n: "formula" in n.cls):
                rep.err("GUIDE-T4", "%s: formula card without a .formula" % title)

    # --- practice
    prac = sections.get("practice")
    probs = items(find(prac, lambda n: n.tag == "ol" and "problems" in n.cls)) if prac else []
    if prac:
        printed = sum(len(all_nodes(p, lambda n: "sec-ref" in n.cls)) for p in probs)
        if printed:
            rep.err("GUIDE-P3", "%d section references printed on practice problems; they give away the method, so keep them in the answers" % printed)
        ans = answers_of(prac) or []
        if len(probs) < MIN_PROBLEMS:
            rep.err("GUIDE-P1", "practice has %d problems, needs at least %d" % (len(probs), MIN_PROBLEMS))
        if len(ans) != len(probs):
            rep.err("GUIDE-P3", "practice has %d problems but %d answers" % (len(probs), len(ans)))
        if str(len(probs)) not in prac.text():
            rep.warn("GUIDE-P1", "the practice intro does not state the problem count (%d)" % len(probs))
        refs = []
        for i, a in enumerate(ans, 1):
            ref = find(a, lambda n: "sec-ref" in n.cls)
            if not ref:
                rep.err("GUIDE-P3", "practice answer %d has no section reference" % i)
                refs.append(set())
                continue
            nums = set(re.findall(r"\d+\.\d+", ref.text()))
            for n in nums:
                if n not in numbers:
                    rep.err("GUIDE-Q1", "practice answer %d points to unknown section %s" % (i, n))
            refs.append(nums)
        run = 1
        for i in range(1, len(refs)):
            run = run + 1 if refs[i] and refs[i] & refs[i - 1] else 1
            if run > 2:
                rep.err("GUIDE-P2", "practice problems %d–%d all come from §%s; interleave them" % (i - 1, i + 1, "/".join(sorted(refs[i]))))
        covered = set().union(*refs) if refs else set()
        for n in numbers:
            if n not in covered:
                rep.warn("GUIDE-P1", "no practice problem exercises §%s" % n)

    # --- explain, exam, derivations
    exp = sections.get("explain")
    if exp:
        qs = items(find(exp, lambda n: n.tag == "ol"))
        ans = answers_of(exp)
        if len(qs) < MIN_EXPLAIN:
            rep.err("GUIDE-P6", "explain has %d questions, needs at least %d" % (len(qs), MIN_EXPLAIN))
        if ans is None or len(ans) != len(qs):
            rep.err("GUIDE-P6", "every explain question needs a model answer")
    exam = sections.get("exam")
    if exam:
        heads = direct(exam, "h3")
        if len(heads) < MIN_EXAM:
            rep.err("GUIDE-P7", "exam has %d problems, needs at least %d" % (len(heads), MIN_EXAM))
        lists = [k for k in exam.kids if isinstance(k, Node) and k.tag == "ol"]
        dets = [k for k in exam.kids if isinstance(k, Node) and k.tag == "details"]
        for i, det in enumerate(dets, 1):
            if "answers" not in det.cls:
                rep.err("GUIDE-P7", 'exam answer %d: <details> needs class="answers"' % i)
            cited = set()
            for ref in all_nodes(det, lambda n: "sec-ref" in n.cls):
                cited |= set(re.findall(r"\d+\.\d+", ref.text()))
            if len(cited) < 2:
                rep.warn("GUIDE-P7", "exam answer %d cites %d section(s); each problem must chain at least two, named in sec-refs" % (i, len(cited)))
        if len(lists) != len(dets):
            rep.err("GUIDE-P7", "each exam problem needs its own worked answer")
        for ol, det in zip(lists, dets):
            if len(items(ol)) != len(items(find(det, lambda n: n.tag == "ol"))):
                rep.err("GUIDE-P7", "an exam problem's parts and answers do not match")
    der = sections.get("derivations")
    if der:
        for li in items(find(der, lambda n: n.tag == "ol")):
            if not find(li, lambda n: "sec-ref" in n.cls):
                rep.err("TOOL", "derivation %r lacks a section reference" % li.text()[:40])

    # --- checklist and hub
    boxes = all_nodes(sections.get("checklist", Node("x", {})), lambda n: n.tag == "input")
    unmarked = len(boxes) - len(all_nodes(sections.get("checklist", Node("x", {})), lambda n: n.tag == "li" and "check" in n.cls))
    if unmarked:
        rep.err("GUIDE-P8", '%d self-check item(s) without <li class="check">: js/guide.js counts only those, so the skills bar reads 0' % unmarked)
    keys = [b.attrs.get("data-k") for b in boxes]
    if len(keys) != len(set(keys)) or None in keys:
        rep.err("GUIDE-P8", "checklist data-k values must be present and unique")
    for li in all_nodes(sections.get("checklist", Node("x", {})), lambda n: n.tag == "li" and "check" in n.cls):
        nums = re.findall(r"\((\d+(?:, \d+)*)\)", li.text())
        for group in nums:
            for n in group.split(", "):
                if int(n) > len(probs):
                    rep.err("GUIDE-P8", "checklist item points to practice problem %s, which does not exist" % n)
    lab_path = stem + "-lab.html"
    lab_count = check_lab(lab_path, key, rep) if os.path.exists(lab_path) else 0
    practice_path = stem + "-practice.html"
    if os.path.exists(practice_path):
        for page, name in ((path, "the guide"), (lab_path, "the lab")):
            if os.path.exists(page) and 'href="%s"' % os.path.basename(practice_path) not in open(page, encoding="utf-8").read():
                rep.err("PRACTICE-F3", "%s does not link to its practice page %s (add it to the Guide | Lab switch)" % (name, os.path.basename(practice_path)))
    with open(os.path.join(ROOT, "index.html"), encoding="utf-8") as page:
        hub = page.read()
    entry = re.search(r'<li class="chapter" data-key="%s" data-total="(\d+)"[^>]*>(.*?)</li>' % re.escape(key), hub, re.S)
    if not entry:
        rep.err("GUIDE-S3", "index.html has no chapter entry with data-key=%s" % key)
    else:
        want = len(boxes) + lab_count
        if int(entry.group(1)) != want:
            rep.err("GUIDE-S3", "index.html data-total is %s but the checklist has %d items and the lab %d experiments (%d)" % (entry.group(1), len(boxes), lab_count, want))
        if not re.search(r'data-key="%s"[^>]*data-added="\d{4}-\d\d-\d\d"' % re.escape(key), hub):
            rep.err("CORE-H6", "index.html chapter entry needs data-added=\"YYYY-MM-DD\", the day it went online (js/whatsnew.js)")
        dl = re.search(r'data-key="%s"[^>]*data-lab="(\d+)"' % re.escape(key), hub)
        if lab_count and (not dl or int(dl.group(1)) != lab_count):
            rep.err("GUIDE-S3", "index.html chapter entry needs data-lab=\"%d\" (lab experiments)" % lab_count)
        no = re.search(r'data-key="%s"[^>]*data-no="([^"]*)"' % re.escape(key), hub)
        if lab_count and 'href="%s"' % os.path.relpath(lab_path, ROOT) not in entry.group(2) and not part_link(hub, os.path.relpath(lab_path, ROOT), no and no.group(1)):
            rep.err("GUIDE-S3", "index.html does not link to the lab: put it in the chapter's row, or in the subject's Labs tab with data-no, data-title and data-added")
        if 'href="%s"' % rel not in entry.group(2):
            rep.err("GUIDE-S3", "index.html chapter entry does not link to %s" % rel)

    # --- links and downloads
    check_files(root, html, path, page_dir, rep, "TOOL")

    if not find(main, lambda n: "source-note" in n.cls):
        rep.err("CORE-H10", "missing the source note for the %s profile" % profile)
    if profile == "notes":
        slips = sections.get("slips")
        if slips is None:
            rep.warn("SRC-N4", "no #slips section; add one only if you found verified slips in the notes")
        else:
            slips_head = find(slips, lambda n: n.tag == "h2")
            if slips_head and slips_head.text().strip() != SLIPS_TITLE:
                rep.err("SRC-N4", 'the #slips heading must read "%s", got %r' % (SLIPS_TITLE, slips_head.text().strip()))
    return rep


PRACTICE = re.compile(r"([a-z]+)/ch(\d+[a-z]?)-([a-z0-9-]+)-practice\.html")
LEVELS = {1: "Use the rule", 2: "Work it out", 3: "In the field"}
LEVEL_RULE = {1: "PRACTICE-L1", 2: "PRACTICE-L2", 3: "PRACTICE-L3"}
# Questions per level (docs/PRACTICE-STANDARD.md, PRACTICE-L1 to L3): a warning outside the range, never an error
LEVEL_RANGE = {1: (6, 34), 2: (4, 17), 3: (2, 2)}
QUESTION_LABEL = re.compile(r"L(\d)\.(\d+) · (§\d+\.\d+(?:, §\d+\.\d+)*)")


def check_case(name, qid, label_secs, block, guide_ids, rep):
    """A Level 3 case study (PRACTICE-C1 to C7): one scenario in the try-first paragraph, then 5 to 7 lettered parts, each
    with its own prompt, optional typed box, two hints, answer, worked steps ending in a Check and a named misconception,
    and at the end a What you used list that maps each part to its sections."""
    kids = [k for k in block if isinstance(k, Node)]
    parts = [k for k in kids if k.tag == "div" and "case-part" in k.cls]
    loose = [k for k in kids if k.tag == "details" or "answer-check" in k.cls or k.tag == "h4"]
    if loose:
        rep.err("PRACTICE-C2", "%s: hints, answers, boxes and part headings belong inside a div.case-part, not beside the scenario" % name)
    if len(parts) < 5:
        rep.err("PRACTICE-C2", "%s: a case study has at least 5 parts (div.case-part), found %d" % (name, len(parts)))
    elif len(parts) > 7:
        rep.warn("PRACTICE-C2", "%s has %d parts; the standard asks for 5 to 7" % (name, len(parts)))
    figs = [k for k in kids if k.tag == "div" and "figs" in k.cls]
    scene = find(figs[0], lambda x: x.tag == "figure" and "viz" in x.cls) if len(figs) == 1 else None
    if not scene or not scene.attrs.get("data-kind") or not (scene.attrs.get("data-scene") or scene.attrs.get("data-frames")):
        rep.err("PRACTICE-C8", "%s: needs one scenario figure (div.figs holding a figure.viz with its drawing data) under the scenario" % name)
    elif not find(scene, lambda x: x.tag == "figcaption" and x.text().strip()):
        rep.err("PRACTICE-C8", "%s: the scenario figure needs a figcaption" % name)
    elif parts and not (kids.index(figs[0]) < kids.index(parts[0]) and any(k.tag == "p" and "try-first" in k.cls and kids.index(k) < kids.index(figs[0]) for k in kids)):
        rep.err("PRACTICE-C8", "%s: the scenario figure sits after the scenario paragraph and before the first part" % name)
    letters, used, carried = "abcdefg", set(), 0
    for n, part in enumerate(parts[:7]):
        letter = letters[n]
        pname = "%s(%s)" % (name, letter)
        pid = "%s%s" % (qid, letter)
        if part.attrs.get("id") != pid:
            rep.err("PRACTICE-C2", '%s: the part needs id="%s" (saved links and the print answers use it)' % (pname, pid))
        pk = [k for k in part.kids if isinstance(k, Node)]
        h4 = pk[0] if pk and pk[0].tag == "h4" else None
        if not h4 or h4.attrs.get("data-part") != pid or not h4.text().strip().startswith("(%s) · " % letter):
            rep.err("PRACTICE-C2", '%s: the part starts with h4 data-part="%s" reading "(%s) · §x.y"' % (pname, pid, letter))
            psecs = []
        else:
            psecs = re.findall(r"§(\d+)\.(\d+)", h4.text())
            if not psecs:
                rep.err("PRACTICE-C2", "%s: the part heading names no section" % pname)
            for a, b in psecs:
                if "sec-%s%s" % (a, b) not in guide_ids:
                    rep.err("PRACTICE-L4", "%s: §%s.%s is not a section of the guide" % (pname, a, b))
        used |= {"§%s.%s" % s for s in psecs}
        prompts = [k for k in pk if k.tag == "p" and "part-prompt" in k.cls]
        if len(prompts) != 1:
            rep.err("PRACTICE-C3", "%s: needs one p.part-prompt" % pname)
        carry = [k for k in pk if k.tag == "p" and "carry-on" in k.cls]
        if len(carry) > 1:
            rep.err("PRACTICE-C4", "%s: at most one p.carry-on" % pname)
        for c in carry:
            carried += 1
            earlier = re.findall(r"did not get \(([a-g])\)", c.text())
            if not c.text().strip().startswith("If you did not get (") or not earlier or any(e >= letter for e in earlier):
                rep.err("PRACTICE-C4", '%s: p.carry-on reads "If you did not get (x), use …" and names only earlier parts' % pname)
        boxes = [k for k in pk if "answer-check" in k.cls]
        if len(boxes) > 1:
            rep.err("PRACTICE-C3", "%s: at most one typed-answer box" % pname)
        for b in boxes:
            if not b.attrs.get("data-answer") or "hidden" not in b.attrs:
                rep.err("PRACTICE-C5", "%s: a typed box needs hidden and data-answer" % pname)
            elif b.attrs.get("data-form") not in (None, "polar", "cartesian"):
                rep.err("PRACTICE-A2", '%s: data-form is "polar" or "cartesian"' % pname)
        hints = [k for k in pk if k.tag == "details" and "hint" in k.cls]
        titles = [(find(k, lambda x: x.tag == "summary") or Node("x", {})).text().strip() for k in hints]
        if titles != ["Hint 1: the rule", "Hint 2: the set-up"]:
            rep.err("PRACTICE-C3", '%s: needs details.hint "Hint 1: the rule" then "Hint 2: the set-up", found %s' % (pname, titles))
        if any("open" in k.attrs for k in hints):
            rep.err("PRACTICE-C3", "%s: a hint is closed on load" % pname)
        answers = [k for k in pk if k.tag == "details" and "answers" in k.cls]
        if len(answers) != 1:
            rep.err("PRACTICE-C3", "%s: needs exactly one details.answers" % pname)
            continue
        ans = answers[0]
        if "open" in ans.attrs:
            rep.err("PRACTICE-C3", "%s: the answer is open on load" % pname)
        place = [pk.index(k) for k in prompts + carry + boxes + hints + [ans]]
        if place != sorted(place):
            rep.err("PRACTICE-C3", "%s: the order is prompt, carry-on, answer box, Hint 1, Hint 2, answer" % pname)
        if not find(ans, lambda x: x.tag == "p" and "final-answer" in x.cls):
            rep.err("PRACTICE-C3", "%s: the answer has no p.final-answer" % pname)
        worked = [k for k in ans.kids if isinstance(k, Node) and k.tag == "div" and "worked" in k.cls]
        steps = items(find(worked[0], lambda x: x.tag == "ol" and "method-list" in x.cls and x.parent is worked[0])) if worked else []
        if not steps:
            rep.err("PRACTICE-C3", "%s: the answer needs div.worked with a direct ol.method-list" % pname)
        elif not steps[-1].text().strip().startswith("Check:"):
            rep.err("PRACTICE-C3", '%s: the last worked step must start "Check:"' % pname)
        mis = find(ans, lambda x: x.tag == "p" and "misconception" in x.cls)
        if not mis or not mis.text().strip().startswith("Misconception targeted:") or len(mis.text().split()) < 6:
            rep.err("PRACTICE-C3", '%s: the answer needs p.misconception, "Misconception targeted: …", naming the slip' % pname)
    if parts and not carried:
        rep.err("PRACTICE-C4", "%s: no part builds on an earlier answer (p.carry-on); a case study is a chain" % name)
    if len(used) < 4:
        rep.err("PRACTICE-C1", "%s: the parts draw on %d sections; a case study needs at least 4" % (name, len(used)))
    if used != {"§%s.%s" % s for s in label_secs}:
        rep.err("PRACTICE-C1", "%s: the heading label must name exactly the sections of its parts, %s" % (name, ", ".join(sorted(used))))
    wu = [k for k in kids if k.tag == "div" and "what-used" in k.cls]
    if len(wu) != 1:
        rep.err("PRACTICE-C6", "%s: needs one div.what-used (What you used) after the parts" % name)
        return
    head = find(wu[0], lambda x: x.tag == "h4")
    rows = items(find(wu[0], lambda x: x.tag == "ul"))
    if not head or head.text().strip() != "What you used":
        rep.err("PRACTICE-C6", '%s: the What you used list needs an h4 "What you used"' % name)
    if len(rows) != len(parts) or any(not r.text().strip().startswith("(%s)" % letters[n]) for n, r in enumerate(rows)):
        rep.err("PRACTICE-C6", "%s: What you used has one row per part, each starting (a), (b), …" % name)
    named = set(re.findall(r"§\d+\.\d+", " ".join(r.text() for r in rows)))
    if named != used:
        rep.err("PRACTICE-C6", "%s: What you used names %s but the parts use %s" % (name, sorted(named), sorted(used)))


def part_link(hub, rel, no):
    """The hub link to one chapter's Lab or Practice page when it sits in a subject's part tab (index.html, ul.parts):
    <a href=... data-no="<chapter number>" data-title="<chapter title>" data-added=... data-note=...>. Returns its tag, or None."""
    link = re.search(r'<li [^>]*data-tab="[^"]*"[^>]*>(?:(?!</li>).)*?(<a [^>]*href="%s"[^>]*>)' % re.escape(rel), hub, re.S)
    if not link:
        return None
    tag = link.group(1)
    if no is None or 'data-no="%s"' % no not in tag or "data-title=" not in tag or not re.search(r'data-added="\d{4}-\d\d-\d\d"', tag):
        return None
    return tag


def check_topics(main, guide, rep):
    """PRACTICE-F7: the "Find a question by topic" block, between #how and #level-1. Its static list is the one place the
    page names the guide's sections, so it must match the guide's sec-* titles, in order; js/practice.js adds the links
    from the question labels (which PRACTICE-L4 checks)."""
    kids = [k for k in main.kids if isinstance(k, Node)]
    at = next((i for i, k in enumerate(kids) if k.tag == "nav" and "find-topic" in k.cls), None)
    if at is None:
        rep.err("PRACTICE-F7", 'missing nav.find-topic ("Find a question by topic") between #how and #level-1')
        return
    if [k.attrs.get("id") for k in kids[max(at - 1, 0):at + 2] if k is not kids[at]] != ["how", "level-1"]:
        rep.err("PRACTICE-F7", "nav.find-topic sits between #how and #level-1")
    fold = find(kids[at], lambda n: n.tag == "details")
    summary = find(fold, lambda n: n.tag == "summary") if fold else None
    if not summary or summary.text().strip() != "Find a question by topic" or "open" in fold.attrs:
        rep.err("PRACTICE-F7", 'nav.find-topic holds one closed details with the summary "Find a question by topic"')
    tree = Tree()
    tree.feed(guide)
    want = []
    for sec in all_nodes(tree.root, lambda n: n.tag == "section" and re.fullmatch(r"sec-\d+", n.attrs.get("id", ""))):
        h2 = find(sec, lambda n: n.tag == "h2")
        want.append("§" + " ".join(h2.text().split()) if h2 else sec.attrs["id"])
    listing = find(kids[at], lambda n: n.tag == "ul")
    rows = [" ".join(li.text().split()) for li in items(listing)]
    if rows != want:
        rep.err("PRACTICE-F7", "the topic list must name the guide's sections in order: missing %s, extra %s%s" % (
            [w for w in want if w not in rows], [r for r in rows if r not in want],
            "" if sorted(rows) != sorted(want) else " (wrong order)"))


def check_practice(path, rel, rep):
    """Practice pages (docs/PRACTICE-STANDARD.md): the guide's rail and frame, three level sections, and for every
    question a label, a try-first prompt, two hints, an answer with a worked list ending in a Check step, and a named
    misconception. Level 1 adds a typed-answer box, Level 3 a line naming the chapter ideas used."""
    html = open(path, encoding="utf-8").read()
    t = Tree()
    t.feed(html)
    root, page_dir = t.root, os.path.dirname(os.path.abspath(path))
    m = PRACTICE.fullmatch(rel)
    subject, num, slug = m.group(1), m.group(2), m.group(3)
    guide_name = "ch%s-%s.html" % (num, slug)
    guide_path = os.path.join(page_dir, guide_name)
    check_viz(root, html, rep)
    check_rules(rel, path, root, rep.add)
    for need in ('<html lang="en">', 'name="viewport"', 'name="description"', "<title>"):
        if need not in html:
            rep.err("TOOL", "head is missing %s" % need)
    for asset in ("../css/system.css", "../css/guide.css", "../js/progress.js", "../js/guide.js", "../js/answer-check.js",
                  "../js/practice.js", "../js/tooltip.js", "../js/nav.js"):
        if asset not in html:
            rep.err("PRACTICE-F3", "page does not load %s" % asset)
    if re.search(r'<script[^>]+src="https?://', html):
        rep.err("CORE-H8", "external scripts found")
    body = find(root, lambda n: n.tag == "body")
    key = body.attrs.get("data-key", "") if body else ""
    if not body or not re.search(r"\bs-[a-z]+-\d\b", body.attrs.get("class", "")):
        rep.err("CORE-H4", '<body> needs a subject class such as class="s-maths-1"')
    if not re.fullmatch(r"[a-z]+\d-ch%s-practice" % re.escape(num), key):
        rep.err("PRACTICE-F2", '<body data-key> must look like "maths1-ch4-practice", got "%s"' % key)
    if body and body.attrs.get("data-guide") != guide_name:
        rep.err("PRACTICE-F2", "<body data-guide> must name the guide, %s" % guide_name)
    guide = open(guide_path, encoding="utf-8").read() if os.path.exists(guide_path) else None
    if guide is None:
        rep.err("PRACTICE-F1", "practice page has no guide beside it (%s)" % guide_name)
    elif key and key != re.search(r'data-key="([^"]*)"', guide).group(1) + "-practice":
        rep.err("PRACTICE-F2", "data-key must be the guide's key plus -practice")
    main = find(root, lambda n: n.tag == "main")
    head = find(main, lambda n: n.tag == "header" and "sign" in n.cls)
    for part in ("h1", "code", "course"):
        if not head or not find(head, lambda n, p=part: n.tag == p or p in n.cls):
            rep.err("PRACTICE-F4", "sign header is missing its %s" % part)
    check_rail_groups(html, rel, rep, "PRACTICE-F3")
    if main and guide is not None:
        check_topics(main, guide, rep)
    toc = find(root, lambda n: n.tag == "nav" and "toc" in n.cls)
    switch = find(toc, lambda n: n.tag == "nav" and "chapter-switch" in n.cls) if toc else None
    if not switch:
        rep.err("PRACTICE-F3", "the rail needs the Guide | Lab | Practice switch")
    else:
        hrefs = [a.attrs.get("href") for a in all_nodes(switch, lambda n: n.tag == "a")]
        want = [guide_name] + ([guide_name.replace(".html", "-lab.html")] if os.path.exists(guide_path.replace(".html", "-lab.html")) else []) + [os.path.basename(path)]
        if hrefs != want:
            rep.err("PRACTICE-F3", "the Guide | Lab | Practice switch links %s, expected %s" % (hrefs, want))
        current = [a for a in all_nodes(switch, lambda n: n.tag == "a") if "aria-current" in a.attrs]
        if len(current) != 1 or current[0].attrs.get("href") != os.path.basename(path):
            rep.err("PRACTICE-F3", "the Practice link, and only that one, is aria-current in the switch")
    lists = [[a.attrs.get("href") for a in all_nodes(o, lambda n: n.tag == "a")] for o in all_nodes(toc, lambda n: n.tag == "ol")] if toc else []
    if len(lists) == 2 and lists[0] != lists[1]:
        rep.err("CORE-H9", "the mobile and desktop contents lists differ")
    ids = {x.attrs["id"] for x in all_nodes(main, lambda n: n.tag == "section" and n.attrs.get("id"))}
    for href in set(sum(lists, [])):
        if href.startswith("#") and href[1:] not in ids:
            rep.err("CORE-H9", "contents link %s has no target" % href)
    # --- levels and questions
    sections = {}
    for lv, title in LEVELS.items():
        sec = find(main, lambda n, i="level-%d" % lv: n.tag == "section" and n.attrs.get("id") == i)
        if not sec:
            rep.err("PRACTICE-F4", "missing section #level-%d (Level %d: %s)" % (lv, lv, title))
            continue
        sections[lv] = sec
        h2 = find(sec, lambda n: n.tag == "h2")
        if not h2 or h2.text().strip() != "Level %d: %s" % (lv, title):
            rep.err(LEVEL_RULE[lv], '#level-%d heading must read "Level %d: %s"' % (lv, lv, title))
        if "#level-%d" % lv not in sum(lists, []) and "#level-%d" % lv not in [h for l in lists for h in l]:
            rep.warn("PRACTICE-F4", "#level-%d is not in the contents" % lv)
    guide_ids = set(re.findall(r'<section[^>]*\bid="(sec-\d+)"', guide or ""))
    total, seen = 0, set()
    for lv, sec in sections.items():
        kids = [k for k in sec.kids if isinstance(k, Node)]
        heads = [i for i, k in enumerate(kids) if k.tag == "h3" and "data-p" in k.attrs]
        if len(heads) != len([k for k in kids if k.tag == "h3"]):
            rep.err("PRACTICE-Q1", "Level %d has an h3 without data-p (every h3 is a question)" % lv)
        lo, hi = LEVEL_RANGE[lv]
        if not lo <= len(heads) <= hi:
            rep.warn("PRACTICE-L6", "Level %d has %d questions; the standard asks for %d to %d" % (lv, len(heads), lo, hi))
        if lv == 2 and sum(1 for i in heads if kids[i].attrs.get("data-type") == "proof") < 2:
            rep.warn("PRACTICE-L6", 'Level 2 needs at least 2 proofs (mark each question data-type="proof")')
        for n, i in enumerate(heads, 1):
            h = kids[i]
            qid = h.attrs.get("id", "")
            name = "L%d.%d" % (lv, n)
            end = heads[n] if n < len(heads) else len(kids)
            block = kids[i + 1:end]
            total += 1
            if not qid.startswith("p-") or h.attrs.get("data-p") != qid:
                rep.err("PRACTICE-Q1", '%s: the h3 needs id="p-…" and the same data-p (saved ticks live under it)' % name)
            if qid in seen:
                rep.err("PRACTICE-Q1", "%s: duplicate question id %s" % (name, qid))
            seen.add(qid)
            lab = QUESTION_LABEL.match(h.text().strip())
            if not lab or (int(lab.group(1)), int(lab.group(2))) != (lv, n):
                rep.err("PRACTICE-L4", '%s: the heading must start "%s · §x.y" (a level, a number, the sections used)' % (name, name))
                secs = []
            else:
                secs = re.findall(r"§(\d+)\.(\d+)", lab.group(3))
                for a, b in secs:
                    if guide is not None and "sec-%s%s" % (a, b) not in guide_ids:
                        rep.err("PRACTICE-L4", "%s: §%s.%s is not a section of the guide" % (name, a, b))
                if lv == 3 and len(set(secs)) < 4:
                    rep.err("PRACTICE-L4", "%s: a Level 3 case study draws on at least four sections; its label names %d" % (name, len(set(secs))))
            if h.attrs.get("data-type") not in (None, "proof"):
                rep.err("PRACTICE-L2", '%s: data-type is only "proof"' % name)
            tries = [k for k in block if k.tag == "p" and "try-first" in k.cls]
            if len(tries) != 1 or not tries[0].text().strip().startswith("Try first"):
                rep.err("PRACTICE-Q2", '%s: needs one p.try-first starting "Try first"' % name)
            if lv == 3:
                check_case(name, qid, set(secs), block, guide_ids, rep)
                continue
            boxes = [k for k in block if "answer-check" in k.cls]
            if lv == 1:
                if len(boxes) != 1 or not boxes[0].attrs.get("data-answer") or "hidden" not in boxes[0].attrs:
                    rep.err("PRACTICE-Q3", "%s: a Level 1 question needs one hidden div.answer-check with data-answer" % name)
                elif boxes[0].attrs.get("data-form") not in (None, "polar", "cartesian"):
                    rep.err("PRACTICE-A2", '%s: data-form is "polar" or "cartesian"' % name)
            elif boxes:
                rep.err("PRACTICE-Q3", "%s: only Level 1 questions have a typed-answer box" % name)
            hints = [k for k in block if k.tag == "details" and "hint" in k.cls]
            titles = [(find(k, lambda x: x.tag == "summary") or Node("x", {})).text().strip() for k in hints]
            if titles != ["Hint 1: the rule", "Hint 2: the set-up"]:
                rep.err("PRACTICE-Q4", '%s: needs details.hint "Hint 1: the rule" then "Hint 2: the set-up", found %s' % (name, titles))
            if any("open" in k.attrs for k in hints):
                rep.err("PRACTICE-Q4", "%s: a hint is closed on load" % name)
            answers = [k for k in block if k.tag == "details" and "answers" in k.cls]
            if len(answers) != 1:
                rep.err("PRACTICE-Q5", "%s: needs exactly one details.answers" % name)
                continue
            ans = answers[0]
            if "open" in ans.attrs:
                rep.err("PRACTICE-Q5", "%s: the answer is open on load" % name)
            place = [block.index(k) for k in tries + boxes + hints + [ans]]
            if place != sorted(place):
                rep.err("PRACTICE-Q4", "%s: the order is prompt, answer box, Hint 1, Hint 2, answer" % name)
            if not find(ans, lambda x: x.tag == "p" and "final-answer" in x.cls):
                rep.err("PRACTICE-Q5", "%s: the answer has no p.final-answer" % name)
            worked = [k for k in ans.kids if isinstance(k, Node) and k.tag == "div" and "worked" in k.cls]
            steps = items(find(worked[0], lambda x: x.tag == "ol" and "method-list" in x.cls and x.parent is worked[0])) if worked else []
            if not steps:
                rep.err("PRACTICE-Q5", "%s: the answer needs div.worked with a direct ol.method-list" % name)
            elif not steps[-1].text().strip().startswith("Check:"):
                rep.err("PRACTICE-Q5", '%s: the last worked step must start "Check:"' % name)
            mis = find(ans, lambda x: x.tag == "p" and "misconception" in x.cls)
            if not mis or not mis.text().strip().startswith("Misconception targeted:") or len(mis.text().split()) < 6:
                rep.err("PRACTICE-Q6", '%s: the answer needs p.misconception, "Misconception targeted: …", naming the slip' % name)
            if find(ans, lambda x: x.tag == "p" and "ideas-used" in x.cls):
                rep.err("PRACTICE-C6", "%s: only a Level 3 case study names its ideas, in its What you used list" % name)
    if total == 0:
        rep.err("TOOL", "no questions (h3 with data-p) found")
    check_files(root, html, path, page_dir, rep, "PRACTICE-F4")
    if not find(main, lambda n: "source-note" in n.cls):
        rep.err("CORE-H10", "missing the source note (Sources and licence)")
    # --- hub: a link in the subject's Practice tab (index.html, ul.parts), carrying the chapter's number and title, the
    # day it went online, and the key and question count for the "Practice: N of M worked" badge
    hub = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
    guide_key = key[: -len("-practice")]
    chap = re.search(r'<li class="chapter" data-key="%s"[^>]*data-no="([^"]*)"[^>]*>(?:(?!</li>).)*?href="[^"]*%s"' % (re.escape(guide_key), re.escape(guide_name)), hub, re.S)
    if not chap:
        rep.err("PRACTICE-F5", "index.html has no chapter row with data-key=%s, data-no and a link to %s" % (guide_key, guide_name))
    link = re.search(r'<a [^>]*href="%s"[^>]*>' % re.escape(rel), hub)
    if not link:
        rep.err("PRACTICE-F5", "index.html does not link to %s from the subject's Practice tab" % rel)
    else:
        tag = link.group(0)
        if not part_link(hub, rel, chap and chap.group(1)):
            rep.err("PRACTICE-F5", 'the hub link to %s must sit in the subject\'s Practice tab with data-no="%s" (its chapter), data-title and data-added' % (rel, chap and chap.group(1)))
        if 'data-key="%s"' % key not in tag:
            rep.err("PRACTICE-F5", 'the hub link to %s needs data-key="%s" (the progress badge reads it)' % (rel, key))
        dt = re.search(r'data-total="(\d+)"', tag)
        if not dt or int(dt.group(1)) != total:
            rep.err("PRACTICE-F5", "the hub link to %s needs data-total=\"%d\" (the number of questions), got %s" % (rel, total, dt.group(1) if dt else None))
    for page in (guide_path, guide_path.replace(".html", "-lab.html")):
        if os.path.exists(page) and 'href="%s"' % os.path.basename(path) not in open(page, encoding="utf-8").read():
            rep.err("PRACTICE-F3", "%s does not link to this practice page" % os.path.basename(page))
    check_smoke(path, rep)
    return rep


# --- rollout step 2 rules (#153) ----------------------------------------------------------------------------------
# Where a rule needs judgement the check takes the narrower reading; each limit is noted in the rule's Check cell.
BLOCKS = {"article", "aside", "br", "details", "div", "figcaption", "figure", "h1", "h2", "h3", "h4", "header", "li",
          "ol", "p", "pre", "section", "summary", "table", "td", "th", "tr", "ul"}
# "clearly defined" and "not obviously" say how or hedge; neither skips a step
FILLER = re.compile(r"(?<!\bnot )\b(trivially|obviously|clearly(?!\s+\w+ed\b)|easy to see|it follows that)\b", re.I)
# SRC-N2: what the notes-profile source note has to say (an appendix calls itself a reference sheet)
NOTE_PARTS = (
    ("personal study guide", r"personal (study|reference)"),
    ("based on the lecture notes", r"\bbased on\b.*?(notes|slide|lecture|deck|\.pdf|course)"),
    ("your own words", r"own words"),
    ("no lecture pages or figures reproduced", r"\bno\b[^.]*\b(pages|figures|slides)\b[^.]*\breproduced|(pages|figures|tables) are not reproduced"),
    ("not an official FAU publication", r"not an official FAU publication"),
    ("check course details against the current notes", r"\bcheck\b[^.]*\bagainst\b[^.]*\b(notes|slides|materials?)"),
)


def visible(node, skip=lambda n: False):
    """The words a reader sees in node: no scripts, drawings, [hidden] elements or whatever skip() names."""
    def raw(node):
        out = []
        for k in node.kids:
            if isinstance(k, str):
                out.append(k)
            elif k.tag not in ("script", "style", "svg") and "hidden" not in k.attrs and not skip(k):
                out.append(" %s " % raw(k) if k.tag in BLOCKS or "frac" in node.cls else raw(k))
        return "".join(out)
    return " ".join(raw(node).split())


def words(text):
    return [w for w in text.split() if re.search(r"[^\W_]", w)]


def sentences(text):
    """Sentences of a paragraph; a bare "§1.4" or a whole "(Slides 3 and 4.)" is a citation, not a sentence."""
    out = []
    for part in re.split(r"""(?<=[.!?])["”’)\]]*\s+""", text.strip()):
        if out and re.search(r"\b(e\.g|i\.e|vs|cf)\.$", out[-1]):
            out[-1] += " " + part
        elif part:
            out.append(part)
    return [x for x in out if re.search(r"[^\W\d_]", x) and not re.fullmatch(r"\([^()]*\)\.?", x)]


def where(node):
    while node is not None and not (node.tag == "section" and node.attrs.get("id")):
        node = node.parent
    return "#" + node.attrs["id"] if node else "page"


def elements(node):
    return [k for k in node.kids if isinstance(k, Node)]


def has_class(node, tag, cls):
    return node.tag == tag and cls in node.cls


def inside(node, tag, top):
    """Is node inside a <tag> that is itself inside top?"""
    node = node.parent
    while node is not None and node is not top:
        if node.tag == tag:
            return True
        node = node.parent
    return False


def steps(worked):
    """The numbered steps of a worked example: the li of its lists, not those of a folded answer."""
    return [li for ol in all_nodes(worked, lambda n: n.tag == "ol") if not inside(ol, "details", worked) for li in items(ol)]


def step_text(node):
    """A step without folded answers, limits, exponents and code, where "=" is not a move."""
    return visible(node, lambda n: n.tag in ("details", "sub", "sup", "code", "pre"))


def is_trap(node):
    return has_class(node, "p", "method") and visible(node).startswith(("Trap:", "Sign check:", "Memory hook:", "Near miss:"))


def lab_counts(path):
    """{experiment id: fixed challenges}, read by running the lab's own scripts (tools/lab-load.cjs)."""
    run = subprocess.run(["node", os.path.join(ROOT, "tools", "lab-load.cjs"), os.path.abspath(path)], capture_output=True, text=True)
    if run.returncode:
        raise SystemExit("%s: LAB-C8 could not read the challenges: %s" % (path, run.stderr.strip()[-800:]))
    return json.loads(run.stdout)


def open_sources():
    """(approved IDs, IDs and book names that are not to be used), from the tables of docs/OPEN-SOURCES.md."""
    approved, banned, heading = set(), set(), ""
    with open(os.path.join(ROOT, "docs", "OPEN-SOURCES.md"), encoding="utf-8") as doc:
        for line in doc:
            if line.startswith("## "):
                heading = line[3:].strip()
                continue
            cell = line.split("|")[1].strip() if line.startswith("|") else ""
            if heading == "Use these" and re.fullmatch(r"[A-Z0-9, ]+", cell):
                approved |= set(cell.split(", "))
            elif heading == "Check before use" and re.fullmatch(r"[A-Z0-9]+", cell) and cell != "ID":
                banned.add(cell)
            elif heading == "Do not adapt" and re.match(r"[A-Z]\w+, \*", cell):
                banned.add(cell.split(",")[0])
    return approved - {"ID"}, banned


def source_rules(rel, root, main, add):
    body = find(root, lambda n: n.tag == "body")
    subject = rel.split("/")[0]
    by_path = "open" if subject == "maths" else "notes"
    attrs = body.attrs if body else {}
    named = attrs.get("data-source", "notes" if subject == "apdr" else None)
    if named not in ("notes", "open"):
        allowed = '"notes" or "open"' if subject == "apdr" else '"%s"' % by_path
        add("SRC-B2", '<body> needs data-source=%s' % allowed)
    elif subject != "apdr" and named != by_path:
        add("SRC-B2", 'data-source="%s" but a page under %s/ is "%s"' % (named, subject, by_path))
    profile = named if named in ("notes", "open") else by_path
    if profile == "open":
        register = sources.load_register()
        _, _, rows = sources.check_paths(register["entries"], [rel], register["enforce"])
        if not rows or rows[0][1] != "licensed":
            add("SRC-B2", 'an open page needs a "licensed" entry in docs/SOURCES.json'
                + (' (found "%s")' % rows[0][1] if rows else ""))
    note = find(main, lambda n: "source-note" in n.cls)
    text = visible(note) if note else ""
    if profile == "notes":
        missing = [label for label, pattern in NOTE_PARTS if not re.search(pattern, text, re.I)]
        if missing:
            add("SRC-N2", "the source note does not say: %s" % "; ".join(missing))
        return profile
    head = find(note, lambda n: n.tag == "strong") if note else None
    if not head or not head.text().strip().startswith("Sources and licence") or "Changes:" not in text:
        add("OS-1", 'needs a p.source-note headed "Sources and licence" with a "Changes:" line')
    approved, banned = open_sources()
    mentioned = {i for i in approved | banned if re.search(r"\b%s\b" % i, text)}
    meta = find(root, lambda n: n.tag == "meta" and n.attrs.get("name") == "sources")
    listed = set(re.findall(r"[^,\s]+", meta.attrs.get("content", ""))) if meta else set()
    if not meta:
        add("OS-2", 'the head needs <meta name="sources" content="…"> with the IDs of the credit note')
    elif listed - approved - banned:
        add("OS-2", "meta sources names IDs that docs/OPEN-SOURCES.md does not list: %s" % ", ".join(sorted(listed - approved - banned)))
    elif listed != mentioned:
        add("OS-2", "meta sources names %s but the credit note names %s" % (", ".join(sorted(listed)), ", ".join(sorted(mentioned)) or "no ID"))
    if (listed | mentioned) & banned:
        add("OS-3", "uses a source that is not to be used: %s" % ", ".join(sorted((listed | mentioned) & banned)))
    if find(main, lambda n: n.attrs.get("id") == "slips"):
        add("OS-6", "an open page has no #slips block")
    for phrase in re.findall(r"lecture (?:notes|slides)", visible(main), re.I):
        add("OS-6", 'an open page does not rest on the "%s"' % phrase)
    return profile


def card_rules(main, add):
    for card in all_nodes(main, lambda n: has_class(n, "div", "eq")):
        first = next(iter(elements(card)), None)
        title = first.text().strip() if first and first.tag == "strong" else ""
        if not title:
            add("CORE-A1", "%s: a card has no bold title naming its rule" % where(card))
        formulas = all_nodes(card, lambda n: "formula" in n.cls)
        label = "%s: card %r" % (where(card), title or "(untitled)")
        if len(formulas) >= 2 and not all(f.attrs.get("data-n") and f.attrs.get("data-name") for f in formulas):
            add("CORE-A2", "%s has %d formulas; give each one data-n and data-name" % (label, len(formulas)))
        if len(formulas) > 4:
            add("CORE-A2", "%s holds %d formulas, at most 4" % (label, len(formulas)))


CHAIN_END = re.compile(r"[,;:.]\s|\s(?:and|or|so|but|then)\s|[⇒⇔]")


def text_rules(main, add):
    for worked in all_nodes(main, lambda n: has_class(n, "div", "worked")):
        for n, li in enumerate(steps(worked), 1):
            # one chain at a time: "a = 1, b = 2 and c = 3" states three facts, not three moves
            moves = max(part.count("=") for part in CHAIN_END.split(step_text(li)))
            if moves > 3:
                add("CORE-A7", "%s: worked step %d has a chain of %d \"=\", at most 3; split it" % (where(li), n, moves))

    def walk(node):
        for k in node.kids:
            if isinstance(k, str):
                for word in FILLER.findall(k):
                    add("CORE-A13", '%s: filler "%s"' % (where(node), word))
            elif k.tag not in ("script", "style", "svg", "code", "pre"):
                walk(k)
    walk(main)


def proof_rules(main, topics, add):
    """CORE-A9: folded proofs are closed and named; a list headed Derivation with more than 3 steps is folded."""
    for fold in all_nodes(main, lambda n: "why-works" in n.cls):
        summary = find(fold, lambda n: n.tag == "summary")
        if fold.tag != "details" or "open" in fold.attrs or not summary or not summary.text().strip().startswith("Why it works (optional)"):
            add("CORE-A9", '%s: .why-works is a closed details whose summary starts "Why it works (optional)"' % where(fold))
    for sec in topics:
        lists, under = [], False
        for k in elements(sec):
            if k.tag == "h3":
                under = k.text().strip().startswith("Derivation")
            elif under and k.tag == "ol":
                lists.append(len(items(k)))
        for worked in all_nodes(sec, lambda n: has_class(n, "div", "worked")):
            title = find(worked, lambda n: "worked-title" in n.cls)
            if title and title.text().strip().startswith("Derivation") and not inside(worked, "details", sec):
                lists.append(len(steps(worked)))
        for length in lists:
            if length > 3:
                add("CORE-A9", "#%s: a derivation of %d steps is not in a closed details.why-works" % (sec.attrs["id"], length))


def plain_words(main, add):
    for p in all_nodes(main, lambda n: has_class(n, "p", "plain")):
        text = visible(p, lambda n: n.tag == "strong" and n.text().strip().lower().startswith("in plain words"))
        found, total, problems = sentences(text), len(words(text)), []
        if not 2 <= len(found) <= 4:
            problems.append("%d sentences (2 to 4)" % len(found))
        longest = max((len(words(x)) for x in found), default=0)
        if longest > 20:
            problems.append("a sentence of %d words (at most 20)" % longest)
        if not 25 <= total <= 80:
            problems.append("%d words (25 to 80)" % total)
        if find(p, lambda n: n.tag == "var"):
            problems.append("holds <var>")
        if problems:
            add("CORE-A6", "%s: p.plain has %s" % (where(p), ", ".join(problems)))


def topic_rules(sec, sec_ids, add):
    """The rules of one topic section of a guide."""
    name, kids = "#" + sec.attrs["id"], elements(sec)

    def first(pred):
        return next((i for i, k in enumerate(kids) if pred(k)), None)

    # GUIDE-T2: h2, p.why, p.plain, then cards, worked example, traps (recall last is GUIDE-T12)
    why, plain = first(lambda k: has_class(k, "p", "why")), first(lambda k: has_class(k, "p", "plain"))
    card, worked = first(lambda k: has_class(k, "div", "eq")), first(lambda k: has_class(k, "div", "worked"))
    trap, problems = first(is_trap), []
    if why is None:
        problems.append("no p.why")
    elif len(sentences(visible(kids[why]))) > 2:
        problems.append("p.why has %d sentences (1 or 2)" % len(sentences(visible(kids[why]))))
    if plain is None:
        problems.append("no p.plain")
    else:
        if why is not None and why > plain:
            problems.append("p.why comes after p.plain")
        if any(is_trap(k) or {"eq", "worked", "recall", "figs", "tw"} & set(k.cls)
               or k.tag == "p" and "why" not in k.cls and find(k, lambda n: n.tag == "var") for k in kids[:plain]):
            problems.append("cards, examples or symbols come before p.plain")
    if card is not None and worked is not None and worked < card:
        problems.append("the worked example comes before the first card")
    if worked is not None and trap is not None and trap < worked and not any(k.tag == "h3" for k in kids):
        problems.append("a trap comes before the worked example")
    if problems:
        add("GUIDE-T2", "%s: %s" % (name, "; ".join(problems)))

    examples = [w for w in all_nodes(sec, lambda n: has_class(n, "div", "worked")) if not inside(w, "details", sec)]
    full = [w for w in examples if "faded" not in w.cls]
    cards = all_nodes(sec, lambda n: has_class(n, "div", "eq"))

    # GUIDE-T6: "calculations" means a worked step that evaluates something ("=" with arithmetic on numbers, a fraction,
    # root, sum or integral) or a card formula with "=" and one of those four
    def maths(node):
        return find(node, lambda n: {"frac", "sqrt", "op"} & set(n.cls))

    def evaluates(li):
        text = step_text(li)
        return "=" in text and (re.search(r"\d\)?\s*[+−×·÷]\s*\(?−?\d", text) or maths(li))
    computes = (any(evaluates(li) for w in full for li in steps(w))
                or any("=" in step_text(f) and maths(f) for c in cards for f in all_nodes(c, lambda n: "formula" in n.cls)))
    # "Check:", or a named check such as "Check by multiplying:"
    if computes and not any(steps(w) and re.match(r"Check\b[^.:]{0,40}:", step_text(steps(w)[-1])) for w in full):
        add("GUIDE-T6", '%s: has calculations but no worked example with numbered steps ending "Check:"' % name)

    methods = [visible(p) for p in all_nodes(sec, lambda n: has_class(n, "p", "method"))]
    if not any(m.startswith(("Trap:", "Sign check:", "Memory hook:")) for m in methods):
        add("GUIDE-T7", "%s: no p.method starting Trap:, Sign check: or Memory hook:" % name)
    if not any(m.startswith("Near miss:") for m in methods):
        add("GUIDE-T7", "%s: no Near miss:" % name)

    for c in cards:
        note = find(c, lambda n: "eq-note" in n.cls)
        said = visible(note) if note else ""
        if not note or find(note, lambda n: "say" in n.cls) and not (said.startswith("Read it as:") and "In words:" in said):
            add("GUIDE-T11", '%s: card %r needs a note starting "Read it as: …" and then "In words: …"'
                % (name, elements(c)[0].text().strip() if elements(c) else ""))

    # CORE-A4: only a note's "§N.M" that names a later section of this page
    h2 = find(sec, lambda n: n.tag == "h2")
    number = re.match(r"\s*(\d+)\.(\d+)", h2.text()) if h2 else None
    for note in all_nodes(sec, lambda n: "eq-note" in n.cls) if number else []:
        text = visible(note)
        ahead = ["§%s.%s" % (a, b) for a, b in re.findall(r"§\s*(\d+)\.(\d+)", text)
                 if (int(a), int(b)) > (int(number.group(1)), int(number.group(2))) and "sec-%s%s" % (a, b) in sec_ids]
        if ahead and "taken on trust" not in text.lower():
            add("CORE-A4", '%s: a card note points ahead to %s without "Taken on trust here, proved in §N"' % (name, ", ".join(ahead)))

    # CORE-A8
    for w in examples:
        lis = steps(w)
        if not lis:
            continue
        if "faded" in w.cls:
            def yours(li):
                return step_text(li).startswith("Your turn:") and find(li, lambda n: n.tag == "details")
            if not yours(lis[-1]) or len(lis) > 1 and step_text(lis[-2]).startswith("Your turn:") and not yours(lis[-2]):
                add("CORE-A8", '%s: a faded example ends with 1 or 2 "Your turn:" steps, each with its answer folded' % name)
            continue
        after = elements(w.parent)
        following = next((k for k in after[after.index(w) + 1:] if "worked" in k.cls), None)
        if not following or "faded" not in following.cls:
            title = find(w, lambda n: "worked-title" in n.cls)
            add("CORE-A8", "%s: no div.worked.faded after %r" % (name, title.text().strip() if title else "a worked example"))

    # CORE-A10: cards since the last worked example or recall check, then words
    run = 0
    for n in all_nodes(sec, lambda n: True):
        if n.tag == "div" and {"worked", "recall"} & set(n.cls):
            run = 0
        elif has_class(n, "div", "eq"):
            run += 1
            if run == 4:
                add("CORE-A10", "%s: more than 3 cards without a worked example or recall check between them" % name)

    def count(nodes):
        # formulas, code listings, hints and hidden answers are not counted
        def skip(n):
            return n.tag == "pre" or "formula" in n.cls or n.tag == "details" and bool({"answers", "hint"} & set(n.cls))
        return sum(len(words(visible(k, skip))) for k in nodes if not skip(k))

    total = count(kids)
    if total > 900:
        parts = [[]]
        for k in kids:
            if k.tag == "h3":
                parts.append([])
            parts[-1].append(k)
        recalled = all(any("recall" in k.cls or find(k, lambda n: "recall" in n.cls) for k in part) for part in parts[1:])
        if len(parts) < 2 or not recalled or any(count(part) > 900 for part in parts):
            add("CORE-A10", "%s: %d words; over 900 needs h3 subtopics of at most 900, each with its own recall check" % (name, total))

    for recall in (k for k in kids if "recall" in k.cls):
        questions = items(find(recall, lambda n: n.tag == "ol"))
        if not any(visible(q).startswith(("Which rule", "Which method")) for q in questions):
            add("CORE-A11", '%s: no recall question starts "Which rule" or "Which method"' % name)


def guide_rules(main, add):
    topics = all_nodes(main, lambda n: n.tag == "section" and n.attrs.get("id", "").startswith("sec-"))
    by_id = {s.attrs.get("id"): s for s in all_nodes(main, lambda n: n.tag == "section")}
    plain_words(main, add)
    proof_rules(main, topics, add)
    for sec in topics:
        topic_rules(sec, set(by_id), add)

    # CORE-A3: words from the title to the first topic section; a closed fold shows only its summary
    def folded(n):
        return (n.parent.tag == "details" and "open" not in n.parent.attrs and n.tag != "summary"
                or has_class(n, "span", "code"))
    before = 0
    for k in elements(main):
        if k in topics or find(k, lambda n: n in topics):
            break
        before += len(words(visible(k, folded)))
    if topics and before > 150:
        add("CORE-A3", "%d visible words before the first topic section, at most 150" % before)

    # CORE-A12
    path = find(main, lambda n: has_class(n, "p", "path20"))
    if not path:
        add("CORE-A12", "no p.path20 after the standfirst")
    else:
        around = elements(path.parent)
        at, problems = around.index(path), []
        links = [a.attrs.get("href", "") for a in all_nodes(path, lambda n: n.tag == "a")]
        minutes = [int(m) for m in re.findall(r"\((\d+) min\)", visible(path))]
        if at == 0 or "standfirst" not in around[at - 1].cls:
            problems.append("is not right after the standfirst")
        if len(links) > 6:
            problems.append("has %d links, at most 6" % len(links))
        if any(not h.startswith("#") or h[1:] not in by_id for h in links):
            problems.append("links something that is not a section id")
        if len(minutes) != len(links):
            problems.append("does not give minutes for every link")
        if sum(minutes) > 20:
            problems.append("adds up to %d minutes, at most 20" % sum(minutes))
        if problems:
            add("CORE-A12", "p.path20 %s" % "; ".join(problems))

    explain = by_id.get("explain")
    if explain:
        for n, q in enumerate(items(find(explain, lambda n: n.tag == "ol")), 1):
            if not visible(q).startswith(("Why", "When")):
                add("GUIDE-P9", '#explain: question %d does not start "Why" or "When"' % n)
        for n, answer in enumerate(answers_of(explain) or [], 1):
            length = len(sentences(visible(answer)))
            if not 2 <= length <= 3:
                add("GUIDE-P9", "#explain: model answer %d has %d sentence(s), 2 or 3" % (n, length))

    checklist = by_id.get("checklist")
    if checklist:
        checks = all_nodes(checklist, lambda n: has_class(n, "li", "check"))
        if not 10 <= len(checks) <= 20:
            add("GUIDE-P10", "#checklist: %d items, 10 to 20" % len(checks))

        def key(li):
            box = find(li, lambda n: n.tag == "input")
            return box.attrs.get("data-k", "") if box else ""
        kinds = {"derivations": lambda li: key(li) in ("derive", "derivations") or re.search(r"\bderivations?\b|derive it cold", visible(li), re.I),
                 "exam problems": lambda li: key(li) == "exam" or re.search(r"exam-style|exam problems?|multi-part problems?|[(,;] ?exam \d", visible(li), re.I)}
        for li in checks:
            # "(3, 18, 29)", "(practice 14)", "(7; exam 1)"
            if not re.search(r"\((?:practice |problems? |exam )?\d[^()]*\)", visible(li), re.I) and not any(kind(li) for kind in kinds.values()):
                add("GUIDE-P10", "#checklist: item %r names no practice problem" % (key(li) or visible(li)[:40]))
        for label, kind in kinds.items():
            if not any(kind(li) for li in checks):
                add("GUIDE-P10", "#checklist: no item for the %s" % label)


def lab_rules(path, root, add):
    experiments = all_nodes(root, lambda n: has_class(n, "section", "experiment"))
    if not 4 <= len(experiments) <= 7:
        add("LAB-E1", "%d experiments, 4 to 7" % len(experiments))
    guide = os.path.basename(path).replace("-lab.html", ".html")
    for x in experiments:
        intro = next((k for k in elements(x) if k.tag == "p"), None)
        if (not intro or not visible(intro).startswith("You need: §")
                or not find(intro, lambda n: n.tag == "a" and n.attrs.get("href", "").startswith(guide + "#sec-"))):
            add("LAB-E4", '#%s: the intro does not start "You need: §…" with links to the guide sections' % x.attrs.get("id"))
    for experiment, count in lab_counts(path).items():
        if count != 4:
            add("LAB-C8", "#exp-%s: %d fixed challenges, exactly 4" % (experiment, count))


def check_rules(rel, path, root, add):
    """The step 2 rules of one study page, each given to the page types whose standards hold it (docs/STANDARD-INDEX.md).
    add(rule, message) records a violation; CORE-V1 and V3 are in check_viz."""
    main = find(root, lambda n: n.tag == "main") or root
    profile = source_rules(rel, root, main, add)
    card_rules(main, add)
    text_rules(main, add)
    if rel.endswith("-lab.html"):
        lab_rules(path, root, add)
    elif APPENDIX.fullmatch(rel):
        plain_words(main, add)
        proof_rules(main, [], add)
    elif not PRACTICE.fullmatch(rel):
        guide_rules(main, add)
    return profile


def load_baseline():
    if not os.path.exists(BASELINE):
        return {}
    with open(BASELINE, encoding="utf-8") as file:
        return json.load(file)


def shrink_baseline(paths):
    """Lower the baseline to what the pages hold now. It only lowers or removes counts: never raises, never adds."""
    baseline = load_baseline()
    if not paths:  # entries for pages that no longer exist
        for page in [page for page in baseline if not os.path.exists(os.path.join(ROOT, page))]:
            del baseline[page]
            print("removed %s: the page is gone" % page)
    wanted = [os.path.abspath(p) for p in paths] or [os.path.join(ROOT, page) for page in baseline]
    guides = {p[: -len("-lab.html")] + ".html" if p.endswith("-lab.html") else p for p in wanted}
    for guide in sorted(guides):
        rep = check(guide)
        for page in rep.pages:
            counts = baseline.get(page, {})
            for rule in sorted(counts, key=rule_order):
                now = len(rep.found.get(page, {}).get(rule, []))
                if now < counts[rule]:
                    print("lowered %s %s: %d to %d" % (page, rule, counts[rule], now))
                    counts[rule] = now
                if not counts[rule]:
                    del counts[rule]
            if not counts:
                baseline.pop(page, None)
    with open(BASELINE, "w", encoding="utf-8") as file:
        json.dump(baseline, file, indent=2, sort_keys=True)
        file.write("\n")


def is_study_page(rel):
    return bool(APPENDIX.fullmatch(rel)
                or re.fullmatch(r"[a-z]+/ch\d+[a-z]?-[a-z0-9-]+(?:-lab)?\.html", rel))


def font_supports(codepoint):
    with open(FONT_CMAP, encoding="ascii") as cmap:
        for line in cmap:
            line = line.strip()
            if not line or line.startswith("#"):
                continue
            bounds = line.split("-")
            start = int(bounds[0], 16)
            end = int(bounds[-1], 16)
            if start <= codepoint <= end:
                return True
    return False


def text_mode_tex(source):
    """Remove math spans and ensuremath arguments before checking text-font glyph coverage."""
    source = re.sub(r"\\\[.*?\\\]", "", source, flags=re.S)
    source = re.sub(r"\\\(.*?\\\)", "", source, flags=re.S)
    source = re.sub(r"(?<!\\)\$\$?.*?(?<!\\)\$\$?", "", source, flags=re.S)
    while True:
        match = re.search(r"\\ensuremath\s*\{", source)
        if not match:
            break
        start = match.end() - 1
        depth, end = 0, start
        for end in range(start, len(source)):
            if source[end] == "{": depth += 1
            elif source[end] == "}":
                depth -= 1
                if depth == 0:
                    end += 1
                    break
        source = source[:match.start()] + (source[end:] if depth == 0 else "")
    return source


def refresh_font_cmap():
    fonts = []
    for name in ("NewCM10-Book.otf", "NewCMMath-Book.otf"):
        font = subprocess.check_output(["kpsewhich", name], text=True).strip()
        if not font:
            raise RuntimeError("kpsewhich could not find " + name)
        fonts.append((name, subprocess.check_output(["otfinfo", "-u", font], text=True)))
    codepoints = set()
    for _, listing in fonts:
        for line in listing.splitlines():
            match = re.match(r"(?:uni|u)([0-9A-Fa-f]{4,6})\b", line)
            if match:
                codepoints.add(int(match.group(1), 16))
    if not codepoints:
        raise RuntimeError("otfinfo returned no Unicode character map entries")
    ranges = []
    for cp in sorted(codepoints):
        if not ranges or cp > ranges[-1][1] + 1:
            ranges.append([cp, cp])
        else:
            ranges[-1][1] = cp
    with open(FONT_CMAP, "w", encoding="ascii") as out:
        out.write("# Generated from NewCM10-Book.otf and NewCMMath-Book.otf with otfinfo -u.\n")
        out.write("# Regenerate: python3 -I tools/check-guide.py --refresh-font-cmap\n")
        for start, end in ranges:
            out.write("%04X%s\n" % (start, "-%04X" % end if end != start else ""))
    print("Wrote %d Unicode characters in %d ranges to tools/newcm-pdf-cmap.txt" % (len(codepoints), len(ranges)))


def check_rail_groups(html, name, rep, rule, lab=None):
    """The rail of a chapter guide or lab (DESIGN.md): group headings for nav.js to fold, the phone contents list,
    and the Guide | Lab switch whenever the chapter has a lab."""
    if 'class="toc-group"' not in html:
        rep.err(rule, '%s: the rail has no <li class="toc-group" aria-hidden="true"> headings, so it does not fold like the other chapters' % name)
    if 'class="mobile-toc"' not in html:
        rep.err(rule, '%s: the rail has no <details class="mobile-toc"> contents list for phones' % name)
    if lab and 'class="chapter-switch"' not in html:
        rep.err(rule, '%s: the rail has no Guide | Lab switch, so the lab cannot be reached from it' % name)


def check_lab(path, key, rep):
    """Labs (docs/LAB-STANDARD.md): same key as the guide, the shared engine, one section per experiment."""
    html = open(path, encoding="utf-8").read()
    t = Tree()
    t.feed(html)
    body = find(t.root, lambda n: n.tag == "body")
    name = os.path.relpath(path, ROOT)
    check_icons(html, name, rep)
    rep.pages.append(name)
    check_rules(name, path, t.root, lambda rule, msg: rep.add(rule, msg, name))
    if not body or body.attrs.get("data-key") != key:
        rep.err("LAB-F2", "%s must share the guide's data-key %s" % (name, key))
    if body and body.attrs.get("data-guide") != os.path.basename(path).replace("-lab.html", ".html"):
        rep.err("LAB-F2", "%s needs data-guide pointing at its guide" % name)
    for asset in ("../css/lab.css", "../js/progress.js", "../js/lab.js", "../js/tooltip.js", "../js/nav.js"):
        if asset not in html:
            rep.err({"../css/lab.css": "LAB-F1", "../js/nav.js": "TOOL"}.get(asset, "LAB-F3"), "%s does not load %s" % (name, asset))
    check_rail_groups(html, name, rep, "LAB-F4", lab=True)
    exps = all_nodes(t.root, lambda n: n.tag == "section" and "experiment" in n.cls)
    if not exps:
        rep.err("LAB-F4", "%s has no experiment sections" % name)
    for x in exps:
        sid = x.attrs.get("id", "")
        if not sid.startswith("exp-") or not x.attrs.get("data-experiment"):
            rep.err("LAB-E3", "%s: experiment needs id exp-<name> and data-experiment" % name)
        for part in ("challenge", "stage", "controls"):
            if not find(x, lambda n, p=part: p in n.cls):
                rep.err("LAB-E3", "%s: #%s has no .%s" % (name, sid, part))
    if not find(t.root, lambda n: n.attrs.get("id") == "lab-results"):
        rep.err("LAB-F4", "%s has no #lab-results" % name)
    guide = open(path.replace("-lab.html", ".html"), encoding="utf-8").read()
    for x in exps:
        if "#%s" % x.attrs.get("id") not in guide:
            rep.warn("GUIDE-T9", "no guide section links to the lab's #%s" % x.attrs.get("id"))
    return len(exps)


def main(paths):
    failed, baseline = False, load_baseline()
    index = subprocess.run([sys.executable, "-I", os.path.join(ROOT, "tools", "build-search.py"), "--check"], cwd=ROOT, capture_output=True, text=True)
    if index.returncode:
        print("error   TOOL " + (index.stderr.strip() or index.stdout.strip()))
        failed = True
    for p in paths:
        # A lab is checked through its guide (check_lab runs from there); checking the lab file itself reports
        # false errors such as missing PDF links, because labs have no print copy.
        if p.endswith("-lab.html"):
            guide = p[: -len("-lab.html")] + ".html"
            if not os.path.exists(guide):
                print("%s: LAB-F1 lab has no guide beside it (%s)" % (p, guide))
                failed = True
                continue
            print("%s: checking through its guide %s" % (p, guide))
            p = guide
        rep = check(p)
        rep.apply_baseline(baseline)
        print("%s: %d errors, %d warnings" % (rep.name, len(rep.errors), len(rep.warnings)))
        if rep.note:
            print("  note    " + rep.note)
        for e in rep.errors:
            print("  error   " + e)
        for w in rep.warnings:
            print("  warning " + w)
        for line in rep.summary:
            print("  " + line)
        failed |= bool(rep.errors)
    return 1 if failed else 0


if __name__ == "__main__":
    if sys.argv[1:] == ["--refresh-font-cmap"]:
        try:
            refresh_font_cmap()
        except (OSError, subprocess.CalledProcessError, RuntimeError) as error:
            print("Could not refresh the NewCM10 character map: %s" % error, file=sys.stderr)
            sys.exit(1)
    elif sys.argv[1:2] == ["--shrink-baseline"]:
        shrink_baseline(sys.argv[2:])
    else:
        sys.exit(main(sys.argv[1:] or [os.path.join(ROOT, p) for p in []]))
