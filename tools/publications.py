"""Keep the publication list of the GEMPPA site up to date.

python3 tools/publications.py list       print papers by members that are not on the site
python3 tools/publications.py review     open one GitHub issue for each new journal article
python3 tools/publications.py add        add new journal articles without asking
python3 tools/publications.py approved   add the article in the issue text given in ISSUE_BODY

Papers are looked up by ORCID in OpenAlex and Crossref, from last year onwards.
These databases contain duplicates and wrong authors, so "review" is the safe choice.
"""
import collections, datetime, html, json, os, pathlib, re, subprocess, sys, tempfile, time, unicodedata, urllib.error, urllib.parse, urllib.request

SITE = pathlib.Path(__file__).resolve().parent.parent / "docs"
FILE = SITE / "publications.js"
START = "const PUBS = ["
LABEL = "publication"
AREAS = ("growth", "env", "intl", "policy", "methods")
# Working papers and preprints are not journal articles.
PREPRINT = re.compile(r"ssrn|repec|arxiv|zenodo|research square|osf|munich personal", re.I)


def get(url, params):
    req = urllib.request.Request(url + "?" + urllib.parse.urlencode(params), headers={"User-Agent": "publication-check/1.0"})
    for wait in (5, 20, 40, 0):
        time.sleep(1)
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code != 429 or not wait:
                raise
            time.sleep(wait)  # too many requests: pause and try again


def clean(s):
    """Titles come with HTML tags and entities."""
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", s or ""))).strip()


def norm(s):
    s = unicodedata.normalize("NFD", re.sub(r"<[^>]+>", "", s or ""))
    return re.sub(r"[^a-z0-9]", "", "".join(c for c in s if not unicodedata.combining(c)).lower())


def doi(u):
    m = re.search(r"10\.\d{4,}/\S+", u or "")
    return m.group(0).lower() if m else ""


def openalex(orcid, year):
    page = 1
    while True:
        d = get("https://api.openalex.org/works", {"filter": f"author.orcid:{orcid},from_publication_date:{year}-01-01", "per-page": 100, "page": page})
        for w in d["results"]:
            src = (w.get("primary_location") or {}).get("source") or {}
            yield dict(t=clean(w.get("title")), y=w.get("publication_year"), doi=doi(w.get("doi")), type=w.get("type") or "",
                       j=src.get("display_name") or "", vol=(w.get("biblio") or {}).get("volume") or "", names=[a["author"]["display_name"] for a in w["authorships"]])
        if page * 100 >= d["meta"]["count"]:
            return
        page += 1


def crossref(orcid, year):
    d = get("https://api.crossref.org/works", {"filter": f"orcid:{orcid},from-pub-date:{year}", "rows": 200})
    for w in d["message"]["items"]:
        yield dict(t=clean((w.get("title") or [""])[0]), y=w["issued"]["date-parts"][0][0], doi=w["DOI"].lower(), type=w["type"],
                   j=(w.get("container-title") or [""])[0], vol=w.get("volume") or "", names=[f'{a.get("given", "")} {a.get("family", "")}'.strip() for a in w.get("author", [])])


def read():
    text = FILE.read_text(encoding="utf-8")
    return text, json.loads(text[text.index(START) + len(START) - 1:text.rindex("]") + 1])


def members():
    found = re.findall(r'\{id:"(\w+)",n:"([^"]+)".*?o:"([\dX-]+)"', (SITE / "content.js").read_text(encoding="utf-8"))
    if not found:
        sys.exit("No members found in content.js")
    return found


def initials(name):
    """Manuela Magalhães -> M. Magalhães, as in the rest of the list. Two surnames cannot be told from two first names."""
    first, _, last = name.strip().partition(" ")
    return f"{first[0]}. {last}" if last else name


def entry(w, pubs):
    m = sorted(w["m"])
    # The database does not know our areas: suggest the one where these members publish most.
    main = collections.Counter(p["k"][0] for p in pubs if set(p["m"]) & set(m)).most_common(1)
    return {"y": w["y"], "t": w["t"], "a": ", ".join(initials(n) for n in w["names"]), "j": w["j"] + (f', {w["vol"]}' if w["vol"] else ""),
            "u": "https://doi.org/" + w["doi"], "m": m, "k": [main[0][0] if main else "growth"]}


