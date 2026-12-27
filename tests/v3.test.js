// Version 3 (v3/konzept.md): Rechnung hinter dem Spielbildschirm. Prüft nur
// Darstellung und Übersetzung in Aktionen; die Regeln kommen aus dem Rechenkern.
import { describe, it, expect } from "vitest";
import { fresh, beginHand, applyAction, potBet, validateAction } from "../supabase/functions/_shared/engine.js";
import {
  SLOTS, seatsFrom, cardsShown, nextUp, raiseRange, quickStops, snapRaise, stepRaise, seatTag, lastEvent, potShares, stripeOf,
} from "../src/v3/betMath.js";

const S = { sb: 10, blindUp: 0, startChips: 1000, buyInEuro: 10 };
const EMPTY = {
  screen: "start", players: [], dealer: 0, phase: 0, cur: 0, curBet: 0, minRaise: 0, handNum: 0,
  notice: "", runout: false, pots: [], potIdx: 0, winnersSel: [], handResult: "", announce: null,
};
function table(stacks, { dealer = 0, hand = 1, settings = S } = {}) {
  const ps = stacks.map((chips, i) => ({
    id: i, name: "ABCDEFGHI"[i], noob: false, chips, buyIn: chips, color: "seat-red", out: false, away: false, gone: false, ...fresh({}),
  }));
  return beginHand({ ...EMPTY, players: ps }, ps, dealer, hand, settings);
}
const act = (st, kind, amount, settings = S) => applyAction(st, kind, amount, settings);
const run = (st, moves) => moves.reduce((g, [kind, amount]) => act(g, kind, amount), st);
const keys = (stops) => stops.map((s) => s.key);

describe("Sitzordnung", () => {
  it("hat für 1 bis 8 andere genau so viele Plätze", () => {
    for (let n = 1; n <= 8; n++) expect(SLOTS[n]).toHaveLength(n);
  });

  it("beginnt links unten mit dem Nächsten im Uhrzeigersinn", () => {
    const g = table(Array(5).fill(1000));
    const seats = seatsFrom(g.players, 2);
    expect(seats.map((s) => s.idx)).toEqual([3, 4, 0, 1]);
    expect([seats[0].x, seats[0].y]).toEqual(SLOTS[4][0]);
  });

  it("passt für 2 bis 9 Spieler, von jedem Platz aus", () => {
    for (let n = 2; n <= 9; n++) {
      const g = table(Array(n).fill(1000));
      for (let me = 0; me < n; me++) {
        const seats = seatsFrom(g.players, me);
        expect(seats).toHaveLength(n - 1);
        expect(seats.every((s) => Number.isFinite(s.x) && Number.isFinite(s.y))).toBe(true);
        expect(seats.some((s) => s.idx === me)).toBe(false);
      }
    }
  });

  it("lässt Ausgeschiedene und Gegangene weg", () => {
    const g = table([1000, 1000, 1000, 1000]);
    const ps = g.players.map((p, i) => (i === 1 ? { ...p, out: true } : i === 3 ? { ...p, gone: true } : p));
    expect(seatsFrom(ps, 0).map((s) => s.idx)).toEqual([2]);
  });

  it("zeigt Ausgeschiedene am Hand-Ende (für den Rebuy), Gegangene nie", () => {
    const g = table([1000, 1000, 1000, 1000]);
    const ps = g.players.map((p, i) => (i === 1 ? { ...p, out: true } : i === 3 ? { ...p, gone: true } : p));
    expect(seatsFrom(ps, 0, true).map((s) => s.idx)).toEqual([1, 2]);
  });
});

describe("Karten und Reihenfolge", () => {
  it("zeigt je Straße 0, 3, 4, 5 offene Karten", () => {
    expect([0, 1, 2, 3].map(cardsShown)).toEqual([0, 3, 4, 5]);
  });

  it("weiß, wer nach dem aktuellen Zug dran ist", () => {
    const g = table(Array(4).fill(1000)); // Dealer 0, SB 1, BB 2, dran: 3
    expect(g.cur).toBe(3);
    expect(nextUp(g)).toBe(0);
  });
});

