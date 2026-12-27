# Pokerkasten — Status

Letzte Aktualisierung: 27.12.2026 (abends)

## Wo wir stehen
- **UX-Schwächen Paket 3 bis 5 (27.12.2026, Branch `ux-paket-3-5`, noch nicht
  auf `main`):** Bedienung ohne teure Fehler (Raise-Sperre, ablaufende
  All-in-Rückfrage, Menü sagt „Du bist dran, 40 zu zahlen“, gedimmte Knöpfe
  und „Wird gesendet …“, Rebuy vormerken, großer Call 1,5 s zurücknehmbar,
  Betrag in der Hauptzeile, Mindestschrift an den Sitzen, „Stimmt“ zählt als
  „Bereit“), Aussehen (Banner eine Zeile, Rolle zeigt den Stack, Licht wandert
  und zieht vom Kasten auf, große Momente mit Tiefe, Siegerbild mit Titeln,
  Pot-Rolle mit Kartenzeichen) und Weg durch den Abend („Ich spiele zum
  ersten Mal“, „Nächster Abend“ mit WhatsApp-Text, Regeln im Spiel ändern,
  „Ein Handy für alle“ im neuen Design, klarere Texte, Link-Vorschau).
  Server: neue Aktionen `rebuyNext` und `rules`, `_shared/flow.js`, Regel
  B1b (Blinds-Anker). Erst `lobby` und `game` hochladen, dann App. Details:
  `docs/ux-schwaechen.md`. 324 Tests grün. Nur in der Vorschau im
  Desktop-Chrome geprüft, nicht am Handy und nicht online.
- **UX-Schwächen Paket 1 und 2 (27.12.2026, live über `main`, Commit
  e7692b5):** Version 3 und das neue Menü sind Standard, das alte Design
  gibt es nur noch mit `?ui=1` (zurück mit `?ui=3`), der Beta-Knopf ist weg.
  Neue Tische stehen auf „Laut“, Schalter „Große Momente“ oben im Regelblatt
  und im Spielmenü (Admin, auch im laufenden Spiel, neue Aktion `volume` in
  `game`). Effekte: Riesenpot nach dem umkämpften Pot, All-in auch für den,
  der antworten muss, Setzen klickt und fliegt sofort, Schwellen wachsen mit
  dem Abend (BB oder Anteil aller Chips), fremde Siege deckend mit „Lea
  +1.600“, gemeinsame leise Töne bei „nur ich“, kleine Siege abgestuft,
  Herzschlag und Schlag beim All-in-Aufdecken. `lobby` und `game`
  hochgeladen. Liste mit Details: `docs/ux-schwaechen.md`. 304 Tests grün.
  Am Handy und mit zwei Handys online noch nicht getestet.
- **Roadmap Etappe 1 (27.12.2026, Branch `roadmap`):** neues Menü bei
  `?ui=3` (erster Start, Spielen, Tisch vor dem Start, Mit Code dazu, Ein
  Handy für alle, Menü im Spiel, Sieger und Abrechnung, Abende, Runde, Ich),
  Abende auf dem Handy gespeichert, Hand-Protokoll (S1) und Speichern in
  der Tabelle `hands` (S2, hochgeladen am 27.12.2026). Spielspaß D1 bis D4 aus
  `spielspass` geprüft. Was neu ist und wie man testet: `docs/abgabe.md`.
  Ohne `?ui=3` sieht alles aus wie vorher. 282 Tests grün.
- **Spielspaß, Schritt 2 (27.12.2026, Branch `spielspass`):** große Momente
  nach `spielspass/konzept.md` Kap. 3, nur bei „Laut“ und nur in V3: starker
  Pot (ab 15 BB), Riesenpot (ab 50 BB, „Tippen zum Überspringen“), großer
  Pot für andere (Welle in seiner Farbe), All-in (ersetzt in V3 das alte
  Overlay, V1/V2 behalten es), Serie am Sitz ab 2. Vollflächen verschwinden
  mit einem Tipp, sofort am eigenen Zug und bei der nächsten Hand. Die Serie
  zählt das Handy selbst (kein Feld im Spielstand), nach Neuladen beginnt sie
  bei 0; nur Siege mit echtem Plus zählen. Während der Siegesanimation am
  Hand-Ende bleibt das Handy dunkel, die Knöpfe bleiben bedienbar. Vorschau:
  Knopf „FX“ mit Testknöpfen, Standard dort „Laut“ (`volume=quiet`).
  Töne nutzen nur den Ton-Zugang, den das erste Tippen anlegt (sonst ein
  Hänger von bis zu 100 ms). Gemessen im Desktop-Chrome ohne Fenster mit
  4- und 6-fach gedrosselter CPU, 9 Spieler: gleichmäßig 60 Bilder/s. Nicht
  gemessen: Grafikkarte echter Handys, am Handy noch nicht getestet.
- **Spielspaß, Schritt 1 (27.12.2026, Branch `spielspass`):** nach
  `spielspass/konzept.md` Kap. 2 und aus Kap. 3 Einsätze, Blinds, Check, neue
  Karten, kleiner Sieg und Ton, nur in V3. Code in `src/fun/` (Merker
  `track.js` mit Tests in `tests/fun.test.js`, ein Canvas `canvas.js`, Töne
  `sound.js`), Styles in `src/styles/fun.css`. Ton pro Gerät im V3-Menü:
  „nur ich“ (Standard), „ganzer Tisch“, „aus“ („aus“ gilt auch für den Ton
  zum eigenen Zug). Die Tisch-Anzeige spielt dieselben Töne ohne Animation,
  Schalter unten links: „ganzer Tisch“ (Standard) oder „aus“. Das alte
  Konfetti am Hand-Ende ist in V3 ersetzt; das All-in-Overlay bleibt, bis
  Schritt 2 das neue „ALL-IN“ bringt. Undo derselben Aktion und erneutes
  Ausführen zeigt den Effekt nicht noch einmal (gleicher Schlüssel). Ansehen:
  `npm run dev`, `/?preview=v3`. Am Handy und online noch nicht getestet.
