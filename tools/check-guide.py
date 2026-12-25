"""Check a study guide (docs/GUIDE-STANDARD.md) and its lab, if any (docs/LAB-STANDARD.md), or an appendix page.

Usage: python3 -I tools/check-guide.py eei/ch1-electrostatic-fields.html eei/ch1-electrostatic-fields-lab.html [...]
Prints every problem found and exits 1 if any errors remain. Warnings do not fail the check.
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

REQUIRED = ["cold-start", "plan", "route", "formula-map", "derivations", "explain", "practice", "exam", "checklist"]
MIN_PROBLEMS, MIN_EXPLAIN, MIN_EXAM, MIN_COLD = 20, 6, 2, 4
# Block order from GUIDE-STANDARD's page structure table; every sec-* topic section ranks as "topic".
ORDER = ["cold-start", "plan", "route", "topic", "formula-map", "derivations", "explain", "practice", "exam", "slips", "checklist"]
SLIPS_TITLE = "Slips in the notes"
FONT_CMAP = os.path.join(ROOT, "tools", "newcm-pdf-cmap.txt")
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


class Report:
    def __init__(self, name):
        self.name, self.errors, self.warnings, self.note = name, [], [], None

    def err(self, msg):
        self.errors.append(msg)

    def warn(self, msg):
        self.warnings.append(msg)


def check_smoke(path, rep):
    """The workspace smoke suite finds every page under apdr/, eei/ and maths/ on disk; any other page needs a row."""
    rel = os.path.relpath(path, ROOT)
    if rel.split("/")[0] in ("apdr", "eei", "maths"):
        return
    smoke = os.path.join(ROOT, "..", "..", "BrowserTests", "tests", "smoke.spec.js")
    if os.path.exists(smoke) and os.path.basename(path) not in open(smoke, encoding="utf-8").read():
        rep.warn("BrowserTests smoke.spec.js does not list %s (pages outside apdr/, eei/, maths/ need a staticPages row)" % os.path.basename(path))


ICONS = ('href="../assets/favicon.svg"', 'href="../assets/favicon-32.png"', 'href="../assets/apple-touch-icon.png"')


def check_icons(html, name, rep):
    """Every page names the site icon as an SVG, a 32px PNG (Safari's tab) and an Apple touch icon; a page without them
    shows the browser's blank globe, because a GitHub Pages project site has no /favicon.ico at the domain root."""
    missing = [i.split('"')[1].split("/")[-1] for i in ICONS if i not in html]
    if missing:
        rep.err("%s does not link the site icon (%s): copy the three icon links from any page's <head>" % (name, ", ".join(missing)))
    check_share(html, name, rep)


SITE = "https://unknown-x0.github.io/Autonomy-Technologies/"


def check_share(html, name, rep):
    """Every page carries a share card (Open Graph and Twitter tags), so a pasted link shows a preview instead of a bare
    URL. og:title and og:description repeat the page's <title> and description, and og:url is the page's own address."""
    def meta(attr, key):
        m = re.search(r'<meta %s="%s" content="([^"]*)"' % (attr, re.escape(key)), html)
        return m.group(1) if m else None
    if meta("property", "og:image") != SITE + "assets/og-image.png" or meta("name", "twitter:card") != "summary_large_image":
        rep.err("%s has no share card: copy the og: and twitter: meta tags from any page's <head>" % name)
        return
    title = re.search(r"<title>(.*?)</title>", html, re.S)
    desc = re.search(r'<meta\s+name="description"\s+content="(.*?)"', html, re.S)
    if title and meta("property", "og:title") != " ".join(title.group(1).split()):
        rep.err("%s og:title differs from <title>" % name)
    if desc and meta("property", "og:description") != " ".join(desc.group(1).split()):
        rep.err("%s og:description differs from the description meta" % name)
    if meta("property", "og:url") != SITE + name:
        rep.err("%s og:url should be %s%s" % (name, SITE, name))


def check_files(root, html, path, page_dir, rep):
    """Shared by guides and exercises: local links resolve, downloads exist, the .tex is fresh and the PDF newer."""
    check_icons(html, os.path.relpath(path, ROOT), rep)
    for a in all_nodes(root, lambda n: n.tag in ("a", "link", "script")):
        ref = a.attrs.get("href") or a.attrs.get("src")
        if not ref or re.match(r"(https?:|data:|#|mailto:)", ref):
            continue
        if not os.path.exists(os.path.normpath(os.path.join(page_dir, ref.split("#")[0]))):
            rep.err("broken local link: %s" % ref)
    # every integral sign uses the operator markup, so the page draws one sign shape everywhere (GUIDE-STANDARD.md)
    body = re.sub(r"<(script|title|style)\b.*?</\1>", "", html, flags=re.S)
    body = re.sub(r'<span class="op-sym">[∫∮∬∯∭]', "", body)
    body = re.sub(r"<[^>]*>", "", body)  # a sign inside an attribute does not count
    bare = len(re.findall(r"[∫∮∬∯∭]", body))
    if bare > 0:
        rep.warn("%d integral sign(s) outside <span class=\"op op-int\"><span class=\"op-sym\">…</span>…</span>" % bare)
    # the other signs with a fixed markup (GUIDE-STANDARD.md, Signs): roots, primes, subscripts
    plain = re.sub(r"<(script|title|style)\b.*?</\1>", "", html, flags=re.S)
    roots = len(re.findall(r"√", re.sub(r"<[^>]*>", "", re.sub(r'<span class="root">√', "", plain))))
    if roots:
        rep.warn("%d square root(s) outside <span class=\"sqrt\"><span class=\"root\">√</span><span class=\"rad\">…</span></span>" % roots)
    maths = re.findall(r'<span class="formula">(.*?)</span>(?=<span class="(?:formula|eq-note)"|</div>)|<p class="math-line">(.*?)</p>', html, re.S)
    primes = sum(re.sub(r"<[^>]*>", "", a + b).count("'") for a, b in maths)
    if primes:
        rep.warn("%d straight apostrophe(s) in formulas: write a prime as ′ (U+2032)" % primes)
    # quotients are stacked (span.frac) in display lines and running text alike; "/" stays only in exponents,
    # limits, units and between words (GUIDE-STANDARD.md, Signs). tools/stack-fractions.py converts what is left.
    slashes = stackfrac.find(html)
    if slashes:
        rep.warn("%d quotient(s) written with \"/\" (%s): stack them, python3 -I tools/stack-fractions.py <page>" % (len(slashes), ", ".join(slashes[:4])))
    subs = re.findall(r"[₀-₉]", plain)
    if subs:
        rep.warn("%d Unicode subscript digit(s) (the PDF font has none): use <sub> in text, x_{12} in figure data" % len(subs))
    # the remaining Signs rows that a regex can check (docs/MARKUP-STANDARD.md, Signs); code in a card is not maths
    mtext = " ".join(re.sub(r"<[^>]*>", " ", re.sub(r"<code\b.*?</code>", " ", a + b, flags=re.S)) for a, b in maths)
    # a hyphen between numbers or brackets is a minus; between letters it is a word (two’s-complement, 7-bit)
    hyphens = len(re.findall(r"(?<=[\d)\]])\s*-\s*(?=[\d(])", mtext))
    if hyphens:
        rep.warn("%d hyphen(s) used as minus in formulas: write − (U+2212)" % hyphens)
    greek = len(re.findall(r"[ΣΠ](?!m\()", mtext))
    if greek:
        rep.warn("%d Greek Σ/Π in formulas: use the n-ary signs ∑ and ∏ with op op-sum markup (Σm(…) is a name and is fine)" % greek)
    # C and MATLAB lines in a card keep their own characters (Signs); they carry ; or a type word or an → gloss
    # a superscript that is only an asterisk is the complex conjugate (EEI notation x*), not a product
    stars = sum(s.count("*") for s in (re.sub(r"<[^>]*>", " ", re.sub(r"<code\b.*?</code>|<sup>\*</sup>", " ", a + b, flags=re.S)) for a, b in maths)
                if ";" not in s and "→" not in s and not re.search(r"\b(int|void|char|double|float)\b|\*\s*\(|^\s*\*\s*\w", s))
    if stars:
        rep.warn("%d asterisk(s) in formulas: write a product as · or ×" % stars)
    ascii_rel = len(re.findall(r"&lt;=|&gt;=|!=|-&gt;|=&gt;|<=|>=|->|=>", mtext))
    if ascii_rel:
        rep.warn("%d ASCII relation(s) or arrow(s) in formulas (<=, >=, !=, ->, =>): use ≤ ≥ ≠ → ⇒" % ascii_rel)
    stem = os.path.splitext(path)[0]
    base = os.path.basename(stem)
    if 'data-print="sheet"' in html:
        # an exam sheet is printed by Chromium (tools/print-sheet.cjs), not converted to LaTeX: a PDF, no .tex
        if 'href="%s.pdf"' % base not in html:
            rep.err("download link to %s.pdf missing" % base)
        if os.path.exists(stem + ".tex"):
            rep.err("%s.tex exists, but an exam sheet has no LaTeX source: delete it" % base)
        if not os.path.exists(stem + ".pdf") or DATES and os.path.getmtime(stem + ".pdf") < os.path.getmtime(path) - 1:
            rep.err("%s.pdf is missing or older than the page: run node tools/print-sheet.cjs %s" % (base, os.path.relpath(path, ROOT)))
        return
    for ext in (".pdf", ".tex"):
        if 'href="%s%s"' % (base, ext) not in html:
            rep.err("download link to %s%s missing" % (base, ext))
    tex, pdf = stem + ".tex", stem + ".pdf"
    if os.path.exists(tex):
        unsupported = sorted({ord(ch) for ch in text_mode_tex(open(tex, encoding="utf-8").read())
                              if ord(ch) > 127 and not font_supports(ord(ch))})
        if unsupported:
            chars = ", ".join("%s (U+%04X)" % (chr(cp), cp) for cp in unsupported)
            rep.warn("PDF text contains characters outside the NewCM fonts: %s" % chars)
        with tempfile.TemporaryDirectory() as d:
            fresh = os.path.join(d, "fresh.tex")
            g2t.main(path, fresh)
            if open(fresh, encoding="utf-8").read() != open(tex, encoding="utf-8").read():
                rep.err("%s is stale: regenerate it with tools/guide-to-tex.py" % os.path.relpath(tex, ROOT))
    if DATES and os.path.exists(pdf) and os.path.exists(tex) and os.path.getmtime(pdf) < os.path.getmtime(tex) - 1:
        rep.err("%s is older than its .tex: rebuild the PDF" % os.path.relpath(pdf, ROOT))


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
            rep.err("%s: %s" % (name, problem))
            continue
        ok.append(fig)
        if len(frames) > MAX_FRAMES:
            rep.err("%s has %d frames; a guide figure has at most %d (CORE-V8), so move a longer trace to the lab" % (name, len(frames), MAX_FRAMES))
        if sum(1 for f in frames if f.get("key")) > MAX_KEY_FRAMES:
            rep.err("%s marks more than %d key frames for print (CORE-V6)" % (name, MAX_KEY_FRAMES))
        if fig.attrs.get("data-play", "step") not in VIZ_PLAY:
            rep.err("%s: data-play must be one of %s" % (name, ", ".join(VIZ_PLAY)))
        if not fig.attrs.get("data-kind"):
            rep.err("%s has no data-kind" % name)
        if not (fig.parent is not None and "figs" in fig.parent.cls):
            rep.err("%s must sit in a div.figs, or the PDF leaves it out" % name)
    if figures and "js/viz-play.js" not in html:
        rep.err("page has step-through figures but does not load ../js/viz-play.js after guide.js")
    for mark in all_nodes(root, lambda n: "motion" in (n.attrs.get("data-needs") or "").split()):
        sec = mark
        while sec is not None and sec.tag != "section":
            sec = sec.parent
        sec = sec or mark
        if not any(find(sec, lambda x, f=f: x is f) for f in ok):
            rep.err('%s is marked data-needs="motion" but holds no valid figure.viz[data-frames] (CORE-V2)'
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
    for need in ('<html lang="en">', 'name="viewport"', 'name="description"', "<title>"):
        if need not in html:
            rep.err("head is missing %s" % need)
    for asset in ("../css/system.css", "../css/guide.css", "../js/settings.js", "../js/progress.js", "../js/guide.js", "../js/tooltip.js", "../js/nav.js"):
        if asset not in html:
            rep.err("page does not load %s" % asset)
    body = find(root, lambda n: n.tag == "body")
    if not body or not re.search(r"\bs-[a-z]+-\d\b", body.attrs.get("class", "")):
        rep.err('<body> needs a subject class such as class="s-eei-1"')
    toc = find(root, lambda n: n.tag == "nav" and "toc" in n.cls)
    if not toc or not find(toc, lambda n: "brand" in n.cls and find(n, lambda m: m.tag == "svg")):
        rep.err("the rail needs the site brand with its mark, as on the guides")
    if toc and find(toc, lambda n: "chapter-switch" in n.cls):
        rep.err("appendix pages have no Guide | Lab switch; nav.js adds the course list and pager")
    main = find(root, lambda n: n.tag == "main")
    head = find(main, lambda n: n.tag == "header" and "sign" in n.cls)
    for part in ("h1", "code", "course"):
        if not head or not find(head, lambda n, p=part: n.tag == p or p in n.cls):
            rep.err("sign header is missing its %s" % part)
    secs = [x for x in all_nodes(main, lambda n: n.tag == "section") if re.fullmatch(r"sec-[a-z]\d+", x.attrs.get("id", ""))]
    if not secs:
        rep.err("no appendix sections (#sec-a1, #sec-a2, …) found")
    for x in secs:
        if not find(x, lambda n: n.tag == "h2"):
            rep.err("#%s has no h2" % x.attrs["id"])
    if not find(main, lambda n: n.tag == "div" and "eq" in n.cls):
        rep.err("an appendix collects formulas: it needs formula cards (div.eq)")
    if find(main, lambda n: n.tag == "details" and "answers" in n.cls):
        rep.err("an appendix is reference material: it has no hidden answers")
    lists = [[a.attrs.get("href") for a in all_nodes(o, lambda n: n.tag == "a")] for o in all_nodes(toc, lambda n: n.tag == "ol")] if toc else []
    if len(lists) == 2 and lists[0] != lists[1]:
        rep.err("the mobile and desktop contents lists differ")
    ids = {x.attrs["id"] for x in secs}
    for href in set(sum(lists, [])):
        if href.startswith("#") and href[1:] not in ids:
            rep.err("contents link %s has no target" % href)
    for sid in ids - {h[1:] for h in sum(lists, []) if h.startswith("#")}:
        rep.warn("#%s is not in the contents" % sid)
    check_files(root, html, path, page_dir, rep)
    if not find(main, lambda n: "source-note" in n.cls):
        rep.err("missing the source note (personal material, not an official FAU publication)")
    hub = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
    link = re.search(r'<a href="%s"([^>]*)>' % re.escape(rel), hub)
    if not link:
        rep.err("index.html does not link to %s from its subject's Appendix tab" % rel)
    elif "data-note=" not in link.group(1) or "data-no=" not in link.group(1):
        rep.err("the hub link to %s needs data-no and data-note (its letter and what it covers)" % rel)
    if link and not re.search(r'data-added="\d{4}-\d\d-\d\d"', link.group(1)):
        rep.err("the hub link to %s needs data-added=\"YYYY-MM-DD\", the day it went online (js/whatsnew.js)" % rel)
    check_smoke(path, rep)
    return rep


def check(path):
    rep = Report(os.path.relpath(path, ROOT))
    with open(path, encoding="utf-8") as page:
        if re.search(r"https?://fonts\.(?:googleapis|gstatic)\.com", page.read(), re.I):
            rep.err("external Google Fonts request found; use the self-hosted Hanken Grotesk font")
    rel = os.path.relpath(path, ROOT)
    if not is_study_page(rel):
        rep.note = "not a study page; only site-wide checks ran"
        return rep
    if APPENDIX.fullmatch(rel):
        return check_appendix(path, rel, rep)
    if PRACTICE.fullmatch(rel):
        return check_practice(path, rel, rep)
    html = open(path, encoding="utf-8").read()
    t = Tree()
    t.feed(html)
    root = t.root
    page_dir = os.path.dirname(os.path.abspath(path))
    check_viz(root, html, rep)

    # --- files and naming
    rel = os.path.relpath(path, ROOT)
    m = re.fullmatch(r"([a-z]+)/ch(\d+[a-z]?)-[a-z0-9-]+\.html", rel)
    if not m:
        rep.err("file must live at <subject>/ch<N>-<topic>.html (N may include a letter suffix, e.g. 12a), got %s" % rel)
    stem = os.path.splitext(path)[0]

    # --- head and shell
    for need in ('<html lang="en">', 'name="viewport"', 'name="description"', "<title>"):
        if need not in html:
            rep.err("head is missing %s" % need)
    for asset in ("../css/system.css", "../css/guide.css", "../js/progress.js", "../js/guide.js", "../js/tooltip.js", "../js/nav.js"):
        if asset not in html:
            rep.err("page does not load %s" % asset)
    if re.search(r'<script[^>]+src="https?://', html) or "katex" in html.lower():
        rep.err("external scripts or KaTeX found; formulas must be plain HTML")
    body = find(root, lambda n: n.tag == "body")
    key = body.attrs.get("data-key", "") if body else ""
    if not body or not re.search(r"\bs-[a-z]+-\d\b", body.attrs.get("class", "")):
        rep.err('<body> needs a subject class such as class="s-eei-1"')
    if not re.fullmatch(r"[a-z]+\d-ch\d+[a-z]?", key):
        rep.err('<body data-key> must look like "eei1-ch1", got "%s"' % key)

    main = find(root, lambda n: n.tag == "main")
    head = find(main, lambda n: n.tag == "header" and "sign" in n.cls)
    for part in ("h1", "code", "course"):
        if not head or not find(head, lambda n: n.tag == part or part in n.cls):
            rep.err("sign header is missing its %s" % part)

    # --- sections and navigation
    sections = {s.attrs.get("id"): s for s in all_nodes(main, lambda n: n.tag == "section")}
    for sid in REQUIRED:
        if sid not in sections:
            rep.err("missing required section #%s" % sid)
    topic = [s for sid, s in sections.items() if sid and sid.startswith("sec-")]
    latest = None
    for sid in sections:
        block = "topic" if sid and sid.startswith("sec-") else sid
        if block not in ORDER:
            continue
        if latest and ORDER.index(block) < ORDER.index(latest):
            rep.err("section #%s must come before #%s" % (sid, latest))
        else:
            latest = block
    if not topic:
        rep.err("no topic sections (#sec-…) found")
    navs = all_nodes(root, lambda n: n.tag == "nav")
    check_rail_groups(html, rel, rep, lab=os.path.exists(stem + "-lab.html"))
    if navs:
        lists = [o for o in all_nodes(navs[0], lambda n: n.tag == "ol")]
        targets = [[a.attrs.get("href") for a in all_nodes(o, lambda n: n.tag == "a")] for o in lists]
        if len(targets) == 2 and targets[0] != targets[1]:
            rep.err("the mobile and desktop contents lists differ")
        for href in set(sum(targets, [])):
            if href.startswith("#") and href[1:] not in sections:
                rep.err("contents link %s has no target" % href)
        linked = {h[1:] for h in sum(targets, []) if h.startswith("#")}
        for sid in list(sections):
            if sid and sid not in linked and sid not in ("cold-start", "route"):
                rep.warn("section #%s is not in the contents" % sid)

    # --- cold start
    cold = sections.get("cold-start")
    if cold:
        qs = items(find(cold, lambda n: n.tag == "ol"))
        ans = answers_of(cold)
        if len(qs) < MIN_COLD:
            rep.err("cold start has %d prompts, needs at least %d" % (len(qs), MIN_COLD))
        if ans is None or len(ans) != len(qs):
            rep.err("cold start needs a hidden answer for every prompt")

    # --- topic sections
    numbers = {}
    for s in topic:
        h2 = find(s, lambda n: n.tag == "h2")
        title = h2.text().strip() if h2 else s.attrs.get("id")
        mnum = re.match(r"(\d+\.\d+)(?:\.\d+)*\s", title)
        if not mnum:
            rep.err("topic heading must start with its number: %r" % title)
        else:
            numbers[mnum.group(1)] = s
        recall = [k for k in s.kids if isinstance(k, Node) and "recall" in k.cls]
        has_content = len(s.text()) > 900
        if not recall and has_content:
            rep.err("%s has no recall check" % title)
        for r in recall:
            qs = items(find(r, lambda n: n.tag == "ol"))
            ans = answers_of(r)
            if len(qs) < 2:
                rep.err("%s: recall check needs at least 2 questions" % title)
            if ans is None or len(ans) != len(qs):
                rep.err("%s: recall check answers (%s) do not match questions (%d)" % (title, None if ans is None else len(ans), len(qs)))
            if s.kids and [k for k in s.kids if isinstance(k, Node)][-1] is not r:
                rep.warn("%s: recall check should be the last block of the section" % title)
        if not all_nodes(s, lambda n: "eq" in n.cls or "tw" in n.cls) and has_content:
            rep.warn("%s has no formula card" % title)
        for eq in all_nodes(s, lambda n: "eq" in n.cls):
            if not find(eq, lambda n: "formula" in n.cls):
                rep.err("%s: formula card without a .formula" % title)

    # --- practice
    prac = sections.get("practice")
    probs = items(find(prac, lambda n: n.tag == "ol" and "problems" in n.cls)) if prac else []
    if prac:
        printed = sum(len(all_nodes(p, lambda n: "sec-ref" in n.cls)) for p in probs)
        if printed:
            rep.err("%d section references printed on practice problems; they give away the method, so keep them in the answers" % printed)
        ans = answers_of(prac) or []
        if len(probs) < MIN_PROBLEMS:
            rep.err("practice has %d problems, needs at least %d" % (len(probs), MIN_PROBLEMS))
        if len(ans) != len(probs):
            rep.err("practice has %d problems but %d answers" % (len(probs), len(ans)))
        if str(len(probs)) not in prac.text():
            rep.warn("the practice intro does not state the problem count (%d)" % len(probs))
        refs = []
        for i, a in enumerate(ans, 1):
            ref = find(a, lambda n: "sec-ref" in n.cls)
            if not ref:
                rep.err("practice answer %d has no section reference" % i)
                refs.append(set())
                continue
            nums = set(re.findall(r"\d+\.\d+", ref.text()))
            for n in nums:
                if n not in numbers:
                    rep.err("practice answer %d points to unknown section %s" % (i, n))
            refs.append(nums)
        run = 1
        for i in range(1, len(refs)):
            run = run + 1 if refs[i] and refs[i] & refs[i - 1] else 1
            if run > 2:
                rep.err("practice problems %d–%d all come from §%s; interleave them" % (i - 1, i + 1, "/".join(sorted(refs[i]))))
        covered = set().union(*refs) if refs else set()
        for n in numbers:
            if n not in covered:
                rep.warn("no practice problem exercises §%s" % n)

    # --- explain, exam, derivations
    exp = sections.get("explain")
    if exp:
        qs = items(find(exp, lambda n: n.tag == "ol"))
        ans = answers_of(exp)
        if len(qs) < MIN_EXPLAIN:
            rep.err("explain has %d questions, needs at least %d" % (len(qs), MIN_EXPLAIN))
        if ans is None or len(ans) != len(qs):
            rep.err("every explain question needs a model answer")
    exam = sections.get("exam")
    if exam:
        heads = direct(exam, "h3")
        if len(heads) < MIN_EXAM:
            rep.err("exam has %d problems, needs at least %d" % (len(heads), MIN_EXAM))
        lists = [k for k in exam.kids if isinstance(k, Node) and k.tag == "ol"]
        dets = [k for k in exam.kids if isinstance(k, Node) and k.tag == "details"]
        for i, det in enumerate(dets, 1):
            if "answers" not in det.cls:
                rep.err('exam answer %d: <details> needs class="answers"' % i)
            cited = set()
            for ref in all_nodes(det, lambda n: "sec-ref" in n.cls):
                cited |= set(re.findall(r"\d+\.\d+", ref.text()))
            if len(cited) < 2:
                rep.warn("exam answer %d cites %d section(s); each problem must chain at least two, named in sec-refs" % (i, len(cited)))
        if len(lists) != len(dets):
            rep.err("each exam problem needs its own worked answer")
        for ol, det in zip(lists, dets):
            if len(items(ol)) != len(items(find(det, lambda n: n.tag == "ol"))):
                rep.err("an exam problem's parts and answers do not match")
    der = sections.get("derivations")
    if der:
        for li in items(find(der, lambda n: n.tag == "ol")):
            if not find(li, lambda n: "sec-ref" in n.cls):
                rep.err("derivation %r lacks a section reference" % li.text()[:40])

    # --- checklist and hub
    boxes = all_nodes(sections.get("checklist", Node("x", {})), lambda n: n.tag == "input")
    unmarked = len(boxes) - len(all_nodes(sections.get("checklist", Node("x", {})), lambda n: n.tag == "li" and "check" in n.cls))
    if unmarked:
        rep.err('%d self-check item(s) without <li class="check">: js/guide.js counts only those, so the skills bar reads 0' % unmarked)
    keys = [b.attrs.get("data-k") for b in boxes]
    if len(keys) != len(set(keys)) or None in keys:
        rep.err("checklist data-k values must be present and unique")
    for li in all_nodes(sections.get("checklist", Node("x", {})), lambda n: n.tag == "li" and "check" in n.cls):
        nums = re.findall(r"\((\d+(?:, \d+)*)\)", li.text())
        for group in nums:
            for n in group.split(", "):
                if int(n) > len(probs):
                    rep.err("checklist item points to practice problem %s, which does not exist" % n)
    lab_path = stem + "-lab.html"
    lab_count = check_lab(lab_path, key, rep) if os.path.exists(lab_path) else 0
    practice_path = stem + "-practice.html"
    if os.path.exists(practice_path):
        for page, name in ((path, "the guide"), (lab_path, "the lab")):
            if os.path.exists(page) and 'href="%s"' % os.path.basename(practice_path) not in open(page, encoding="utf-8").read():
                rep.err("%s does not link to its practice page %s (add it to the Guide | Lab switch)" % (name, os.path.basename(practice_path)))
    hub = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
    entry = re.search(r'<li class="chapter" data-key="%s" data-total="(\d+)"[^>]*>(.*?)</li>' % re.escape(key), hub, re.S)
    if not entry:
        rep.err("index.html has no chapter entry with data-key=%s" % key)
    else:
        want = len(boxes) + lab_count
        if int(entry.group(1)) != want:
            rep.err("index.html data-total is %s but the checklist has %d items and the lab %d experiments (%d)" % (entry.group(1), len(boxes), lab_count, want))
        if not re.search(r'data-key="%s"[^>]*data-added="\d{4}-\d\d-\d\d"' % re.escape(key), hub):
            rep.err("index.html chapter entry needs data-added=\"YYYY-MM-DD\", the day it went online (js/whatsnew.js)")
        dl = re.search(r'data-key="%s"[^>]*data-lab="(\d+)"' % re.escape(key), hub)
        if lab_count and (not dl or int(dl.group(1)) != lab_count):
            rep.err("index.html chapter entry needs data-lab=\"%d\" (lab experiments)" % lab_count)
        no = re.search(r'data-key="%s"[^>]*data-no="([^"]*)"' % re.escape(key), hub)
        if lab_count and 'href="%s"' % os.path.relpath(lab_path, ROOT) not in entry.group(2) and not part_link(hub, os.path.relpath(lab_path, ROOT), no and no.group(1)):
            rep.err("index.html does not link to the lab: put it in the chapter's row, or in the subject's Labs tab with data-no, data-title and data-added")
        if 'href="%s"' % rel not in entry.group(2):
            rep.err("index.html chapter entry does not link to %s" % rel)

    # --- links and downloads
    check_files(root, html, path, page_dir, rep)

    if not find(main, lambda n: "source-note" in n.cls):
        rep.err("missing the source note (personal material, not an official FAU publication)")
    slips_head = find(sections["slips"], lambda n: n.tag == "h2") if sections.get("slips") else None
    if slips_head and slips_head.text().strip() != SLIPS_TITLE:
        rep.err('the #slips heading must read "%s", got %r' % (SLIPS_TITLE, slips_head.text().strip()))
    if not sections.get("slips"):
        rep.warn("no #slips section; add one only if you found verified slips in the notes")
    return rep


PRACTICE = re.compile(r"([a-z]+)/ch(\d+[a-z]?)-([a-z0-9-]+)-practice\.html")
LEVELS = {1: "Use the rule", 2: "Work it out", 3: "In the field"}
# Questions per level (docs/PRACTICE-STANDARD.md, PRACTICE-L1 to L3): a warning outside the range, never an error
LEVEL_RANGE = {1: (6, 10), 2: (4, 6), 3: (2, 2)}
QUESTION_LABEL = re.compile(r"L(\d)\.(\d+) · (§\d+\.\d+(?:, §\d+\.\d+)*)")


def check_case(name, qid, label_secs, block, guide_ids, rep):
    """A Level 3 case study (PRACTICE-C1 to C7): one scenario in the try-first paragraph, then 5 to 7 lettered parts, each
    with its own prompt, optional typed box, two hints, answer, worked steps ending in a Check and a named misconception,
    and at the end a What you used list that maps each part to its sections."""
    kids = [k for k in block if isinstance(k, Node)]
    parts = [k for k in kids if k.tag == "div" and "case-part" in k.cls]
    loose = [k for k in kids if k.tag == "details" or "answer-check" in k.cls or k.tag == "h4"]
    if loose:
        rep.err("%s: hints, answers, boxes and part headings belong inside a div.case-part, not beside the scenario" % name)
    if len(parts) < 5:
        rep.err("%s: a case study has at least 5 parts (div.case-part), found %d" % (name, len(parts)))
    elif len(parts) > 7:
        rep.warn("%s has %d parts; the standard asks for 5 to 7" % (name, len(parts)))
    figs = [k for k in kids if k.tag == "div" and "figs" in k.cls]
    scene = find(figs[0], lambda x: x.tag == "figure" and "viz" in x.cls) if len(figs) == 1 else None
    if not scene or not scene.attrs.get("data-kind") or not (scene.attrs.get("data-scene") or scene.attrs.get("data-frames")):
        rep.err("%s: needs one scenario figure (div.figs holding a figure.viz with its drawing data) under the scenario" % name)
    elif not find(scene, lambda x: x.tag == "figcaption" and x.text().strip()):
        rep.err("%s: the scenario figure needs a figcaption" % name)
    elif parts and not (kids.index(figs[0]) < kids.index(parts[0]) and any(k.tag == "p" and "try-first" in k.cls and kids.index(k) < kids.index(figs[0]) for k in kids)):
        rep.err("%s: the scenario figure sits after the scenario paragraph and before the first part" % name)
    letters, used, carried = "abcdefg", set(), 0
    for n, part in enumerate(parts[:7]):
        letter = letters[n]
        pname = "%s(%s)" % (name, letter)
        pid = "%s%s" % (qid, letter)
        if part.attrs.get("id") != pid:
            rep.err('%s: the part needs id="%s" (saved links and the print answers use it)' % (pname, pid))
        pk = [k for k in part.kids if isinstance(k, Node)]
        h4 = pk[0] if pk and pk[0].tag == "h4" else None
        if not h4 or h4.attrs.get("data-part") != pid or not h4.text().strip().startswith("(%s) · " % letter):
            rep.err('%s: the part starts with h4 data-part="%s" reading "(%s) · §x.y"' % (pname, pid, letter))
            psecs = []
        else:
            psecs = re.findall(r"§(\d+)\.(\d+)", h4.text())
            if not psecs:
                rep.err("%s: the part heading names no section" % pname)
            for a, b in psecs:
                if "sec-%s%s" % (a, b) not in guide_ids:
                    rep.err("%s: §%s.%s is not a section of the guide" % (pname, a, b))
        used |= {"§%s.%s" % s for s in psecs}
        prompts = [k for k in pk if k.tag == "p" and "part-prompt" in k.cls]
        if len(prompts) != 1:
            rep.err("%s: needs one p.part-prompt" % pname)
        carry = [k for k in pk if k.tag == "p" and "carry-on" in k.cls]
        if len(carry) > 1:
            rep.err("%s: at most one p.carry-on" % pname)
        for c in carry:
            carried += 1
            earlier = re.findall(r"did not get \(([a-g])\)", c.text())
            if not c.text().strip().startswith("If you did not get (") or not earlier or any(e >= letter for e in earlier):
                rep.err('%s: p.carry-on reads "If you did not get (x), use …" and names only earlier parts' % pname)
        boxes = [k for k in pk if "answer-check" in k.cls]
        if len(boxes) > 1:
            rep.err("%s: at most one typed-answer box" % pname)
        for b in boxes:
            if not b.attrs.get("data-answer") or "hidden" not in b.attrs:
                rep.err("%s: a typed box needs hidden and data-answer" % pname)
            elif b.attrs.get("data-form") not in (None, "polar", "cartesian"):
                rep.err('%s: data-form is "polar" or "cartesian"' % pname)
        hints = [k for k in pk if k.tag == "details" and "hint" in k.cls]
        titles = [(find(k, lambda x: x.tag == "summary") or Node("x", {})).text().strip() for k in hints]
        if titles != ["Hint 1: the rule", "Hint 2: the set-up"]:
            rep.err('%s: needs details.hint "Hint 1: the rule" then "Hint 2: the set-up", found %s' % (pname, titles))
        if any("open" in k.attrs for k in hints):
            rep.err("%s: a hint is closed on load" % pname)
        answers = [k for k in pk if k.tag == "details" and "answers" in k.cls]
        if len(answers) != 1:
            rep.err("%s: needs exactly one details.answers" % pname)
            continue
        ans = answers[0]
        if "open" in ans.attrs:
            rep.err("%s: the answer is open on load" % pname)
        place = [pk.index(k) for k in prompts + carry + boxes + hints + [ans]]
        if place != sorted(place):
            rep.err("%s: the order is prompt, carry-on, answer box, Hint 1, Hint 2, answer" % pname)
        if not find(ans, lambda x: x.tag == "p" and "final-answer" in x.cls):
            rep.err("%s: the answer has no p.final-answer" % pname)
        worked = [k for k in ans.kids if isinstance(k, Node) and k.tag == "div" and "worked" in k.cls]
        steps = items(find(worked[0], lambda x: x.tag == "ol" and "method-list" in x.cls and x.parent is worked[0])) if worked else []
        if not steps:
            rep.err("%s: the answer needs div.worked with a direct ol.method-list" % pname)
        elif not steps[-1].text().strip().startswith("Check:"):
            rep.err('%s: the last worked step must start "Check:"' % pname)
        mis = find(ans, lambda x: x.tag == "p" and "misconception" in x.cls)
        if not mis or not mis.text().strip().startswith("Misconception targeted:") or len(mis.text().split()) < 6:
            rep.err('%s: the answer needs p.misconception, "Misconception targeted: …", naming the slip' % pname)
    if parts and not carried:
        rep.err("%s: no part builds on an earlier answer (p.carry-on); a case study is a chain" % name)
    if len(used) < 4:
        rep.err("%s: the parts draw on %d sections; a case study needs at least 4" % (name, len(used)))
    if used != {"§%s.%s" % s for s in label_secs}:
        rep.err("%s: the heading label must name exactly the sections of its parts, %s" % (name, ", ".join(sorted(used))))
    wu = [k for k in kids if k.tag == "div" and "what-used" in k.cls]
    if len(wu) != 1:
        rep.err("%s: needs one div.what-used (What you used) after the parts" % name)
        return
    head = find(wu[0], lambda x: x.tag == "h4")
    rows = items(find(wu[0], lambda x: x.tag == "ul"))
    if not head or head.text().strip() != "What you used":
        rep.err('%s: the What you used list needs an h4 "What you used"' % name)
    if len(rows) != len(parts) or any(not r.text().strip().startswith("(%s)" % letters[n]) for n, r in enumerate(rows)):
        rep.err("%s: What you used has one row per part, each starting (a), (b), …" % name)
    named = set(re.findall(r"§\d+\.\d+", " ".join(r.text() for r in rows)))
    if named != used:
        rep.err("%s: What you used names %s but the parts use %s" % (name, sorted(named), sorted(used)))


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
    for need in ('<html lang="en">', 'name="viewport"', 'name="description"', "<title>"):
        if need not in html:
            rep.err("head is missing %s" % need)
    for asset in ("../css/system.css", "../css/guide.css", "../js/progress.js", "../js/guide.js", "../js/answer-check.js",
                  "../js/practice.js", "../js/tooltip.js", "../js/nav.js"):
        if asset not in html:
            rep.err("page does not load %s" % asset)
    if re.search(r'<script[^>]+src="https?://', html):
        rep.err("external scripts found")
    body = find(root, lambda n: n.tag == "body")
    key = body.attrs.get("data-key", "") if body else ""
    if not body or not re.search(r"\bs-[a-z]+-\d\b", body.attrs.get("class", "")):
        rep.err('<body> needs a subject class such as class="s-maths-1"')
    if not re.fullmatch(r"[a-z]+\d-ch%s-practice" % re.escape(num), key):
        rep.err('<body data-key> must look like "maths1-ch4-practice", got "%s"' % key)
    if body and body.attrs.get("data-guide") != guide_name:
        rep.err("<body data-guide> must name the guide, %s" % guide_name)
    guide = open(guide_path, encoding="utf-8").read() if os.path.exists(guide_path) else None
    if guide is None:
        rep.err("practice page has no guide beside it (%s)" % guide_name)
    elif key and key != re.search(r'data-key="([^"]*)"', guide).group(1) + "-practice":
        rep.err("data-key must be the guide's key plus -practice")
    main = find(root, lambda n: n.tag == "main")
    head = find(main, lambda n: n.tag == "header" and "sign" in n.cls)
    for part in ("h1", "code", "course"):
        if not head or not find(head, lambda n, p=part: n.tag == p or p in n.cls):
            rep.err("sign header is missing its %s" % part)
    check_rail_groups(html, rel, rep)
    toc = find(root, lambda n: n.tag == "nav" and "toc" in n.cls)
    switch = find(toc, lambda n: n.tag == "nav" and "chapter-switch" in n.cls) if toc else None
    if not switch:
        rep.err("the rail needs the Guide | Lab | Practice switch")
    else:
        hrefs = [a.attrs.get("href") for a in all_nodes(switch, lambda n: n.tag == "a")]
        want = [guide_name] + ([guide_name.replace(".html", "-lab.html")] if os.path.exists(guide_path.replace(".html", "-lab.html")) else []) + [os.path.basename(path)]
        if hrefs != want:
            rep.err("the Guide | Lab | Practice switch links %s, expected %s" % (hrefs, want))
        current = [a for a in all_nodes(switch, lambda n: n.tag == "a") if "aria-current" in a.attrs]
        if len(current) != 1 or current[0].attrs.get("href") != os.path.basename(path):
            rep.err("the Practice link, and only that one, is aria-current in the switch")
    lists = [[a.attrs.get("href") for a in all_nodes(o, lambda n: n.tag == "a")] for o in all_nodes(toc, lambda n: n.tag == "ol")] if toc else []
    if len(lists) == 2 and lists[0] != lists[1]:
        rep.err("the mobile and desktop contents lists differ")
    ids = {x.attrs["id"] for x in all_nodes(main, lambda n: n.tag == "section" and n.attrs.get("id"))}
    for href in set(sum(lists, [])):
        if href.startswith("#") and href[1:] not in ids:
            rep.err("contents link %s has no target" % href)
    # --- levels and questions
    sections = {}
    for lv, title in LEVELS.items():
        sec = find(main, lambda n, i="level-%d" % lv: n.tag == "section" and n.attrs.get("id") == i)
        if not sec:
            rep.err("missing section #level-%d (Level %d: %s)" % (lv, lv, title))
            continue
        sections[lv] = sec
        h2 = find(sec, lambda n: n.tag == "h2")
        if not h2 or h2.text().strip() != "Level %d: %s" % (lv, title):
            rep.err('#level-%d heading must read "Level %d: %s"' % (lv, lv, title))
        if "#level-%d" % lv not in sum(lists, []) and "#level-%d" % lv not in [h for l in lists for h in l]:
            rep.warn("#level-%d is not in the contents" % lv)
    guide_ids = set(re.findall(r'<section[^>]*\bid="(sec-\d+)"', guide or ""))
    total, seen = 0, set()
    for lv, sec in sections.items():
        kids = [k for k in sec.kids if isinstance(k, Node)]
        heads = [i for i, k in enumerate(kids) if k.tag == "h3" and "data-p" in k.attrs]
        if len(heads) != len([k for k in kids if k.tag == "h3"]):
            rep.err("Level %d has an h3 without data-p (every h3 is a question)" % lv)
        lo, hi = LEVEL_RANGE[lv]
        if not lo <= len(heads) <= hi:
            rep.warn("Level %d has %d questions; the standard asks for %d to %d" % (lv, len(heads), lo, hi))
        if lv == 2 and sum(1 for i in heads if kids[i].attrs.get("data-type") == "proof") < 2:
            rep.warn('Level 2 needs at least 2 proofs (mark each question data-type="proof")')
        for n, i in enumerate(heads, 1):
            h = kids[i]
            qid = h.attrs.get("id", "")
            name = "L%d.%d" % (lv, n)
            end = heads[n] if n < len(heads) else len(kids)
            block = kids[i + 1:end]
            total += 1
            if not qid.startswith("p-") or h.attrs.get("data-p") != qid:
                rep.err('%s: the h3 needs id="p-…" and the same data-p (saved ticks live under it)' % name)
            if qid in seen:
                rep.err("%s: duplicate question id %s" % (name, qid))
            seen.add(qid)
            lab = QUESTION_LABEL.match(h.text().strip())
            if not lab or (int(lab.group(1)), int(lab.group(2))) != (lv, n):
                rep.err('%s: the heading must start "%s · §x.y" (a level, a number, the sections used)' % (name, name))
                secs = []
            else:
                secs = re.findall(r"§(\d+)\.(\d+)", lab.group(3))
                for a, b in secs:
                    if guide is not None and "sec-%s%s" % (a, b) not in guide_ids:
                        rep.err("%s: §%s.%s is not a section of the guide" % (name, a, b))
                if lv == 3 and len(set(secs)) < 4:
                    rep.err("%s: a Level 3 case study draws on at least four sections; its label names %d" % (name, len(set(secs))))
            if h.attrs.get("data-type") not in (None, "proof"):
                rep.err('%s: data-type is only "proof"' % name)
            tries = [k for k in block if k.tag == "p" and "try-first" in k.cls]
            if len(tries) != 1 or not tries[0].text().strip().startswith("Try first"):
                rep.err('%s: needs one p.try-first starting "Try first"' % name)
            if lv == 3:
                check_case(name, qid, set(secs), block, guide_ids, rep)
                continue
            boxes = [k for k in block if "answer-check" in k.cls]
            if lv == 1:
                if len(boxes) != 1 or not boxes[0].attrs.get("data-answer") or "hidden" not in boxes[0].attrs:
                    rep.err("%s: a Level 1 question needs one hidden div.answer-check with data-answer" % name)
                elif boxes[0].attrs.get("data-form") not in (None, "polar", "cartesian"):
                    rep.err('%s: data-form is "polar" or "cartesian"' % name)
            elif boxes:
                rep.err("%s: only Level 1 questions have a typed-answer box" % name)
            hints = [k for k in block if k.tag == "details" and "hint" in k.cls]
            titles = [(find(k, lambda x: x.tag == "summary") or Node("x", {})).text().strip() for k in hints]
            if titles != ["Hint 1: the rule", "Hint 2: the set-up"]:
                rep.err('%s: needs details.hint "Hint 1: the rule" then "Hint 2: the set-up", found %s' % (name, titles))
            if any("open" in k.attrs for k in hints):
                rep.err("%s: a hint is closed on load" % name)
            answers = [k for k in block if k.tag == "details" and "answers" in k.cls]
            if len(answers) != 1:
                rep.err("%s: needs exactly one details.answers" % name)
                continue
            ans = answers[0]
            if "open" in ans.attrs:
                rep.err("%s: the answer is open on load" % name)
            place = [block.index(k) for k in tries + boxes + hints + [ans]]
            if place != sorted(place):
                rep.err("%s: the order is prompt, answer box, Hint 1, Hint 2, answer" % name)
            if not find(ans, lambda x: x.tag == "p" and "final-answer" in x.cls):
                rep.err("%s: the answer has no p.final-answer" % name)
            worked = [k for k in ans.kids if isinstance(k, Node) and k.tag == "div" and "worked" in k.cls]
            steps = items(find(worked[0], lambda x: x.tag == "ol" and "method-list" in x.cls and x.parent is worked[0])) if worked else []
            if not steps:
                rep.err("%s: the answer needs div.worked with a direct ol.method-list" % name)
            elif not steps[-1].text().strip().startswith("Check:"):
                rep.err('%s: the last worked step must start "Check:"' % name)
            mis = find(ans, lambda x: x.tag == "p" and "misconception" in x.cls)
            if not mis or not mis.text().strip().startswith("Misconception targeted:") or len(mis.text().split()) < 6:
                rep.err('%s: the answer needs p.misconception, "Misconception targeted: …", naming the slip' % name)
            if find(ans, lambda x: x.tag == "p" and "ideas-used" in x.cls):
                rep.err("%s: only a Level 3 case study names its ideas, in its What you used list" % name)
    if total == 0:
        rep.err("no questions (h3 with data-p) found")
    check_files(root, html, path, page_dir, rep)
    if not find(main, lambda n: "source-note" in n.cls):
        rep.err("missing the source note (Sources and licence)")
    # --- hub: a link in the subject's Practice tab (index.html, ul.parts), carrying the chapter's number and title, the
    # day it went online, and the key and question count for the "Practice: N of M worked" badge
    hub = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
    guide_key = key[: -len("-practice")]
    chap = re.search(r'<li class="chapter" data-key="%s"[^>]*data-no="([^"]*)"[^>]*>(?:(?!</li>).)*?href="[^"]*%s"' % (re.escape(guide_key), re.escape(guide_name)), hub, re.S)
    if not chap:
        rep.err("index.html has no chapter row with data-key=%s, data-no and a link to %s" % (guide_key, guide_name))
    link = re.search(r'<a [^>]*href="%s"[^>]*>' % re.escape(rel), hub)
    if not link:
        rep.err("index.html does not link to %s from the subject's Practice tab" % rel)
    else:
        tag = link.group(0)
        if not part_link(hub, rel, chap and chap.group(1)):
            rep.err('the hub link to %s must sit in the subject\'s Practice tab with data-no="%s" (its chapter), data-title and data-added' % (rel, chap and chap.group(1)))
        if 'data-key="%s"' % key not in tag:
            rep.err('the hub link to %s needs data-key="%s" (the progress badge reads it)' % (rel, key))
        dt = re.search(r'data-total="(\d+)"', tag)
        if not dt or int(dt.group(1)) != total:
            rep.err("the hub link to %s needs data-total=\"%d\" (the number of questions), got %s" % (rel, total, dt.group(1) if dt else None))
    for page in (guide_path, guide_path.replace(".html", "-lab.html")):
        if os.path.exists(page) and 'href="%s"' % os.path.basename(path) not in open(page, encoding="utf-8").read():
            rep.err("%s does not link to this practice page" % os.path.basename(page))
    check_smoke(path, rep)
    return rep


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


def check_rail_groups(html, name, rep, lab=None):
    """The rail of a chapter guide or lab (DESIGN.md): group headings for nav.js to fold, the phone contents list,
    and the Guide | Lab switch whenever the chapter has a lab."""
    if 'class="toc-group"' not in html:
        rep.err('%s: the rail has no <li class="toc-group" aria-hidden="true"> headings, so it does not fold like the other chapters' % name)
    if 'class="mobile-toc"' not in html:
        rep.err('%s: the rail has no <details class="mobile-toc"> contents list for phones' % name)
    if lab and 'class="chapter-switch"' not in html:
        rep.err('%s: the rail has no Guide | Lab switch, so the lab cannot be reached from it' % name)


def check_lab(path, key, rep):
    """Labs (docs/LAB-STANDARD.md): same key as the guide, the shared engine, one section per experiment."""
    html = open(path, encoding="utf-8").read()
    t = Tree()
    t.feed(html)
    body = find(t.root, lambda n: n.tag == "body")
    name = os.path.relpath(path, ROOT)
    check_icons(html, name, rep)
    if not body or body.attrs.get("data-key") != key:
        rep.err("%s must share the guide's data-key %s" % (name, key))
    if body and body.attrs.get("data-guide") != os.path.basename(path).replace("-lab.html", ".html"):
        rep.err("%s needs data-guide pointing at its guide" % name)
    for asset in ("../css/lab.css", "../js/progress.js", "../js/lab.js", "../js/tooltip.js", "../js/nav.js"):
        if asset not in html:
            rep.err("%s does not load %s" % (name, asset))
    check_rail_groups(html, name, rep, lab=True)
    exps = all_nodes(t.root, lambda n: n.tag == "section" and "experiment" in n.cls)
    if not exps:
        rep.err("%s has no experiment sections" % name)
    for x in exps:
        sid = x.attrs.get("id", "")
        if not sid.startswith("exp-") or not x.attrs.get("data-experiment"):
            rep.err("%s: experiment needs id exp-<name> and data-experiment" % name)
        for part in ("challenge", "stage", "controls"):
            if not find(x, lambda n, p=part: p in n.cls):
                rep.err("%s: #%s has no .%s" % (name, sid, part))
    if not find(t.root, lambda n: n.attrs.get("id") == "lab-results"):
        rep.err("%s has no #lab-results" % name)
    guide = open(path.replace("-lab.html", ".html"), encoding="utf-8").read()
    for x in exps:
        if "#%s" % x.attrs.get("id") not in guide:
            rep.warn("no guide section links to the lab's #%s" % x.attrs.get("id"))
    return len(exps)


def main(paths):
    failed = False
    index = subprocess.run([sys.executable, "-I", os.path.join(ROOT, "tools", "build-search.py"), "--check"], cwd=ROOT, capture_output=True, text=True)
    if index.returncode:
        print(index.stderr.strip() or index.stdout.strip())
        failed = True
    for p in paths:
        # A lab is checked through its guide (check_lab runs from there); checking the lab file itself reports
        # false errors such as missing PDF links, because labs have no print copy.
        if p.endswith("-lab.html"):
            guide = p[: -len("-lab.html")] + ".html"
            if not os.path.exists(guide):
                print("%s: lab has no guide beside it (%s)" % (p, guide))
                failed = True
                continue
            print("%s: checking through its guide %s" % (p, guide))
            p = guide
        rep = check(p)
        print("%s: %d errors, %d warnings" % (rep.name, len(rep.errors), len(rep.warnings)))
        if rep.note:
            print("  note    " + rep.note)
        for e in rep.errors:
            print("  error   " + e)
        for w in rep.warnings:
            print("  warning " + w)
        failed |= bool(rep.errors)
    return 1 if failed else 0


if __name__ == "__main__":
    if sys.argv[1:] == ["--refresh-font-cmap"]:
        try:
            refresh_font_cmap()
        except (OSError, subprocess.CalledProcessError, RuntimeError) as error:
            print("Could not refresh the NewCM10 character map: %s" % error, file=sys.stderr)
            sys.exit(1)
    else:
        sys.exit(main(sys.argv[1:] or [os.path.join(ROOT, p) for p in []]))
