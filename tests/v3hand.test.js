// Version 3 (v3/konzept.md), Schritt 2: Rechnung hinter Showdown und
// Hand-Ende. Die Hände spielt der echte Rechenkern, geprüft wird nur, was
// angezeigt wird.
import { describe, it, expect } from "vitest";
import { fresh, beginHand, applyAction, awardPot } from "../supabase/functions/_shared/engine.js";
import { uncalled, contribsOf, isFoldWin, contested, splitPot, handOutcome, nextDealer } from "../src/v3/handMath.js";
import { v3 as T } from "../src/text/de.js";

const S = { sb: 10, blindUp: 0, startChips: 1000, buyInEuro: 10 };
const EMPTY = {
  screen: "start", players: [], dealer: 0, phase: 0, cur: 0, curBet: 0, minRaise: 0, handNum: 0,
  notice: "", runout: false, pots: [], potIdx: 0, winnersSel: [], handResult: "", announce: null,
};
function table(stacks, dealer = 0) {
  const ps = stacks.map((chips, i) => ({
    id: i, name: "ABCDEFGHI"[i], noob: false, chips, buyIn: chips, color: "seat-red", out: false, away: false, gone: false, ...fresh({}),
  }));
  return beginHand({ ...EMPTY, players: ps }, ps, dealer, 1, S);
}
const run = (st, moves) => moves.reduce((g, [kind, amount]) => applyAction(g, kind, amount, S), st);
// bis zum Showdown durchchecken bzw. callen
function checkDown(g) {
  while (g.screen === "play") {
    const p = g.players[g.cur];
    g = applyAction(g, g.curBet > p.bet ? "call" : "check", undefined, S);
  }
  return g;
}
// wie der Server (awardWith): Gewinner je umkämpftem Pot, Rest-Pots von selbst
function award(g, ...winners) {
  for (const w of winners) g = awardPot({ ...g, winnersSel: w });
  while (g.screen === "showdown") g = awardPot({ ...g, winnersSel: g.pots[g.potIdx].elig });
  return g;
}

describe("Nicht gecallter Rest", () => {
  it("ist, was der Höchste mehr gesetzt hat als der Zweite", () => {
    expect(uncalled({ 0: 800, 1: 300, 2: 20 })).toEqual({ id: 0, amt: 500 });
    expect(uncalled({ 0: 300, 1: 300 })).toBeNull();
    expect(uncalled({})).toBeNull();
  });
});

describe("Pots im Showdown", () => {
  it("nennt einen einzelnen Pot nur „Pot“, mehrere Main und Side Pot", () => {
    expect(contested([{ amt: 60, elig: [0, 1] }]).map((p) => p.label)).toEqual([null]);
    expect(contested([{ amt: 600, elig: [0, 1, 2] }, { amt: 400, elig: [1, 2] }, { amt: 200, elig: [2] }]).map((p) => p.label))
      .toEqual(["main", 1]);
    expect(T.whoWinsPot("main")).toBe("Wer gewinnt den Main Pot?");
    expect(T.potName(2)).toBe("Side Pot 2");
  });

  it("teilt wie awardPot: Restchips ab links vom Dealer", () => {
    const g = table([1000, 1000, 1000]);
    expect(splitPot(61, [0, 1], g.players, 0)).toEqual({ 1: 31, 0: 30 });
    expect(splitPot(61, [0, 1], g.players, 1)).toEqual({ 0: 31, 1: 30 });
  });
});

