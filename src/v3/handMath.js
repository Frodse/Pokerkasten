/* Version 3 (v3/konzept.md), Schritt 2: Rechnung hinter Showdown und
   Hand-Ende, ohne Oberfläche. Nur Anzeige – vergeben wird auf dem Server mit
   dem Rechenkern (awardPot), daran ändert sich hier nichts.

   Der Spielstand merkt sich am Hand-Ende nur, wie viel jeder insgesamt
   gewonnen hat (`won`), nicht, welcher Pot an wen ging. Das Ergebnis je Pot
   wird deshalb aus den Pots und den Gewinnen zurückgerechnet; ist das nicht
   eindeutig, gibt es das Ergebnis je Spieler. */

import { nextAliveIdx } from "../../supabase/functions/_shared/engine.js";

/* Nicht gecallter Rest: was der mit dem höchsten Einsatz mehr gesetzt hat als
   alle anderen. Er bekommt ihn zurück, das ist kein Gewinn (Konzept Kap. 5).
   contribs = { [id]: Einsatz in dieser Hand } → { id, amt } oder null */
export function uncalled(contribs) {
  const list = Object.entries(contribs).map(([id, c]) => ({ id: Number(id), c })).sort((a, b) => b.c - a.c);
  if (list.length === 0 || list[0].c <= 0) return null;
  const more = list[0].c - (list[1]?.c ?? 0);
  return more > 0 ? { id: list[0].id, amt: more } : null;
}

export const contribsOf = (players) => Object.fromEntries(players.map((p) => [p.id, p.contrib]));

// Gewonnen, nachdem alle gefoldet haben (höchstens einer hat noch Karten)
export const isFoldWin = (game) => game.players.filter((p) => !p.folded).length <= 1;

/* Pots, um die gespielt wird, mit Bezeichnung. Ein Pot, für den nur einer
   noch Karten hat, wird nicht abgestimmt (der Server gibt ihn nach dem
   letzten umkämpften Pot von selbst an ihn). → [{ idx, amt, elig, label }]
   label: null (nur ein Pot), "main" oder Side-Pot-Nummer ab 1 */
export function contested(pots) {
  const list = pots.map((pt, idx) => ({ ...pt, idx })).filter((pt) => pt.elig.length > 1);
  return list.map((pt, i) => ({ ...pt, label: list.length === 1 ? null : i === 0 ? "main" : i }));
}

/* Wie awardPot einen Pot aufteilt: gleiche Teile, Restchips einzeln an die
   Gewinner, beginnend links vom Dealer (SD3, Z2). → { [id]: Betrag } */
export function splitPot(amt, ids, players, dealer) {
  const n = players.length;
  const at = (id) => (players.findIndex((p) => p.id === id) - dealer - 1 + n) % n;
  const share = Math.floor(amt / ids.length);
  let rem = amt - share * ids.length;
  const out = {};
  [...ids].sort((a, b) => at(a) - at(b)).forEach((id) => { out[id] = share + (rem > 0 ? 1 : 0); if (rem > 0) rem--; });
  return out;
}

/* Welche Gewinner passen zu den Gewinnen? Probiert je Pot jede Auswahl unter
   den Berechtigten. → Liste der Gewinner je Pot, oder null, wenn es keine
   oder mehr als eine passende Verteilung gibt. */
function solve(pots, need, players, dealer) {
  let found = null;
  let count = 0;
  const pick = [];
  (function rec(i) {
    if (count > 1) return;
    if (i === pots.length) {
      if (Object.values(need).every((v) => v === 0)) { count++; found = pick.slice(); }
      return;
    }
    const { amt, elig } = pots[i];
    for (let mask = 1; mask < 1 << elig.length; mask++) {
      const ids = elig.filter((_, k) => mask & (1 << k));
      const pay = splitPot(amt, ids, players, dealer);
      if (!ids.every((id) => (need[id] ?? 0) >= pay[id])) continue;
      ids.forEach((id) => { need[id] -= pay[id]; });
      pick.push(ids);
      rec(i + 1);
      pick.pop();
      ids.forEach((id) => { need[id] += pay[id]; });
      if (count > 1) return;
    }
  })(0);
  return count === 1 ? found : null;
}

