"""Build the quote bank, and refuse to build it if any quotation is wrong.

Run from anywhere:  python tools/build.py

Public-domain texts (Macbeth, Jekyll and Hyde, four poems): each quotation must
appear word for word and mark for mark in the full text held in sources/. The
speaker, act, scene and chapter are read off the text, never typed by hand.
Macbeth and Jekyll quotations are checked a second time against a different edition.

Copyright texts (An Inspector Calls, eleven poems): the full text is not stored
here. Each short quotation must be recorded in sources/crosscheck.json as found,
word for word, on at least three independent published study sites.
"""
import json
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC, BANK, OUT = ROOT / "sources", ROOT / "bank", ROOT / "site"
MIN_SOURCES = 3

POEMS = {
    "spring": ("Lines Written in Early Spring", "William Wordsworth", True),
    "england": ("England in 1819", "Percy Bysshe Shelley", True),
    "shall": ("Shall earth no more inspire thee", "Emily Brontë", True),
    "london": ("In a London Drawingroom", "George Eliot", True),
    "purley": ("On an Afternoon Train from Purley to Victoria, 1955", "James Berry", False),
    "name": ("Name Journeys", "Raman Mundair", False),
    "pot": ("pot", "Shamshad Khan", False),
    "wider": ("A Wider View", "Seni Seneviratne", False),
    "homing": ("Homing", "Liz Berry", False),
    "century": ("A Century Later", "Imtiaz Dharker", False),
    "jeweller": ("The Jewellery Maker", "Louisa Adjoa Parker", False),
    "birds": ("With Birds You’re Never Lonely", "Raymond Antrobus", False),
    "paradise": ("A Portable Paradise", "Roger Robinson", False),
    "heiress": ("Like an Heiress", "Grace Nichols", False),
    "thirteen": ("Thirteen", "Caleb Femi", False),
}
# Misprints in the main transcription, corrected only where the second edition
# prints the standard reading. (text, misprint, correction)
CORRECTIONS = [
    ("macbeth", "All hail, Macbeth, thou shalt be king", "All hail, Macbeth, that shalt be king"),
    ("macbeth", "The multitudinous seas in incarnadine", "The multitudinous seas incarnadine"),
    ("macbeth", "ravell'd sleeve of care", "ravell'd sleave of care"),
    ("jekyll", "something of a stylish cast", "something of a slyish cast"),
    ("jekyll", "a profound duplicity of me.", "a profound duplicity of life."),
    ("jekyll", "Right in the middle there lay", "Right in the midst there lay"),
    ("jekyll", "down-right", "downright"),
]
errors = []


def correct(text, s):
    for t, bad, good in CORRECTIONS:
        if t == text:
            s = s.replace(bad, good)
    return s


def same(s):
    """For comparing editions: old spellings (plac'd, placed) and hyphens (ape-like, apelike) match."""
    s = re.sub(r"'d\b", "ed", s.replace("’", "'"))
    s = words(s)
    for a, b in (("stept", "stepped"), ("naught", "nought"), ("defence", "defense")):
        s = re.sub(rf"\b{a}", b, s)
    return s.replace(" ", "")


def squash(s):
    return re.sub(r"\s+", " ", s).strip()


def words(s):
    """Letters and digits only, so punctuation and line breaks do not matter."""
    s = s.lower().replace("’", "'").replace("'", "")
    return squash(re.sub(r"[^a-z0-9é]+", " ", s.replace(" / ", " ")))


def pretty(s):
    """Typographic dashes and quotation marks. Never changes a word."""
    s = s.replace("--", "—").replace(" - ", " – ")
    s = re.sub(r"(^|[\s(—–])'(?=(?:tis|twere|twas)\b)", r"\1’", s, flags=re.I)
    s = re.sub(r"(^|[\s(—–])'", r"\1‘", s)
    return s.replace("'", "’")


def rows(name):
    for line in (BANK / name).read_text(encoding="utf-8").splitlines():
        if line.strip() and not line.startswith("#"):
            yield [c.strip() for c in line.split("|")]


def split(s):
    return [x.strip() for x in s.split(",") if x.strip()]


def macbeth_lines():
    out, roman = [], ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"]
    for act in ET.parse(SRC / "macbeth.xml").getroot().iter("ACT"):
        a = roman.index(act.find("TITLE").text.split()[1]) + 1
        for scene in act.iter("SCENE"):
            s = roman.index(scene.find("TITLE").text.split()[1].strip(".")) + 1
            for speech in scene.iter("SPEECH"):
                who = " and ".join(squash(x.text or "").title() for x in speech.findall("SPEAKER"))
                who = {"All": "Witches", "Sergeant": "Captain"}.get(who, who) if a in (1, 4) else who
                for line in speech.findall("LINE"):
                    text = squash("".join(line.itertext()) if len(line) == 0 else
                                  (line.text or "") + "".join(c.tail or "" for c in line))
                    if text:
                        out.append({"at": f"{a}.{s}", "who": who, "t": correct("macbeth", text)})
    return out


def find_lines(quote, lines, label):
    """Exact match inside consecutive lines. Returns (text with line breaks, first line)."""
    want, joined, starts = squash(quote.replace(" / ", " ")), "", []
    for l in lines:
        starts.append(len(joined))
        joined += l["t"] + " "
    i = joined.find(want)
    if i < 0:
        errors.append(f"{label}: NOT IN SOURCE: {quote}")
        return quote, lines[0]
    first = max(k for k, s in enumerate(starts) if s <= i)
    out = want
    for k in range(len(lines) - 1, first, -1):
        cut = starts[k] - i
        # A line of verse starts with a capital; a wrapped line of prose does not.
        if 0 < cut < len(want) and not (lines[k]["t"][0].islower()):
            out = out[:cut].rstrip() + " / " + out[cut:]
    return out, lines[first]


