import { describe, it, expect } from "vitest";
import {
  eveningRecord, saveEvening, loadEvenings, setPaid, clearEvenings, eveningsOverview, summaryFromRecord, EVENINGS_KEY,
} from "../src/menue/evenings.js";
import { myLine } from "../src/menue/evening.js";

const memory = () => {
  const data = {};
  return { getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = String(v); }, removeItem: (k) => { delete data[k]; }, data };
};
const money = { money: true, buyInEuro: 10, startChips: 1000, sb: 10, blindUp: 8, beerEvery: 3 };
const P = (id, name, chips, extra = {}) => ({ id, uid: `u${id}`, name, chips, buyIn: 1000, color: "seat-red", ...extra });
const isLea = (p) => p?.name === "Lea";
const rec = (id, players, settings = money, date = "2026-12-17T20:00:00.000Z") =>
  eveningRecord({ id, players, settings, isMe: isLea, date, kind: "local" });

describe("Abende auf dem Handy speichern", () => {
  it("Summe aller Ergebnisse ist 0 (Chips und Cent)", () => {
    const e = rec("a", [P(0, "Lea", 1430), P(1, "Mia", 1930), P(2, "Tom", 337), P(3, "Ben", 303)]);
    expect(e.people.reduce((s, p) => s + p.result, 0)).toBe(0);
    expect(e.people.reduce((s, p) => s + p.cents, 0)).toBe(0);
    expect(e.myPlace).toBe(2);
    expect(e.rules).toMatchObject({ money: true, buyInEuro: 10, sb: 10 });
  });
  it("Rebuys zählen als Einkauf", () => {
    const e = rec("b", [P(0, "Lea", 2500, { buyIn: 2000 }), P(1, "Mia", 500)]);
    expect(e.people.find((p) => p.me)).toMatchObject({ buyIn: 2000, final: 2500, result: 500, cents: 500 });
  });
  it("wer früher geht, ist dabei und als gegangen markiert", () => {
    const e = rec("c", [P(0, "Lea", 1200), P(1, "Mia", 800, { gone: true })]);
    expect(e.people.find((p) => p.name === "Mia")).toMatchObject({ left: true, result: -200 });
    expect(e.transfers).toHaveLength(1);
  });
  it("ohne Geld: Ergebnis in Chips, keine Zahlungen", () => {
    const e = rec("d", [P(0, "Lea", 1200), P(1, "Mia", 800)], { ...money, money: false, buyInEuro: 0 });
    expect(e.rules.money).toBe(false);
    expect(e.transfers).toEqual([]);
    expect(e.people.every((p) => p.cents === 0)).toBe(true);
    const o = eveningsOverview([e]);
    expect(o.useEuro).toBe(false);
    expect(o.total).toBe(200);
  });
  it("kein doppeltes Speichern, auch nach Neuladen", () => {
    const s = memory();
    const players = [P(0, "Lea", 1200), P(1, "Mia", 800)];
    expect(saveEvening(rec("online:42", players), s)).toBe(true);
    // Neuladen: Siegerbild erscheint wieder, gleicher Schlüssel
    const again = JSON.parse(JSON.stringify(s.data));
    const s2 = memory(); Object.assign(s2.data, again);
    expect(saveEvening(rec("online:42", players), s2)).toBe(false);
    expect(loadEvenings(s2)).toHaveLength(1);
  });
  it("ohne eigene Zeile wird nichts gespeichert (Zuschauer)", () => {
    expect(eveningRecord({ id: "x", players: [P(1, "Mia", 1000)], settings: money, isMe: isLea })).toBe(null);
    expect(saveEvening(null, memory())).toBe(false);
  });
  it("Zahlungen abhaken und alles löschen", () => {
    const s = memory();
    const e = rec("e", [P(0, "Lea", 800), P(1, "Mia", 1200)]);
    saveEvening(e, s);
    expect(eveningsOverview(loadEvenings(s)).open).toHaveLength(1);
    setPaid("e", e.transfers[0].key, true, s);
    expect(eveningsOverview(loadEvenings(s)).open).toHaveLength(0);
    clearEvenings(s);
    expect(s.getItem(EVENINGS_KEY)).toBe(null);
    expect(loadEvenings(s)).toEqual([]);
  });
  it("kaputter Speicher ergibt eine leere Liste", () => {
    const s = memory(); s.setItem(EVENINGS_KEY, "{");
    expect(loadEvenings(s)).toEqual([]);
  });
});

describe("Tab Abende: Übersicht", () => {
  const list = [
    rec("1", [P(0, "Lea", 1500), P(1, "Mia", 500)], money, "2026-11-01T20:00:00Z"),
    rec("2", [P(0, "Lea", 700), P(1, "Mia", 1300)], money, "2026-11-08T20:00:00Z"),
    rec("3", [P(0, "Lea", 3000, { buyIn: 2000 }), P(1, "Mia", 0)], money, "2026-11-15T20:00:00Z"),
  ];
  it("Summe, Anzahl, Siege, neuester zuerst", () => {
    const o = eveningsOverview(list);
    expect(o).toMatchObject({ useEuro: true, total: 500 - 300 + 1000, count: 3, won: 2 });
    expect(o.list.map((e) => e.id)).toEqual(["3", "2", "1"]);
  });
  it("Stapel im Verhältnis zum ganzen Buy-in", () => {
    expect(eveningsOverview(list).stacks.map((s) => s.ratio)).toEqual([1.5, 0.7, 1.5]);
  });
  it("Euro aus: Chips", () => {
    expect(eveningsOverview(list, { euro: false })).toMatchObject({ useEuro: false, total: 500 - 300 + 1000 });
  });
  it("gespeicherter Abend ergibt dieselbe Abrechnung", () => {
    const m = myLine(summaryFromRecord(list[1]));
    expect(m).toMatchObject({ kind: "pay", amount: 300 });
    expect(m.partners[0]).toEqual({ dir: "to", name: "Mia" });
  });
});
