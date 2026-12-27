/* Spielspaß (spielspass/konzept.md Kap. 2): Was ist zwischen zwei
   Spielständen passiert? Reine Rechnung ohne Oberfläche, daraus macht
   useFun.js fliegende Chips, Klopfen, Karten und Töne.

   Effekte (jeder mit `key`, damit er nur einmal läuft):
     { kind: "chips",  id, amount, allIn }   Call, Bet, Raise: Sitz → Pot; allIn: ganzer Stack
     { kind: "blinds", list: [{ id, amount }] } neue Hand: Blinds → Pot
     { kind: "check",  id }                  zwei Ringe am Sitz, Klopfen
     { kind: "cards",  from, to, runout }    Kartenfelder from … to-1 drehen sich um; runout = All-in-Aufdecken
     { kind: "win",    wins: [{ id, amt, net }], net, total, colors }
        kleiner Sieg: Pot → Gewinner. net = eigener Gewinn minus eigener Einsatz
        dieser Hand (null = unbekannt, dann kein Jubel). total = was im Pot war.

   Dazu Schritt 2 (Kap. 3): winLevel (starker Pot, Riesenpot) und die Serie
   (Siege in Folge), die der Merker mitzählt. */

import { cardsShown } from "../v3/betMath.js";
import { contribsOf, handOutcome, isFoldWin, uncalled } from "../v3/handMath.js";

export const QUIET_MS = 2500; // nach dem Zurückkommen aus dem Hintergrund nichts zeigen

// Offene Karten wie im V3-Tisch: beim Aufdecken liegen die neuen erst nach „Liegt“
export function shownCards(game) {
  if (game.screen === "handEnd") return isFoldWin(game) ? cardsShown(game.phase) : 5;
  if (game.screen === "deal") return cardsShown(game.phase - 1);
  if (game.screen === "play" || game.screen === "showdown") return cardsShown(game.phase);
  return 0;
}

const sameAction = (a, b) => !!a && !!b && a.id === b.id && a.kind === b.kind && a.to === b.to && !!a.allIn === !!b.allIn;

/* Schlüssel einer Aktion: Hand, Straße, in der sie passiert ist, Spieler, Art,
   Ziel und Einsatz danach. Schließt eine Aktion die Straße, steht der neue
   Stand schon eine Straße weiter (dort hat niemand mehr `last`). */
export function actionKey(game) {
  const a = game.lastAction;
  if (!a) return null;
  const p = game.players.find((q) => q.id === a.id);
  if (!p) return null;
  const here = p.last && p.last.kind === a.kind && p.last.to === a.to;
  const phase = here || game.screen !== "play" ? game.phase : game.phase - 1;
  return `${game.handNum}:${phase}:${a.id}:${a.kind}:${a.to}:${p.contrib}`;
}

/* Alles, was von prev nach next passiert ist, in der Reihenfolge, in der es
   am Tisch passiert. Sieht es nach mehreren Schritten auf einmal aus (z. B.
   zwei Spieler haben gesetzt), bleibt nur der letzte Effekt. */
