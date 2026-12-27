# Abgabe Etappe 1 (Branch `roadmap`)

Stand 27.12.2026. Alles liegt auf dem Branch `roadmap`, nicht auf `main`. 282 Tests grün, Build läuft.

## Was neu ist

**Nachtrag 27.12.2026:** Version 3 und das neue Menü sind inzwischen Standard und live über `main`. `?ui=3` braucht
man nicht mehr; das alte Design gibt es nur noch mit `?ui=1`. Neuer Stand und Tests: `docs/ux-schwaechen.md`.

Damals galt: Alles Neue sieht man nur mit `?ui=3` (einmal an die Adresse hängen, das Handy merkt es sich; `?ui=1` schaltet zurück).
Ohne `?ui=3` sieht die App aus wie vorher.

- **Erster Start:** Name und Farbe einmal, danach an jedem Tisch vorbelegt. Kein Konto, keine E-Mail.
- **Spielen:** Koffer. „Tisch aufmachen“ macht sofort einen Tisch auf (zweimal tippen macht nur einen).
  Läuft ein Tisch, heißt der Knopf „Zurück an den Tisch“.
- **Tisch vor dem Start:** die anderen auf ihren Plätzen, Code in der Mitte. Eigener Buy-in mit − und +.
  Admin: Regeln (Gemütlich, Normal, Flott und Einzelwerte, 0 € = ohne Geld), Einladen mit QR-Code,
  WhatsApp und Link, Spiel starten. Gäste sehen alles dunkel und warten.
- **Mit Code dazu:** eigener Ziffernblock, Einfügen und Tastatur gehen auch. Zeigt, wer dort sitzt und was es kostet.
  Ist deine Farbe vergeben, bekommst du die nächste freie. Einladungslink zu einem anderen Tisch fragt erst,
  dein alter Platz bleibt. Von hier aus wird ein Gerät auch zur Tisch-Anzeige.
- **Ein Handy für alle:** derselbe Tisch ohne Code, „Dazusetzen“ fragt Name und „Spielt zum ersten Mal“.
  Ein gespeichertes Spiel geht mit „Weiterspielen“ weiter. Gespielt wird danach im bisherigen Bildschirm.
- **Menü im Spiel (V3):** Blatt mit Stand, Hände, Tisch. Tipp auf eine Person im Reiter Stand: Pause, Rebuy,
  Admin, Umsetzen, Entfernen (je nach Recht).
- **Abend-Ende:** Siegerbild ohne Euro (Teilen erzeugt das Bild), dann Abrechnung: deine Zahl, wer wem zahlt
  (zum Abhaken), Endstand.
- **Abende:** jeder Abend wird auf dem Handy gespeichert, genau einmal. Stapel pro Abend, offene Zahlungen, alle Abende.
- **Runde:** mit wem du am meisten spielst, wer wie oft gewonnen hat, eure üblichen Regeln, „Mit der Runde spielen“.
- **Ich:** Name, Farbe, Ton, Vibration (nicht im iPhone-Browser), Euro anzeigen, Knöpfe erklären, Meine Daten löschen.
- **Hand-Protokoll:** der Server schreibt jede Hand mit (Blinds, Plätze, Züge, Pots, Gewinner). Noch nicht
  hochgeladen, siehe unten. Zu sehen ist davon noch nichts, das kommt in Etappe 2.

## Was blockiert ist oder fehlt

- **Rechte geben und vom Tisch nehmen vor dem Spielstart:** Der Server hat dafür in der Lobby keine Aktion.
  Die Knöpfe fehlen; im laufenden Spiel geht beides über das Menü.
- **Datenschutz, Impressum, Feedback:** fehlen unter Ich, bis du die Texte lieferst.
- **Alte leere Tische aufräumen:** offener Serverpunkt, nicht gebaut.
- **Homescreen-Hinweis nach dem ersten Abend:** nicht gebaut (stand nicht als Aufgabe in der Roadmap).
- **Etappe 2:** erst nach dem Spieleabend, deshalb alles als BLOCKIERT markiert.

## Server-Befehle in dieser Reihenfolge

Im Pokerkasten-Ordner, Terminal. Erst Datenbank, dann `game`, dann die App.

### 1. Datenbank: Tabelle `hands`

