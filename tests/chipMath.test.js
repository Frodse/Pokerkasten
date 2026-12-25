// Version 2: Chip-Leiste (docs/design.md Kap. 16). Prüft nur die Übersetzung
// „gewählte Chips → Aktion“; die Regeln selbst kommen aus dem Rechenkern.
import { describe, it, expect } from "vitest";
import { fresh, beginHand, applyAction, validateAction } from "../supabase/functions/_shared/engine.js";
import { denominations, breakDown, sumOf, classifyBet, MIN_EACH } from "../src/v2/chipMath.js";

const S = { sb: 10, blindUp: 8, startChips: 1000, buyInEuro: 10 };
const EMPTY = {
  screen: "start", players: [], dealer: 0, phase: 0, cur: 0, curBet: 0, minRaise: 0, handNum: 0,
  notice: "", runout: false, pots: [], potIdx: 0, winnersSel: [], handResult: "", announce: null,
};
function table(stacks) {
  const ps = stacks.map((chips, i) => ({
    id: i, name: "ABCDEFGHI"[i], noob: false, chips, buyIn: chips, out: false, away: false, gone: false, ...fresh({}),
  }));
  return beginHand({ ...EMPTY, players: ps }, ps, 0, 1, S);
}
const act = (st, kind, amount) => applyAction(st, kind, amount, S);

describe("Chipwerte", () => {
  it("richten sich nach dem Small Blind", () => {
    expect(denominations(10)).toEqual([10, 50, 250, 1000, 5000, 10000]);
    expect(denominations(40)[0]).toBe(40);
  });

  it("ergeben immer genau den Stack", () => {
    for (const sb of [5, 10, 20, 40, 80, 160]) {
      for (const amount of [0, 7, 10, 95, 1000, 1005, 2345, 100000]) {
        expect(sumOf(breakDown(amount, denominations(sb)))).toBe(amount);
      }
    }
  });

  it("wechseln, damit man auch kleine Beträge setzen kann", () => {
    const chips = breakDown(10000, denominations(10));
    const byValue = Object.fromEntries(chips.map((c) => [c.value, c.count]));
    expect(byValue[10]).toBeGreaterThanOrEqual(MIN_EACH);
    expect(byValue[50]).toBeGreaterThanOrEqual(MIN_EACH);
    expect(byValue[250]).toBeGreaterThanOrEqual(MIN_EACH);
  });

  it("legen Unrundes als eigenen Rest-Chip daneben", () => {
    const chips = breakDown(1005, denominations(10));
    expect(chips[0]).toEqual({ value: 5, count: 1, rest: true });
  });

  it("sind von klein nach groß sortiert", () => {
    const values = breakDown(3000, denominations(10)).map((c) => c.value);
    expect(values).toEqual([...values].sort((a, b) => a - b));
  });
});

describe("Gewählte Chips → Aktion", () => {
  // A ist UTG, offener Einsatz 20 (BB), Mindesterhöhung auf 40
  const st = table([1000, 1000, 1000]);

  it("nichts gewählt", () => {
    expect(classifyBet(st, 0)).toEqual({ error: "empty" });
  });
  it("genau der Mitgehbetrag ist ein Call", () => {
    expect(classifyBet(st, 20)).toEqual({ kind: "call" });
  });
  it("zu wenig zum Mitgehen", () => {
    expect(classifyBet(st, 10)).toEqual({ error: "toCall", need: 20 });
  });
  it("zwischen Call und Mindesterhöhung", () => {
    expect(classifyBet(st, 30)).toMatchObject({ error: "minRaise", need: 40 });
  });
  it("ab der Mindesterhöhung ein Raise auf den Gesamtbetrag", () => {
    expect(classifyBet(st, 40)).toEqual({ kind: "raise", amount: 40, allIn: false });
    expect(classifyBet(st, 250)).toEqual({ kind: "raise", amount: 250, allIn: false });
  });
  it("alle Chips sind All-In", () => {
    expect(classifyBet(st, 1000)).toEqual({ kind: "raise", amount: 1000, allIn: true });
  });
  it("mehr als man hat", () => {
    expect(classifyBet(st, 1010).error).toBe("rule");
  });

  it("zählt, was schon vor einem liegt (Small Blind)", () => {
    let s = act(st, "call"); // A callt, B (SB, 10 drin) ist dran
    expect(classifyBet(s, 10)).toEqual({ kind: "call" });
    expect(classifyBet(s, 30)).toEqual({ kind: "raise", amount: 40, allIn: false });
  });

  it("kurzes All-In zum Mitgehen ist ein Call", () => {
    const s = act(table([1000, 50, 1000]), "raise", 100); // B (SB) hat danach nur 40
    expect(s.players[s.cur].name).toBe("B");
    const left = s.players[s.cur].chips;
    expect(classifyBet(s, left)).toEqual({ kind: "call" });
  });

  it("Z1: nach kurzem All-In nur Call oder Fold, auch mit Chips", () => {
    let s = act(table([1000, 1000, 130]), "raise", 100);
    s = act(s, "call");
    s = act(s, "raise", 130); // kurzes All-In von C
    expect(s.players[s.cur].name).toBe("A");
    expect(classifyBet(s, 30)).toEqual({ kind: "call" });
    expect(classifyBet(s, 200)).toMatchObject({ error: "rule" });
  });

  it("jede erlaubte Aktion besteht auch die Prüfung des Rechenkerns", () => {
    for (let sum = 1; sum <= 1000; sum += 7) {
      const r = classifyBet(st, sum);
      if (r.kind === "raise") expect(validateAction(st, "raise", r.amount)).toBeNull();
      if (r.kind === "call") expect(validateAction(st, "call")).toBeNull();
    }
  });
});
