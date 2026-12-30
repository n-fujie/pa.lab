#!/usr/bin/env python3
"""Reading pages for works deposited as DOCX or TXT: /publications/<id>/read (read-2, ... for further files).

A browser downloads a DOCX instead of opening it. This lays out the text of each published original as a plain
HTML page: headings, emphasis, lists, tables, figures, footnotes and equations. The original stays published
unchanged and is linked from the page. Every character of the original's text must be on the page; otherwise
this exits with an error and nothing is deployed.

  python3 -I scripts/reading-pages.py <repo> <output directory>
Called by scripts/static-pages.mjs. Source files: $PA_PRESS_HOME/store, checked against their SHA-256.
"""
import hashlib, html, json, os, re, sys, zipfile
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from multiprocessing import Pool

ROOT, OUT = sys.argv[1], sys.argv[2]
STORE = os.path.join(os.environ.get("PA_PRESS_HOME") or os.path.expanduser("~/PA-Press"), "store")
W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
M = "{http://schemas.openxmlformats.org/officeDocument/2006/math}"
R = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}"
A = "{http://schemas.openxmlformats.org/drawingml/2006/main}"
WP = "{http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing}"
esc = html.escape
load = lambda p: json.load(open(os.path.join(ROOT, p), encoding="utf8"))


def on(e, tag):
    x = e.find(W + tag) if e is not None else None
    return x is not None and x.get(W + "val") not in ("0", "false", "none")


