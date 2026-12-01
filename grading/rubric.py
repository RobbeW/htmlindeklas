"""Derive source evidence for the versioned recipe rubric without rendering HTML."""

import json
import re
from dataclasses import dataclass, field
from html.parser import HTMLParser
from pathlib import Path

from .intake import digest, parse_submission, require, utc_now


DEFAULT_RUBRIC = Path(__file__).with_name("rubrics") / "ex10-recept-rubric-v1.json"
VOID = set("area base br col embed hr img input link meta param source track wbr".split())
IGNORED = {"script", "style", "template"}
TEXT_TAGS = {"title", "h1", "h2", "p", "li"}


@dataclass
class Tag:
    name: str
    line: int
    attrs: dict
    in_head: bool
    children: list = field(default_factory=list)
    text: list = field(default_factory=list)

    def excerpt(self):
        return " ".join("".join(self.text).split())[:120]


class ReadingLimit(Exception):
    pass


class SourceReader(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack = []
        self.tags = []
        self.closing = set()
        self.doctype_line = None

    def handle_decl(self, decl):
        if self.doctype_line is None and decl.strip().lower() == "doctype html":
            self.doctype_line = self.getpos()[0]

    def handle_starttag(self, name, attrs):
        if len(self.stack) >= 128:
            raise ReadingLimit
        if name == "li":
            for index in range(len(self.stack) - 1, -1, -1):
                if self.stack[index].name in ("ol", "ul"):
                    if len(self.stack) > index + 1 and self.stack[index + 1].name == "li":
                        del self.stack[index + 1:]
                    break
        if name == "body" and any(tag.name == "head" for tag in self.stack):
            self.handle_endtag("head", explicit=False)
        in_head = name == "head" or any(tag.name == "head" for tag in self.stack)
        tag = Tag(name, self.getpos()[0], dict(attrs), in_head)
        if not any(parent.name in IGNORED for parent in self.stack) and name not in IGNORED:
            self.tags.append(tag)
            if self.stack:
                self.stack[-1].children.append(tag)
        if name not in VOID:
            self.stack.append(tag)

    def handle_startendtag(self, name, attrs):
        self.handle_starttag(name, attrs)
        if name not in VOID:
            self.handle_endtag(name, explicit=False)

    def handle_endtag(self, name, explicit=True):
        ignored = any(tag.name in IGNORED for tag in self.stack)
        for index in range(len(self.stack) - 1, -1, -1):
            if self.stack[index].name == name:
                if explicit and not ignored:
                    self.closing.add(name)
                del self.stack[index:]
                return

    def handle_data(self, data):
        for tag in reversed(self.stack):
            if tag.name in IGNORED:
                break
            if tag.name in TEXT_TAGS:
                tag.text.append(data)
                break

    def first(self, name, in_head=False):
        return next((tag for tag in self.tags if tag.name == name and tag.in_head == in_head), None)

    def list_with_items(self, name):
        lists = [tag for tag in self.tags if tag.name == name and not tag.in_head]
        direct = lambda tag: [child for child in tag.children if child.name == "li"]
        best = max(lists, key=lambda tag: len(direct(tag)), default=None)
        return best, direct(best) if best is not None else []


def source_evidence(source, browser_check):
    reader = SourceReader()
    incomplete = False
    try:
        reader.feed(source)
        reader.close()
    except ReadingLimit:
        incomplete = True
    all_document_tags = ("html", "head", "body")
    open_tags = {tag.name: tag.line for tag in reader.tags if tag.name in all_document_tags}
    document = (reader.doctype_line is not None and
                all(name in open_tags and name in reader.closing for name in all_document_tags))
    title = reader.first("title", in_head=True)
    h1, h2, intro = (reader.first(name) for name in ("h1", "h2", "p"))
    image = reader.first("img")
    ingredient_list, ingredients = reader.list_with_items("ul")
    step_list, steps = reader.list_with_items("ol")

    def text(tag):
        return tag.excerpt() if tag else ""

    def record(tag):
        return {"line": tag.line, "text": text(tag)} if tag else None

    def attr(name):
        return (image.attrs.get(name) or "").strip() if image else ""

    candidates = {
        "document": (document, {
            "doctypeLine": reader.doctype_line, "openingLines": open_tags,
            "missingEndTags": [name for name in all_document_tags if name not in reader.closing],
        }),
        "tab_title": (bool(text(title)), record(title)),
        "headings": (bool(text(h1) and text(h2)), {"h1": record(h1), "h2": record(h2)}),
        "intro": (bool(text(intro)), record(intro)),
        "image_source": (bool(attr("src")), {"line": image.line if image else None, "src": attr("src")[:180]}),
        "image_alt": (bool(attr("alt")), {"line": image.line if image else None, "alt": attr("alt")[:180]}),
        "ingredients": (len(ingredients) >= 3, {
            "line": ingredient_list.line if ingredient_list else None, "directItems": len(ingredients)}),
        "steps": (len(steps) >= 3, {"line": step_list.line if step_list else None, "directItems": len(steps)}),
    }
    teacher_evidence = {
        "syntax_review": {
            "browserDiagnostics": [item for item in (browser_check or {}).get("diagnostics", []) if item["category"] == "syntax"],
            "browserCheckAvailable": browser_check is not None,
        },
        "structure_quality": {"h1": record(h1), "h2": record(h2), "intro": record(intro)},
        "image_quality": {"line": image.line if image else None, "alt": attr("alt")[:180]},
        "instructions_quality": {"ingredients": [record(item) for item in ingredients[:8]], "steps": [record(item) for item in steps[:8]]},
    }
    outcomes = {
        key: {"status": "met" if met else ("inspect" if incomplete else "missing"), "evidence": evidence}
        for key, (met, evidence) in candidates.items()
    }
    outcomes.update({key: {"status": "teacher_review", "evidence": evidence} for key, evidence in teacher_evidence.items()})
    return outcomes, incomplete


def propose(connection, submission_id, rubric_path=DEFAULT_RUBRIC):
    submission = connection.execute("SELECT * FROM submissions WHERE id=?", (submission_id,)).fetchone()
    require(submission is not None, "Onbekende inzending.")
    require(submission["format"] == "zip", "Legacy PDF: laat het zichtbare bewijs door de leerkracht beoordelen.")
    evidence = parse_submission(submission["original"])
    m = evidence.manifest
    try:
        rubric = json.loads(Path(rubric_path).read_text(encoding="utf-8"))
    except (OSError, UnicodeError, json.JSONDecodeError) as error:
        require(False, f"Rubric kon niet worden gelezen: {error}")
    require(isinstance(rubric, dict) and rubric.get("revision") == m["rubricRevision"]
            and rubric.get("exerciseRevision") == m["exerciseRevision"] and rubric.get("exerciseId") == m["exerciseId"],
            "De rubric is niet gebonden aan de opdrachtrevisie en het manifest.")
    outcomes, incomplete = source_evidence(evidence.source, m["check"])
    criteria = rubric.get("criteria")
    require(isinstance(criteria, list) and all(isinstance(item, dict) and isinstance(item.get("id"), str)
            and isinstance(item.get("label"), str) and item["label"].strip() for item in criteria), "Ongeldige rubriccriteria.")
    require(len(criteria) == len(outcomes) and {item["id"] for item in criteria} == set(outcomes),
            "Rubric v1 verwacht de vastgelegde criterium-ID's, elk eenmaal.")
    require(all(item.get("kind") == ("teacher" if outcomes[item["id"]]["status"] == "teacher_review" else "deterministic")
                for item in criteria), "Rubric v1 verwacht de vastgelegde beoordelingswijze per criterium.")

    rubric_hash = digest(json.dumps(rubric, sort_keys=True, ensure_ascii=False).encode("utf-8"))
    review_version = digest((m["source"]["sha256"] + rubric_hash).encode("ascii"))
    suggestion = {
        "submissionId": submission_id, "exerciseRevision": m["exerciseRevision"], "rubricRevision": rubric["revision"],
        "sourceSha256": m["source"]["sha256"], "rubricSha256": rubric_hash, "reviewVersion": review_version,
        "sourceState": m["state"], "readingLimitReached": incomplete,
        "criteria": [{**item, **outcomes[item["id"]]} for item in criteria],
    }
    with connection:
        connection.execute("INSERT OR IGNORE INTO proposals VALUES (?, ?, ?, ?)",
                           (submission_id, review_version, utc_now(), json.dumps(suggestion, ensure_ascii=False)))
    return suggestion
