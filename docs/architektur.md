# Pokerkasten Multiplayer — Architektur

## Ziel
Dezentraler Multiplayer: Jeder Spieler am eigenen Handy. Ein Server
hält den Spielzustand, alle Geräte zeigen ihn an und senden Aktionen.

## Grundprinzip
Der Server ist die einzige Wahrheit. Clients rechnen nichts selbst aus,
sie senden Aktionen und zeigen an, was zurückkommt.
Grund: sonst laufen Stacks und Pot auseinander, sobald jemand
Verbindung verliert oder zwei Leute gleichzeitig tippen.

## Datenmodell

Angelegt am 16.10.2026, maßgeblich sind die Dateien in
`supabase/migrations/` (in Reihenfolge des Datums ausgeführt).

```
sessions
  id, code (4-stellig), status, created_at
  state (jsonb) — { settings, game, clock, vote, note, deal, rebuyNext }
                  settings: Regeln des Admins (Kurs, mit/ohne Geld, Blinds,
                            Getränkerunde, volume "quiet"/"loud")
                  game: Spielzustand des Rechenkerns, jeder Spieler trägt
                        uid = players.id (fehlt noch in der Lobby) und
                        color; moment = letzter Moment (All-In, Raus,
                        Sieg) für die Anzeige im Modus „Laut“;
                        nur Anzeige (seit 20.10.2026): lastAction =
                        letzte Aktion der Hand {id, kind, to, allIn},
                        je Spieler last = eigene Aktion dieser Setzrunde
                        {kind, to} und won = Gewinn dieser Hand
                  clock: vom Admin gestartete Uhr { uid, handNum, until }
                  vote: Abstimmung „Gewinner bestätigen“ oder „Bereit“
                  note: z. B. wer einen Vorschlag abgelehnt hat
                  rebuyNext: vorgemerkte Rebuys [{uid, chips}], gebucht am
                        Ende der laufenden Hand (UX P3.5)
                  settings.blindAnchor: Blinds im Spiel geändert
                        {hand, sb, before} (spielregeln.md B1b, UX P5.3)
  current_player_id
  version — steigt bei jeder Änderung; geschrieben wird nur, wenn sich
            seit dem Lesen nichts geändert hat (gleichzeitiges Tippen)
  history (jsonb) — Undo-Verlauf, höchstens 20 Spielstände

players
  id, session_id, name, chips, seat, is_host (= Admin, mehrere möglich),
  last_seen, buy_in (in der Lobby gewählt: € bzw. Chips ohne Geld),
  color (Sitzfarbe wie "seat-red", pro Tisch nur einmal, reine Anzeige)

actions
  id, session_id, player_id, type, amount, created_at
  (geplant als Log aller Aktionen; wird derzeit nicht beschrieben –
  Undo läuft über sessions.history)

player_secrets
  player_id, token_hash — für Handys unsichtbar, nur Edge Functions
```

Chips sind ganze Zahlen (beantwortet Z9 teilweise: keine Nachkommazahlen).
Wer den 4-stelligen Code kennt, kann einen Tisch ansehen, aber nichts tun.

## Wo die Logik läuft
Supabase Edge Functions (JavaScript). Handys lesen die Tabellen direkt
und bekommen Änderungen per Realtime. Schreiben dürfen sie nichts
(Row Level Security), jede Aktion geht an eine Edge Function.
- `lobby`: Tisch erstellen, beitreten (auch ins laufende Spiel),
  zurückkommen, verlassen (nur Lobby), Regeln, eigenen Buy-in und eigene
  Sitzfarbe setzen (Farbe pro Tisch eindeutig, Datenbank-Index)
- `game`: Start, Züge, Showdown, nächste Hand, Undo, Pause, Rebuy,
  Verlassen, Reihenfolge, Admins, Uhr, Abend beenden
- `_shared/`: Rechenkern (`engine.js`, auch von der App benutzt),
  Sitzfarben (`seats.js`),
  Einstellungen und Buy-in-Umrechnung (`settings.js`), Token-Prüfung
  und Schreiben mit Versionsschutz (`server.js`)

