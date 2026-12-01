const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const sourcePath = path.join(root, "content", "exercises.js");
const catalogPath = path.join(root, "content", "catalog.json");
const nonEmpty = value => typeof value === "string" && value.trim().length > 0;
const positiveInteger = value => Number.isInteger(value) && value > 0;
const isId = value => typeof value === "string" && /^[a-z][a-z0-9-]*$/.test(value);
const requiredFields = {
  doctype: [],
  tag: ["selector"],
  nonEmpty: ["selector"],
  titleEquals: ["value"],
  textEquals: ["selector", "value"],
  textContains: ["selector", "text"],
  minCount: ["selector", "n"],
  minTextLength: ["selector", "n"],
  attrPresent: ["selector", "attr"],
  anySelector: ["selectors"],
  minCountEitherList: ["n"],
  minListItems: ["selector", "n"],
  formattedCopy: []
};
const fieldValidators = {
  n: positiveInteger,
  selectors: value => Array.isArray(value) && value.length > 0 && value.every(nonEmpty)
};

function readContent() {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(sourcePath, "utf8"), context, { filename: sourcePath });
  return JSON.parse(JSON.stringify(context.window.HTMLK_CONTENT));
}

function orderedEntries(entries, label) {
  assert(Array.isArray(entries) && entries.length, label + " must contain entries.");
  const ids = new Set();
  const orders = new Set();
  for (const [index, entry] of entries.entries()) {
    const location = label + "[" + index + "]";
    assert(isId(entry?.id), location + " needs a valid ID.");
    assert(!ids.has(entry.id), location + " has duplicate ID " + entry.id + ".");
    assert(nonEmpty(entry.title), location + " needs a title.");
    assert(positiveInteger(entry.order) && entry.order <= entries.length && !orders.has(entry.order),
      location + " has invalid or duplicate order.");
    ids.add(entry.id);
    orders.add(entry.order);
  }
  return ids;
}

function validateCheck(check, location) {
  assert(check && Object.hasOwn(requiredFields, check.kind), location + " has an unknown check kind.");
  for (const field of requiredFields[check.kind]) {
    const isValid = fieldValidators[field] || nonEmpty;
    assert(isValid(check[field]), location + " has invalid or missing " + field + ".");
  }
  assert(check.textCheck === undefined || typeof check.textCheck === "boolean", location + " has invalid textCheck.");
  if (check.sourceRequired !== undefined) {
    assert(check.kind === "tag" && typeof check.sourceRequired === "boolean" && /^[a-z][a-z0-9-]*$/i.test(check.selector),
      location + " has invalid sourceRequired.");
  }
}

function validateContent(course) {
  assert(positiveInteger(course.version) && nonEmpty(course.project) && nonEmpty(course.description), "Invalid course metadata.");
  assert(course.concepts && Object.keys(course.concepts).length, "The course needs concepts.");
  const chapters = orderedEntries(course.chapters, "chapters");
  const exercises = orderedEntries(course.exercises, "exercises");
  const legacyIds = course.legacyExerciseIds;
  assert(Array.isArray(legacyIds) && legacyIds.length === 14 && new Set(legacyIds).size === legacyIds.length,
    "legacyExerciseIds must retain the 14 unique version-1 storage slots.");
  legacyIds.forEach((id, index) => {
    assert(exercises.has(id), "legacyExerciseIds[" + index + "] refers to unknown exercise " + id + ".");
  });

  for (const ex of course.exercises) {
    const location = "exercises/" + ex.id;
    assert(chapters.has(ex.chapterId), location + " refers to unknown chapter " + ex.chapterId + ".");
    assert(Array.isArray(ex.concepts) && ex.concepts.length, location + " needs a concept.");
    for (const concept of ex.concepts) {
      assert(Object.hasOwn(course.concepts, concept), location + " refers to unknown concept " + concept + ".");
    }
    assert(nonEmpty(ex.markdown) && typeof ex.starter === "string", location + " needs instructions and a starter.");
    if (ex.workedExample !== undefined) {
      assert(nonEmpty(ex.workedExample) && isId(ex.revision), location + " needs a worked example and a stable revision.");
    }
    if (ex.starterFromExerciseId !== undefined) {
      assert(ex.starterFromExerciseId !== ex.id && exercises.has(ex.starterFromExerciseId),
        location + " has an unknown or recursive starter source.");
    }
    assert(Array.isArray(ex.eval?.checks) && ex.eval.checks.length, location + " needs evaluation checks.");
    assert(typeof ex.eval.enforceText === "boolean", location + " has invalid enforceText.");
    ex.eval.checks.forEach((check, index) => {
      const checkLocation = location + "/checks[" + index + "]";
      validateCheck(check, checkLocation);
      if (check.kind === "formattedCopy") {
        assert(nonEmpty(ex.referenceMarkdown), checkLocation + " needs referenceMarkdown.");
      }
    });
  }
}

function createCatalog(course) {
  const { version, project, description, concepts } = course;
  const exercises = course.exercises.slice().sort((a, b) => a.order - b.order);
  const chapters = course.chapters.slice().sort((a, b) => a.order - b.order).map(chapter => ({
    ...chapter,
    exercises: exercises
      .filter(exercise => exercise.chapterId === chapter.id)
      .map(({ id, title, order, concepts }) => ({ id, title, order, concepts }))
  }));
  return { version, project, description, concepts, chapters };
}

function testValidation(course) {
  const fails = (change, message) => {
    const invalid = structuredClone(course);
    change(invalid);
    assert.throws(() => validateContent(invalid), message);
  };
  fails(data => { data.exercises[1].id = data.exercises[0].id; }, /exercises\[1\] has duplicate ID/);
  fails(data => { data.exercises[0].chapterId = "missing"; }, /ex01-basisstructuur refers to unknown chapter missing/);
  fails(data => { data.exercises[0].concepts = ["missing"]; }, /ex01-basisstructuur refers to unknown concept missing/);
  fails(data => { data.exercises[0].starterFromExerciseId = "missing"; }, /ex01-basisstructuur has an unknown or recursive starter source/);
  fails(data => { data.exercises[0].eval.checks[0].kind = "missing"; }, /checks\[0\] has an unknown check kind/);
  fails(data => { data.exercises[0].eval.checks[1].selector = ""; }, /checks\[1\] has invalid or missing selector/);
}

try {
  const course = readContent();
  validateContent(course);
  const expected = createCatalog(course);
  if (process.argv.includes("--write")) {
    const generated = JSON.stringify(expected, null, 2) + "\n";
    const current = fs.existsSync(catalogPath) ? fs.readFileSync(catalogPath, "utf8") : "";
    if (current.replace(/\r\n/g, "\n") !== generated) {
      fs.writeFileSync(catalogPath, current.includes("\r\n") ? generated.replace(/\n/g, "\r\n") : generated);
    }
  } else {
    const catalog = JSON.parse(fs.readFileSync(catalogPath, "utf8"));
    assert.deepEqual(catalog, expected, "catalog.json is out of date. Run node scripts/check-content.cjs --write.");
  }
  if (process.argv.includes("--self-test")) {
    testValidation(course);
    console.log("PASS CAT-01: invalid content specimens give exercise-specific errors");
  }
  console.log("PASS CAT-01: " + course.exercises.length + " exercises and their catalog agree");
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
