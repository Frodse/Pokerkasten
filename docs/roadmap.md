# Pokerkasten — Roadmap

Stand 27.12.2026, abgeglichen mit Branch `v3`, Commit b353f74 (185 Tests grün, Build läuft).
Gehört nach `docs/roadmap.md`. Einzige Aufgabenliste für Menü, Dopamin, Statistik und Nutzer-Möglichkeiten.

**Eine Sitzung, ein Branch, von oben nach unten.** Menü und Dopamin ändern dieselben Dateien
(`src/v3/Table.jsx`, `src/OnlineGame.jsx`, `src/text/de.js`), parallel kämen sie sich in die Quere.

## So startest du

1. Laufende Claude-Code-Fenster zum Pokerkasten: „Committe deinen Stand auf deinem Branch“, dann schließen.
2. Diese Datei und `statistiken.md` in den Ordner `docs/` legen.
3. Im Pokerkasten-Ordner `claude --permission-mode auto` starten und das hier einfügen:

```
/goal Lies docs/roadmap.md und halte dich an die Arbeitsregeln darin. Fertig, wenn jede Aufgabe aus Etappe 1 abgehakt [x] oder mit Grund als BLOCKIERT [!] markiert ist. Arbeite sie der Reihe nach ab, eine Aufgabe pro Runde. Beweis je Aufgabe: Ausgabe von npm test und npm run build, dazu der Commit. Zeig am Ende die komplette Liste von Etappe 1 und die Ausgabe von git status. Oder stopp nach 40 Runden.
```

Stand ansehen: `/goal`. Abbrechen: `/goal clear`. Nach einem Neustart: `claude --continue`.
Etappe 2 startest du nach dem Spieleabend mit demselben Text, nur mit „Etappe 2“ statt „Etappe 1“.

## Arbeitsregeln für Claude Code

- **Freigabe:** Was hier steht, ist freigegeben. Sätze wie „warte auf mein Okay“ oder „zeig mir zuerst einen Plan“ in
  `menue/prompts.md` und `spielspass/prompts.md` gelten hier nicht. Den Plan stattdessen in 3 bis 5 Sätzen in die Commit-Nachricht.
- **Ablauf je Aufgabe:** genannte Quellen lesen, bauen, „Fertig, wenn“ prüfen, `npm test` und `npm run build`, Haken setzen,
  committen. Erst dann die nächste. Fällt ein Test aus, erst reparieren.
- **Blockiert:** Fehlt eine Entscheidung oder scheitert etwas dreimal, `[!]` setzen, die Frage direkt darunter schreiben,
  halbfertigen Code zurücknehmen und weitermachen. Aufgaben, die darauf aufbauen, ebenfalls `[!]`.
- **Nie:** auf `main` pushen oder nach `main` zusammenführen, `supabase functions deploy`, Migrationen ausführen, Tests löschen
  oder abschalten, Regeln aus `docs/spielregeln.md` oder `supabase/functions/_shared/engine.js` ändern.
- **Server-Code** (`supabase/`) nur in Aufgaben mit dem Zeichen **(Server)**. Hochladen macht der Nutzer.
- **Bleibt immer:** Doppeltipp auf den Filz = Check, ohne Sperre. Das alte Design mit `?ui=1` sieht aus wie vorher
  (seit 27.12.2026 ist V3 Standard, siehe E1).
- **Neue Oberfläche** ansehen in 390 × 844 und 360 × 640, mit 2 und 9 Spielern, ohne Scrollen und ohne Fehler in der Konsole.
- **Keine Extras.** Ideen, die hier nicht stehen, unter „Ideen“ am Ende notieren, nicht bauen.
- **Vorrang bei Widersprüchen:** `docs/spielregeln.md`, diese Datei, `v3/konzept.md`, `menue/konzept.md` bzw.
  `spielspass/konzept.md`, `docs/design.md`, Prototypen.

---

## Etappe 1: Menü, Animationen, Mitschreiben

### Vorbereiten

