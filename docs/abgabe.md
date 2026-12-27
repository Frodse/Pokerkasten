# Abgabe Etappe 1 (Branch `roadmap`)

Stand 27.12.2026. Wird in Aufgabe A1 vervollständigt (was neu ist, was blockiert ist, Testlisten).

## Server-Befehle in dieser Reihenfolge

Im Pokerkasten-Ordner, Terminal. Erst Datenbank, dann `game`, dann die App.

### 1. Datenbank: Tabelle `hands` (S2)

```
set -a; source .env; set +a
curl -s -X POST "https://api.supabase.com/v1/projects/dnaudbduvlflsvjfnbox/database/query" \
  -H "Authorization: Bearer $SUPABASE_ACCESS_TOKEN" -H "Content-Type: application/json" \
  --data "$(jq -Rs '{query: .}' supabase/migrations/20261227000000_haende.sql)"
```

Antwort `[]` heißt: angelegt. Prüfen: `--data '{"query":"select count(*) from hands"}'` gibt `[{"count":0}]`.

### 2. Edge Function `game` (S2)

```
npx supabase@2.121.0 functions deploy game --project-ref dnaudbduvlflsvjfnbox --use-api
```

`_shared/handlog.js` wird automatisch mit hochgeladen. Ohne Schritt 1 läuft das Spiel trotzdem normal,
nur das Mitschreiben fehlt (Fehler stehen dann im Log der Function).

### 3. App

`roadmap` nach `main` übernehmen und pushen, Vercel baut selbst. Das macht nicht Claude.
