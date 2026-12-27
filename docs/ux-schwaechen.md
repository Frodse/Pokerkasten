# Pokerkasten: Schwächen in UX und UI

Stand 27.12.2026, Branch `main` (ab991c1). Vier unabhängige Kritiker: Spielgefühl, Bedienung am Tisch, visuelles Design, Weg vom Link bis zum Abend-Ende.
Geprüft an der laufenden Vorschau, am Prototyp und im Code. Die Live-Seite habe ich nur bis zum ersten Bildschirm geöffnet.

**Stand der Umsetzung:** Paket 1 und 2 erledigt am 27.12.2026 und live über `main` (Commit e7692b5), `lobby` und `game`
hochgeladen. Am Handy und mit mehreren Handys online noch nicht getestet. Paket 3 bis 5 offen.

**[N]** = von mir nachgeprüft. Ohne Zeichen = Befund eines Kritikers mit Beleg, von mir nicht einzeln nachgestellt.
Aufwand: S klein, M mittel, L groß. **(Server)** = du musst danach Server-Befehle ausführen.

## Warum die Dopamin-Sachen nicht zu sehen sind

Drei Schalter stehen gleichzeitig auf Aus. Die Effekte selbst sind gebaut und laufen fast wie im Prototyp.

1. Der Link ohne Zusatz öffnet das alte Design. Die neuen Effekte gibt es am Handy nur in Version 3 (`?ui=3`).
2. Auch in Version 3 steht jeder neue Tisch auf „Ruhig“. Riesenpot, All-in, Welle und Siegesserie sind damit aus.
3. Der Ton steht auf „nur ich“. Fremde All-ins, neue Karten und fremde Siege bleiben stumm.

Noch gar nicht gebaut sind Würfe, Würfeln, Blitz, Glücksrad und der Koffer am Abend-Ende (Roadmap Etappe 2).

---

## Paket 1: Sichtbar machen (zuerst)

- [x] **P1.1 Version 3 wird Standard. [N]** Kritisch, S.
      Heute: altes Formular. „Neue Version testen (Beta)“ schaltet sogar auf Version 2 statt 3.
      Tun: V3 ohne Zusatz an, `?ui=1` als Notausgang, Beta-Knopf weg. Vorher mit echtem Server einmal durchspielen.
      Wo: `src/v2/flag.js:22-24`, `src/v2/Menu.jsx:113`
      *Erledigt:* ohne Zusatz V3, `?ui=1` bleibt gemerkt bis `?ui=3`, eine alte Beta-Wahl „2“ landet in V3, `?ui=2` gilt nur für den Aufruf. Beta-Knopf entfernt. Geprüft im Browser ohne Server; das Durchspielen am echten Server machst du nach dem Hochladen (lobby, game, App).
- [x] **P1.2 Einladungen führen in dieselbe Version. [N]** Kritisch, durch P1.1 erledigt.
      Heute: Der Gastgeber spielt V3, seine Gäste landen über QR-Code und Link im alten Design.
      Wo: `inviteUrl` in `src/ui/components.jsx:322`
      *Erledigt durch P1.1:* der Link `/?code=` hat keinen Zusatz und öffnet damit bei Gästen ohne `?ui=1` Version 3.
- [x] **P1.3 „Laut“ als Standard. [N]** Kritisch, S **(Server)**.
      Tun: überall `volume: "loud"` für neue Tische, auch bei „Mit der Runde spielen“, das heute immer auf Ruhig stellt.
      Wo: `supabase/functions/_shared/settings.js:11`, `src/menue/MenuApp.jsx:132`, `src/menue/evenings.js:135`, `src/Lobby.jsx:24`, `src/App.jsx:44`
      *Erledigt:* an allen genannten Stellen plus Vorschau. Der Server setzt `loud`, wenn das Feld fehlt; „Ruhig“ bleibt wählbar. Bestehende Tische und alte lokale Speicherstände behalten ihre Einstellung. Server: `lobby` und `game` neu hochladen.