- [x] **V1 Stand einsammeln.** Branch `roadmap` vom neuesten Stand anlegen (Ausgangspunkt `v3`). Gibt es lokale Branches wie
      `menue`, `spielspass` oder weitere Worktrees mit neuen Commits, diese hineinholen. Aufgaben, die schon erledigt sind, nach
      Prüfung von „Fertig, wenn“ abhaken. In `CLAUDE.md` unter „Arbeitsweise“ ergänzen: „Was in docs/roadmap.md steht, ist
      freigegeben, auch Designänderungen. Dort gelten die Arbeitsregeln der Roadmap.“ In `docs/status.md` den Abschnitt „Als
      nächstes“ durch einen Verweis auf die Roadmap ersetzen, noch offene Handy-Tests daraus in „Von dir“ unten übernehmen.
      *Fertig, wenn:* alle neuen Commits auf `roadmap` liegen, `docs/statistiken.md` im Git ist, `.env` nicht.
- [x] **V2 Abgleich Menü.** Quelle: `menue/prompts.md` Schritt 0, Punkte 4 bis 6. Liste „alte Funktion → neuer Platz“ für
      `src/Lobby.jsx`, `src/App.jsx`, `src/v2/Menu.jsx`, `src/Results.jsx` nach `docs/menue-abgleich.md`. `LockButton` aus
      `src/v3/Table.jsx` in einen gemeinsamen Baustein ziehen.
      *Fertig, wenn:* jede Funktion aus design.md 2.1 bis 2.3 und 2.7 bis 2.10 einen Platz oder den Vermerk „fehlt“ hat und
      V3 sich unverändert verhält.

### Menü (Quelle: `menue/konzept.md`, `menue/bilder/`, `menue/prototyp.html`)

- [x] **M1 Bausteine.** Filz mit Licht, Kasten, Knöpfe, Zeile, Blatt, Chiprolle, Koffer, Tabs. V3-Bausteine und Schriften aus
      `src/styles/v3.css` wiederverwenden. Vorschau `/?preview=menue` in `src/main.jsx` neben v2 und v3.
      *Fertig, wenn:* die Vorschau jeden Baustein ohne Server zeigt und die Werte aus Kap. 2 stimmen.
- [x] **M2 Erster Start und Spielen.** Bilder 01, 02, 18. Name und Farbe einmal, danach an jedem Tisch vorbelegt. „Tisch
      aufmachen“ erstellt sofort einen Tisch, zweimal tippen nur einen. Tabs Abende und Runde zeigen „Noch kein Abend“.
      *Fertig, wenn:* neuer Nutzer, bekannter Nutzer und laufender Tisch je den richtigen Hauptknopf sehen.
- [x] **M3 Tisch vor dem Start.** Bilder 03, 04, 05, 08, 21. Host und Gast, Regeln, Einladen. Nur vorhandene Server-Aktionen aus
      `src/Lobby.jsx`. Startchips bleiben 1.000, Geld-Voreinstellung bleibt wie heute.
      *Fertig, wenn:* Rechte vergeben, vom Tisch nehmen, eigener Buy-in, Regeln und Start gehen. Hat der Server für etwas
      keine Aktion, den Knopf weglassen und die Lücke in `docs/menue-abgleich.md` notieren.
- [x] **M4 Mit Code dazu.** Bilder 06, 07, 20. Eigener Ziffernblock, dazu Einfügen und echte Tastatur. Tisch-Anzeige verbinden.
      Behalten: Wiedereinstieg, Einladungslink `?code=`, Nachzügler ins laufende Spiel, nächste freie Farbe.
      *Fertig, wenn:* auch ein Link zu einem anderen Tisch erst fragt und der alte Platz erhalten bleibt.
- [x] **M5 Ein Handy für alle.** Bild 17. Nur der Tisch vor dem Start ist neu, danach der bisherige lokale Spielbildschirm.
      *Fertig, wenn:* Dazusetzen, Anfänger, Farbe, Entfernen, Regeln und Fortsetzen eines alten Spielstands gehen.
- [x] **M6 Menü im Spiel.** Bilder 09 bis 11. Blatt mit Stand, Hände, Tisch ersetzt in V3 die alten Menü-Seiten. Rechte wie
      design.md Kap. 6. Endgültige Knöpfe: zwei Tipps mit 400 ms Sperre.
      *Fertig, wenn:* Einladen, Rückgängig, Uhr, Pause, Rebuy, Admin-Rechte, Umsetzen, Entfernen und Verlassen erreichbar sind.
