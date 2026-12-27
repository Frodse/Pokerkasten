// Spielspaß (spielspass/konzept.md Kap. 2): was zwischen zwei Spielständen
// passiert ist, und die Fallen im Online-Spiel. Die Hände spielt der echte
// Rechenkern.
import { describe, it, expect } from "vitest";
import { fresh, beginHand, applyAction, awardPot, nextHand, dealt } from "../supabase/functions/_shared/engine.js";
import { deriveFun, createTracker, checkKey, shownCards, QUIET_MS, winLevel, nextRuns, realWinners, contestedPot, ownBetFx, tableChips, winChips, confettiFor } from "../src/fun/track.js";
import { soundAllowed, soundLevel, SHARED_LEVEL } from "../src/fun/sound.js";

const S = { sb: 10, blindUp: 0, startChips: 1000, buyInEuro: 10 };
const EMPTY = {
  screen: "start", players: [], dealer: 0, phase: 0, cur: 0, curBet: 0, minRaise: 0, handNum: 0,
  notice: "", runout: false, pots: [], potIdx: 0, winnersSel: [], handResult: "", announce: null,
};
function table(stacks, dealer = 0, settings = S) {
  const ps = stacks.map((chips, i) => ({
    id: i, name: "ABCDEFGHI"[i], noob: false, chips, buyIn: chips, color: "seat-red", out: false, away: false, gone: false, ...fresh({}),
  }));
  return beginHand({ ...EMPTY, players: ps }, ps, dealer, 1, settings);
}
const act = (g, kind, amount, settings = S) => applyAction(g, kind, amount, settings);
function checkDown(g) {
  while (g.screen === "play") {
    const p = g.players[g.cur];
    g = act(g, g.curBet > p.bet ? "call" : "check");
  }
  return g;
}
function award(g, ...winners) {
  for (const w of winners) g = awardPot({ ...g, winnersSel: w });
  while (g.screen === "showdown") g = awardPot({ ...g, winnersSel: g.pots[g.potIdx].elig });
  return g;
}
const kinds = (list) => list.map((f) => f.kind);
const copy = (g) => JSON.parse(JSON.stringify(g));

describe("Was passiert ist", () => {
  it("Call und Raise: Chips vom Sitz zum Pot, mit dem gezahlten Betrag", () => {
    const g0 = table([1000, 1000, 1000]); // Dealer 0, SB 1, BB 2, 0 ist dran
    const g1 = act(g0, "raise", 60);
    expect(deriveFun(g0, g1, 0)).toEqual([expect.objectContaining({ kind: "chips", id: 0, amount: 60 })]);
    const g2 = act(g1, "call"); // SB zahlt 50 dazu
    expect(deriveFun(g1, g2, 0)).toEqual([expect.objectContaining({ kind: "chips", id: 1, amount: 50 })]);
  });

  it("Check: Klopfen am Sitz, Fold: nichts", () => {
    const g0 = table([1000, 1000, 1000]);
    const g1 = act(act(g0, "call"), "call"); // BB darf checken
    const g2 = act(g1, "check");             // schließt die Straße → Flop
    expect(kinds(deriveFun(g1, g2, 0))).toEqual(["check", "cards"]);
    const g3 = act(g2, "fold");
    expect(deriveFun(g2, g3, 0)).toEqual([]);
  });

  it("Neue Hand: Blinds der aktuellen Hand", () => {
    let g = award(checkDown(table([1000, 1000, 1000])), [0]);
    const next = nextHand(g, S);
    const fx = deriveFun(g, next, 0);
    expect(kinds(fx)).toEqual(["blinds"]);
    expect(fx[0].list.map((b) => b.amount).sort((a, b) => a - b)).toEqual([10, 20]);
  });

  it("Neue Karten erst, wenn der Dealer „Liegt“ tippt (Aufdecken)", () => {
    const D = { ...S, dealStep: true };
    const g0 = table([1000, 1000, 1000], 0, D);
    const g1 = act(act(act(g0, "call", undefined, D), "call", undefined, D), "check", undefined, D);
    expect(g1.screen).toBe("deal");
    expect(kinds(deriveFun(g0, g1, 0))).not.toContain("cards"); // noch zu
    const g2 = dealt(g1, D);
    expect(deriveFun(g1, g2, 0)).toEqual([expect.objectContaining({ kind: "cards", from: 0, to: 3 })]);
    expect(shownCards(g2)).toBe(3);
  });

  it("Kleiner Sieg: Pot an den Gewinner, Jubel nur bei echtem Plus", () => {
    const sd = checkDown(table([1000, 1000, 1000]));
    const end = award(sd, [0]);
    const [win] = deriveFun(sd, end, 0);
    expect(win.kind).toBe("win");
    expect(win.wins).toEqual([{ id: 0, amt: 60, net: 40 }]);
    expect(win.net).toBe(40);
    expect(deriveFun(sd, end, 1)[0].net).toBe(-20); // für die anderen kein Jubel
  });

  it("Split ohne Plus: kein Jubel", () => {
    const sd = checkDown(table([1000, 1000]));
    const end = award(sd, [0, 1]);
    const [win] = deriveFun(sd, end, 0);
    expect(win.net).toBe(0);
  });

  it("Rest zurück zählt nicht als Gewinn, nur die Blinds der anderen", () => {
    // 0 setzt alles, keiner callt: 980 gehen zurück, echtes Plus sind die 30 Blinds
    const g0 = table([1000, 1000, 1000]);
    const g2 = act(act(g0, "raise", 1000), "fold");
    const end = act(g2, "fold");
    const [win] = deriveFun(g2, end, 0);
    // gewonnen (ohne Rest): eigene 20 plus 30 Blinds; echtes Plus: 30
    expect(win.wins).toEqual([{ id: 0, amt: 50, net: 30 }]);
    expect(win.net).toBe(30);
  });

  it("Nur den eigenen Rest zurück, sonst nichts: kein Jubel", () => {
    // Heads-up: SB (Dealer) setzt alles, BB foldet → nur die 20 des BB sind Plus
    const g0 = table([1000, 1000]);
    const end = act(act(g0, "raise", 1000), "fold");
    const prev = act(g0, "raise", 1000);
    const [win] = deriveFun(prev, end, 1); // aus Sicht des BB
    expect(win.net).toBeLessThan(0);
  });
});