```
set -a; source .env; set +a
curl -s -X POST "https://api.supabase.com/v1/projects/dnaudbduvlflsvjfnbox/database/query" \
  -H "Authorization: Bearer $SUPABASE_ACCESS_TOKEN" -H "Content-Type: application/json" \
  --data "$(jq -Rs '{query: .}' supabase/migrations/20261227000000_haende.sql)"
```

Antwort `[]` heißt: angelegt. Prüfen: dasselbe mit `--data '{"query":"select count(*) from hands"}'` gibt `[{"count":0}]`.

### 2. Edge Function `game`

```
npx supabase@2.121.0 functions deploy game --project-ref dnaudbduvlflsvjfnbox --use-api
```

`_shared/handlog.js` wird automatisch mit hochgeladen. Ohne Schritt 1 läuft das Spiel trotzdem normal,
nur das Mitschreiben fehlt (Fehler stehen dann im Log der Function). `lobby` bleibt, wie es ist.

### 3. App

`roadmap` nach `main` übernehmen und pushen, Vercel baut selbst.

## Testliste mit zwei Handys

Beide Handys einmal mit `?ui=3` öffnen.

1. Handy A: Name und Farbe wählen, „Los geht's“. Handy B: dieselbe Farbe wählen.
2. A: „Tisch aufmachen“ zweimal schnell tippen. Es entsteht genau ein Tisch mit Code.
3. B: „Mit Code dazu“, Code eintippen. B sieht Mias Tisch, bekommt eine andere Farbe mit einem Satz dazu, „Platz nehmen“.
4. A: B erscheint auf einem Platz. Buy-in mit + erhöhen; B sieht die neue Zahl unter A.
5. A: Regelzeile antippen, Tempo „Flott“, „1.000 Chips kosten“ auf 5 €. B sieht die neue Regelzeile.
6. A: „Einladen“: QR-Code mit der Kamera von B scannen, der Link öffnet „Mit Code dazu“ mit dem Code.
7. A: „Spiel starten“. Beide sind im V3-Spiel. Doppeltipp auf den Filz checkt weiter.
8. A: Menü oben rechts. Stand, Hände, Tisch durchtippen. Bei B auf die Zeile tippen: Admin geben, Umsetzen.
9. B: Menü, „Zur Startseite“. B sieht „Dein Tisch läuft“ mit Hand und Chips, „Zurück an den Tisch“ führt zurück.
10. B: Seite neu laden. B sitzt sofort wieder am Tisch.
11. Eine Hand bis zum Ende spielen, dann A: Menü, Tisch, „Abend beenden“ zweimal tippen.
12. Beide: Siegerbild ohne Euro, „Teilen“ öffnet das Teilen-Menü. „Zur Abrechnung“: eigene Zahl, wer wem zahlt.
13. Beide: Seite neu laden, dann Tab Abende: der Abend steht genau einmal da.
14. B: „Koffer zu“, Tab Ich: Vibration aus, Euro anzeigen aus. Abende zeigt jetzt Chips.
15. B: „Meine Daten löschen“ zweimal. B steht wieder beim ersten Start.
16. Ein Handy: „Ein Handy für alle“, zwei Leute dazusetzen, einen als Anfänger, starten, eine Hand spielen,
    „Abend beenden“. Siegerbild und Abrechnung erscheinen, der Abend steht unter Abende.
17. Ohne `?ui=3` (z. B. mit `?ui=1`): alles sieht aus wie vorher.

Nach dem Hochladen von `game` zusätzlich: eine Hand spielen, dann in Supabase unter Table Editor → `hands`
nachsehen, dass eine Zeile mit der Handnummer da ist. Ein Admin nimmt danach mit „Letzte Aktion zurücknehmen“
die letzte Hand zurück: die Zeile verschwindet wieder, bis die Hand neu zu Ende gespielt ist.

## Für den Spieleabend

- Alle Handys mit `?ui=3`, Lautstärke „Laut“ in den Regeln.
- Darauf achten: Ist der Code-Ziffernblock schnell genug? Findet jeder „Mit Code dazu“? Stört etwas im Menü?
  Stimmt die Abrechnung? Steht der Abend danach bei allen unter Abende?
- Danach in `docs/roadmap.md` unter „Dazwischen: dein Spieleabend“ eintragen: Was nervt? Was fehlt? Minispiele ja oder nein?
