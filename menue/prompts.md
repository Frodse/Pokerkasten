# Prompts für Claude Code

Vor jedem Schritt `/clear`. Erst weitermachen, wenn der Schritt am Handy gut ist.
Reihenfolge: zuerst Spielspaß-Prompt 0 (`spielspass/prompts.md`), dann hier Menü 0 bis 5, danach Spielspaß 1 bis 5. Sonst ändern zwei Sitzungen dieselben Dateien.

## 0. Vorbereiten

```
Vorbereitung für das neue Menü, noch kein neuer Bildschirm.
1. Committe auf dem Branch v3 die offenen Änderungen in docs/ und lege menue/ und spielspass/ mit ins Projekt (Bilder und Prototyp gehören dazu). Prüfe vorher, dass .env nicht dabei ist.
2. Prüfe, ob Spielspaß-Prompt 0 (400-ms-Sperre und Split in src/v3/Table.jsx) erledigt ist. Wenn nicht: stopp und sag es mir.
3. Erstelle den Branch "menue" von v3.
4. Lies menue/konzept.md, docs/design.md Kap. 2 und 6 und docs/status.md. Gib mir eine Liste in normalem Deutsch: welche Funktion der heutigen Startseite, Lobby und des alten Menüs (src/Lobby.jsx, src/App.jsx, src/v2/Menu.jsx, src/Results.jsx) wohin wandert, und was keinen Platz hat.
5. Nenne mir Widersprüche zwischen konzept.md, design.md und den Prompts, und was ich liefern muss (Datenschutz, Impressum, Feedback-Ziel).
6. Baue die Sperre gegen Doppeltipp aus Spielspaß 0 als gemeinsamen Baustein, falls sie noch in Table.jsx steckt, damit das Menü sie wiederverwendet. Sonst nichts ändern.
npm test und npm run build müssen laufen.
```

## 1. Bausteine und Startseite

```
Lies menue/konzept.md komplett, sieh dir menue/bilder an und nutze menue/prototyp.html als Vorlage für Maße und Aufbau. Arbeite auf dem Branch "menue". Zeig mir zuerst einen kurzen Plan in normalem Deutsch und warte auf mein Okay. Dann nur: gemeinsame Bausteine (Filz mit Licht, Kasten, Knöpfe, Zeile, Blatt, Chiprolle, Koffer, Tabs), Erster Start, Spielen und Ich. Nutze vorhandene V3-Bausteine wieder, statt sie doppelt zu bauen, auch die Schriften aus src/styles/v3.css. Abende und Runde zeigen vorerst "Noch kein Abend". Datenschutz, Impressum und Feedback nur einbauen, wenn ich die Texte geliefert habe, sonst die Zeile weglassen. Alles nur bei ?ui=3, das alte Design bleibt unverändert. Keine Änderung an supabase/ oder engine.js. Ich will alles ohne Server unter /?preview=menue sehen (Schalter in src/main.jsx neben v2 und v3). npm test und npm run build müssen laufen.
```

## 2. Tisch vor dem Start, Einladen, Code

```
Lies menue/konzept.md Kapitel 3, 4 und 7. Setze um: Tisch vor dem Start (Host, Gast, Ein Handy für alle), Regeln, Einladen, Mit Code dazu, Platz nehmen, Tisch-Anzeige verbinden. Nutze die vorhandenen Server-Aktionen aus src/Lobby.jsx, nichts am Server ändern. Behalte: Wiedereinstieg, Einladungslink ?code=, Nachzügler in ein laufendes Spiel, Buy-in-Pause beim Tippen, Farbe vergeben. Ein Handy für alle: nur der Tisch vor dem Start ist neu, danach geht es in den bisherigen lokalen Spielbildschirm. Tisch aufmachen: zweimal tippen erstellt nur einen Tisch. Alte leere Tische nicht aufräumen, sondern als offenen Serverpunkt in docs/status.md notieren. Prüfe alle Zustände aus menue/bilder 03 bis 08, 17, 20 und 21 bei 390x844 und 360x640. Sag mir, welche Funktion der alten Lobby keinen Platz gefunden hat.
```

## 3. Menü im Spiel und Abend-Ende

```
Lies menue/konzept.md Kapitel 3. Ersetze in V3 die alten Menü-Seiten durch das Blatt mit Stand, Hände und Tisch, danach Sieger und Abrechnung für online und lokal. Lokal kommen nur Sieger und Abrechnung neu, das Menü im Spiel gibt es nur online in V3. Der Spielbildschirm selbst bleibt unverändert, Doppeltipp auf den Filz = Check auch. Rechte wie in docs/design.md Kapitel 6. Endgültige Knöpfe brauchen zwei Tipps mit 400 ms Sperre, nutze dafür den Baustein aus Prompt 0. Beträge kommen weiter aus engine.balance und engine.settle. Keine Euro auf dem Siegerbild.
```

## 4. Abende, auf dem Handy gespeichert

```
Lies menue/konzept.md Kapitel 5, Stufe A. Speichere am Abend-Ende eine Zusammenfassung auf dem Handy, lokal und online, genau einmal pro Abend, auch nach Neuladen. Baue Abende und Runde (ohne Einladen) mit echten Daten. Schreib Tests für: Summe aller Ergebnisse ist 0, Rebuys, Spieler geht früher, ohne Geld, doppeltes Speichern. "Meine Daten löschen" entfernt alles davon. Keine Serveränderung.
```

## 5. Umschalten auf Standard

```
Lies docs/status.md und menue/konzept.md. Mach eine ehrliche Liste, was in V3 und im neuen Menü gegenüber V1 noch fehlt. Das lokale Spiel bleibt bis auf Weiteres V1, das gehört auf die Liste. Warte auf mein Okay. Danach wird V3 der Standard, ?ui=1 bleibt als Notausgang. Aktualisiere docs/design.md und docs/status.md. Nicht pushen, ich teste vorher mit zwei Handys.
```

## 6. App Store vorbereiten (nur Plan)

```
Lies menue/konzept.md Kapitel 6. Lies die aktuellen Apple-Regeln auf developer.apple.com selbst nach. Schreib mir nur einen Plan: wie wir die App als iPhone-App verpacken (zum Beispiel Capacitor), welche Handy-Funktionen dazukommen, was es kostet, was ich selbst erledigen muss (Entwicklerkonto, Datenschutztext, Impressum, Altersfreigabe) und was ein Jurist zum Euro-Teil prüfen sollte. Noch nichts bauen.
```

## Wenn etwas nicht passt

```
Mach einen Screenshot von unserem Bildschirm bei 390x844, vergleiche ihn mit menue/bilder/03-lobby.png und nenne mir die Unterschiede, bevor du etwas änderst.
```
