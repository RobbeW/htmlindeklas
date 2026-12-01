"""Export an audited, pupil-only copy into the private teacher workspace."""

import json
import os
from html import escape
from pathlib import Path
from tempfile import NamedTemporaryFile

from .intake import InvalidSubmission, digest, require, utc_now
from .review import latest_review, text_field


COPY_CSS = """
:root { color-scheme:light; background:#F8F7F3; color:#160033; font:1rem/1.6 system-ui,sans-serif; }
body { margin:0; padding:clamp(1rem, 5vw, 3rem); }
main { box-sizing:border-box; max-width:42rem; margin:auto; padding:clamp(1.25rem, 5vw, 3rem);
       background:#fff; border:1px solid #E2DDEA; border-radius:14px; }
h1, h2 { color:#3700B3; line-height:1.2; margin:.35em 0; }
h1 { font-size:clamp(1.65rem, 6vw, 2.3rem); }
h2 { font-size:1.2rem; }
p { margin:.4em 0; overflow-wrap:anywhere; }
section { margin-top:1.45rem; }
.meta { color:#625B70; font-size:.9rem; }
.feedback { white-space:pre-wrap; }
@media print { :root, main { background:#fff; } body { padding:0; } main { padding:0; border:0; } }
"""


def learner_copy(manifest, review, data):
    feedback = data["approvedFeedback"]
    strength = (f'<section><h2>Dit gaat goed</h2><p class="feedback">{escape(feedback["strength"])}</p></section>'
                if feedback["strength"] else "")
    mark = f'<p>Beoordeling: {escape(data["mark"])}</p>' if data["mark"] else ""
    return f"""<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Feedback op je receptenpagina · HTML in de Klas</title>
<style>{COPY_CSS}</style>
</head>
<body>
<main>
<p class="meta">HTML in de Klas · Oefening 10</p>
<h1>Feedback op je receptenpagina</h1>
<p>Leerlingcode: {escape(manifest["identity"]["learnerCode"])}</p>
<p class="meta">Opdrachtversie {escape(manifest["exerciseRevision"])} · Feedbackrevisie {review["revision"]}</p>
{mark}
{strength}
<section><h2>Jouw volgende stap</h2><p class="feedback">{escape(feedback["nextStep"])}</p></section>
</main>
</body>
</html>
""".encode("utf-8")


def validate_roster(roster):
    require(isinstance(roster, dict) and set(roster) == {"classCode", "learners"}, "Geef een klascode en een leerlingenlijst.")
    require(bool(text_field(roster["classCode"], "klascode", 128)), "De klascode ontbreekt.")
    require(isinstance(roster["learners"], list) and roster["learners"], "De leerlingenlijst is leeg of ongeldig.")
    seen = set()
    for learner in roster["learners"]:
        require(isinstance(learner, dict) and "learnerCode" in learner and set(learner) <= {"learnerCode", "submissionId"},
                "Geef per leerling een leerlingcode en eventueel de gekozen inzendings-ID.")
        code = text_field(learner["learnerCode"], "leerlingcode", 128)
        require(code and code == learner["learnerCode"] and code not in seen, "Leerlingcodes moeten ingevuld en uniek zijn.")
        seen.add(code)
        if "submissionId" in learner:
            require(bool(text_field(learner["submissionId"], "inzendings-ID", 64)), "De gekozen inzendings-ID ontbreekt.")
    require(roster["classCode"].strip() == roster["classCode"], "Gebruik de exacte klascode zonder spaties rondom.")


def save_copy(outdir, filename, content):
    target = outdir / filename
    require(not target.is_symlink() and (not target.exists() or target.is_file()), "Ongeldig pad voor het leerlingbestand.")
    if target.exists():
        require(target.stat().st_size == len(content) and target.read_bytes() == content,
                f"Het bestaande bestand {filename} wijkt af van de goedgekeurde kopie.")
        return "unchanged"
    with NamedTemporaryFile(dir=outdir, prefix=".feedback-", delete=False) as temporary:
        path = Path(temporary.name)
        try:
            temporary.write(content)
        except OSError:
            temporary.close()
            path.unlink(missing_ok=True)
            raise
    try:
        os.replace(path, target)
    finally:
        path.unlink(missing_ok=True)
    return "written"


def export_feedback(db, roster):
    validate_roster(roster)
    workspace = Path(db.execute("PRAGMA database_list").fetchone()["file"]).resolve().parent
    outdir = workspace / "learner-feedback"
    require(outdir.resolve() == outdir, "Gebruik een gewone lokale map voor de leerlingkopieën.")
    results = []
    with db:
        db.execute("BEGIN IMMEDIATE")
        manifests = [json.loads(row["manifest"]) for row in db.execute("SELECT manifest FROM submissions WHERE format='zip'")]
        by_learner = {}
        for manifest in manifests:
            identity = manifest["identity"]
            if identity["classCode"] == roster["classCode"]:
                by_learner.setdefault(identity["learnerCode"], []).append(manifest)
        for learner in roster["learners"]:
            code = learner["learnerCode"]
            matches = by_learner.get(code, [])
            selection = learner.get("submissionId")
            if selection:
                matches = [item for item in matches if item["submissionId"] == selection]
            row = {"learnerCode": code}
            if not matches:
                row["status"] = "selection_invalid" if selection else "missing"
            elif len(matches) > 1:
                row.update(status="selection_required", submissionIds=sorted(item["submissionId"] for item in matches))
            else:
                manifest = matches[0]
                submission_id = manifest["submissionId"]
                review = latest_review(db, submission_id)
                row.update(submissionId=submission_id, status="unapproved")
                if review is not None:
                    row["revision"] = review["revision"]
                if review is not None and review["status"] == "approved":
                    previous = db.execute("SELECT filename, sha256, content FROM feedback_exports WHERE submission_id=? AND revision=?",
                                          (submission_id, review["revision"])).fetchone()
                    filename = previous["filename"] if previous else f'HTML-ex10-feedback-{submission_id}-r{review["revision"]}.html'
                    content = previous["content"] if previous else learner_copy(manifest, review, json.loads(review["data"]))
                    sha256 = digest(content)
                    try:
                        require(previous is None or previous["sha256"] == sha256,
                                "De bewaarde kopie wijkt af van de eerder geëxporteerde feedbackrevisie.")
                        outdir.mkdir(exist_ok=True)
                        outcome = save_copy(outdir, filename, content)
                    except (OSError, InvalidSubmission) as error:
                        row.update(status="issue", detail=str(error))
                    else:
                        db.execute("INSERT OR IGNORE INTO feedback_exports VALUES (?, ?, ?, ?, ?, ?)",
                                   (submission_id, review["revision"], filename, sha256, utc_now(), content))
                        row.update(status="approved", export=outcome, filename=filename)
            results.append(row)
    return {"directory": str(outdir), "learners": results}


def export_history(db):
    return [dict(row) for row in db.execute("""
        SELECT submission_id, revision, filename, sha256, exported_at
        FROM feedback_exports ORDER BY exported_at, submission_id, revision
    """)]
