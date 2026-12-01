# Contentstructuur HTML in de Klas

Deze map bevat de lesinhoud voor de platformpagina.

- `exercises.js`: bron voor hoofdstukken, concepten, oefenvolgorde, startcode en controles.
- `catalog.json`: afgeleid overzicht van de hoofdstukken, concepten en oefeningen.

De app laadt `exercises.js` rechtstreeks als script. Dat houdt de tool bruikbaar als statische site en vermijdt een zware buildstap.

Pas de inhoud aan in `exercises.js`. Geef nieuwe oefeningen een eigen ID en gebruik `order` voor de volgorde. De lijst `legacyExerciseIds` legt de oorspronkelijke 14 opslagsleutels vast. Wijzig die lijst niet wanneer je oefeningen herschikt.

Genereer na een inhoudswijziging het overzicht opnieuw en controleer de inhoud.

```sh
node scripts/check-content.cjs --write
node scripts/check-content.cjs --self-test
```