- [x] **M7 Sieger und Abrechnung.** Bilder 12, 13, online und lokal. Beträge nur aus `engine.balance` und `engine.settle`.
      Platz für einen Titel pro Person vorsehen (kommt in S4).
      *Fertig, wenn:* das Siegerbild keine Euro zeigt und „ohne Geld“ überall ohne Euro auskommt.
- [x] **M8 Abende.** Bilder 14, 19, Konzept Kap. 5 Stufe A. Am Abend-Ende auf dem Handy speichern, lokal und online. Im Tab
      Platz für „Deine Werte“ lassen (kommt in S5).
      *Fertig, wenn:* Tests decken ab: Summe 0, Rebuys, früher gegangen, ohne Geld, kein doppeltes Speichern nach Neuladen.

### Nutzer-Möglichkeiten (Tabs „Ich“ und „Runde“)

- [x] **N1 Ich.** Bild 16. Name, Farbe, Ton an/aus (D3 erweitert das), Vibration (im iPhone-Browser ausblenden), Euro anzeigen, Knöpfe erklären
      (Anfängermodus), Meine Daten löschen mit zwei Tipps. Datenschutz, Impressum und Feedback nur, wenn die Texte da sind.
      *Fertig, wenn:* jede Einstellung Neuladen übersteht und Löschen Name, Einstellungen und Abende entfernt. Einen
      laufenden Tischplatz vorher ansagen.
- [x] **N2 Runde.** Bild 15, ohne Einladen. Leute, mit denen du am häufigsten spielst, gewonnene Abende, übliche Regeln, aus den
      Abenden von M8. „Mit der Runde spielen“ öffnet einen Tisch mit diesen Regeln.
      *Fertig, wenn:* es mit 0, 1 und 5 gespeicherten Abenden richtig aussieht.

### Dopamin (Quelle: `spielspass/konzept.md`, `spielspass/bilder/`, `spielspass/prototyp.html`)

- [x] **D1 Grundgerüst.** `src/fun/`, `src/styles/fun.css`, ein Canvas, reine Funktion „was ist passiert“ aus altem und neuem
      Stand. Konzept Kap. 2.
      *Fertig, wenn:* jede „Falle im Online-Spiel“ aus Kap. 2 einen Test hat: doppelter Stand, Neuladen, mehrere Schritte,
      Undo, fehlende Einsätze.
- [x] **D2 Kleine Effekte.** Einsätze, Blinds, Check-Klopfen, neue Karten, kleiner Sieg.
      *Fertig, wenn:* sie in `/?preview=v3` laufen, keine Aktion darauf wartet und „Weniger Bewegung“ sie abschaltet.
- [x] **D3 Ton.** Web Audio, Einstellung „nur ich“ (Standard), „ganzer Tisch“, „aus“ unter Ich und im Spielmenü. Auch für die
      Tisch-Anzeige.
      *Fertig, wenn:* „nur ich“ nur eigene Aktionen, eigene Siege und den eigenen Zug spielt.
      Seit 27.12.2026 (ux-schwaechen P2.6): fremdes All-in, fremder Riesenpot und Herzschlag laufen bei „nur ich“ leise mit,
      den Kartenton hört der Dealer.
- [x] **D4 Große Momente.** Starker Pot, Riesenpot, großer Pot für andere, All-in, Serie. Nur bei „Laut“. In V3 ersetzen sie
      `Confetti` und `MomentOverlay`, V1 und V2 behalten beide. Testknöpfe nur beim Entwickeln.
      *Fertig, wenn:* alles per Tipp überspringbar ist, beim eigenen Zug sofort verschwindet und nur echter Gewinn gefeiert wird.
      Bildrate mit gedrosselter CPU notieren.

### Statistik mitschreiben (Quelle: `docs/statistiken.md`, Kap. 6)

Kommt schon jetzt, weil sich Abende ohne Mitschrift später nicht auswerten lassen.