## Wer darf was
Ziel: Die Admins sollen den Spielfluss nicht aufhalten (Entscheidung 16.10.2026).
- Jeder am Tisch: eigener Zug (nur wenn am Zug), Gewinner im Showdown
  vorschlagen (alle mit Karten bestätigen), „Bereit“ für die nächste Hand
  (startet, wenn alle aktiven bereit sind), sich selbst pausieren, eigener Rebuy
  (Betrag frei), eigener Buy-in und eigene Sitzfarbe in der Lobby, Anfängermodus,
  Tisch verlassen, als Ausgeschiedener während der Hand Rebuy vormerken
  (`rebuyNext`). „Stimmt“ beim letzten Pot zählt als „Bereit“ (außer für den,
  der vorgeschlagen hat; wären damit alle bereit, zählt es für keinen)
- Admins zusätzlich: Regeln einstellen (inkl. Lautstärke) und Spiel starten,
  am Hand-Ende Blinds, Tempo und Getränkerunde ändern (`rules`, ab der
  nächsten Hand, Kurs fest), Undo
  (20 Schritte), Abend beenden, andere pausieren/entfernen,
  Reihenfolge ändern, Admins ernennen/abwählen, Uhr starten/stoppen,
  Pot ohne Abstimmung vergeben, nächste Hand ohne alle starten
- Mehrere Admins: zum Start automatisch zwei, mindestens einer bleibt.
  Pausiert der letzte aktive Admin oder verlässt er den Tisch, wird der
  nächste aktive Spieler zusätzlich Admin.
- Tippen zwei gleichzeitig denselben Knopf (Pot vergeben, nächste Hand),
  zählt nur der erste – der Server vergleicht Hand-Nummer und Pot.
- Pots, um die nur noch einer spielt (nicht gecallte Chips), gehen ohne
  Tippen an ihn zurück. Der Ergebnistext nennt den Gewinner des letzten
  umkämpften Pots.
- Uhr: Läuft sie ab, melden das alle Handys; der Server prüft die Zeit
  selbst und führt Check (wenn gratis) bzw. Fold genau einmal aus.
- Server prüft alles. Client-Buttons ausblenden reicht nicht.

## Regelentscheidungen für den Umbau
Beziehen sich auf die Z-Punkte in docs/spielregeln.md. Alle fünf
weichen bewusst vom aktuellen Artefakt-Verhalten ab.
Umgesetzt am 16.10.2026 in `supabase/functions/_shared/engine.js`,
gültig für Einzel-Handy und Online-Tisch.

**Z1 — kurzes All-In-Raise (ÄNDERUNG gegenüber Artefakt)**
Ein Raise, dessen Zuwachs unter dem Mindest-Zuwachs liegt (nur per
All-In möglich), öffnet die Setzrunde NICHT neu. Spieler, die bereits
gehandelt und den vorherigen offenen Einsatz erreicht haben, dürfen
nur noch callen oder folden, nicht erneut erhöhen.
Der offene Einsatz steigt trotzdem auf das All-In-Ziel, der
Mindest-Zuwachs bleibt unverändert.
Betrifft AK3 und M6. Standard-Pokerregel.

**Z2 — Restchips bei Split**
Der erste Gewinner links vom Dealer bekommt den ersten Restchip,
dann im Uhrzeigersinn. Ersetzt die Antippreihenfolge aus SD3, die
es im Multiplayer nicht gibt. Deterministisch und serverseitig
reproduzierbar.

**Z3 — niemand am Zug beim Handstart**
Findet der Suchlauf nach dem Posten der Blinds keinen handlungsfähigen
Spieler, geht es direkt in den Showdown (Runout), statt in `play`.
Gleiche Behandlung wie E3.

**Z4 — Pot ohne Berechtigte**
Entsteht durch Entfernen des Spielers mit dem höchsten Einsatz ein Pot
ohne Berechtigte, wird sein Betrag dem letzten Pot zugeschlagen, der
Berechtigte hat. Keine Rückerstattung — der Spieler ist weg, das Geld
ist im Spiel.