class Docx:
    def __init__(self, path, media_dir, media_url):
        self.z = zipfile.ZipFile(path)
        self.names = set(self.z.namelist())
        self.media_dir, self.media_url = media_dir, media_url
        self.source, self.notes_used, self.counters = [], [], {}
        self.styles, self.num = {}, {}
        s = self.part("word/styles.xml")
        for st in s.iter(W + "style") if s is not None else []:
            ppr = st.find(W + "pPr")
            based = st.find(W + "basedOn")
            name = st.find(W + "name")
            ol = ppr.find(W + "outlineLvl") if ppr is not None else None
            self.styles[st.get(W + "styleId")] = {
                "name": (name.get(W + "val") if name is not None else "").lower(), "based": based.get(W + "val") if based is not None else None,
                "outline": int(ol.get(W + "val")) if ol is not None else None, "num": ppr.find(W + "numPr") if ppr is not None else None}
        n = self.part("word/numbering.xml")
        if n is not None:
            abstract = {a.get(W + "abstractNumId"): {l.get(W + "ilvl"): (self.val(l, "numFmt"), self.val(l, "lvlText"), int(self.val(l, "start") or 1)) for l in a.findall(W + "lvl")} for a in n.findall(W + "abstractNum")}
            for x in n.findall(W + "num"):
                self.num[x.get(W + "numId")] = abstract.get(self.val(x, "abstractNumId"), {})

    def part(self, name):
        return ET.fromstring(self.z.read(name)) if name in self.names else None

    @staticmethod
    def val(e, tag):
        x = e.find(W + tag) if e is not None else None
        return x.get(W + "val") if x is not None else None

    def rels(self, part):
        d, b = part.rsplit("/", 1)
        x = self.part(f"{d}/_rels/{b}.rels")
        return {r.get("Id"): r.get("Target") for r in x} if x is not None else {}

    def style(self, sid, key):
        seen = set()
        while sid and sid not in seen:
            seen.add(sid)
            st = self.styles.get(sid)
            if not st: return None
            if st[key] is not None: return st[key]
            sid = st["based"]
        return None

    def heading(self, sid, ppr):
        name = (self.styles.get(sid) or {}).get("name") or (sid or "").lower()
        if name == "title": return 1
        m = re.match(r"heading ?(\d)", name) or re.match(r"heading(\d)", (sid or "").lower())
        if m: return min(int(m[1]) + 1, 6)
        o = ppr.find(W + "outlineLvl") if ppr is not None else None
        lvl = int(o.get(W + "val")) if o is not None else self.style(sid, "outline")
        return min(lvl + 2, 6) if lvl is not None and lvl < 6 else None

    def marker(self, sid, ppr):
        np = ppr.find(W + "numPr") if ppr is not None else None
        if np is None: np = self.style(sid, "num")
        if np is None: return None
        nid, lvl = self.val(np, "numId") or self.val(self.style(sid, "num"), "numId"), self.val(np, "ilvl") or "0"
        if not nid or nid == "0" or lvl not in self.num.get(nid, {}): return None
        fmt, text, start = self.num[nid][lvl]
        if fmt == "bullet": return "•", int(lvl)
        c = self.counters.setdefault(nid, {})
        c[lvl] = c.get(lvl, start - 1) + 1
        for k in list(c):
            if int(k) > int(lvl): del c[k]
        def f(m):
            k = str(int(m[1]) - 1)
            n, ff = c.get(k, 1), self.num[nid].get(k, ("decimal",))[0]
            if ff in ("lowerLetter", "upperLetter"): t = chr(96 + (n - 1) % 26 + 1); return t.upper() if ff[0] == "u" else t
            if ff in ("lowerRoman", "upperRoman"):
                t = ""
                for v, s in ((100, "c"), (90, "xc"), (50, "l"), (40, "xl"), (10, "x"), (9, "ix"), (5, "v"), (4, "iv"), (1, "i")):
                    while n >= v: t += s; n -= v
                return t.upper() if ff[0] == "u" else t
            return str(n)
        return re.sub(r"%(\d)", f, text or "") or "–", int(lvl)

    def text(self, t):
        self.source.append(t)
        return esc(t, quote=False)

    def run(self, r):
        pr, out = r.find(W + "rPr"), ""
        if on(pr, "vanish"): return ""
        for c in r:
            if c.tag == W + "t": out += self.text(c.text or "")
            elif c.tag == W + "tab": out += "&emsp;"
            elif c.tag == W + "br" and c.get(W + "type") not in ("page", "column"): out += "<br>"
            elif c.tag == W + "cr": out += "<br>"
            elif c.tag == W + "noBreakHyphen": out += "&#8209;"
            elif c.tag == W + "sym": out += f"&#x{int(c.get(W + 'char'), 16):x};" if int(c.get(W + "char"), 16) < 0xF000 else "•"
            elif c.tag == W + "drawing": out += self.drawing(c)
            elif c.tag in (W + "footnoteReference", W + "endnoteReference"):
                kind = "footnotes" if c.tag == W + "footnoteReference" else "endnotes"
                self.notes_used.append((kind, c.get(W + "id")))
                n = len(self.notes_used)
                out += f'<sup><a href="#n{n}" id="r{n}">{n}</a></sup>'
            elif c.tag in (W + "pict", W + "object"):
                if c.find(f".//{W}txbxContent") is not None: raise ValueError("unsupported text box")
                out += "".join(self.picture(x.get(R + "id"), x.get("{urn:schemas-microsoft-com:office:office}title") or "") for x in c.iter("{urn:schemas-microsoft-com:vml}imagedata"))
        if out.strip():
            v = self.val(pr, "vertAlign")
            if v == "superscript": out = f"<sup>{out}</sup>"
            if v == "subscript": out = f"<sub>{out}</sub>"
            if on(pr, "i"): out = f"<em>{out}</em>"
            if on(pr, "b"): out = f"<strong>{out}</strong>"
        return out

    def drawing(self, d):
        out = ""
        doc = d.find(f".//{WP}docPr")
        alt = (doc.get("descr") or "") if doc is not None else ""
        for b in d.iter(A + "blip"): out += self.picture(b.get(R + "embed"), alt)
        return out

    def picture(self, rid, alt):
        """One picture of the file. If a browser cannot show it, or the file refers to a picture it does not contain, the page says so."""
        target = (self.rel.get(rid) or "").lstrip("/")
        name = target if target.startswith("word/") else "word/" + target
        base = os.path.basename(name)
        if not target or name not in self.names: return "<small>[Figure: the picture is missing from the original file]</small>"
        if not re.fullmatch(r"[\w.-]+\.(png|jpe?g|gif)", base, re.I): return f"<small>[Figure in a format browsers cannot show ({esc(base.rsplit('.', 1)[-1].upper())}): see the original file]</small>"
        os.makedirs(self.media_dir, exist_ok=True)
        open(os.path.join(self.media_dir, base), "wb").write(self.z.read(name))
        return f'<img src="{self.media_url}/{base}" alt="{esc(alt or "Figure from the original file")}" loading="lazy">'

    # ---- equations (Office Math to MathML) ----
    def math(self, e):
        return "".join(self.mnode(c) for c in e)

    def mrow(self, e, tag):
        x = e.find(M + tag)
        return f"<mrow>{self.math(x) if x is not None else ''}</mrow>"

    def mnode(self, e):
        t, pr = e.tag.replace(M, ""), lambda p, k, d: (lambda x: d if x is None else x.get(M + "val", ""))(e.find(f"{M}{p}/{M}{k}"))
        if t == "r":
            s = "".join(self.text(x.text or "") for x in e.iter() if x.tag in (M + "t", W + "t"))
            if e.find(f"{M}rPr/{M}nor") is not None: return f"<mtext>{s.replace(' ', '&#160;')}</mtext>"
            return "".join(f"<mn>{p}</mn>" if re.match(r"[\d.]+$", p) else f"<mi>{p}</mi>" if p[0].isalpha() or p[0] == "&" and p not in ("&lt;", "&gt;", "&amp;") else "<mspace width='.3em'/>" if p.isspace() else f"<mo>{p}</mo>" for p in re.findall(r"&\w+;|\d+(?:\.\d+)?|[^\W\d_]+|\s+|.[\u0300-\u036f\u20d0-\u20ff]*", s))
        if t == "f": return f"<mfrac>{self.mrow(e, 'num')}{self.mrow(e, 'den')}</mfrac>"
        if t == "sSup": return f"<msup>{self.mrow(e, 'e')}{self.mrow(e, 'sup')}</msup>"
        if t == "sSub": return f"<msub>{self.mrow(e, 'e')}{self.mrow(e, 'sub')}</msub>"
        if t == "sSubSup": return f"<msubsup>{self.mrow(e, 'e')}{self.mrow(e, 'sub')}{self.mrow(e, 'sup')}</msubsup>"
        if t == "rad": return f"<mroot>{self.mrow(e, 'e')}{self.mrow(e, 'deg')}</mroot>" if e.find(f"{M}deg/*") is not None else f"<msqrt>{self.mrow(e, 'e')}</msqrt>"
        if t == "acc": return f"<mover accent='true'>{self.mrow(e, 'e')}<mo>{esc(pr('accPr', 'chr', chr(0x302)))}</mo></mover>"
        if t == "bar": return f"<mover>{self.mrow(e, 'e')}<mo>¯</mo></mover>"
        if t in ("limLow", "limUpp"): return f"<{'munder' if t == 'limLow' else 'mover'}>{self.mrow(e, 'e')}{self.mrow(e, 'lim')}</{'munder' if t == 'limLow' else 'mover'}>"
        if t == "nary": return f"<mrow><munderover><mo>{esc(pr('naryPr', 'chr', '∫'))}</mo>{self.mrow(e, 'sub')}{self.mrow(e, 'sup')}</munderover>{self.mrow(e, 'e')}</mrow>"
        if t == "d":
            sep = f"<mo>{esc(pr('dPr', 'sepChr', '|'))}</mo>"
            return f"<mrow><mo>{esc(pr('dPr', 'begChr', '('))}</mo>{sep.join('<mrow>' + self.math(x) + '</mrow>' for x in e.findall(M + 'e'))}<mo>{esc(pr('dPr', 'endChr', ')'))}</mo></mrow>"
        if t == "m": return "<mtable>" + "".join("<mtr>" + "".join(f"<mtd>{self.math(c)}</mtd>" for c in row.findall(M + "e")) + "</mtr>" for row in e.findall(M + "mr")) + "</mtable>"
        if t == "eqArr": return "<mtable>" + "".join(f"<mtr><mtd>{self.math(c)}</mtd></mtr>" for c in e.findall(M + "e")) + "</mtable>"
        if t.endswith("Pr"): return ""
        return self.math(e)

    # ---- blocks ----
    def inline(self, e):
        out = ""
        for c in e:
            if c.tag == W + "r": out += self.run(c)
            elif c.tag == W + "hyperlink":
                u, inner = self.rel.get(c.get(R + "id"), ""), self.inline(c)
                out += f'<a href="{esc(u)}" rel="noopener noreferrer">{inner}</a>' if re.match(r"https?://", u) else inner
            elif c.tag == M + "oMathPara": out += "".join(f'<math display="block">{self.math(x)}</math>' for x in c.findall(M + "oMath"))
            elif c.tag == M + "oMath": out += f"<math>{self.math(c)}</math>"
            elif c.tag in (W + "pPr", W + "rPr", W + "del", W + "sdtPr"): pass
            else: out += self.inline(c)
        return out

    def blocks(self, e):
        out = []
        for c in e:
            if c.tag == W + "p": out.append(self.para(c))
            elif c.tag == W + "tbl": out.append(self.table(c))
            elif c.tag in (W + "sectPr", W + "tcPr", W + "sdtPr") or c.tag[0] != "{": pass  # an element without a namespace is not Word content; Word does not show it
            else: out += self.blocks(c)
        return out

    def para(self, p):
        ppr = p.find(W + "pPr")
        sid = self.val(ppr, "pStyle")
        body = self.inline(p)
        if not body.strip(): return ""
        h, mk, name = self.heading(sid, ppr), self.marker(sid, ppr), (sid or "").lower()
        label = f'<span class="mk">{esc(mk[0])}</span> ' if mk else ""
        if h: return f"<h{h}>{label}{body}</h{h}>"
        if mk: return f'<p class="li" style="--l:{mk[1]}">{label}{body}</p>'
        cls = "q" if "quote" in name else "c" if self.val(ppr, "jc") == "center" or "caption" in name or "equation" in name or name == "subtitle" else "ref" if re.match("referen|biblio", name) else ""
        return f'<p class="{cls}">{body}</p>' if cls else f"<p>{body}</p>"

    def kids(self, e, tag):
        """Direct rows or cells, also inside content controls, but not those of a nested table."""
        for c in e:
            if c.tag == tag: yield c
            elif c.tag not in (W + "tbl", W + "tr", W + "tc"): yield from self.kids(c, tag)

    def table(self, t):
        rows = ""
        for tr in self.kids(t, W + "tr"):
            cells = ""
            for tc in self.kids(tr, W + "tc"):
                span = self.val(tc.find(W + "tcPr"), "gridSpan")
                cells += f"<td{f' colspan={chr(34)}{int(span)}{chr(34)}' if span else ''}>{''.join(self.blocks(tc))}</td>"
            rows += f"<tr>{cells}</tr>"
        return f'<div class="tb"><table>{rows}</table></div>'

    def convert(self):
        self.rel = self.rels("word/document.xml")
        out = self.blocks(self.part("word/document.xml").find(W + "body"))
        notes, i = "", 0
        while i < len(self.notes_used):
            kind, nid = self.notes_used[i]
            i += 1
            self.rel = self.rels(f"word/{kind}.xml")
            n = next(x for x in self.part(f"word/{kind}.xml") if x.get(W + "id") == nid)
            notes += f'<li id="n{i}">{"".join(self.blocks(n))}<a href="#r{i}" aria-label="Back to the text">↩</a></li>'
        if notes: out.append(f'<hr><ol class="notes">{notes}</ol>')
        return "\n".join(x for x in out if x), "".join(self.source)

    def raw_text(self):
        """Independent count of the visible text in the document body, for the completeness check."""
        out = []
        root = self.part("word/document.xml")
        for r in root.iter():
            for x in [x for x in r if x.tag[0] != "{"]: r.remove(x)
            if r.tag == W + "r" and on(r.find(W + "rPr"), "vanish"):
                for t in r.iter(W + "t"): t.text = ""
        for t in root.iter():
            if t.tag in (W + "t", M + "t"): out.append(t.text or "")
        return "".join(out)


