# Pokerkasten — Arbeitsanweisung

## Kontext
Digitaler Chip-Manager für private Pokerrunden. Ersetzt Chips,
Blinds und Pot-Verwaltung. Karten werden weiter physisch gespielt.
Läuft am Handy, im Browser, zu fünft bis neunt am Tisch.

## Stack
- React + Vite, Deployment über Vercel
- Supabase: Postgres + Realtime
- Kein TypeScript, solange es nicht nötig wird

## Wer hier arbeitet
Ich habe kein Entwicklungswissen, aber Grundverständnis von
Frontend/Backend und User Stories. Erkläre Entscheidungen kurz
in normalem Deutsch, bevor du sie umsetzt — nicht danach.

## Arbeitsweise
- Kleine Schritte, nach jedem Schritt muss die App laufen
- Keine Features, die ich nicht angefragt habe
- Wenn eine Anforderung Unsinn ist oder nicht funktioniert: sag es
- Keine Platzhalter oder TODO-Stubs im Code, den du als fertig meldest
- Was in docs/roadmap.md steht, ist freigegeben, auch Designänderungen.
  Dort gelten die Arbeitsregeln der Roadmap.

## Design
Verbindlich ist docs/design.md. Änderungen am Design nur nach Rückfrage.
Standard ist Version 3 des Spielbildschirms (v3/konzept.md) mit dem neuen
Menü (docs/design.md Kap. 17); ansehen ohne Server mit `npm run dev` und
`/?preview=v3&players=5` bzw. `/?preview=menue`. Das alte Design nur noch
mit `?ui=1`, Version 2 (Kap. 16) mit `?ui=2` bzw. `/?preview=v2&players=3`.
Alles wird am Handy bedient, oft mit einer Hand und leicht betrunken.
Große Tap-Flächen, keine Dialoge mit kleinen Schließen-Kreuzen.

## Testen und Hochladen
- `npm test` muss grün sein, `npm run build` muss durchlaufen.
- Server-Änderungen (Edge Functions, Datenbank) startet der Nutzer selbst;
  Befehle und Reihenfolge stehen in docs/architektur.md unter „Hochladen“.

## Sprache
App-Oberfläche auf Deutsch, Code und Variablennamen auf Englisch.

## Nicht anfassen
Die Spiellogik aus docs/spielregeln.md ist über Monate am echten Tisch
getestet. Änderungen daran nur auf ausdrückliche Ansage.