export function deriveFun(prev, next, meId) {
  if (!prev?.players || !next?.players) return [];
  const out = [];
  let steps = 0;
  const hand = next.handNum;

  if (next.handNum !== prev.handNum) {
    // nur vorwärts, eine Hand weiter; zurück (Undo) oder Sprünge: nichts
    if (next.handNum !== prev.handNum + 1) return [];
    const list = next.players.filter((p) => p.bet > 0 && !p.last).map((p) => ({ id: p.id, amount: p.bet }));
    if (list.length && next.phase === 0) { out.push({ kind: "blinds", list, key: `${hand}:blinds` }); steps++; }
    if (next.lastAction) {
      steps++; // nach den Blinds hat schon jemand gehandelt
      const a = next.lastAction;
      const p = next.players.find((q) => q.id === a.id);
      const paid = p ? p.contrib - (list.find((b) => b.id === p.id)?.amount ?? 0) : 0;
      const fx = actionFx(next, paid);
      if (fx) out.push(fx);
    }
    return steps > 1 ? out.slice(-1) : out;
  }

  // gleiche Hand
  const before = (id) => prev.players.find((q) => q.id === id);
  const raised = next.players.filter((p) => p.contrib > (before(p.id)?.contrib ?? 0));
  if (raised.length > 1) steps++; // mehr als einer hat Chips gesetzt
  if (next.lastAction && !sameAction(prev.lastAction, next.lastAction)) {
    const a = next.lastAction;
    const p = next.players.find((q) => q.id === a.id);
    const paid = p ? p.contrib - (before(p.id)?.contrib ?? 0) : 0;
    const fx = actionFx(next, paid);
    if (fx) out.push(fx);
    steps++;
  }

  const from = shownCards(prev), to = shownCards(next);
  // runout: alle sind all-in, die Karten kommen ohne Setzen (für die Spannung vor der letzten Karte)
  if (to > from && next.screen !== "handEnd") out.push({ kind: "cards", from, to, runout: !!(prev.runout || next.runout), key: `${hand}:cards:${to}` });

  if (next.screen === "handEnd" && prev.screen !== "handEnd" && prev.screen !== "over") {
    const contribs = contribsOf(prev.players);
    const known = Object.values(contribs).some((c) => c > 0);
    const outcome = handOutcome(next, known ? contribs : null);
    // eigener Einsatz ohne den Rest, den keiner gecallt hat (geht zurück, Kap. 1 Regel 3)
    const rest = known ? uncalled(contribs) : null;
    const paid = (id) => (contribs[id] ?? 0) - (rest?.id === id ? rest.amt : 0);
    const wins = Object.entries(outcome.won).map(([id, amt]) => ({ id: Number(id), amt })).filter((w) => w.amt > 0)
      .map((w) => ({ ...w, net: known ? w.amt - paid(w.id) : null }));
    if (wins.length) {
      const myWon = outcome.won[meId] ?? 0;
      const net = known ? myWon - paid(meId) : null;
      const colors = prev.players.filter((p) => p.contrib > 0).map((p) => p.color);
      out.push({ kind: "win", wins, net, total: outcome.total, colors, key: `${hand}:win` });
    }
    steps++;
  }
  return steps > 1 ? out.slice(-1) : out;
}

function actionFx(game, paid) {
  const a = game.lastAction;
  const key = actionKey(game);
  if (!key) return null;
  if (a.kind === "check") return { kind: "check", id: a.id, key };
  if ((a.kind === "call" || a.kind === "raise") && paid > 0) return { kind: "chips", id: a.id, amount: paid, allIn: !!a.allIn, key };
  return null; // Fold: nichts (Konzept Kap. 3 sieht keinen Effekt vor)
}

/* Größe des Anlasses (Kap. 3, UX P2.4): in Big Blinds der aktuellen Hand
   oder als Anteil an allen Chips am Tisch, je nachdem, was zuerst erreicht
   ist. Steigen die Blinds, bleibt so ein großer Pot trotzdem groß.
   3 = Riesenpot (ab 50 BB oder 30 %), 2 = starker bzw. großer Pot
   (ab 15 BB oder 12 %), 1 = klein. tableChips 0 = Anteil unbekannt. */
export const STRONG_BB = 15;
export const HUGE_BB = 50;
export const STRONG_SHARE = 0.12;
export const HUGE_SHARE = 0.3;
export function winLevel(total, bb, tableChips = 0) {
  const reach = (nBB, share) => (bb > 0 && total >= nBB * bb) || (tableChips > 0 && total >= share * tableChips);
  return reach(HUGE_BB, HUGE_SHARE) ? 3 : reach(STRONG_BB, STRONG_SHARE) ? 2 : 1;
}
/* Kleine Siege abgestuft (UX P2.7): 5 Chips ab 1 BB bis 20 Chips ab 15 BB
   fliegen zum Gewinner, Konfetti erst ab 6 BB echtem Plus. */
