/* Version 2 (docs/design.md Kap. 16): Chips in der Leiste unten.
   Nur Darstellung und Übersetzung in eine Aktion – die Regeln selbst prüft
   der Rechenkern (validateAction), hier wird nichts neu erfunden.

   Chipwerte: Small Blind × 1, 5, 25, 100, 500, 1000. Was nicht in diese
   Werte aufgeht (z. B. 1.005 bei Small Blind 10), liegt als eigener
   Rest-Chip daneben, damit All-In immer auf den Chip genau geht. */

import { validateAction, canRaise } from "../../supabase/functions/_shared/engine.js";

export const LADDER = [1, 5, 25, 100, 500, 1000];
export const MIN_EACH = 4; // von jedem kleineren Wert mindestens so viele, damit man fein setzen kann

export const denominations = (sb) => LADDER.map((f) => f * Math.max(1, sb));

/* Betrag → [{ value, count, rest? }] von klein nach groß, nur Werte mit
   count > 0. Erst so wenige Chips wie möglich, dann von klein nach groß
   wechseln, bis jeder kleinere Wert MIN_EACH Chips hat (soweit möglich). */
export function breakDown(amount, denoms) {
  const d = [...denoms].sort((a, b) => a - b);
  const unit = d[0];
  const rest = amount % unit;
  let left = amount - rest;
  const count = d.map(() => 0);
  for (let i = d.length - 1; i >= 0; i--) {
    count[i] = Math.floor(left / d[i]);
    left -= count[i] * d[i];
  }
  // Von klein nach groß auffüllen: einen Chip des nächsthöheren Werts
  // wechseln, bevorzugt dort, wo mehr als MIN_EACH liegen
  for (let i = 0; i < d.length - 1; i++) {
    while (count[i] < MIN_EACH) {
      let k = -1;
      for (let j = i + 1; j < d.length; j++) if (count[j] > MIN_EACH) { k = j; break; }
      if (k < 0) for (let j = i + 1; j < d.length; j++) if (count[j] > 0) { k = j; break; }
      if (k < 0) break;
      count[k]--;
      count[k - 1] += d[k] / d[k - 1];
    }
  }
  const out = d.map((value, i) => ({ value, count: count[i] })).filter((c) => c.count > 0);
  if (rest > 0) out.unshift({ value: rest, count: 1, rest: true });
  return out;
}

export const sumOf = (chips) => chips.reduce((s, c) => s + c.value * c.count, 0);

/* Gewählte Summe (zusätzlich zu dem, was schon vor einem liegt) → Aktion.
   Gibt { kind, amount } für act() zurück oder { error, need } mit
   error = "empty" | "toCall" | "minRaise" | "rule" (Text vom Rechenkern in `reason`). */
export function classifyBet(game, sum) {
  const p = game.players[game.cur];
  if (!p || sum <= 0) return { error: "empty" };
  const toCall = game.curBet - p.bet;
  if (sum > p.chips) return { error: "rule", reason: `So viele Chips hast du nicht (höchstens ${p.chips}).` };
  const allIn = sum === p.chips;
  if (sum === toCall && !allIn) return { kind: "call" };
  if (sum < toCall && !allIn) return { error: "toCall", need: toCall };
  if (allIn && sum <= toCall) return { kind: "call" }; // kurzes All-In zum Mitgehen
  const to = p.bet + sum;
  const reason = validateAction(game, "raise", to);
  if (!reason) return { kind: "raise", amount: to, allIn };
  const minTo = game.curBet + game.minRaise;
  if (canRaise(game) && to < minTo) return { error: "minRaise", need: minTo - p.bet, reason };
  return { error: "rule", reason };
}
