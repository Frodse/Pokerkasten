# Die App um den Tisch

Gilt für alles außer dem Spielbildschirm V3 (`v3/konzept.md`) und den Animationen (`spielspass/konzept.md`).
Vorlage: `menue/prototyp.html` (im Browser öffnen, `?scene=lobby` springt zu einem Zustand) und `menue/bilder/`.
Bei Widerspruch zu `docs/design.md` Kap. 2 bis 15 gilt für die Optik dieses Dokument, für die Funktionen und Rechte weiter design.md.

## 1. Drei Regeln

1. **Filz oben, Kasten unten.** Oben auf dem Filz steht, was ist. Unten im dunklen Kasten steht, was du tun kannst. Jeder Bildschirm hat genau diese zwei Teile.
2. **Licht heißt: Du bist am Zug.** Hell in der eigenen Sitzfarbe, wenn die App auf dich wartet (Start, Code, eigener Tisch vor dem Start, Ich). Dunkel, wenn du wartest oder nachliest (Gast in der Lobby, Abende, Runde, Abrechnung). Beim Sieger leuchten alle Handys in seiner Farbe.
3. **Chips sind die Zahlen.** Buy-in, Stand, Abende und Siege werden als Chiprolle oder Stapel gezeigt, nie als normales Balkendiagramm.

Pro Bildschirm genau ein heller Hauptknopf (Kreide). Keine ausgegrauten Hauptknöpfe: Was noch nicht geht, wird durch das ersetzt, was gerade geht. Beispiel: allein am Tisch heißt der Hauptknopf „Leute einladen“, nicht ein grauer „Spiel starten“.

## 2. Werte

| Was | Wert |
|---|---|
| Filz dunkel | Sitzfarbe 15 % in `#110E0C`, Korn `felt-grain.png` 256 px |
| Filz hell | Verlauf Sitzfarbe 80 % mit Weiß zur Sitzfarbe, Text `#17130F` |
| Kasten | `#17130F`, oben 26 px rund, Innenabstand 16 px |
| Hauptknopf | `#F3EBDD`, 68 px hoch, 20 px rund, Schrift 20 px fett |
| Nebenknopf | Rand 2 px `#6E6255`, 60 bis 68 px hoch |
| Quadratknopf (− +) | 52 px, `#2E2620`, 16 px rund |
| Zeile | mindestens 56 px, Linie `#3A322B` |
| Text zweiter Rang | `#CFC3B2`, inaktive Tabs `#A89A88`, Löschen `#FF8A8E` |
| Schrift | Bricolage Grotesque 800 für Überschriften und Zahlen, Instrument Sans 500 bis 700 für den Rest, nichts unter 13 px |

Keine Labels in gesperrten Großbuchstaben, keine Karten in Karten, keine Emojis.

## 3. Aufbau

Vier Tabs unten: **Spielen, Abende, Runde, Ich**. Am Tisch, beim Code und bei der frischen Abrechnung gibt es keine Tabs.

### Erster Start (Bild 01)
Name und Farbe, einmal. Beides gilt danach an jedem Tisch. Wer über einen Einladungslink kommt, sieht denselben Bildschirm und sitzt danach direkt am Tisch.

### Spielen (02, 18)
Der Koffer ist das Startbild. „Tisch aufmachen“ (oder Tipp auf den Koffer) öffnet ihn und erstellt sofort den Tisch, ohne Formular. Daneben „Mit Code dazu“ und „Ein Handy für alle“. Läuft noch ein Tisch, heißt der Hauptknopf „Zurück an den Tisch“.
Beta-Schalter, Tisch-Anzeige und Homescreen-Hinweis verschwinden von hier. Der Homescreen-Hinweis erscheint nur im Browser, einmal, nach dem ersten beendeten Abend.

### Tisch vor dem Start (03, 08, 17, 21)
Dieselbe Tischansicht wie im Spiel: du unten, die anderen auf ihren Plätzen, in der Mitte der Code, wo später der Pot steht. Ein gestrichelter Platz lädt ein. Tipp auf eine Person: Rechte geben, vom Tisch nehmen (zweimal tippen).
Unten: eigener Buy-in als Chiprolle mit − und +, Regelzeile (öffnet Regeln), Einladen, Spiel starten.
Gäste sehen dasselbe ohne Regeln und Start, dunkel. „Ein Handy für alle“ nutzt denselben Bildschirm ohne Code, „Dazusetzen“ fragt Name und „Spielt zum ersten Mal“.

### Regeln (04)
Zuerst das Tempo: Gemütlich 12, Normal 8, Flott 5 Hände bis zur Verdopplung der Blinds. Darunter die Einzelwerte mit − und +. „1.000 Chips kosten“ bei 0 heißt ohne Geld.
Startchips stehen fest auf 1.000. Wer andere Startchips braucht, bekommt sie später als sechste Zeile (offen).

### Einladen (05)
QR-Code, großer Code, WhatsApp, Link kopieren.

### Mit Code dazu (06, 07)
Vier leere Karten, jede Ziffer deckt eine auf. Eigener Ziffernblock. Nach der vierten Ziffer wird automatisch gesucht. Erst dann: wer sitzt dort, was kostet es, Platz nehmen. Ist deine Farbe vergeben, bekommst du die nächste freie und einen Satz dazu.
„Dieses Gerät in die Tischmitte legen“ schaltet auf die Tisch-Anzeige um.

