window.HTMLKReferenceTopics = [
  {
    id: "structure",
    title: "Basisstructuur",
    wrong: "<head><p>Welkom!</p></head>",
    right: "<!DOCTYPE html>\n<html lang=\"nl\">\n<head>\n  <title>Mijn pagina</title>\n</head>\n<body>\n  <p>Welkom!</p>\n</body>\n</html>",
    preview: "De tabtitel komt uit <title>. De bezoeker ziet de alinea uit de body. Een browser kan ontbrekende tags aanvullen terwijl de oefening ze wel in je bron verwacht.",
    check: "Staat de doctype bovenaan? Staan de gegevens in de head en de zichtbare inhoud in de body?"
  },
  {
    id: "nesting",
    title: "Tags sluiten en nesten",
    wrong: "<p><strong>Let op</p></strong>",
    right: "<p><strong>Let op</strong></p>",
    preview: "Alleen ‘Let op’ krijgt nadruk. Bij verkeerd gesloten tags moet de browser de structuur zelf herstellen.",
    check: "Sluit eerst de binnenste tag. Controleer de gemelde regel én de regel erboven."
  },
  {
    id: "text",
    title: "Koppen, alinea’s en tekstnadruk",
    wrong: "<p>Bereiding</p>\n<p>Roer <p>zachtjes</p>.</p>",
    right: "<h2>Bereiding</h2>\n<p>Roer <em>zachtjes</em>.</p>",
    preview: "De kop staat op een eigen regel boven de alinea. Alleen ‘zachtjes’ krijgt nadruk.",
    check: "Gebruik h1 voor de hoofdtitel, h2 voor onderdelen en p voor alinea’s. Bij exacte tekst mag je b of strong en i of em gebruiken als de opdracht dat toestaat."
  },
  {
    id: "links",
    title: "Links",
    wrong: "<a>Lees het recept</a>",
    right: "<a href=\"recept.html\">Lees het recept</a>",
    preview: "Met href kan de browser de link openen. Een lokaal bestand moet op het aangegeven pad staan.",
    check: "Vertelt de linktekst waar je terechtkomt? Bestaat het bestand of adres in href?"
  },
  {
    id: "images",
    title: "Afbeeldingen en alternatieve tekst",
    wrong: "<img src=\"\" alt=\"\">",
    right: "<img src=\"assets/learning/kapsalon.png\" alt=\"Schotel met friet, sla en rode stukjes tomaat\">",
    preview: "Met een bereikbare bron zie je de afbeelding. De alternatieve tekst geeft betekenis als het beeld niet zichtbaar is.",
    check: "Test de bron. Beschrijft alt wat voor deze pagina belangrijk is? Voeg width toe als de opdracht erom vraagt."
  },
  {
    id: "lists",
    title: "Geordende en ongeordende lijsten",
    wrong: "<ol>Snijden<br>Bakken</ol>",
    right: "<ol>\n  <li>Snijden</li>\n  <li>Bakken</li>\n</ol>",
    preview: "De stappen krijgen nummers. Een ul toont opsommingstekens voor items zonder volgorde.",
    check: "Heeft elk item een eigen li? Gebruik je ol voor stappen en ul voor losse onderdelen? Tel de gevraagde items."
  },
  {
    id: "embeds",
    title: "Ingesloten video",
    wrong: "<iframe title=\"Receptvideo\"></iframe>",
    right: "<iframe src=\"https://www.youtube.com/embed/VIDEO-ID\" title=\"Receptvideo\"></iframe>",
    preview: "Met een embedlink verschijnt een videokader als de videodienst en het schoolnetwerk het toelaten. Vervang VIDEO-ID door de echte code.",
    check: "Staat de iframe in de body? Heeft src een embedlink en geeft title aan wat erin zit?"
  }
];
