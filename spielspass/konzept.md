# Spielspaß für Version 3

Animationen, Ton, Würfe und Minispiele als Schicht **über** dem fertigen
V3-Tisch (`src/v3/Table.jsx`). V3 selbst bleibt, wie es ist.

- `prototyp.html`: läuft direkt im Browser (Doppelklick). Über „Effekte testen“
  löst man alles einzeln aus. Vorlage für Werte, Zeiten, Töne und Zeichnungen.
- `bilder/`: Bildserien, Zeit läuft von links nach rechts. Schriften in den
  Bildern sind Ersatz, in der App gelten die vorhandenen.
- `prompts.md`: die Schritte für Claude Code.

Nicht übernehmen: die Pokerregeln, die automatischen Mitspieler und die
Anordnung von Tisch, Texten und Knöpfen aus dem Prototyp. Dafür gilt V3.
Bei Widerspruch gilt: `docs/spielregeln.md`, `v3/konzept.md`, diese Datei,
Prototyp.

## 1. Regeln

1. **Effekte halten das Spiel nie auf.** Keine Aktion wartet auf eine Animation
   (der vorhandene Flug von 300 ms in V3 bleibt). Alles Bildschirmfüllende lässt
   sich mit einem Tipp überspringen und verschwindet sofort, wenn ich am Zug bin.
2. **Größe passt zum Anlass.** Kleiner Pot, kleiner Effekt.
3. **Nur echte Gewinne werden gefeiert.** Maßstab ist Gewinn minus eigener
   Einsatz dieser Hand. Nur den eigenen Rest zurück oder ein Split ohne Plus:
   kein Jubel. Keine Beinahe-Gewinne.
4. **Spiele und Belohnungen haben nie mit Chips oder Euro zu tun.** Nichts
   belohnt hohe Einsätze. Nichts davon wird verkauft.
5. **Zufall ist ehrlich** und wird nicht gelenkt.
6. **Ruhig und Laut** (`settings.volume`, stellt der Host): Ruhig zeigt nur
   fliegende Chips, Klopfen und den kleinen Sieg. Alles andere nur bei Laut.
7. `prefers-reduced-motion`: keine Teilchen, kein Wackeln, kein Hochzählen.
8. Familientauglich: kein Trinkzwang, „Was, bestimmt jeder selbst.“

## 2. Technik

- Neuer Ordner `src/fun/`, Styles in `src/styles/fun.css`, Texte unter `fun` in
  `src/text/de.js`. Neue Farben und Schriften braucht es nicht.
- **Ein** Canvas über dem Tisch (`pointer-events: none`) für alle Teilchen. Die
  Schleife läuft nur, solange es Teilchen gibt. Chips je Farbe einmal vorzeichnen.
  Obergrenze rund 250 Teilchen, Pixeldichte höchstens 2.
- Start- und Zielpunkte aus dem echten Layout messen (`getBoundingClientRect`):
  Sitz, Pot-Zahl, eigene Rolle. Die V3-Fläche ist skaliert, also nie feste Werte.
- Was passiert ist, leitet eine reine Funktion aus altem und neuem Spielstand ab,
  mit Tests. Vorhandenes nutzen: `deriveEvents` (`src/table/events.js`),
  `handOutcome` und `uncalled` (`src/v3/handMath.js`).

### Fallen im Online-Spiel (jede testen)

- Derselbe Stand kommt mehrfach (Live-Verbindung plus Nachfragen): jeder Effekt
  genau einmal, Schlüssel aus Hand, Phase und Aktion.
- Nach Neuladen, Wiederverbinden oder aus dem Hintergrund: nichts nachspielen,
  nur den aktuellen Stand zeigen.
- Mehrere Schritte auf einmal: höchstens den letzten Effekt zeigen.
- Undo: keine Effekte rückwärts, kein zweiter Jubel für denselben Pot.
- Am Hand-Ende sind die Einsätze im Spielstand gelöscht, V3 merkt sie sich
  (`memo` in `Table.jsx`). Fehlen sie, nur den kleinen Sieg zeigen.
- Nichts doppelt: `Confetti` am Hand-Ende und `MomentOverlay` für All-in gibt es
  schon. In V3 ersetzen die neuen Effekte beide, V1 und V2 behalten sie.

## 3. Effekte (Schritte 1 und 2)

