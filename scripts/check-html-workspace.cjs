const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const origin = "https://htmlindeklas.test";
const evidence = process.env.HTMLK_EVIDENCE_DIR;
const contentTypes = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".png": "image/png"
};

function documentWith(body, title = "Voorbeeld") {
  return "<!DOCTYPE html>\n<html><head><title>" + title + "</title></head>\n<body>" + body + "</body></html>";
}

async function downloadHtml(page) {
  await page.evaluate(() => { delete window.showSaveFilePicker; });
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.locator("#save-html-file").click()
  ]);
  return { filename:download.suggestedFilename(), source:await fs.readFile(await download.path(), "utf8") };
}

async function openWorkspace(browser, options = {}, siteRoot = root, showLaunch = false) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    acceptDownloads: true,
    ...options
  });
  if (!showLaunch) {
    await context.addInitScript(() => {
      try { sessionStorage.setItem("htmlk-launch-seen", "1"); } catch {}
    });
  }
  await context.route("**/*", async route => {
    const url = new URL(route.request().url());
    const requestPath = url.pathname === "/" ? "/index.html" : url.pathname;
    const file = path.resolve(siteRoot, "." + requestPath);
    const relative = path.relative(siteRoot, file).split(path.sep).join("/");
    if (url.origin !== origin || !/^(?:(?:index|en|platform)\.html$|favicon\.png$|assets\/(?:vendor|js|css|learning)\/|content\/(?:exercises\.js$|formularium\/))/.test(relative)) {
      await route.abort();
      return;
    }
    await route.fulfill({ path: file, contentType: contentTypes[path.extname(file)] });
  });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  const exercise = number => page.locator("#exercise-progress button").nth(number - 1);
  const editor = page.locator(".CodeMirror");
  const setCode = source => editor.evaluate((element, value) => element.CodeMirror.setValue(value), source);
  const getCode = () => editor.evaluate(element => element.CodeMirror.getValue());
  const load = async () => {
    await page.goto(origin + "/platform.html");
    await editor.waitFor({ state:"attached" });
  };
  const check = () => page.locator("#run-code").click();
  const feedback = () => page.locator("#feedback").innerText();
  const success = page.locator("#confirm-modal-ok");
  return { context, page, exercise, setCode, getCode, load, check, feedback, success };
}

async function checkWorkspace(browser) {
  const { context, page, exercise, setCode, getCode, load } = await openWorkspace(browser);
  try {
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await load();
    const catalog = JSON.parse(await fs.readFile(path.join(root, "content", "catalog.json"), "utf8"));
    const originalExercises = catalog.chapters.flatMap(chapter => chapter.exercises).sort((a, b) => a.order - b.order);
    const buttons = await page.locator("#exercise-progress button").evaluateAll(elements => elements.map(el => el.textContent));
    assert.deepEqual(buttons, originalExercises.map(ex => String(ex.order)), "The learner navigation agrees with the catalog order");
    for (const ex of originalExercises) {
      await exercise(ex.order).click();
      assert.equal(await page.locator("#exercise-title-top").textContent(), ex.title, "Catalog title for exercise " + ex.order);
    }
    await exercise(1).click();

    const source = "<!DOCTYPE html>\n<html><head><title>Rookproef</title></head><body><h1>Mijn pagina</h1></body></html>";
    await setCode(source);
    const heading = page.frameLocator("#preview").getByRole("heading", { name: "Mijn pagina" });
    await heading.waitFor();
    assert.equal(await page.locator("#preview-tab-title").textContent(), "Rookproef", "Editing updates the live preview");

    await page.locator("#run-code").click();
    await page.locator("#confirm-modal-ok").waitFor();
    await page.locator("#confirm-modal-cancel").click();
    await page.locator('#exercise-progress button[aria-current="step"]').filter({ hasText:/^2$/ }).waitFor();
    await exercise(1).click();
    await page.reload();
    assert.equal(await getCode(), source, "The exact draft survives exercise navigation and a reload");

    const download = await downloadHtml(page);
    assert.equal(download.filename, "01-Rookproef.html");
    assert.equal(download.source, source, "The downloaded bytes match the saved draft");
    assert.deepEqual(errors, [], "No uncaught errors in the learner workflow");
  } finally {
    await context.close();
  }
}

async function checkLint(browser) {
  const { context, page, exercise, setCode, load, check, feedback, success } = await openWorkspace(browser);
  try {
    await load();
    await setCode(documentWith("<div><span>Voorbeeld</div>"));
    await check();
    assert.match(await feedback(), /HTML-syntax\s+Regel \d+, kolom \d+: .*Sluit geneste tags/s, "The vendored tag-pair diagnostic is visible in the learner flow");
    assert.equal(await success.isVisible(), false, "Invalid nesting must not pass");
    if (evidence) await page.screenshot({ path: path.join(evidence, "lint-desktop.png"), fullPage: true });

    await setCode(documentWith("<DIV class='example'><SPAN>Voorbeeld</SPAN></DIV>"));
    await check();
    await success.waitFor();
    assert.equal(await exercise(1).evaluate(button => button.classList.contains("done")), true, "Valid HTML passes with single quotes and uppercase tags");
    assert.match(await feedback(), /Stijltip/);
  } finally {
    await context.close();
  }

  const unavailable = await openWorkspace(browser, {
    viewport: { width: 375, height: 812 },
    reducedMotion: "reduce"
  });
  try {
    await unavailable.context.route("**/htmlhint.min.js", route => route.abort());
    await unavailable.load();
    const source = documentWith("<p>Mijn voorlopige pagina</p>");
    await unavailable.setCode(source);
    await unavailable.page.locator("#run-code").press("Enter");
    assert.match(await unavailable.feedback(), /syntaxcontrole kon niet laden.*tests van deze oefening zijn uitgevoerd/s);
    assert.match(await unavailable.feedback(), /Je code slaagt voor alle tests/);
    assert.equal(await unavailable.success.isVisible(), false, "A partial check does not show a full-pass dialog");
    assert.equal(await unavailable.exercise(1).evaluate(button => button.classList.contains("done")), false, "A partial check does not mark the exercise done");
    if (evidence) await unavailable.page.screenshot({ path: path.join(evidence, "lint-unavailable-mobile.png"), fullPage: true });
    await unavailable.page.reload();
    assert.equal(await unavailable.getCode(), source, "Missing lint library does not discard the draft");
    await unavailable.setCode("<!DOCTYPE html><p>Head en body ontbreken.</p>");
    await unavailable.check();
    assert.match(await unavailable.feedback(), /syntaxcontrole kon niet laden.*Voeg <head>/s, "Exercise failures still appear when lint is unavailable");
    await unavailable.page.evaluate(() => {
      window.HTMLHint = { HTMLHint: { verify() { throw new Error("Synthetic checker failure"); } } };
    });
    await unavailable.setCode(source);
    await unavailable.check();
    assert.match(await unavailable.feedback(), /syntaxcontrole kon niet worden uitgevoerd/);
    assert.equal(await unavailable.success.isVisible(), false, "A checker exception also leaves the exercise incomplete");
  } finally {
    await unavailable.context.close();
  }
}