- [x] **S1 Hand-Protokoll.** Reine Funktionen in `supabase/functions/_shared/handlog.js`: Handnummer, Blinds, Beteiligte mit
      Position und Stack, alle Züge mit Phase, Betrag und Zeit, Pots, Gewinner, Showdown ja/nein. Das Protokoll der laufenden Hand
      liegt als eigenes Feld im Spielstand, damit Undo es mitnimmt. `engine.js` bleibt unverändert.
      *Fertig, wenn:* Tests zeigen: Fold-Sieg, Split, Side Pot, Uhr abgelaufen, Verlassen mitten in der Hand, Undo, und die
      Chips-Summe passt.
- [x] **S2 Speichern (Server).** Migration für eine Tabelle `hands` (Tisch, Handnummer, Protokoll als JSON, pro Tisch und
      Handnummer nur einmal), Schreiben in `game` am Hand-Ende. Handys haben keinen direkten Lesezugriff. Undo in eine frühere
      Hand löscht die späteren Einträge. Scheitert das Mitschreiben oder fehlt die Tabelle, läuft das Spiel normal weiter.
      *Fertig, wenn:* Migration und Function fertig, aber nicht hochgeladen sind und die Befehle in `docs/abgabe.md` stehen.

### Abgabe

- [x] **A1 Zusammenfassen.** `docs/status.md`, `docs/design.md` und `docs/architektur.md` nachziehen. Branch `roadmap` pushen
      (nicht `main`). In `docs/abgabe.md` in normalem Deutsch: was neu ist, was blockiert ist, Server-Befehle in richtiger
      Reihenfolge (Datenbank, dann `game`, dann App), Testliste für zwei Handys und für den Spieleabend.
      *Fertig, wenn:* `npm test` und `npm run build` grün sind und `git status` sauber ist.

---

## Dazwischen: dein Spieleabend

1. `docs/abgabe.md` lesen, Server-Befehle ausführen, mit zwei Handys testen, dann `roadmap` nach `main` übernehmen lassen.
2. Einen echten Abend spielen (seit 27.12.2026 ohne Zusatz Version 3, „Laut“ ist Standard). Danach hier eintragen: Was nervt? Was fehlt? Minispiele ja oder nein?

---

## Etappe 2: Auswerten, Würfe, Minispiele

Gleiche Arbeitsregeln. Erst starten, wenn der Spieleabend war.

- [!] **E1 V3 wird Standard.** Zuerst ehrliche Liste, was V3 und dem neuen Menü gegenüber V1 fehlt, und Kleines davon beheben.
      Dann V3 als Voreinstellung, `?ui=1` bleibt Notausgang. Das lokale Spiel bleibt V1.
      *Fertig, wenn:* ein Handy ohne gespeicherte Wahl V3 zeigt und keine Funktion aus design.md 2.3 bis 2.10 fehlt.
      **Teilweise vorgezogen am 27.12.2026** (`docs/ux-schwaechen.md` P1.1, auf Ansage): V3 ist Voreinstellung,
      `?ui=1` Notausgang, Beta-Knopf weg, live über `main`. Offen bleibt die ehrliche Liste, was V3 und dem neuen Menü
      gegenüber V1 fehlt. „Ein Handy für alle“ läuft seit ux-schwaechen P5.4 (27.12.2026, Branch `ux-paket-3-5`) im neuen Design.
      **BLOCKIERT:** Etappe 2 startet laut Roadmap erst nach dem Spieleabend. Frage an dich: War der Abend schon, und was steht oben unter „Dazwischen: dein Spieleabend“ (Was nervt? Was fehlt? Minispiele ja oder nein?)
- [!] **S3 Auswertung.** Reine Funktionen für die Werte aus `docs/statistiken.md` Kap. 3 (VPIP, PFR, Aggression, Showdown,
      ohne Showdown) und größter Pot, beste Serie, Comeback, All-in-König aus Kap. 4. 3-Bet und ATS rechnen, noch nicht zeigen.
      *Fertig, wenn:* jeder Wert einen von Hand nachgerechneten Test hat, auch für „noch keine Daten“.
      **BLOCKIERT:** Etappe 2 startet laut Roadmap erst nach dem Spieleabend. Frage an dich: War der Abend schon, und was steht oben unter „Dazwischen: dein Spieleabend“ (Was nervt? Was fehlt? Minispiele ja oder nein?)
