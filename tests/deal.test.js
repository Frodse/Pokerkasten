// Version 3, Schritt 3, Punkt 1: Anzeige beim Aufdecken (Bildschirm "deal").
// Die Regeln (wer darf „Liegt“ tippen) kommen aus dem Rechenkern, hier wird
// nur geprüft, was die Handys daraus zeigen.
import { describe, it, expect } from "vitest";
import { fresh, beginHand, applyAction, removePlayer } from "../supabase/functions/_shared/engine.js";
import { dealView } from "../src/dealView.js";
import { common as C, v3 as T } from "../src/text/de.js";

const S = { sb: 10, blindUp: 0, startChips: 1000, buyInEuro: 10, dealStep: true };
const EMPTY = {
  screen: "start", players: [], dealer: 0, phase: 0, cur: 0, curBet: 0, minRaise: 0, handNum: 0,
  notice: "", runout: false, pots: [], potIdx: 0, winnersSel: [], handResult: "", announce: null,
};
function flop() {
  const ps = ["Lea", "Ben", "Cem"].map((name, i) => ({
    id: i, name, noob: false, chips: 1000, buyIn: 1000, color: "seat-red", out: false, away: false, gone: false, ...fresh({}),
  }));
  let g = beginHand({ ...EMPTY, players: ps }, ps, 0, 1, S); // Lea ist Dealer
  for (const kind of ["call", "call", "check"]) g = applyAction(g, kind, undefined, S);
  return g;
}

describe("Anzeige beim Aufdecken", () => {
  it("außerhalb des Aufdeckens nichts", () => {
    const g = flop();
    expect(dealView({ ...g, screen: "play" }, g.players[0], 0, 0)).toBe(null);
  });
  it("der Dealer leuchtet und darf sofort tippen", () => {
    const g = flop();
    const d = dealView(g, g.players[0], 1000, 1000);
    expect(d).toMatchObject({ phase: 1, dealerName: "Lea", iDeal: true, may: true, waitLeft: 0 });
  });
  it("die anderen warten 10 s, dann dürfen sie auch", () => {
    const g = flop();
    expect(dealView(g, g.players[1], 1000, 4000)).toMatchObject({ iDeal: false, may: false, waitLeft: 7000 });
    expect(dealView(g, g.players[1], 1000, 11000)).toMatchObject({ iDeal: false, may: true, waitLeft: 0 });
  });
  it("ohne bekannten Beginn (alter Stand) darf jeder", () => {
    const g = flop();
    expect(dealView(g, g.players[2], null, 5000).may).toBe(true);
  });
  it("Dealer gegangen: niemand leuchtet, alle dürfen sofort", () => {
    const g = removePlayer(flop(), 0, S);
    expect(g.screen).toBe("deal");
    expect(dealView(g, g.players[1], 1000, 1000)).toMatchObject({ iDeal: false, may: true, dealerGone: true });
  });
  it("Zuschauer (nicht am Tisch) dürfen nie", () => {
    const g = flop();
    expect(dealView(g, null, 0, 99999).may).toBe(false);
  });
  it("Texte für Flop, Turn und River", () => {
    expect([1, 2, 3].map(T.dealYou)).toEqual(["Decke 3 Karten auf", "Decke die 4. Karte auf", "Decke die 5. Karte auf"]);
    expect(T.dealOther("Lea")).toBe("Lea deckt auf");
    expect(T.dealButton).toBe("Liegt");
    expect([1, 2, 3].map((p) => C.dealOther("Lea", p))).toEqual(["Lea deckt 3 Karten auf.", "Lea deckt die 4. Karte auf.", "Lea deckt die 5. Karte auf."]);
    expect(C.dealYou(1)).toBe("Du bist Dealer: Decke 3 Karten auf.");
    expect(C.dealButton).toBe("Liegt");
  });
});