async function checkVideo(browser) {
  const { context, page, exercise, setCode, getCode, load, check, feedback, success } = await openWorkspace(browser);
  try {
    await load();
    await exercise(9).click();
    const starter = await getCode();
    assert.match(starter, /^<!DOCTYPE html>\n<html.*<body>.*Plaats hier jouw iframe.*<\/body>/s);
    assert.match(await page.locator("#md-render").innerText(), /browser en het schoolnetwerk/);
    await check();
    assert.match(await feedback(), /body iframe/);
    await setCode(starter.replace("</body>", '<iframe title="Video"></iframe></body>'));
    await check();
    assert.match(await feedback(), /Vul het attribuut src in/);
    await setCode(starter.replace("</body>", '<iframe src="https://media.example.test/embed/demo" title="Video"></iframe></body>'));
    await check();
    await success.waitFor();
    assert.match(await page.locator("#confirm-modal-msg").innerText(), /je code slaagt voor alle tests/);
    assert.equal(await page.locator("#eval-toast").isVisible(), false, "A successful retry dismisses the previous error");
    if (evidence) await page.screenshot({ path: path.join(evidence, "video-check-desktop.png"), fullPage: true });
  } finally {
    await context.close();
  }

  const continued = await openWorkspace(browser);
  try {
    await continued.load();
    await continued.exercise(9).click();
    await continued.exercise(8).click();
    const previous = documentWith("<ul><li>Mijn eerste ingrediënt</li></ul>");
    await continued.setCode(previous);
    await continued.exercise(9).click();
    assert.equal(await continued.getCode(), previous, "Browsing the fallback alone does not prevent exercise 8 from seeding exercise 9");
    assert.match(await continued.feedback(), /Voeg de iframe toe in de body/);
    const edited = previous.replace("</body>", "<!-- Mijn oefening 9 --></body>");
    await continued.setCode(edited);
    await continued.exercise(8).click();
    await continued.setCode(previous.replace("eerste", "nieuwe"));
    await continued.exercise(9).click();
    assert.equal(await continued.getCode(), edited, "An edited exercise 9 draft takes precedence");
  } finally {
    await continued.context.close();
  }
}

async function checkExactCopy(browser) {
  const { context, page, exercise, setCode, load, check, feedback, success } = await openWorkspace(browser);
  try {
    await load();
    await exercise(14).click();
    const blocks = await page.locator("#md-render > p").evaluateAll(paragraphs => paragraphs.map(p => p.outerHTML));
    assert.equal(blocks.length, 3, "The assignment shows one title line and two reference paragraphs");
    const cases = [
      { name: "faithful copy", body: blocks.join("\n") },
      {
        name: "equivalent tags and source line breaks",
        body: blocks[0].replace(/<(\/?)p>/g, "<$1h1>") + "\n" + blocks.slice(1).join("\n")
          .replace(/<(\/?)strong>/g, "<$1b>")
          .replace(/<(\/?)em>/g, "<$1i>")
          .replace("film-focused books", "film-focused\n  books")
      },
      { name: "missing paragraph", body: blocks.slice(0, 2).join("\n"), message: /twee aparte alinea’s/ },
      { name: "reversed paragraphs", body: [blocks[0], blocks[2], blocks[1]].join("\n"), message: /tekst van alinea 1/ },
      {
        name: "misplaced emphasis",
        body: blocks.join("\n").replace("<strong>Maurice Moss</strong>", "Maurice Moss").replace("IT technician", "<strong>IT technician</strong>"),
        message: /opmaak van alinea 1/
      },
      {
        name: "previous false pass",
        body: "<p>Richard Ayoade</p><p><strong>Richard Ayoade</strong></p><p><em><u>Andere tekst</u></em></p>",
        message: /tekst van alinea 1/
      }
    ];
    for (const example of cases) {
      await setCode(documentWith(example.body));
      await check();
      if (example.message) {
        assert.match(await feedback(), example.message, example.name);
        assert.equal(await success.isVisible(), false, example.name);
      } else {
        await success.waitFor();
        await page.locator("#confirm-modal-cancel").click();
      }
    }
    if (evidence) await page.screenshot({ path: path.join(evidence, "exact-copy-desktop.png"), fullPage: true });
  } finally {
    await context.close();
  }
}

async function checkReorderedCourse(browser) {
  const { context, page, exercise, setCode, getCode, load, check, success } = await openWorkspace(browser);
  try {
    await load();
    const first = documentWith("<p>Dit is mijn eerste oefening.</p>");
    const second = documentWith("<p>Hallo Wereld!</p>");
    await setCode(first);
    await exercise(2).click();
    await setCode(second);
    await page.evaluate(() => {
      localStorage.setItem("htmlk-done-" + COURSE_ID + "-0", "1");
      localStorage.setItem("htmlk-attempts-" + COURSE_ID + "-0", "3");
      localStorage.setItem("htmlk-timeMs-" + COURSE_ID + "-0", "8123");
      localStorage.setItem("htmlk-lastResult-" + COURSE_ID + "-0", "success");
      localStorage.setItem("htmlk-code-" + COURSE_ID + "-0", localStorage.getItem(codeKey(0)));
      localStorage.removeItem(codeKey(0));
      localStorage.removeItem(timeKey(0));
      const date = _dateKeyLocal();
      const key = "htmlk-saved-" + COURSE_ID + "-" + date + "-0-success-latest";
      localStorage.setItem(key, JSON.stringify({ exerciseIdx: 0, status: "success",
        savedAt: new Date(0).toISOString(), html: localStorage.getItem("htmlk-code-" + COURSE_ID + "-0") }));
      localStorage.setItem("htmlk-saved-" + COURSE_ID + "-index", JSON.stringify([key]));
    });
    const script = await fs.readFile(path.join(root, "content", "exercises.js"), "utf8");
    await context.route("**/content/exercises.js*", route => route.fulfill({
      contentType: "text/javascript",
      body: script + "\nwindow.HTMLK_CONTENT.exercises[0].order = 2;\nwindow.HTMLK_CONTENT.exercises[1].order = 1;"
    }));
    await load();
    assert.equal(await getCode(), second, "The new first exercise still uses its own old draft");
    await exercise(2).click();
    assert.equal(await getCode(), first, "Reordering preserves the old draft's exercise identity");
    assert.equal(await exercise(2).evaluate(button => button.classList.contains("done")), true);
    assert.equal(await page.evaluate(() => _getAttempts(currentIdx)), 3);
    assert(await page.evaluate(() => _getTimeMs(currentIdx)) >= 8123);
    await load();
    await exercise(2).click();
    assert.equal(await getCode(), first, "Migration is safe on a second startup");
    assert.equal(await page.evaluate(() => _getAttempts(currentIdx)), 3);
    assert.deepEqual(await page.evaluate(() => getSavedForDate(_dateKeyLocal()).map(record => record.html)), [first], "Legacy snapshots remain available");

    const updated = first.replace("eerste oefening", "bijgewerkte oefening");
    await setCode(updated);
    await check();
    await success.waitFor();
    assert.deepEqual(await page.evaluate(() => getSavedForDate(_dateKeyLocal()).map(record => [record.exerciseId, record.html])),
      [["ex01-basisstructuur", updated]], "A new check replaces the prior snapshot for the same exercise");
    await page.locator("#confirm-modal-cancel").click();
    await exercise(2).click();
    await page.locator("#reset-progress").click();
    await page.locator("#reset-current").click();
    await page.waitForFunction(() => checkState(currentIdx).status === "new");
    assert.notEqual(await getCode(), updated, "Reset clears the intended exercise after reordering");
    assert.deepEqual(await page.evaluate(() => getSavedForDate(_dateKeyLocal())), []);
    await exercise(1).click();
    assert.equal(await getCode(), second, "Reset leaves the other exercise's draft intact");
  } finally {
    await context.close();
  }
}