- [!] **S4 Abend-Ende (Server).** `spielspass/konzept.md` Kap. 6 und Titel aus `docs/statistiken.md` Kap. 4 in einem Ablauf: Sieger,
      ein Titel pro Person mit Beweiszahl, Koffer, dann Abrechnung. Das Protokoll liefert `game` erst nach dem Abend-Ende und nur
      an Leute vom Tisch.
      *Fertig, wenn:* kein Titel Euro nennt und es ohne Protokoll beim einfachen Siegerbild bleibt.
      **BLOCKIERT:** Etappe 2 startet laut Roadmap erst nach dem Spieleabend. Frage an dich: War der Abend schon, und was steht oben unter „Dazwischen: dein Spieleabend“ (Was nervt? Was fehlt? Minispiele ja oder nein?)
- [!] **S5 Deine Werte.** Im Tab Abende, über mehrere Abende, auf dem Handy gespeichert. Unter 30 Händen „noch zu früh“.
      Löschbar über „Meine Daten löschen“.
      *Fertig, wenn:* Werte während des laufenden Abends nirgends für andere sichtbar sind.
      **BLOCKIERT:** Etappe 2 startet laut Roadmap erst nach dem Spieleabend. Frage an dich: War der Abend schon, und was steht oben unter „Dazwischen: dein Spieleabend“ (Was nervt? Was fehlt? Minispiele ja oder nein?)
- [!] **D5 Würfe.** `spielspass/konzept.md` Kap. 4: Tomate, Rose, Konfetti über Supabase Broadcast. Aktuelle Supabase-Doku lesen und
      nötige Dashboard-Einstellung unter „Von dir“ eintragen.
      *Fertig, wenn:* nie jemand am Zug getroffen wird, höchstens ein Wurf alle 2 s zählt und Unbekanntes verworfen wird.
      **BLOCKIERT:** Etappe 2 startet laut Roadmap erst nach dem Spieleabend. Frage an dich: War der Abend schon, und was steht oben unter „Dazwischen: dein Spieleabend“ (Was nervt? Was fehlt? Minispiele ja oder nein?)
- [!] **D6 Würfeln (Server).** Kap. 5. Zuerst `docs/minispiele.md`: wo das Spiel im Stand liegt, wer was darf, Undo,
      Verbindungsabbruch, alte App-Versionen. Jedes Spiel liefert ein einheitliches Ergebnis (Spiel, Beteiligte, Werte, Gewinner).
      Steht oben „Minispiele nein“, D6 bis D8 als BLOCKIERT markieren.
      *Fertig, wenn:* „Bereit“ weiter funktioniert, niemand über 10 s wartet und Undo nicht neu würfelt.
      **BLOCKIERT:** wie oben, zusätzlich: Minispiele ja oder nein? (Bei „nein“ fallen D6 bis D8 weg.)
- [!] **D7 Blitz (Server).** Wie D6. Jedes Handy misst ab seinem eigenen Licht, unter 100 ms ist zu früh.
      **BLOCKIERT:** wie oben, zusätzlich: Minispiele ja oder nein? (Bei „nein“ fallen D6 bis D8 weg.)
- [!] **D8 Glücksrad (Server).** Wie D6. Startet nie von selbst, zählt keine Getränke pro Person.
      **BLOCKIERT:** wie oben, zusätzlich: Minispiele ja oder nein? (Bei „nein“ fallen D6 bis D8 weg.)
- [!] **S6 Spaß-Statistik.** Ergebnisse aus D5 bis D8 in Titel und „Deine Werte“ aufnehmen (`docs/statistiken.md` Kap. 4).
      **BLOCKIERT:** Etappe 2 startet laut Roadmap erst nach dem Spieleabend. Frage an dich: War der Abend schon, und was steht oben unter „Dazwischen: dein Spieleabend“ (Was nervt? Was fehlt? Minispiele ja oder nein?)
