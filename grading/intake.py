"""Validate submitted evidence as data and retain the original in a local workspace."""

import hashlib
import io
import json
import sqlite3
import uuid
import zipfile
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from pathlib import Path
from zlib import error as ZlibError


COURSE = "htmlk-18-12-2025"
EXERCISE = "ex10-synthese-gerecht"
EXERCISE_REVISION = "ex10-recept-v1"
RUBRIC_REVISION = "ex10-recept-rubric-v1"
MAX_ARCHIVE = 16 * 1024 * 1024
ENTRY_LIMITS = {"answer.html": 512 * 1024, "manifest.json": 64 * 1024, "review.pdf": 12 * 1024 * 1024}
JS_WHITESPACE = "\t\n\v\f\r \u00a0\u1680\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200a\u2028\u2029\u202f\u205f\u3000\ufeff"


class InvalidSubmission(ValueError):
    """A submission could not be matched to the pilot contract."""


@dataclass(frozen=True)
class Evidence:
    manifest: dict
    source: str
    content_hash: str


def digest(data):
    return hashlib.sha256(data).hexdigest()


def has_pdf_envelope(data):
    return data.startswith(b"%PDF-") and data.rstrip(b"\x00\t\n\f\r ").endswith(b"%%EOF")


def utc_now():
    return datetime.now(timezone.utc).isoformat()


def require(condition, message):
    if not condition:
        raise InvalidSubmission(message)


def unique_fields(pairs):
    fields = {}
    for key, value in pairs:
        require(key not in fields, f"Dubbel veld in manifest: {key}.")
        fields[key] = value
    return fields


def reject_json_constant(value):
    raise InvalidSubmission(f"Ongeldige JSON-waarde in manifest: {value}.")


def valid_utc(value):
    if not isinstance(value, str) or "T" not in value:
        return False
    try:
        return datetime.fromisoformat(value).utcoffset() == timedelta(0)
    except ValueError:
        return False


def read_entries(payload):
    require(len(payload) <= MAX_ARCHIVE, "Het archief overschrijdt 16 MiB.")
    try:
        with zipfile.ZipFile(io.BytesIO(payload)) as archive:
            entries = archive.infolist()
            require(len(entries) == len(ENTRY_LIMITS) and {e.filename for e in entries} == set(ENTRY_LIMITS),
                    "Verwacht exact answer.html, manifest.json en review.pdf aan de wortel.")
            data = {}
            for entry in entries:
                limit = ENTRY_LIMITS[entry.filename]
                require(entry.file_size <= limit, f"{entry.filename} overschrijdt de intakelimiet.")
                require(entry.compress_type in (zipfile.ZIP_STORED, zipfile.ZIP_DEFLATED) and not entry.flag_bits & 1,
                        f"Niet ondersteunde compressie of versleuteling in {entry.filename}.")
                with archive.open(entry) as stream:
                    value = stream.read(limit + 1)
                require(len(value) == entry.file_size, f"De lengte van {entry.filename} wijkt af.")
                data[entry.filename] = value
            return data
    except (zipfile.BadZipFile, RuntimeError, EOFError, OSError, ZlibError) as error:
        raise InvalidSubmission("Het ZIP-bestand kon niet volledig worden gelezen.") from error


