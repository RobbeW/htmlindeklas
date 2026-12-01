(() => {
  const states = {
    checked_pass:"Controle geslaagd",
    checked_fail:"Controle vraagt aanpassingen",
    draft:"Ongecontroleerd concept",
    blank:"Blanco antwoord",
    omitted:"Niet opgenomen"
  };

  function report(title) {
    const pdf = new window.jspdf.jsPDF({ unit:"pt", format:"a4", compress:true });
    const margin = 44;
    const width = pdf.internal.pageSize.getWidth();
    const height = pdf.internal.pageSize.getHeight();
    const purple = [55, 0, 179];
    let y;
    let continuationTitle = title;

    function page(next = false, continued = false) {
      if (next) pdf.addPage();
      pdf.setFont("helvetica", "bold").setFontSize(10).setTextColor(...purple);
      pdf.text("HTML IN DE KLAS", margin, margin);
      pdf.setDrawColor(206, 196, 224).line(margin, margin + 10, width - margin, margin + 10);
      y = margin + 36;
      if (continued) {
        pdf.text(continuationTitle + " (vervolg)", margin, y);
        y += 24;
      }
    }

    function text(value, kind = "body") {
      const style = {
        title:["helvetica", "bold", 20, 25],
        heading:["helvetica", "bold", 12, 18],
        body:["helvetica", "normal", 10, 15],
        code:["courier", "normal", 9, 13]
      }[kind];
      const [font, weight, size, leading] = style;
      const setStyle = () => pdf.setFont(font, weight).setFontSize(size)
        .setTextColor(...(kind === "title" || kind === "heading" ? purple : [22, 0, 51]));
      setStyle();
      const lines = pdf.splitTextToSize(String(value || " ").replace(/\t/g, "    "), width - 2 * margin);
      for (const line of lines) {
        if (y + leading > height - 58) {
          page(true, true);
          setStyle();
        }
        pdf.text(line, margin, y);
        y += leading;
      }
      if (kind !== "code") y += 5;
    }

    function section(label, spaceAfter = 0) {
      if (y > height - 116 - spaceAfter) page(true, true);
      text(label, "heading");
    }

    function finish() {
      const pages = pdf.getNumberOfPages();
      for (let index = 1; index <= pages; index++) {
        pdf.setPage(index).setFont("helvetica", "normal").setFontSize(9).setTextColor(98, 91, 112);
        pdf.text(index + " / " + pages, width - margin, height - 30, { align:"right" });
      }
      return pdf;
    }

    page();
    text(title, "title");
    return { text, section, nextPage:label => { continuationTitle = label; page(true); }, finish };
  }

  function review(record) {
    const { manifest:m } = record;
    const pdf = report("Overzicht van je inzending");
    pdf.section(record.title);
    pdf.text(record.summary);
    pdf.text("Klas " + m.identity.classCode + "  |  Leerling " + m.identity.learnerCode);
    pdf.text("Opdrachtversie " + m.exerciseRevision + "  |  Rubric " + m.rubricRevision);
    pdf.text("Inzending " + m.submissionId + "\nBevroren op " + m.createdAt + " (UTC)\nSHA-256 " + m.source.sha256);
    pdf.section(states[m.state]);
    if (m.check) {
      const diagnostics = m.check.diagnostics.map(item => item.category + ": " + item.code
        + (item.line ? " (regel " + item.line + (item.column ? ", kolom " + item.column : "") + ")" : ""));
      pdf.text("Controle op " + m.check.checkedAt + " (UTC).\n" + (diagnostics.join("\n") || "Geen diagnoses bij deze controle."));
    } else {
      pdf.text("Voor deze bron is geen afgeronde controle opgenomen.");
    }
    pdf.text("Geen voorbeeldweergave opgenomen. Raadpleeg answer.html voor de exacte bron.");
    pdf.section("HTML-bron");
    pdf.text(record.source || "(leeg)", "code");
    return pdf.finish();
  }

  function batch({ date, name, klas, rows }) {
    const pdf = report("PDF-reeks - " + date);
    pdf.text("Naam: " + name + "  |  Klas: " + klas);
    pdf.text("Selectie: per oefening de laatste afgeronde controle op " + date
      + " (lokale datum). Latere concepten zijn niet opgenomen.");
    pdf.section("Oefeningen en gekozen versies");
    for (const row of rows) {
      const checkedAt = row.record ? " - " + row.record.savedAt : "";
      const status = row.state === "draft" ? "Ongecontroleerd concept niet opgenomen" : states[row.state];
      const draftNote = row.record && row.draft ? " - Later concept niet opgenomen" : "";
      pdf.text(row.title + "\n" + status + checkedAt + draftNote);
    }
    for (const row of rows.filter(item => item.record)) {
      const record = row.record;
      const title = record.exerciseTitle || row.title;
      pdf.nextPage(title);
      pdf.section(title);
      pdf.text(states[row.state] + "  |  Controle op " + record.savedAt + " (UTC)\n"
        + "Versie " + (record.exerciseRevision || "zonder opdrachtrevisie") + "  |  Bewijs-ID " + record.verificatieId);
      if (row.draft) pdf.text("Een later concept is niet opgenomen. Hieronder staat de gecontroleerde bron.");
      if (record.exerciseSummary) pdf.text(record.exerciseSummary);
      pdf.text("Pogingen: " + (record.pogingen ?? "-") + "  |  Tijd: " + (record.tijdMs ?? 0) + " ms");
      if (record.previewText) {
        pdf.section("Voorbeeldtekst uit deze bron");
        pdf.text(record.previewText);
      }
      pdf.section("HTML-bron");
      pdf.text(record.html, "code");
      pdf.section("Feedback leerkracht", 100);
      pdf.text("Structuur, leesbaarheid, concept en werking:\n\n_______________________________________________\n\n"
        + "Volgende stap:\n\n_______________________________________________");
    }
    return pdf.finish();
  }

  window.HTMLKPDF = { review, batch };
})();