- [!] **N3 Konto ohne E-Mail, nur Plan.** `docs/konto-plan.md`: anonyme Anmeldung bei Supabase, Abende auf neuem Handy,
      gemeinsame Runden mit Einladen, Kosten, Datenschutz. Dazu wer welche Tische lesen darf: Heute erlaubt die Datenbank
      das Lesen aller Tische und Namen auch ohne Code. Nichts bauen.
      **BLOCKIERT:** Etappe 2 startet laut Roadmap erst nach dem Spieleabend. Frage an dich: War der Abend schon, und was steht oben unter „Dazwischen: dein Spieleabend“ (Was nervt? Was fehlt? Minispiele ja oder nein?)
- [!] **N4 App Store, nur Plan.** `menue/prompts.md` Schritt 6 nach `docs/appstore-plan.md`. Nichts bauen.
      **BLOCKIERT:** Etappe 2 startet laut Roadmap erst nach dem Spieleabend. Frage an dich: War der Abend schon, und was steht oben unter „Dazwischen: dein Spieleabend“ (Was nervt? Was fehlt? Minispiele ja oder nein?)
- [!] **A2 Abgabe.** Wie A1.
      **BLOCKIERT:** baut auf den blockierten Aufgaben davor auf.

---

## So habe ich offene Fragen vorerst entschieden

Ändere die Zeile, bevor die Aufgabe dran ist, wenn du es anders willst.

| Frage | Gilt vorerst | Betrifft |
|---|---|---|
| Wo werden Abende gespeichert? | auf dem Handy, ohne Login | M8, S5 |
| Werte der anderen sehen? | erst am Abend-Ende | S4, S5 |
| „Womit gewonnen?“ und „War's ein Bluff?“ | nicht einbauen | S1 |
| „Ein Handy für alle“ mitschreiben? | nein, nur online | S1 |
| Euro oder ohne Geld als Start? | wie heute, 10 € | M3 |
| €-Zwischenstand im Spiel? | nein | M6 |
| Figuren wie „Bigstack Bulli“? | nein | D4 |

## Von dir

- [!] Datenschutztext, Impressum und Ziel für Feedback (E-Mail oder WhatsApp), Pflicht vor dem öffentlichen Start.
      **BLOCKIERT:** braucht dich: Bitte die Texte für Datenschutz und Impressum und ein Ziel für Feedback (E-Mail oder WhatsApp-Nummer) liefern, dann kommen sie unter Ich.
- [x] Server-Befehle aus `docs/abgabe.md` ausführen. Erledigt am 27.12.2026: Tabelle `hands`, `game` hochgeladen, App über `main`.
- [ ] UX Paket 3 bis 5 hochladen: `lobby` und `game` (Befehle in `docs/architektur.md` unter „Hochladen“), dann Branch
      `ux-paket-3-5` nach `main`. Danach am Handy prüfen: Raise-Sperre, großer Call, Rebuy vormerken, Regeln im Spielmenü,
      „Ein Handy für alle“, Link-Vorschau in WhatsApp.
- [!] Mit echten Handys testen, automatisch geht das nicht: Ton am iPhone, 10 Minuten Standby, WLAN-Wechsel, QR-Scan.
      **BLOCKIERT:** braucht dich und echte Geräte; Testliste in `docs/abgabe.md`.
- [!] Aus `docs/status.md` übernommen (UX-Runde 20.10.): Uhrzeit-Leiste bleibt online dunkel, Banner lang genug,
      „In WhatsApp teilen“, „App installieren“ bzw. Anleitung, Knöpfe am Daumen.
      **BLOCKIERT:** braucht dich und echte Geräte.
- [!] Aus `docs/status.md` übernommen: am echten Spieleabend mit mehreren Handys ausprobieren, online mit 2–3 Handys
      gegen den echten Server (alte und neue Oberfläche gemischt am selben Tisch), Wischgefühl mit einer Hand,
      versehentliches Folden, Größe der Marken und Bildchen.
      **BLOCKIERT:** braucht dich, den Spieleabend und mehrere Handys.

## Ideen (nicht bauen)

- Aus dem alten Backlog, noch nicht entschieden: Nutzungszahlen messen, Regeln im laufenden Spiel ändern, Chips von Hand
  korrigieren, alte leere Tische aufräumen, Push-Mitteilung „Du bist dran“, Kartenmodus.