async function checkRevisions(browser) {
  const { context, page, exercise, setCode, getCode, load, check, success } = await openWorkspace(browser);
  try {
    await load();
    const passed = documentWith("<h1>Goede versie</h1>");
    const failed = "<!DOCTYPE html><html><body><p>Head ontbreekt</p></body></html>";
    const draft = documentWith("<h1>Mijn verbeterde concept</h1>");
    await setCode(passed);
    await check();
    await success.waitFor();
    assert.equal(await exercise(1).getAttribute("data-status"), "success");
    await page.locator("#confirm-modal-cancel").click();
    await exercise(1).click();
    await setCode(failed);
    assert.equal(await exercise(1).getAttribute("data-status"), "draft");
    await check();
    assert.equal(await exercise(1).getAttribute("data-status"), "fail");
    assert.match(await exercise(1).getAttribute("aria-label"), /Eerder geslaagde code bewaard/);
    await setCode(draft);
    assert.equal(await exercise(1).getAttribute("data-status"), "draft");
    await exercise(2).click();
    await page.reload();
    assert.equal(await getCode(), draft);
    assert.match(await exercise(1).getAttribute("aria-label"), /Gewijzigd, nog niet gecontroleerd.*Laatste controle vroeg aanpassingen/);
    const batches = await page.evaluate(() => {
      const date = _dateKeyLocal();
      return ["checked", "passing"].map(mode => getSavedForDate(date, mode).map(item => [item.exerciseId, item.status, item.html]));
    });
    assert.deepEqual(batches, [
      [["ex01-basisstructuur", "fail", failed]],
      [["ex01-basisstructuur", "success", passed]]
    ]);
    await page.frameLocator("#preview").getByRole("heading", { name:"Mijn verbeterde concept" }).waitFor();
    if (evidence) await page.screenshot({ path:path.join(evidence, "revisions-desktop.png") });

    // A draft can fit into storage while the larger checked evidence record does not.
    await page.evaluate(() => {
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function(key, value) {
        if (key.startsWith("htmlk-saved-")) throw new DOMException("Test evidence quota", "QuotaExceededError");
        return set.call(this, key, value);
      };
    });
    await check();
    await success.waitFor();
    assert.match(await page.locator("#save-status").innerText(), /Werk nog niet opgeslagen/);
    await page.reload();
    assert.equal(await getCode(), draft);
    assert.equal(await exercise(1).getAttribute("data-status"), "draft");
    assert.match(await exercise(1).getAttribute("aria-label"), /Laatste controle vroeg aanpassingen/,
      "Reload recovers the most recent durable check after a partial storage write");
  } finally {
    await context.close();
  }
}

async function checkStorageRecovery(browser) {
  for (const blocked of ["quota", "denied"]) {
    const { context, page, exercise, setCode, getCode, load } = await openWorkspace(browser);
    try {
      await page.addInitScript(mode => {
        const save = Storage.prototype.setItem;
        const store = window.localStorage;
        if (mode === "quota") {
          Storage.prototype.setItem = function(key, value) {
            if (key.startsWith("htmlk-")) throw new DOMException("Test quota", "QuotaExceededError");
            return save.call(this, key, value);
          };
        } else {
          Object.defineProperty(window, "localStorage", {
            configurable:true, get() { throw new DOMException("Test unavailable", "SecurityError"); }
          });
        }
        window.restoreStorage = () => {
          Storage.prototype.setItem = save;
          Object.defineProperty(window, "localStorage", { configurable:true, value:store });
        };
      }, blocked);
      await load();
      const draft = documentWith("<p>Bewerkbaar tijdens opslagproblemen.</p>", "Mijn concept");
      await setCode(draft);
      assert.match(await page.locator("#save-status").innerText(), blocked === "quota" ? /Werk nog niet opgeslagen/ : /Browseropslag is niet beschikbaar/);
      await exercise(2).click();
      const other = documentWith("<h1>Andere oefening</h1>");
      await setCode(other);
      await exercise(1).click();
      await page.locator("#start-tour").click();
      await page.getByRole("button", { name:"Overslaan" }).click();
      assert.equal(await getCode(), draft, "The tour and exercise navigation preserve the in-memory draft");
      assert.equal((await downloadHtml(page)).source, draft);
      await page.evaluate(() => window.restoreStorage());
      await page.locator("#retry-save").click();
      assert.match(await page.locator("#save-status").innerText(), /Je werk is weer opgeslagen/);
      assert.equal(await page.evaluate(() => localStorage.getItem(codeKey(0))), draft);
      assert.equal(await page.evaluate(() => localStorage.getItem(codeKey(1))), other);
      await page.evaluate(() => localStorage.setItem("unrelated", "retained"));
      await page.locator("#reset-progress").click();
      await page.locator("#reset-all").click();
      await page.waitForFunction(() => localStorage.getItem(codeKey(1)) === null);
      assert.notEqual(await getCode(), draft);
      assert.equal(await page.evaluate(() => localStorage.getItem(codeKey(1))), null);
      assert.equal(await page.evaluate(() => localStorage.getItem("unrelated")), "retained");
    } finally {
      await context.close();
    }
  }
}

async function checkPreviewMedia(browser) {
  const { context, page, exercise, setCode, load, check, success } = await openWorkspace(browser);
  try {
    const mediaFailures = [];
    page.on("requestfailed", request => {
      if (request.url().includes("kapsalon.png")) mediaFailures.push(request.failure()?.errorText);
    });
    page.on("response", response => {
      if (response.url().includes("kapsalon.png")) mediaFailures.push("HTTP " + response.status() + " " + response.headers()["content-type"]);
    });
    page.on("console", message => {
      if (message.type() === "error" && message.text().includes("kapsalon.png")) mediaFailures.push(message.text());
    });
    await load();
    assert.equal(await page.locator("#preview").getAttribute("sandbox"), "allow-scripts");
    await exercise(6).click();
    const image = page.frameLocator("#preview").locator("img");
    await image.waitFor();
    await page.waitForFunction(() => document.getElementById("preview").srcdoc.includes("data:image/png;base64,"));
    const loaded = await image.evaluate(async element => {
      try { await element.decode(); } catch {}
      return { width:element.naturalWidth, source:element.currentSrc, complete:element.complete, policy:element.ownerDocument.querySelector("meta[http-equiv]")?.content };
    });
    assert(loaded.width > 0, "The local image decodes inside the isolated preview " + JSON.stringify({ loaded, mediaFailures }));
    await exercise(9).click();
    const approved = documentWith('<iframe src="https://www.youtube-nocookie.com/embed/lesson-demo" title="Demo"></iframe>');
    await setCode(approved);
    await page.waitForFunction(() => document.getElementById("preview-media-status").textContent.includes("videodienst"));
    const approvedFrame = page.frameLocator("#preview").locator("iframe");
    assert.equal(await approvedFrame.getAttribute("src"), "https://www.youtube-nocookie.com/embed/lesson-demo");
    assert.equal(await approvedFrame.getAttribute("sandbox"), "allow-scripts");
    assert.match(await page.locator("#preview-media-status").innerText(), /videodienst en het schoolnetwerk/);
    const blocked = documentWith('<iframe src="https://media.example.test/blocked" title="Media"></iframe><img src="https://media.example.test/missing.png" alt="Voorbeeld">');
    await setCode(blocked);
    await page.waitForFunction(() => document.getElementById("preview-media-status").textContent.includes("Een afbeelding kon niet worden geladen"));
    assert.equal(await page.frameLocator("#preview").locator("iframe").count(), 0);
    await check();
    await success.waitFor();
    await page.locator("#confirm-modal-cancel").click();
    await exercise(9).click();
    assert.equal((await downloadHtml(page)).source, blocked, "The exported source is untouched by preview filtering");
  } finally {
    await context.close();
  }
}