- [x] **P1.4 Schalter „Große Momente: An / Aus“.** Hoch, M **(Server)**.
      Heute: heißt „Stimmung“, letzte Regelzeile, mit − und + bedient, im laufenden Spiel nicht änderbar.
      Tun: Umschalter oben im Regelblatt und im Spielmenü.
      Wo: `src/menue/TableLobby.jsx:98`, `src/menue/GameMenu.jsx`
      *Erledigt:* Schalter oben im Regelblatt (vor dem Tempo), die Zeile „Stimmung“ ist weg. Im Spielmenü unter Tisch: Admins schalten, alle anderen sehen den Stand mit „Schaltet ein Admin für alle am Tisch.“ Neue Server-Aktion `volume` in `game` (nur Admin, ohne Undo-Eintrag, weil es keine Spielregel ist). Server: `game` neu hochladen. In der V3-Vorschau bleibt der Schalter ohne Wirkung, dort kommt die Einstellung aus dem Link (`&volume=quiet`).

## Paket 2: Effekte treffen den richtigen Moment

- [x] **P2.1 Kein Riesenpot für gestohlene Blinds. [N]** Hoch, S.
      Heute: Jemand setzt 1.000, alle folden, echter Gewinn 30. Gefeiert wird der volle Riesenpot.
      Tun: Größe nach dem umkämpften Pot (Summe `wins.amt`) statt nach `total`. Test ergänzen.
      Wo: `src/fun/useFun.js:235`
      *Erledigt:* `contestedPot` in `src/fun/track.js` (Summe `wins.amt`), `useFun` stuft danach ein. Test „Gestohlene Blinds sind kein Riesenpot“.
- [x] **P2.2 All-in auch für den, der antworten muss. [N]** Hoch, M.
      Heute: Wer nach dem All-in dran ist, sieht und hört davon nichts. Das ist meist die Person, die es am meisten angeht.
      Tun: keine Vollfläche, Knöpfe sofort frei. Dafür 450 ms Pot-Bereich in Gegnerfarbe, Stempel „ALL-IN 1.000“, tiefer Schlag, danach pulsierender Ring am Sitz.
      Wo: `src/fun/useFun.js:215`
      *Erledigt:* `answerAllIn` in `useFun`: Pot-Bereich 450 ms in Gegnerfarbe mit Stempel „ALL-IN 980“, danach Ausblenden, tiefer Schlag, kurze Vibration, Ring am Sitz pulsiert, bis ich nicht mehr dran bin. Keine Vollfläche, Knöpfe frei. Nur bei „Große Momente“ an, wie das übrige All-in. In der Vorschau mit `&me=1&bots=0`, FX → All-in geprüft.
- [x] **P2.3 Setzen fühlt sich taub an. [N, nur Code]** Hoch, M.
      Heute: Ziehen und Stufen geben keinen Klick. Nach dem Tippen kommen Ton und Chipflug zum Pot erst mit der Server-Antwort.
      Tun: leiser Tick je Chip (höchstens alle 35 ms, steigende Tonhöhe). Beim Tippen sofort Ton, Vibration und Flug, Schlüssel vormerken wie bei `localCheck`.
      Wo: `src/v3/Table.jsx:202-218`
      *Erledigt:* `betTick` klickt leise je Chip (höchstens 8 auf einmal, alle 35 ms, steigende Tonhöhe), ausgelöst nur durch Ziehen, Stufen, − und +, nicht beim Zugbeginn. Beim Tippen auf Call/Raise rechnet `ownBetFx` den Zug mit dem Rechenkern vor; Ton, Vibration und Chipflug laufen sofort, der Schlüssel wird vorgemerkt wie bei `localCheck`. Lehnt der Server ab, fällt die Pot-Zahl nach 3 s zurück. Ton und Vibration am echten Handy nicht geprüft.
- [x] **P2.4 Schwellen wachsen mit dem Abend.** Hoch, S.
      Heute: Riesenpot ab 50 Big Blinds. Steigen die Blinds, wird er immer seltener. In einer Simulation mit einfachen Bots sank der Anteil von 13 % der Hände (Hand 1–8) auf 0 % (ab Hand 25). Die Zahlen sind eine Modellrechnung, keine echten Abende.
      Tun: Riesenpot ab 50 BB oder 30 % aller Chips am Tisch, stark ab 15 BB oder 12 %.
      Wo: `src/fun/track.js` (`winLevel`)
      *Erledigt:* `winLevel(pot, bb, tableChips)`: was zuerst erreicht ist zählt. Chips am Tisch = alle, die noch da sind, nach dem Hand-Ende. Tests für späte Blinds und frühen Abend.
