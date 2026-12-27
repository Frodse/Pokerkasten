import { eveningSummary, transferKey } from "./evening.js";

/* Abende auf dem Handy (menue/konzept.md Kap. 5, Stufe A): am Abend-Ende
   speichert jedes Handy eine Zusammenfassung, lokal und online, genau einmal
   pro Abend (Schlüssel = Tisch bzw. lokales Spiel), auch nach Neuladen.
   Nachteil: neues Handy oder gelöschte Browserdaten, Verlauf weg. */

export const EVENINGS_KEY = "pokerkasten-evenings";
const MAX = 200; // älteste fallen raus, damit der Speicher nicht voll läuft

export function loadEvenings(storage = globalThis.localStorage) {
  try {
    const list = JSON.parse(storage?.getItem(EVENINGS_KEY) ?? "[]");
    return Array.isArray(list) ? list.filter((e) => e && e.id && Array.isArray(e.people)) : [];
  } catch (e) {
    return [];
  }
}

function store(list, storage) {
  try { storage?.setItem(EVENINGS_KEY, JSON.stringify(list.slice(-MAX))); } catch (e) { /* voll oder aus */ }
}

/* Zusammenfassung eines Abends aus dem Rechenkern. players mit color;
   isMe(p) markiert die eigene Zeile. → Datensatz oder null (ohne eigene Zeile) */
export function eveningRecord({ id, players, settings, isMe, date = new Date().toISOString(), kind }) {
  const s = eveningSummary(players, settings, isMe);
  if (!s.me) return null;
  return {
    id, kind, date,
    rules: {
      money: s.money, buyInEuro: settings.buyInEuro ?? 0, startChips: settings.startChips, sb: settings.sb,
      blindUp: settings.blindUp ?? 0, beerEvery: settings.beerEvery ?? 0,
    },
    people: s.rows.map((r) => ({
      name: r.name, color: r.color, final: r.final, buyIn: r.buyIn, result: r.result, cents: r.cents, left: r.left, me: r.mine,
    })),
    myPlace: s.rows.findIndex((r) => r.mine) + 1,
    transfers: s.transfers.map((t) => ({ from: t.from, to: t.to, cents: t.cents, key: transferKey(t), fromColor: t.fromColor, toColor: t.toColor })),
    paid: {},
  };
}

// Speichert nur, wenn es den Abend noch nicht gibt. → true, wenn neu gespeichert
export function saveEvening(record, storage = globalThis.localStorage) {
  if (!record) return false;
  const list = loadEvenings(storage);
  if (list.some((e) => e.id === record.id)) return false;
  store([...list, record], storage);
  return true;
}

export function setPaid(id, key, done, storage = globalThis.localStorage) {
  const list = loadEvenings(storage).map((e) => (e.id === id ? { ...e, paid: { ...e.paid, [key]: done } } : e));
  store(list, storage);
  return list;
}

export function clearEvenings(storage = globalThis.localStorage) {
  try { storage?.removeItem(EVENINGS_KEY); } catch (e) { /* nichts */ }
}

/* ── Auswertung für den Tab Abende (Bild 14) ── */
const mine = (e) => e.people.find((p) => p.me);

export function eveningsOverview(list, { euro = true } = {}) {
  const sorted = list.slice().sort((a, b) => a.date.localeCompare(b.date));
  const withMoney = sorted.filter((e) => e.rules.money);
  const useEuro = euro && withMoney.length > 0;
  const total = useEuro ? withMoney.reduce((s, e) => s + mine(e).cents, 0) : sorted.reduce((s, e) => s + mine(e).result, 0);
  const won = sorted.filter((e) => e.myPlace === 1 && mine(e).result > 0).length;
  // Stapel: Endstand im Verhältnis zum gesamten Buy-in (mit Rebuys)
  const stacks = sorted.slice(-7).map((e) => ({ id: e.id, date: e.date, ratio: mine(e).buyIn > 0 ? mine(e).final / mine(e).buyIn : 0 }));
  // offene Zahlungen, an denen du beteiligt bist
  const me = (e) => mine(e).name;
  const open = sorted.flatMap((e) => e.transfers
    .filter((t) => !e.paid?.[t.key] && (t.from === me(e) || t.to === me(e)))
    .map((t) => ({ evening: e.id, key: t.key, pay: t.from === me(e), other: t.from === me(e) ? t.to : t.from, cents: t.cents })));
  return { useEuro, total, count: sorted.length, won, stacks, open, list: sorted.slice().reverse() };
}

