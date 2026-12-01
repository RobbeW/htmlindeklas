"""Command-line entry point for the private teacher workspace."""

import argparse
import json
import sys
from contextlib import closing
from pathlib import Path
from sqlite3 import Error as DatabaseError

from .intake import InvalidSubmission, connect_workspace, import_file
from .returns import export_feedback, export_history
from .review import approve_review, open_review, read_local_json, revise_review, save_review
from .rubric import DEFAULT_RUBRIC, propose


def paths_for_import(paths):
    for path in paths:
        if not path.is_dir():
            yield path
            continue
        yield from sorted(child for child in path.rglob("*")
                          if child.is_file() and not child.is_symlink() and child.suffix.lower() in (".pdf", ".zip"))


def main(argv=None):
    cli = argparse.ArgumentParser(description="Lokale intake, beoordeling en feedback voor HTML in de Klas")
    cli.add_argument("--workspace", type=Path, required=True, help="Besloten map buiten de website-repository")
    subcommands = cli.add_subparsers(dest="command", required=True)
    intake = subcommands.add_parser("import", help="Importeer losse bestanden of een klasmap met ZIP- en PDF-bestanden")
    intake.add_argument("paths", nargs="+", type=Path)
    subcommands.add_parser("list", help="Toon de ontvangen inzendingen")
    subcommands.add_parser("audit", help="Toon importmeldingen en conflicten")
    proposal = subcommands.add_parser("propose", help="Maak een lokaal rubricvoorstel voor één inzending")
    proposal.add_argument("submission_id")
    proposal.add_argument("--rubric", type=Path, default=DEFAULT_RUBRIC)
    review = subcommands.add_parser("review", help="Open de bron, criteria, kladfeedback en reviewgeschiedenis")
    review.add_argument("submission_id")
    review.add_argument("--revision", type=int)
    save = subcommands.add_parser("save-review", help="Bewaar beoordelingskeuzes en feedback uit een lokaal JSON-bestand")
    save.add_argument("submission_id")
    save.add_argument("edits", type=Path)
    approve = subcommands.add_parser("approve", help="Keur de huidige review en feedback expliciet goed")
    approve.add_argument("submission_id")
    approve.add_argument("--revision", type=int, required=True)
    approve.add_argument("--version", type=int, required=True)
    revise = subcommands.add_parser("revise", help="Open een afzonderlijke correctierevisie")
    revise.add_argument("submission_id")
    revise.add_argument("--from-revision", type=int, required=True)
    export = subcommands.add_parser("export-feedback", help="Maak lokale leerlingkopieën voor een klaslijst")
    export.add_argument("roster", type=Path)
    subcommands.add_parser("export-history", help="Toon de auditgegevens van gemaakte leerlingkopieën")
    args = cli.parse_args(argv)
    code = 0
    try:
        with closing(connect_workspace(args.workspace)) as db:
            if args.command == "import":
                result = [import_file(db, path) for path in paths_for_import(args.paths)]
                code = 2 if not result or any(row["outcome"] in ("issue", "conflict") for row in result) else 0
            elif args.command == "list":
                result = [dict(row) for row in db.execute("""
                    SELECT id, format, original_name, original_hash, received_at, manifest
                    FROM submissions ORDER BY received_at, id
                """)]
                for row in result:
                    row["manifest"] = json.loads(row["manifest"]) if row["manifest"] else None
            elif args.command == "audit":
                result = [dict(row) for row in db.execute("SELECT * FROM audit ORDER BY entry")]
            elif args.command == "propose":
                result = propose(db, args.submission_id, args.rubric)
            elif args.command == "review":
                result = open_review(db, args.submission_id, args.revision)
            elif args.command == "save-review":
                result = save_review(db, args.submission_id, read_local_json(args.edits))
            elif args.command == "approve":
                result = approve_review(db, args.submission_id, args.revision, args.version)
            elif args.command == "revise":
                result = revise_review(db, args.submission_id, args.from_revision)
            elif args.command == "export-feedback":
                result = export_feedback(db, read_local_json(args.roster))
                code = 2 if any(row["status"] == "issue" for row in result["learners"]) else 0
            else:
                result = export_history(db)
    except (InvalidSubmission, OSError, DatabaseError) as error:
        print(str(error), file=sys.stderr)
        return 2
    print(json.dumps(result, indent=2))
    return code


if __name__ == "__main__":
    raise SystemExit(main())