### Menü im Spiel (09 bis 11)
Ein Blatt mit drei Reitern. **Stand:** Rollen nach Größe. **Hände:** alle zehn mit Karten, unwichtige Karten blass. **Tisch:** einladen, Rückgängig (Admins), Ton, Pause, Startseite, Abend beenden bzw. Tisch verlassen (zweimal tippen, 400 ms Sperre gegen Doppeltipp).

### Abend-Ende (12, 13)
1. Siegerbildschirm in der Farbe der Person, ohne Euro. „Teilen“ erzeugt genau dieses Bild.
2. Abrechnung: zuerst deine eigene Zahl, dann wer wem zahlt (zum Abhaken), dann der Endstand. „Koffer zu“ beendet.
Die App überweist nichts und verlinkt keinen Zahlungsdienst.

### Abende (14, 19)
Jeder Stapel ist dein Endstand an einem Abend, die Linie dein Buy-in. Tipp auf einen Stapel zeigt diesen Abend. Darunter offene Zahlungen, dann alle Abende. „Euro anzeigen“ aus: überall Chips statt Euro.
Bei Rebuys zählt der Stapel im Verhältnis zum gesamten Buy-in der Person.

### Runde (15)
Feste Gruppe mit gewonnenen Abenden, üblichen Regeln und „Mit der Runde spielen“.

### Ich (16)
Name, Farbe, Ton, Vibration (auf dem iPhone nur in der Store-App, im Browser ausblenden), Euro anzeigen, Knöpfe erklären, Feedback, Datenschutz, Impressum, Daten löschen.

### Keine Verbindung (20)
Heller Streifen ganz oben, der Bildschirm bleibt bedienbar, wo es ohne Netz geht.

## 4. Was heute woanders liegt

| Heute | Neu |
|---|---|
| Name und Farbe bei jedem Erstellen und Beitreten | einmal beim ersten Start, änderbar unter Ich |
| Als Tisch-Anzeige verbinden | bei „Mit Code dazu“ |
| Neue Version testen, Altes Design | nur noch `?ui=` |
| Slides Spieler und Rangliste | Menü, Reiter Stand und Tisch |
| Spieler umsetzen, Rebuy, Uhr | bleiben im V3-Spielbildschirm bzw. im Blatt der Person (Tipp auf den Sitz) |
| Anfänger-Schalter in jeder Zeile | beim Dazusetzen bzw. unter Ich |

## 5. Daten

**Stufe A, ohne Server:** Name, Farbe und Einstellungen in `localStorage`. Am Abend-Ende speichert jedes Handy eine Zusammenfassung: Datum, Regeln, Personen mit Name, Farbe, Endstand, Buy-in, eigener Platz. Damit funktioniert „Abende“ sofort und ohne Login. Nachteil: neues Handy oder gelöschte Browserdaten, Verlauf weg.
**Stufe B, mit Server:** anonyme Anmeldung bei Supabase, Abende und Runden in der Datenbank. Erst damit funktionieren „Jemanden in die Runde holen“ und gemeinsames Abhaken von Zahlungen. Bis dahin zeigt „Runde“ nur die Leute, mit denen du am häufigsten spielst, ohne Einladen.

## 6. App Store

Stand der Apple-Regeln: 27.12.2026, vor dem Einreichen neu prüfen.
- 4.2: Eine nur eingepackte Website reicht nicht. Die Store-App braucht echte Handy-Funktionen, zum Beispiel Vibration, Mitteilung „Du bist dran“, Teilen-Menü, Start ohne Netz.
- 5.1.1: Datenschutzerklärung im Store und leicht erreichbar in der App. Nutzung ohne Login, wo kein Konto nötig ist. Gibt es Konten, muss man sie in der App löschen können.
- 5.3: Echtgeldspiel braucht Lizenzen. Die App rechnet nur ab und bewegt kein Geld. Ob das für Apple und nach deutschem Recht reicht, muss jemand mit Fachwissen prüfen. Vorsichtige Variante: in der Store-App startet jeder Tisch „ohne Geld“.
- Alterseinstufung: „Häufiges simuliertes Glücksspiel“ führt zu 18+. Damit rechnen.
- 1.4.3: Kein Anreiz zu übermäßigem Alkohol. „Getränkerunde“ neutral lassen.
- Store-Bilder: 1320 × 2868 px, fünf Entwürfe liegen auf der Design-Fläche, Seite „App Store“. Bewusst ohne Euro. Vor dem Einreichen durch Bilder der echten App ersetzen.

## 7. Fallen

- „Tisch aufmachen“ erstellt sofort einen Tisch in der Datenbank. Alte leere Tische müssen aufgeräumt werden, und zweimal tippen darf nicht zwei erstellen.
- Ein Einladungslink auf einem Handy, das noch an einem anderen Tisch sitzt: erst fragen, Platz nicht verlieren.
- Der Ziffernblock muss auch Einfügen aus der Zwischenablage und eine echte Tastatur annehmen.
- Namen mit 14 Zeichen und neun Personen bei 360 × 640 passen (Bild 21). Dort entfallen die Chipzahlen unter den Namen.
- iPhone: Abstand für Uhrzeit oben und Strich unten (`env(safe-area-inset-*)`), im Prototyp nicht enthalten.
- Bei „Weniger Bewegung“ geht der Koffer ohne Animation auf.
