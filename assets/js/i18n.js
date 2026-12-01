(() => {
  const storageKey = "aiindeklas:index-language";
  const messages = {
    pageTitle: ["HTML in de Klas · Leerplatform", "HTML in the Classroom · Learning platform"],
    product: ["HTML in de Klas", "HTML in the Classroom"],
    loading: ["Oefening laden…", "Loading exercise…"],
    language: ["Taalkeuze", "Language selection"],
    theme: ["Thema", "Theme"],
    toggleTheme: ["Donkere of lichte modus", "Dark or light mode"],
    pdfBatch: ["PDF-reeks", "Batch PDF"],
    pdfBatchHint: ["Exporteer de laatste controles van vandaag", "Export today's latest checks"],
    tourStart: ["Start rondleiding", "Start tour"],
    tourAgain: ["Rondleiding opnieuw starten", "Restart tour"],
    reset: ["Voortgang wissen", "Reset progress"],
    resetHint: ["Wis opgeslagen voortgang", "Clear saved progress"],
    assignment: ["Oefening", "Assignment"],
    skipWorkspace: ["Naar de werkruimte", "Skip to workspace"],
    workspaceViews: ["Werkruimteweergaven", "Workspace views"],
    viewAssignment: ["Opgave", "Assignment"],
    viewCode: ["Code", "Code"],
    viewPreview: ["Preview", "Preview"],
    editorExit: ["Druk op Escape om verder te gaan naar Controleer mijn HTML.", "Press Escape to move to Check my HTML."],
    resizeWorkspace: ["Breedte van de code-editor aanpassen", "Resize the code editor"],
    exerciseReference: ["Hulp bij deze oefening", "Help with this exercise"],
    submissionReview: ["Inzending nakijken", "Review submission"],
    submissionTitle: ["Je inzending nakijken", "Review your submission"],
    submissionVersion: ["Opdrachtversie", "Assignment revision"],
    submissionStatus: ["Status van deze bron", "Status of this source"],
    submissionFilename: ["Nieuwe ZIP", "New ZIP"],
    submissionSource: ["Bekijk de te bevriezen HTML", "Review the HTML to freeze"],
    submissionClass: ["Klascode", "Class code"],
    submissionLearner: ["Leerlingcode", "Learner code"],
    submissionConfirm: ["Bevries en download ZIP", "Freeze and download ZIP"],
    submissionHistory: ["Eerdere inzendingen op dit toestel", "Previous submissions on this device"],
    submissionRepeat: ["Download gekozen ZIP opnieuw", "Download selected ZIP again"],
    submissionIdentityRequired: ["Vul de klascode en leerlingcode in.", "Enter the class code and learner code."],
    submissionNoSchoolLink: ["Upload de ZIP bij de schoolopdracht die je leerkracht aanduidt. Vraag waar je die vindt.", "Upload the ZIP to the assignment named by your teacher. Ask where to find it."],
    submissionSchoolUpload: ["Open de schoolopdracht en upload de ZIP daar.", "Open the school assignment and upload the ZIP there."],
    submissionSchoolLink: ["Open de schoolopdracht", "Open the school assignment"],
    submissionUploadStatus: ["Controleer de ontvangst bij de schoolopdracht.", "Confirm receipt in the school assignment."],
    submissionPreparing: ["Je ZIP wordt klaargemaakt.", "Preparing your ZIP."],
    submissionDownloaded: ["Download aangevraagd. Zoek het ZIP-bestand in je downloads en laad het op bij de schoolopdracht.", "Download requested. Find the ZIP in Downloads and upload it to your school assignment."],
    submissionSession: ["Download aangevraagd. Herhalen is beschikbaar zolang dit tabblad openblijft.", "Download requested. You can repeat it while this tab is open."],
    submissionRetry: ["Download starten is mislukt. Je bevroren versie blijft beschikbaar. Probeer opnieuw via de lijst.", "The download could not start. Your frozen version is still available. Retry from the list."],
    submissionFreezeFailed: ["Je inzending kon niet worden bevroren. Probeer opnieuw.", "The submission could not be frozen. Try again."],
    submissionSourceLimit: ["De HTML-bron is groter dan 512 KiB. Maak je bron kleiner om een ZIP te downloaden.", "The HTML source exceeds 512 KiB. Reduce the source size to download a ZIP."],
    submissionSecureContext: ["Open het platform via HTTPS of localhost om een inzending te bevriezen.", "Open the platform over HTTPS or localhost to freeze a submission."],
    submissionState_checked_pass: ["Controle geslaagd", "Check passed"],
    submissionState_checked_fail: ["Controle vraagt aanpassingen", "Check requested changes"],
    submissionState_draft: ["Ongecontroleerd concept", "Unchecked draft"],
    submissionState_blank: ["Blanco antwoord", "Blank answer"],
    submissionChanged: ["Gewijzigd sinds je laatste controle", "Changed since your last check"],
    editor: ["Code-editor", "Code editor"],
    conceptFocus: ["Conceptfocus", "Concept focus"],
    check: ["Controleer mijn HTML", "Check my HTML"],
    exportHtml: ["Exporteer jouw HTML", "Export your HTML"],
    feedback: ["Feedback", "Feedback"],
    livePreview: ["Live preview", "Live preview"],
    previewName: ["Live HTML-voorbeeld", "Live HTML preview"],
    untitled: ["Zonder titel", "Untitled"],
    help: ["Toon HTML-formularium", "Open the HTML reference"],
    reference: ["HTML-formularium", "HTML reference"],
    close: ["Sluiten", "Close"],
    cancel: ["Annuleren", "Cancel"],
    continue: ["Doorgaan", "Continue"],
    exportDetails: ["Gegevens voor export", "Export details"],
    name: ["Naam", "Name"],
    class: ["Klas", "Class"],
    resetQuestion: ["Kies welke conceptversies, controles, voortgang en bevroren inzendingen je op dit toestel wil wissen.", "Choose which drafts, checks, progress and frozen submissions to clear on this device."],
    resetCurrent: ["Alleen huidige oefening", "Current exercise only"],
    resetAll: ["Volledige reeks", "Entire course"],
    resetUnavailable: ["Browseropslag is niet beschikbaar. Voortgang wissen kon niet worden uitgevoerd.", "Browser storage is unavailable. Progress could not be cleared."],
    resetSubmissionUnavailable: ["De browser kon de bevroren inzendingen niet wissen.", "The browser could not clear the frozen submissions."],
    languageNote: ["De opdrachten, het formularium en de PDF-rapporten zijn in het Nederlands.", "Assignments, the reference sheet and PDF reports are in Dutch."],
    saveNew: ["Nog geen bewerkt concept.", "No edited draft yet."],
    saveSaved: ["Concept opgeslagen op dit toestel.", "Draft saved on this device."],
    saveUnsaved: ["Werk nog niet opgeslagen. Probeer opnieuw of download je HTML vóór je dit tabblad sluit.", "Work is unsaved. Retry or download your HTML before closing this tab."],
    saveUnavailable: ["Browseropslag is niet beschikbaar. Download je HTML vóór je dit tabblad sluit.", "Browser storage is unavailable. Download your HTML before closing this tab."],
    retrySave: ["Probeer opnieuw op te slaan", "Retry saving"],
    revision_new: ["Nog niet gecontroleerd", "Unchecked"],
    revision_draft: ["Concept nog niet gecontroleerd", "Draft not checked"],
    revision_success: ["Huidige versie correct", "Current version passed"],
    revision_fail: ["Huidige versie: aanpassingen nodig", "Current version needs changes"],
    previous_success: ["Laatste controle geslaagd", "Last check passed"],
    previous_fail: ["Laatste controle vroeg aanpassingen", "Last check requested changes"],
    earlierPass: ["Eerder geslaagde versie bewaard", "Earlier passing version retained"],
    waitingFeedback: ["Jouw feedback verschijnt hier.", "Your feedback will appear here."],
    editedFeedback: ["Je code is gewijzigd. Controleer opnieuw voor feedback op dit concept.", "Your code changed. Check again for feedback on this draft."],
    previousPage: ["Deze oefening start met jouw vorige pagina. Voeg de iframe toe in de body, vóór </body>.", "This exercise starts with your previous page. Add the iframe inside the body, before </body>."],
    starterPage: ["Geen vorige oefening gevonden. Je start met een basisstructuur.", "The previous exercise is unavailable. Start with the supplied page structure."],
    noExercises: ["Geen oefeningen gevonden.", "No exercises found."],
    courseMissing: ["De oefeningen konden niet geladen worden. Controleer content/exercises.js.", "The exercises could not load. Check content/exercises.js."],
    exportIdentityRequired: ["Vul naam en klas in.", "Enter your name and class."],
    htmlDownloaded: ["HTML-bestand opgeslagen.", "HTML file saved."],
    noBatch: ["Geen gecontroleerde oefeningen gevonden voor vandaag.", "No checked exercises were found for today."],
    finalExercise: ["Laatste oefening bereikt.", "You have reached the last exercise."],
    tourDemo: ["Deze code is tijdelijk voor de rondleiding.", "This code is temporary and is used for the tour."],
    statistics: ["Statistiek", "Statistics"],
    attempts: ["Pogingen", "Attempts"],
    time: ["Tijd", "Time"],
    tourPrevious: ["Vorige", "Previous"],
    tourNext: ["Volgende", "Next"],
    tourSkip: ["Overslaan", "Skip"],
    tourDone: ["Klaar", "Done"],
    tourStep: ["Stap {step} van {total}", "Step {step} of {total}"],
    exportPdf: ["Exporteer oefening (PDF)", "Export exercise (PDF)"],
    saveNext: ["Bewaar en ga verder", "Save and continue"],
    checkSuccess: ["Oefening {number}: je HTML voldoet aan de oefenvereisten.\nDeze oefening testte vooral {concept}.\nKlaar voor de volgende?", "Exercise {number}: your HTML meets the requirements.\nMain concept: {concept}.\nReady for the next exercise?"],
    checkPassed: ["Je HTML voldoet aan de oefenvereisten.", "Your HTML meets the exercise requirements."],
    syntaxUnavailable: ["De HTML-syntaxcontrole kon niet laden. Alleen de oefenvereisten zijn gecontroleerd.", "The syntax checker could not load. The exercise requirements were checked."],
    syntaxFailed: ["De HTML-syntaxcontrole kon niet worden uitgevoerd. Alleen de oefenvereisten zijn gecontroleerd.", "The syntax check could not finish. The exercise requirements were checked."],
    syntaxPartial: ["Je voldoet aan de oefenvereisten. Probeer opnieuw om ook je HTML-syntax te controleren.", "The exercise requirements are met. Try again to check your HTML syntax."],
    syntax: ["HTML-syntax", "HTML syntax"],
    requirement: ["Oefenvereiste", "Exercise requirement"],
    style: ["Stijltip", "Style tip"],
    media: ["Media in de preview", "Preview media"],
    location: ["Regel {line}, kolom {column}", "Line {line}, column {column}"],
    lineOnly: ["Regel {line}", "Line {line}"],
    conceptLink: ["Bekijk uitleg in het formularium", "Open the reference example"],
    syntaxStep: ["Bekijk eerst deze regel en de regel erboven. Verbeter één fout en controleer opnieuw.", "Look at this line and the line above. Fix one issue and check again."],
    requirementStep: ["Vergelijk je code met de opdracht en controleer daarna opnieuw.", "Compare your code with the assignment, then check again."],
    styleStep: ["Gebruik dezelfde schrijfwijze in je hele document. Deze tip verandert je resultaat niet.", "Use the same style throughout the document. This tip does not affect your result."],
    mediaStep: ["Controleer de bron en of je browser of schoolnetwerk die kan openen.", "Check the source and whether your browser or school network can open it."],
    retryStep: ["Herlaad de pagina zodra je werk opgeslagen of gedownload is.", "Reload the page once your work is saved or downloaded."],
    placeholder: ["Vervang <...> en </...> door de echte HTML-tags.", "Replace <...> and </...> with the actual HTML tags."],
    tagPair: ["Een tag ontbreekt of staat op de verkeerde plaats. Sluit geneste tags in omgekeerde volgorde.", "A tag is missing or misplaced. Close nested tags in reverse order."],
    duplicateId: ["Dezelfde id komt meerdere keren voor. Elke id moet uniek zijn.", "The same id appears more than once. Each id must be unique."],
    doctype: ["Zet <!DOCTYPE html> bovenaan je code.", "Put <!DOCTYPE html> at the top of your code."],
    unknownSyntax: ["De HTML-syntaxcontrole vond een fout in de broncode.", "The HTML checker found a syntax error in the source."],
    lowerTags: ["Schrijf tagnamen met kleine letters, bijvoorbeeld <p>.", "Write tag names in lowercase, for example <p>."],
    lowerAttrs: ["Schrijf attribuutnamen met kleine letters, bijvoorbeeld src.", "Write attribute names in lowercase, for example src."],
    doubleQuotes: ["Gebruik bijvoorbeeld dubbele aanhalingstekens rond attribuutwaarden.", "Consider using double quotes around attribute values."],
    tagPairRequired: ["Voeg <{selector}> en </{selector}> toe.", "Add <{selector}> and </{selector}>."],
    tagRequired: ["Voeg het gevraagde element toe: {selector}.", "Add the required element: {selector}."],
    nonEmpty: ["Vul tekst in bij {selector}.", "Add text to {selector}."],
    titleEquals: ["Gebruik de gevraagde tabtitel: {value}.", "Use the required tab title: {value}."],
    textEquals: ["De tekst in {selector} moet overeenkomen met ‘{value}’.", "The text in {selector} must match ‘{value}’."],
    textContains: ["Voeg ‘{text}’ toe aan {selector}.", "Add ‘{text}’ to {selector}."],
    minCount: ["Voeg minstens {n} elementen toe die passen bij {selector}.", "Add at least {n} elements matching {selector}."],
    minTextLength: ["Schrijf minstens {n} tekens tekst in {selector}.", "Write at least {n} characters in {selector}."],
    attrPresent: ["Vul het attribuut {attr} in bij {selector}.", "Fill in the {attr} attribute on {selector}."],
    anySelector: ["Gebruik minstens één van deze elementen: {selectors}.", "Use at least one of these elements: {selectors}."],
    listCount: ["Gebruik minstens {n} li-elementen binnen een ol of ul.", "Use at least {n} li elements inside an ol or ul."],
    minListItems: ["Gebruik één {list} met minstens {n} rechtstreekse li-items.", "Use one {list} with at least {n} direct li items."],
    parseFailed: ["De HTML kon niet worden gelezen.", "The HTML could not be read."],
    copyReference: ["Het voorbeeld kon niet worden gelezen.", "The reference could not be read."],
    copyBlocks: ["Gebruik één titelregel en twee aparte alinea’s, in dezelfde volgorde als het voorbeeld.", "Use one title and two separate paragraphs in the same order as the reference."],
    copyExtra: ["Zet alle tekst van het voorbeeld in de titelregel en de twee alinea’s.", "Put all reference text in the title and the two paragraphs."],
    copyTitle: ["de titelregel", "the title"],
    copyParagraph: ["alinea {number}", "paragraph {number}"],
    copyText: ["De tekst van {part} wijkt af. Vergelijk woorden, hoofdletters en leestekens.", "The text in {part} differs. Compare words, capitalization and punctuation."],
    copyFormat: ["De opmaak van {part} wijkt af. Vergelijk welke woorden vet, cursief of onderstreept zijn.", "The formatting in {part} differs. Compare which words are bold, italic or underlined."],
    imageUnavailable: ["Een afbeelding kon niet worden geladen.", "An image could not load."],
    embedBlocked: ["Deze videobron wordt niet weergegeven in de preview. Gebruik een YouTube-embedlink.", "This video source is unavailable in the preview. Use a YouTube embed link."],
    embedExternal: ["De videodienst en het schoolnetwerk bepalen of de video afspeelt.", "The video provider and school network determine whether playback is available."]
  };

  let current = "nl";
  const requested = new URLSearchParams(location.search).get("lang");
  try { current = localStorage.getItem(storageKey) === "en" ? "en" : "nl"; } catch {}
  if (requested === "nl" || requested === "en") current = requested;

  function t(key, values = {}) {
    const text = messages[key]?.[current === "en" ? 1 : 0] ?? key;
    return text.replace(/\{(\w+)\}/g, (_, name) => values[name] ?? "");
  }

  function set(language) {
    current = language === "en" ? "en" : "nl";
    document.documentElement.lang = current === "en" ? "en" : "nl-BE";
    document.title = t("pageTitle");
    for (const el of document.querySelectorAll("[data-i18n], [data-i18n-title], [data-i18n-label]")) {
      if (el.dataset.i18n) el.textContent = t(el.dataset.i18n);
      if (el.dataset.i18nTitle) el.title = t(el.dataset.i18nTitle);
      if (el.dataset.i18nLabel) el.setAttribute("aria-label", t(el.dataset.i18nLabel));
    }
    for (const button of document.querySelectorAll("[data-language-choice]")) {
      const selected = button.dataset.languageChoice === current;
      button.classList.toggle("is-active", selected);
      button.setAttribute("aria-pressed", String(selected));
    }
    const url = new URL(location.href);
    if (url.searchParams.has("lang") && url.searchParams.get("lang") !== current) {
      url.searchParams.set("lang", current);
      try { history.replaceState(history.state, "", url); } catch {}
    }
    try { localStorage.setItem(storageKey, current); } catch {}
    document.dispatchEvent(new Event("htmlk-language-change"));
  }

  window.HTMLKI18n = { t };
  window.setPlatformLanguage = set;
  document.addEventListener("DOMContentLoaded", () => {
    for (const button of document.querySelectorAll("[data-language-choice]")) {
      button.addEventListener("click", () => set(button.dataset.languageChoice));
    }
    set(current);
  });
})();