def convert_txt(path):
    s = open(path, "rb").read().decode("utf-8-sig").replace("\r\n", "\n").replace("\r", "\n")
    out = []
    for block in re.split(r"\n[ \t]*\n+", s):
        buf = []
        for line in block.split("\n"):
            m = re.match(r"(#{1,4}) +(\S.*)$", line)
            if m:
                if buf: out.append(f'<p class="t">{esc(chr(10).join(buf), quote=False)}</p>'); buf = []
                n = min(len(m[1]) + 1, 5)
                out.append(f"<h{n}>{esc(m[2], quote=False)}</h{n}>")
            else: buf.append(line)
        if any(x.strip() for x in buf): out.append(f'<p class="t">{esc(chr(10).join(buf), quote=False)}</p>')
    return "\n".join(out), re.sub(r"^#{1,4} +(?=\S)", "", s, flags=re.M)


class Plain(HTMLParser):
    def __init__(self):
        super().__init__()
        self.o = []
    def handle_data(self, d): self.o.append(d)


def letters(s): return re.sub(r"[\s\u00a0\u200b]+", "", s)
def plain(h):
    p = Plain(); p.feed(h); p.close()
    return letters("".join(p.o))


CSS = """:root{--bg:#e8dccb;--sf:#efe6d9;--fg:#24211d;--ac:#39576b;--bd:#c4b6a3;--mu:#59534b}*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--fg);font:18px/1.7 Georgia,"Hiragino Mincho ProN","Yu Mincho",serif}a{color:var(--ac)}
header,footer{font:14px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI","Hiragino Sans",sans-serif;border-bottom:1px solid var(--bd);padding:14px 20px;display:flex;flex-wrap:wrap;gap:6px 20px}
footer{border:0;border-top:1px solid var(--bd);color:var(--mu)}header a:first-child{color:var(--fg);text-decoration:none;font-weight:600;margin-right:auto}
main{max-width:46rem;margin:0 auto;padding:32px 20px 64px;overflow-wrap:break-word}.meta{font:14px/1.6 -apple-system,"Hiragino Sans",sans-serif;color:var(--mu);border-bottom:1px solid var(--bd);padding-bottom:20px;margin-bottom:28px}
.meta strong{display:block;font:600 26px/1.3 Georgia,"Hiragino Mincho ProN",serif;color:var(--fg);margin-bottom:8px}h1,h2,h3,h4,h5,h6{line-height:1.3;margin:2em 0 .6em}h1{font-size:1.6em}h2{font-size:1.4em}h3{font-size:1.2em}h4,h5,h6{font-size:1.05em}
p{margin:0 0 1em}.t{white-space:pre-wrap}.c{text-align:center}.q{margin-left:1.5em;padding-left:1em;border-left:2px solid var(--bd)}.li{padding-left:calc(1.6em + var(--l)*1.4em);text-indent:-1.2em}.ref{padding-left:1.5em;text-indent:-1.5em}
img{max-width:100%;height:auto;display:block;margin:1em auto}.tb{overflow-x:auto;margin:1.2em 0}table{border-collapse:collapse;font-size:.88em;line-height:1.5}td{border:1px solid var(--bd);padding:6px 10px;vertical-align:top}td p{margin:0 0 .4em}math[display=block]{display:block math;overflow-x:auto;overflow-y:hidden;max-width:100%;padding:.35em 0;scrollbar-width:thin}.notes{font-size:.88em}"""