- [x] **P2.5 Fremde Siege sieht man kaum. [N]** Mittel, S.
      Heute: Die Farbwelle ist nach rund 0,3 s fast weg und mischt sich zu Braun oder Violett.
      Tun: in 350 ms deckend füllen, 500 ms halten, 400 ms ausblenden. Dazu groß „Lea +1.600“.
      Wo: `src/styles/fun.css` (`.funWave`)
      *Erledigt:* Welle deckend, 350/500/400 ms. „Lea +1.600“ steht für diese Zeit groß an der Stelle der Statuszeile, danach kommt die Zeile zurück. Geprüft in 390 × 844 mit 5 und 360 × 640 mit 9 Spielern.
- [x] **P2.6 Gemeinsame Töne.** Mittel, S.
      Tun: „nur ich“ bleibt Standard. Ausnahme leise: All-in und Riesenpot. Kartenton beim Dealer.
      Wo: `src/fun/sound.js`, `src/fun/useFun.js:353`
      *Erledigt:* `soundLevel` mit leisem Weg (35 %): fremdes All-in und fremder Riesenpot laufen bei „nur ich“ leise mit, bei „aus“ nie. Der Kartenton spielt bei „nur ich“ auf dem Handy des Dealers. Am echten Handy nicht gehört.
- [x] **P2.7 Kleine Siege abstufen.** Mittel, S.
      Heute: 1,5 und 14 Big Blinds sehen gleich aus. Große Siege mit Side-Pot zählen als klein.
      Tun: 5 bis 20 Chips je nach Höhe, Konfetti erst ab 6 BB. Große Side-Pot-Siege nach eigenem Gewinn einstufen.
      Wo: `src/fun/useFun.js:239-250`
      *Erledigt:* `winChips` (5 Chips bei 1 BB bis 20 ab 15 BB, je Gewinner nach seinem Betrag) und `confettiFor` (ab 6 BB echtem Plus). Der eigene Sieg wird nach dem eigenen Gewinn eingestuft, auch mit Side-Pot und mehreren Gewinnern. Test mit echtem Side-Pot aus dem Rechenkern.
- [x] **P2.8 Spannung vor der letzten Karte.** Mittel, M.
      Tun: beim All-in-Aufdecken Herzschlag alle 700 ms, letzte Karte mit Schlag und leichtem Wackeln wie im Prototyp.
      *Erledigt:* Solange beim Runout auf „Liegt“ gewartet wird, schlägt alle 700 ms ein leises Herz (wer noch Karten hat normal, andere leise bei „nur ich“). Die letzte Karte kommt mit Schlag 0,7, kurzer Vibration und Wackeln 4 px / 200 ms wie `lay()` im Prototyp. Nur bei „Große Momente“ an. Tests für Runout und normales Aufdecken; am echten Handy nicht gehört.

## Paket 3: Bedienung ohne teure Fehler

- [ ] **P3.1 Zittertipp auf „Raise“ setzt sofort. [N]** Kritisch, S.
      Heute: Zwei Tipps im Abstand von 0,11 s schicken den Raise ab.
      Tun: beim Wechsel „Raise“ zu „Raise auf 40“ die 400-ms-Sperre auslösen.
      Wo: `lockKey` in `src/v3/Table.jsx:606`
- [ ] **P3.2 „Wirklich?“ läuft ab. [N, nur Code]** Mittel, S.
      Heute: Die All-in-Rückfrage bleibt beliebig lange scharf. Tun: nach 3 s zurück, Text „All-in 1.000?“.
- [ ] **P3.3 Offenes Menü bei eigenem Zug.** Hoch, S.
      Heute: Das Menü verdeckt, dass ich dran bin. Tun: „Zurück zum Tisch“ wird zu „Du bist dran, 40 zu zahlen“.
- [ ] **P3.4 Gesperrte Knöpfe sehen aktiv aus. [N, nur Code]** Hoch, S.
      Tun: 40 % Deckkraft, ab 400 ms „Wird gesendet“.
      Wo: `src/styles/v3.css:213-219`
- [ ] **P3.5 Pleite und kein Ausweg.** Hoch, S für den Text, M für die Vormerkung **(Server)**.
      Heute: Starten die anderen die nächste Hand, fehlt jeder Hinweis auf Rebuy.
      Tun: „Rebuy am Ende dieser Hand“, später „Rebuy zur nächsten Hand“ als Vormerkung.
- [ ] **P3.6 Großen Call zurücknehmen.** Hoch, M.
      Tun: ab 25 % des eigenen Stacks 1,5 s „Zurücknehmen“, wie beim Fold.
- [ ] **P3.7 Betrag in die Hauptzeile. [N]** Mittel, S.
      Tun: „Du bist dran, 20 zu zahlen“ oder „Check ist gratis“.