async function checkLanguage(browser) {
  const { context, page, setCode, getCode, load, check, feedback } = await openWorkspace(browser, {
    viewport:{ width:375, height:812 }, reducedMotion:"reduce"
  });
  try {
    await load();
    const source = "<!DOCTYPE html><html><body><div><span>Leerlingwerk</div></body></html>";
    await setCode(source);
    await page.locator("#view-preview").click();
    await page.frameLocator("#preview").getByText("Leerlingwerk").waitFor();
    await page.locator("#run-code").press("Enter");
    assert.match(await feedback(), /HTML-syntax.*slaagt voor \d+ van de \d+ tests/s);
    assert.equal(await page.locator('#feedback [data-category="requirement"]').first().innerText().then(value => /Regel \d/.test(value)), false);
    assert.equal(await page.locator('#feedback [data-category="requirement"] .feedback-step').count(), 1, "Each feedback group states its next step once");
    assert.equal(await page.locator("#feedback a").first().getAttribute("href"), "#reference-nesting");
    assert.match(await page.locator("#learning-goal").textContent(), /geldige HTML-pagina/);

    await page.getByRole("button", { name:"ENG" }).click();
    assert.match(await feedback(), /HTML syntax.*passes \d+ of \d+ tests/s);
    assert.equal(await page.locator("#run-code").textContent(), "Check my HTML");
    assert.equal(await page.locator(".CodeMirror textarea").getAttribute("aria-label"), "Code editor");
    assert.equal(await page.locator("#help-open").getAttribute("aria-label"), "Open the HTML reference");
    await page.locator("#view-assignment").click();
    await page.locator(".language-note").waitFor();
    assert.match(await page.locator(".language-note").innerText(), /PDF reports are in Dutch/);
    await page.locator("#view-code").click();
    assert.equal(await page.locator("#save-status").textContent(), "", "Saving is silent while it works");
    assert.equal(await getCode(), source);
    const english = await downloadHtml(page);
    await page.locator("#reset-progress").click();
    assert.equal(await page.locator("#reset-current").textContent(), "Current exercise only");
    await page.locator("#reset-cancel").click();
    assert.equal(await page.locator("#view-code").getAttribute("aria-selected"), "true");
    if (evidence) await page.screenshot({ path:path.join(evidence, "english-feedback-mobile.png"), fullPage:true });
    await page.getByRole("button", { name:"NL", exact:true }).click();
    assert.match(await feedback(), /HTML-syntax.*slaagt voor \d+ van de \d+ tests/s);
    assert.equal(await page.locator("#run-code").textContent(), "Controleer mijn HTML");
    assert.deepEqual(await downloadHtml(page), english);
    assert.equal(await getCode(), source);
  } finally {
    await context.close();
  }
}

async function checkReference(browser) {
  const { context, page, exercise, setCode, getCode, load, check } = await openWorkspace(browser);
  try {
    await load();
    const reference = page.locator("#help-modal");
    await page.locator("#help-open").press("Enter");
    assert.equal(await reference.evaluate(dialog => dialog.open), true);
    assert.equal(await page.locator("#reference-topics button").count(), 7);
    await page.getByRole("button", { name:"Links" }).click();
    const links = reference.locator("#reference-links");
    assert.match(await links.innerText(), /Controle vóór je indient/);
    assert.match(await links.locator("code").last().textContent(), /href/);
    await page.keyboard.press("Escape");
    await reference.waitFor({ state:"hidden" });
    await page.waitForFunction(() => document.activeElement.id === "help-open");

    const draft = documentWith("<p><strong>Voorbeeld</p></strong>");
    await setCode(draft);
    await check();
    const diagnosticHelp = page.locator('#feedback [data-category="syntax"] a').first();
    assert.equal(await diagnosticHelp.getAttribute("data-reference-topic"), "nesting");
    await diagnosticHelp.press("Enter");
    await reference.locator("#reference-nesting").waitFor();
    assert.equal(await page.evaluate(() => document.activeElement.closest("section")?.id), "reference-nesting");
    await page.locator("#help-close").click();
    await page.waitForFunction(() => document.activeElement.dataset.referenceTopic === "nesting");
    assert.equal(await getCode(), draft, "Contextual help preserves the original draft");

    await exercise(6).click();
    await page.locator("#help-open").click();
    const images = reference.locator("#reference-images");
    await images.waitFor();
    assert.match(await images.innerText(), /alternatieve tekst/);
    if (evidence) await page.screenshot({ path:path.join(evidence, "reference-desktop.png") });
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => document.activeElement.id === "help-open");
  } finally {
    await context.close();
  }
}

async function checkKeyboard(browser) {
  const { context, page, getCode, load } = await openWorkspace(browser);
  try {
    await load();
    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(() => document.activeElement.className), "workspace-skip");
    await page.keyboard.press("Enter");
    assert.equal(await page.evaluate(() => document.activeElement.id), "main-layout");
    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(() => document.activeElement.id), "md-render");
    await page.keyboard.press("Tab");
    assert(await page.evaluate(() => document.activeElement.classList.contains("CodeMirror") || !!document.activeElement.closest(".CodeMirror")));
    assert(await page.locator("#editor-exit-hint").evaluate(hint => hint.getBoundingClientRect().width > 50),
      "The Escape hint shows while the editor has keyboard focus");
    await page.keyboard.press("Control+a");
    const source = documentWith("<h1>Pagina met toetsenbord</h1>");
    await page.keyboard.insertText(source);
    const entered = await getCode();
    assert.equal(entered.replace(/\n +/g, "\n"), source, "Typing and replacing code work through the editor input");
    await page.keyboard.press("Escape");
    assert.equal(await page.evaluate(() => document.activeElement.id), "run-code");
    await page.keyboard.press("Enter");
    const review = page.locator("#confirm-modal");
    await review.waitFor();
    const accessible = await review.ariaSnapshot();
    assert.match(accessible, /dialog.*Oefening 1/);
    assert.match(accessible, /Exporteer oefening/);
    for (const key of ["Tab", "Tab", "Tab", "Shift+Tab"]) {
      await page.keyboard.press(key);
      assert(await review.evaluate(dialog => dialog.contains(document.activeElement)), "Dialog holds focus");
    }
    await page.keyboard.press("Escape");
    await review.waitFor({ state:"hidden" });
    await page.waitForFunction(() => document.activeElement.id === "run-code");
    assert.match(await page.locator("#exercise-title-top").innerText(), /^Oefening 1 /);

    await page.keyboard.press("Enter");
    await review.waitFor();
    await page.locator("#confirm-modal-ok").press("Enter");
    const exportDialog = page.locator("#export-modal");
    await exportDialog.waitFor();
    assert.equal(await page.evaluate(() => document.activeElement.id), "student-name");
    await page.keyboard.insertText("Test Leerling");
    await page.keyboard.press("Tab");
    await page.keyboard.insertText("2TEST");
    const [download] = await Promise.all([page.waitForEvent("download"), page.keyboard.press("Enter")]);
    assert.match((await fs.readFile(await download.path())).subarray(0, 8).toString("ascii"), /^%PDF-/);
    await page.waitForFunction(() => document.activeElement.id === "run-code");

    await page.locator("#reset-progress").press("Enter");
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => document.activeElement.id === "reset-progress");
    assert.equal(await getCode(), entered, "Escape does not reset the draft");
    const divider = page.getByRole("separator");
    const width = await page.locator("#editor-pane").evaluate(pane => pane.getBoundingClientRect().width);
    await divider.press("ArrowRight");
    assert(await page.locator("#editor-pane").evaluate(pane => pane.getBoundingClientRect().width) > width);
    await divider.press("Home");
    assert.equal(await divider.getAttribute("aria-valuenow"), await divider.getAttribute("aria-valuemin"));

    const code = page.locator(".CodeMirror");
    await code.evaluate(el => el.CodeMirror.setValue('<!DOCTYPE html><html><body><p>Voorbeeld</p></body></html>'));
    await page.evaluate(() => {
      window.feedbackChanges = 0;
      const status = document.getElementById("feedback");
      new MutationObserver(records => { window.feedbackChanges += records.length; })
        .observe(status, { childList:true });
    });
    const caret = await code.evaluate(el => el.CodeMirror.getCursor());
    await page.locator("#run-code").press("Enter");
    assert.equal(await page.locator("#feedback").getAttribute("aria-atomic"), "true");
    await page.waitForFunction(() => window.feedbackChanges > 0);
    assert.equal(await page.evaluate(() => window.feedbackChanges), 1);
    assert.deepEqual(await code.evaluate(el => el.CodeMirror.getCursor()), caret);
  } finally {
    await context.close();
  }
}