- **Version 3, Schritt 1 (27.12.2026, Branch `v3`):** Spielbildschirm „Ein
  Licht am Tisch“ für die Setzrunden am Online-Tisch nach `v3/konzept.md`.
  Einschalten pro Handy mit `?ui=3` im Link, zurück über Menü →
  Einstellungen → „Altes Design“. Ohne Server: `npm run dev` und
  `/?preview=v3&players=5` (2 bis 9 Spieler, `me=…`, `bots=0`). Der Dealer-
  Hinweis ist noch ein Banner (Schritt 3). Keine Regel- oder Serveränderung.
  Online gegen den echten Server noch nicht getestet.
- **Version 3, Schritt 2 (27.12.2026, Branch `v3`):** Showdown und Hand-Ende
  im selben Bildschirm, mit den vorhandenen Server-Aktionen (vorschlagen,
  zustimmen/ablehnen, Admin vergibt, Bereit, Admin startet, Rebuy, Pause,
  Abend beenden). Gewinner direkt am Sitz antippen, „Ich gewinne“; Licht bei
  allen, die noch zustimmen bzw. noch nicht bereit sind. Ergebnis je Pot
  wird aus Pots und Gewinnen zurückgerechnet (`src/v3/handMath.js`); nicht
  gecallter Rest als „… gehen zurück an …“, nicht als Gewinn. Nach Neuladen
  am Hand-Ende fehlt dieser Rest-Hinweis und die Pot-Rolle (die Einsätze
  stehen dann nicht mehr im Spielstand). Vorschau spielt Abstimmung und
  „Bereit“ nach (`admin=0`, `blindUp=n`, `beer=n`). Ausgeschiedene sitzen am
  Hand-Ende wieder auf ihrem Platz (für den Rebuy). Rechenkern und Server
  unverändert. Online gegen den echten Server noch nicht getestet.
  Nachgezogen aus design.md 2.4: „steigen in n“ im Kopf, Hinweistext des
  Rechenkerns unter dem Pot (ohne „Blinds gesetzt“, das steht an den
  Sitzen), kurze Anfänger-Erklärung unter „Du bist dran“. Im Kasten steht
  beim Setzen „Du setzt“ groß links, „Bleiben dir“ rechts.
  Uhr in V3: Admins haben einen unauffälligen Uhr-Knopf unter dem Menü
  (nochmal tippen hält an). Wer dran ist, bekommt eine kurze Vibration, „Die
  Uhr läuft. Danach Fold.“ und die Sekunden unter dem Pot; alle anderen
  sehen nur einen roten Ring um seinen Sitz, der abläuft. Vorschau dazu mit
  `noob=1` und `botMs=20000` (Mitspieler überlegen länger).
- **Version 3, Schritt 3 (ab 27.12.2026, Branch `v3`):** Regeln und Server,
  jeder Punkt einzeln bestätigt. Punkt 4 erledigt: kein Raise, wenn alle
  Gegner all-in sind (spielregeln.md M8), lokal und online, mit eigenem
  Hinweis in V1 und V3. Punkt 3 erledigt: nicht gecallter Rest geht vor
  dem Showdown zurück (spielregeln.md P6, ON6), lokal und online; V3 zeigt
  „… gehen zurück an …“ jetzt auch nach Neuladen. Punkt 1 erledigt: online
  „Dealer deckt auf“ mit „Liegt“ (spielregeln.md ON12) in V1/V2/V3, in der
  V3-Vorschau zu sehen (`/?preview=v3&players=3&me=1` als Dealer). V1 nur
  gebaut, nicht angesehen (keine Vorschau ohne Server). Punkt 2 erledigt:
  online bei All-in vor dem River (auch Blinds all-in) Straße für Straße
  aufdecken, je mit „Liegt“, dann Showdown ohne Runout-Hinweis; Rest (P6)
  geht schon beim Eintritt zurück (spielregeln.md DL8). Lokal und an alten
  Tischen unverändert. Oberfläche unverändert (nutzt den Bildschirm aus
  Punkt 1). Punkt 5 erledigt: Sitzfarbe Kreide heißt jetzt Hellgrün
  (`#A9D13F`, Token-Name `seat-chalk` bleibt, SeatChip ohne Rand-Sonderfall;
  design.md 4.2), nur App. Schritt 3 damit komplett.
  App und `game` hochgeladen am 27.12.2026. Gilt für Tische, die danach
  gestartet werden. Online gegen den echten Server noch nicht getestet.
- **Version 2 als Beta live (25.12.2026):** neuer Spielbildschirm „Filz und
  Chips“ für den Online-Tisch, pro Handy einschaltbar über „Neue Version
  testen (Beta)“ auf der Startseite. Details unten unter „Version 2“ und in
  design.md Kap. 16. Online gegen den echten Server noch nicht getestet.
- Live auf https://pokerkasten.vercel.app (Vercel deployt bei jedem Push
  auf `main`). PWA zum Homescreen hinzufügbar, Icon: Narrenkappe. Auf der
  Startseite unten „App installieren“ (Android/Chrome) bzw. Anleitung mit
  Teilen-Icon (iPhone), ausgeblendet, wenn die App schon installiert ist.
