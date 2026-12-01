"""Private revision history and explicit teacher decisions for the recipe pilot."""

import json
from pathlib import Path

from .feedback import learner_feedback
from .intake import InvalidSubmission, parse_submission, require, unique_fields, utc_now
from .rubric import propose


DECISIONS = ("met", "partly_met", "missing")


def read_local_json(path):
    with Path(path).open("rb") as stream:
        raw = stream.read(65537)
    require(len(raw) <= 65536, "Het JSON-bestand overschrijdt 64 KiB.")
    try:
        return json.loads(raw.decode("utf-8-sig"), object_pairs_hook=unique_fields)
    except InvalidSubmission:
        raise
    except (ValueError, RecursionError) as error:
        raise InvalidSubmission("Gebruik een geldig UTF-8 JSON-bestand.") from error


def latest_review(db, submission_id):
    return db.execute("""
        SELECT * FROM reviews WHERE submission_id=? ORDER BY revision DESC LIMIT 1
    """, (submission_id,)).fetchone()


def proposal_for(db, submission_id, version=None):
    if version is not None:
        row = db.execute("SELECT evidence FROM proposals WHERE submission_id=? AND review_version=?",
                         (submission_id, version)).fetchone()
    else:
        row = db.execute("SELECT evidence FROM proposals WHERE submission_id=? ORDER BY rowid DESC LIMIT 1",
                         (submission_id,)).fetchone()
    return json.loads(row["evidence"]) if row else None


def initial_data(proposal):
    return {
        "decisions": {item["id"]: item["status"] if item["status"] in DECISIONS else None
                      for item in proposal["criteria"]},
        "internalNotes": "", "mark": "", "feedbackOverrides": {},
    }


def record_event(db, submission_id, revision, version, action, data):
    db.execute("""
        INSERT INTO review_events (submission_id, revision, edit_version, action, occurred_at, snapshot)
        VALUES (?, ?, ?, ?, ?, ?)
    """, (submission_id, revision, version, action, utc_now(), json.dumps(data)))


def new_review(db, submission_id, revision, proposal, data, parent=None):
    db.execute("""
        INSERT INTO reviews (submission_id, revision, proposal_version, parent_revision, status, edit_version, data)
        VALUES (?, ?, ?, ?, 'draft', 1, ?)
    """, (submission_id, revision, proposal["reviewVersion"], parent, json.dumps(data)))
    record_event(db, submission_id, revision, 1, "opened" if parent is None else "revised", data)
    return latest_review(db, submission_id)


def review_metadata(row):
    return {
        "submissionId": row["submission_id"], "revision": row["revision"], "version": row["edit_version"],
        "parentRevision": row["parent_revision"], "proposalVersion": row["proposal_version"],
        "status": row["status"], "approvedAt": row["approved_at"],
    }


def open_review(db, submission_id, revision=None):
    row = latest_review(db, submission_id)
    if revision is not None:
        row = db.execute("SELECT * FROM reviews WHERE submission_id=? AND revision=?", (submission_id, revision)).fetchone()
        require(row is not None, "Onbekende reviewrevisie.")
    if row is None:
        proposal = proposal_for(db, submission_id) or propose(db, submission_id)
        with db:
            db.execute("BEGIN IMMEDIATE")
            row = latest_review(db, submission_id)
            if row is None:
                row = new_review(db, submission_id, 1, proposal, initial_data(proposal))
    incoming = db.execute("SELECT original FROM submissions WHERE id=?", (submission_id,)).fetchone()
    evidence = parse_submission(incoming["original"])
    proposal = proposal_for(db, submission_id, row["proposal_version"])
    data = json.loads(row["data"])
    result = {
        **review_metadata(row), "manifest": evidence.manifest, "source": evidence.source, "proposal": proposal,
        **data, "feedback": data["approvedFeedback"] if row["status"] == "approved" else learner_feedback(proposal, data),
    }
    result["history"] = review_history(db, submission_id)
    return result


def review_history(db, submission_id):
    events = []
    for row in db.execute("""
        SELECT revision, edit_version, action, occurred_at, snapshot
        FROM review_events WHERE submission_id=? ORDER BY entry
    """, (submission_id,)):
        event = dict(row)
        event["snapshot"] = json.loads(event["snapshot"])
        events.append(event)
    return events