async function checkNarrowViews(browser) {
  const { context, page, exercise, setCode, getCode, load } = await openWorkspace(browser,
    { viewport:{ width:375, height:812 }, reducedMotion:"reduce" });
  try {
    await load();
    const assignment = page.locator("#view-assignment");
    const code = page.locator("#view-code");
    const preview = page.locator("#view-preview");
    assert.equal(await assignment.getAttribute("aria-selected"), "true");
    await assignment.press("ArrowRight");
    assert.equal(await code.getAttribute("aria-selected"), "true");
    assert.equal(await page.evaluate(() => document.activeElement.id), "view-code");
    const source = documentWith("<h1>Nauwe werkruimte</h1>");
    await setCode(source);
    const editor = page.locator(".CodeMirror");
    await editor.evaluate(el => el.CodeMirror.setCursor(2, 6));
    await preview.click();
    await page.frameLocator("#preview").getByRole("heading", { name:"Nauwe werkruimte" }).waitFor();
    await page.locator("#run-code").waitFor();
    assert.equal(await page.locator("#code-panel").isHidden(), true);
    if (evidence) await page.screenshot({ path:path.join(evidence, "mobile-preview.png"), fullPage:true });
    await code.click();
    assert.equal(await getCode(), source);
    assert.deepEqual(await editor.evaluate(el => el.CodeMirror.getCursor()), { line:2, ch:6, sticky:null });
    await editor.evaluate(el => el.CodeMirror.focus());
    await page.setViewportSize({ width:1440, height:900 });
    await page.locator("#preview-pane").waitFor();
    assert.equal(await assignment.isHidden(), true);
    assert.equal(await editor.isVisible(), true);
    assert(await editor.evaluate(el => el.contains(document.activeElement)));
    await page.setViewportSize({ width:375, height:812 });
    assert.equal(await code.getAttribute("aria-selected"), "true");
    await page.locator("#run-code").click();
    await page.locator("#confirm-modal-ok").waitFor();
    await page.keyboard.press("Escape");
    await page.locator("#confirm-modal").waitFor({ state:"hidden" });
    assert.equal(await code.getAttribute("aria-selected"), "true");
    assert.equal(await getCode(), source);
    await exercise(14).click();
    await assignment.click();
    await page.locator("#md-render").getByText(/Ayoade has written/).scrollIntoViewIfNeeded();
    const scroll = await page.evaluate(() => window.scrollY);
    assert(scroll > 0);
    const controls = await page.locator("#mobile-workspace-controls").boundingBox();
    assert(controls.y >= 0 && controls.y < 812, "Controls stay accessible during the long reading task");
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (evidence) await page.screenshot({ path:path.join(evidence, "mobile-assignment-sticky.png") });
    // A real pointer can click a sticky tab in place without locator scrolling.
    for (const tab of [preview, assignment]) {
      const bounds = await tab.boundingBox();
      await page.mouse.click(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
      assert.equal(await tab.getAttribute("aria-selected"), "true");
    }
    assert(Math.abs(await page.evaluate(() => window.scrollY) - scroll) < 15, "Switching back restores the assignment scroll");
  } finally {
    await context.close();
  }
}

async function checkPilot(browser) {
  const { context, page, exercise, setCode, getCode, load, check, feedback, success } = await openWorkspace(browser);
  try {
    await load();
    await exercise(10).click();
    const example = page.locator("#worked-example");
    assert(await example.isHidden(), "The example starts hidden in a fresh profile");
    assert.match(await getCode(), /<!DOCTYPE html>.*<title><\/title>.*<body>/s);
    const source = async name => (await fs.readFile(path.join(root, "tests/fixtures/html/pilot", "answer-" + name + ".html"), "utf8")).replace(/\r\n/g, "\n");
    const partial = await source("partial");
    await setCode(partial);
    await check();
    assert.match(await feedback(), /attribuut alt/);
    assert.match(await feedback(), /één ol met minstens 3/);
    await example.locator("summary").click();
    const model = await example.locator("code").textContent();
    assert.match(model, /Kapsalon met geroosterde groenten/);
    assert.equal(await getCode(), partial, "Opening the worked example does not edit the pupil answer");

    for (const sample of [model, await source("complete"), await source("revised")]) {
      await setCode(sample);
      await check();
      await success.waitFor();
      await page.keyboard.press("Escape");
      await page.locator("#confirm-modal").waitFor({ state:"hidden" });
    }
    const checked = await page.evaluate(() => checkState(currentIdx).last);
    assert.equal(checked.exerciseRevision, "ex10-recept-v1");
    assert.equal(checked.html, await source("revised"));
    await page.reload();
    await exercise(10).click();
    assert.equal(await example.isVisible(), true, "The checked exercise revision keeps the example available");
  } finally {
    await context.close();
  }
}

async function checkSubmission(browser, mobile = false) {
  const options = mobile ? { viewport:{ width:375, height:812 }, reducedMotion:"reduce" } : {};
  const { context, page, exercise, setCode, load, check, success } = await openWorkspace(browser, options);
  const open = page.locator("#open-submission");
  const dialog = page.locator("#submission-dialog");
  const message = page.locator("#submission-message");
  const history = page.locator("#submission-older");
  const retry = page.locator("#submission-repeat");
  const school = page.locator("#submission-school-link");
  const schoolUrl = "https://school.example.test/assignment";
  const keyboardOpen = async () => {
    await open.press("Enter");
    await dialog.waitFor();
    assert.equal(await page.evaluate(() => document.activeElement.id), "submission-class");
  };
  const close = async () => {
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state:"hidden" });
    await page.waitForFunction(() => document.activeElement.id === "open-submission");
  };
  const capture = async (control, name) => {
    const [download] = await Promise.all([page.waitForEvent("download"), control.press("Enter")]);
    if (evidence && name) await download.saveAs(path.join(evidence, name + ".zip"));
    return { name:download.suggestedFilename(), bytes:await fs.readFile(await download.path()) };
  };
  const getFixture = async name => (await fs.readFile(
    path.join(root, "tests/fixtures/html/pilot", "answer-" + name + ".html"), "utf8")).replace(/\r\n/g, "\n");
  try {
    if (mobile) {
      const catalog = await fs.readFile(path.join(root, "content/exercises.js"), "utf8");
      await context.route("**/content/exercises.js*", route => route.fulfill({
        contentType:"text/javascript",
        body:catalog + '\nwindow.HTMLK_CONTENT.exercises[9].schoolSubmissionUrl = "' + schoolUrl + '";'
      }));
    }
    await load();
    assert(await open.isHidden(), "The frozen bundle is enabled for the pilot exercise");
    await exercise(10).click();
    const complete = await getFixture("complete");
    await setCode(complete);
    await check();
    await success.waitFor();
    await page.keyboard.press("Escape");
    await page.locator("#confirm-modal").waitFor({ state:"hidden" });
    await keyboardOpen();
    assert.equal(await page.locator("#submission-state").innerText(), "Controle geslaagd");
    assert.equal(await page.locator("#submission-version").innerText(), "ex10-recept-v1");
    await page.keyboard.press("Shift+Tab");
    assert.equal(await page.evaluate(() => document.activeElement.tagName), "SUMMARY");
    await page.keyboard.press("Enter");
    assert.equal(await page.locator("#submission-source").textContent(), complete);
    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(() => document.activeElement.id), "submission-source");
    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(() => document.activeElement.id), "submission-class");
    if (mobile) {
      assert.equal(await school.getAttribute("href"), schoolUrl);
      assert(await school.isVisible());
    } else {
      assert(await school.isHidden());
      assert.match(await page.locator("#submission-instructions").innerText(), /Vraag waar je die vindt/);
    }
    await close();
    const revised = await getFixture("revised");
    await setCode(revised);
    await keyboardOpen();
    assert.match(await page.locator("#submission-state").innerText(), /^Ongecontroleerd concept · Gewijzigd sinds je laatste controle$/);
    assert.equal(await page.locator("#submission-source").textContent(), revised);
    if (!mobile) {
      await close();
      await check();
      await success.waitFor();
      await page.keyboard.press("Escape");
      await page.locator("#confirm-modal").waitFor({ state:"hidden" });
      await keyboardOpen();
      await page.evaluate(() => {
        const download = window.HTMLKSubmission.download;
        window.HTMLKSubmission.download = (...args) => {
          window.HTMLKSubmission.download = download;
          throw new Error("Synthetic first download failure");
        };
      });
    }
    const expectedName = await page.locator("#submission-filename").innerText();
    await page.keyboard.insertText("KLAS-TEST");
    await page.keyboard.press("Tab");
    await page.keyboard.insertText("LEERLING-TEST");
    await page.keyboard.press("Tab");
    const confirm = page.locator("#submission-confirm");
    assert.equal(await page.evaluate(() => document.activeElement.id), "submission-confirm");
    let first;
    if (mobile) {
      first = await capture(confirm, "draft");
    } else {
      await page.keyboard.press("Enter");
      await page.waitForFunction(() => document.getElementById("submission-message").textContent.includes("is mislukt"));
      assert(await retry.isEnabled());
      first = await capture(retry, "checked");
    }
    assert.equal(first.name, expectedName);
    assert.equal(first.bytes.readUInt32LE(0), 0x04034b50);
    await page.waitForFunction(() => document.getElementById("submission-message").textContent.includes("Download aangevraagd"));
    if (mobile) {
      await page.waitForFunction(() => document.activeElement.id === "submission-repeat");
      await page.keyboard.press("Tab");
      assert.equal(await page.evaluate(() => document.activeElement.id), "submission-school-link");
      assert(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth));
    }
    if (evidence) await dialog.screenshot({ path:path.join(evidence, mobile ? "submission-mobile.png" : "submission-desktop.png") });
    await close();
    await setCode(await getFixture("partial"));
    if (!mobile) await check();
    await keyboardOpen();
    assert.match(await page.locator("#submission-state").innerText(),
      mobile ? /^Ongecontroleerd concept/ : /^Controle vraagt aanpassingen$/);
    await retry.waitFor();
    assert(await page.locator("#submission-class").isEditable());
    assert.deepEqual(await capture(retry), first, "A later edit does not alter the frozen ZIP");
    if (!mobile) {
      const failed = await capture(confirm, "failed");
      assert.notEqual(failed.name, first.name, "A later revision gets a new submission ID");
      assert.notDeepEqual(failed.bytes, first.bytes);
    }
    await close();
    await page.reload();
    await exercise(10).click();
    await keyboardOpen();
    await history.waitFor();
    const firstId = first.name.slice("HTML-ex10-".length, -4);
    await history.selectOption(firstId);
    assert.deepEqual(await capture(retry), first, "A fresh page recovers byte-identical frozen evidence");
    if (!mobile) {
      await close();
      await setCode(" \n\t ");
      await keyboardOpen();
      assert.match(await page.locator("#submission-state").innerText(), /^Blanco antwoord/);
      await page.locator("#submission-class").fill("KLAS-TEST");
      await page.locator("#submission-learner").fill("LEERLING-TEST");
      await capture(confirm, "blank");
      await close();
      await page.locator("#reset-progress").press("Enter");
      await page.locator("#reset-modal [data-dialog-choice='current']").press("Enter");
      await page.waitForFunction(() => new Promise(resolve => {
        const request = indexedDB.open("htmlk-submissions", 1);
        request.onsuccess = () => {
          const db = request.result;
          const transaction = db.transaction("frozen", "readonly");
          const count = transaction.objectStore("frozen").count();
          transaction.oncomplete = () => { db.close(); resolve(count.result === 0); };
        };
        request.onerror = () => resolve(false);
      }));
      await keyboardOpen();
      assert.equal(await page.locator("#submission-class").inputValue(), "");
      assert(await history.isHidden(), "Reset clears local historical submissions and the identity fields");
    }
  } finally {
    await context.close();
  }
}