- **Lokal (ein Handy für alle):** Setzrunden, Blind-Steigerung, Side-Pots,
  Split, Undo (20 Schritte), Speicherstand im Browser, Getränkerunde,
  Anfängermodus, Spieler hinzufügen/umsetzen/entfernen, Pause, Rebuy,
  Bilanz in € und Abrechnung mit möglichst wenigen Überweisungen.
- **Online (jeder am eigenen Handy):** Startseite mit Code-Eingabe in vier
  Feldern, Einladen per Link (`/?code=1234`), QR-Code und „In WhatsApp
  teilen“ (Lobby und Slide „Spieler“), Tisch erstellen, Lobby mit eigenem Buy-in, Sitzfarbe und Regeln
  des Admins (Kurs, mit/ohne Geld, Blinds, Getränkerunde, Lautstärke).
  Im Spiel: Farbblock „Lea ist dran.“, Farbrahmen + Vibration (Android)
  für den, der dran ist, Gewinner vorschlagen und bestätigen, „Bereit“ für
  die nächste Hand, mehrere Admins, Nachzügler, 30-s-Uhr, Undo für Admins,
  Verlassen, Bilanz und Abrechnung für alle.
- **Spielbildschirm als Slides (20.10.2026):** Spieler · Tisch · Rangliste ·
  Hände mit Tab-Leiste und Wischen, im Spiel wird nie gescrollt (geprüft mit
  9 Spielern bei 390 × 844, 390 × 667 und 360 × 740). Wer dran ist, springt
  auf „Tisch“. Aktionsknöpfe fest unten, Zeile „Lea erhöht auf 40“,
  Flop/Turn/River als Banner (design.md Kap. 15).
- **Am Spieleabend (20.10.2026):** Bildschirm bleibt an, kurzer Ton online,
  wenn man dran ist (auch iPhone, solange nicht stumm), Hinweis „Keine
  Verbindung“ mit Nachfragen alle 3 s, Start ohne Internet (Service Worker).
- **Tisch-Anzeige (20.10.2026):** zusätzliches Handy/iPad in der Mitte, per
  Code verbunden, nur lesend. Ovaler Tisch, Chipstapel in Sitzfarben, Side
  Pots, Chips gleiten zum Gewinner. Auf Wunsch Mini-Stapel auf dem eigenen
  Handy („Chips anzeigen“ im Slide „Spieler“).
- **Server:** Supabase (Postgres + Realtime). Edge Functions `lobby` und
  `game` prüfen jede Aktion (AK5), gleichzeitiges Tippen zählt nur einmal
  (Spalte `version`). Rechenkern `supabase/functions/_shared/engine.js`
  gilt für lokal und online gleich.
- **Design:** docs/design.md ist komplett umgesetzt (Kap. 11, Schritte
  1–11, abgeschlossen 17.10.2026; Kap. 13–15 am 20.10.2026). Bewusste
  Abweichungen stehen unten unter „Entscheidungen“.
- **Tests:** `npm test` – 87 Tests (Rechenkern inkl. Anzeige-Felder,
  Chipstapel, Spielereignisse). Dazu Browser-Testläufe vom 17.10. und
  20.10.2026 (siehe unten).

## UX-Runde nach Probespiel (20.10.2026, abends)
Umgesetzt nach Feedback, Details in design.md Kap. 15:
- Aktionsknöpfe fest unten über der Tab-Leiste, springen nicht mehr.
- Zeile „Lea erhöht auf 40“ und Kachel-Status check / call 40 / erhöht 40 / fold.
- Flop, Turn, River als Banner (3 s, blockiert nichts); nur der Handstart
  bleibt ein Overlay.
- Einladen per Link, QR-Code und „In WhatsApp teilen“.
- Kopfzeile: Phase gestrichen (steht im PhaseTrack), Blinds als Pille.
- Hand-Ende: „Lea gewinnt 120“, „+120“ auf der Kachel, „Abend beenden“ oben
  weit weg von „Nächste Hand“. Showdown: Chip mit Ring in Nacht plus Häkchen.
- Setup: eine Zeile pro Spieler mit Schalter und Papierkorb, Regeln
  eingeklappt mit −/+ in Klartext (auch Lobby), Zurück-Knopf.
- Lokal: „Zur Startseite (Spiel bleibt gespeichert)“ im Slide „Spieler“.
- `game` mit den neuen Anzeige-Feldern hochgeladen (20.10.2026).

Nachträge am selben Abend (nach Test am iPhone):
- Runden-Banner 1,5 s war zu kurz zum Lesen → 3 s.
- Online färbte sich am iPhone die Leiste mit Uhrzeit und Akku in der
  Sitzfarbe des Blocks „Lea ist dran.“ und behielt sie (Safari und
  Homescreen). Jetzt beginnt der Block darunter, oben liegt fest ein
  dunkler Streifen (design.md 15.9). Am iPhone noch zu bestätigen.
- Startseite: Hinweis „Auf den Homescreen“ (design.md 15.8).

**Testlauf:** `npm test` 87 Tests grün (5 neue für die Anzeige-Felder),
Build grün. Lokal mit 9 Spielern bei 390 × 844, 390 × 667, 360 × 740:
Aktionsknöpfe in jeder Lage an derselben Stelle, „Tisch“ scrollt nicht,
Banner verschwindet von selbst, Hand-Ende, Showdown, Setup bei 360 px,
„Zur Startseite“ und Fortsetzen. Online mit 2 Browsern gegen den echten
Server: Link füllt den Code vor, QR in Lobby und Sheet, Banner, Spiel und
„Abend beenden“. Nach dem Hochladen von `game`: letzte Aktion auf beiden
Handys gleich („Testjonas callt 20“, „Testlea checkt“). Homescreen-Hinweis
für iPhone, Android und „schon installiert“ nachgestellt. Keine Fehler in
der Konsole. Nicht geprüft: QR-Scan mit echter Kamera, WhatsApp und
Installieren auf echten Handys, Uhrzeit-Leiste am iPhone.

