import { describe, it, expect } from "vitest";
import * as engine from "../supabase/functions/_shared/engine.js";
import { carryReady, mayQueueRebuy, queueRebuy, unqueueRebuy, applyQueuedRebuys } from "../supabase/functions/_shared/flow.js";

const SETTINGS = { sb: 10, blindUp: 0, startChips: 1000, beerEvery: 0 };
const EMPTY = {
  screen: "start", players: [], dealer: 0, phase: 0, cur: 0, curBet: 0, minRaise: 0, handNum: 0,
  notice: "", runout: false, pots: [], potIdx: 0, winnersSel: [], handResult: "", announce: null,
};
const table = (n) => {
  const g = engine.startGame(EMPTY, Array.from({ length: n }, (_, i) => ({ name: `P${i}` })), SETTINGS, 0.1);
  return { ...g, players: g.players.map((p) => ({ ...p, uid: `u${p.id}` })) };
};
const atEnd = (g, patch = {}) => ({ ...g, screen: "handEnd", players: g.players.map((p) => ({ ...p, ...(patch[p.uid] ?? {}) })) });

describe("UX P3.9: „Stimmt“ zählt als „Bereit“", () => {
  it("wer zugestimmt hat, ist bereit, wer vorgeschlagen hat, nicht", () => {
    const g = atEnd(table(4));
    const vote = { kind: "award", by: "u0", yes: ["u0", "u1", "u2"], handNum: g.handNum };
    expect(carryReady(vote, g)).toEqual({ kind: "ready", handNum: g.handNum, yes: ["u1", "u2"] });
  });
  it("wären alle bereit, gilt keiner als bereit (Hand-Ende wird nicht übersprungen)", () => {
    const g = atEnd(table(3), { u0: { out: true, chips: 0 } });
    const vote = { kind: "award", by: "u0", yes: ["u0", "u1", "u2"], handNum: g.handNum };
    expect(carryReady(vote, g)).toBeNull();
  });
  it("Ausgeschiedene und Pausierte zählen nicht", () => {
    const g = atEnd(table(5), { u1: { out: true, chips: 0 }, u2: { away: true } });
    const vote = { kind: "award", by: "u0", yes: ["u0", "u1", "u2", "u3"], handNum: g.handNum };
    expect(carryReady(vote, g).yes).toEqual(["u3"]);
  });
  it("nur am Hand-Ende", () => {
    const g = table(3);
    expect(carryReady({ kind: "award", by: "u0", yes: ["u1"] }, g)).toBeNull();
  });
});

describe("UX P3.5: Rebuy vormerken", () => {
  it("nur wer raus ist, nur während der Hand", () => {
    const g = table(3);
    const out = { ...g.players[0], out: true, chips: 0 };
    expect(mayQueueRebuy(g, out)).toBe(true);
    expect(mayQueueRebuy(g, g.players[1])).toBe(false);
    expect(mayQueueRebuy({ ...g, screen: "handEnd" }, out)).toBe(false);
  });
  it("vormerken ersetzt, zurücknehmen löscht", () => {
    let q = queueRebuy([], "u0", 500);
    q = queueRebuy(q, "u0", 1000);
    expect(q).toEqual([{ uid: "u0", chips: 1000 }]);
    expect(unqueueRebuy(q, "u0")).toEqual([]);
  });
  it("am Hand-Ende gebucht, mit Einkauf wie RB1", () => {
    const g = atEnd(table(3), { u0: { out: true, chips: 0 } });
    const { game, queue } = applyQueuedRebuys(g, [{ uid: "u0", chips: 800 }], SETTINGS);
    const p = game.players.find((x) => x.uid === "u0");
    expect(p.out).toBe(false);
    expect(p.chips).toBe(800);
    expect(p.buyIn).toBe(g.players[0].buyIn + 800);
    expect(queue).toEqual([]);
  });
  it("während der Hand bleibt die Vormerkung liegen", () => {
    const g = table(3);
    const q = [{ uid: "u0", chips: 800 }];
    expect(applyQueuedRebuys(g, q, SETTINGS)).toEqual({ game: g, queue: q });
  });
  it("wer nicht mehr raus ist (Undo, schon Rebuy), bekommt nichts", () => {
    const g = atEnd(table(3));
    const { game } = applyQueuedRebuys(g, [{ uid: "u0", chips: 800 }], SETTINGS);
    expect(game.players[0].chips).toBe(g.players[0].chips);
  });
});
