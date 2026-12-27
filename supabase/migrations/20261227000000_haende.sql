-- Hand-Protokoll (docs/statistiken.md Kap. 6, Roadmap S2): eine Zeile pro
-- gespielter Hand, geschrieben von der Edge Function "game" am Hand-Ende.
-- Handys lesen hier nicht (keine Regel für select): die Auswertung kommt
-- später über den Server, erst nach dem Abend-Ende und nur für Leute vom Tisch.

create table hands (
  id bigint generated always as identity primary key,
  session_id uuid not null references sessions(id) on delete cascade,
  hand_num integer not null check (hand_num > 0),
  log jsonb not null,
  created_at timestamptz not null default now(),
  unique (session_id, hand_num)                         -- pro Tisch und Hand nur einmal
);

alter table hands enable row level security;           -- ohne Regel: für Handys unsichtbar