describe("Schnellwahl", () => {
  it("vor dem Flop ohne Raise: Min, 3 BB, 5 BB, All-in", () => {
    const g = table(Array(5).fill(1000));
    const stops = quickStops(g, S);
    expect(keys(stops)).toEqual(["min", "bb3", "bb5", "allIn"]);
    expect(stops.map((s) => s.to)).toEqual([40, 60, 100, 1000]);
  });

  it("nach dem Flop: Min, bis zu zwei Pot-Größen über potBet, All-in", () => {
    // alle callen, Flop, erster setzt 60, Nächster ist dran
    let g = run(table(Array(4).fill(1000)), [["call"], ["call"], ["call"], ["check"]]);
    expect(g.phase).toBe(1);
    g = act(g, "raise", 60);
    const stops = quickStops(g, S);
    expect(stops[0]).toEqual({ key: "min", to: 120 });
    expect(stops).toHaveLength(4);
    expect(stops[3]).toEqual({ key: "allIn", to: 980 }); // 20 schon vor dem Flop gezahlt
    for (const s of stops.slice(1, 3)) {
      const f = { halfPot: 0.5, pot: 1, pot2: 2, pot4: 4 }[s.key];
      expect(s.to).toBe(potBet(g, f, S)); // Z8 unverändert
    }
    // jeder größer als der vorige
    stops.reduce((prev, s) => { expect(s.to).toBeGreaterThan(prev); return s.to; }, 0);
  });

  it("lässt Pot-Größen weg, die nicht unter All-in liegen", () => {
    let g = run(table([1000, 1000, 1000, 150]), [["call"], ["call"], ["call"], ["check"]]);
    // auf dem Flop: Spieler 3 mit 130 hinter sich
    while (g.players[g.cur].id !== 3) g = act(g, "check");
    const stops = quickStops(g, S);
    expect(stops.every((s) => s.to <= 130)).toBe(true);
    expect(stops[stops.length - 1]).toEqual({ key: "allIn", to: 130 });
  });

  it("ist leer, wenn nach einem kurzen All-in nicht erhöht werden darf (Z1)", () => {
    // 0 Dealer, 1 SB, 2 BB, 3 mit 50: 3 callt, 0 erhöht auf 40, ... kurzer All-in von 3
    let g = table([1000, 1000, 1000, 50], { dealer: 0 });
    g = run(g, [["call"], ["call"], ["call"], ["check"]]); // Flop
    g = act(g, "raise", 20);  // SB setzt 20
    g = act(g, "call");       // BB callt
    g = act(g, "raise", 30);  // Spieler 3: All-in 30, kein voller Raise
    g = act(g, "call");       // Dealer callt 30
    expect(g.players[g.cur].id).toBe(1); // SB muss nachziehen
    expect(quickStops(g, S)).toEqual([]);
    expect(validateAction(g, "raise", 60)).not.toBeNull();
  });
});

describe("Betrag einrasten", () => {
  const g = table(Array(5).fill(1000)); // curBet 20, Min 40

  it("geht in Schritten des Small Blinds", () => {
    expect(snapRaise(g, 10, 77)).toBe(80);
    expect(snapRaise(g, 10, 233)).toBe(230);
  });

  it("fällt unter dem Minimum auf Call zurück oder rastet auf Min ein", () => {
    expect(snapRaise(g, 10, 20)).toBeNull();
    expect(snapRaise(g, 10, 25)).toBeNull();
    expect(snapRaise(g, 10, 33)).toBe(40);
  });

  it("wird knapp am Stack zum All-in", () => {
    expect(snapRaise(g, 10, 996)).toBe(1000);
    expect(snapRaise(g, 10, 1200)).toBe(1000);
  });

  it("−/+ in Schritten des aktuellen Small Blinds, auch wenn die Blinds steigen", () => {
    expect(stepRaise(g, 10, null, 1)).toBe(40);
    expect(stepRaise(g, 10, 40, 1)).toBe(50);
    expect(stepRaise(g, 10, 50, -1)).toBe(40);
    expect(stepRaise(g, 10, 40, -1)).toBeNull();
    expect(stepRaise(g, 10, null, -1)).toBeNull();
    const S2 = { ...S, blindUp: 2 };
    const h = table(Array(5).fill(5000), { hand: 5, settings: S2 }); // Blinds 40/80
    expect(raiseRange(h)).toEqual({ min: 160, max: 5000 });
    expect(stepRaise(h, 40, 160, 1)).toBe(200);
    expect(stepRaise(h, 40, 200, -1)).toBe(160);
  });

  it("ergibt immer ein Ziel, das der Rechenkern annimmt", () => {
    for (let v = 21; v <= 1000; v += 7) {
      const to = snapRaise(g, 10, v);
      if (to !== null) expect(validateAction(g, "raise", to)).toBeNull();
    }
  });
});

