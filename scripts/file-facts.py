#!/usr/bin/env python3
"""Facts read from the published files themselves: page count, language of the text, and a cover image (page 1 of the current PDF).
Run after press-store sync:  python3 -I scripts/file-facts.py     (needs poppler; repeat runs only read new files)
Writes src/data/press/file-facts.json and public/covers/<work id>.jpg."""
import concurrent.futures as cf, json, os, re, subprocess, zipfile
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); S = os.path.expanduser("~/PA-Press/store/")
J = lambda p: json.load(open(f"{R}/{p}"))
OUT = f"{R}/src/data/press/file-facts.json"
old = json.load(open(OUT)) if os.path.exists(OUT) else {"files": {}}
avail = J("src/data/press/file-availability.json")["files"]; eds = J("src/data/press/editions.json")["works"]; sp = J("src/data/catalog/site-papers.json")["papers"]
run = lambda *a: subprocess.run(a, capture_output=True, text=True, errors="ignore").stdout
def lang(t):
    n = len(re.findall(r"[A-Za-z\u3040-\u30ff\u4e00-\u9fff]", t)); k = len(re.findall(r"[\u3040-\u30ff]", t))
    return None if n < 400 else "ja" if k / n > .15 else "en"
def facts(path):
    a = avail[path]; o = old["files"].get(path)
    if o and o["sha256"] == a["sha256"]: return path, o
    f, ext = S + path, path.rsplit(".", 1)[1].lower(); r = {"sha256": a["sha256"], "pages": None, "language": None}
    if ext == "pdf":
        m = re.search(r"Pages:\s+(\d+)", run("pdfinfo", f)); r["pages"] = int(m[1]) if m else None
        r["language"] = lang(run("pdftotext", "-l", "12", f, "-"))
    elif ext == "docx":
        try: r["language"] = lang(re.sub(r"<[^>]+>", "", zipfile.ZipFile(f).read("word/document.xml").decode("utf8", "ignore"))[:60000])
        except Exception: pass
    elif ext in ("txt", "md"): r["language"] = lang(open(f, errors="ignore").read(60000))
    return path, r
with cf.ThreadPoolExecutor(4) as ex: files = dict(ex.map(facts, [p for p, a in avail.items() if a["served"] or a.get("stored")]))
cur = {}
for p, a in avail.items():
    if a["served"] and p.endswith(".pdf") and a["kind"] in ("deposit-pdf", "homepage-pdf") and not a.get("replaced"):
        if a["id"] not in cur or a["bytes"] > avail[cur[a["id"]]]["bytes"]: cur[a["id"]] = p
for i, e in eds.items():
    for f in e["files"]:
        if f["format"] == "pdf": cur[i] = f"press/{i}/{f['name']}"; break
for x in sp: cur[x["id"]] = f"pa-lab/papers/{x['id']}/v{x['versions'][-1]['version']}.pdf"
C = f"{R}/public/covers"; os.makedirs(C, exist_ok=True); covers = {}
def cover(kv):
    i, p = kv; sha = avail[p]["sha256"] if p in avail else None; out = f"{C}/{i}.jpg"
    if not os.path.exists(S + p): return i, None
    if not (os.path.exists(out) and (old.get("covers", {}).get(i) or {}).get("sha256") == sha):
        subprocess.run(["pdftoppm", "-f", "1", "-l", "1", "-singlefile", "-scale-to-x", "360", "-scale-to-y", "-1", "-jpeg", "-jpegopt", "quality=78", S + p, out[:-4]], capture_output=True)
    if not os.path.exists(out): return i, None
    m = re.search(rb"\xff[\xc0\xc2]..\x08(..)(..)", open(out, "rb").read(), re.S)
    return i, {"sha256": sha, "width": int.from_bytes(m[2], "big"), "height": int.from_bytes(m[1], "big")}
with cf.ThreadPoolExecutor(4) as ex: covers = {k: v for k, v in ex.map(cover, cur.items()) if v}
json.dump({"schema": "pa-press-file-facts/1", "note": "Page count and language read from each published file; covers are page 1 of the current PDF.", "files": files, "covers": covers}, open(OUT, "w"), ensure_ascii=False, indent=1); open(OUT, "a").write("\n")
print(len(files), "files,", len(covers), "covers")
