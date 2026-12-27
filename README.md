# Pokerkasten

Digitaler Chip-Manager für private Pokerrunden. Verwaltet Chips, Blinds,
Pot und Side-Pots. Karten werden weiter physisch am Tisch gespielt.

Läuft am Handy im Browser, für 2 bis 9 Spieler.

## Status
Live auf https://pokerkasten.vercel.app. Zwei Arten zu spielen:
lokal (ein Handy für alle) und online (jeder am eigenen Handy, Einladung
per Link, QR-Code, WhatsApp oder 4-stelligem Code). Dazu optional eine Tisch-Anzeige (Handy/iPad in der
Mitte, nur lesend). Design nach `docs/design.md` umgesetzt, Spielbildschirm
als Slides mit Tab-Leiste. Startet nach dem ersten Öffnen auch ohne Internet,
lässt sich auf den Homescreen legen.

**Neu (Beta, 25.12.2026):** Version 2 des Spielbildschirms für den
Online-Tisch: grünes Pokerfeld, die eigenen Chips in die Hand nehmen und
nach oben in den Pot wischen, Spieler als Bildchen am Rand, alles andere im
Klappmenü. Einschalten pro Handy über „Neue Version testen (Beta)“ auf der
Startseite. Beschreibung in `docs/design.md` Kap. 16.

Aktueller Stand und nächste Schritte: `docs/status.md`

## Dokumentation
- `docs/spielregeln.md` — komplette Spiellogik der Single-Device-Version.
  Über Monate am echten Tisch getestet. Grundlage für den Nachbau.
- `docs/architektur.md` — Datenmodell und Entscheidungen für den Multiplayer
- `docs/design.md` — verbindliche Gestaltung der Oberfläche, Kap. 16 für
  Version 2
- `CLAUDE.md` — Arbeitsanweisung für Claude Code

## Stack
React + Vite, Supabase (Postgres + Realtime + Edge Functions),
Deployment über Vercel

## Entwickeln
- `npm run dev` – Vorschau auf http://localhost:5173
  (Version 2 ohne Server mit Mitspielern: `/?preview=v2&players=3`,
  Version 3: `/?preview=v3&players=5`)
- `npm test` – Tests für den Rechenkern, die Tisch-Anzeige, die Chips von Version 2
  und die Rechnung von Version 3 (Setzen, Showdown, Hand-Ende)
- `npm run build` – Produktions-Build

## Aufbau
- `src/` – Oberfläche: `App.jsx` (lokal), `Lobby.jsx` + `OnlineGame.jsx`
  (online), `Results.jsx` (Bilanz), `ui/` (Bausteine, Slides, Regel-Karte,
  Icons, Wortmarke), `table/` (Tisch-Anzeige, Chipstapel, Spielereignisse),
  `v2/` (Version 2: Feld, Chips, Spielerleiste, Menü, Vorschau, Schalter `flag.js`),
  `v3/` (Version 3, Schritt 1 und 2: Tisch, Setz- und Hand-Rechnung, Vorschau; Konzept in `v3/konzept.md`),
  `sessionFeed.js` (Live-Stand mit Polling-Ersatz), `device.js` (Bildschirm
  wach halten, Ton, Homescreen-Hinweis), `sw.js` (Offline-Start), `text/de.js` (alle Texte),
  `styles/` (Tokens und Stylesheet, `v2.css` und `v3.css` für Version 2 und 3)
- `supabase/functions/` – Edge Functions `lobby` und `game`, gemeinsamer
  Rechenkern in `_shared/engine.js`
- `supabase/migrations/` – Datenbank-Schema
- `public/` – Icons (`icon.svg` ist die Vorlage), Manifest, `chips/`
  (Chips, Marken und Filz für Version 2), `v3/` (Filzstruktur für Version 3)
- `tools/prepare-chips.py` – bereitet die Nano-Banana-Bilder aus
  `chip_design/` auf (freistellen, Zahl entfernen, WebP); Originale nicht im Git