| Anlass | Was passiert | Dauer |
|---|---|---|
| Call, Bet, Raise | 2–16 Chips in Sitzfarbe fliegen im Bogen vom Sitz zum Pot, die Pot-Zahl hüpft bei jedem Treffer | 0,5–0,8 s |
| Blinds | 2–3 Chips je Spieler | 0,5 s |
| Check | zwei Ringe am Sitz, doppeltes Klopfen. Beim Doppeltipp an der getippten Stelle | 0,5 s |
| Neue Karten | Kartenfelder drehen sich nacheinander um | 0,4 s |
| Kleiner Sieg | Chips fliegen vom Pot zum Gewinner, der Stack zählt hoch | 1,1 s |
| Starker Pot, ab 15 Big Blinds, ich gewinne | Vollfläche in meiner Farbe, Zahl zählt hoch, Chipregen, Chips fließen in meine Rolle | 2,6 s |
| Riesenpot, ab 50 Big Blinds, ich gewinne | 0,5 s dunkel, sechs Lichtpulse, dann „Riesenpot“, Zahl, Chipregen mit Stapel am Boden, Siegeseffekt | 5,7 s |
| Großer Pot, jemand anderes gewinnt | Welle in seiner Farbe über mein dunkles Handy, Chips fliegen zu ihm | 1,9 s |
| All-in | „ALL-IN“ groß in der Farbe des Spielers | 1,4 s |

- Schwellen immer in Big Blinds der aktuellen Hand, nie in festen Chips.
- Beim Riesenpot steht unten „Tippen zum Überspringen“.
- „3 Siege in Folge“ als kleine Zahl am Sitz, ab 2.

### Ton

- Alles mit Web Audio erzeugt, keine Dateien. Rezepte im Prototyp (`snd`).
  Den vorhandenen Audio-Zugang aus `src/device.js` mitbenutzen, `playTurnSound`
  bleibt der Ton für den eigenen Zug.
- Einstellung pro Gerät (localStorage): **nur ich** (Standard), **ganzer Tisch**,
  **aus**. „Nur ich“ spielt nur eigene Aktionen, eigene Siege und den eigenen Zug.
  Sonst klingeln fünf Handys gleichzeitig.
- Die Tisch-Anzeige bekommt dieselbe Einstellung.
- Tiefe Töne brauchen immer einen mittleren Anteil, kleine Lautsprecher geben
  Bass kaum wieder. Vibration ist nur ein Zusatz, iPhones können sie nicht.

## 4. Würfe (Schritt 3)

- Wer nicht am Zug ist, tippt auf einen Sitz: Tomate, Rose oder Konfetti.
- Alle sehen den Wurf von Sitz zu Sitz. Beim Getroffenen landet er groß auf dem
  Bildschirm und rutscht nach 2 s ab.
- **Nie, während der Getroffene am Zug ist.** Dann nur klein am Rand. Beginnt sein
  Zug, verschwinden Klecks und Wurfmenü sofort.
- Höchstens ein Wurf alle 2 s, vom Empfänger geprüft. Pro Gerät abschaltbar.
- Übertragung über Supabase Realtime **Broadcast**, nicht über Datenbank oder
  Spielstand. Ein eigener, für alle gleicher Kanal je Tisch (der vorhandene
  Kanal hat einen Zufallsnamen und eignet sich nicht).
- Öffentliche Kanäle kann jeder mit dem Kanalnamen mitlesen und beschreiben.
  Deshalb nur Art, Absender und Ziel senden, alles prüfen, Unbekanntes verwerfen.
  Vorher prüfen, ob öffentliche Kanäle im Projekt erlaubt sind.

## 5. Minispiele (Schritt 4, braucht den Server)

- Start nur am Hand-Ende über einen Knopf „Spiel“, jeder am Tisch darf. Dazu von
  selbst höchstens alle 12 Hände bei einem Anlass (jemand scheidet aus oder
  Riesenpot). Das Glücksrad startet **nie** von selbst.
- „Bereit“ funktioniert weiter. Niemand wartet länger als 10 s auf eine Person,
  jeder kann „Überspringen“.
- **Würfeln:** Halten schüttelt, Loslassen wirft. Einsatz wechselt: mischen, Snacks
  holen, nächstes Lied, Kompliment. Bei Gleichstand Stechen bis einer übrig ist.
- **Blitz:** Licht geht nach zufälliger Zeit an, wer zuerst tippt, trägt die Krone
  bis zum nächsten Blitz. Unter 100 ms zählt als zu früh. Jedes Handy misst selbst
  ab seinem eigenen Licht, sonst gewinnt das beste WLAN. Mogeln ist damit möglich
  und hier egal.
- **Glücksrad:** Wer holt die Getränke? Fläche nach Chips.
- Würfel und Rad entscheidet der Server, alle Handys zeigen dasselbe. Undo würfelt
  nicht neu.

## 6. Abend-Ende (Schritt 5)

- Vor der Bilanz: Sieger, größter Pot, beste Serie, schnellster Blitz. Ohne Euro.
- Danach öffnet jeder einmal seinen Koffer mit einem neuen Siegeseffekt
  (Konfetti, Sterne, Funken, Karten, Blasen). Gespeichert auf dem Gerät. Gibt es
  nichts Neues mehr, entfällt der Koffer. Die eigene Auswahl wird nie überschrieben.
