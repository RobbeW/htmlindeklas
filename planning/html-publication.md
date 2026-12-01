# Openbare bundel voor HTML in de Klas

Maak de statische bundel vanuit een gecontroleerde kopie van de website-repository. Gebruik een nieuwe doelmap. Het script verzamelt de bestanden uit de expliciete publicatielijst en controleert de uitvoer. [Publicatiescript](../scripts/check-public-site.cjs)

```powershell
$bundle = Join-Path $env:TEMP ('htmlindeklas-public-' + [Guid]::NewGuid().ToString('N'))
node scripts/check-public-site.cjs pack $bundle
node scripts/check-public-site.cjs check $bundle
```

De bundel bevat de Nederlandstalige en Engelstalige landingspagina's, `platform.html`, het lesmateriaal en formularium, de leerafbeelding, de appbestanden en vastgelegde bibliotheken, de zoekmetadata en licentiebestanden. De controle vergelijkt de bestanden met de gecontroleerde werkmap, volgt de lokale verwijzingen en meldt ontbrekende of extra bestanden. Samen met de vaste lijst vormt dat de grens voor publicatie.

Gebruik de gegenereerde bundel als invoer voor een publicatie. Bewaar de leraren-CLI, SQLite-werkmap, ontvangen inzendingen, klaslijsten, leerlingkopieën en testgegevens buiten de openbare publicatie. De lokaal gegenereerde bundel kan via een statische server worden geopend. Open `index.html` of `en.html`, start het leerplatform, kies oefening 10, open **Hulp bij deze oefening**, en controleer de download in **Inzending nakijken**. De ZIP-functie gebruikt HTTPS of localhost.

## Synthetische controle

`node scripts/check-html-pilot.cjs` verwerkt een schone bundel en wijst een bundel met een privéfixture of ontbrekend formularium af. De browser opent de verpakte landingspagina's en afgeschermde oefenomgeving. Python verwerkt daarna de echte browserdownloads in een tijdelijke lerarenwerkmap.

De test gebruikt lokale synthetische gegevens. Vóór de klasproef moet worden bevestigd dat de gebruikte schoolbrowser een ZIP kan downloaden en dat de schoolopdracht het ZIP-formaat en een private retourkopie in HTML aanvaardt. Gebruik de ontvangstbevestiging van de schoolopdracht bij de werkelijke inlevering. [Inzendingscontract](html-submission-contract.md)
