
window.HTMLK_CONTENT = {
  "version": 1,
  "project": "HTML in de Klas",
  "description": "Contentstructuur voor de leerlijn HTML in de Klas.",
  "legacyExerciseIds": [
    "ex01-basisstructuur",
    "ex02-hallo-html",
    "ex03-title",
    "ex04-koppen",
    "ex05-alineas",
    "ex06-afbeeldingen",
    "ex07-geordende-lijsten",
    "ex08-ongeordende-lijsten",
    "ex09-video",
    "ex10-synthese-gerecht",
    "ex11-synthese-artiest",
    "ex12-synthese-film",
    "ex13-synthese-dier",
    "ex14-tekst-namaken"
  ],
  "concepts": {
    "document_structure": {
      "label": "basisstructuur",
      "description": "Je bouwt een geldige HTML-pagina met doctype, html, head en body."
    },
    "metadata_title": {
      "label": "metadata en title",
      "description": "Je gebruikt de head en title om informatie over de pagina vast te leggen."
    },
    "text_structure": {
      "label": "tekststructuur",
      "description": "Je gebruikt koppen, alinea’s en tekstopmaak om inhoud duidelijk te structureren."
    },
    "attributes_media": {
      "label": "media en attributen",
      "description": "Je gebruikt attributen zoals src, alt en width om media correct te tonen."
    },
    "lists": {
      "label": "lijsten",
      "description": "Je ordent inhoud met ol, ul en li."
    },
    "embed": {
      "label": "ingesloten inhoud",
      "description": "Je voegt inhoud van buitenaf toe met een iframe."
    },
    "synthesis": {
      "label": "synthese",
      "description": "Je combineert meerdere HTML-bouwstenen in een eigen pagina."
    }
  },
  "chapters": [
    {
      "id": "basisstructuur",
      "title": "Basisstructuur",
      "order": 1,
      "description": "De eerste bouwstenen van een geldige HTML-pagina."
    },
    {
      "id": "tekststructuur",
      "title": "Tekststructuur",
      "order": 2,
      "description": "Koppen, alinea’s en eenvoudige tekstopmaak."
    },
    {
      "id": "media-lijsten",
      "title": "Media en lijsten",
      "order": 3,
      "description": "Afbeeldingen, attributen, lijsten en ingesloten inhoud."
    },
    {
      "id": "synthese",
      "title": "Synthese",
      "order": 4,
      "description": "Vrijere pagina’s waarin leerlingen de bouwstenen combineren."
    }
  ],
  "exercises": [
    {
      "title": "Oefening 1 — Basisstructuur HTML",
      "markdown": "# Basisstructuur HTML\n\n## Gegeven\nWanneer we een basiswebpagina willen maken, schrijven we eerst de **basisstructuur** neer van onze HTML-code.\n\nEen basis-HTML-pagina bestaat uit volgende **elementen**:\n- `<!DOCTYPE html>`\n- `<html>`\n- `<head>`\n- `<body>`\n- afsluitende `</html>`\n\n## Gevraagd\n- Schrijf hieronder de basisstructuur van een HTML-pagina.\n- Voeg deze onderdelen toe: doctype, html, head, body, afsluitende html-tag.\n\n> **Tips**\n> - Openen: `<tag>`\n> - Sluiten: `</tag>`",
      "starter": "<!DOCTYPE html>\n<...>\n\n\n</...>",
      "eval": {
        "enforceText": false,
        "checks": [
          {
            "kind": "doctype"
          },
          {
            "kind": "tag",
            "selector": "html",
            "sourceRequired": true
          },
          {
            "kind": "tag",
            "selector": "head",
            "sourceRequired": true
          },
          {
            "kind": "tag",
            "selector": "body",
            "sourceRequired": true
          }
        ]
      },
      "id": "ex01-basisstructuur",
      "chapterId": "basisstructuur",
      "concepts": [
        "document_structure"
      ],
      "estimatedMinutes": 5,
      "summary": "Basisstructuur van een HTML-pagina.",
      "order": 1
    },
    {
      "title": "Oefening 2 — Hallo wereld, hallo HTML!",
      "markdown": "# Hallo wereld, hallo HTML!\n\n## Gegeven\n\"Hello world\" is vaak de eerste output in een nieuwe taal.\n\n## Gevraagd\n- Schrijf de basisstructuur van een HTML-pagina.\n- Voeg in de body de tekst **Hallo Wereld!** toe.\n\n```\n...\n<body>\nHallo Wereld!\n</body>\n...\n```\n\n> Tip: juiste openingstags en sluitingstags.",
      "starter": "<!DOCTYPE html>\n<html lang=\"nl\">",
      "eval": {
        "enforceText": true,
        "checks": [
          {
            "kind": "doctype"
          },
          {
            "kind": "tag",
            "selector": "html",
            "sourceRequired": true
          },
          {
            "kind": "tag",
            "selector": "head",
            "sourceRequired": true
          },
          {
            "kind": "tag",
            "selector": "body",
            "sourceRequired": true
          },
          {
            "kind": "textContains",
            "selector": "body",
            "text": "Hallo Wereld",
            "textCheck": true
          }
        ]
      },
      "id": "ex02-hallo-html",
      "chapterId": "basisstructuur",
      "concepts": [
        "document_structure"
      ],
      "estimatedMinutes": 5,
      "summary": "Basisstructuur met zichtbare tekst in de body.",
      "order": 2
    },
    {
      "title": "Oefening 3 — Een Goede Titel",
      "markdown": "# Een Goede Titel\n\nDe `<title>` staat in de **head** en verschijnt op het tabblad. Dat is niet hetzelfde als een kop (`h1`) op je pagina.\n\n## Gevraagd\n- Schrijf een HTML-pagina voor jouw favoriete gerecht.\n- Gebruik de basisstructuur.\n- Zet in de head: `<title>Mijn Favoriete Gerecht</title>`\n- In de body: zet de tekst **Vegetarisch Kapsalon**.\n\n> Tip: juiste openingstags en sluitingstags.",
      "starter": "<!DOCTYPE html>",
      "eval": {
        "enforceText": true,
        "checks": [
          {
            "kind": "doctype"
          },
          {
            "kind": "tag",
            "selector": "html",
            "sourceRequired": true
          },
          {
            "kind": "tag",
            "selector": "head",
            "sourceRequired": true
          },
          {
            "kind": "tag",
            "selector": "body",
            "sourceRequired": true
          },
          {
            "kind": "tag",
            "selector": "title"
          },
          {
            "kind": "titleEquals",
            "value": "Mijn Favoriete Gerecht",
            "textCheck": true
          },
          {
            "kind": "textContains",
            "selector": "body",
            "text": "Vegetarisch Kapsalon",
            "textCheck": true
          }
        ]
      },
      "id": "ex03-title",
      "chapterId": "basisstructuur",
      "concepts": [
        "document_structure",
        "metadata_title"
      ],
      "estimatedMinutes": 7,
      "summary": "Verschil tussen de title in de head en zichtbare inhoud in de body.",
      "order": 3
    },
    {
      "title": "Oefening 4 — Koppen in HTML",
      "markdown": "# Koppen in HTML: Leren van Boeken en Kranten\n\nKoppen structureren je pagina: `h1` (hoofdkop), `h2` (subkop), ...\n\n## Gevraagd\n- Maak een pagina over jouw favoriete gerecht.\n- `<title>Mijn Favoriete Gerecht</title>`\n- In de body:\n  - `<h1>` met de naam van het gerecht\n  - `<h2>` met een subtitel (bv. \"Waarom dit mijn favoriet is\")\n\n```\n<body>\n  <h1>Vegetarisch Kapsalon</h1>\n  <h2>Waarom dit mijn favoriet is</h2>\n</body>\n```",
      "starter": "<!DOCTYPE html>",
      "eval": {
        "enforceText": false,
        "checks": [
          {
            "kind": "doctype"
          },
          {
            "kind": "tag",
            "selector": "html",
            "sourceRequired": true
          },
          {
            "kind": "tag",
            "selector": "head",
            "sourceRequired": true
          },
          {
            "kind": "tag",
            "selector": "body",
            "sourceRequired": true
          },
          {
            "kind": "tag",
            "selector": "title"
          },
          {
            "kind": "tag",
            "selector": "h1"
          },
          {
            "kind": "tag",
            "selector": "h2"
          },
          {
            "kind": "nonEmpty",
            "selector": "h1"
          },
          {
            "kind": "nonEmpty",
            "selector": "h2"
          }
        ]
      },
      "id": "ex04-koppen",
      "chapterId": "tekststructuur",
      "concepts": [
        "text_structure"
      ],
      "estimatedMinutes": 7,
      "summary": "Koppen gebruiken om een webpagina te structureren.",
      "order": 4
    },
    {
      "title": "Oefening 5 — Alinea's in HTML",
      "markdown": "# Alinea's in HTML: Vertel het Verhaal van je Gerecht\n\nAlinea's maak je met `<p>`.\n\n## Gevraagd\n- Maak een HTML-pagina over **Vegetarisch Kapsalon**.\n- `<title>Het verhaal achter het kapsalon</title>`\n- In de body:\n  - `<h1>Vegetarisch Kapsalon</h1>`\n  - `<h2>De Geschiedenis</h2>`\n  - minstens 1 alinea (`p`) met een korte uitleg.",
      "starter": "<!DOCTYPE html>",
      "eval": {
        "enforceText": true,
        "checks": [
          {
            "kind": "doctype"
          },
          {
            "kind": "tag",
            "selector": "html",
            "sourceRequired": true
          },
          {
            "kind": "tag",
            "selector": "head",
            "sourceRequired": true
          },
          {
            "kind": "tag",
            "selector": "body",
            "sourceRequired": true
          },
          {
            "kind": "titleEquals",
            "value": "Het verhaal achter het kapsalon",
            "textCheck": true
          },
          {
            "kind": "textEquals",
            "selector": "h1",
            "value": "Vegetarisch Kapsalon",
            "textCheck": true
          },
          {
            "kind": "textEquals",
            "selector": "h2",
            "value": "De Geschiedenis",
            "textCheck": true
          },
          {
            "kind": "tag",
            "selector": "p"
          },
          {
            "kind": "minTextLength",
            "selector": "p",
            "n": 20
          }
        ]
      },
      "id": "ex05-alineas",
      "chapterId": "tekststructuur",
      "concepts": [
        "text_structure"
      ],
      "estimatedMinutes": 8,
      "summary": "Alinea’s toevoegen en voldoende inhoud schrijven.",
      "order": 5
    },
    {
      "title": "Oefening 6 — Afbeeldingen in HTML",
      "markdown": "# Afbeeldingen in HTML: Breng je Gerecht tot Leven\n\nGebruik `<img>` met `src`, `alt` en `width`.\n\n## Gevraagd\n- Maak een pagina over **Kapsalon**.\n- `<title>Het Verhaal van Kapsalon</title>`\n- In de body:\n  - `<h1>Kapsalon</h1>`\n  - `<h2>De Geschiedenis</h2>`\n  - een alinea\n  - een afbeelding met `src`, `alt`, `width`\n\nGebruik de meegeleverde voorbeeldafbeelding of kies een eigen bron. Als je jouw HTML-bestand verplaatst, neem ook de afbeelding mee met dezelfde relatieve mapstructuur.",
      "starter": "<!DOCTYPE html>\n...\n\n  <img src=\"assets/learning/kapsalon.png\" alt=\"Illustratie van een schotel kapsalon\" width=\"50%\">\n...",
      "eval": {
        "enforceText": true,
        "checks": [
          {
            "kind": "doctype"
          },
          {
            "kind": "tag",
            "selector": "html",
            "sourceRequired": true
          },
          {
            "kind": "tag",
            "selector": "head",
            "sourceRequired": true
          },
          {
            "kind": "tag",
            "selector": "body",
            "sourceRequired": true
          },
          {
            "kind": "titleEquals",
            "value": "Het Verhaal van Kapsalon",
            "textCheck": true
          },
          {
            "kind": "textEquals",
            "selector": "h1",
            "value": "Kapsalon",
            "textCheck": true
          },
          {
            "kind": "textEquals",
            "selector": "h2",
            "value": "De Geschiedenis",
            "textCheck": true
          },
          {
            "kind": "tag",
            "selector": "p"
          },
          {
            "kind": "minTextLength",
            "selector": "p",
            "n": 20
          },
          {
            "kind": "tag",
            "selector": "img"
          },
          {
            "kind": "attrPresent",
            "selector": "img",
            "attr": "src"
          },
          {
            "kind": "attrPresent",
            "selector": "img",
            "attr": "alt"
          },
          {
            "kind": "attrPresent",
            "selector": "img",
            "attr": "width"
          }
        ]
      },
      "id": "ex06-afbeeldingen",
      "chapterId": "media-lijsten",
      "concepts": [
        "attributes_media"
      ],
      "estimatedMinutes": 8,
      "summary": "Afbeeldingen toevoegen met src, alt en width.",
      "order": 6
    },
    {
      "title": "Oefening 7 — Geordende lijsten (ol)",
      "markdown": "# Geordende Lijsten in HTML: Stap-voor-stap Recepten\n\nGebruik `<ol>` met `<li>` items.\n\n## Gevraagd\n- Maak een pagina over **Vegetarisch Kapsalon**.\n- `<title>Het Verhaal van Kapsalon</title>`\n- In de body: `h1`, `h2` (\"Het Recept\"), alinea, afbeelding, en een **geordende lijst** met de stappen van het recept.",
      "starter": "<!DOCTYPE html>\n...\n\n  <img src=\"assets/learning/kapsalon.png\" alt=\"Illustratie van een schotel kapsalon\" width=\"50%\">\n\n  <ol>\n    <li></li>\n  </ol>\n\n...",
      "eval": {
        "enforceText": false,
        "checks": [
          {
            "kind": "doctype"
          },
          {
            "kind": "tag",
            "selector": "html",
            "sourceRequired": true
          },
          {
            "kind": "tag",
            "selector": "head",
            "sourceRequired": true
          },
          {
            "kind": "tag",
            "selector": "body",
            "sourceRequired": true
          },
          {
            "kind": "tag",
            "selector": "ol"
          },
          {
            "kind": "minCount",
            "selector": "ol li",
            "n": 7
          },
          {
            "kind": "tag",
            "selector": "img"
          },
          {
            "kind": "attrPresent",
            "selector": "img",
            "attr": "src"
          },
          {
            "kind": "attrPresent",
            "selector": "img",
            "attr": "alt"
          },
          {
            "kind": "attrPresent",
            "selector": "img",
            "attr": "width"
          }
        ]
      },
      "id": "ex07-geordende-lijsten",
      "chapterId": "media-lijsten",
      "concepts": [
        "lists"
      ],
      "estimatedMinutes": 9,
      "summary": "Een stappenplan maken met een geordende lijst.",
      "order": 7
    },
    {
      "title": "Oefening 8 — Ongeordende lijsten (ul)",
      "markdown": "# Ongeordende Lijsten in HTML: Boodschappenlijstje\n\nGebruik `<ul>` met `<li>`.\n\n## Gevraagd\n- Maak een pagina over **Vegetarisch Kapsalon**.\n- Op deze pagina beschrijven we de items van ons boodschappenlijstje.\n- Gebruik: title, h1, h2, img, **ol** (stappen), **ul** (ingrediënten).\n- Voor de ul: minstens 6 ingrediënten.",
      "starter": "<!DOCTYPE html>\n...\n  <ol>\n    <li></li>\n  </ol>\n\n  <ul>\n    <li></li>\n  </ul>\n\n...",
      "eval": {
        "enforceText": false,
        "checks": [
          {
            "kind": "doctype"
          },
          {
            "kind": "tag",
            "selector": "html",
            "sourceRequired": true
          },
          {
            "kind": "tag",
            "selector": "head",
            "sourceRequired": true
          },
          {
            "kind": "tag",
            "selector": "body",
            "sourceRequired": true
          },
          {
            "kind": "tag",
            "selector": "ol"
          },
          {
            "kind": "minCount",
            "selector": "ol li",
            "n": 3
          },
          {
            "kind": "tag",
            "selector": "ul"
          },
          {
            "kind": "minCount",
            "selector": "ul li",
            "n": 6
          },
          {
            "kind": "tag",
            "selector": "img"
          },
          {
            "kind": "attrPresent",
            "selector": "img",
            "attr": "src"
          },
          {
            "kind": "attrPresent",
            "selector": "img",
            "attr": "alt"
          },
          {
            "kind": "attrPresent",
            "selector": "img",
            "attr": "width"
          }
        ]
      },
      "id": "ex08-ongeordende-lijsten",
      "chapterId": "media-lijsten",
      "concepts": [
        "lists"
      ],
      "estimatedMinutes": 9,
      "summary": "Een boodschappenlijst maken met een ongeordende lijst.",
      "order": 8
    },
    {
      "title": "Oefening 9 — Video toevoegen",
      "markdown": "# Video toevoegen aan jouw webpagina\n\n## Gevraagd\n- Werk verder op jouw pagina van oefening 8. Heb je nog geen pagina, gebruik dan de basisstructuur in de editor.\n- Plaats een `<iframe>` in de `<body>` en vul het `src`-attribuut in met de embedlink van een relevante video. Gebruik bijvoorbeeld een YouTube-embedlink.\n\nDe controle kijkt of de iframe in de pagina staat en een bron heeft. Of de video afspeelt hangt ook af van de videodienst, je browser en het schoolnetwerk.",
      "starter": "<!DOCTYPE html>\n<html lang=\"nl\">\n<head>\n  <title>Mijn pagina met video</title>\n</head>\n<body>\n  <!-- Plaats hier jouw iframe met een embedlink in src. -->\n</body>\n</html>",
      "eval": {
        "enforceText": false,
        "checks": [
          {
            "kind": "doctype"
          },
          {
            "kind": "tag",
            "selector": "html",
            "sourceRequired": true
          },
          {
            "kind": "tag",
            "selector": "head",
            "sourceRequired": true
          },
          {
            "kind": "tag",
            "selector": "body",
            "sourceRequired": true
          },
          {
            "kind": "tag",
            "selector": "body iframe"
          },
          {
            "kind": "attrPresent",
            "selector": "body iframe",
            "attr": "src"
          }
        ]
      },
      "id": "ex09-video",
      "chapterId": "media-lijsten",
      "concepts": [
        "embed",
        "attributes_media"
      ],
      "estimatedMinutes": 7,
      "summary": "Een video of andere externe inhoud insluiten met iframe.",
      "starterFromExerciseId": "ex08-ongeordende-lijsten",
      "order": 9
    },
    {
      "title": "Creatieve oefening 10 — Synthese: Favoriete gerecht",
      "markdown": "# Synthese — Maak een receptenpagina\n\nMaak een webpagina over een gerecht dat jij graag eet. Een klasgenoot moet het recept snel kunnen begrijpen.\n\n## Gevraagd\n- Gebruik de volledige HTML-basisstructuur. Geef de browsertab een eigen titel en gebruik een hoofdkop en minstens één tussenkop.\n- Schrijf een korte inleiding in een alinea.\n- Voeg een afbeelding toe met een bron in src en een beschrijving in alt. Je mag assets/learning/kapsalon.png gebruiken als de afbeelding bij je pagina past of een andere afbeelding kiezen die al voor de les beschikbaar is.\n- Maak een ongeordende ingrediëntenlijst (ul) en een geordende stappenlijst (ol), elk met minstens drie eigen li-items.\n- Controleer je HTML en kijk in de preview. Bekijk na je eerste afgeronde controle het uitgewerkte voorbeeld als je hulp nodig hebt.\n\nBij de nabespreking kijkt je leerkracht ook naar de volgorde van de stappen, duidelijke koppen en of je afbeeldingsbeschrijving bij de pagina past. Een video mag erbij als extra.",
      "starter": "<!DOCTYPE html>\n<html lang=\"nl\">\n<head>\n  <meta charset=\"utf-8\">\n  <title></title>\n</head>\n<body>\n  <!-- Voeg je koppen, inleiding, afbeelding en lijsten toe. -->\n</body>\n</html>",
      "eval": {
        "enforceText": false,
        "checks": [
          {
            "kind": "doctype"
          },
          {
            "kind": "tag",
            "selector": "html",
            "sourceRequired": true
          },
          {
            "kind": "tag",
            "selector": "head",
            "sourceRequired": true
          },
          {
            "kind": "tag",
            "selector": "body",
            "sourceRequired": true
          },
          {
            "kind": "nonEmpty",
            "selector": "head title"
          },
          {
            "kind": "nonEmpty",
            "selector": "body h1"
          },
          {
            "kind": "nonEmpty",
            "selector": "body h2"
          },
          {
            "kind": "nonEmpty",
            "selector": "body p"
          },
          {
            "kind": "tag",
            "selector": "body img"
          },
          {
            "kind": "attrPresent",
            "selector": "body img",
            "attr": "src"
          },
          {
            "kind": "attrPresent",
            "selector": "body img",
            "attr": "alt"
          },
          {
            "kind": "minListItems",
            "selector": "body ul",
            "n": 3
          },
          {
            "kind": "minListItems",
            "selector": "body ol",
            "n": 3
          }
        ]
      },
      "id": "ex10-synthese-gerecht",
      "chapterId": "synthese",
      "concepts": [
        "synthesis"
      ],
      "estimatedMinutes": 25,
      "summary": "Een receptenpagina voor een klasgenoot maken met duidelijke structuur, een toegankelijke afbeelding en twee soorten lijsten.",
      "order": 10,
      "revision": "ex10-recept-v1",
      "rubricRevision": "ex10-recept-rubric-v1",
      "workedExample": "<!DOCTYPE html>\n<html lang=\"nl\">\n<head>\n  <meta charset=\"utf-8\">\n  <title>Kapsalon met geroosterde groenten</title>\n</head>\n<body>\n  <main>\n    <h1>Kapsalon met geroosterde groenten</h1>\n    <p>Voor dit recept mengen we knapperige friet met geroosterde groenten en frisse sla.</p>\n    <img src=\"assets/learning/kapsalon.png\" alt=\"Schotel met friet, groene sla en rode stukjes tomaat\">\n    <h2>Ingrediënten</h2>\n    <ul>\n      <li>Friet</li>\n      <li>Paprika en courgette</li>\n      <li>Sla en tomaat</li>\n    </ul>\n    <h2>Bereiding</h2>\n    <ol>\n      <li>Bak de friet volgens de aanwijzingen op de verpakking.</li>\n      <li>Snijd de paprika en courgette en rooster ze in de oven.</li>\n      <li>Verdeel de groenten over de friet en voeg de sla en tomaat toe.</li>\n    </ol>\n  </main>\n</body>\n</html>"
    },
    {
      "title": "Creatieve oefening 11 — Synthese: Favoriete artiest",
      "markdown": "# Synthese - Jouw Favoriete Artiest\n\n## Gevraagd\nMaak een HTML-pagina voor jouw favoriete artiest.\n\nZorg dat aanwezig is:\n- `title` (tabblad)\n- `h1` hoofdtitel\n- minstens 2 subtitels (`h2`)\n- minstens 2 alinea's (`p`)\n- minstens 1 vet woord (`<b>` of `<strong>`)\n- minstens 1 schuingedrukt woord (`<i>` of `<em>`)\n- `img`\n- `iframe`\n- een lijst met albums (ol of ul) met minstens 3 items",
      "starter": "\n...",
      "eval": {
        "enforceText": false,
        "checks": [
          {
            "kind": "doctype"
          },
          {
            "kind": "tag",
            "selector": "html",
            "sourceRequired": true
          },
          {
            "kind": "tag",
            "selector": "head",
            "sourceRequired": true
          },
          {
            "kind": "tag",
            "selector": "body",
            "sourceRequired": true
          },
          {
            "kind": "tag",
            "selector": "title"
          },
          {
            "kind": "nonEmpty",
            "selector": "title"
          },
          {
            "kind": "tag",
            "selector": "h1"
          },
          {
            "kind": "nonEmpty",
            "selector": "h1"
          },
          {
            "kind": "minCount",
            "selector": "h2",
            "n": 2
          },
          {
            "kind": "minCount",
            "selector": "p",
            "n": 2
          },
          {
            "kind": "anySelector",
            "selectors": [
              "b",
              "strong"
            ]
          },
          {
            "kind": "anySelector",
            "selectors": [
              "i",
              "em"
            ]
          },
          {
            "kind": "tag",
            "selector": "img"
          },
          {
            "kind": "attrPresent",
            "selector": "img",
            "attr": "src"
          },
          {
            "kind": "attrPresent",
            "selector": "img",
            "attr": "alt"
          },
          {
            "kind": "tag",
            "selector": "iframe"
          },
          {
            "kind": "attrPresent",
            "selector": "iframe",
            "attr": "src"
          },
          {
            "kind": "anySelector",
            "selectors": [
              "ol",
              "ul"
            ]
          },
          {
            "kind": "minCountEitherList",
            "n": 3
          }
        ]
      },
      "id": "ex11-synthese-artiest",
      "chapterId": "synthese",
      "concepts": [
        "synthesis",
        "text_structure",
        "attributes_media"
      ],
      "estimatedMinutes": 18,
      "summary": "Een creatieve pagina over een artiest bouwen.",
      "order": 11
    },
    {
      "title": "Creatieve oefening 12 — Synthese: Favoriete film",
      "markdown": "# Synthese - Jouw Favoriete Film\n\n## Gevraagd\nMaak een HTML-pagina voor jouw favoriete film.\n\nZorg dat aanwezig is:\n- `title`\n- `h1`\n- minstens 2 subtitels (`h2`)\n- minstens 2 alinea's (`p`)\n- minstens 1 vet en 1 schuingedrukt woord\n- `img`\n- `iframe`\n- lijst met minstens 5 acteurs (ol of ul)",
      "starter": "\n...",
      "eval": {
        "enforceText": false,
        "checks": [
          {
            "kind": "doctype"
          },
          {
            "kind": "tag",
            "selector": "html",
            "sourceRequired": true
          },
          {
            "kind": "tag",
            "selector": "head",
            "sourceRequired": true
          },
          {
            "kind": "tag",
            "selector": "body",
            "sourceRequired": true
          },
          {
            "kind": "tag",
            "selector": "title"
          },
          {
            "kind": "nonEmpty",
            "selector": "title"
          },
          {
            "kind": "tag",
            "selector": "h1"
          },
          {
            "kind": "nonEmpty",
            "selector": "h1"
          },
          {
            "kind": "minCount",
            "selector": "h2",
            "n": 2
          },
          {
            "kind": "minCount",
            "selector": "p",
            "n": 2
          },
          {
            "kind": "anySelector",
            "selectors": [
              "b",
              "strong"
            ]
          },
          {
            "kind": "anySelector",
            "selectors": [
              "i",
              "em"
            ]
          },
          {
            "kind": "tag",
            "selector": "img"
          },
          {
            "kind": "attrPresent",
            "selector": "img",
            "attr": "src"
          },
          {
            "kind": "attrPresent",
            "selector": "img",
            "attr": "alt"
          },
          {
            "kind": "tag",
            "selector": "iframe"
          },
          {
            "kind": "attrPresent",
            "selector": "iframe",
            "attr": "src"
          },
          {
            "kind": "anySelector",
            "selectors": [
              "ol",
              "ul"
            ]
          },
          {
            "kind": "minCountEitherList",
            "n": 5
          }
        ]
      },
      "id": "ex12-synthese-film",
      "chapterId": "synthese",
      "concepts": [
        "synthesis",
        "text_structure",
        "attributes_media"
      ],
      "estimatedMinutes": 18,
      "summary": "Een creatieve pagina over een film bouwen.",
      "order": 12
    },
    {
      "title": "Creatieve oefening 13 — Synthese: Favoriete dier",
      "markdown": "# Synthese - Jouw Favoriete Dier\n\n## Gevraagd\nMaak een HTML-pagina voor jouw favoriete dier.\n\nZorg dat aanwezig is:\n- `title`\n- `h1`\n- minstens 2 subtitels (`h2`)\n- minstens 2 alinea's (`p`)\n- minstens 1 vet en 1 schuingedrukt woord\n- `img`\n- `iframe`\n- lijst met 5 naamvoorstellen (ol of ul)",
      "starter": "\n...",
      "eval": {
        "enforceText": false,
        "checks": [
          {
            "kind": "doctype"
          },
          {
            "kind": "tag",
            "selector": "html",
            "sourceRequired": true
          },
          {
            "kind": "tag",
            "selector": "head",
            "sourceRequired": true
          },
          {
            "kind": "tag",
            "selector": "body",
            "sourceRequired": true
          },
          {
            "kind": "tag",
            "selector": "title"
          },
          {
            "kind": "nonEmpty",
            "selector": "title"
          },
          {
            "kind": "tag",
            "selector": "h1"
          },
          {
            "kind": "nonEmpty",
            "selector": "h1"
          },
          {
            "kind": "minCount",
            "selector": "h2",
            "n": 2
          },
          {
            "kind": "minCount",
            "selector": "p",
            "n": 2
          },
          {
            "kind": "anySelector",
            "selectors": [
              "b",
              "strong"
            ]
          },
          {
            "kind": "anySelector",
            "selectors": [
              "i",
              "em"
            ]
          },
          {
            "kind": "tag",
            "selector": "img"
          },
          {
            "kind": "attrPresent",
            "selector": "img",
            "attr": "src"
          },
          {
            "kind": "attrPresent",
            "selector": "img",
            "attr": "alt"
          },
          {
            "kind": "tag",
            "selector": "iframe"
          },
          {
            "kind": "attrPresent",
            "selector": "iframe",
            "attr": "src"
          },
          {
            "kind": "anySelector",
            "selectors": [
              "ol",
              "ul"
            ]
          },
          {
            "kind": "minCountEitherList",
            "n": 5
          }
        ]
      },
      "id": "ex13-synthese-dier",
      "chapterId": "synthese",
      "concepts": [
        "synthesis",
        "text_structure",
        "attributes_media"
      ],
      "estimatedMinutes": 18,
      "summary": "Een creatieve pagina over een dier bouwen.",
      "order": 13
    },
    {
      "title": "Oefening 14 — Tekst exact namaken",
      "markdown": "# Tekst exact namaken\n\n## Gevraagd\n- Neem de titelregel en beide alinea’s hieronder over in dezelfde volgorde. Gebruik een `<p>` of `<h1>` voor de titelregel en een `<p>` per alinea.\n- Geef dezelfde woorden vet, cursief en onderstreept weer. Gebruik `<b>` of `<strong>` voor vet, `<i>` of `<em>` voor cursief, en `<u>` voor onderstreping.\n- Leestekens en hoofdletters tellen mee. Witruimte door inspringen of afbreken van bronregels wordt genegeerd.",
      "referenceMarkdown": "Richard Ayoade\n\n**Richard Ayoade** (<u>born 23 May 1977</u>) is a British comedian, actor, writer, director, and presenter. He played the role of socially awkward IT technician **Maurice Moss** in Channel 4 sitcom *The IT Crowd*(2006–2013), for which he won the 2014 **BAFTA** for Best Male Comedy Performance. \n\nAyoade has written three comedic film-focused books: ***Ayoade on Ayoade: A Cinematic Odyssey*** (2014), *<u>The Grip of Film</u>* (2017), and **<u>Ayoade on Top</u>** (2019), as well as the children's book ***<u>The Book That No One Wanted to Read</u>*** (2022), illustrated by Tor Freeman. ",
      "starter": "<!DOCTYPE html>",
      "eval": {
        "enforceText": true,
        "checks": [
          {
            "kind": "doctype"
          },
          {
            "kind": "tag",
            "selector": "html",
            "sourceRequired": true
          },
          {
            "kind": "tag",
            "selector": "head",
            "sourceRequired": true
          },
          {
            "kind": "tag",
            "selector": "body",
            "sourceRequired": true
          },
          {
            "kind": "tag",
            "selector": "title"
          },
          {
            "kind": "formattedCopy"
          }
        ]
      },
      "id": "ex14-tekst-namaken",
      "chapterId": "tekststructuur",
      "concepts": [
        "text_structure"
      ],
      "estimatedMinutes": 12,
      "summary": "Een gegeven tekst zo nauwkeurig mogelijk structureren met HTML.",
      "order": 14
    }
  ]
};
window.HTMLK_EXERCISES = window.HTMLK_CONTENT.exercises;
