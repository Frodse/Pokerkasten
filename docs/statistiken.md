# Statistiken: Findings und Konzept

Stand: 27.12.2026. **Status: Ergänzung, noch nicht begonnen.** Vorrang haben Visuals, Effekte und Menü.
Alles hier ist ein Vorschlag, noch nichts davon ist entschieden.
Der Code-Stand stammt aus den Projektdateien vom 20.10.2026. Vor dem Bauen mit dem aktuellen Code abgleichen.

## 1. Beim aktuellen Umbau schon mitdenken

- **Menü:** Im Tab „Abende“ Platz für „Deine Werte“ lassen, am Abend-Ende Platz für einen Titel pro Person.
- **Minispiele:** Jedes Spiel gibt am Ende ein einheitliches Ergebnis zurück (Spiel, Beteiligte, Werte, Gewinner oder Verlierer). Dann lässt sich das Tracking später an einer Stelle anschließen.
- **Vergangene Abende** lassen sich nicht nachträglich auswerten. Die Statistik beginnt erst mit dem Mitschreiben.

## 2. Referenz: Offsuit

Quellen: Store-Seiten und Reviews, die App selbst wurde nicht getestet.

- Elf Kennzahlen seit Version 2.7.0 (September 2025). Namentlich bekannt: VPIP, PFR, ATS, 3-Bet. Dazu Spielstile im Profil, Filter nach Spielmodus, Teilen mit Freunden.
- Laut Review während der Hand: Gewinnchance und mögliche Hände.
- Nicht belegt: eine Bewertung jedes einzelnen Zugs. Google Play wirbt mit Hand-Analyse, erklärt sie aber nicht.
- Links: https://apps.apple.com/app/id6446099491 und https://play.google.com/store/apps/details?id=com.offsuit.offline

## 3. Poker-Werte ohne Karten

| Wert | Text in der App | Berechnung |
|---|---|---|
| VPIP | „Spielt 42 % der Hände“ | Hände mit freiwilligem Call oder Raise vor dem Flop / gespielte Hände. Blinds und Check im Big Blind zählen nicht. |
| PFR | „Macht Druck“ | Hände mit Raise vor dem Flop / gespielte Hände |
| Aggression | „Angreifer oder Mitgeher“ | (Bets + Raises) / Calls, nach dem Flop. Ohne Calls keine Zahl zeigen. |
| Showdown erreicht | „Will's sehen“ | Showdowns / Hände, in denen die Person den Flop gesehen hat |
| Showdown gewonnen | „Hat's gehabt“ | gewonnene Showdowns / erreichte Showdowns |
| Ohne Showdown gewonnen | „Alle verjagt“ | Pötte, bei denen alle anderen gefoldet haben |
| 3-Bet (Profi) | – | zweites Raise vor dem Flop / Gelegenheiten dazu |
| ATS (Profi) | – | erstes Raise aus Cutoff, Button oder Small Blind, wenn vorher alle gefoldet haben / Gelegenheiten dazu |

Ein All-In unter oder gleich dem offenen Einsatz zählt als Call (spielregeln.md AK4).

**Geht nicht ohne Karten:** Gewinnchance, Bewertung von Folds und Calls, Glück oder Pech, Starthände.

**Zwei freiwillige Tipps ersetzen einen Teil davon:**
- Nach dem Showdown: „Womit gewonnen?“ (Paar, Flush …)
- Nach einem Sieg ohne Showdown: „War's ein Bluff?“ Die Antwort bleibt bis zum Abend-Ende geheim.

## 4. Spaß-Statistiken

- **Würfeln:** Pechvogel, meiste Pasche, Stechen verloren
- **Blitz:** Bestzeit, Frühstarter, längste Zeit mit Krone. Die Zeit auf dem Handy messen, nicht über den Server.
- **Glücksrad:** Runden geholt. Keine Getränke pro Person zählen (App-Store-Regel 1.4.3, kein Anreiz zu übermäßigem Alkohol).
- **Werfen:** meistbeworfen, Erzfeinde („Tom → Mia: 14 Tomaten“)
- **Poker:** größter Pot, beste Serie, Lieblingsgegner, Comeback des Abends, All-in-König, längste Bedenkzeit

Der Spielspaß-Prototyp zählt bereits größten Pot, beste Serie, schnellsten Blitz und Tomaten, aber nur für den laufenden Abend.

**Titel am Abend-Ende:** einer pro Person, immer mit Beweiszahl, z. B. „Der Staubsauger: 61 % der Hände gespielt“. Ohne Euro-Beträge.

## 5. Regeln für die Anzeige

- Während des Spiels nur eigene Werte, die der anderen erst am Abend-Ende. Sonst wird daraus ein Analyse-Werkzeug gegen Freunde.
- Spielstile im Vergleich zum eigenen Tisch, nicht mit Profi-Grenzen.
- Unter etwa 30 Händen kein Spielstil, nur „noch zu früh“ (Schätzwert).
- 3-Bet und ATS erst nach mehreren Abenden zeigen.

## 6. Technik

Stand 20.10.: Die Tabelle `actions` wird nicht beschrieben, `sessions.history` reicht nur 20 Schritte zurück.

- **Pro Hand speichern:** Handnummer, Blinds, Beteiligte mit Position und Stack, alle Züge (Person, Phase, Art, Betrag, Zeitpunkt), Pots und Gewinner, Showdown ja/nein.
- **Undo:** Das Protokoll der laufenden Hand gehört in den Spielstand, dann nimmt Undo es automatisch mit zurück. Undo über das Hand-Ende hinaus muss auch die gespeicherte Hand löschen oder ersetzen.
- **Bluff-Antworten** nicht in `sessions.state` legen: Das können alle Handys lesen. Sie brauchen eine geschützte Tabelle wie `player_secrets`.
- **Auswertung** als reine Funktionen mit Tests, getrennt vom Rechenkern.
- **Datenschutz:** Die Spielprofile gehören in die Datenschutzerklärung und müssen unter „Ich“ löschbar sein.

## 7. Reihenfolge

1. Hände und Minispiel-Ergebnisse mitschreiben, noch ohne Anzeige
2. Abend-Ende: Titel und eigene Werte, ohne Login
3. Über mehrere Abende: zuerst auf dem eigenen Handy, später über die anonyme Anmeldung

## 8. Offen

- Werte der anderen wirklich erst am Abend-Ende?
- „Womit gewonnen?“ und „War's ein Bluff?“ einbauen oder zu viel Tippen?
- Gilt das Mitschreiben auch für „Ein Handy für alle“?