describe("Fallen im Online-Spiel", () => {
  it("Derselbe Stand kommt mehrfach: jeder Effekt genau einmal", () => {
    const t = createTracker(0);
    const g0 = table([1000, 1000, 1000]);
    const g1 = act(g0, "raise", 60);
    t.next(g0);
    expect(kinds(t.next(g1))).toEqual(["chips"]);
    expect(t.next(g1)).toEqual([]);        // live
    expect(t.next(copy(g1))).toEqual([]);  // per Nachfrage, als neues Objekt
    expect(t.next(copy(g1))).toEqual([]);
  });

  it("Nach Neuladen oder Wiederverbinden: nichts nachspielen", () => {
    const sd = checkDown(table([1000, 1000, 1000]));
    const end = award(sd, [0]);
    const t = createTracker(0); // frisch geladen, mitten am Hand-Ende
    expect(t.next(end)).toEqual([]);
    expect(t.next(copy(end))).toEqual([]);
  });

  it("Aus dem Hintergrund: was dort passiert ist, wird nicht nachgespielt", () => {
    const t = createTracker(0);
    const g0 = table([1000, 1000, 1000]);
    const g1 = act(g0, "raise", 60);
    const g2 = act(g1, "call");
    t.next(g0, { now: 0 });
    expect(t.next(g1, { now: 10, visible: false })).toEqual([]); // im Hintergrund
    t.wake(1000);
    expect(t.next(g2, { now: 1000 + QUIET_MS - 1 })).toEqual([]); // gleich nach dem Zurückkommen nachgeladen
    expect(t.next(copy(g2), { now: 1000 + QUIET_MS + 1 })).toEqual([]); // und auch danach nicht
    const g3 = act(g2, "call");
    expect(kinds(t.next(g3, { now: 1000 + QUIET_MS + 2 }))).toEqual(["chips", "cards"]); // Neues wieder normal (Call schließt die Straße)
  });

  it("Mehrere Schritte auf einmal: höchstens der letzte Effekt", () => {
    const g0 = table([1000, 1000, 1000]);
    const g3 = act(act(act(g0, "raise", 60), "call"), "call"); // drei Aktionen, dann Flop
    const fx = deriveFun(g0, g3, 0);
    expect(fx).toHaveLength(1);
    expect(fx[0].kind).toBe("cards");
    const g2 = act(act(g0, "raise", 60), "call");
    const fx2 = deriveFun(g0, g2, 0);
    expect(fx2).toEqual([expect.objectContaining({ kind: "chips", id: 1, amount: 50 })]);
    // Hand-Ende und schon die nächste Hand mit einer Aktion: nur die letzte
    const end = award(checkDown(table([1000, 1000, 1000])), [0]);
    const n1 = nextHand(end, S);
    const n2 = act(n1, "call");
    expect(kinds(deriveFun(end, n2, 0))).toEqual(["chips"]);
  });

  it("Undo: keine Effekte rückwärts, kein zweiter Jubel für denselben Pot", () => {
    const t = createTracker(0);
    const g0 = table([1000, 1000, 1000]);
    const g1 = act(g0, "raise", 60);
    t.next(g0);
    expect(kinds(t.next(g1))).toEqual(["chips"]);
    expect(t.next(copy(g0))).toEqual([]); // Undo des Raise
    expect(t.next(copy(g1))).toEqual([]); // derselbe Raise noch einmal: kein zweiter Flug

    const sd = checkDown(g1);
    const end = award(sd, [0]);
    t.next(sd);
    expect(kinds(t.next(end))).toEqual(["win"]);
    expect(t.next(copy(sd))).toEqual([]);  // Undo der Vergabe
    expect(t.next(copy(end))).toEqual([]); // wieder vergeben: kein zweiter Jubel
    const n1 = nextHand(end, S);
    expect(kinds(t.next(n1))).toEqual(["blinds"]);
    expect(t.next(copy(end))).toEqual([]); // Undo zurück in die alte Hand
  });

  it("Am Hand-Ende fehlen die Einsätze: nur der kleine Sieg, kein Jubel", () => {
    const sd = checkDown(table([1000, 1000, 1000]));
    const end = award(sd, [0]);
    const noContribs = { ...sd, players: sd.players.map((p) => ({ ...p, contrib: 0 })) };
    const [win] = deriveFun(noContribs, end, 0);
    expect(win.kind).toBe("win");
    expect(win.net).toBeNull();
  });

  it("Eigener Doppeltipp-Check: Klopfen sofort, der Stand vom Server klopft nicht noch einmal", () => {
    const t = createTracker(2);
    const g0 = act(act(table([1000, 1000, 1000]), "call"), "call"); // BB (2) am Zug
    t.next(g0);
    t.mark(checkKey(g0, g0.players[2]));
    const g1 = act(g0, "check");
    expect(kinds(t.next(g1))).toEqual(["cards"]);
  });

  it("Check auf der nächsten Straße mit gleichem Einsatz zählt wieder", () => {
    const t = createTracker(0);
    let g = act(act(table([1000, 1000, 1000]), "call"), "call");
    t.next(g);
    g = act(g, "check"); // BB schließt die Straße
    t.next(g);
    const seen = [];
    while (g.phase === 1 && g.screen === "play") { const n = act(g, "check"); seen.push(...kinds(t.next(n))); g = n; }
    expect(seen.filter((k) => k === "check")).toHaveLength(3);
  });
});