def main():
    avail = load("src/data/press/file-availability.json")["files"]
    editions = load("src/data/press/editions.json")["works"]
    replaced = {p for e in editions.values() for p in e.get("replaces", [])}
    works = {}  # same order as originalFiles in src/lib/pdf-store.ts: edition files first
    for wid, e in editions.items():
        for f in e["files"]:
            if f["format"] != "pdf": works.setdefault(wid, []).append({**f, "path": f"press/{wid}/{f['name']}"})
        for x in e.get("earlier", []):
            for f in x["files"]:
                if f["format"] != "pdf": works.setdefault(wid, []).append({**f, "path": f"press/{wid}/{f['name']}", "edition": x})
    for f in load("src/data/catalog/original-files.json")["files"]:
        works.setdefault(f["id"], []).append({**f, "path": f["blobPath"]})
    records = {r["id"]: r for r in load("src/data/catalog/publications.json")["records"]}
    tasks = [(wid, files, avail, replaced, records.get(wid, {}), editions.get(wid, {})) for wid, files in works.items()]
    with Pool(4) as pool: results = pool.map(work, tasks, chunksize=8)
    done, short, errors = sum(r[0] for r in results), [x for r in results for x in r[1]], [x for r in results for x in r[2]]
    print(f"reading-pages: {done} pages written, {len(errors)} failed; under 500 characters: {short}")
    for x in errors: print("  ✗", x)
    sys.exit(1 if errors else 0)


