import { describe, it, expect } from "vitest";
import { eveningSummary, myLine, hasMoney, transferKey } from "../src/menue/evening.js";
import { menue as T } from "../src/text/de.js";

const settings = { money: true, buyInEuro: 10, startChips: 1000 };
const P = (id, name, chips, extra = {}) => ({ id, uid: `u${id}`, name, chips, buyIn: 1000, color: "seat-red", ...extra });
const players = [P(0, "Lea", 1430), P(1, "Mia", 1930), P(2, "Tom", 480), P(3, "Ben", 160)];

describe("Abend-Ende: Sieger und Abrechnung", () => {
  it("Sieger ist der mit dem höchsten Ergebnis, Summe 0", () => {
    const s = eveningSummary(players, settings);
    expect(s.winner.name).toBe("Mia");
    expect(s.rows.reduce((a, r) => a + r.cents, 0)).toBe(0);
    expect(s.rows.reduce((a, r) => a + r.result, 0)).toBe(0);
  });
  it("eigene Zahl: Lea bekommt 4,30 € von Tom", () => {
    const s = eveningSummary(players, settings, (p) => p?.uid === "u0");
    const mine = myLine(s);
    expect(mine.kind).toBe("get");
    expect(mine.amount).toBe(430);
    expect(T.partners(mine.partners)).toMatch(/^von /);
  });
  it("Siegerbild nennt keine Euro", () => {
    const s = eveningSummary(players, settings);
    const text = `${T.winsEvening(s.winner.name)} ${T.fromTo(s.winner.buyIn, s.winner.final)}`;
    expect(text).not.toMatch(/€|EUR/);
  });
  it("ohne Geld: keine Überweisungen, eigene Zahl in Chips", () => {
    for (const noMoney of [{ ...settings, money: false, buyInEuro: 0 }, { buyInEuro: 0, startChips: 1000 }]) {
      expect(hasMoney(noMoney)).toBe(false);
      const s = eveningSummary(players, noMoney, (p) => p?.uid === "u2");
      expect(s.money).toBe(false);
      expect(s.transfers).toEqual([]);
      expect(myLine(s)).toMatchObject({ kind: "pay", amount: 520 });
      expect(T.chipsSigned(-520)).toBe("−520");
    }
  });
  it("Rebuys zählen als Einkauf, Gegangene sind dabei", () => {
    const s = eveningSummary([P(0, "Lea", 2500, { buyIn: 2000 }), P(1, "Mia", 500, { gone: true })], settings);
    expect(s.rows.find((r) => r.name === "Lea").result).toBe(500);
    expect(s.rows.find((r) => r.name === "Mia").left).toBe(true);
    expect(s.transfers).toHaveLength(1);
    expect(transferKey(s.transfers[0])).toBe("1>0:500");
  });
});

import { eveningTitles } from "../src/menue/evening.js";
describe("UX P4.6: Titel des Abends", () => {
  const row = (id, name, buyIn, final) => ({ id, name, buyIn, final, result: final - buyIn, color: "seat-red" });
  it("Zweiter mit Plus, meister Einkauf, meistes Minus, jeder nur einmal", () => {
    const rows = [row(0, "Mia", 1000, 2000), row(1, "Lea", 1000, 1400), row(2, "Tom", 3000, 2500), row(3, "Ben", 1000, 100)];
    expect(eveningTitles(rows, { startChips: 1000 }).map((t) => [t.key, t.name])).toEqual([["second", "Lea"], ["buyIn", "Tom"], ["giver", "Ben"]]);
  });
  it("ohne Rebuy und ohne zweites Plus nur, was stimmt", () => {
    const rows = [row(0, "Mia", 1000, 1500), row(1, "Lea", 1000, 500)];
    expect(eveningTitles(rows, { startChips: 1000 }).map((t) => t.key)).toEqual(["giver"]);
  });
  it("der Sieger bekommt keinen weiteren Titel", () => {
    const rows = [row(0, "Mia", 3000, 5000), row(1, "Lea", 1000, 0)];
    expect(eveningTitles(rows, { startChips: 1000 }).map((t) => t.name)).toEqual(["Lea"]);
  });
});

import { nextEveningText } from "../src/menue/evening.js";
describe("UX P5.2: Text für den nächsten Abend", () => {
  it("Sieger, Höhepunkte, Frage und Link, keine Euro", () => {
    const row = (id, name, buyIn, final) => ({ id, name, buyIn, final, result: final - buyIn });
    const text = nextEveningText([row(0, "Mia", 1000, 1930), row(1, "Lea", 1000, 1430), row(2, "Ben", 1000, 300)], { startChips: 1000 }, "https://x.app");
    expect(text).toContain("Mia gewinnt den Abend (+930 Chips).");
    expect(text).toContain("Knapp dahinter: Lea (+430)");
    expect(text).toContain("Hat am meisten verteilt: Ben (−700)");
    expect(text.endsWith("https://x.app")).toBe(true);
    expect(text).not.toContain("€");
  });
});
