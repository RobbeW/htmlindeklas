# Handoff voor de HTML-pilot

Dit is het formaatbesluit voor de synthetische proef met oefening 10. Eén download bevat de bevroren bron, een manifest en een leesbaar overzicht. De download krijgt als voorkeursnaam `HTML-ex10-<submissionId>.zip`. De leerling kan dat bestand bewaren, opnieuw downloaden en zelf uploaden bij de juiste schoolopdracht.

**Voor de klasproef.** Controleer met een fictief bestand of de schoolopdracht een ZIP aanvaardt en welke limieten voor naam en bestandsgrootte gelden. Leg bij een afwijking de toegestane overdracht met de leerkracht vast. De ontvangstbevestiging staat in het schoolplatform. De HTML-app toont alleen de status van haar lokale download.

Het besluit volgt twee bestaande patronen. JS bindt de correctiesleutel en het nakijken aan de precieze opdracht en versie en houdt bronbewijs apart van verouderde uitvoer. Blockly toont het exacte bestand en beschrijft de handmatige upload na controle. Zie de [JS-handleiding](../../jsindeklas/grading/README.md), [Blockly-overzicht](../../Blockly/assessment/assessment.js) en de [HTML-pilot](html-pilot.md).

## Drie bestanden

| Bestandsnaam in de ZIP | Inhoud |
|---|---|
| `answer.html` | De exacte bron van de gekozen revisie, in UTF-8 zonder toegevoegde BOM. Bewaar witruimte en regeleinden zoals ze bij het bevriezen waren. |
| `manifest.json` | UTF-8 JSON met versie, identiteit, bronreferentie en controlebewijs volgens het schema hieronder. |
| `review.pdf` | Een Nederlandstalig leesoverzicht met de opdracht, gekozen revisie, status, samenvatting van de controle, en de ID en vingerafdruk van de bron. Toon bron als tekst. Een previewfragment mag alleen bij dezelfde bron horen. |

De ZIP heeft die drie unieke, hoofdlettergevoelige bestandsnamen direct aan de wortel. De ontvanger gebruikt de schoolcontext voor de leerlingkoppeling en leest de HTML als bronbewijs. Verwijs voor een meegeleverde lesafbeelding naar een vertrouwde kopie uit de opdrachtversie. Externe bronnen of scripts zijn voor de beoordeling niet nodig.

De applicatie begrenst de HTML-bron op 512 KiB. De lokale intake aanvaardt ZIP met store- of deflate-compressie tot 16 MiB, met maximaal 512 KiB voor de HTML, 64 KiB voor het manifest en 12 MiB voor het leesoverzicht. Raadpleeg de handleiding voor de klasmap en het auditlog. [Lokale intake](../grading/README.md)

Stel voor de proef de schoolopdracht in via het optionele HTTPS-veld `schoolSubmissionUrl` bij oefening 10. Bij een leeg veld verwijzen de instructies naar de opdracht die de leerkracht aanduidt. De knop **Voortgang wissen** wist ook de bevroren inzendingen voor het gekozen bereik op dit toestel. Beheer eerder gedownloade bestanden via de downloadmap. [Oefenconfiguratie](../content/exercises.js)

## Manifest v1