describe("Marken am Sitz und letzte Aktion", () => {
  it("zeigt vor dem Flop die Blinds als Betrag", () => {
    const g = table(Array(4).fill(1000));
    expect(seatTag(g, g.players[1])).toEqual({ kind: "blind", amount: 10 });
    expect(seatTag(g, g.players[2])).toEqual({ kind: "blind", amount: 20 });
    expect(seatTag(g, g.players[3])).toBeNull();
    expect(lastEvent(g)).toEqual({ kind: "deal", id: 0 });
  });

  it("nennt nach dem Flop den ersten Einsatz Bet, den nächsten Raise", () => {
    let g = run(table(Array(4).fill(1000)), [["call"], ["call"], ["call"], ["check"]]);
    const bettor = g.players[g.cur].id;
    g = act(g, "raise", 60);
    expect(seatTag(g, g.players[bettor])).toEqual({ kind: "bet", amount: 60 });
    expect(lastEvent(g)).toEqual({ kind: "bet", id: bettor, amount: 60 });
    const raiser = g.players[g.cur].id;
    g = act(g, "raise", 180);
    expect(seatTag(g, g.players[raiser])).toEqual({ kind: "raise", amount: 180 });
    expect(seatTag(g, g.players[bettor])).toEqual({ kind: "bet", amount: 60 });
    const caller = g.players[g.cur].id;
    g = act(g, "call");
    expect(seatTag(g, g.players[caller])).toEqual({ kind: "call", amount: 180 });
    const folder = g.players[g.cur].id;
    g = act(g, "fold");
    expect(seatTag(g, g.players[folder])).toEqual({ kind: "fold" });
    expect(lastEvent(g)).toEqual({ kind: "fold", id: folder });
  });

  it("vor dem Flop ist jede Erhöhung ein Raise, All-in heißt All-in", () => {
    let g = table([1000, 1000, 1000, 300]);
    g = act(g, "raise", 300); // Spieler 3 All-in
    expect(seatTag(g, g.players[3])).toEqual({ kind: "allIn", amount: 300 });
    expect(lastEvent(g)).toEqual({ kind: "allIn", id: 3, amount: 300 });
  });

  it("zeigt Aktionen einer früheren Straße nicht mehr", () => {
    const g = run(table(Array(3).fill(1000)), [["call"], ["call"], ["check"]]);
    expect(g.phase).toBe(1);
    expect(lastEvent(g)).toBeNull();
    expect(g.players.every((p) => seatTag(g, p) === null)).toBe(true);
  });
});

describe("Pot-Rolle", () => {
  it("hat für jeden Einzahler mindestens einen Chip", () => {
    const g = table([1000, 1000, 1000]);
    const shares = potShares(g.players);
    expect(shares.map((s) => s.id)).toEqual([1, 2]);
    expect(shares.every((s) => s.count >= 1)).toBe(true);
    expect(potShares(g.players.map((p) => ({ ...p, contrib: 0 })))).toEqual([]);
  });

  it("nimmt auf hellen Sitzfarben dunkle Streifen", () => {
    expect(stripeOf("seat-yellow")).toBe("#4A3A1E");
    expect(stripeOf("seat-chalk")).toBe("#4A3A1E");
    expect(stripeOf("seat-red")).toBe("#F3EBDD");
  });
});
