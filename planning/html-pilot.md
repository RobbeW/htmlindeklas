# Pilotopdracht receptenpagina

Oefening 10, `ex10-synthese-gerecht`, is de eerste proef voor de volledige route van leerlingwerk naar feedback. Gebruik opdrachtversie `ex10-recept-v1` en reserveer `ex10-recept-rubric-v1` voor de bijbehorende correctiesleutel. Begin met fictieve inzendingen. Spreek de planning en het inleverkanaal af vóór een klasproef.

## Voor de leerling

Maak een receptenpagina voor een klasgenoot. Geef de browsertab en de pagina een titel, introduceer het gerecht in een korte alinea en groepeer ingrediënten en bereidingsstappen met duidelijke tussenkoppen. Voeg een passende afbeelding toe en beschrijf in de alternatieve tekst wat belangrijk is voor iemand die het beeld niet kan zien.

Raam 25 minuten. Gebruik ongeveer vijf minuten voor de opbouw, vijftien voor het maken van de pagina en vijf voor de preview, de controle en één verbetering. De startcode bevat de HTML-basisstructuur met een lege titel en een lege body. De app kan de meegeleverde afbeelding `assets/learning/kapsalon.png` tonen. Een leerling kan een passende lesafbeelding kiezen. Video is een vrije uitbreiding.

Na de eerste afgeronde controle verschijnt **Uitgewerkt voorbeeld** in de opgave. Open het om de structuur te vergelijken. De app toont de voorbeeldcode apart van de eigen editor.

## Waarop we nakijken

| Criterium voor de leerling | Automatische controle | Nabespreking door de leerkracht |
|---|---|---|
| Geef je pagina een duidelijke opbouw. | HTML-syntax, expliciete doctype en documenttags, gevulde tabtitel, hoofdkop, tussenkop en inleidende alinea. | Passen de koppen bij de inhoud en maken ze de pagina makkelijk scanbaar? |
| Maak je afbeelding begrijpelijk. | Een afbeelding in de body heeft een ingevulde `src` en `alt`. | Past de afbeelding bij het recept? Geeft de alt-tekst de informatie die de lezer nodig heeft? |
| Help je klasgenoot het recept te volgen. | Eén `ul` en één `ol` hebben elk minstens drie directe `li`-items. | Zijn de ingrediënten duidelijk en staan de stappen in een uitvoerbare volgorde? |

De leerkracht beoordeelt ieder criterium aan de hand van de bewaarde HTML. De browsercontrole kan structuur en ingevulde attributen signaleren. Bij media kan de preview ook melden dat een bron niet laadt. Dat heeft geen invloed op het resultaat van de structuurcontrole. Gebruik de synthetische voorbeelden voor de eerste kalibratie van voorgestelde beoordelingen.

## Synthetische inzendingen

- [Volledig alternatief](../tests/fixtures/html/pilot/answer-complete.html) gebruikt eigen koppen en een andere bereiding dan het voorbeeld. Verwacht een geslaagde structuurcontrole.
- [Gedeeltelijk](../tests/fixtures/html/pilot/answer-partial.html) mist alt-tekst en een derde stap. Verwacht een melding voor beide. De overige zichtbare structuur blijft beschikbaar voor de leerkracht.
- [Herzien](../tests/fixtures/html/pilot/answer-revised.html) vult de alt-tekst en derde stap in. Verwacht een geslaagde controle en een ander bronbestand dan de gedeeltelijke inzending.

Bij de proefgang hoort één feedbackvraag voor de leerkracht. Kan een leerling uit de teruggestuurde feedback één concrete volgende verbetering afleiden?

## Plan voor een beperkte klasproef

De projectleider laat de klasproef voorlopig open. Bevestig het lesmoment, de beheerde browser en versie, de schoolopdracht met inleverinstructies en het privékanaal voor feedback voordat de klasproef start. De richttijd voor het leerlingenwerk is 25 minuten. Plan apart tijd voor inlevering en voor de terugkoppeling.