## Testlauf 20.10.2026
Automatisch im unsichtbaren Chrome.
- **Slides lokal, 9 Spieler mit langen Namen, 100.000 Chips:** bei 390 × 844
  scrollt kein Slide, auch nicht mit offenem RaisePanel; bei 390 × 667 scrollt
  nur „Spieler“ (erlaubt). Wischen links/rechts, Widerstand am Rand, Tabs,
  Wischen auf Knöpfen wechselt nicht, „Weniger Bewegung“ blendet über.
  Doppel-Tipp = Check auf „Tisch“. Z7: Hand-Ende mit Rebuy statt Bilanz,
  richtiger Hinweis, Rückgängig.
- **Online gegen den echten Server, 3 Browser:** Tab-Leiste, „Tisch“ scrollt
  nicht, wer drankommt springt von „Rangliste“ zurück (11 von 11), Showdown
  auf „Tisch“, Vorschlag + Zustimmung, „Bereit“, Spieler-Slide mit Rechten,
  Hinweis „Keine Verbindung“ erscheint offline und verschwindet wieder,
  Abend beenden → Bilanz.
- **Tisch-Anzeige, 3 Spieler + iPad quer und hoch:** Code riesig, Spieler
  live, Pot-Zahl nach jedem Zug gleich auf Anzeige und Handys (auch im
  Showdown mit Side Pot), Anzeige neu geladen → verbindet sich selbst,
  Chips gleiten zum Gewinner (ein Flug pro Pot), Bilanz am Ende.
  „Chips anzeigen“ auf einem Handy: Mini-Stapel, „Tisch“ scrollt trotzdem nicht.
- **Offline-Start:** App einmal geöffnet, Server weg, neu geladen → Startseite
  und lokales Spiel laufen, Schriften da.
- Keine Fehler in der Browser-Konsole.
- Nicht automatisch prüfbar: echte Handys (Ton am iPhone, Wake Lock unter
  iOS/Android), echtes WLAN-Wackeln.
- Die Test-Tische liegen in der Datenbank (alle mit „Abend beenden“ geschlossen).

## Testlauf 17.10.2026
Automatisch im unsichtbaren Chrome, Handybreite 360 und 390 px.
- **Lokal:** 35 Prüfungen bestanden – Setup mit Farben und Anfänger,
  Raise-Fenster (Grenzen von −/+, Schnellwahl), Rückgängig, Doppel-Tipp =
  Check, Pause ab nächster Hand, Split mit Rückfrage, Rebuy, Spieler
  hinzufügen/umsetzen/entfernen, Hände, Neuladen + Fortsetzen,
  Getränkerunde, „Laut“ (Konfetti, Momente, „Es wird teurer“), Bilanz
  (Summe 0 €, echtes Minus), Abrechnung. Chips-Summe nach jedem Schritt
  geprüft. 9 Spieler mit 20 Zeichen langen Namen und 100.000 Chips passen.
- **Online gegen den echten Server, 4 Browser:** alle Prüfungen bestanden –
  Erstellen, Beitreten mit Farbe, doppelter Name abgelehnt, Farbwechsel
  live, Regeln live, genau ein Handy hat die Aktionsknöpfe, Farbrahmen,
  All-In-Moment auf allen Handys, Vorschlag ablehnen/neu/zustimmen,
  veralteter Klick wird erkannt, Nachzügler mit Buy-in, eigener Rebuy,
  alle „Bereit“ → nächste Hand, Admin-Rückgängig, Uhr läuft ab → Fold,
  Verlassen → Zuschauer, Abend beenden, Bilanz und Abrechnung.
- Keine Fehler in der Browser-Konsole. Dauer einer Server-Aktion
  0,7–2,5 s (Knopf zeigt so lange „Moment …“).
- Dabei behoben: Toolbar brach bei 360 px um; Anfänger-Schalter ging nach
  „Fortsetzen“ + „Neues Spiel“ ab Spieler 3 nicht.
- Nicht automatisch prüfbar: echte Handys (iOS/Android), Vibration,
  schlechtes WLAN, Bildschirm aus.

## Schwächen (Stand 17.10.2026)
Nach Wirkung am Spieleabend sortiert.
1. ✅ *Erledigt 20.10.2026 (Z7):* **Abend endet ohne Rebuy, wenn nur noch einer übrig ist** (RB3/Z7).
   Verlieren in einer Hand alle bis auf einen, springt die App sofort in
   die Bilanz – lokal und online. Regelfrage, braucht deine Entscheidung.
2. 🟡 *Teilweise erledigt 20.10.2026:* kurzer Ton, wenn man dran ist (Bildschirm
   bleibt jetzt an). Bei gesperrtem Handy hilft das nicht, dafür bräuchte es
   Push-Benachrichtigungen. **iPhone meldet sich nicht.** iOS kann im Browser nicht vibrieren, Töne
   gibt es nicht. „Es meldet sich, wenn du dran bist“ stimmt dort nur,
   solange man auf den Bildschirm schaut.
3. ✅ *Erledigt 20.10.2026 (Wake Lock):* **Bildschirm geht aus.** Kein Wach-Halten (Wake Lock); wer das Handy
   hinlegt, sieht nach kurzer Zeit nichts mehr.
4. ✅ *Erledigt 20.10.2026:* **Kein Hinweis bei Verbindungsabbruch.** Reißt die Live-Verbindung,
   zeigt das Handy still einen alten Stand (Polling-Ersatz ist offen).
