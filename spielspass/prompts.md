# Prompts für Claude Code

Vor jedem Schritt `/clear`. Erst weitermachen, wenn der Schritt am Handy gut ist.

## 0. V3 absichern (vor den Animationen)

```
In src/v3/Table.jsx: 1. Neu erscheinende Knöpfe im unteren Kasten reagieren erst nach 400 ms, auch der zweite Tipp bei „Wirklich?“. Sonst callt ein Doppeltipp auf „Bereit“ ungewollt. Der Doppeltipp auf die farbige Fläche = Check bleibt unverändert und ohne Sperre. 2. Im Showdown wechselt ein Tipp auf eine andere Person die Auswahl. Split ist ein eigener Knopf, erst danach sind mehrere wählbar. Ändere sonst nichts. Schreib Tests, soweit möglich, und trage beides in v3/konzept.md ein. npm test und npm run build müssen laufen.
```

## 1. Fliegende Chips, Klopfen, Ton

```
Lies spielspass/konzept.md komplett, sieh dir spielspass/bilder an und lies spielspass/prototyp.html als Vorlage. Sichere den Stand mit einem Commit und arbeite auf einem neuen Branch "spielspass". Setze nur um: Kapitel 2 und aus Kapitel 3 Einsätze, Blinds, Check, neue Karten, kleiner Sieg und Ton. Keine Änderung an engine.js oder supabase/. Die Fallen im Online-Spiel bekommen Tests. Zeig mir zuerst einen kurzen Plan in normalem Deutsch. Am Ende laufen npm test und npm run build, und ich kann alles unter /?preview=v3 sehen.
```

## 2. Große Momente

```
Lies spielspass/konzept.md. Setze die restlichen Effekte aus Kapitel 3 um: starker Pot, Riesenpot, großer Pot für andere, All-in, Serie. Nur bei „Laut“. Vergleiche mit den Bildserien 3 bis 6. In der Vorschau /?preview=v3 brauche ich Testknöpfe für jeden Effekt, nur beim Entwickeln. Prüfe danach mit gedrosselter CPU, ob es flüssig bleibt, und sag mir ehrlich, was ruckelt.
```

## 3. Würfe

```
Lies spielspass/konzept.md Kapitel 4 und setze es um. Prüfe zuerst in der Supabase-Doku, wie Broadcast mit unserem Projekt funktioniert, und sag mir, welche Einstellung ich im Dashboard prüfen muss. Keine Änderung an Datenbank oder Edge Functions. Teste mit drei Fenstern am selben Tisch.
```

## 4. Minispiele (ändert den Server)

```
Lies spielspass/konzept.md Kapitel 5. Plane zuerst nur: Wo steht das laufende Spiel, wer darf was, was passiert bei Undo, Verbindungsabbruch und alten App-Versionen am selben Tisch? Warte auf mein Okay. Danach baue zuerst Würfeln komplett, dann Blitz, dann Glücksrad. Lade nichts selbst auf Supabase hoch, sondern gib mir den Befehl.
```

## 5. Abend-Ende

```
Lies spielspass/konzept.md Kapitel 6 und setze es um. Bilanz und Abrechnung bleiben unverändert und kommen danach. Keine Euro-Beträge in den Auszeichnungen. Sag mir vorher, welche Werte im Spielstand fehlen.
```

## Wenn etwas nicht stimmt

```
Vergleiche unseren Effekt mit spielspass/bilder/4-riesenpot.png und dem Code im Prototyp. Nenne mir die Unterschiede, bevor du etwas änderst.
```
