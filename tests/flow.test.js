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

import { changeRules } from "../supabase/functions/_shared/flow.js";
describe("UX P5.3: Regeln im Spiel ändern (B1b)", () => {
  const base = { sb: 10, blindUp: 8, startChips: 1000, beerEvery: 3 };
  it("ohne Änderung bleibt B1", () => {
    expect(engine.blindsFor(17, base)).toEqual({ s: 40, b: 80 });
  });
  it("nur das Tempo ändern: die nächste Hand behält ihre Blinds, danach neues Tempo", () => {
    const s = changeRules(base, 20, { blindUp: 4 });
    expect(engine.blindsFor(21, s)).toEqual(engine.blindsFor(21, base)); // 40/80
    expect(engine.blindsFor(24, s).s).toBe(40);
    expect(engine.blindsFor(25, s).s).toBe(80);
    expect(engine.blindsFor(29, s).s).toBe(160);
  });
  it("frühere Hände rechnen wie vorher (Anzeige am Hand-Ende, Undo)", () => {
    const s = changeRules(base, 20, { blindUp: 2, nextSb: 100 });
    for (let h = 1; h <= 20; h++) expect(engine.blindsFor(h, s)).toEqual(engine.blindsFor(h, base));
    expect(engine.blindsFor(21, s).s).toBe(100);
  });
  it("Blinds der nächsten Hand direkt setzen, auch kleiner", () => {
    const s = changeRules(base, 30, { nextSb: 25 });
    expect(engine.blindsFor(31, s)).toEqual({ s: 25, b: 50 });
    expect(engine.blindsFor(39, s).s).toBe(50);
  });
  it("zweimal am selben Hand-Ende: frühere Hände bleiben unberührt", () => {
    const s = changeRules(changeRules(base, 20, { blindUp: 2 }), 20, { nextSb: 50 });
    expect(engine.blindsFor(20, s)).toEqual(engine.blindsFor(20, base));
    expect(engine.blindsFor(21, s).s).toBe(50);
    expect(engine.blindsFor(23, s).s).toBe(100);
  });
  it("zweite Änderung später baut auf der ersten auf", () => {
    const a = changeRules(base, 10, { nextSb: 50, blindUp: 0 });
    const b = changeRules(a, 15, { blindUp: 1 });
    expect(engine.blindsFor(12, b).s).toBe(50);
    expect(engine.blindsFor(16, b).s).toBe(50);
    expect(engine.blindsFor(17, b).s).toBe(100);
    expect(engine.blindsFor(5, b).s).toBe(10);
  });
  it("Getränkerunde ändern, unsinnige Werte abweisen", () => {
    expect(changeRules(base, 3, { beerEvery: 0 }).beerEvery).toBe(0);
    expect(changeRules(base, 3, { blindUp: -1 })).toMatch(/Blind/);
    expect(changeRules(base, 3, { nextSb: 0.5 })).toMatch(/Small Blind/);
  });
});