def work(task):
    wid, files, avail, replaced, r, edition = task
    done, short, errors = 0, [], []
    files = [f for f in files if avail.get(f["path"], {}).get("served") and f["path"] not in replaced]
    for i, f in enumerate(files):
        if f["format"].lower() not in ("docx", "txt"): continue
        src = os.path.join(STORE, f["path"])
        page = "read" if i == 0 else f"read-{i + 1}"
        url = f"/publications/{wid}/{page}"
        try:
            if hashlib.sha256(open(src, "rb").read()).hexdigest() != f["sha256"]: raise ValueError("file does not match its SHA-256")
            if f["format"].lower() == "docx":
                d = Docx(src, f"{OUT}/publications/{wid}/{page}-media", f"{url}-media")
                body, text = d.convert()
                if letters(d.raw_text()) not in letters(text): raise ValueError("body text incomplete")
            else: body, text = convert_txt(src)
            # Every character of the source text, in order, must be found on the page.
            shown = iter(plain(body))
            if not all(ch in shown for ch in letters(text)): raise ValueError("text missing from the page")
        except Exception as ex:
            errors.append(f"{wid} {f['name']}: {type(ex).__name__} {ex}")
            continue
        if len(letters(text)) < 500: short.append((wid, len(letters(text))))
        e = f.get("edition") or (edition if f["path"].startswith("press/") else {})
        title = e.get("title") or r.get("title") or f["name"]
        sub = e.get("subtitle") if e else r.get("subtitle")
        full = f"{title}: {sub}" if sub else title
        date = e.get("date") or r.get("publicationDate") or ""
        authors = "; ".join(dict.fromkeys("Naoto Fujie" if a in ("Naoto, Fujie", "Fujie, Naoto") else a for a in r.get("authors") or ["Naoto Fujie"]))
        lang = "ja" if len(re.findall(r"[\u3040-\u30ff]", text)) > len(text) * .1 else "en"
        orig = f"/en/publications/{wid}/{f['name']}"
        out = f"""<!DOCTYPE html>
<html lang="{lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#e8dccb">
<title>{esc(full)} — P/A Institute</title><link rel="canonical" href="https://www.painstitute.io{url}"><link rel="icon" href="/icon.png"><style>{CSS}</style></head>
<body><header><a href="/">P/A Institute</a><a href="/publications/{wid}">About this work</a><a href="{esc(orig)}" download>Original file ({f['format'].upper()})</a><a href="/publications">All publications</a></header>
<main lang="{lang}"><div class="meta" lang="en"><strong>{esc(full)}</strong>{esc(authors)}{' · ' + esc(date) if date else ''}<br>Full text of the published {f['format'].upper()} file, laid out for reading. The original file is unchanged.</div>
{body}
</main><footer><a href="/publications/{wid}">About this work and how to cite it</a><a href="/publications">All publications</a></footer></body></html>"""
        p = f"{OUT}{url}.html"
        os.makedirs(os.path.dirname(p), exist_ok=True)
        open(p, "w", encoding="utf8").write(out)
        done += 1
    return done, short, errors


if __name__ == "__main__": main()
