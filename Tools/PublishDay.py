"""Publish one day, weekend test or mock exam into the site.

    python3 Tools/PublishDay.py path/to/Content.json
    python3 Tools/PublishDay.py --sync      rebuild Assets/SiteData.js and Assets/QuestionBank.js only

Topic day content:
  {"ref": "Day02", "cards": [{front, back, example}], "questions": [Q],
   "revision": [Q], "tasks": [lab tasks, see Assets/Lab.js], "sources": [{title, url}]}
Weekend test or mock content:
  {"ref": "Week01Test", "questions": [Q], "refresh": ["fact", ...]}
Q = {topic, question, correct: [..], wrong: [..], explanation, source, module (tests and revision)}

Nothing is written unless every check passes.
"""
import json
import random
import re
import sys
from datetime import datetime, timedelta, timezone
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "Data"
IST = timezone(timedelta(hours=5, minutes=30))
STOP = set("a an and are as at be but by can do does for from has have how in into is it its of on or that the their them then they this to was what when where which who why will with you your".split())
PUFFERY = ["testament", "pivotal", "vibrant", "seamless", "robust", "powerful", "game-changer", "unlock", "delve", "showcase",
           "underscore", "encompassing", "valuable insight", "important to note", "worth mentioning", "in summary", "in conclusion",
           "overall,", "not only", "fast-paced"]


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def dump(path, data):
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def script_json(data):
    return json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")


def words(text):
    return {w for w in re.findall(r"[a-z0-9_.]+", text.lower()) if w not in STOP}


def overlap(a, b):
    """Share of the shorter question's words that also appear in the other one."""
    return len(a & b) / max(1, min(len(a), len(b)))


def sync(syllabus, bank):
    keep = ("day", "ref", "date", "type", "exam", "module", "topic", "objective", "folder", "file", "published")
    site = {"exams": syllabus["exams"], "modules": syllabus["modules"],
            "days": [{k: d[k] for k in keep if k in d} for d in syllabus["days"]]}
    (ROOT / "Assets/SiteData.js").write_text("window.SITE = " + script_json(site) + ";\n", encoding="utf-8")
    (ROOT / "Assets/QuestionBank.js").write_text("window.BANK = " + script_json(bank) + ";\n", encoding="utf-8")


def build_questions(raw, entry, modules, prefix, today):
    out = []
    for n, q in enumerate(raw, 1):
        qid = f"{prefix}Q{n:02d}"
        module = modules[q.get("module", entry.get("module")) - 1]
        options = [(o, True) for o in q["correct"]] + [(o, False) for o in q["wrong"]]
        random.Random(qid).shuffle(options)
        out.append({"id": qid, "exam": module["exam"], "module": module["id"], "topic": q["topic"], "question": q["question"],
                    "options": [o for o, _ in options], "answer": [i for i, (_, ok) in enumerate(options) if ok],
                    "explanation": q["explanation"], "source": q["source"], "published": today})
    return out


def check(content, new, entry, bank, syllabus):
    bad = []
    if entry["type"] == "topic":
        earlier = [m["id"] for m in syllabus["modules"] if m["id"] < entry["module"]]
        for name, want in (("cards", 20), ("questions", 50), ("tasks", 5)):
            if len(content[name]) != want:
                bad.append(f"{name}: {len(content[name])}, expected {want}")
        for m in earlier:
            n = sum(q.get("module") == m for q in content["revision"])
            if n < 10:
                bad.append(f"revision for module {m}: {n}, expected at least 10")
        if not 3 <= len(content["sources"]) <= 6:
            bad.append("sources: expected 3 to 6")
        for t in content["tasks"]:
            for field in ("kind", "title", "brief", "starter", "hint", "solution"):
                if not t.get(field):
                    bad.append(f"lab task '{t.get('title')}' has no {field}")
    else:
        want = 40 if entry["type"] == "weekendTest" else entry.get("questions", 45)
        if len(new) != want:
            bad.append(f"questions: {len(new)}, expected {want}")
    seen = [(q["id"], words(q["question"] + " " + " ".join(q["options"][a] for a in q["answer"]))) for q in bank]
    for q in new:
        if len(set(q["options"])) != len(q["options"]) or not q["answer"] or len(q["options"]) < 4:
            bad.append(f"{q['id']}: options are repeated, missing or have no answer")
        if not q["source"].startswith("https://"):
            bad.append(f"{q['id']}: no source link")
        mine = words(q["question"] + " " + " ".join(q["options"][a] for a in q["answer"]))
        for other, theirs in seen:
            if overlap(mine, theirs) > 0.7:
                bad.append(f"{q['id']} repeats {other}: {q['question']}")
        seen.append((q["id"], mine))
    text = json.dumps(content, ensure_ascii=False).lower()
    bad += [f"style: '{w}' is on the avoid list" for w in PUFFERY if w in text]
    if text.count("\u2014") > 1:
        bad.append("style: more than one em dash")
    return bad


