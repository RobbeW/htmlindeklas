import json
import tempfile
import unittest
from contextlib import closing
from pathlib import Path
from unittest.mock import patch

from grading.intake import InvalidSubmission, connect_workspace, digest, import_file
from grading.returns import export_feedback, export_history
from grading.review import approve_review, open_review, revise_review, save_review
from test_grading import answer, archive, manifest_for


class PrivateReview(unittest.TestCase):
    def setUp(self):
        private = self.enterContext(tempfile.TemporaryDirectory())
        self.root = Path(private)
        self.workspace = self.root / "review"
        self.db = self.enterContext(closing(connect_workspace(self.workspace)))

    def submit(self, learner, source, state="draft", class_code="PILOT"):
        manifest = manifest_for(source, state)
        manifest["identity"] = {"classCode": class_code, "learnerCode": learner}
        file = self.root / (manifest["submissionId"] + ".zip")
        file.write_bytes(archive(source, manifest))
        return import_file(self.db, file)["submissionId"]

    def decisions(self, review):
        return {key: "met" if review["proposal"]["sourceState"] != "blank" else "missing"
                for key, value in review["decisions"].items() if value is None}

    def approve(self, submission_id, **edits):
        review = open_review(self.db, submission_id)
        saved = save_review(self.db, submission_id, {
            "revision": review["revision"], "version": review["version"], "decisions": self.decisions(review), **edits
        })
        return approve_review(self.db, submission_id, saved["revision"], saved["version"])

    def test_decisions_reopen_history_and_retries(self):
        source = answer("partial")
        submission_id = self.submit("FICTIEF-A", source)
        row = open_review(self.db, submission_id)
        self.assertEqual(row["source"].encode("utf-8"), source)
        self.assertEqual(row["proposalVersion"], row["proposal"]["reviewVersion"])
        self.assertEqual(row["manifest"]["source"]["sha256"], digest(source))
        self.assertEqual(row["feedback"]["strength"], "Je groepeert minstens drie ingrediënten in één lijst. Zo ziet je klasgenoot snel wat nodig is.")
        self.assertIn("Vul alt", row["feedback"]["nextStep"])
        with self.assertRaisesRegex(InvalidSubmission, "elk criterium"):
            approve_review(self.db, submission_id, 1, 1)

        updates = {
            "revision": 1, "version": 1, "decisions": {**self.decisions(row), "ingredients": "partly_met"},
            "mark": "7/10", "feedback": {"nextStep": "Beschrijf de kleuren op de afbeelding."},
            "internalNotes": "PRIVÉ SYNTHETISCH",
        }
        with patch("grading.review.record_event", side_effect=RuntimeError("Synthetic interruption")):
            with self.assertRaisesRegex(RuntimeError, "interruption"):
                save_review(self.db, submission_id, updates)
        self.assertEqual(open_review(self.db, submission_id)["version"], 1)
        saved = save_review(self.db, submission_id, updates)
        self.assertEqual(saved, save_review(self.db, submission_id, updates))
        with self.assertRaisesRegex(InvalidSubmission, "intussen gewijzigd"):
            save_review(self.db, submission_id, {**updates, "mark": "6/10"})
        with closing(connect_workspace(self.workspace)) as reopened:
            pending = open_review(reopened, submission_id)
        self.assertEqual(pending["decisions"]["ingredients"], "partly_met")
        self.assertIn("hoofdkop", pending["feedback"]["strength"])
        self.assertEqual(pending["feedback"]["nextStep"], "Beschrijf de kleuren op de afbeelding.")
        self.assertEqual(pending["mark"], "7/10")
        self.assertEqual(pending["internalNotes"], "PRIVÉ SYNTHETISCH")
        self.assertEqual([event["action"] for event in pending["history"]], ["opened", "saved"])

        final = approve_review(self.db, submission_id, 1, saved["version"])
        self.assertEqual(final, approve_review(self.db, submission_id, 1, saved["version"]))
        with self.assertRaisesRegex(InvalidSubmission, "correctierevisie"):
            save_review(self.db, submission_id, {"revision": 1, "version": saved["version"], "mark": "5/10"})
        child = revise_review(self.db, submission_id, 1)
        self.assertEqual(child, revise_review(self.db, submission_id, 1))
        self.assertEqual(child["revision"], 2)
        self.assertEqual(child["parentRevision"], 1)
        self.assertEqual(child["proposalVersion"], final["proposalVersion"])
        self.assertEqual(open_review(self.db, submission_id, 1)["status"], "approved")
        self.assertEqual(open_review(self.db, submission_id, 2)["status"], "draft")

    def test_feedback_for_complete_blank_and_starter(self):
        for learner, source, state, strength, step in (
            ("FULL", answer("complete"), "checked_pass", "genummerde lijst", "Voeg aan één stap"),
            ("EMPTY", b" \n\t ", "blank", "", "Begin met de basisstructuur"),
            ("STARTER", b"<!doctype html><html><head><title></title></head><body></body></html>", "draft", "",
             "Schrijf in de head een titel"),
            ("EMPTY-LISTS", b"<ul><li></li><li></li><li></li></ul><ol><li></li><li></li><li></li></ol>",
             "draft", "", "Controleer je basisstructuur."),
        ):
            with self.subTest(case=learner):
                sid = self.submit(learner, source, state)
                review = open_review(self.db, sid)
                if strength:
                    self.assertIn(strength, review["feedback"]["strength"])
                else:
                    self.assertEqual(review["feedback"]["strength"], "")
                self.assertIn(step, review["feedback"]["nextStep"])
    def test_class_export_decisions_privacy_recovery_and_corrections(self):
        approved = self.submit("OWN-LEARNER", answer("partial"))
        pending = self.submit("CLASSMATE-PRIVATE", answer("complete"))
        blank = self.submit("BLANK-OK", b" \n", "blank")
        first_choice = self.submit("TWO-ATTEMPTS", answer("partial"))
        self.submit("TWO-ATTEMPTS", answer("revised"))
        foreign = self.submit("OWN-LEARNER", answer("revised"), class_code="OTHER-CLASS")
        open_review(self.db, pending)
        self.approve(approved, mark="7/10", internalNotes="INTERNAL-PRIVATE",
                     feedback={"nextStep": "Voeg <li> & een stap toe."})
        self.approve(blank)
        self.approve(first_choice)
        self.approve(foreign, mark="FOREIGN-CLASS-GRADE")

        roster = {"classCode": "PILOT", "learners": [
            {"learnerCode": code} for code in ("OWN-LEARNER", "CLASSMATE-PRIVATE", "ABSENT", "TWO-ATTEMPTS", "BLANK-OK")
        ]}
        first = export_feedback(self.db, roster)
        rows = first["learners"]
        self.assertEqual([item["status"] for item in rows],
                         ["approved", "unapproved", "missing", "selection_required", "approved"])
        directory = Path(first["directory"])
        self.assertEqual(len(list(directory.glob("*.html"))), 2)
        original = directory / rows[0]["filename"]
        original_bytes = original.read_bytes()
        card = original_bytes.decode("utf-8")
        self.assertIn("OWN-LEARNER", card)
        self.assertIn("Beoordeling: 7/10", card)
        self.assertIn("Voeg &lt;li&gt; &amp; een stap toe.", card)
        for private in ("CLASSMATE-PRIVATE", "INTERNAL-PRIVATE", "FOREIGN-CLASS-GRADE", "answer.html", "proposalVersion"):
            self.assertNotIn(private, card)
        blank_card = (directory / rows[4]["filename"]).read_text(encoding="utf-8")
        self.assertNotIn("Dit gaat goed", blank_card)
        self.assertIn("Begin met de basisstructuur", blank_card)
        self.assertEqual(export_feedback(self.db, roster)["learners"][0]["export"], "unchanged")
        self.assertEqual(len(export_history(self.db)), 2)

        original.unlink()
        with patch("grading.returns.learner_copy", side_effect=AssertionError("Must reuse the exported bytes")):
            self.assertEqual(export_feedback(self.db, roster)["learners"][0]["export"], "written")
        self.assertEqual(original.read_bytes(), original_bytes)
        self.assertEqual(len(export_history(self.db)), 2)

        revise_review(self.db, approved, 1)
        self.assertEqual(export_feedback(self.db, roster)["learners"][0]["status"], "unapproved")
        self.approve(approved, mark="8/10", feedback={"nextStep": "Maak de derde stap concreter."})
        roster["learners"][3]["submissionId"] = first_choice
        returned = export_feedback(self.db, roster)["learners"]
        corrected = (directory / returned[0]["filename"]).read_text(encoding="utf-8")
        self.assertIn("Feedbackrevisie 2", corrected)
        self.assertIn("Maak de derde stap concreter.", corrected)
        self.assertIn("8/10", corrected)
        self.assertNotEqual(returned[0]["filename"], rows[0]["filename"])
        self.assertEqual(original.read_bytes(), original_bytes)
        self.assertEqual(returned[3]["status"], "approved")
        self.assertEqual({event["sha256"] for event in export_history(self.db) if event["submission_id"] == approved},
                         {digest(original_bytes), digest(corrected.encode("utf-8"))})

    def test_class_export_continues_when_one_existing_file_differs(self):
        one = self.submit("ONE", answer("partial"))
        two = self.submit("TWO", answer("revised"))
        self.approve(one)
        self.approve(two)
        single = {"classCode": "PILOT", "learners": [{"learnerCode": "ONE"}]}
        exported = export_feedback(self.db, single)
        file = Path(exported["directory"]) / exported["learners"][0]["filename"]
        file.write_text("external edit", encoding="utf-8")
        mixed = {**single, "learners": [{"learnerCode": "ONE"}, {"learnerCode": "TWO"}]}
        self.assertEqual([row["status"] for row in export_feedback(self.db, mixed)["learners"]], ["issue", "approved"])
        self.assertEqual(file.read_text(encoding="utf-8"), "external edit")
        self.assertEqual(len(export_history(self.db)), 2)