def build():
    ledger = json.loads((SRC / "crosscheck.json").read_text(encoding="utf-8"))
    bank, texts = [], {}

    # Macbeth -----------------------------------------------------------------
    mac = macbeth_lines()
    raw = re.sub(r"\[[^\]]*\]", "", (SRC / "macbeth_gutenberg.txt").read_text(encoding="utf-8"))
    raw = "\n".join(l for l in raw.splitlines() if not l.isupper() and not l.startswith("SCENE"))
    second = same(raw)
    texts["macbeth2"] = squash(raw)
    for q, themes, about, point in rows("macbeth.txt"):
        text, line = find_lines(q, mac, "macbeth")
        if same(text) not in second:
            errors.append(f"macbeth: EDITIONS DIFFER: {text}")
        bank.append(dict(text="macbeth", q=pretty(text), who=line["who"], at="Act " + line["at"].replace(".", ", Scene "),
                         themes=split(themes), about=split(about), point=point, proof="full"))
    texts["macbeth"] = [[l["at"], l["who"], l["t"]] for l in mac]

    # Jekyll and Hyde -----------------------------------------------------------
    chapters, title = [], None
    raw = (SRC / "jekyll_second_edition.txt").read_text(encoding="utf-8")
    second = same(raw)
    texts["jekyll2"] = squash(raw)
    for para in re.split(r"\n\s*\n", (SRC / "jekyll.txt").read_text(encoding="utf-8")):
        para = correct("jekyll", squash(para))
        if para and para.upper() == para and len(para) < 60 and len(para) > 12:
            title = para
        elif para:
            chapters.append([title, "", para])
    names = {}
    for c in chapters:
        if c[0] not in names:
            names[c[0]] = c[0].title().replace("Dr.", "Dr").replace("Mr.", "Mr").replace("'S", "’s").replace(" Of ", " of ").replace(" The ", " the ").replace(" For ", " for ").replace(" At ", " at ")
        c[0] = names[c[0]]
    for q, who, themes, about, point in rows("jekyll.txt"):
        hit = next((c for c in chapters if q in c[2]), None)
        if not hit:
            errors.append(f"jekyll: NOT IN SOURCE: {q}")
            continue
        if same(q) not in second:
            errors.append(f"jekyll: EDITIONS DIFFER: {q}")
        bank.append(dict(text="jekyll", q=pretty(q), who=who, at=hit[0], themes=split(themes),
                         about=split(about), point=point, proof="full"))
    texts["jekyll"] = chapters

    # An Inspector Calls --------------------------------------------------------
    def checked(q, label):
        n = len(ledger.get(q, []))
        if n < MIN_SOURCES:
            errors.append(f"{label}: only {n} source(s): {q}")
        return n

    for q, who, where, themes, about, point in rows("inspector.txt"):
        bank.append(dict(text="inspector", q=pretty(q), who=who, at=where, themes=split(themes),
                         about=split(about), point=point, proof=checked(q, "inspector")))

    # Poems -----------------------------------------------------------------------
    key = None
    for r in rows("poems.txt"):
        if r[0].startswith("@"):
            key = r[0][1:]
            title, poet, free = POEMS[key]
            if free:
                lines = [{"t": squash(l)} for l in (SRC / f"{key}.txt").read_text(encoding="utf-8").splitlines() if l.strip()]
                texts[key] = [[title, poet, l["t"]] for l in lines]
            continue
        q, themes, point = r
        proof = "full"
        if free:
            q, _ = find_lines(q, lines, key)
        else:
            proof = checked(q, key)
        bank.append(dict(text="poems", poem=key, q=pretty(q), who=poet, at=title, themes=split(themes),
                         about=[title], point=point, proof=proof))

    if errors:
        print("\n".join(errors))
        sys.exit(f"\nBUILD STOPPED: {len(errors)} quotation problem(s).")

    # A quotation keeps its id between builds, because people's saved reports refer to it.
    ids_file = SRC / "ids.json"
    ids = json.loads(ids_file.read_text(encoding="utf-8")) if ids_file.exists() else {}
    for b in bank:
        k = b.get("poem", b["text"])
        name = f"{k}: {words(b['q'])}"
        if name not in ids:
            ids[name] = max((int(v.rsplit("-", 1)[1]) for v in ids.values() if v.rsplit("-", 1)[0] == k), default=0) + 1
            ids[name] = f"{k}-{ids[name]}"
        b["id"] = ids[name]
    ids_file.write_text(json.dumps(ids, indent=0, ensure_ascii=False) + "\n", encoding="utf-8")
    if len({words(b['q']) + b['text'] for b in bank}) != len(bank):
        sys.exit("BUILD STOPPED: duplicate quotation.")

    OUT.mkdir(exist_ok=True)
    poems = [{"key": k, "title": t, "poet": p, "full": f} for k, (t, p, f) in POEMS.items()]
    dump = lambda o: json.dumps(o, ensure_ascii=False)
    (OUT / "bank.json").write_text('{"poems":[\n' + ",\n".join(map(dump, poems)) + '\n],"quotes":[\n' +
                                   ",\n".join(map(dump, bank)) + "\n]}\n", encoding="utf-8")
    (OUT / "texts.json").write_text("{" + ",\n".join(
        f"{dump(k)}:" + (dump(v) if isinstance(v, str) else "[\n" + ",\n".join(map(dump, v)) + "\n]") for k, v in texts.items()) + "}\n", encoding="utf-8")
    full = sum(b["proof"] == "full" for b in bank)
    print(f"{len(bank)} quotations passed: {full} against the full text, {len(bank) - full} against {MIN_SOURCES}+ study sources.")


if __name__ == "__main__":
    build()