def validate_manifest(m, source_bytes, source_text):
    require(isinstance(m, dict), "Het manifest moet een JSON-object zijn.")
    require(m.get("format") == "htmlindeklas-submission" and type(m.get("schemaVersion")) is int
            and m["schemaVersion"] == 1, "Niet ondersteund inzendingsformaat of manifestversie.")
    require(m.get("courseId") == COURSE and m.get("exerciseId") == EXERCISE, "Onbekende cursus of oefening.")
    require(m.get("exerciseRevision") == EXERCISE_REVISION and m.get("rubricRevision") == RUBRIC_REVISION,
            "Onbekende opdracht- of rubricrevisie.")
    submission_id = m.get("submissionId")
    try:
        canonical = str(uuid.UUID(submission_id)) if isinstance(submission_id, str) else None
    except ValueError:
        canonical = None
    require(canonical is not None and canonical == submission_id, "Ongeldige inzendings-ID.")
    require(valid_utc(m.get("createdAt")), "De exporttijd moet een geldige UTC-tijd zijn.")

    identity = m.get("identity")
    require(isinstance(identity, dict) and all(
        isinstance(identity.get(key), str) and 0 < len(identity[key]) <= 128
        and identity[key].strip(JS_WHITESPACE) == identity[key]
        for key in ("classCode", "learnerCode")
    ), "Klascode of leerlingcode ontbreekt of is ongeldig.")

    source = m.get("source")
    sha = digest(source_bytes)
    require(isinstance(source, dict) and source.get("file") == "answer.html" and source.get("encoding") == "utf-8",
            "Ongeldige bronverwijzing.")
    require(type(source.get("byteLength")) is int and source["byteLength"] == len(source_bytes)
            and source.get("sha256") == sha, "De bronbytes komen niet overeen met het manifest.")
    require(m.get("review") == {"file": "review.pdf", "language": "nl"}, "Ongeldige rapportverwijzing.")

    state = m.get("state")
    require(state in ("draft", "blank", "checked_pass", "checked_fail"), "Onbekende bronstatus.")
    require((state == "blank") == (not source_text.strip(JS_WHITESPACE)),
            "De blanco status komt niet overeen met de bron.")
    check = m.get("check")
    if state in ("draft", "blank"):
        require("check" in m and check is None, "Een concept of blanco bron hoort geen check te bevatten.")
        return
    require(isinstance(check, dict) and check.get("outcome") == state.removeprefix("checked_")
            and valid_utc(check.get("checkedAt")) and check.get("sourceSha256") == sha,
            "De check hoort niet bij deze bron of bronstatus.")
    diagnostics = check.get("diagnostics")
    require(isinstance(diagnostics, list), "De diagnoselijst ontbreekt.")
    for item in diagnostics:
        require(isinstance(item, dict) and item.get("category") in ("syntax", "requirement", "style")
                and isinstance(item.get("code"), str) and 0 < len(item["code"]) <= 128,
                "Ongeldige diagnose in de check.")
        for field in ("line", "column"):
            require(field not in item or (type(item[field]) is int and item[field] > 0),
                    "Ongeldige locatie in de check.")


def parse_submission(payload):
    parts = read_entries(payload)
    try:
        manifest = json.loads(parts["manifest.json"].decode("utf-8"), object_pairs_hook=unique_fields,
                              parse_constant=reject_json_constant)
        json.dumps(manifest, ensure_ascii=False).encode("utf-8")
        source = parts["answer.html"].decode("utf-8")
    except InvalidSubmission:
        raise
    except (ValueError, RecursionError) as error:
        raise InvalidSubmission("Het manifest of de bron is geen leesbare UTF-8.") from error
    require(has_pdf_envelope(parts["review.pdf"]), "review.pdf mist de PDF-header of het afsluittoken.")
    validate_manifest(manifest, parts["answer.html"], source)
    content_hash = digest("".join(digest(parts[name]) for name in sorted(parts)).encode("ascii"))
    return Evidence(manifest, source, content_hash)