async function checkBatchPdf(browser) {
  const { context, page, exercise, setCode, load, check, success } = await openWorkspace(browser);
  const pass = async source => {
    await setCode(source);
    await check();
    await success.waitFor();
    await page.keyboard.press("Escape");
    await page.locator("#confirm-modal").waitFor({ state:"hidden" });
  };
  try {
    await load();
    const today = new Date();
    await page.clock.setFixedTime(new Date(today.getTime() - 86400000));
    await pass(documentWith("<p>YESTERDAYONLY</p>"));
    await page.clock.setFixedTime(today);
    await exercise(1).click();
    await pass(documentWith("<p>EARLIERPASS</p>"));
    const failed = "<!DOCTYPE html><html><body>\n<p>CHECKEDFAIL</p>\n<pre>"
      + "L".repeat(900) + "LONGLINEEND\n" + "Regel in bron\n".repeat(70) + "</pre></body></html>";
    await setCode(failed);
    await check();
    await setCode(documentWith("<p>LATERDRAFT</p>"));
    await exercise(2).click();
    const passed = documentWith("Hallo Wereld!<p>CHECKEDPASS</p>");
    await pass(passed);
    await exercise(3).click();
    await setCode(documentWith("<p>ONLYDRAFT</p>"));
    assert.deepEqual(await page.evaluate(() => getSavedForDate(_dateKeyLocal()).map(row => row.html)), [failed, passed]);
    await page.locator("#export-batch").press("Enter");
    await page.locator("#student-name").fill("Synthetische leerling");
    await page.locator("#student-class").fill("KLAS-TEST");
    const [download] = await Promise.all([page.waitForEvent("download"), page.locator("#student-class").press("Enter")]);
    assert.match(download.suggestedFilename(), /-\d{4}-\d{2}-\d{2}-ALLE_OEFENINGEN\.pdf$/);
    const bytes = await fs.readFile(await download.path());
    assert.match(bytes.subarray(0, 8).toString("ascii"), /^%PDF-/);
    if (evidence) await download.saveAs(path.join(evidence, "batch.pdf"));
  } finally {
    await context.close();
  }
}

async function checkLaunch(browser, mobile = false) {
  const width = mobile ? 375 : 1440;
  const { context, page, load, getCode } = await openWorkspace(browser,
    { viewport:{ width, height:mobile ? 812 : 900 } }, root, true);
  try {
    const now = new Date();
    await page.clock.install({ time:now });
    await page.clock.pauseAt(new Date(now.getTime() + 1000));
    if (mobile) await page.goto(origin + "/en.html");
    else await load();
    const launch = page.locator("dialog.aik-launch");
    const title = mobile ? "HTML in the Classroom" : "HTML in de Klas";
    await page.getByRole("dialog", { name:title }).waitFor();
    assert.equal(await launch.locator(".aik-launch__piece").count(), 5);
    assert.equal(await launch.locator("p").count(), 1, "The launch shows a title without a subtitle");
    assert.equal(await launch.locator("button").count(), 0, "The launch has no visible skip control");
    const underlying = mobile ? page.locator('a[href="platform.html?lang=en"]:visible').first() : page.locator("#run-code");
    await underlying.evaluate(button => button.focus());
    assert(await launch.evaluate(panel => document.activeElement === panel), "The launch itself holds focus while the page is inert");
    const setFrame = time => launch.evaluate((element, offset) => {
      for (const animation of element.getAnimations({ subtree:true })) {
        animation.pause();
        animation.currentTime = offset;
      }
    }, time);
    await setFrame(470);
    const accent = launch.locator(".aik-launch__accent");
    assert.equal(await accent.evaluate(el => getComputedStyle(el).opacity), "0");
    if (evidence) await page.screenshot({ path:path.join(evidence, "launch-" + width + "-mid.png") });
    await setFrame(1050);
    assert.equal(await accent.evaluate(el => getComputedStyle(el).opacity), "1");
    assert(await launch.evaluate(el => el.scrollWidth <= el.clientWidth));
    if (evidence) await page.screenshot({ path:path.join(evidence, "launch-" + width + "-rest.png") });
    if (mobile) {
      await page.mouse.click(width / 2, 180);
      await launch.waitFor({ state:"detached" });
      assert.equal(new URL(page.url()).pathname, "/en.html", "Skipping does not click through to the landing page");
      await underlying.click();
      await page.locator("#view-code").click();
      await page.locator(".CodeMirror").waitFor();
    } else {
      await page.keyboard.press("a");
      await launch.waitFor({ state:"detached" });
      await page.keyboard.press("Tab");
      assert.equal(await page.evaluate(() => document.activeElement.className), "workspace-skip");
      const starter = await getCode();
      assert.match(starter, /<!DOCTYPE html>/i);
      await page.locator(".CodeMirror").evaluate(el => el.CodeMirror.focus());
      assert(await page.locator(".CodeMirror").evaluate(el => el.contains(document.activeElement)));
      await page.goto(origin + "/");
    }
    assert.equal(await launch.count(), 0, "The launch shows once per session");
  } finally {
    await context.close();
  }
}

