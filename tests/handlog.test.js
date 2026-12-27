import { describe, it, expect } from "vitest";
import * as engine from "../supabase/functions/_shared/engine.js";
import { recordHand, withHandLog, chipsBalance, startLog } from "../supabase/functions/_shared/handlog.js";

const S = { sb: 10, blindUp: 0, startChips: 1000, buyInEuro: 10 };
let clock = 1000;
const tick = () => (clock += 1500);

function start(rows) {
  const g = engine.startGame({}, rows.map((r, i) => (typeof r === "string" ? { name: r } : { name: `P${i}`, ...r })), S, 0);
  return withHandLog(null, g, { action: "start" }, tick());
}
// Ein Zug wie am Server: neuer Stand plus Protokoll
const act = (g, kind, amount) => withHandLog(g, engine.applyAction(g, kind, amount, S), { action: "act", kind, amount }, tick());
const toCall = (g) => g.curBet - g.players[g.cur].bet;
function playToShowdown(g) {
  for (let i = 0; i < 40 && g.screen === "play"; i++) g = act(g, toCall(g) > 0 ? "call" : "check");
  return g;
}
const award = (g, winners) => withHandLog(g, engine.awardPot({ ...g, winnersSel: winners }), { action: "award" }, tick());

describe("Hand-Protokoll", () => {
  it("neue Hand: Handnummer, Blinds, Beteiligte mit Position und Stack", () => {
    const g = start(["Lea", "Mia", "Tom"]);
    const log = g.handLog;
    expect(log).toMatchObject({ v: 1, hand: 1, blinds: { sb: 10, bb: 20 }, ended: false, showdown: false });
    expect(log.people).toHaveLength(3);
    expect(log.people.every((p) => p.stack === 1000)).toBe(true);
    expect(log.people.map((p) => p.pos).sort()).toEqual(["BB", "D", "SB"]);
    expect(log.moves.map((m) => [m.kind, m.amount])).toEqual([["blind", 10], ["blind", 20]]);
  });

  it("Fold-Sieg: Züge mit Phase und Zeit, Gewinner, kein Showdown, Chips-Summe passt", () => {
    let g = start(["Lea", "Mia", "Tom"]);
    g = act(g, "fold");
    g = act(g, "fold");
    const log = g.handLog;
    expect(g.screen).toBe("handEnd");
    expect(log.ended).toBe(true);
    expect(log.showdown).toBe(false);
    expect(log.moves.filter((m) => m.kind === "fold")).toHaveLength(2);
    expect(log.moves.every((m) => m.phase === 0 && m.at > 0)).toBe(true);
    expect(log.winners).toHaveLength(1);
    expect(log.winners[0].won).toBe(30);
    expect(chipsBalance(log)).toMatchObject({ ok: true, start: 3000, end: 3000 });
  });

  it("Split: Showdown, beide gewinnen die Hälfte", () => {
    let g = start(["Lea", "Mia"]);
    g = playToShowdown(g);
    expect(g.screen).toBe("showdown");
    expect(g.handLog.showdown).toBe(true);
    g = award(g, [g.players[0].id, g.players[1].id]);
    const log = g.handLog;
    expect(log.ended).toBe(true);
    expect(log.pots).toEqual([{ amt: 40, elig: [0, 1] }]);
    expect(log.winners.map((w) => w.won)).toEqual([20, 20]);
    expect(log.moves.some((m) => m.phase === 3)).toBe(true); // bis zum River
    expect(chipsBalance(log).ok).toBe(true);
  });

  it("Side Pot: kurzer All-in, zwei Pots, Rest zurück", () => {
    let g = start([{ name: "Kurz", chips: 100 }, { name: "Mia", chips: 1000 }, { name: "Tom", chips: 1000 }]);
    // wer zuerst dran ist, geht all-in bzw. raist hoch; die anderen gehen mit
    for (let i = 0; i < 40 && g.screen === "play"; i++) {
      const p = g.players[g.cur];
      if (p.name === "Kurz" && toCall(g) >= 0 && !p.allIn) g = act(g, "raise", p.bet + p.chips);
      else if (g.phase === 1 && p.name === "Mia" && toCall(g) === 0) g = act(g, "raise", p.bet + 200);
      else g = act(g, toCall(g) > 0 ? "call" : "check");
    }
    expect(g.screen).toBe("showdown");
    const log = g.handLog;
    expect(log.pots.length).toBe(2);
    expect(log.pots[0].elig).toHaveLength(3);
    expect(log.moves.some((m) => m.kind === "allIn" && m.id === 0)).toBe(true);
    const kurz = 0, mia = 1;
    g = award(g, [kurz]);
    g = award(g, [mia]);
    expect(g.handLog.winners.map((w) => w.id).sort()).toEqual([kurz, mia]);
    expect(chipsBalance(g.handLog).ok).toBe(true);
  });

  it("Uhr abgelaufen: Zug als Timeout markiert", () => {
    let g = start(["Lea", "Mia", "Tom"]);
    const kind = toCall(g) > 0 ? "fold" : "check";
    g = withHandLog(g, engine.applyAction(g, kind, undefined, S), { action: "timeout" }, tick());
    const last = g.handLog.moves.at(-1);
    expect(last).toMatchObject({ kind, timeout: true });
  });

  it("Verlassen mitten in der Hand: als eigener Zug, Hand geht richtig zu Ende", () => {
    let g = start(["Lea", "Mia", "Tom"]);
    const leaver = g.players.find((p, i) => i !== g.cur && !p.folded);
    g = withHandLog(g, engine.removePlayer(g, leaver.id, S), { action: "leave" }, tick());
    expect(g.handLog.moves.at(-1)).toMatchObject({ id: leaver.id, kind: "leave" });
    g = act(g, "fold");
    expect(g.screen).toBe("handEnd");
    expect(g.handLog.ended).toBe(true);
    expect(chipsBalance(g.handLog).ok).toBe(true);
  });

  it("Undo: das Protokoll steckt im Spielstand und geht mit zurück", () => {
    const g0 = start(["Lea", "Mia", "Tom"]);
    const g1 = act(g0, "call");
    expect(g1.handLog.moves).toHaveLength(3);
    // Undo stellt den alten Spielstand wieder her – samt Protokoll
    const undone = JSON.parse(JSON.stringify(g0));
    expect(undone.handLog.moves).toHaveLength(2);
    const g2 = act(undone, "fold");
    expect(g2.handLog.moves.map((m) => m.kind)).toEqual(["blind", "blind", "fold"]);
  });

  it("nächste Hand beginnt ein neues Protokoll, doppelter Stand ändert nichts", () => {
    let g = start(["Lea", "Mia"]);
    g = act(g, "fold");
    const ended = g.handLog;
    const same = recordHand(ended, g, g, { action: "ready" }, tick());
    expect(same).toEqual(ended);
    g = withHandLog(g, engine.nextHand(g, S), { action: "nextHand" }, tick());
    expect(g.handLog.hand).toBe(2);
    expect(g.handLog.ended).toBe(false);
  });

  it("Rechenkern bleibt unverändert: Protokoll ist nur ein Zusatzfeld", () => {
    const g = start(["Lea", "Mia"]);
    const plain = engine.applyAction(g, "call", undefined, S);
    expect(plain.handLog).toEqual(g.handLog); // engine reicht das Feld nur durch
    expect(startLog(plain, 0).hand).toBe(1);
  });
});