def search(pubs):
    """Papers not on the site, as (journal articles, other items, failed lookups)."""
    year = datetime.date.today().year - 1
    known = {norm(p["t"]) for p in pubs} | {doi(p["u"]) for p in pubs} - {""}
    found, failed = {}, []
    for mid, name, orcid in members():
        for source in (openalex, crossref):
            try:
                for w in source(orcid, year):
                    if not w["t"] or norm(w["t"]) in known or w["doi"] in known:
                        continue
                    x = found.setdefault(norm(w["t"]), {**w, "m": set()})
                    x["m"].add(mid)
            except Exception as e:
                failed.append(f"{source.__name__}, {name}: {e}")
    rows = sorted(found.values(), key=lambda w: (-(w["y"] or 0), w["t"]))
    article = lambda w: w["type"] in ("article", "review", "journal-article") and w["j"] and w["doi"] and not PREPRINT.search(w["j"] + w["doi"])
    return [w for w in rows if article(w)], [w for w in rows if not article(w)], failed


def add(new):
    """Insert entries, keeping the list ordered by year. An article already there is skipped."""
    text, pubs = read()
    for p in new:
        if doi(p["u"]) in {doi(q["u"]) for q in pubs} or norm(p["t"]) in {norm(q["t"]) for q in pubs}:
            continue
        pubs.insert(next((i for i, q in enumerate(pubs) if q["y"] <= p["y"]), len(pubs)), p)
    lines = ",\n".join(json.dumps(p, ensure_ascii=False, separators=(",", ":")) for p in pubs)
    FILE.write_text(text[:text.index(START)] + START + "\n" + lines + "\n];\n", encoding="utf-8")


def stamp():
    text = FILE.read_text(encoding="utf-8")
    FILE.write_text(re.sub(r"const PUBS_CHECKED = .*;", f'const PUBS_CHECKED = "{datetime.date.today()}";', text), encoding="utf-8")


def gh(*args):
    return subprocess.run(["gh", *args], check=True, capture_output=True, text=True).stdout


def ask(p):
    """Open an issue. Closing it as completed publishes the article."""
    body = f"""**{p["t"]}** ({p["y"]})
{p["a"]}. *{p["j"]}*. {p["u"]}

- **Para publicarlo:** pulsa **Close issue** (se cierra como "completed"). La web se actualiza sola.
- **Para descartarlo:** en la flecha junto a ese botón elige **Close as not planned**. No se volverá a proponer.

Comprueba antes los autores y el área propuesta. Para corregir algo, edita este texto y cambia los datos de abajo.
Áreas (`k`): growth, env, intl, policy, methods.

```json
{json.dumps(p, ensure_ascii=False, indent=1)}
```
"""
    with tempfile.NamedTemporaryFile("w", suffix=".md", encoding="utf-8") as f:
        f.write(body)
        f.flush()
        gh("issue", "create", "--title", "Artículo nuevo: " + p["t"][:200], "--label", LABEL, "--body-file", f.name)


def parse(body):
    """Read and check the entry in an issue text."""
    m = re.search(r"```json\s*(\{.*?\})\s*```", body, re.S)
    if not m:
        sys.exit("The issue has no article data")
    p = json.loads(m.group(1))
    ids = {i for i, _, _ in members()}
    ok = (set(p) == set("ytajumk") and isinstance(p["y"], int) and all(isinstance(p[x], str) and p[x] for x in "taju")
          and p["u"].startswith("https://") and p["m"] and set(p["m"]) <= ids and p["k"] and set(p["k"]) <= set(AREAS))
    if not ok:
        sys.exit("The article data is not valid: check the year, link, members and areas")
    return p


def main():
    mode = sys.argv[1] if len(sys.argv) == 2 else ""
    if mode == "approved":
        return add([parse(os.environ["ISSUE_BODY"])])
    if mode not in ("list", "review", "add"):
        sys.exit(__doc__)
    pubs = read()[1]
    articles, others, failed = search(pubs)
    for title, rows in (("Journal articles not on the site", articles), ("Other items, never added", others)):
        print(f"\n## {title}: {len(rows)}")
        for w in rows:
            print(f'- {w["t"]} ({w["y"]}). {w["j"]}. {w["doi"]}. Members: {", ".join(sorted(w["m"]))}')
    new = [entry(w, pubs) for w in articles]
    if mode == "review":
        gh("label", "create", LABEL, "--force", "--description", "Artículo pendiente de aprobar")
        asked = " ".join(i["body"] for i in json.loads(gh("issue", "list", "--label", LABEL, "--state", "all", "--limit", "1000", "--json", "body"))).lower()
        for p in new:
            if doi(p["u"]) not in asked:
                ask(p)
    if mode == "add":
        add(new)
    if failed:
        print("\n## Lookups that failed, so the list is incomplete")
        print("\n".join("- " + f for f in failed))
    elif mode != "list":
        stamp()


main()