async function checkLaunchReduced(browser) {
  const { context, page, load } = await openWorkspace(browser, { reducedMotion:"reduce" }, root, true);
  try {
    await page.addInitScript(() => {
      if (location.search.includes("background")) {
        Object.defineProperty(document, "visibilityState", { get:() => "hidden" });
      }
    });
    await page.goto(origin + "/platform.html?background=1");
    assert.equal(await page.locator(".aik-launch").count(), 0);
    assert.equal(await page.evaluate(() => sessionStorage.getItem("htmlk-launch-seen")), null);
    const now = new Date();
    await page.clock.install({ time:now });
    await page.clock.pauseAt(new Date(now.getTime() + 1000));
    await load();
    const panel = page.locator(".aik-launch");
    await panel.waitFor();
    const shapes = await panel.locator(".aik-launch__piece").evaluateAll(elements => elements.map(el => {
      const animation = el.getAnimations()[0];
      return {
        duration:animation.effect.getTiming().duration, delay:animation.effect.getTiming().delay,
        fade:animation.effect.getKeyframes().every(frame => !("transform" in frame))
      };
    }));
    assert.deepEqual(shapes.map(frame => frame.delay), [0,130,260,390,520]);
    assert(shapes.every(frame => frame.fade && frame.duration === 400));
    await page.clock.runFor(1099);
    assert.equal(await panel.evaluate(el => el.classList.contains("is-leaving")), false);
    await page.clock.runFor(1);
    assert.equal(await panel.evaluate(el => el.classList.contains("is-leaving")), true);
    assert.equal(await panel.evaluate(el => getComputedStyle(el).transitionDuration), "0.24s");
    await page.clock.runFor(240);
    await panel.waitFor({ state:"detached" });
    assert.equal(await page.locator("html").evaluate(el => el.classList.contains("aik-launch-open")), false);
    await page.evaluate(() => sessionStorage.removeItem("htmlk-launch-seen"));
    await load();
    await panel.dispatchEvent("drop");
    await panel.waitFor({ state:"detached" });
  } finally {
    await context.close();
  }
}

async function checkFailingTests(browser) {
  const { context, page, setCode, load, check, feedback } = await openWorkspace(browser);
  try {
    await load();
    const failing = page.locator('#feedback [data-category="requirement"] li');
    await setCode("<!DOCTYPE html>\n<html>\n<head></head>\n</html>");
    await check();
    assert.match(await feedback(), /slaagt voor 3 van de 4 tests/);
    assert.deepEqual(await failing.allInnerTexts(), ["Voeg <body> en </body> toe."], "One failing test is still a list");
    await page.locator(".exercise-btn").nth(10).click();
    await setCode("<p>x</p>");
    await check();
    const [, passed, total] = (await feedback()).match(/slaagt voor (\d+) van de (\d+) tests/).map(Number);
    assert.equal(total, 19);
    assert.equal(await failing.count(), total - passed, "Every failing test is listed");
    assert.equal(await page.locator("#feedback").getByText("<!DOCTYPE html>").count(), 1, "A missing doctype is reported once");
    await setCode("<...>");
    await check();
    assert.match(await feedback(), /tests zijn nog niet uitgevoerd/);
    assert.doesNotMatch(await feedback(), /van de/);
  } finally {
    await context.close();
  }
}

async function checkAuditFixes(browser) {
  const { context, page, load } = await openWorkspace(browser, { viewport:{ width:375, height:812 } });
  try {
    await load();
    const contrast = elements => elements.map(el => {
      const luminance = color => color.match(/[\d.]+/g).slice(0, 3).map(Number)
        .map(value => value / 255).map(value => value <= .03928 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4)
        .reduce((sum, value, index) => sum + value * [.2126, .7152, .0722][index], 0);
      let surface = el;
      while (getComputedStyle(surface).backgroundColor === "rgba(0, 0, 0, 0)") surface = surface.parentElement;
      const [light, dark] = [getComputedStyle(el).color, getComputedStyle(surface).backgroundColor].map(luminance).sort((x, y) => y - x);
      return (light + .05) / (dark + .05);
    });

    await page.locator(".exercise-btn").nth(9).evaluate(button => button.click());
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), "A long title wraps");
    assert(await page.locator("#exercise-progress").evaluate(strip => {
      const current = strip.querySelector("[aria-current=step]").getBoundingClientRect();
      const track = strip.getBoundingClientRect();
      return current.left >= track.left && current.right <= track.right;
    }), "The strip shows the current exercise");

    const slide = await page.evaluate(() => {
      const strip = document.getElementById("exercise-progress");
      const marker = strip.querySelector(".aik-indicator");
      const choices = strip.querySelectorAll("button");
      const left = () => new DOMMatrixReadOnly(getComputedStyle(marker).transform).m41;
      marker.getAnimations().forEach(animation => animation.finish());
      choices[3].click();
      const running = marker.getAnimations()[0];
      running.pause();
      running.currentTime = 80;
      const before = left();
      choices[7].click();
      const [next] = marker.getAnimations();
      next.pause();
      next.currentTime = 0;
      const after = left();
      next.finish();
      return { before, after, end:left(), target:choices[7].offsetLeft + 9 };
    });
    assert(Math.abs(slide.before - slide.after) < 1, "A new choice continues from the marker's position");
    assert(Math.abs(slide.end - slide.target) < 1, "The marker goes straight to the new choice");

    const steps = await page.locator(".exercise-btn").evaluateAll(buttons => {
      buttons[1].classList.add("fail");
      buttons[2].classList.add("done");
      return [buttons[1], buttons[2]].map(button => getComputedStyle(button, "::after").content);
    });
    assert.deepEqual(steps, ['"!"', '"\u2713"'], "The status has a mark as well as a colour");
    for (const ratio of await page.locator(".exercise-btn:is(.fail, .done)").evaluateAll(contrast)) assert(ratio >= 4.5);

    await page.locator("#toggle-theme").click();
    await page.locator("#help-open").click();
    const ratios = await page.locator("#help-modal :is(.help-header p, .help-card:not([hidden]) :is(h3, p, strong, code))").evaluateAll(contrast);
    assert(ratios.length > 5 && ratios.every(ratio => ratio >= 4.5), "The formularium stays readable in the dark theme");
  } finally {
    await context.close();
  }
}

