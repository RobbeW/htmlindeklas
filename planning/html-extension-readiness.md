# Voorbereiding van de volgende HTML-uitbreidingen

De klasproef bepaalt of het project rond links en het klasoverzicht op de planning komen. De onderstaande voorstellen geven de leerkracht concrete keuzes voor die nabespreking. [Klasproef](html-pilot.md)

## EXT-01 · Van één pagina naar een kleine site

Gebruik de receptenpagina als vertrekpunt. Laat leerlingen eerst een link met beschrijvende tekst toevoegen. Laat hen daarna een startpagina en een receptenpagina met elkaar verbinden. Met één extra afbeelding oefenen ze het verschil tussen een bestand naast de pagina en een bestand in een bovenliggende map. De twee pagina's vormen daarna een bruikbaar vertrekpunt voor CSS of JavaScript.

| Bestand | Opdracht |
|---|---|
| `index.html` | Introduceer het recept en verwijs met een beschrijvende link naar `pages/recept.html`. |
| `pages/recept.html` | Gebruik de bestaande receptenpagina. Voeg een link terug naar `../index.html` en laad de lesafbeelding uit `../assets/`. |
| `assets/kapsalon.png` | Gebruik een meegeleverd bestand met vast pad. Laat de leerling een relevante alternatieve tekst schrijven. |

De preview heeft een lijst van projectbestanden nodig. Bepaal de bestemming van relatieve links vanuit de open projectpagina. Toon een melding wanneer een doel ontbreekt of buiten de projectmap valt. Open een geldig projectdoel in dezelfde afgeschermde preview. Laat de controle de bestemming en de duidelijkheid van de linktekst afzonderlijk beoordelen. `Lees het recept voor kapsalon` en `Bekijk de bereidingsstappen` zijn beide mogelijke leerlingenkeuzes. Een leerkracht kan op betekenis beoordelen.

Export moet de twee exacte bronbestanden en de lokale afbeelding in dezelfde mappenstructuur bewaren. Controleer de gedownloade en uitgepakte site in een gewone browser zonder netwerk. De huidige onderwijs-ZIP bevat één bronbestand en versiegebonden controlebewijs. Als het project ook beoordeeld wordt, ontwerp een apart versiegebonden inzendingsformaat voor meerdere bronnen voordat de oefening in de catalogus verschijnt. [Inzendingscontract](html-submission-contract.md)

| Synthetische controle | Verwacht resultaat |
|---|---|
| Open een schone, uitgepakte oefenmap. | De startpagina, receptenpagina, teruglink en afbeelding werken offline. |
| Verander alleen de tekst van de link. | De alternatieve beschrijving blijft bruikbaar en het pad blijft hetzelfde. |
| Verander het doel in `pages/recepten.html`. | De controle moet het ontbrekende relatieve doel aanwijzen. |

De uitgepakte proefmap is offline in Chromium getest. De behouden bestanden, heen- en teruglink, lokale afbeelding en alternatieve linktekst werkten. Chromium meldde dat het gewijzigde doel ontbrak. Deze bronproef dient als referentie voor de latere app-preview en checker.

Gebruik in de nabespreking het aantal leerlingen dat uitleg nodig had bij lokale afbeeldingen of opbouw van bronbestanden. Vraag of de stap naar relatieve paden past bij de beschikbare lestijd en het volgende lesdoel.

## EXT-02 · Privéoverzicht voor een vervolgles

Begin met één klas, één opdrachtrevisie en één rubricversie met dezelfde rubricvingerafdruk. Gebruik de lijst van verwachte leerlingen en de inzending die de leerkracht selecteerde. Tel alleen goedgekeurde beslissingen uit de actuele reviewrevisie. Een geselecteerde inzending waarvan de nieuwste correctie nog een concept is, krijgt de status in nakijkwerk. De eerdere review blijft in het dossier.

Toon eerst de dekking. Verdeel het aantal verwachte leerlingen over goedgekeurd, in nakijkwerk, ontbrekend, keuze nodig en ongeldige selectie. Voor ieder criterium is de noemer het aantal opgenomen goedgekeurde beoordelingen waarvoor het criterium van toepassing is. Toon hoeveel daarvan `missing` en `partly_met` zijn. Geef per veelvoorkomend punt één suggestie voor een klassikale herhaling. Houd leerlingcodes, vrije notities, cijfers en woordelijke feedback in het nakijkdossier. Het overzicht blijft in de besloten leerkrachtomgeving.

| Synthetisch voorbeeld met zeven verwachte leerlingen | Telt mee in de criteriumcijfers |
|---|---|
| Goedgekeurde correctie met ingevulde alt-tekst en gedeeltelijke stappenlijst. | Alleen de correctie. |
| Eerdere goedkeuring, gevolgd door een correctie in concept. | In nakijkwerk. |
| Geen ingezonden werk. | Ontbrekend. |
| Twee versies zonder gekozen inzending. | Keuze nodig. |
| Eén goedgekeurde inzending, zonder alt-tekst. | Goedgekeurd. |
| Twee versies waarvan de gekozen versie een gedeeltelijk beoordeelde alt-tekst heeft. | Alleen de gekozen goedgekeurde inzending. |
| Een gekozen inzending die bij een andere leerling hoort. | Ongeldige selectie. |

De handtelling verwacht drie goedgekeurde beoordelingen op zeven leerlingen en één leerling in elke andere categorie. Alt-tekst vraagt opvolging bij twee van drie beoordeelde leerlingen, waarvan één ontbrekend en één gedeeltelijk. De stappenlijst vraagt opvolging bij één van drie, gedeeltelijk. De huidige selectie voor privé-feedback en de laatste goedgekeurde reviews leverden bij de synthetische controle die aantallen op. [Leerkrachthandleiding](../grading/README.md)

Beslis na de klasproef of een leerkracht met zulke tellingen sneller een vervolgles kan kiezen en of de rubric voldoende vergelijkbaar is toegepast.