5. ✅ *Erledigt 20.10.2026 (Service Worker, nach dem ersten Öffnen):* **Startet nicht ohne Netz.** Es gibt keinen Service Worker; auch das
   lokale Spiel braucht beim Öffnen Internet.
6. Regeln (Blinds, Getränkerunde, Lautstärke) lassen sich online nach dem
   Start nicht mehr ändern.
7. Nicht-Admins sehen in der Lobby die Lautstärke nicht.
8. „Wirklich All-In (…)? Nochmal tippen“ wird auf schmalen Handys drei- bis
   vierzeilig und macht den Knopf höher.
9. Im Farbblock „… ist dran.“ ist der Farbkreis gleichfarbig mit dem
   Hintergrund, man sieht nur den gestrichelten Rand (so in design.md).
10. Nach dem Neuladen eines lokalen Spiels reicht Rückgängig nur 8 statt
    20 Schritte zurück.
11. Alte Tische bleiben in der Datenbank liegen (keine Aufräum-Regel).

## Fehlende Funktionen (Ideen, nichts davon beauftragt)
- ✅ Tisch-Code als Link oder QR-Code teilen (20.10.2026)
- Verlauf der Hand („Tom erhöht auf 80“), Tabelle `actions` ist ungenutzt
  → teilweise 20.10.2026: die jeweils letzte Aktion steht unter den Kacheln
- Chips von Hand korrigieren (Admin), wenn Rückgängig nicht mehr reicht
- Ton oder Benachrichtigung, wenn man dran ist (wichtig fürs iPhone)
  → Ton erledigt 20.10.2026, Push-Benachrichtigung offen
- ✅ Bildschirm wach halten während des Spiels (20.10.2026)
- ✅ Verbindungsanzeige und Polling als Ersatz (20.10.2026)
- ✅ Offline-Start (Service Worker) (20.10.2026)
- Regeln online während des Spiels ändern
- Buy-in-Historie und „verlassen in Hand 3“ in der Bilanz (schon notiert)

## Als nächstes
Die Aufgabenliste steht seit 27.12.2026 in `docs/roadmap.md` (Menü, Dopamin,
Statistik, Nutzer-Möglichkeiten). Offene Handy-Tests stehen dort unter
„Von dir“. UX-Verbesserungen: `docs/ux-schwaechen.md`, Paket 1 und 2
erledigt, Paket 3 bis 5 offen.

## Version 2: Spielbildschirm „Filz und Chips“ (ab 25.12.2026)
Nach Tests war der Spielbildschirm zu voll. V2 (zuerst nur online): grünes
Feld, unten die eigenen Chips, in die Hand nehmen und nach oben wischen,
Rest im Klappmenü oben rechts. Beschreibung: design.md Kap. 16.
Einschalten pro Handy: früher Startseite „Neue Version testen (Beta)“, seit
27.12.2026 nur noch `?ui=2` für den einen Aufruf (Standard ist Version 3),
zurück über Einstellungen → „Altes Design“. Seit 25.12.2026 auf `main`
(Commit 0aa4141). Vorschau ohne Server: `npm run dev`, dann
`/?preview=v2&players=3`.
1. [x] Chips → Aktion (`src/v2/chipMath.js`, Tests) – 25.12.2026
2. [x] Chip-Bilder aus Nano Banana aufbereitet (`public/chips/`,
       `tools/prepare-chips.py`, Originale in `chip_design/`, nicht im Git)
3. [x] Grünes Feld mit Chip-Leiste zum Ansehen – 25.12.2026 (Vorschau beim
       Entwickeln: `npm run dev`, dann `/?preview=v2`)
4. [x] Setzen: antippen, hochwischen, Magnet, Mitgehen-Knopf,
       Doppel-Tipp = Check, Wisch nach unten = Fold – 25.12.2026, in der
       Vorschau mit Mitspielern geprüft (`/?preview=v2&players=3`).
       Noch nicht gegen den echten Server getestet.
5. [~] Wer dran ist: Leuchten am Rand ✅, Ring in der Spielerleiste ✅.
       Offen: Chips der anderen fliegen sichtbar in den Pot
6. [x] **Small Blind, Big Blind und Dealer-Chip** auf dem Feld zeigen
       (Wunsch 25.12.2026) – erledigt 25.12.2026: winzige Marken (Bilder
       `button-*.webp`) in der Zeile „Deine Chips“ und neben dem Namen in
       der Pille oben. Neues Anzeige-Feld `blinds` im Rechenkern →
       **`game` muss neu hochgeladen werden**, sonst online nur der Dealer.
7. [x] Klappmenü oben rechts: Spieler, Stand, Einstellungen, Karten-Info
       – 25.12.2026. Einstellungen online: Rückgängig und Uhr (Admins),
       Verlassen, Startseite, „Altes Design“.
7a. [x] Wünsche nach erstem Blick (25.12.2026): Chip direkt vom Stapel
       hochwischen, größere Chips (bis 72 px, je nach Anzahl Stapel),
       Gesamtzahl immer klein unten, Runde in der Pille („Flop · Lea ist
       dran“), Runden-Banner oben mit Dealer-Anweisung („Du bist Dealer“),
       Spieler rechts am Rand als runde Bildchen mit Sprechblase (Check,
       Call, Raise, All-In, Fold ohne Zahl) und Ring, wer dran ist.
7b. [x] Nachfrage vor dem Setzen (25.12.2026): Hand hochwischen hebt sie an,
       erst „Setzen“ schickt ab, „Zurück“ lässt die Chips in der Hand.
       Tippen und Wischen auf einem Stapel sind gleich: Chip kommt in die
       Hand, abgeschickt wird gesammelt. Mitgehen-Knopf bleibt ein Tipp.
