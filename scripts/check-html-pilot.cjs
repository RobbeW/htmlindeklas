const assert = require("node:assert/strict");
const { execFile } = require("node:child_process");
const { createHash } = require("node:crypto");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { promisify } = require("node:util");
const { packPublic, verifyPublic } = require("./check-public-site.cjs");
const { launchBrowser, openWorkspace, origin } = require("./check-html-workspace.cjs");

const root = path.resolve(__dirname, "..");
const fixtures = path.join(root, "tests", "fixtures", "html");
const run = promisify(execFile);
const classCode = "QA-FICTIEF";
const hash = source => createHash("sha256").update(source, "utf8").digest("hex");

async function checkBundles(work) {
  const clean = path.join(work, "public");
  const rejected = path.join(work, "rejected");
  const count = await packPublic(clean);
  assert.equal(await verifyPublic(clean), count);
  await packPublic(rejected);
  const privateFixture = path.join(rejected, "assets", "learning", "private-feedback.json");
  await fs.copyFile(path.join(fixtures, "publication", "private-feedback.json"), privateFixture);
  await assert.rejects(verifyPublic(rejected), /Unexpected public entry: assets\/learning\/private-feedback\.json/);
  await fs.unlink(privateFixture);
  await fs.unlink(path.join(rejected, "content", "formularium", "topics.js"));
  await assert.rejects(verifyPublic(rejected), /Missing public file: content\/formularium\/topics\.js/);
  console.log("PASS REL-01: clean bundle, rejected private fixture and rejected missing formularium");
  return clean;
}

async function makeSubmissions(browser, bundle, work) {
  const { context, page, exercise, setCode, load, check, success, feedback } = await openWorkspace(browser, {}, bundle);
  const dialog = page.locator("#submission-dialog");
  const confirm = page.locator("#submission-confirm");
  const repeat = page.locator("#submission-repeat");
  const finishDownload = async (control, filename) => {
    const [download] = await Promise.all([page.waitForEvent("download"), control.press("Enter")]);
    const local = path.join(work, filename + ".zip");
    await download.saveAs(local);
    await page.waitForFunction(() => document.getElementById("submission-message").textContent.includes("Download aangevraagd"));
    return { file:local, name:download.suggestedFilename() };
  };
  const review = async (learner, state) => {
    await page.locator("#open-submission").press("Enter");
    await dialog.waitFor();
    assert.match(await page.locator("#submission-state").innerText(), state);
    await page.locator("#submission-class").fill(classCode);
    await page.locator("#submission-learner").fill(learner);
  };
  const close = async () => {
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state:"hidden" });
  };
  const sample = async name => (await fs.readFile(path.join(fixtures, "pilot", "answer-" + name + ".html"), "utf8")).replace(/\r\n/g, "\n");
  try {
    await page.goto(origin + "/en.html");
    assert.match(await page.locator("main h1").innerText(), /HTML/i);
    await page.goto(origin + "/");
    await page.locator('a[href="platform.html?lang=nl"]').first().click();
    await page.locator(".CodeMirror").waitFor();
    await exercise(10).click();
    await page.locator("#exercise-reference").press("Enter");
    await page.getByRole("dialog", { name:"HTML-formularium" }).waitFor();
    await page.keyboard.press("Escape");
    await page.locator("#help-modal").waitFor({ state:"hidden" });

    const polished = await sample("complete");
    await setCode(polished);
    await check();
    await success.waitFor();
    await page.keyboard.press("Escape");
    await page.locator("#confirm-modal").waitFor({ state:"hidden" });
    await load();
    await exercise(10).click();
    assert.equal(await page.locator(".CodeMirror").evaluate(element => element.CodeMirror.getValue()), polished);
    await review("QA-POLISHED", /^Controle geslaagd$/);
    assert.equal(await page.locator("#submission-source").textContent(), polished);
    await page.evaluate(() => {
      const download = window.HTMLKSubmission.download;
      window.HTMLKSubmission.download = (...args) => {
        window.HTMLKSubmission.download = download;
        throw new Error("Synthetic download interruption");
      };
    });
    await confirm.press("Enter");
    await page.waitForFunction(() => document.getElementById("submission-message").textContent.includes("is mislukt"));
    const first = await finishDownload(repeat, "polished");
    assert.match(first.name, /^HTML-ex10-[0-9a-f-]+\.zip$/);
    await close();

    const changed = polished.replace("Vegetarische kapsalon voor twee", "Kapsalon voor vier");
    assert.notEqual(changed, polished);
    await setCode(changed);
    await review("QA-DRAFT", /Gewijzigd sinds je laatste controle/);
    await page.locator("#submission-older").selectOption(first.name.slice("HTML-ex10-".length, -4));
    await repeat.waitFor();
    const earlier = await finishDownload(repeat, "polished-repeat");
    assert.equal(earlier.name, first.name);
    assert.deepEqual(await fs.readFile(earlier.file), await fs.readFile(first.file));
    const draft = await finishDownload(confirm, "draft");
    assert.notEqual(draft.name, first.name);
    await close();

    const partial = await sample("partial");
    await setCode(partial);
    await check();
    assert.match(await feedback(), /attribuut alt/);
    assert.match(await feedback(), /één ol met minstens 3/);
    await review("QA-PARTIAL", /^Controle vraagt aanpassingen$/);
    const second = await finishDownload(confirm, "partial");
    return { polished, partial, changed, first:first.file, repeat:earlier.file, second:second.file, draft:draft.file };
  } finally {
    await context.close();
  }
}

