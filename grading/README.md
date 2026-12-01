# Oefening 10 lokaal nakijken

Gebruik Python 3.11 of hoger. Voer de opdrachten uit vanuit de hoofdmap van HTML in de Klas. Kies voor de intake een besloten werkmap buiten de website-repository.

```powershell
python -B -m grading --workspace "C:\Nakijken\HTML" import "C:\Schoolopdracht\Klasfolder"
python -B -m grading --workspace "C:\Nakijken\HTML" list
python -B -m grading --workspace "C:\Nakijken\HTML" audit
python -B -m grading --workspace "C:\Nakijken\HTML" propose "<inzendings-ID>"
```

Bij `import` kun je ook losse ZIP- en PDF-bestanden opgeven. Een klasmap wordt doorzocht op ZIP- en PDF-bestanden. De JSON-uitvoer vermeldt per bestand de uitkomst. Een probleem of conflict geeft exitcode 2 terwijl geldige bestanden uit dezelfde batch beschikbaar blijven.

| Uitkomst | Betekenis |
|---|---|
| `imported` | Bewaard volgens [manifest v1](../planning/html-submission-contract.md). Een blanco of ongecontroleerde bron krijgt de eigen status in het manifest. |
| `duplicate` | Dezelfde inzendings-ID en dezelfde drie bestanden. De intake bewaart het eerste origineel. |
| `conflict` | Dezelfde ID met andere inhoud. De intake bewaart beide originelen en vermeldt het conflict in het auditlog. Controleer in de schoolopdracht welke versie bij de leerling hoort. |
| `issue` | De intake toont welk onderdeel van de verpakking of versie afwijkt. Raadpleeg de betrokken ontvangst in de schoolopdracht. |
| `legacy` | Losse PDF met onbekende bronbytes. Beoordeel het zichtbare bewijs zelf. |

De werkmap bevat `htmlk-intake.sqlite3` met de originele bestanden, manifesten, voorstellen en het auditlog met ontvangsttijd, bestandsnaam en beschikbare vingerafdruk. Behandel de werkmap als leerlinggegevens. Gebruik de klaslijst en de schoolopdracht om identiteit en inlevering te controleren.

`propose` leest de bewaarde HTML als tekst. Het voorstel toont per criterium het resultaat met bronregels, tellingen of korte voorbeelden. De rubric bindt het voorstel aan de opdrachtrevisie, de bronvingerafdruk en de inhoud van de correctiesleutel. De vier leerkrachtcriteria blijven open voor een eigen beoordeling van syntax, structuur, afbeeldingskeuze en leesbaarheid van het recept. Browserdiagnoses dienen daarbij als context. De leerkracht bepaalt het uiteindelijke cijfer.

De voorbeelden in de pilotbrief helpen om de criteria te kalibreren. [Pilotbrief](../planning/html-pilot.md)

## Nakijken en goedkeuren

Open de inzending met `review`. De JSON-uitvoer toont de bewaarde bron, de rubricvoorstellen met bewijs, je beslissingen, kladfeedback en de geschiedenis. De eerste keer wordt een concept aangemaakt. Open dezelfde ID opnieuw om verder te werken.

```powershell
python -B -m grading --workspace "C:\Nakijken\HTML" review "<inzendings-ID>"
python -B -m grading --workspace "C:\Nakijken\HTML" save-review "<inzendings-ID>" "C:\Nakijken\HTML\aanpassingen.json"
python -B -m grading --workspace "C:\Nakijken\HTML" approve "<inzendings-ID>" --revision 1 --version 2
```

Sla bijvoorbeeld onderstaande JSON op in `aanpassingen.json`. Gebruik de actuele `revision` en `version` uit `review` om je aanpassingen op de juiste versie toe te passen. Je kunt enkel de criteria en feedbackvelden opnemen die je wil aanpassen.

```json
{
  "revision": 1,
  "version": 1,
  "decisions": {
    "syntax_review": "met",
    "structure_quality": "met",
    "image_quality": "partly_met",
    "instructions_quality": "partly_met",
    "steps": "partly_met"
  },
  "mark": "7/10",
  "feedback": {
    "nextStep": "Schrijf als derde stap hoe je de ingrediënten op het bord verdeelt."
  },
  "internalNotes": "Kalibratie met fictief werk."
}
```

Een criterium kan `met`, `partly_met`, `missing` of voorlopig `null` zijn. Neem de uiteindelijke beslissing voor ieder criterium en lees de feedback na voordat je goedkeurt. Het cijfer is optioneel. Een leeg `strength`-veld laat de sterkte weg, bijvoorbeeld bij blanco werk. Met `null` voor een feedbackveld keer je terug naar het voorstel. Gebruik bij `approve` het versienummer uit de meest recente opslag.

Start een correctie met `revise "<inzendings-ID>" --from-revision 1`. Daarmee maak je een afzonderlijk concept met de eerdere beslissingen en bron. Keur de gecorrigeerde versie opnieuw goed als ze klaar is. Bekijk de eerdere beslissing met `review "<inzendings-ID>" --revision 1`.

## Leerlingkopieën maken

Zet de verwachte leerlingcodes in een besloten JSON-bestand. Voeg `submissionId` toe als er meer dan één inzending voor die leerling is en je in de schoolopdracht hebt vastgesteld welke telt.

```json
{
  "classCode": "QA-FICTIEF",
  "learners": [
    { "learnerCode": "QA-POLISHED" },
    { "learnerCode": "QA-PARTIAL", "submissionId": "12345678-1234-4234-8234-123456789abc" },
    { "learnerCode": "QA-MISSING" }
  ]
}
```

```powershell
python -B -m grading --workspace "C:\Nakijken\HTML" export-feedback "C:\Nakijken\HTML\klas.json"
python -B -m grading --workspace "C:\Nakijken\HTML" export-history
```

De uitvoer toont per leerling `approved`, `unapproved`, `missing`, `selection_required`, `selection_invalid` of `issue`. Upload alleen de goedgekeurde bestanden die de huidige uitvoer vermeldt. Een lopende correctie krijgt `unapproved`. De eerste export van een goedgekeurde revisie bewaart de HTML-kopie en vingerafdruk in het auditlog. Een herhaling gebruikt dezelfde naam en inhoud. Een goedgekeurde correctie krijgt een eigen bestandsnaam.

Open en lees de lokale HTML-kopie voordat je ze via het afgesproken privékanaal bezorgt. De kopie toont de leerlingcode, opdrachtversie, feedbackrevisie, een eventueel cijfer en de goedgekeurde feedback. Het nakijkdossier en de klaslijst blijven in de besloten werkmap.

Voer de intaketests en reviewtests uit met `python -B -m unittest discover -s tests/grading -v`. De synthetische proef via de leerlingapp gebruikt `node scripts/check-html-pilot.cjs`.
