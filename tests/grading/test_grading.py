import io
import json
import tempfile
import unittest
import uuid
import zipfile
from contextlib import closing, redirect_stdout
from pathlib import Path

from grading.__main__ import main
from grading.intake import ENTRY_LIMITS, InvalidSubmission, connect_workspace, digest, import_file, parse_submission
from grading.rubric import DEFAULT_RUBRIC, propose


FIXTURES = Path(__file__).resolve().parents[1] / "fixtures" / "html" / "pilot"
PDF = b"%PDF-1.4\n% synthetic envelope for intake tests\n%%EOF\n"


def answer(name):
    return (FIXTURES / f"answer-{name}.html").read_bytes()


def manifest_for(source, state="draft"):
    manifest = json.loads((FIXTURES / "submission-revised.json").read_text(encoding="utf-8"))
    manifest["submissionId"] = str(uuid.uuid4())
    manifest["identity"] = {"classCode": "TEST", "learnerCode": "FICTIEF-é"}
    manifest["state"] = state
    manifest["source"].update(sha256=digest(source), byteLength=len(source))
    if state.startswith("checked_"):
        manifest["check"].update(outcome=state.removeprefix("checked_"), sourceSha256=digest(source))
    else:
        manifest["check"] = None
    return manifest


def archive(source, manifest, *, extra=None, compression=zipfile.ZIP_STORED):
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", compression=compression) as bundle:
        bundle.writestr("answer.html", source)
        bundle.writestr("manifest.json", json.dumps(manifest, ensure_ascii=False))
        bundle.writestr("review.pdf", PDF)
        if extra:
            bundle.writestr(extra, b"Unexpected")
    return buffer.getvalue()


