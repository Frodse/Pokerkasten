import * as engine from "../../supabase/functions/_shared/engine.js";

/* Abend-Ende (menue/konzept.md Kap. 3, Bilder 12, 13). Beträge kommen nur aus
   engine.balance und engine.settle. money: false („ohne Geld“) heißt überall
   Chips statt Euro. Lokal gibt es kein Feld money, dort heißt buyInEuro 0 ohne Geld. */

export const hasMoney = (settings) => settings.money !== false && (settings.buyInEuro ?? 0) > 0;

/* players: Spieler aus dem Rechenkern (mit color, uid online)
   isMe(p): gehört die Zeile diesem Handy?
   → { money, rows, winner, transfers, me } */
export function eveningSummary(players, settings, isMe = () => false) {
  const money = hasMoney(settings);
  const byId = new Map(players.map((p) => [p.id, p]));
  const rows = engine.balance(players, settings).map((r) => ({ ...r, color: byId.get(r.id)?.color, mine: isMe(byId.get(r.id)) }));
  const transfers = money
    ? engine.settle(rows).map((t) => ({ ...t, fromColor: byId.get(t.fromId)?.color, toColor: byId.get(t.toId)?.color }))
    : [];
  return { money, rows, winner: rows[0] ?? null, transfers, me: rows.find((r) => r.mine) ?? null };
}

// Eigene Zahl oben in der Abrechnung: was du bekommst bzw. zahlst
export function myLine(summary) {
  const { me, money, transfers } = summary;
  if (!me) return null;
  const value = money ? me.cents : me.result;
  const kind = value > 0 ? "get" : value < 0 ? "pay" : "even";
  const partners = transfers
    .filter((t) => t.fromId === me.id || t.toId === me.id)
    .map((t) => (t.fromId === me.id ? { dir: "to", name: t.to } : { dir: "from", name: t.from }));
  return { kind, amount: Math.abs(value), partners };
}

// Schlüssel einer Zahlung zum Abhaken (bleibt gleich, solange der Abend gleich ist)
export const transferKey = (t) => `${t.fromId}>${t.toId}:${t.cents}`;