def revision_guard(row, revision, version):
    require(row is not None and type(revision) is int and revision == row["revision"]
            and type(version) is int and version > 0, "Open de huidige review en gebruik de getoonde revisie en versie.")


def text_field(value, label, limit):
    require(isinstance(value, str) and len(value) <= limit, f"Gebruik tekst van maximaal {limit} tekens voor {label}.")
    try:
        value.encode("utf-8")
    except UnicodeError as error:
        raise InvalidSubmission(f"Ongeldige tekst voor {label}.") from error
    return value.strip()


def edited_data(data, edits):
    if "decisions" in edits:
        decisions = edits["decisions"]
        require(isinstance(decisions, dict) and all(key in data["decisions"] and (value in DECISIONS or value is None)
                for key, value in decisions.items()), "Gebruik bekende criteria en met, partly_met, missing of null.")
        data["decisions"].update(decisions)
    if "feedback" in edits:
        feedback = edits["feedback"]
        require(isinstance(feedback, dict) and set(feedback) <= {"strength", "nextStep"}, "Onbekend feedbackveld.")
        for field, value in feedback.items():
            if value is None:
                data["feedbackOverrides"].pop(field, None)
            else:
                data["feedbackOverrides"][field] = text_field(value, field, 2000)
    for field, limit in (("internalNotes", 5000), ("mark", 80)):
        if field in edits:
            data[field] = text_field(edits[field], field, limit)
    return data


def save_review(db, submission_id, edits):
    require(isinstance(edits, dict) and set(edits) <=
            {"revision", "version", "decisions", "feedback", "internalNotes", "mark"}, "Onbekend reviewveld.")
    with db:
        db.execute("BEGIN IMMEDIATE")
        row = latest_review(db, submission_id)
        revision_guard(row, edits.get("revision"), edits.get("version"))
        require(row["status"] == "draft", "Maak een correctierevisie om een goedgekeurde review te wijzigen.")
        current = json.loads(row["data"])
        changed = edited_data(json.loads(row["data"]), edits)
        version = row["edit_version"]
        require(edits["version"] <= version, "Onbekende reviewversie. Open de huidige versie opnieuw.")
        if changed != current:
            require(edits["version"] == version, "De review is intussen gewijzigd. Open de huidige versie opnieuw.")
            version += 1
            db.execute("UPDATE reviews SET edit_version=?, data=? WHERE submission_id=? AND revision=?",
                       (version, json.dumps(changed), submission_id, row["revision"]))
            record_event(db, submission_id, row["revision"], version, "saved", changed)
        return review_metadata(latest_review(db, submission_id))


def approve_review(db, submission_id, revision, version):
    with db:
        db.execute("BEGIN IMMEDIATE")
        row = latest_review(db, submission_id)
        revision_guard(row, revision, version)
        require(version == row["edit_version"], "De review is intussen gewijzigd. Open de huidige versie opnieuw.")
        if row["status"] == "approved":
            return review_metadata(row)
        data = json.loads(row["data"])
        require(all(value is not None for value in data["decisions"].values()),
                "Beoordeel elk criterium voordat je goedkeurt.")
        proposal = proposal_for(db, submission_id, row["proposal_version"])
        feedback = learner_feedback(proposal, data)
        require(bool(feedback["nextStep"]), "Voeg een volgende stap toe voordat je goedkeurt.")
        data["approvedFeedback"] = feedback
        db.execute("UPDATE reviews SET status='approved', approved_at=?, data=? WHERE submission_id=? AND revision=?",
                   (utc_now(), json.dumps(data), submission_id, revision))
        record_event(db, submission_id, revision, version, "approved", data)
        return review_metadata(latest_review(db, submission_id))


def revise_review(db, submission_id, revision):
    with db:
        db.execute("BEGIN IMMEDIATE")
        row = latest_review(db, submission_id)
        require(row is not None, "Open en keur eerst een review goed.")
        if row["status"] == "draft" and row["parent_revision"] == revision:
            return review_metadata(row)
        require(row["revision"] == revision and row["status"] == "approved",
                "Gebruik de laatste goedgekeurde revisie als basis.")
        proposal = proposal_for(db, submission_id, row["proposal_version"])
        data = json.loads(row["data"])
        data.pop("approvedFeedback")
        return review_metadata(new_review(db, submission_id, revision + 1, proposal, data, parent=revision))