| Veld | Betekenis |
|---|---|
| `format`, `schemaVersion` | Letterlijk `htmlindeklas-submission` en geheel getal `1`. |
| `submissionId`, `createdAt` | Unieke UUID en UTC-tijd waarop deze inzending is bevroren. Opnieuw downloaden gebruikt dezelfde ID en dezelfde bevroren bestanden. |
| `courseId`, `exerciseId`, `exerciseRevision`, `rubricRevision` | Stabiele cursus en oefening, plus expliciete opdracht- en rubricrevisies. Voor deze proef geldt `htmlk-18-12-2025`, `ex10-synthese-gerecht`, `ex10-recept-v1` en `ex10-recept-rubric-v1`. |
| `identity.classCode`, `identity.learnerCode` | Klas- en leerlingcode die de leerkracht via de lokale klaslijst koppelt. Voor de synthetische proef zijn het fictieve codes. |
| `source.file`, `source.encoding`, `source.byteLength`, `source.sha256` | Letterlijk `answer.html`, `utf-8`, het aantal bytes en de SHA-256 in kleine hexadecimale letters, berekend over het hele `answer.html`-bestand. |
| `state` | Een van `checked_pass`, `checked_fail`, `draft` en `blank`. |
| `check` | Bij een afgeronde controle een object met `checkedAt` in UTC, `sourceSha256`, `outcome` (`pass` of `fail`) en `diagnostics`. Een diagnose bevat `category`, een stabiele `code` en, zodra betrouwbaar, een positief geheel regel- of kolomnummer. |
| `review.file`, `review.language` | Letterlijk `review.pdf` en `nl`. |

De bronstatus is `draft` wanneer dezelfde bron geen afgeronde controle heeft, ook bij een gedeeltelijke syntaxcontrole. Bij `draft` of `blank` is `check` gelijk aan `null`. Bewaar bij een bewust blanco inzending de lege of uitsluitend uit witruimte bestaande bron exact. Bij een afgeronde controle moet `check.sourceSha256` overeenkomen met `source.sha256` en moet `check.outcome` passen bij `state`. Diagnoses zijn leerfeedback uit de browser. De leerkracht baseert een markering op de bron en rubric, met de diagnoses als context.

## Intake en vergelijken

1. Controleer vóór intake de structuur en omvang van het archief, de drie verwachte bestanden, het manifest en de versie. Houd de oorspronkelijke inzending lokaal apart.
2. Controleer `byteLength` en SHA-256 op de originele bronbytes. De vingerafdruk bevestigt dat de ontvangen bron overeenkomt met de bytes uit het manifest. De schoolopdracht en de leerkracht leveren de koppeling aan de leerling en de beslissing over welke inzending telt.
3. Herken dezelfde ID met identieke inhoud als een herhaling. Meld dezelfde ID met afwijkende inhoud als conflict. Een volgende inzending met gewijzigde bron krijgt een nieuwe ID, ook wanneer ze dezelfde oefening en rubric gebruikt. Een lokaal exporttijdstip helpt bij het sorteren. Bij meerdere inzendingen bepaalt de leerkracht de actieve versie volgens de schoolopdracht.
4. Geef een los bestaand PDF-bestand het label **Legacy PDF · bronbytes onbekend**. Bewaar het origineel en laat de leerkracht het zichtbaar bewijs beoordelen. Behandel een onbekende revisie of een onleesbaar bestand als een aparte intakekwestie.

## Synthetische proefgevallen

Het [voorbeeldmanifest](../tests/fixtures/html/pilot/submission-revised.json) hoort bij [de herziene bron](../tests/fixtures/html/pilot/answer-revised.html) zoals de editor die met LF-regeleinden aanbiedt. Het leesoverzicht voor die bron toont **Controle geslaagd**, oefening 10, fictieve leerlingcode TEST-01, de manifest-ID en de vingerafdruk. De bron blijft apart leesbaar in het archief.

| Geval | Verwachte behandeling |
|---|---|
| Identieke download opnieuw | Dezelfde drie bevroren bestanden. Intake herkent de bestaande inzending. |
| Gedeeltelijke HTML daarna verbeterd | De [eerste bron](../tests/fixtures/html/pilot/answer-partial.html) en de [herziening](../tests/fixtures/html/pilot/answer-revised.html) krijgen verschillende bronvingerafdrukken en inzendings-ID’s. De eerste controle blijft raadpleegbaar. |
| Losse PDF zonder manifest | Label als legacy en beoordeel het zichtbare bewijs apart. |
| Bewust blanco antwoord | Behoud de exacte lege bron, zet `state` op `blank` en `check` op `null`. |
| Onbekende versie of afwijkende bron | Plaats de inzending bij de te herstellen intakekwesties. Geef aan welk bestand, veld of versie afwijkt. |