/* Ergebnis der Hand für das Hand-Ende.
   Seit P6 (27.12.2026) gibt der Rechenkern den Rest vor dem Showdown selbst
   zurück und merkt ihn sich in `game.returned`; er steckt dann nicht in `won`.
   Nur nach einem Fold-Win (E1) und bei alten Spielständen ohne `returned`
   wird er wie bisher aus den Einsätzen zurückgerechnet:
   contribs: Einsätze der Hand, solange bekannt (vor dem Hand-Ende gemerkt),
   sonst null – dann wird kein Rest als „zurück“ ausgewiesen.
   → { foldWin, total, back: {id, amt} | null,
       results: [{ ids, amt, label }]  (label wie bei contested, null = je Spieler),
       won: { [id]: Gewinn ohne zurückgegebenen Rest } } */
export function handOutcome(game, contribs) {
  const { players, pots, dealer } = game;
  const wonRaw = Object.fromEntries(players.filter((p) => (p.won ?? 0) > 0).map((p) => [p.id, p.won]));
  const total = Object.values(wonRaw).reduce((s, v) => s + v, 0);
  const foldWin = isFoldWin(game);
  const fromEngine = !foldWin && game.returned !== undefined;
  const back0 = fromEngine ? game.returned : contribs ? uncalled(contribs) : null;
  const back = back0 && (fromEngine || (wonRaw[back0.id] ?? 0) >= back0.amt) ? back0 : null;
  const won = { ...wonRaw };
  if (back && !fromEngine) won[back.id] -= back.amt;
  for (const id of Object.keys(won)) if (won[id] <= 0) delete won[id];
  const byPlayer = () => Object.entries(won)
    .map(([id, amt]) => ({ ids: [Number(id)], amt, label: null }))
    .sort((a, b) => b.amt - a.amt);

  if (foldWin) return { foldWin, total, back, results: byPlayer(), won };

  // Pots dieser Hand; der Rest geht vom obersten Pot ab
  const list = pots.map((pt) => ({ amt: pt.amt, elig: pt.elig }));
  if (back && !fromEngine) {
    const top = list[list.length - 1];
    if (top && top.elig.length === 1 && top.elig[0] === back.id) top.amt -= back.amt;
  }
  const playable = list.filter((pt) => pt.amt > 0);
  const sum = playable.reduce((s, pt) => s + pt.amt, 0);
  const left = Object.values(won).reduce((s, v) => s + v, 0);
  const picks = sum === left ? solve(playable, { ...won }, players, dealer) : null;
  if (!picks) return { foldWin, total, back, results: byPlayer(), won };

  const labels = contested(playable);
  const results = playable.map((pt, i) => ({
    ids: picks[i], amt: pt.amt,
    label: pt.elig.length > 1 ? labels.find((c) => c.idx === i).label : (playable.length === 1 ? null : "rest"),
  }));
  // Pots, für die nur einer Karten hatte, zählen zu seinem letzten Pot
  const merged = [];
  for (const r of results) {
    const prev = merged.find((m) => m.ids.length === r.ids.length && m.ids.every((id) => r.ids.includes(id)));
    if (r.label === "rest" && prev) prev.amt += r.amt;
    else merged.push({ ...r, label: r.label === "rest" ? null : r.label });
  }
  // dieselben Gewinner überall: eine Zeile
  const same = merged.every((m) => m.ids.length === merged[0].ids.length && m.ids.every((id) => merged[0].ids.includes(id)));
  if (same) return { foldWin, total, back, results: [{ ids: merged[0].ids, amt: left, label: null }], won };
  return { foldWin, total, back, results: merged, won };
}

// Wer voraussichtlich als Nächstes die Karten gibt, -1 = niemand
export const nextDealer = (game) => nextAliveIdx(game.players, game.dealer);

// Showdown: Tipp auf eine Person. Ohne Split ersetzt der Tipp die Auswahl,
// mit Split kommen weitere dazu. Ein Tipp auf eine Gewählte nimmt sie heraus.
export const pickWinner = (ids, id, split) =>
  ids.includes(id) ? ids.filter((x) => x !== id) : split ? [...ids, id] : [id];

// Split ausschalten: übrig bleibt nur die zuletzt Gewählte
export const leaveSplit = (ids) => ids.slice(-1);