8. [ ] Showdown und Hand-Ende im grünen Stil
9. [x] design.md Kap. 16 geschrieben (25.12.2026)
10. [x] Beta-Schalter auf der Startseite und im alten Slide „Spieler“,
       auf `main` gepusht (25.12.2026)
11. [ ] `game` neu hochladen (Anzeige-Feld `blinds`), sonst online nur
       die Dealer-Marke
12. [ ] Online mit 2–3 Handys gegen den echten Server durchspielen
       (V2 und V1 gemischt am selben Tisch)
13. [ ] Am echten Tisch: Wischgefühl mit einer Hand, versehentliches Folden,
       Größe der Marken und Bildchen
14. [ ] Danach V2 als Standard, V1 online entfernen; später lokal

## Launch-Backlog (Vorschlag 20.10.2026, noch zu priorisieren)

**Muss vor Launch**
- [ ] Reconnect im Alltag testen: Token-Wiedereinstieg ist gebaut
      (16.10.). Am echten Tisch prüfen: Handy 10 Minuten im Standby,
      App im Hintergrund, WLAN-Wechsel. Spieler darf nie „raus" sein.
- [x] Einladung per Link und QR-Code statt nur 4-stelligem Code, plus
      „In WhatsApp teilen". Code bleibt als Rückfall.
      → erledigt 20.10.2026 (Link `/?code=1234`, Lobby und Slide „Spieler“)
- [ ] Impressum und Datenschutzerklärung (Pflicht, sobald öffentlich).
      Mit Analytics ggf. Consent-Banner.
- [ ] KPIs messen: Tische, Spieler pro Tisch, Wiederkehr. Eigene Events
      in Supabase, kein Google Analytics.
- [ ] PWA fertig machen: ~~Homescreen-Hinweis~~, Ladebildschirm (Icon prüfen).
      → Homescreen-Hinweis erledigt 20.10.2026 (Startseite unten: Knopf
      „App installieren“ auf Android/Chrome, Anleitung mit Teilen-Icon auf
      iPhone/iPad, ausgeblendet, wenn die App schon vom Homescreen läuft).
      Ladebildschirm offen.
- [ ] Feedback-Knopf für die Beta.

**Spieleabend-Crew**
- [ ] Recap-Karte am Abend-Ende im Story-Format (Platzierungen,
      größter Pot, häufigstes All-In), **ohne Euro-Beträge**.
- [x] Momente und Konfetti im Online-Spiel (design.md Kap. 9)
      → erledigt 17.10.2026, nur bei „Laut"
- [x] Hand-Rangfolge online prüfen (beschlossen 16.10.)
      → erledigt, Sheet „Rangfolge der Hände" auch im Online-Spiel

**Feste Runde**
- Reicht zum Launch: Blinds steigen, Rebuy, Undo.

**Unterwegs (Camping, Urlaub)**
- [ ] Offline-Fallback: ohne Verbindung automatisch „Ein Gerät für alle"
      anbieten. Das Einzel-Handy-Spiel gibt es schon, nur der Weg dorthin
      fehlt.

## Erledigt
- spielregeln.md aus dem Artefakt erzeugt, Vite-Projekt, GitHub, Vercel, PWA
- Supabase: Tabellen, Edge Functions, Rechenkern mit Tests, Z1–Z5
- Online-Tisch komplett (Lobby, Spiel, Abstimmungen, Admins, Uhr, Bilanz)
- Design nach docs/design.md, Schritte 1–11

## Offene Fragen
- Server des Vaters: Docker vorhanden? Node-Version? Subdomain frei?
  (erst relevant, falls Vercel/Supabase nicht mehr reichen)
- ✅ Regelfragen aus spielregeln.md Kap. 13: Z6, Z7, Z8 (entschieden 20.10.2026)
- ✅ Polling als Ersatz für Realtime (architektur.md) (umgesetzt 20.10.2026)
- Statistiken über mehrere Abende sind Pflicht zum Launch, E-Mail-Login
  erst später. Vorschlag: anonyme Anmeldung von Supabase. Jedes Gerät
  bekommt im Hintergrund eine ID ohne E-Mail, später kann man
  „Konto sichern" und die E-Mail ergänzen, ohne Daten zu verlieren.
  Entscheiden.
- Euro-Beträge: in der App okay, aber nie auf Recap-Karte, in Screenshots
  oder Videos. Prüfen, ob Bilanz intern in Chips rechnet und Euro nur
  optional zeigt.
- €-Zwischenstand in der Rangliste (design.md 13.6): ja oder nein?
- Figuren wie „Bigstack Bulli" auf der Tisch-Anzeige: widerspricht
  „kein Maskottchen" in design.md. Eigene Entscheidung.

## Entscheidungen
- 13.10.2026 — Backend wird Supabase, nicht Firebase.
  Grund: echte Postgres-DB passt zum geplanten Datenmodell.
- 13.10.2026 — Server ist autoritativ, Clients zeigen nur an.
- 13.10.2026 — Z1 bis Z5 entschieden, siehe architektur.md.
  Wichtigste Abweichung vom Artefakt: kurzes All-In-Raise öffnet die
  Setzrunde nicht mehr neu (Z1, Standard-Pokerregel).
- 13.10.2026 — SSH-Schlüssel (ohne Passphrase) statt Personal Access
  Token für GitHub-Push. Grund: Die Entwicklungsumgebung hat kein
  interaktives Terminal, Passwort-/Token-Prompts funktionieren nicht.
- 16.10.2026 — Spiellogik läuft in Supabase Edge Functions (JavaScript),
  nicht als SQL-Funktionen. Grund: getestete Logik lässt sich fast 1:1
  übernehmen, geringstes Risiko beim Umbau.