async function gradeAndReturn(work, samples) {
  const workspace = path.join(work, "teacher");
  const cli = async (...argv) => {
    const { stdout } = await run(process.env.HTMLK_PYTHON_PATH || "python", [
      "-B", "-m", "grading", "--workspace", workspace, ...argv
    ], { cwd:root, maxBuffer:8 * 1024 * 1024 });
    return JSON.parse(stdout);
  };
  const [polished, duplicate, partial, draft] = await cli("import", samples.first, samples.repeat, samples.second, samples.draft);
  assert.deepEqual([polished, duplicate, partial, draft].map(item => item.outcome), ["imported", "duplicate", "imported", "imported"]);
  const roster = path.join(work, "roster.json");
  await fs.writeFile(roster, JSON.stringify({
    classCode,
    learners:["QA-POLISHED", "QA-PARTIAL", "QA-DRAFT", "QA-MISSING"].map(learnerCode => ({ learnerCode }))
  }));
  const initialDraft = await cli("review", draft.submissionId);
  assert.equal(initialDraft.source, samples.changed);
  assert.equal(initialDraft.manifest.state, "draft");
  assert.equal(initialDraft.manifest.check, null);
  const summaries = [];
  for (const [result, source, state] of [
    [polished, samples.polished, "checked_pass"], [partial, samples.partial, "checked_fail"]
  ]) {
    const proposal = await cli("propose", result.submissionId);
    const id = result.submissionId;
    const opened = await cli("review", id);
    assert.equal(opened.source, source);
    assert.equal(opened.manifest.state, state);
    assert.equal(opened.manifest.check.sourceSha256, hash(source));
    assert.equal(proposal.sourceSha256, hash(source));
    assert.equal(opened.proposalVersion, proposal.reviewVersion);
    assert.deepEqual(opened.proposal, proposal);
    const missing = proposal.criteria.filter(item => item.status === "missing").map(item => item.id);
    const full = state === "checked_pass";
    assert.deepEqual(missing, full ? [] : ["image_alt", "steps"]);
    assert.match(opened.feedback.strength, full ? /genummerde lijst/ : /drie ingrediënten/);
    assert.match(opened.feedback.nextStep, full ? /Voeg aan één stap/ : /Vul alt/);
    assert.equal((await cli("export-feedback", roster)).learners.find(item => item.submissionId === id).status, "unapproved");
    const edits = path.join(work, "edits.json");
    const decisions = Object.fromEntries(Object.entries(opened.decisions).filter(([, value]) => value === null)
      .map(([key]) => [key, full ? "met" : "partly_met"]));
    if (!full) decisions.steps = "partly_met";
    const wording = "Voeg een korte beschrijving toe aan alt op je <img>-tag.";
    await fs.writeFile(edits, JSON.stringify({
      revision:opened.revision, version:opened.version, decisions, mark:full ? "9/10" : "6/10",
      internalNotes:"PRIVATE-TEACHER-ONLY", ...(full ? {} : { feedback:{ nextStep:wording } })
    }));
    const saved = await cli("save-review", id, edits);
    const reopened = await cli("review", id);
    assert.equal(reopened.version, saved.version);
    assert.equal(reopened.source, source);
    if (!full) assert.equal(reopened.decisions.steps, "partly_met");
    const approved = await cli("approve", id, "--revision", String(saved.revision), "--version", String(saved.version));
    assert.equal(approved.status, "approved");
    summaries.push({ sourceSha256:hash(source), state, revision:approved.revision, missing, wording });
  }
  const exported = await cli("export-feedback", roster);
  assert.deepEqual(exported.learners.map(item => item.status), ["approved", "approved", "unapproved", "missing"]);
  assert.equal((await cli("export-feedback", roster)).learners[0].export, "unchanged");
  assert.equal((await cli("export-history")).length, 2);
  assert.equal((await fs.readdir(exported.directory)).length, 2);
  const [first, second] = exported.learners.slice(0, 2);
  const polishedCard = await fs.readFile(path.join(exported.directory, first.filename), "utf8");
  const partialCard = await fs.readFile(path.join(exported.directory, second.filename), "utf8");
  for (const [card, name, peer] of [[polishedCard, "QA-POLISHED", "QA-PARTIAL"], [partialCard, "QA-PARTIAL", "QA-POLISHED"]]) {
    assert(card.includes(name) && card.includes("Feedbackrevisie 1"));
    for (const hidden of [peer, "QA-FICTIEF", "PRIVATE-TEACHER-ONLY", "sourceSha256", "answer.html"]) {
      assert(!card.includes(hidden), hidden);
    }
  }
  assert(partialCard.includes("alt op je &lt;img&gt;-tag"));
  return { cards:[polishedCard, partialCard], summaries, partialWording:summaries[1].wording };
}

