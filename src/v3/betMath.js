/* Version 3 (v3/konzept.md): Rechnung hinter dem Spielbildschirm, ohne
   Oberfläche. Nur Darstellung und Übersetzung in eine Aktion – ob etwas
   erlaubt ist, entscheidet der Rechenkern (canRaise, validateAction, potBet).
   Beträge sind wie im Rechenkern immer das Gesamtziel dieser Setzrunde
   („Raise auf 230“), nicht der Zuschlag. */

import { blindsFor, canRaise, firstActable, potBet } from "../../supabase/functions/_shared/engine.js";

/* Sitzplätze auf dem Bildschirm (aus dem Prototyp, Fläche 390 breit).
   Schlüssel = Anzahl der anderen Spieler; [x, y] = linke obere Ecke des
   86 px breiten Sitzes. Der erste Eintrag ist links unten: dort sitzt,
   wer im Uhrzeigersinn nach mir kommt. */
const L = 6, R = 298, C = 152;
export const SEAT_W = 86;
export const STAGE_W = 390;
export const SLOTS = {
  1: [[C, 62]],
  2: [[L, 200], [R, 200]],
  3: [[L, 210], [C, 62], [R, 210]],
  4: [[L, 306], [L, 150], [R, 150], [R, 306]],
  5: [[L, 306], [L, 170], [C, 62], [R, 170], [R, 306]],
  6: [[L, 306], [L, 180], [100, 62], [206, 62], [R, 180], [R, 306]],
  7: [[L, 374], [L, 262], [L, 150], [C, 62], [R, 150], [R, 262], [R, 374]],
  8: [[L, 374], [L, 262], [L, 150], [104, 62], [202, 62], [R, 150], [R, 262], [R, 374]],
};
// Höhe der Fläche mit Sitzen und Pot; ab 7 anderen reichen die Sitze tiefer
export const stageHeight = (others) => (others >= 7 ? 480 : 440);

const atTable = (p, withOut) => !p.gone && (withOut || !p.out);

/* Die anderen in Sitzreihenfolge ab dem Platz nach mir, mit Position.
   Wer gegangen ist, hat keinen Platz mehr; wer ausgeschieden ist, nur mit
   withOut (am Hand-Ende, für den Rebuy).
   → [{ p, idx, x, y }] */
export function seatsFrom(players, meIdx, withOut = false) {
  const n = players.length;
  const others = [];
  for (let k = 1; k < n; k++) {
    const idx = (meIdx + k) % n;
    if (atTable(players[idx], withOut)) others.push({ p: players[idx], idx });
  }
  const slots = SLOTS[others.length] ?? [];
  return others.map((o, i) => ({ ...o, x: slots[i][0], y: slots[i][1] }));
}

// Offene Karten in der Mitte je Straße
export const cardsShown = (phase) => [0, 3, 4, 5][phase] ?? 0;

// Wer nach dem aktuellen Zug voraussichtlich dran ist (nur als Hinweis), -1 = niemand
export function nextUp(game) {
  if (game.screen !== "play" || !game.players[game.cur]) return -1;
  const idx = firstActable(game.players, (game.cur + 1) % game.players.length, game.curBet);
  return idx === game.cur ? -1 : idx;
}

/* ── Setzen ── */

// Kleinstes und größtes Raise-Ziel für den Spieler am Zug
export function raiseRange(game) {
  const p = game.players[game.cur];
  const max = p.bet + p.chips;
  return { min: Math.min(max, game.curBet + game.minRaise), max };
}

/* Schnellwahl: Min, bis zu zwei Pot-Größen, All-in. Vor dem Flop ohne Raise:
   Min, 3 BB, 5 BB, All-in. Nur Werte über dem Minimum und unter All-in,
   jeder größer als der vorige. Leer, wenn gerade nicht erhöht werden darf.
   → [{ key, to }] mit key aus de.js v3.stop */
export function quickStops(game, settings) {
  if (!canRaise(game)) return [];
  const { min, max } = raiseRange(game);
  const { b } = blindsFor(game.handNum, settings);
  const unraised = game.phase === 0 && game.curBet === b;
  const candidates = unraised
    ? [["min", min], ["bb3", 3 * b], ["bb5", 5 * b]]
    : [["min", min], ["halfPot", potBet(game, 0.5, settings)], ["pot", potBet(game, 1, settings)],
      ["pot2", potBet(game, 2, settings)], ["pot4", potBet(game, 4, settings)]];
  const out = [];
  for (const [key, to] of candidates) {
    const prev = out[out.length - 1]?.to ?? 0;
    if (out.length < 3 && to >= min && to < max && to > prev) out.push({ key, to });
  }
  return [...out, { key: "allIn", to: max }];
}