export const CONFETTI_BB = 6;
export function winChips(amt, bb) {
  if (!(bb > 0)) return 5;
  const x = amt / bb;
  return Math.max(5, Math.min(20, Math.round(5 + ((x - 1) * 15) / (STRONG_BB - 1))));
}
export const confettiFor = (net, bb) => net !== null && bb > 0 && net >= CONFETTI_BB * bb;
// Alle Chips am Tisch (wer noch da ist), nach dem Hand-Ende samt Pot
export const tableChips = (players) => players.filter((p) => !p.gone).reduce((sum, p) => sum + (p.chips ?? 0), 0);

/* Umkämpfter Pot eines Siegs (UX P2.1): was die Gewinner wirklich bekommen,
   ohne den Rest, den keiner gecallt hat. Setzt jemand 1.000 und alle folden,
   zählen nur die Blinds, nicht die zurückgegebenen Chips. */
export const contestedPot = (f) => f.wins.reduce((sum, w) => sum + w.amt, 0);

// Wer zählt als Sieger für die Serie: nur mit echtem Plus (Kap. 1 Regel 3)
export const realWinners = (f) => f.wins.filter((w) => (w.net === null ? w.amt > 0 : w.net > 0)).map((w) => w.id);

/* Serie nach einem Hand-Ende: Sieger +1, alle anderen zurück auf 0.
   runs = { [id]: Siege in Folge } */
export function nextRuns(runs, f, ids) {
  const won = realWinners(f);
  return Object.fromEntries(ids.map((id) => [id, won.includes(id) ? (runs[id] ?? 0) + 1 : 0]));
}

/* Merker für das Online-Spiel: entscheidet, welche Effekte wirklich laufen.
   - erster Stand (Laden, Neuladen, Wiederverbinden) wird nur gemerkt
   - jeder Schlüssel nur einmal (derselbe Stand kommt live und per Nachfrage)
   - im Hintergrund und kurz nach dem Zurückkommen: nur merken, nichts zeigen
   - Undo: der alte Stand hat Schlüssel, die schon gelaufen sind → nichts */
export function createTracker(meId) {
  let prev = null;
  let quietUntil = 0;
  let runs = {}; // Serie; zählt auch im Hintergrund weiter, nach Neuladen von vorn
  const seen = new Set();
  const forget = (hand) => {
    for (const k of seen) if (Number(k.split(":")[0]) < hand - 1) seen.delete(k);
  };
  return {
    next(game, { now = 0, visible = true } = {}) {
      if (!game?.players) return [];
      const last = prev;
      prev = game;
      if (!last) return [];
      const fx = deriveFun(last, game, meId).filter((f) => !seen.has(f.key));
      fx.forEach((f) => {
        seen.add(f.key);
        if (f.kind === "win") runs = nextRuns(runs, f, game.players.map((p) => p.id));
      });
      forget(game.handNum);
      if (!visible || now < quietUntil) return [];
      return fx;
    },
    // eigene Aktion schon vorab gezeigt (Doppeltipp-Check): nicht noch einmal
    mark(key) { seen.add(key); },
    // aus dem Hintergrund zurück: was jetzt nachgeladen wird, nicht nachspielen
    wake(now) { quietUntil = now + QUIET_MS; },
    seen: (key) => seen.has(key),
    runs: () => runs,
  };
}

/* Eigener Einsatz, bevor der Server antwortet (UX P2.3): der Rechenkern
   rechnet den Zug hier schon einmal vor; es zählt nur der Chip-Effekt, mit
   genau dem Schlüssel, den der Stand vom Server später auch hat.
   applyAction kommt als Parameter, damit track.js ohne Rechenkern bleibt. */
export function ownBetFx(game, meId, applyAction, kind, amount, settings) {
  try {
    const next = applyAction(game, kind, amount, settings);
    return deriveFun(game, next, meId).find((f) => f.kind === "chips" && f.id === meId) ?? null;
  } catch (e) { return null; }
}

// Schlüssel des eigenen Checks, bevor der Server antwortet (siehe actionKey)
export const checkKey = (game, me) => `${game.handNum}:${game.phase}:${me.id}:check:${me.bet}:${me.contrib}`;