- 16.10.2026 — Handys lesen nur (Row Level Security), jede Änderung
  läuft über eine Edge Function.
- 16.10.2026 — Reconnect über geheimes Token im localStorage, gespeichert
  als Hash in `player_secrets` (für Handys unsichtbar).
- 16.10.2026 — Supabase-Änderungen laufen per Access Token
  (`SUPABASE_ACCESS_TOKEN` in `.env`, nicht im Repo).
- 16.10.2026 — Tisch-Code muss nur unter laufenden Tischen eindeutig sein.
  Doppelte Namen am selben Tisch werden abgelehnt (Groß/klein egal).
- 16.10.2026 — Edge Functions werden mit
  `npx supabase@2.121.0 functions deploy <name> --use-api` hochgeladen
  (kein Docker nötig). Der Nutzer startet Server-Änderungen selbst.
- 16.10.2026 — Online: Gewinner im Showdown schlägt einer vor, alle mit
  Karten bestätigen; die nächste Hand startet, wenn alle aktiven „Bereit“
  getippt haben. Admins können beides abkürzen. Grund: Wenn jeder allein
  wählen durfte, war das am echten Tisch verwirrend; ein einzelner Admin
  wäre ein Flaschenhals. (Ersetzt zwei frühere Fassungen: erst wählte nur
  der Host, dann jeder allein.)
- 16.10.2026 — Spiellogik liegt in `supabase/functions/_shared/engine.js`,
  App und Edge Functions benutzen dieselbe Datei. Umbau ohne
  Regeländerung: 39 Tests + Vergleich alte/neue Version über knapp
  3.000 zufällige Klickschritte, identisch. Dabei Z3 und Z4 im
  Zufallsspiel tatsächlich aufgetreten (kleine Stacks, steigende Blinds).
- 16.10.2026 — Z1–Z5 umgesetzt, und zwar auch im Einzel-Handy-Spiel
  (ein Regelwerk für beide). spielregeln.md markiert die Stellen mit ✅.
  47 Tests; Zufallsspiel über ~5.300 Schritte ohne Hänger.
- 16.10.2026 — Wer den Tisch verlässt, nimmt seinen Stack in die Bilanz
  mit. Rebuys zählen als Einkauf. Endbilanz in € (Buy-in-Preis im Setup),
  Abrechnung mit möglichst wenigen Überweisungen. „Abend beenden“ im
  Hand-Ende. Später evtl.: Buy-in-Historie, „verlassen in Hand 3“.
- 16.10.2026 — Online-Undo: nur Admins, bis zu 20 Schritte. Kommt
  jemand mitten im Spiel dazu, beginnt der Verlauf neu (Undo darf seinen
  Platz nicht löschen).
- 16.10.2026 — Mehrere Admins statt eines Hosts. Zum Start automatisch
  zwei (Ersteller + nächster Spieler). Admins ernennen/abwählen (Knopf „Admin“),
  mindestens einer bleibt. Pausiert der letzte aktive Admin oder geht,
  wird der nächste aktive Spieler zusätzlich Admin. Grund: Schließt ein
  Admin die App, kann der andere weitermachen.
- 16.10.2026 — Kein automatisches Timeout (zu viel Druck am Abend, man
  unterhält sich). Stattdessen startet ein Admin bei Bedarf eine Uhr
  (30 s); läuft sie ab, wird gecheckt, wenn gratis, sonst gefoldet.
- 16.10.2026 — Nachzügler treten direkt mit dem Code bei, ohne Freigabe,
  und spielen ab der nächsten Hand.
- 16.10.2026 — Online wählt jeder seinen Buy-in selbst, in der Lobby, in €
  (Kurs vom Admin). Admin kann „ohne Geld“ wählen: Buy-in in Chips, Bilanz
  nur in Chips, keine Abrechnung. Rebuy-Betrag wählt man ebenfalls selbst.
  Lokal (ein Handy) bleibt es bei einem Buy-in für alle.
- 16.10.2026 — Neue Startseite: Beitreten direkt auf der ersten Seite,
  darunter „Online-Tisch erstellen“ und „Lokal spielen“. Mit einem
  gespeicherten Online-Platz geht es nach dem Neuladen direkt zurück an
  den Tisch.
- 17.10.2026 — Alte Artefakt-Datei `pokerkasten.jsx` gelöscht. Die
  Zeilenangaben in spielregeln.md bleiben; die Datei ist im Git-Verlauf
  abrufbar (Befehl steht in spielregeln.md).
- 17.10.2026 — Sitzfarben (docs/design.md Kap. 10): neue Spalte
  `players.color`, pro Tisch eindeutig (Datenbank-Index). Wählbar beim
  Erstellen/Beitreten und in der Lobby (Tipp auf den eigenen Kreis),
  lokal im Setup. Ohne Wahl die nächste freie Farbe. Der Rechenkern reicht
  die Farbe nur durch (startGame, addPlayer), keine Regeländerung.
  Spieler von vor der Einführung haben keine Farbe und werden neutral
  angezeigt.
- 17.10.2026 — Startseite bleibt wie am 16.10. entschieden (Beitreten
  zuerst); design.md 5.1/5.2.1 beschreibt noch den älteren Aufbau, das
  neue Aussehen gilt trotzdem. Setup: Anfänger/Entfernen stehen unter dem
  Namen statt in derselben Zeile (passt sonst nicht auf 360 px).
- 17.10.2026 — Lautstärke (`settings.volume`, Standard „Ruhig“): Konfetti
  gibt es nur noch bei „Laut“. Momente (All-In, Raus, Sieg) stehen als
  `moment` im Spielstand, damit online alle Geräte denselben zeigen; der
  Rechenkern setzt sie nur, an den Regeln ändert sich nichts.