describe("Eigener Einsatz sofort (UX P2.3)", () => {
  it("Call und Raise: vorgezogen mit demselben Schlüssel wie vom Server, läuft nur einmal", () => {
    const g0 = table([1000, 1000, 1000]); // 0 ist dran
    const t = createTracker(0);
    t.next(g0);
    const fx = ownBetFx(g0, 0, applyAction, "raise", 60, S);
    expect(fx).toEqual(expect.objectContaining({ kind: "chips", id: 0, amount: 60, allIn: false }));
    t.mark(fx.key);
    expect(t.next(act(g0, "raise", 60))).toEqual([]);
  });
  it("Call des Small Blind und All-in des Big Blind", () => {
    const g0 = act(g0Of(), "call");  // 0 callt, SB (1) ist dran und callt 10
    const g1 = act(g0, "call");      // BB (2) ist dran
    const fx = ownBetFx(g0, 1, applyAction, "call", undefined, S);
    expect(fx).toEqual(expect.objectContaining({ id: 1, amount: 10 }));
    expect(deriveFun(g0, act(g0, "call"), 1)[0].key).toBe(fx.key);
    const all = ownBetFx(g1, 2, applyAction, "raise", 1000, S);
    expect(all).toEqual(expect.objectContaining({ allIn: true, amount: 980 }));
  });
  it("Raise, der die Straße schließt nicht, Call der sie schließt: gleicher Schlüssel", () => {
    const g1 = act(act(g0Of(), "call"), "call"); // BB (2) dran
    const g2 = act(g1, "raise", 60);              // 0, 1 müssen wieder ran
    const g3 = act(g2, "call");                   // 0 callt
    const fx = ownBetFx(g3, 1, applyAction, "call", undefined, S); // 1 schließt die Straße
    expect(deriveFun(g3, act(g3, "call"), 1)[0].key).toBe(fx.key);
  });
  it("Check, Fold und ungültige Züge: kein vorgezogener Flug", () => {
    const g0 = table([1000, 1000, 1000]);
    expect(ownBetFx(g0, 0, applyAction, "fold", undefined, S)).toBe(null);
    expect(ownBetFx(g0, 0, () => { throw new Error("x"); }, "raise", 60, S)).toBe(null);
  });
});
const g0Of = () => table([1000, 1000, 1000]);