def connect_workspace(path):
    workspace = Path(path).resolve()
    repo = Path(__file__).resolve().parents[1]
    require(not workspace.is_relative_to(repo), "Kies een besloten werkmap buiten de website-repository.")
    workspace.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(workspace / "htmlk-intake.sqlite3")
    connection.row_factory = sqlite3.Row
    connection.executescript("""
        CREATE TABLE IF NOT EXISTS submissions (
            id TEXT PRIMARY KEY, format TEXT NOT NULL, content_hash TEXT NOT NULL,
            original_hash TEXT NOT NULL, original_name TEXT NOT NULL, received_at TEXT NOT NULL,
            manifest TEXT, original BLOB NOT NULL
        );
        CREATE TABLE IF NOT EXISTS audit (
            entry INTEGER PRIMARY KEY, received_at TEXT NOT NULL, filename TEXT NOT NULL,
            outcome TEXT NOT NULL, submission_id TEXT, original_hash TEXT, detail TEXT
        );
        CREATE TABLE IF NOT EXISTS proposals (
            submission_id TEXT NOT NULL, review_version TEXT NOT NULL, created_at TEXT NOT NULL,
            evidence TEXT NOT NULL, PRIMARY KEY (submission_id, review_version)
        );
        CREATE TABLE IF NOT EXISTS reviews (
            submission_id TEXT NOT NULL, revision INTEGER NOT NULL, proposal_version TEXT NOT NULL, parent_revision INTEGER,
            status TEXT NOT NULL, edit_version INTEGER NOT NULL, approved_at TEXT, data TEXT NOT NULL,
            PRIMARY KEY (submission_id, revision)
        );
        CREATE TABLE IF NOT EXISTS review_events (
            entry INTEGER PRIMARY KEY, submission_id TEXT NOT NULL, revision INTEGER NOT NULL,
            edit_version INTEGER NOT NULL, action TEXT NOT NULL, occurred_at TEXT NOT NULL, snapshot TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS feedback_exports (
            submission_id TEXT NOT NULL, revision INTEGER NOT NULL, filename TEXT NOT NULL,
            sha256 TEXT NOT NULL, exported_at TEXT NOT NULL, content BLOB NOT NULL,
            PRIMARY KEY (submission_id, revision)
        );
    """)
    return connection


def import_file(connection, path):
    path = Path(path)
    received_at = utc_now()
    submission_id = original_hash = detail = None
    original = manifest = None
    kind = None
    try:
        with path.open("rb") as stream:
            original = stream.read(MAX_ARCHIVE + 1)
        require(len(original) <= MAX_ARCHIVE, "Het bestand overschrijdt 16 MiB.")
        original_hash = digest(original)
        if path.suffix.lower() == ".pdf":
            require(has_pdf_envelope(original), "Het losse PDF-bestand mist de PDF-header of het afsluittoken.")
            kind = "legacy_pdf"
            submission_id = "legacy-" + original_hash
            content_hash = original_hash
            detail = "Legacy PDF · bronbytes onbekend."
        else:
            kind = "zip"
            evidence = parse_submission(original)
            manifest = evidence.manifest
            submission_id = manifest["submissionId"]
            content_hash = evidence.content_hash
    except (InvalidSubmission, OSError) as error:
        outcome = "issue"
        detail = str(error)
    else:
        with connection:
            inserted = connection.execute(
                "INSERT INTO submissions VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING",
                (submission_id, kind, content_hash, original_hash, path.name, received_at,
                 json.dumps(manifest, ensure_ascii=False) if manifest else None, original),
            )
            if inserted.rowcount:
                outcome = "legacy" if kind == "legacy_pdf" else "imported"
            else:
                existing = connection.execute("SELECT content_hash FROM submissions WHERE id=?", (submission_id,)).fetchone()
                outcome = "duplicate" if content_hash == existing["content_hash"] else "conflict"
                if outcome == "conflict":
                    detail = "Dezelfde inzendings-ID verwijst naar afwijkende bron of bestanden. Bekijk beide originelen."
                    connection.execute("""
                        CREATE TABLE IF NOT EXISTS conflicts (
                            submission_id TEXT, original_hash TEXT, original_name TEXT, original BLOB,
                            PRIMARY KEY (submission_id, original_hash)
                        )
                    """)
                    connection.execute("INSERT OR IGNORE INTO conflicts VALUES (?, ?, ?, ?)",
                                       (submission_id, original_hash, path.name, original))
            audit(connection, received_at, path, outcome, submission_id, original_hash, detail)
            return {"filename": path.name, "outcome": outcome, "submissionId": submission_id, "detail": detail}
    with connection:
        audit(connection, received_at, path, outcome, submission_id, original_hash, detail)
    return {"filename": path.name, "outcome": outcome, "submissionId": submission_id, "detail": detail}


def audit(connection, received_at, path, outcome, submission_id, original_hash, detail):
    connection.execute("""
        INSERT INTO audit (received_at, filename, outcome, submission_id, original_hash, detail)
        VALUES (?, ?, ?, ?, ?, ?)
    """, (received_at, path.name, outcome, submission_id, original_hash, detail))