| Fase | In de klas |
|---|---|
| Vooraf | Open de gepubliceerde proefomgeving in de beheerde schoolbrowser. Voer met fictieve codes de volledige route uit. Controleer of de browser het ZIP-bestand downloadt, de schoolopdracht het accepteert, een ontvangstbevestiging toont en een individuele HTML-feedbackkopie privé kan worden teruggegeven. [Inzendingscontract](html-submission-contract.md) |
| Oefenen en inleveren | Laat leerlingen oefening 10 maken, de preview en controle gebruiken en één verbetering proberen. Laat hen de versie nakijken en bevriezen. Gebruik de afgesproken schoolopdracht voor upload en ontvangstcontrole. |
| Nakijken en teruggeven | Importeer de bestanden in de besloten werkmap. Vergelijk het rubricvoorstel met de bron, keur de feedback goed en controleer de leerlingcode en de actieve exportrevisie. Geef elk bestand terug via het afgesproken individuele kanaal. [Leerkrachthandleiding](../grading/README.md) |
| Bespreken | Laat leerlingen uit de feedback één haalbare verbetering aanwijzen. Leg de uitkomsten hieronder vast en bepaal samen of de proef opnieuw draait of klaar is voor een volgende groep. |

Verzamel voor de nabespreking alleen aantallen en geanonimiseerde patronen. Gebruik de synthetische proef als vergelijking voor volledige, gedeeltelijke en ongecontroleerde versies, identieke herdownloads en privé-export na goedkeuring. [Synthetische controle](html-publication.md)

| Observatie | Te registreren |
|---|---|
| Onduidelijke foutmeldingen | Aantal leerlingen dat om uitleg vroeg per terugkerend type melding of HTML-concept. |
| Inlevering | Aantal verwachte en ontvangen geldige inzendingen. Noteer afzonderlijk ontbrekende, blanco, ongecontroleerde en geweigerde inzendingen. |
| Nakijktijd | Mediane actieve nakijktijd per afgeronde review en het aantal reviews waarop die tijd is gebaseerd. |
| Volgende stap | Aantal leerlingen dat een concrete volgende verbetering kon aanwijzen, met het aantal leerlingen dat de vraag beantwoordde. |

Leg per knelpunt vast wat leerlingen of leerkrachten moeilijk vonden, hoe vaak het voorkwam, welke kleine wijziging het kan verhelpen en hoe die wijziging opnieuw wordt getoetst. Neem daarna een beslissing over een herproef of uitbreiding. Gebruik die beslissing ook om te bepalen of een project rond links en meerdere pagina’s aan de leerlijn wordt toegevoegd.

### Proefregistratie

| Veld | Vast te leggen bewijs |
|---|---|
| Lesmoment en omgeving | Datum, lestijd en versie van de beheerde browser. |
| Proef met fictieve codes | Download van de ZIP, toegestane bestandsformaten en limieten, ontvangstbewijs en gecontroleerde private teruggave. |
| Inlevering en diagnose | Aantal verwachte en ontvangen geldige inzendingen, uitgesplitste hiaten en de vaakst onbegrepen meldingen. |
| Review en terugkoppeling | Mediane nakijktijd met aantal reviews en aantal leerlingen dat een haalbare vervolgstap kon aangeven. |
| Besluit | Herproef, volgende groep of verdere voorbereiding. Koppel elke gevraagde wijziging aan een observatie en een hertest. |

De synthetische herhaling op 1 december 2026 leverde goedgekeurde feedback voor een volledig en een gedeeltelijk recept op. De gewijzigde, ongecontroleerde versie bleef in nakijkwerk. De klasproef blijft **pending**. De eigenaar plant de proef en bevestigt de schoolomgeving voordat ze start. Gebruik de voorbereide ontwerpen om de vervolgstappen te bespreken wanneer praktijkgegevens beschikbaar zijn. [Links en klasoverzicht](html-extension-readiness.md) · [Oefentijd en beoordelingsvarianten](html-assessment-expansion.md)