describe("Ton: nur ich, ganzer Tisch, aus", () => {
  it("nur ich spielt nur Eigenes", () => {
    expect(soundAllowed("me", true)).toBe(true);
    expect(soundAllowed("me", false)).toBe(false);
    expect(soundAllowed("table", false)).toBe(true);
    expect(soundAllowed("off", true)).toBe(false);
  });
  it("gemeinsame Momente laufen bei „nur ich“ leise mit, bei „aus“ nie (UX P2.6)", () => {
    expect(soundLevel("me", false)).toBe(0);
    expect(soundLevel("me", false, true)).toBe(SHARED_LEVEL);
    expect(SHARED_LEVEL).toBeLessThan(1);
    expect(soundLevel("me", true, true)).toBe(1);
    expect(soundLevel("table", false, true)).toBe(1);
    expect(soundLevel("off", false, true)).toBe(0);
    expect(soundLevel("off", true)).toBe(0);
  });
});

describe("Schritt 2: große Momente", () => {
  it("Schwellen in Big Blinds der aktuellen Hand", () => {
    expect(winLevel(14 * 20, 20)).toBe(1);
    expect(winLevel(15 * 20, 20)).toBe(2);
    expect(winLevel(49 * 20, 20)).toBe(2);
    expect(winLevel(50 * 20, 20)).toBe(3);
    expect(winLevel(50 * 20, 40)).toBe(2); // Blinds gestiegen: derselbe Pot ist kleiner
    expect(winLevel(1000, 0)).toBe(1);
  });

  it("Schwellen wachsen mit dem Abend: Anteil an allen Chips (UX P2.4)", () => {
    // 5 Spieler mit 1.000, Blinds auf 200/400 gestiegen: 50 BB wären 20.000 Chips, mehr als am Tisch
    expect(winLevel(1500, 400)).toBe(1);
    expect(winLevel(1500, 400, 5000)).toBe(3);   // 30 % aller Chips
    expect(winLevel(1499, 400, 5000)).toBe(2);
    expect(winLevel(600, 400, 5000)).toBe(2);    // 12 %
    expect(winLevel(599, 400, 5000)).toBe(1);
    // früh am Abend gilt weiter die BB-Schwelle, wenn sie zuerst erreicht ist
    expect(winLevel(15 * 20, 20, 9000)).toBe(2);
  });

  it("All-in-Aufdecken: Karten kennen den Runout, die letzte endet bei 5 (UX P2.8)", () => {
    const DS = { ...S, dealStep: true };
    let g = act(table([1000, 1000, 1000], 0, DS), "raise", 1000, DS);
    g = act(g, "call", undefined, DS);
    g = act(g, "fold", undefined, DS);          // 0 und 1 all-in, Runout beginnt
    expect(g.runout).toBe(true);
    expect(g.screen).toBe("deal");
    const steps = [];
    while (g.screen === "deal") { const n = dealt(g, DS); steps.push(deriveFun(g, n, 0).find((f) => f.kind === "cards")); g = n; }
    expect(steps.map((f) => f.to)).toEqual([3, 4, 5]);
    expect(steps.every((f) => f.runout)).toBe(true);
    expect(g.runout).toBe(false); // Showdown: der Runout-Hinweis ist weg, die letzte Karte zählt trotzdem
  });

  it("Normales Aufdecken ohne All-in ist kein Runout", () => {
    const DS = { ...S, dealStep: true };
    let g = table([1000, 1000, 1000], 0, DS);
    g = act(act(act(g, "call", undefined, DS), "call", undefined, DS), "check", undefined, DS);
    const n = dealt(g, DS);
    expect(deriveFun(g, n, 0).find((f) => f.kind === "cards").runout).toBe(false);
  });

  it("Kleine Siege abgestuft: 5 bis 20 Chips, Konfetti ab 6 BB (UX P2.7)", () => {
    expect(winChips(20, 20)).toBe(5);      // 1 BB
    expect(winChips(30, 20)).toBe(6);      // 1,5 BB
    expect(winChips(280, 20)).toBe(19);    // 14 BB
    expect(winChips(300, 20)).toBe(20);
    expect(winChips(5000, 20)).toBe(20);
    expect(winChips(10, 20)).toBe(5);
    expect(winChips(100, 0)).toBe(5);
    expect(winChips(30, 20)).toBeLessThan(winChips(140, 20));
    expect(confettiFor(119, 20)).toBe(false);
    expect(confettiFor(120, 20)).toBe(true);
    expect(confettiFor(null, 20)).toBe(false);
  });

  it("Großer Side-Pot-Sieg zählt nach eigenem Gewinn", () => {
    // 0 hat 3.000 und gewinnt den Side-Pot gegen 1, 2 (kurz) gewinnt den kleinen Main-Pot
    const g0 = table([3000, 3000, 100]);
    let g = act(g0, "raise", 3000); // 0 all-in
    g = act(g, "call");              // 1 callt alles
    g = act(g, "call");              // 2 callt mit 100 all-in
    while (g.screen === "deal") g = dealt(g, S);
    const sd = g;
    const [win] = deriveFun(sd, award(sd, [2], [0]), 0);
    const mine = win.wins.find((w) => w.id === 0);
    expect(win.wins.length).toBe(2);
    expect(winLevel(mine.amt, 20)).toBe(3);
  });

  it("Chips am Tisch: nur wer noch da ist", () => {
    expect(tableChips([{ chips: 1200 }, { chips: 800 }, { chips: 500, gone: true }, { chips: 0, out: true }])).toBe(2000);
  });

  it("All-in wird am Einsatz erkannt", () => {
    const g0 = table([1000, 1000, 1000]);
    const g1 = act(g0, "raise", 1000);
    expect(deriveFun(g0, g1, 0)).toEqual([expect.objectContaining({ kind: "chips", allIn: true, amount: 1000 })]);
    const g2 = act(g1, "fold");
    const g3 = act(g2, "call"); // BB callt mit allem
    expect(deriveFun(g2, g3, 0)[0]).toEqual(expect.objectContaining({ kind: "chips", id: 2, allIn: true }));
  });

  it("Sieg kennt die Pot-Größe", () => {
    const sd = checkDown(table([1000, 1000, 1000]));
    const [win] = deriveFun(sd, award(sd, [0]), 0);
    expect(win.total).toBe(60);
    expect(contestedPot(win)).toBe(60);
  });

  it("Gestohlene Blinds sind kein Riesenpot (UX P2.1)", () => {
    // 0 setzt 1.000, alle folden: im Pot lagen 1.030, umkämpft waren nur die Blinds
    const g0 = table([1000, 1000, 1000]);
    const g2 = act(act(g0, "raise", 1000), "fold");
    const [win] = deriveFun(g2, act(g2, "fold"), 0);
    expect(winLevel(win.total, 20)).toBe(3);
    expect(contestedPot(win)).toBe(50);
    expect(winLevel(contestedPot(win), 20)).toBe(1);
  });

  it("Serie: nur Siege mit echtem Plus zählen, alle anderen zurück auf 0", () => {
    const f = (wins) => ({ wins });
    let runs = nextRuns({}, f([{ id: 0, amt: 60, net: 40 }]), [0, 1, 2]);
    expect(runs).toEqual({ 0: 1, 1: 0, 2: 0 });
    runs = nextRuns(runs, f([{ id: 0, amt: 60, net: 40 }]), [0, 1, 2]);
    expect(runs[0]).toBe(2);
    runs = nextRuns(runs, f([{ id: 0, amt: 30, net: 0 }, { id: 1, amt: 30, net: 0 }]), [0, 1, 2]); // Split ohne Plus
    expect(runs).toEqual({ 0: 0, 1: 0, 2: 0 });
    expect(realWinners(f([{ id: 3, amt: 50, net: null }]))).toEqual([3]); // Einsätze unbekannt
  });

  it("Serie zählt jede Hand einmal, auch bei Undo und doppeltem Stand", () => {
    const t = createTracker(0);
    let g = table([1000, 1000, 1000]);
    t.next(g);
    for (let h = 0; h < 2; h++) {
      const sd = checkDown(g);
      const end = award(sd, [0]);
      t.next(sd); t.next(end); t.next(copy(end));
      t.next(copy(sd)); t.next(copy(end)); // Undo und wieder vergeben
      g = nextHand(end, S);
      t.next(g);
    }
    expect(t.runs()[0]).toBe(2);
    expect(t.runs()[1]).toBe(0);
  });

  it("Serie zählt auch im Hintergrund weiter, ohne Effekt", () => {
    const t = createTracker(0);
    const sd = checkDown(table([1000, 1000, 1000]));
    t.next(sd);
    expect(t.next(award(sd, [0]), { visible: false })).toEqual([]);
    expect(t.runs()[0]).toBe(1);
  });
});
