# Version 3: „Ein Licht am Tisch“

Neuer Spielbildschirm für den Online-Tisch. Ersetzt Version 2 (`docs/design.md`
Kap. 16), sobald er am echten Tisch getestet ist. Bis dahin läuft er zusätzlich.

- `prototyp.html`: Vorlage für Aussehen, Maße und Verhalten. Die Datei nutzt eine
  fremde Laufzeit (`x-dc`, `sc-for`, `support.js`) und läuft hier nicht. Werte und
  Logik übernehmen, die Laufzeit nicht. Die Pokerregeln darin sind vereinfacht:
  **nicht übernehmen**, es gilt immer `engine.js`.
- `bilder/`: Zielbild je Zustand (390 × 844).
- `felt-grain.png`: Filzstruktur, 256 × 256, gekachelt.

Bei Widerspruch gilt: `docs/spielregeln.md`, dann diese Datei, dann der Prototyp.

## 1. Drei Grundsätze

1. **Licht heißt: Du musst etwas tun.** Jedes Handy hat die Sitzfarbe seines
   Spielers. Es ist dunkel, bis diese Person handeln muss. Es leuchtet nie in der
   Farbe eines anderen.
2. **Blick von deinem Platz.** Die anderen sitzen auf dem Bildschirm dort, wo sie
   am Tisch sitzen. Der nächste im Uhrzeigersinn sitzt links unten.
3. **Schieben statt zählen.** Keine Chipwerte, kein Wechseln. Die Chips sind eine
   Rolle, der Betrag entsteht durch Schieben, Antippen oder −/+.

## 2. Zustände

| Zustand | Licht an bei | Großer Text | Unten |
|---|---|---|---|
| Ich bin am Zug | mir | Du bist dran | Rolle, Schnellwahl, Fold / Call / Raise |
| Anderer am Zug | niemandem sonst | Mia ist dran | nur Rolle |
| Karten aufdecken (Schritt 3) | Dealer | Decke 3 Karten auf | Knopf „Liegt“ |
| Showdown | allen, die noch zustimmen müssen | Wer gewinnt? | „Ich gewinne“, „620 an Mia“ |
| Hand-Ende | allen, die noch nicht bereit sind | Mia gewinnt 620 | Bereit |

Ist ein anderer am Zug, liegt hinter seinem Sitz ein weicher Lichtkreis in seiner
Farbe. Ist man selbst als Nächstes dran: „Danach bist du dran.“

## 3. Aufbau (390 × 844)

- Dunkel: Sitzfarbe 15 % in `#110E0C`, Text `#F3EBDD`. Hell: volle Sitzfarbe,
  Mitte leicht aufgehellt, Text `#17130F`. Filzstruktur darüber.
- Oben links Hand und Blinds, oben rechts Menü (48 px).
- Sitze: Positionen je Spielerzahl aus `SLOTS` im Prototyp. Je Sitz Kreis mit
  Kartenzeichen, Name, Stack, letzte Aktion mit Betrag („Raise 60“), Dealer „D“.
  Bei Gefoldeten nur den Kreis abblenden, den Text nie.
- Mitte: fünf Kartenfelder (gefüllt = liegt offen), Pot-Zahl 80 px, darunter die
  Pot-Rolle in den Farben derer, die gezahlt haben, darunter die letzte Aktion.
- Unten ein dunkler Kasten (`#17130F`) mit Stack, Rolle und Knöpfen.
- Muss ab 360 × 640 ohne Scrollen passen. Der Prototyp zeigt das noch nicht:
  Abstände und Pot-Zahl verkleinern, Knöpfe nicht unter 56 px.

## 4. Setzen

- Drei Knöpfe, immer am selben Platz: Fold, Call bzw. Check, Raise bzw. Bet.
  Der Call-Betrag bleibt auch sichtbar, während ein Raise gewählt ist.
- Raise ohne Betrag antippen wählt das Minimum. Zweiter Tipp schickt ab.
- Rolle: 28 Chips, angehobene Chips im echten Verhältnis zum Stack. Der Griff
  folgt dem Finger relativ. Bloßes Berühren ändert nichts (Schwelle 2 % Breite).
- Schnellwahl: Min, bis zu zwei Pot-Größen, All-in. Vor dem Flop ohne Raise:
  Min, 3 BB, 5 BB, All-in. Nochmal antippen hebt die Wahl auf.
- −/+ in Schritten des **aktuellen Small Blinds**, nicht fest 10. Unter dem
  Minimum fällt die Wahl zurück auf Call.
- Pot-Größen über `engine.potBet`, Formel nicht ändern (Z8).
- All-in immer mit Rückfrage („Wirklich?“), auch wenn der Call All-in ist.
- Fold: Ist Check gratis, erst Rückfrage. Danach 2,2 s „Zurücknehmen“, erst dann
  geht die Aktion an den Server. Ein Doppeltipp auf Fold darf nichts aufheben.