// Wert eines Abends für dich (Cent mit Geld und Euro an, sonst Chips)
export const myValue = (e, euro = true) => (euro && e.rules.money ? { cents: mine(e).cents } : { chips: mine(e).result });
export const winnerOf = (e) => e.people[0];
export const myRow = mine;

/* Gespeicherter Abend → dieselbe Form wie eveningSummary (für die Abrechnung) */
export function summaryFromRecord(e) {
  const rows = e.people.map((p, i) => ({ ...p, id: i, mine: !!p.me }));
  const idOf = (name) => rows.find((r) => r.name === name)?.id;
  const transfers = e.transfers.map((t) => ({ ...t, fromId: idOf(t.from), toId: idOf(t.to) }));
  return { money: !!e.rules.money, rows, winner: rows[0] ?? null, transfers, me: rows.find((r) => r.mine) ?? null };
}

/* ── Runde (Bild 15, ohne Einladen): aus den gespeicherten Abenden ── */
const GROUP_MAX = 5;
const rulesKey = (r) => JSON.stringify([!!r.money, r.money ? r.buyInEuro : 0, r.startChips, r.sb, r.blindUp, r.beerEvery]);

/* → null ohne Abende, sonst { count, people: [{ name, color, wins, played, me }], rules } */
export function groupOverview(list) {
  if (!list.length) return null;
  const sorted = list.slice().sort((a, b) => a.date.localeCompare(b.date));
  const byName = new Map();
  sorted.forEach((e, order) => {
    e.people.forEach((p, i) => {
      const key = p.name.toLowerCase();
      const cur = byName.get(key) ?? { name: p.name, color: p.color, wins: 0, played: 0, me: false, last: 0 };
      cur.played += 1;
      cur.color = p.color; cur.name = p.name; cur.last = order; // neuester Abend bestimmt Farbe und Schreibweise
      if (p.me) cur.me = true;
      if (i === 0 && p.result > 0) cur.wins += 1;
      byName.set(key, cur);
    });
  });
  const all = [...byName.values()];
  const me = all.find((p) => p.me);
  // die häufigsten Mitspieler, du immer dabei; Reihenfolge nach Siegen
  const others = all.filter((p) => !p.me).sort((a, b) => b.played - a.played || b.last - a.last).slice(0, GROUP_MAX - (me ? 1 : 0));
  const people = [...(me ? [me] : []), ...others]
    .sort((a, b) => b.wins - a.wins || b.played - a.played)
    .map(({ last, ...p }) => p);
  // übliche Regeln: die häufigste Kombination, bei Gleichstand die neueste
  const counts = new Map();
  sorted.forEach((e, order) => {
    const k = rulesKey(e.rules);
    counts.set(k, { n: (counts.get(k)?.n ?? 0) + 1, order, rules: e.rules });
  });
  const best = [...counts.values()].sort((a, b) => b.n - a.n || b.order - a.order)[0];
  return { count: sorted.length, people, rules: best.rules };
}

// Regeln für einen neuen Tisch „Mit der Runde spielen“ (Form wie settings.js)
export const tableRules = (r) => ({
  money: !!r.money, buyInEuro: r.money ? r.buyInEuro : 0, startChips: r.startChips ?? 1000, sb: r.sb ?? 10,
  blindUp: r.blindUp ?? 8, beerEvery: r.beerEvery ?? 3, volume: "quiet",
});