/* Gewünschtes Ziel (z. B. vom Schieben) auf einen erlaubten Wert bringen:
   null = kein Raise (zurück auf Call bzw. Check). Unter dem Minimum: näher
   am Call → null, sonst das Minimum. Knapp am Stack → All-in. Dazwischen in
   Schritten des aktuellen Small Blinds. */
export function snapRaise(game, sb, v) {
  if (!canRaise(game) || v === null || v === undefined || v <= game.curBet) return null;
  const { min, max } = raiseRange(game);
  if (v < min) return v - game.curBet < (min - game.curBet) / 2 ? null : min;
  if (v >= max - sb / 2) return max;
  return Math.min(max, Math.max(min, Math.round(v / sb) * sb));
}

// −/+ um einen Small Blind; unter dem Minimum zurück auf Call (null)
export function stepRaise(game, sb, to, dir) {
  if (!canRaise(game)) return null;
  const { min } = raiseRange(game);
  if (dir > 0) return to === null ? min : snapRaise(game, sb, to + sb);
  if (to === null || to - sb < min) return null;
  return snapRaise(game, sb, to - sb);
}

/* ── Was jemand zuletzt gemacht hat ── */

// Nach dem Flop ist der kleinste Raise der Runde der erste Einsatz: ein „Bet“
function isBet(game, p) {
  if (game.phase === 0 || p.last?.kind !== "raise") return false;
  const raises = game.players.filter((q) => q.last?.kind === "raise").map((q) => q.last.to);
  return p.last.to === Math.min(...raises);
}

/* Marke am Sitz: { kind, amount } oder null.
   kind = fold | check | call | raise | bet | allIn | blind */
export function seatTag(game, p) {
  if (p.folded) return p.out || p.gone || p.away ? null : { kind: "fold" };
  if (p.last) {
    if (p.allIn && p.last.kind !== "check") return { kind: "allIn", amount: p.last.to };
    if (p.last.kind === "check") return { kind: "check" };
    if (p.last.kind === "call") return { kind: "call", amount: p.last.to };
    return { kind: isBet(game, p) ? "bet" : "raise", amount: p.last.to };
  }
  // vor dem Flop: gesetzte Blinds als Betrag
  if (game.phase === 0 && p.bet > 0) return { kind: p.allIn ? "allIn" : "blind", amount: p.bet };
  return null;
}

/* Zeile unter dem Pot: die letzte Aktion dieser Hand, zu Beginn der Hand,
   wer die Karten gibt. → { kind, id, amount } oder null; kind wie seatTag
   plus "deal" (id = Dealer). */
export function lastEvent(game) {
  const a = game.lastAction;
  if (!a) {
    const dealer = game.players[game.dealer];
    return game.phase === 0 && dealer ? { kind: "deal", id: dealer.id } : null;
  }
  const p = game.players.find((q) => q.id === a.id);
  if (!p) return null;
  if (a.kind === "fold") return { kind: "fold", id: p.id };
  // aus einer früheren Straße: nichts mehr zeigen
  if (!p.last || p.last.to !== a.to) return null;
  if (a.allIn) return { kind: "allIn", id: p.id, amount: a.to };
  if (a.kind === "raise") return { kind: isBet(game, p) ? "bet" : "raise", id: p.id, amount: a.to };
  return { kind: a.kind, id: p.id, amount: a.to };
}

/* ── Pot-Rolle ── */
// Anteile der Einzahler, je mindestens ein Chip, zusammen etwa `n` Chips
export function potShares(players, n = 22) {
  const total = players.reduce((s, p) => s + p.contrib, 0);
  if (!total) return [];
  return players.filter((p) => p.contrib > 0)
    .map((p) => ({ id: p.id, color: p.color, count: Math.max(1, Math.round((p.contrib / total) * n)) }));
}

// Streifen auf dem Chiprand: auf hellen Sitzfarben dunkel, sonst hell
const LIGHT_SEATS = ["seat-yellow", "seat-chalk"];
export const stripeOf = (color) => (LIGHT_SEATS.includes(color) ? "#4A3A1E" : "#F3EBDD");