async function inspectCards(browser, returned, evidence) {
  for (const [index, card] of returned.cards.entries()) {
    const viewport = index === 0 ? { width:1280, height:800 } : { width:375, height:812 };
    const context = await browser.newContext({ viewport, reducedMotion:"reduce" });
    try {
      const page = await context.newPage();
      const url = "https://learner-copy.test/feedback.html";
      const requests = [];
      await context.route("**/*", route => {
        requests.push(route.request().url());
        return route.request().url() === url ? route.fulfill({ contentType:"text/html; charset=utf-8", body:card }) : route.abort();
      });
      await page.goto(url);
      assert.equal(await page.locator("h1").innerText(), "Feedback op je receptenpagina");
      await page.getByRole("heading", { name:"Dit gaat goed" }).waitFor();
      await page.getByRole("heading", { name:"Jouw volgende stap" }).waitFor();
      if (index === 1) assert(await page.getByText(returned.partialWording, { exact:true }).isVisible());
      assert.equal(await page.locator("script,img,iframe").count(), 0);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.deepEqual(requests, [url]);
      if (evidence) {
        const name = index === 0 ? "polished" : "partial";
        await page.screenshot({ path:path.join(evidence, name + "-feedback.png"), fullPage:true });
      }
    } finally {
      await context.close();
    }
  }
}

async function main() {
  if (process.argv.includes("--help")) {
    console.log("Usage: node scripts/check-html-pilot.cjs");
    console.log("Requires Python 3.11+, Playwright and Chromium. See scripts/check-html-workspace.cjs --help for browser options.");
    console.log("HTMLK_PYTHON_PATH selects a Python executable. HTMLK_EVIDENCE_DIR saves synthetic feedback screenshots and hashes.");
    return;
  }
  const parent = await fs.realpath(os.tmpdir());
  const work = await fs.mkdtemp(path.join(parent, "htmlk-pilot-"));
  const evidence = process.env.HTMLK_EVIDENCE_DIR;
  try {
    if (evidence) await fs.mkdir(evidence, { recursive:true });
    const bundle = await checkBundles(work);
    const browser = await launchBrowser();
    try {
      const samples = await makeSubmissions(browser, bundle, work);
      console.log("PASS REL-01: packaged English and Dutch entry points, pilot reference and submission download");
      const returned = await gradeAndReturn(work, samples);
      await inspectCards(browser, returned, evidence);
      if (evidence) await fs.writeFile(path.join(evidence, "pilot-summary.json"), JSON.stringify(returned.summaries, null, 2) + "\n");
      console.log("PASS QA-02: polished and partial editor-to-feedback flows, changed draft, retry, duplicate and private return");
    } finally {
      await browser.close();
    }
  } finally {
    const resolved = await fs.realpath(work);
    assert.equal(path.relative(parent, path.dirname(resolved)), "");
    assert(path.basename(resolved).startsWith("htmlk-pilot-"));
    await fs.rm(resolved, { recursive:true });
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
