# Abgleich Menü: alte Funktion → neuer Platz

Stand 27.12.2026, Branch `roadmap`. Grundlage: `menue/konzept.md`, `docs/design.md` Kap. 2 und 6,
Code in `src/Lobby.jsx`, `src/App.jsx`, `src/v2/Menu.jsx`, `src/Results.jsx`, `src/OnlineGame.jsx`.
Gilt für das neue Menü, seit 27.12.2026 Standard (vorher nur bei `?ui=3`). Das alte Design gibt es nur noch mit `?ui=1`.

„fehlt“ heißt: im neuen Menü gibt es dafür (noch) keinen Platz. Server-Lücken stehen am Ende.

## 2.1 Start

| Funktion heute | Wo heute | Neuer Platz |
|---|---|---|
| Gespeicherte Session erkennen (Hand #, Spieler) | `App.jsx`, Bildschirm „local“ | Spielen → „Ein Handy für alle“ (M5): Hinweiszeile mit Hand und Spielerzahl |
| Alte Session fortsetzen | `App.jsx` „local“ | Spielen → „Ein Handy für alle“ → Hauptknopf „Weiterspielen“ (M5) |
| Neue Session (Einzel-Handy) | `App.jsx` „local“ | Spielen → „Ein Handy für alle“ (Bild 17, M5) |
| Online-Tisch | `Lobby.jsx` Startseite | Spielen → „Tisch aufmachen“ / „Mit Code dazu“ (M2, M4) |
| Automatischer Wiedereinstieg nach Neuladen | `Lobby.jsx` `rejoin()` | unverändert; Spielen zeigt „Zurück an den Tisch“ (Bild 18, M2) |
| „Zurück an deinen Tisch“ nach Einladungslink zu anderem Tisch | `Lobby.jsx` | Mit Code dazu: erst fragen, alter Platz bleibt (M4) |
| Beta-Schalter „Neue Version testen“ | `v2/Menu.jsx` `TryV2Button` | entfällt im neuen Menü, nur noch `?ui=` (Konzept Kap. 4) |
| Tisch-Anzeige verbinden | `Lobby.jsx` „displayCode“ | Mit Code dazu → „Dieses Gerät in die Tischmitte legen“ (M4) |
| Homescreen-Hinweis | `components.jsx` `InstallHint` | fehlt im neuen Menü (Konzept: einmal nach dem ersten beendeten Abend, nur im Browser; keine eigene Roadmap-Aufgabe) |
| „Online-Tisch nicht eingerichtet“ | `Lobby.jsx` ohne Supabase | bleibt als Hinweis, Hauptknopf „Ein Handy für alle“ (M2) |

## 2.2 Setup (Einzel-Handy)

| Funktion heute | Neuer Platz |
|---|---|
| Spielerzeilen 2–9, Name | Ein Handy für alle: Tischansicht, „Dazusetzen“ fragt Name (M5) |
| Zeile entfernen | Tipp auf die Person → vom Tisch nehmen (M5) |
| „+ Spieler“ bis 9 | gestrichelter Platz „Dazusetzen“ (M5) |
| Anfängermodus pro Spieler | beim Dazusetzen „Spielt zum ersten Mal“, später Tipp auf die Person (M5) |
| Start-Chips | fest 1.000 (Konzept Kap. 3, Regeln); andere Startchips: fehlt (Konzept „offen“) |
| Small Blind, Blinds ×2, Getränkerunde, Buy-in € | Regeln (Bild 04, M3/M5) |
| Hinweis „Big Blind = …“ | Regeln, Zeile Small Blind (M3) |
| Runde starten (ab 2 Namen) | Hauptknopf „Spiel starten“; allein: „Dazusetzen“ (M5) |
| Sitzfarbe pro Spieler | Tipp auf die Person bzw. beim Dazusetzen (M5) |
| Lautstärke Ruhig / Laut | Regeln (M3) |

## 2.3 Online-Lobby

| Funktion heute | Neuer Platz |
|---|---|
| Auswahl Erstellen / Beitreten / Zurück | Spielen: Tisch aufmachen, Mit Code dazu (M2) |
| Erstellen: Name | entfällt, Name kommt aus dem ersten Start (M2) |
| Beitreten: Code + Name | Mit Code dazu, eigener Ziffernblock (M4); Name aus dem ersten Start |
| Fehlermeldungen vom Server | Fehlerstreifen über dem Kasten (wie V3) |
| „Moment …“ während Server-Aufruf | Knopf-Ladezustand |
| Code groß + Hinweis | Tischmitte zeigt den Code (Bild 03, M3) |
| Spielerliste live mit Admin und Du | Plätze am Tisch (Bild 03, M3) |
| Regeln einstellen (Admin) | Regelzeile → Regeln (Bild 04, M3) |
| Nicht-Admin: „Warte auf den Host“ | Gastansicht dunkel (Bild 08, M3) |
| Spiel starten (Admin, ab 2) | Hauptknopf; allein „Leute einladen“ (M3) |
| Zurück zum Start (Platz bleibt) | Pfeil oben links am Tisch, Spielen zeigt danach „Zurück an den Tisch“ (M3) |
| Tisch verlassen (zwei Taps) | Gast: unten im Kasten; Admin: unten im Blatt Regeln. Zwei Tipps mit 400-ms-Sperre (M3) |
| Verbinden / fehlgeschlagen / Nochmal | Ladezustand im Tisch (M3) |
| Sitzfarbe wählen | einmal beim ersten Start, änderbar unter Ich. Am Tisch selbst fehlt (du sitzt im Kasten, nicht auf einem Platz) |
| Eigener Buy-in | Chiprolle mit − und + (M3) |
| Lautstärke (Admin) | Regeln (M3) |
| Einladen (QR, WhatsApp, Link) | Einladen (Bild 05, M3) |
| Mit € / ohne Geld | Regeln: „1.000 Chips kosten“ 0 = ohne Geld (M3) |
| Nachzügler ins laufende Spiel mit Buy-in | Mit Code dazu → Platz nehmen mit Buy-in (Bild 07, M4) |

## 2.7 Hand-Ende (Online, V3)

| Funktion heute | Neuer Platz |
|---|---|
| Konfetti | in V3 durch `src/fun/` ersetzt (D2, D4) |
| Spielerverwaltung, Rückgängig | Menü im Spiel: Reiter Tisch (Rückgängig), Tipp auf den Sitz (M6) |
| Getränkerunde | V3-Spielbildschirm, unverändert |
| Hand beendet + Ergebnis | V3-Spielbildschirm, unverändert |
| Rebuy | V3: am Sitz (bleibt), Menü: Blatt der Person (M6) |
| Pause / Fortsetzen | Blatt der Person (M6) |
| Hinweise Blinds steigen, mindestens 2 aktiv | V3-Spielbildschirm, unverändert |
| Bereit / Nächste Hand | V3-Spielbildschirm, unverändert |
| Abend beenden (Admin, zwei Taps) | Menü, Reiter Tisch, zwei Tipps mit 400-ms-Sperre (M6) |

## 2.8 Bilanz und Abrechnung

| Funktion heute | Wo heute | Neuer Platz |
|---|---|---|
| Sieger mit €-Ergebnis und Chips | `Results.jsx` `BalanceView` | Siegerbild in seiner Farbe, ohne Euro (Bild 12, M7) |
| Rangliste mit Platz, verlassen, €, Chips, eingekauft | `BalanceView` | Abrechnung, „Endstand“ (Bild 13, M7) |
| Hinweis Buy-in = Chips | `BalanceView` | Abrechnung, Fußzeile (M7) |
| Überweisungen, Anzahl, „alle quitt“ | `SettleView` | Abrechnung, „Wer zahlt wem“ zum Abhaken (M7) |
| Zurück zur Bilanz | `App.jsx`, `OnlineGame.jsx` | entfällt, alles auf einer Seite (M7) |
| Neues Spiel (lokal) | `App.jsx` | „Koffer zu“ führt zu Spielen (M7) |
| Fertig – zurück zum Start | `OnlineGame.jsx` | „Koffer zu“ (M7) |
| Konfetti bei Laut | `BalanceView` | Siegerbild-Licht in seiner Farbe (M7) |

## 2.9 Spielerverwaltung (online, V3-Menü „Spieler“)

| Funktion heute | Neuer Platz |
|---|---|
| Hinweis Admins und Rechte | Menü, Reiter Stand (Kopfzeile) (M6) |
| Liste mit Raus, Pause, Du, Admin, Stack | Menü, Reiter Stand: Rollen nach Größe (Bild 09, M6) |
| Platz tauschen ↑ / ↓ (Admin) | Blatt der Person: Umsetzen (M6) |
| Anfängermodus (nur sich selbst) | Blatt der Person; dauerhaft unter Ich „Knöpfe erklären“ (M6, N1) |
| Admin-Rolle geben / nehmen | Blatt der Person (M6) |
| Spieler entfernen (Admin) | Blatt der Person, zwei Tipps (M6) |
| Selbst verlassen (zwei Taps) | Menü, Reiter Tisch (M6) |
| Einladen | Menü, Reiter Tisch (M6) |
| Uhr (Admin) | V3-Spielbildschirm bleibt; zusätzlich Reiter Tisch (M6) |
| Startseite, Platz bleibt | Menü, Reiter Tisch (M6) |
| Chips auf dem Handy (V1-Schalter) | gilt nur für V1, im neuen Menü fehlt (V3 zeigt Chips immer) |
| Altes Design | entfällt, nur noch `?ui=1` (Konzept Kap. 4) |
| Lokal: Spieler hinzufügen, entfernen, umsetzen | lokal bleibt der V1-Spielbildschirm (M5), unverändert |

**Abweichung vom Konzept (M6):** Das „Blatt der Person“ öffnet sich per Tipp auf die Zeile im Reiter Stand,
nicht per Tipp auf den Sitz. Grund: Doppeltipp auf den Filz = Check muss immer gehen, ein Sitz als Knopf würde
diesen Doppeltipp schlucken. Rebuy bleibt zusätzlich direkt am Sitz und im Kasten (wie bisher in V3).

## 2.10 Hand-Rangfolge

| Funktion heute | Neuer Platz |
|---|---|
| Zehn Hände mit Karten, Beiwerk blass (`HandsSlide`) | Menü, Reiter Hände (Bild 10, M6) |

## Server-Lücken (Knopf bleibt weg)

- **Rechte geben vor dem Start:** `toggleAdmin` gibt es nur in `game` und nur bei laufendem Spiel. In der Lobby
  gibt es keine Aktion. Vor dem Start bleibt der Knopf weg; zum Start macht der Server Ersteller und nächsten
  Spieler zu Admins (wie heute).
- **Vom Tisch nehmen vor dem Start:** `lobby.leave` kennt nur „sich selbst“. Ein Admin kann vor dem Start niemanden
  entfernen. Knopf bleibt weg.
- **Alte leere Tische aufräumen:** „Tisch aufmachen“ erstellt sofort einen Tisch. Es gibt keine Aufräum-Aktion.
  Offener Serverpunkt, nicht in Etappe 1.
- **Startchips ändern:** im neuen Menü fest 1.000 (Konzept Kap. 3). Der Server würde andere Werte annehmen.

## Widersprüche und was du liefern musst

- `design.md` 2.4/5.2.3 „Tisch verlassen“ in der Lobby mit TwoTapButton vs. Konzept „zweimal tippen, 400 ms Sperre“:
  Es gilt die Roadmap, also zwei Tipps mit Sperre (`src/ui/LockButton.jsx`).
- `design.md` 2.1 Beta-Schalter und „Altes Design“ auf Start und in Einstellungen vs. Konzept Kap. 4 „nur noch `?ui=`“:
  Im neuen Menü gilt das Konzept. Seit 27.12.2026 ist auch der Beta-Knopf im alten Design (`?ui=1`) entfernt.
- `design.md` 2.8 Sieger mit €-Ergebnis vs. Konzept „Siegerbild ohne Euro“: Konzept gilt (Optik), Euro steht in der Abrechnung.
- `design.md` Kap. 6 „Host weitergeben“ vs. heute mehrere Admins: Es gilt der Code (mehrere Admins, `toggleAdmin`).
- `menue/prompts.md` „warte auf mein Okay“: gilt laut Roadmap nicht.
- **Von dir:** Datenschutztext, Impressum und Feedback-Ziel (E-Mail oder WhatsApp). Bis dahin fehlen die Zeilen unter Ich.