**Z5 — Pause mitten in der Hand**
Pause wirkt erst ab der nächsten Hand. Der Knopf zeigt während einer
laufenden Hand "pausiert ab nächster Hand". Zusätzlich bekommt der
Suchlauf eine Abbruchbedingung (einmal rum, dann kein Treffer) —
im Server darf keine Schleife unbegrenzt laufen.

## Serverseitige Validierung (AK5)
Der Rechenkern des Artefakts prüft NICHT, ob eine Aktion erlaubt ist.
Das macht allein die Oberfläche. Im Multiplayer muss der Server jede
Bedingung aus Kapitel 3.1 der spielregeln.md selbst prüfen:
ist der Spieler am Zug, ist die Aktion in dieser Situation zulässig,
erreicht ein Raise das Mindest-Ziel, deckt der Stack den Betrag.
Ein Client-Bug erzeugt sonst denselben Schaden wie ein Angriff.
Umgesetzt: `validateAction` im Rechenkern, aufgerufen von der Edge
Function `game` vor jedem Zug (16.10.2026).

## Offene Entscheidungen
- [x] Wie kommt ein Spieler nach Verbindungsabbruch zurück?
      → Token im localStorage, Hash in `player_secrets` (16.10.2026)
- [x] Was passiert, wenn der Host die App schließt?
      → mehrere Admins, zum Start automatisch zwei (16.10.2026)
- [x] Undo: nur Admins, bis zu 20 Schritte wie bisher
      (spielregeln.md UN2) — entschieden 16.10.2026
- [x] Timeout, wenn jemand nicht reagiert?
      → kein automatisches Timeout; Admin startet bei Bedarf eine
      30-s-Uhr (16.10.2026)
- [x] Reicht Realtime-Broadcast oder Polling als Fallback?
      → Realtime plus Polling als Ersatz (3 s ohne, 15 s mit Live-Verbindung),
      Hinweis „Keine Verbindung“ nach 8 s ohne neuen Stand (20.10.2026)
- [x] Z10 (All-In-Sperre bleibt hängen): online erledigt, die Sperre
      wird bei jedem neuen Stand zurückgesetzt (spielregeln.md ON11)

## Hochladen (Stand 27.12.2026)
- App: `git push` auf `main`, Vercel baut selbst.
- Edge Functions: `npx supabase@2.121.0 functions deploy <lobby|game>
  --project-ref dnaudbduvlflsvjfnbox --use-api` (kein Docker nötig).
  `_shared/` wird automatisch mit hochgeladen.
- Datenbank: neue Datei in `supabase/migrations/`, ausgeführt über die
  Management-API mit `SUPABASE_ACCESS_TOKEN` aus `.env`.