- 16.10.2026 — Neues Design nach `docs/design.md` (V3). Ersetzt „Filz und
  Gold". Lautstärke Ruhig/Laut stellt nur der Host ein. Hand-Rangfolge
  auch online. Familientaugliche Texte, „Bierrunde" heißt „Getränkerunde".
- 17.10.2026 — Spielbildschirm als Slides mit Tab-Leiste (Spieler, Tisch,
  Rangliste, Hände), im Spiel wird nie gescrollt. Bewegung nach den Werten
  in design.md 13.8 (der dort genannte Skill `ui-animation` existiert nicht).
- 20.10.2026 — Tisch-Anzeige: eigenes Gerät per Code, nur lesend, kein
  Spieler. Chips in der Sitzfarbe dessen, der sie gesetzt hat
  (design.md Kap. 14).
- 20.10.2026 — Zum Launch kein E-Mail-Login für Mitspieler. Wer per Link
  einsteigt, braucht nur einen Namen. Login später optional.
- 20.10.2026 — Z6–Z8 entschieden und umgesetzt (spielregeln.md Kap. 13):
  Z7 Rebuy-Fenster statt sofortigem Spielende, Z6 richtiger Hinweis im
  Hand-Ende, Z8 Pot-Knopf als „Pot plus Call“. Betrifft auch den Server:
  `game` muss neu hochgeladen werden.
- 20.10.2026 — iPhone meldet sich mit einem kurzen Ton statt mit
  Push-Benachrichtigungen. Grund: Push bräuchte eine neue Tabelle, geheime
  Schlüssel und eine Server-Änderung, und am iPhone nur mit App auf dem
  Homescreen. Der Ton gilt nur online und in „Ruhig“ und „Laut“ gleich.
- 20.10.2026 — Bildschirm bleibt an (Screen Wake Lock) im Spiel, online auch
  in der Lobby und auf der Tisch-Anzeige.
- 20.10.2026 — Polling als Ersatz: ohne Live-Verbindung alle 3 s nachfragen,
  mit ihr alle 15 s zur Sicherheit; nach 8 s ohne neuen Stand Hinweis „Keine
  Verbindung“. Gemeinsam für Lobby, Spiel und Anzeige (`src/sessionFeed.js`).
- 20.10.2026 — Offline-Start mit eigenem kleinen Service Worker
  (`src/sw.js`, Dateiliste setzt `vite.config.js` beim Build ein), ohne
  zusätzliches Paket. Supabase-Anfragen laufen nie über die Ablage.
- 20.10.2026 — Slides (design.md Kap. 13) umgesetzt. Kleine Abweichungen,
  damit nichts scrollt, stehen in design.md 13.10.
- 20.10.2026 — Tisch-Anzeige (design.md Kap. 14) ohne Server-Änderung, liest
  über die bestehenden Leserechte. Abweichungen in design.md 14.9.
- 20.10.2026 — UX-Runde nach Probespiel (design.md Kap. 15). Für „letzte
  Aktion“ und „+120“ hat der Rechenkern reine Anzeige-Felder bekommen
  (`lastAction`, je Spieler `last` und `won`); keine Regeländerung, `game`
  neu hochgeladen. Die neue Regel-Karte gilt in Setup und Lobby. „Abend
  beenden“ steht oben im Hand-Ende, weit weg von „Nächste Hand“.
- 20.10.2026 — Kompakte Darstellung des Tischs schon unter 760 px Höhe
  (statt 700), sonst scrollte „Tisch“ mit 9 Spielern bei 360 × 740.
- 20.10.2026 — Einladungslink mit Query-Parameter (`/?code=1234`), keine
  Vercel-Weiterleitung nötig. QR-Code über das Paket `qrcode-generator`
  (1.4.4, ohne Abhängigkeiten, läuft offline mit).
- 20.10.2026 — Runden-Banner 3 s statt 1,5 s; oben immer ein dunkler
  Streifen, damit iOS die Uhrzeit-Leiste nicht in Sitzfarbe färbt.
- 20.10.2026 — „App installieren“ nur, wo der Browser es anbietet
  (`beforeinstallprompt`); am iPhone geht das nicht per Knopf, dort steht
  eine Anleitung.
- 25.12.2026 — Version 2 des Spielbildschirms („Filz und Chips“, design.md
  Kap. 16) statt weiterer Verbesserungen an V1. Grund: Test zeigte zu viel
  Information. Zuerst nur online, pro Handy als Beta, V1 bleibt parallel.
- 25.12.2026 — Chips als Bilder aus Nano Banana, Zahl im Code (der Wert
  hängt vom Small Blind ab). Werte SB × 1, 5, 25, 100, 500, 1000, Rest-Chip
  für Unrundes.
- 25.12.2026 — V2 prüft Beträge mit dem Rechenkern (`validateAction`), keine
  eigene Regelkopie; der Server prüft wie bisher.
- 25.12.2026 — Tippen und Wischen auf einem Stapel legen den Chip in die
  Hand; abgeschickt wird gesammelt, erst nach Nachfrage „Setzen“.
  Mitgehen-Knopf ohne Nachfrage.
- 25.12.2026 — Anzeige-Feld `blinds` im Rechenkern für die Marken (wie
  `lastAction`, keine Regeländerung). Zurückrechnen aus dem Dealer wäre bei
  Pause oder Umsetzen mitten in der Hand falsch.
- 25.12.2026 — Runden-Banner in V2 für alle, mit „Du bist Dealer“ für den
  Dealer; ersetzt das Vollbild zum Handstart.
- 25.12.2026 — Offline-Liste (vite.config.js) liest `public/` mit
  Unterordnern, sonst wäre der Offline-Start mit `public/chips/` kaputt.