- [ ] **P3.8 Schrift auf kleinen Handys.** Hoch, M.
      Heute: Bei 9 Spielern auf 375 × 553 sind Namen 7,7 px groß. Tun: Name mindestens 13 px, Stack 14 px, Marke 12 px.
- [ ] **P3.9 Weniger Tipps pro Hand.** Mittel, M **(Server)**.
      Heute: rund 9 Tipps bei fünf Spielern. Tun: „Stimmt“ zählt auch als „Bereit“.

## Paket 4: Aussehen

- [ ] **P4.1 Banner „Hand #1“ verdeckt Gegner und Blinds. [N]** Hoch, S.
      Heute: 3 s lang, zu zweit genau über dem einzigen Gegner. Tun: eine Zeile, höchstens 44 px, 1,5 s.
      Wo: `src/v3/Table.jsx:44`, `src/styles/v3.css:230-244`
- [ ] **P4.2 Die eigene Chiprolle zeigt den Stack nicht. [N]** Hoch, M.
      Heute: 300 und 3.000 Chips sehen gleich aus, immer 28 Chips. Ein Sieg hinterlässt kein Bild.
      Tun: beim Warten und am Hand-Ende Breite = Stack durch größten Stack. Gewonnene Chips sichtbar anfügen.
      Wo: `src/v3/Table.jsx:34`
- [ ] **P4.3 Warten ist leer. [N, Geschmack]** Hoch, M.
      Tun: Filz mit mehr eigener Farbe (24 statt 15 %), Licht wandert von Sitz zu Sitz und atmet, Pot größer.
- [ ] **P4.4 „Du bist dran“ kurz unlesbar. [N, nur Code]** Mittel, S.
      Heute: Die Schrift wird sofort schwarz, der Filz erst nach 0,35 s hell.
      Tun: Licht in 220 ms vom eigenen Kasten aus aufziehen, Schriftfarbe bei 90 ms wechseln.
- [ ] **P4.5 Große Momente mit Tiefe.** Mittel, M.
      Heute: flache Farbe, Chips liegen über der Zahl. Tun: Filzkorn, dunkler Rand, Zahl über den Chips, ein Drittel der Chips groß und unscharf.
- [ ] **P4.6 Karten, Sieger, Leerzustände.** Mittel, M.
      Heute: „Mia gewinnt den Abend“ ist ein Standbild. Tun: Stapel wächst in 1,2 s, dazu zwei bis drei Titel des Abends.
- [ ] **P4.7 Farben für Rot-Grün-Schwäche.** Mittel, S.
      Gelb und Hellgrün sind in der Pot-Rolle kaum zu trennen. Tun: Lücke und Kartenzeichen je Abschnitt.

## Paket 5: Weg durch den Abend

- [ ] **P5.1 Neulinge fragen.** Hoch, S. „Ich spiele zum ersten Mal“ beim ersten Start; online fragt das heute niemand.
- [ ] **P5.2 Grund zum Wiederkommen.** Hoch, S/M. Nach der Abrechnung „Nächster Abend“ mit fertigem WhatsApp-Text, dazu Höhepunkte.
- [ ] **P5.3 Regeln im Spiel nachlesen und ändern.** Mittel, M **(Server)**. Stand bisher unter „Ideen“ in der Roadmap.
- [ ] **P5.4 „Ein Handy für alle“ im neuen Design.** Mittel, L. Kippt heute beim Start ins alte Design.
- [ ] **P5.5 Texte.** Niedrig, S. „Dein Platz bleibt frei“ und „Dein Platz wird frei“ klingen gleich, meinen das Gegenteil.
- [ ] **P5.6 Link-Vorschau in WhatsApp.** Niedrig, S. Titel, Satz und Bild ergänzen.

---

## Nicht anfassen

- Doppeltipp auf den Filz = Check.
- Hell heißt „du bist dran“, dunkel heißt „warten“, in der eigenen Farbe.
- Der Ablauf des Riesenpots: dunkel, sechs Pulse, Schlag, Hochzählen, Regen, Einsammeln.
- Effekte räumen sofort ab, wenn ich dran bin.
- Name und Farbe einmal, dann sofort ein Tisch.

## Nicht geprüft

Echte Handys (Ton, Vibration, Flüssigkeit, Standby), ein echter Online-Tisch mit mehreren Geräten, Verbindungsabbruch, Side-Pots im Bild und die Tisch-Anzeige.