describe("Ergebnis am Hand-Ende", () => {
  it("ein Gewinner", () => {
    const sd = checkDown(table([1000, 1000, 1000]));
    expect(sd.screen).toBe("showdown");
    const before = contribsOf(sd.players);
    const end = award(sd, [1]);
    const o = handOutcome(end, before);
    expect(o.foldWin).toBe(false);
    expect(o.results).toEqual([{ ids: [1], amt: 60, label: null }]);
    expect(o.back).toBeNull();
    expect(o.total).toBe(60);
    expect(T.won(["B"], 60)).toBe("B gewinnt 60");
    expect(T.won([null], 60)).toBe("Du gewinnst 60");
  });

  it("Split desselben Pots: „teilen“", () => {
    const sd = checkDown(table([1000, 1000, 1000]));
    const o = handOutcome(award(sd, [0, 1]), contribsOf(sd.players));
    expect(o.results).toEqual([{ ids: [0, 1], amt: 60, label: null }]);
    expect(T.won([null, "B"], 60)).toBe("Du und B teilen 60");
    expect(T.won(["A", "B", null], 90)).toBe("A, B und du teilen 90");
  });

  it("mehrere Pots: Ergebnis je Pot", () => {
    // A all-in 200, B und C callen; auf dem Flop setzt B 300, C callt
    let g = run(table([200, 1000, 1000]), [["raise", 200], ["call"], ["call"]]);
    expect(g.phase).toBe(1);
    g = checkDown(run(g, [["raise", 300], ["call"]]));
    expect(g.pots).toEqual([{ amt: 600, elig: [0, 1, 2] }, { amt: 600, elig: [1, 2] }]);
    const o = handOutcome(award(g, [0], [2]), contribsOf(g.players));
    expect(o.results).toEqual([{ ids: [0], amt: 600, label: "main" }, { ids: [2], amt: 600, label: 1 }]);
    expect(T.potLine(1, T.won([null], 600))).toBe("Side Pot: Du gewinnst 600.");
  });

  it("derselbe Gewinner in allen Pots: eine Zeile mit allem", () => {
    let g = run(table([200, 1000, 1000]), [["raise", 200], ["call"], ["call"]]);
    g = checkDown(run(g, [["raise", 300], ["call"]]));
    const o = handOutcome(award(g, [2], [2]), contribsOf(g.players));
    expect(o.results).toEqual([{ ids: [2], amt: 1200, label: null }]);
  });

  it("wer nur seinen Rest zurückbekommt, ist kein Gewinner", () => {
    // A erhöht auf 800, B callt all-in 300, C foldet: 500 von A gehen zurück
    const sd = run(table([1000, 300, 1000]), [["raise", 800], ["call"], ["fold"]]);
    expect(sd.screen).toBe("showdown");
    const before = contribsOf(sd.players);
    const bWins = handOutcome(award(sd, [1]), before);
    expect(bWins.results).toEqual([{ ids: [1], amt: 620, label: null }]);
    expect(bWins.back).toEqual({ id: 0, amt: 500 });
    expect(bWins.won).toEqual({ 1: 620 });
    expect(T.back(500, null)).toBe("500 gehen zurück an dich.");
    const aWins = handOutcome(award(sd, [0]), before);
    expect(aWins.results).toEqual([{ ids: [0], amt: 620, label: null }]);
    expect(aWins.won).toEqual({ 0: 620 });
  });

  it("Chips von Gefoldeten im obersten Pot sind ein Gewinn, nur der Überschuss geht zurück", () => {
    // C all-in 200, A und B gehen auf 600; Flop: B setzt 400, A foldet
    let g = run(table([1000, 1000, 200]), [["raise", 600], ["call"], ["call"]]);
    g = run(g, [["raise", 400], ["fold"]]);
    expect(g.screen).toBe("showdown");
    const o = handOutcome(award(g, [2]), contribsOf(g.players));
    expect(o.back).toEqual({ id: 1, amt: 400 });
    expect(o.results).toEqual([{ ids: [2], amt: 600, label: null }, { ids: [1], amt: 800, label: null }]);
  });

  it("nach Neuladen (ohne gemerkte Einsätze) steht der Rest trotzdem da (P6 seit 27.12.2026)", () => {
    const sd = run(table([1000, 300, 1000]), [["raise", 800], ["call"], ["fold"]]);
    const o = handOutcome(award(sd, [1]), null);
    expect(o.back).toEqual({ id: 0, amt: 500 });
    expect(o.results).toEqual([{ ids: [1], amt: 620, label: null }]);
  });

  it("alter Spielstand (Server noch ohne P6): Rest wird wie bisher aus den Pots zurückgerechnet", () => {
    const sd = run(table([1000, 300, 1000]), [["raise", 800], ["call"], ["fold"]]);
    const end = award(sd, [1]);
    // So sah das Hand-Ende vorher aus: Rest-Pot 500 an A, kein Feld `returned`
    const old = { ...end, returned: undefined, pots: [{ amt: 620, elig: [0, 1] }, { amt: 500, elig: [0] }],
      players: end.players.map((p) => (p.id === 0 ? { ...p, won: 500 } : p)) };
    const o = handOutcome(old, { 0: 800, 1: 300, 2: 20 });
    expect(o.back).toEqual({ id: 0, amt: 500 });
    expect(o.won).toEqual({ 1: 620 });
    expect(handOutcome(old, null).back).toBeNull();
  });

  it("alle anderen gefoldet", () => {
    const start = table([1000, 1000, 1000]);
    const g = run(start, [["raise", 100], ["fold"]]);
    const before = contribsOf(g.players);
    const end = run(g, [["fold"]]);
    expect(end.screen).toBe("handEnd");
    expect(isFoldWin(end)).toBe(true);
    const o = handOutcome(end, before);
    expect(o.foldWin).toBe(true);
    expect(o.back).toEqual({ id: 0, amt: 80 });
    expect(o.results).toEqual([{ ids: [0], amt: 50, label: null }]);
  });

  it("passt nichts zusammen, kommt das Ergebnis je Spieler", () => {
    const sd = checkDown(table([1000, 1000, 1000]));
    const end = award(sd, [1]);
    const odd = { ...end, pots: [{ amt: 999, elig: [0, 1] }] };
    expect(handOutcome(odd, null).results).toEqual([{ ids: [1], amt: 60, label: null }]);
  });

  it("nennt, wer als Nächstes gibt", () => {
    const end = award(checkDown(table([1000, 1000, 1000])), [1]);
    expect(nextDealer(end)).toBe(1);
    const away = { ...end, players: end.players.map((p) => (p.id === 1 ? { ...p, away: true } : p)) };
    expect(nextDealer(away)).toBe(2);
  });
});