- Knöpfe im unteren Kasten reagieren erst 400 ms, nachdem sie erschienen sind.
  Dasselbe gilt für den zweiten Tipp, sobald ein Knopf auf „Wirklich?“ bzw.
  „Trotzdem?“ umspringt, für „Bereit“ ↔ „Du bist bereit“ und für das
  „Wirklich?“ beim Rebuy für andere am Sitz. Sonst callt ein
  Doppeltipp auf „Bereit“ in der neuen Hand ungewollt (`src/v3/tapLock.js`).
  Der Doppeltipp auf die farbige Fläche (unten) bleibt ohne Sperre.

### Doppeltipp = Check (Pflicht, nicht weglassen)

- Zwei Tipps in 350 ms, höchstens 60 px auseinander, auf der farbigen Fläche.
  Auch über Pot, Karten und nicht antippbaren Sitzen.
- Nicht im dunklen Kasten, nicht auf Knöpfen, nicht im Menü.
- Nur am eigenen Zug, wenn nichts zu zahlen und kein Raise gewählt ist.
- Dann steht „Doppeltipp = Check“ unter „Du bist dran“.
- Einsatz offen: Hinweis „Check geht nicht, 60 zu callen.“ Raise gewählt:
  „Erst den Raise zurücknehmen.“

## 5. Showdown und Hand-Ende

- Gewinner direkt am Sitz antippen. Ein Tipp auf eine andere Person wechselt die
  Auswahl, ein Tipp auf die Gewählte nimmt sie heraus. Split ist ein eigener
  Knopf neben „Ich gewinne“; erst danach sind mehrere wählbar. Split aus lässt
  nur die zuletzt Gewählte stehen. Es bleibt die heutige Logik:
  einer schlägt vor, alle mit Karten bestätigen oder lehnen ab, Admins können
  abkürzen (`spielregeln.md` ON1a, ON1b).
- „teilen“ nur bei echtem Split desselben Pots. Bei mehreren Pots Ergebnis je Pot.
- Wer nur seinen nicht gecallten Rest zurückbekommt, ist kein Gewinner:
  „600 gehen zurück an dich.“
- Rebuy, Getränkerunde, steigende Blinds, Pause und „Abend beenden“ müssen
  erreichbar bleiben, auch wenn der Prototyp sie nicht zeigt.

## 6. Aufmerksamkeit und Bedienbarkeit

- Beim Wechsel auf „Licht an“: Vibration 80 ms und der vorhandene Ton
  (`playTurnSound` in `src/device.js`). Nach 20 s einmal wiederholen.
- Bildschirm am Tisch wach halten (Screen Wake Lock), nach Rückkehr in die App
  neu anfordern. Ohne das funktioniert der erste Grundsatz nicht.
- Griff zusätzlich per Tastatur (`input type=range`), Zugwechsel als `aria-live`.
- `prefers-reduced-motion` beachten. Keine Dauerschleifen.
- Anfängermodus: Beschriftungen aus `src/text/de.js` weiter verwenden.

## 7. Umsetzung in drei Schritten

**Schritt 1, Setzrunden (nur Oberfläche).** Neuer Ordner `src/v3/`, Styles in
`src/styles/v3.css`, Texte unter `v3` in `src/text/de.js`. Einschalten mit `?ui=3`
über `src/v2/flag.js`, Vorschau ohne Server unter `/?preview=v3`. Gleiche Props wie
`Felt.jsx`, eingebunden an derselben Stelle in `OnlineGame.jsx`. Version 1 und 2
bleiben unverändert lauffähig. Der Dealer-Hinweis bleibt vorerst ein Banner.

**Schritt 2, Showdown und Hand-Ende (nur Oberfläche).** Mit den vorhandenen
Server-Aktionen.

**Schritt 3, Regeln und Server (jede Änderung vorher bestätigen lassen).**
1. Neuer Zustand „Dealer deckt auf“ nach jeder Setzrunde, weiter mit „Liegt“.
   Bestätigen dürfen der Dealer, nach 10 s auch alle anderen.
2. All-in vor dem River: erst die restlichen Karten aufdecken, dann Showdown.
3. Nicht gecallten Rest vor dem Showdown zurückgeben (ändert P6 und ON6).
4. Raise sperren, wenn kein Gegner mehr setzen kann (`canRaise`).
5. Sitzfarbe Kreide durch Hellgrün `#A9D13F` ersetzen. Laufende Tische mit
   `seat-chalk` müssen weiter funktionieren.

Stand 27.12.2026: Punkte 1–5 umgesetzt (spielregeln.md M8, P6, ON12/DL1–DL8;
design.md 4.2). Punkte 1 und 2 nur online an neuen Tischen (`settings.dealStep`).
Kreide heißt jetzt Hellgrün, der Token-Name `seat-chalk` bleibt.

Undo muss über jeden dieser neuen Zustände hinweg funktionieren. Alte und neue
Handys müssen am selben Tisch spielen können. Tests in `tests/engine.test.js`.

## 8. Offen

- Zählt „Pot“ den eigenen Call mit (140 oder 260)? Bis zur Entscheidung gilt Z8.