def page(title, theme, root, main, scripts, module=None, narrow=True, attrs="", head=""):
    nav = f'<a class="Button" href="{root}index.html">Home</a>'
    if module:
        nav += f'<a class="Button" href="{module}">Module</a>'
    tags = "\n".join(f'<script src="{s}"></script>' if not s.startswith("<") else s for s in scripts)
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{escape(title)}</title>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Ccircle cx='16' cy='16' r='14' fill='%23b93f0c'/%3E%3Ccircle cx='16' cy='16' r='6' fill='%23fbf4ea'/%3E%3C/svg%3E">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600;700&amp;family=Mukta:wght@400;600;700&amp;family=Tiro+Devanagari+Hindi&amp;display=swap" rel="stylesheet">
{head}<link rel="stylesheet" href="{root}Assets/Theme.css">
</head>
<body class="Theme{theme}"{attrs}>
<header class="TopBar"><nav aria-label="Main">{nav}<span class="Space"></span><button type="button" id="DarkToggle">Dark mode</button></nav><div class="Motif" aria-hidden="true"></div></header>
<main{' class="Narrow"' if narrow else ''}>
{main}
</main>
{tags}
</body>
</html>
"""


def topic_pages(content, new, revision, entry, module):
    root, home = "../../", "../ModuleHome.html"
    head = f"<p class=\"Small\">Day {entry['day']}, module {module['id']:02d} {escape(module['title'])}</p>\n<h1>{{}}</h1>\n"
    links = '<p class="Row">{}</p>\n'
    names = [("Flashcards", "Flashcards"), ("Questions", "Questions"), ("Revision", "Revision"), ("CodingLab", "Coding lab")]
    base = {"ref": entry["ref"], "title": f"Day {entry['day']}: {entry['topic']}", "root": root}

    def make(name, heading, data, engine, after="", extra=(), css=""):
        nav = links.format("".join(f'<a class="Button" href="{f}.html">{t}</a>' for f, t in names if f != name))
        main = head.format(escape(heading)) + '<div id="App"></div>\n<noscript><p>This page needs JavaScript.</p></noscript>\n' + after + nav
        scripts = [root + "Assets/SiteData.js", root + "Assets/Common.js", *extra]
        if data is not None:
            scripts += [f"<script>window.PAGE = {script_json(data)};</script>", root + f"Assets/{engine}.js"]
        return page(f"{heading}, day {entry['day']}", module["theme"], root, main, scripts, home, head=css)

    sources = '<section class="Panel"><h2>Sources</h2><ul>' + "".join(
        f'<li><a href="{escape(s["url"])}" target="_blank" rel="noopener">{escape(s["title"])}</a></li>' for s in content["sources"]) + "</ul></section>\n"
    out = {
        "Flashcards": make("Flashcards", entry["topic"], {**base, "cards": content["cards"]}, "Flashcards"),
        "Questions": make("Questions", "Questions: " + entry["topic"], {**base, "kind": "questions", "part": "questions", "questions": new}, "Quiz", sources),
    }
    if revision:
        out["Revision"] = make("Revision", "Revision of earlier modules", {**base, "kind": "revision", "part": "revision", "questions": revision}, "Quiz")
    else:
        note = content.get("revisionNote", "There are no earlier modules to revise yet.")
        out["Revision"] = make("Revision", "Revision of earlier modules", None, "", f'<section class="Panel"><h2>Nothing to revise yet</h2><p>{escape(note)}</p></section>\n')
    cm = "https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.18/"
    libs = [cm + "codemirror.min.js", cm + "mode/sql/sql.min.js", cm + "mode/python/python.min.js", "https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.13.0/sql-wasm.min.js"]
    intro = '<p>SQL tasks run on SQLite inside your browser, so they use only syntax that also works in Databricks SQL. Spark cannot run in a browser, so Python tasks are checked against accepted answers.</p>\n'
    out["CodingLab"] = make("CodingLab", "Coding lab: " + entry["topic"], {**base, "tasks": content["tasks"]}, "Lab", "", libs, f'<link rel="stylesheet" href="{cm}codemirror.min.css">\n')
    out["CodingLab"] = out["CodingLab"].replace('<div id="App">', intro + '<div id="App">', 1)
    return {f"{module['folder']}/{entry['folder']}/{k}.html": v for k, v in out.items()}


def test_page(content, new, entry):
    minutes = 2 * len(new) if entry["type"] == "weekendTest" else entry["minutes"]
    kind = "weekend" if entry["type"] == "weekendTest" else "mock"
    data = {"ref": entry["ref"], "kind": kind, "part": "test", "title": entry["topic"], "root": "../", "exam": True, "gate": True, "minutes": minutes, "questions": new}
    facts = content.get("refresh", [])
    panel = '<section class="Panel"><h2>Refresh</h2><ol>' + "".join(f"<li>{escape(f)}</li>" for f in facts) + "</ol></section>\n" if facts else ""
    main = f"<h1>{escape(entry['topic'])}</h1>\n{panel}<div id=\"App\"></div>\n"
    scripts = ["../Assets/SiteData.js", "../Assets/Common.js", f"<script>window.PAGE = {script_json(data)};</script>", "../Assets/Quiz.js"]
    return {entry["file"]: page(entry["topic"], "Sabha", "../", main, scripts, "TestsHome.html").replace(">Module</a>", ">All tests</a>")}


def main():
    syllabus, bank = read(DATA / "Syllabus.json"), read(DATA / "QuestionBank.json")
    if sys.argv[1:] == ["--sync"]:
        return sync(syllabus, bank)
    content = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    entry = next(d for d in syllabus["days"] if d.get("ref") == content["ref"])
    if entry.get("published"):
        sys.exit(f"{entry['ref']} is already published. Earlier days are never rewritten.")
    today = datetime.now(IST).date().isoformat()
    modules = syllabus["modules"]
    new = build_questions(content["questions"], entry, modules, entry["ref"], today)
    revision = build_questions(content.get("revision", []), entry, modules, entry["ref"] + "Rev", today)
    problems = check(content, new + revision, entry, bank, syllabus)
    if problems:
        sys.exit("Not published:\n- " + "\n- ".join(problems))

    if entry["type"] == "topic":
        files = topic_pages(content, new, revision, entry, modules[entry["module"] - 1])
    else:
        files = test_page(content, new, entry)
    for name, text in files.items():
        path = ROOT / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding="utf-8")

    entry["published"] = True
    bank += new + revision
    log = read(DATA / "RunLog.json")
    line = {"date": today, "ref": entry["ref"], "questions": len(new), "repeats": 0, "bankSize": len(bank)}
    if entry["type"] == "topic":
        line.update(cards=len(content["cards"]), revision=len(revision), labTasks=len(content["tasks"]))
    log.append(line)
    dump(DATA / "Syllabus.json", syllabus)
    dump(DATA / "QuestionBank.json", bank)
    dump(DATA / "RunLog.json", log)
    sync(syllabus, bank)
    print(json.dumps(line))


if __name__ == "__main__":
    main()