import { handJustEnded, handsToKeep } from "../supabase/functions/_shared/handlog.js";

describe("Hand-Protokoll speichern (S2)", () => {
  it("fertig geworden: genau einmal", () => {
    let g = start(["Lea", "Mia"]);
    const before = g;
    g = act(g, "fold");
    expect(handJustEnded(before, g)).toBe(true);
    const again = withHandLog(g, { ...g, players: g.players.map((p) => ({ ...p })) }, { action: "ready" }, tick());
    expect(handJustEnded(g, again)).toBe(false); // gleicher Stand noch einmal: nicht doppelt
  });
  it("Undo schreibt nichts dazu und sagt, welche Hände bleiben", () => {
    let g = start(["Lea", "Mia"]);
    const inHand1 = g;
    g = act(g, "fold");                       // Hand 1 fertig
    const end1 = g;
    g = withHandLog(g, engine.nextHand(g, S), { action: "nextHand" }, tick()); // Hand 2 läuft
    expect(withHandLog(g, end1, { action: "undo" }, tick())).toBe(end1);
    expect(handsToKeep(end1)).toBe(1);   // zurück ins Hand-Ende von 1: Hand 1 bleibt
    expect(handsToKeep(inHand1)).toBe(0); // zurück mitten in Hand 1: auch Hand 1 weg
    expect(handsToKeep(g)).toBe(1);
  });
  it("Tisch von vor dem Update: Protokoll beginnt erst mit der nächsten Hand", () => {
    const old = engine.startGame({}, [{ name: "Lea" }, { name: "Mia" }, { name: "Tom" }], S, 0); // ohne handLog
    let g = act(old, "call");
    expect(g.handLog).toBe(null);
    for (let i = 0; i < 40 && g.screen === "play"; i++) g = act(g, "fold");
    expect(g.handLog).toBe(null);
    g = withHandLog(g, engine.nextHand(g, S), { action: "nextHand" }, tick());
    expect(g.handLog.hand).toBe(2);
    expect(g.handLog.moves.filter((m) => m.kind === "blind")).toHaveLength(2);
  });
});