- Reihenfolge bei neuen Spalten: Datenbank → Edge Functions → App.
- Ändert sich `_shared/engine.js` (zuletzt 20.10.2026: Anzeige-Felder
  `lastAction`, `last`, `won`), muss `game` neu hochgeladen werden, sonst
  fehlt online die Zeile „Lea erhöht auf 40“. Die App läuft auch ohne.
  Hochgeladen am 20.10.2026.
  25.12.2026: neues Anzeige-Feld `blinds` ({sb, bb} als Spieler-id) für die
  Marken in Version 2. Ohne neues Hochladen zeigt V2 online nur den Dealer.
  Hochgeladen am 27.12.2026 (mit Schritt 3).
  27.12.2026: Regel M8 (kein Raise, wenn alle Gegner all-in sind) in
  `canRaise`/`validateAction`. Ohne neues Hochladen lässt der Server online
  das Erhöhen noch zu, die neuen Oberflächen bieten es nicht mehr an.
  27.12.2026: Regel P6 neu (nicht gecallter Rest geht vor dem Showdown
  zurück) mit Anzeige-Feld `returned`. Ohne neues Hochladen bleibt online
  der Rest-Pot wie bisher; V3 rechnet dann wie in Schritt 2 zurück.
  27.12.2026: Aufdecken mit „Liegt“ (spielregeln.md ON12): neue Aktion
  `dealt`, `sessions.state.deal` = {handNum, phase, since}, neue Tische
  starten mit `settings.dealStep`. Reihenfolge: erst die App (versteht den
  Bildschirm `deal`), dann `game`. Tische, die vorher gestartet wurden,
  decken weiter ohne „Liegt“ auf.
  27.12.2026: All-in vor dem River online Straße für Straße aufdecken
  (spielregeln.md DL8). Kein neues Feld, nutzt `deal` mit `runout: true`
  und die Aktion `dealt`. Ohne neues Hochladen geht es online weiter direkt
  in den Showdown mit Runout-Hinweis.
  Hochgeladen am 27.12.2026 (App zuerst, dann `game`).
  27.12.2026: Sitzfarbe `seat-chalk` ist jetzt Hellgrün (design.md 4.2).
  Nur App, kein Server: Der Name bleibt, `_shared/seats.js` unverändert.
  27.12.2026 (Roadmap S2): Hand-Protokoll. Neues Feld `game.handLog`
  (`_shared/handlog.js`, nur Anzeige/Statistik, keine Regel) und neue
  Tabelle `hands` (Migration `20261227000000_haende.sql`, ohne Leserecht für
  Handys). Reihenfolge: Datenbank, dann `game`, dann App. Ohne Tabelle läuft
  das Spiel normal, nur das Mitschreiben fehlt. Befehle: `docs/abgabe.md`.
  Hochgeladen am 27.12.2026 (Datenbank, dann `game`, dann App über `main`).
  27.12.2026 (UX P1.3/P1.4, docs/ux-schwaechen.md): `_shared/settings.js`
  setzt `volume: "loud"` für neue Tische, `game` hat die neue Aktion `volume`
  (Admin schaltet „Große Momente“ im laufenden Spiel). Reihenfolge: `lobby`
  und `game`, dann App. Ohne neues Hochladen meldet der Schalter im
  Spielmenü „Unbekannte Aktion.“ Hochgeladen am 27.12.2026 (`lobby`, `game`,
  dann App über `main`, Commit e7692b5).
  27.12.2026 (UX Paket 3 bis 5, docs/ux-schwaechen.md): neue Datei
  `_shared/flow.js` (reine Rechnungen, getestet in `tests/flow.test.js`),
  `game` mit den neuen Aktionen `rebuyNext` (P3.5) und `rules` (P5.3),
  „Stimmt“ zählt als „Bereit“ (P3.9), `_shared/engine.js` `blindsFor` mit
  Anker (B1b, ohne Anker unverändert). Reihenfolge: `lobby` und `game`,
  dann App über `main`. Der neue Server läuft auch mit der alten App. Lädt
  man nur die App hoch, melden „Rebuy zur nächsten Hand“ und die Regeln im
  Spielmenü „Unbekannte Aktion.“; alles andere geht. Hochgeladen am
  27.12.2026 (`lobby`, dann `game`); App folgt über `main`.
- Version 3 und das neue Menü sind seit 27.12.2026 Standard (UX P1.1).
  Das alte Design nur noch mit `?ui=1` (gemerkt im localStorage
  `pokerkasten-ui`, zurück mit `?ui=3`), Version 2 nur für den einen Aufruf
  mit `?ui=2`. Reine Entscheidung in `src/v2/flag.js` (`pickUi`).
- Neues Menü (Roadmap Etappe 1): nur App, nutzt die vorhandenen
  Aktionen von `lobby` und `game`. Daten nur auf dem Handy (localStorage):
  `pokerkasten-profile` (Name, Farbe, Einstellungen), `pokerkasten-evenings`
  (gespeicherte Abende, einmal pro Abend: online `online:<Tisch-id>`, lokal
  eine ID im Spielstand).
- Version 2 (design.md Kap. 16, nur noch mit `?ui=2`) braucht sonst keine Server-Änderung:
  Sie schickt dieselben Aktionen an `game` (`act` mit check/call/raise/fold).
  Welche Aktion aus den gewählten Chips wird, rechnet `src/v2/chipMath.js`
  mit `validateAction` aus dem Rechenkern vor; der Server prüft wie immer.

## Nicht in Scope (Phase 1)
Konten, Statistiken über Sessions hinweg, Echtgeld, mehrere
parallele Tische, Kartenverwaltung. Karten bleiben physisch.