async function checkWorkspaceMotion(browser, reduced = false) {
  const { context, page, setCode, getCode, load, check, feedback } = await openWorkspace(browser,
    { viewport:{ width:375, height:812 }, reducedMotion:reduced ? "reduce" : "no-preference" });
  try {
    await load();
    await page.locator("#workspace-views .aik-indicator").waitFor();
    const exerciseFrames = await page.evaluate(() => {
      const track = document.getElementById("exercise-progress");
      const choices = track.querySelectorAll("button");
      choices[1].click();
      const frames = track.querySelector(".aik-indicator").getAnimations()[0].effect.getKeyframes();
      choices[3].click();
      choices[9].click();
      return frames;
    });
    assert(exerciseFrames.every(frame => reduced ? "opacity" in frame && !("transform" in frame) : "transform" in frame));
    assert.match(await page.locator("#exercise-title-top").innerText(), /10/);
    const tabs = await page.locator("#workspace-views").evaluate(track => {
      const [assignment, code, preview] = track.querySelectorAll("button");
      assignment.focus();
      assignment.dispatchEvent(new KeyboardEvent("keydown", { key:"ArrowRight", bubbles:true, cancelable:true }));
      const frames = track.querySelector(".aik-indicator").getAnimations()[0].effect.getKeyframes();
      code.dispatchEvent(new KeyboardEvent("keydown", { key:"ArrowRight", bubbles:true, cancelable:true }));
      preview.dispatchEvent(new KeyboardEvent("keydown", { key:"Home", bubbles:true, cancelable:true }));
      assignment.dispatchEvent(new KeyboardEvent("keydown", { key:"ArrowRight", bubbles:true, cancelable:true }));
      return frames;
    });
    assert(tabs.every(frame => reduced ? "opacity" in frame && !("transform" in frame) : "transform" in frame));
    assert.equal(await page.evaluate(() => document.activeElement.id), "view-code");
    assert.equal(await page.locator("#view-code").getAttribute("aria-selected"), "true");
    assert.equal(await page.locator("#assignment-panel").isHidden(), true);
    const partial = (await fs.readFile(path.join(root, "tests", "fixtures", "html", "pilot", "answer-partial.html"), "utf8"))
      .replace(/\r\n/g, "\n");
    await setCode(partial);
    assert.equal(await page.locator("#save-status").textContent(), "");
    assert.equal(await page.evaluate(() => progress.get(codeKey(currentIdx))), partial);
    await check();
    assert.match(await feedback(), /attribuut alt/);
    assert.equal(await page.evaluate(() => document.activeElement.id), "run-code");
    const matchIndicators = () => page.waitForFunction(() => {
      return [["exercise-progress", "[aria-current=step]"], ["workspace-views", "[aria-selected=true]"]].every(([id, selected]) => {
        const track = document.getElementById(id);
        const marker = track.querySelector(".aik-indicator");
        const active = track.querySelector(selected);
        const transform = new DOMMatrixReadOnly(getComputedStyle(marker).transform);
        return !marker.getAnimations().length && Math.abs(transform.m41 - active.offsetLeft - 9) < 1;
      });
    });
    await matchIndicators();
    await page.setViewportSize({ width:1440, height:900 });
    await page.locator("#workspace-views").waitFor({ state:"hidden" });
    await page.locator("#desktop-actions #run-code").waitFor();
    await page.setViewportSize({ width:410, height:812 });
    await page.locator("#narrow-actions #run-code").waitFor();
    await matchIndicators();
    assert.equal(await getCode(), partial);
    assert.equal(await page.evaluate(() => document.activeElement.id), "run-code");
    if (evidence && !reduced) await page.screenshot({ path:path.join(evidence, "workspace-motion-mobile.png") });

    await page.evaluate(() => {
      const digest = crypto.subtle.digest.bind(crypto.subtle);
      crypto.subtle.digest = (...args) => new Promise(resolve => {
        window.finishMotionDigest = () => resolve(digest(...args));
      });
    });
    await page.locator("#open-submission").press("Enter");
    await page.locator("#submission-class").fill("MOTION-TEST");
    await page.locator("#submission-learner").fill("MOTION-LEARNER");
    await page.locator("#submission-confirm").press("Enter");
    const loader = page.locator("#submission-loading");
    const status = page.locator("#submission-message");
    await loader.waitFor();
    assert.match(await status.innerText(), /wordt klaargemaakt/);
    assert.equal(await status.getAttribute("role"), "status");
    assert.equal(await page.locator("#submission-form").getAttribute("aria-busy"), "true");
    assert.equal(await loader.locator(".aik-loading-dots span").first().evaluate(el => getComputedStyle(el).animationName),
      reduced ? "htmlk-loading-fade" : "htmlk-dot-pulse");
    if (evidence && !reduced) await page.locator("#submission-dialog").screenshot({ path:path.join(evidence, "submission-loading.png") });
    await Promise.all([page.waitForEvent("download"), page.evaluate(() => window.finishMotionDigest())]);
    await loader.waitFor({ state:"hidden" });
    assert.equal(await page.locator("#submission-form").getAttribute("aria-busy"), "false");
    assert.match(await status.innerText(), /Download aangevraagd/);
  } finally {
    await context.close();
  }
}

async function launchBrowser() {
  let chromium;
  try {
    ({ chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright"));
  } catch (error) {
    throw new Error("Playwright could not be loaded. Run this script with --help for dependency instructions.", { cause: error });
  }

  try {
    return await chromium.launch({
      executablePath: process.env.HTMLK_BROWSER_PATH,
      headless: true,
      args: ["--host-resolver-rules=MAP * ~NOTFOUND"]
    });
  } catch (error) {
    throw new Error("Chromium could not be started. Install Playwright Chromium or set HTMLK_BROWSER_PATH.", { cause: error });
  }
}

async function main() {
  if (process.argv.includes("--help")) {
    console.log("Usage: node scripts/check-html-workspace.cjs");
    console.log("Requires Playwright and Chromium. Install them with npm install --no-save playwright and npx playwright install chromium.");
    console.log("PLAYWRIGHT_PATH can point to an existing Playwright module. HTMLK_BROWSER_PATH can point to a local Chromium-based executable.");
    console.log("Set HTMLK_EVIDENCE_DIR to save screenshots from the browser checks.");
    return;
  }

  const browser = await launchBrowser();
  try {
    if (evidence) await fs.mkdir(evidence, { recursive: true });
    const checks = [
      [checkWorkspace, "QA-01: navigation, local course catalog, live preview, check, reload and exact HTML download"],
      [checkLint, "CHK-01: vendored syntax diagnostics, valid style alternatives and missing-library recovery"],
      [checkVideo, "CHK-02: fresh scaffold, continued work, existing drafts and iframe requirements"],
      [checkExactCopy, "CHK-03: complete ordered text, equivalent tags and misplaced formatting"],
      [checkReorderedCourse, "CAT-01: reordered exercises preserve legacy drafts, progress and snapshots"],
      [checkRevisions, "PROG-01: draft, failing check, earlier pass and named batch selection"],
      [checkStorageRecovery, "PROG-02: storage denial, quota, retry, exact download, tour and reset"],
      [checkPreviewMedia, "PRE-01: iframe isolation, local image, approved embed and unavailable media"],
      [checkLanguage, "FB-01/02: simultaneous diagnostics, language switch, accessible labels, reset and unchanged source"],
      [checkReference, "REF-01: contextual help, valid examples and focus restoration"],
      [checkKeyboard, "UX-01: keyboard navigation, dialog containment, feedback and PDF export"],
      [checkNarrowViews, "UX-02: narrow views, sticky actions, scroll, caret and resize"],
      [checkPilot, "PILOT-01: scaffold, delayed example and synthetic receipt cases"],
      [checkSubmission, "SUB-02/03: keyboard review, failed download, frozen history and revision bytes"],
      [browser => checkSubmission(browser, true), "SUB-03: narrow review and synthetic school upload link"],
      [checkBatchPdf, "SUB-04: mixed checked revisions and day-batch PDF"],
      [checkLaunch, "MOT-02: desktop launch, keyboard skip, focus and subsequent navigation"],
      [browser => checkLaunch(browser, true), "MOT-02: narrow English launch and pointer skip"],
      [checkLaunchReduced, "MOT-02: hidden launch, reduced-motion timing and drop skip"],
      [checkWorkspaceMotion, "MOT-03: latest exercise and tab, resize, save and actual ZIP loading"],
      [browser => checkWorkspaceMotion(browser, true), "MOT-03: reduced-motion indicators and ZIP loading"],
      [checkFailingTests, "FB-03: number of passed tests and every failing test"],
      [checkAuditFixes, "UI-01: long titles, visible step, retargeted marker, step status and dark formularium"]
    ];
    for (const [check, label] of checks) {
      try {
        await check(browser);
      } catch (error) {
        throw new Error(label + " failed", { cause: error });
      }
      console.log("PASS " + label);
    }
  } finally {
    await browser.close();
  }
}

if (require.main === module) {
  main().catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
}

module.exports = { launchBrowser, openWorkspace, origin };