class TeacherWorkflow(unittest.TestCase):
    def setUp(self):
        private = self.enterContext(tempfile.TemporaryDirectory())
        self.root = Path(private)
        self.incoming = self.root / "incoming"
        self.incoming.mkdir()
        self.workspace = self.root / "review"
        self.db = self.enterContext(closing(connect_workspace(self.workspace)))

    def file(self, name, data):
        path = self.incoming / name
        path.write_bytes(data)
        return path

    def import_archive(self, name, source, state="draft"):
        manifest = manifest_for(source, state)
        result = import_file(self.db, self.file(name + ".zip", archive(source, manifest)))
        self.assertEqual(result["outcome"], "imported")
        return manifest["submissionId"]

    def test_exact_bytes_repeats_and_conflicts(self):
        source = b"\xef\xbb\xbf" + "<p> Crème &amp; sla </p>\r\n".encode("utf-8")
        manifest = manifest_for(source)
        original = archive(source, manifest)
        conflict_source = source + b" "
        conflict = archive(conflict_source, {
            **manifest, "source": {**manifest["source"], "sha256": digest(conflict_source),
                                    "byteLength": len(conflict_source)},
        })
        first = self.file("original.zip", original)
        repacked = self.file("packed.zip", archive(source, manifest, compression=zipfile.ZIP_DEFLATED))
        second = self.file("conflict.zip", conflict)
        self.assertEqual([import_file(self.db, path)["outcome"] for path in (first, first, repacked, second, second)],
                         ["imported", "duplicate", "duplicate", "conflict", "conflict"])
        row = self.db.execute("SELECT * FROM submissions").fetchone()
        self.assertEqual(row["original"], original)
        self.assertEqual(row["original_hash"], digest(original))
        with zipfile.ZipFile(io.BytesIO(row["original"])) as bundle:
            self.assertEqual(bundle.read("answer.html"), source)
        self.assertEqual(self.db.execute("SELECT original FROM conflicts").fetchone()["original"], conflict)
        events = list(self.db.execute("SELECT * FROM audit ORDER BY entry"))
        self.assertEqual([event["filename"] for event in events],
                         ["original.zip", "original.zip", "packed.zip", "conflict.zip", "conflict.zip"])
        self.assertEqual({event["submission_id"] for event in events}, {manifest["submissionId"]})

    def test_invalid_packages_report_issue_and_keep_other_imports(self):
        source = answer("partial")
        manifest = manifest_for(source, "checked_fail")
        cases = {
            "unknown.zip": archive(source, {**manifest, "exerciseRevision": "unknown"}),
            "extra.zip": archive(source, manifest, extra="extra.txt"),
            "missing.zip": b"not a zip",
            "truncated.pdf": b"%PDF-1.4",
            "long.zip": archive(b"x" * (ENTRY_LIMITS["answer.html"] + 1), manifest),
            "wrong-source.zip": archive(source + b" ", manifest),
            "wrong-check.zip": archive(source, {**manifest, "check": {**manifest["check"], "sourceSha256": "0" * 64}}),
            "unsupported.zip": archive(source, {**manifest, "schemaVersion": 2}),
        }
        for name, payload in cases.items():
            path = self.file(name, payload)
            for attempt in range(2):
                with self.subTest(name=name, attempt=attempt):
                    result = import_file(self.db, path)
                    self.assertEqual(result["outcome"], "issue")
                    self.assertTrue(result["detail"])
        self.assertEqual(self.db.execute("SELECT COUNT(*) FROM submissions").fetchone()[0], 0)
        self.assertEqual(self.db.execute("SELECT COUNT(*) FROM audit").fetchone()[0], 2 * len(cases))
        self.assertEqual(self.db.execute("SELECT original_hash FROM audit WHERE filename='extra.zip'").fetchone()[0],
                         digest(cases["extra.zip"]))
        blank = " \ufeff\t\n\u00a0".encode("utf-8")
        self.assertEqual(parse_submission(archive(blank, manifest_for(blank, "blank"))).source.encode("utf-8"), blank)
        self.assertEqual(parse_submission(archive(b"\x1c", manifest_for(b"\x1c"))).manifest["state"], "draft")

    def test_class_batch_cli_handles_legacy_and_reports_invalid(self):
        source = answer("revised")
        self.file("a.zip", archive(source, manifest_for(source, "checked_pass")))
        self.file("b.pdf", PDF)
        self.file("c.zip", b"broken")
        self.file("unrelated.txt", b"ignored class note")
        args = ["--workspace", str(self.workspace)]
        with redirect_stdout(io.StringIO()) as output:
            self.assertEqual(main([*args, "import", str(self.incoming)]), 2)
        results = json.loads(output.getvalue())
        self.assertEqual([row["outcome"] for row in results], ["imported", "legacy", "issue"])
        self.assertIn("bronbytes onbekend", results[1]["detail"])
        with redirect_stdout(io.StringIO()) as output:
            self.assertEqual(main([*args, "list"]), 0)
        listed = json.loads(output.getvalue())
        self.assertEqual({row["format"] for row in listed}, {"zip", "legacy_pdf"})
        with self.assertRaisesRegex(InvalidSubmission, "Legacy PDF"):
            propose(self.db, results[1]["submissionId"])

    def test_rubric_calibrates_independent_evidence(self):
        complete = answer("complete")
        partial = answer("partial")
        revised = answer("revised")
        valid_alternative = revised.replace(b"</li>", b"").replace(b"<h1>", b"<h1><em>").replace(b"</h1>", b"</em></h1>")
        borderline = partial.replace(b"</head>", b"").replace(b"<p>", b"<p><strong>")
        expectations = {
            "complete": (complete, set()),
            "partial": (partial, {"image_alt", "steps"}),
            "revised": (revised, set()),
            "alternative": (valid_alternative, set()),
            "borderline": (borderline, {"document", "image_alt", "steps"}),
        }
        for name, (source, missing) in expectations.items():
            with self.subTest(name=name):
                id = self.import_archive(name, source)
                proposal = propose(self.db, id)
                criteria = {item["id"]: item for item in proposal["criteria"]}
                self.assertEqual({key for key, item in criteria.items() if item["status"] == "missing"}, missing)
                self.assertEqual({key for key, item in criteria.items() if item["status"] == "teacher_review"},
                                 {"syntax_review", "structure_quality", "image_quality", "instructions_quality"})
                self.assertEqual(criteria["ingredients"]["evidence"]["directItems"], 3)
                self.assertEqual(criteria["steps"]["evidence"]["directItems"], 2 if "steps" in missing else 3)
                self.assertEqual(proposal["sourceSha256"], digest(source))
                self.assertFalse(proposal["readingLimitReached"])

    def test_rubric_revision_uses_source_and_rubric_fingerprints(self):
        source = answer("revised")
        manifest = manifest_for(source, "checked_pass")
        manifest["check"]["diagnostics"] = [{"category": "syntax", "code": "synthetic", "line": 2}]
        result = import_file(self.db, self.file("checked.zip", archive(source, manifest)))
        submission_id = result["submissionId"]
        initial = propose(self.db, submission_id)
        self.assertEqual(initial, propose(self.db, submission_id))
        syntax = next(item for item in initial["criteria"] if item["id"] == "syntax_review")
        self.assertEqual(syntax["evidence"]["browserDiagnostics"], manifest["check"]["diagnostics"])

        rubric = json.loads(DEFAULT_RUBRIC.read_text(encoding="utf-8"))
        rubric["criteria"][0]["label"] += " (verduidelijkt)"
        changed_path = self.file("changed.json", json.dumps(rubric).encode("utf-8"))
        changed = propose(self.db, submission_id, changed_path)
        self.assertNotEqual(initial["reviewVersion"], changed["reviewVersion"])
        self.assertEqual(initial["sourceSha256"], changed["sourceSha256"])
        rubric["revision"] = "unknown"
        unknown_path = self.file("unknown.json", json.dumps(rubric).encode("utf-8"))
        with self.assertRaisesRegex(InvalidSubmission, "niet gebonden"):
            propose(self.db, submission_id, unknown_path)
        self.assertEqual(self.db.execute("SELECT COUNT(*) FROM proposals").fetchone()[0], 2)


if __name__ == "__main__":
    unittest.main()
