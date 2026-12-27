// Hand-Protokoll (docs/statistiken.md Kap. 6): reine Funktionen, die aus dem
// alten und neuen Spielstand ablesen, was in einer Hand passiert ist. Ändert
// keine Spielregel und ruft den Rechenkern nicht auf (engine.js bleibt, wie
// es ist). Das Protokoll der laufenden Hand liegt als eigenes Feld `handLog`
// im Spielstand, damit Undo es automatisch mitnimmt.
//
// Protokoll einer Hand:
// { v: 1, hand, startedAt, blinds: { sb, bb }, dealer,
//   people: [{ id, name, seat, pos: "D" | "SB" | "BB" | "D/SB" | null, stack }],
//   moves: [{ phase, id, kind, amount, to, at, timeout? }],
//   showdown, pots, returned, winners: [{ id, won }], endStacks: { id: chips }, ended }
// kind: blind | fold | check | call | raise | allIn | leave
// amount = in diesem Zug neu gesetzte Chips, to = Einsatz danach.

const PLAYING = ["play", "deal", "showdown"];

// Neue Hand: Beteiligte mit Position und Stack vor den Blinds
export function startLog(game, at) {
  const { blinds = {}, players, dealer } = game;
  const dealerId = players[dealer]?.id;
  const people = players
    .map((p, seat) => ({ p, seat }))
    .filter(({ p }) => !p.out && !p.away && !p.gone)
    .map(({ p, seat }) => {
      const roles = [p.id === dealerId && "D", p.id === blinds.sb && "SB", p.id === blinds.bb && "BB"].filter(Boolean);
      return { id: p.id, name: p.name, seat, pos: roles.length ? roles.join("/") : null, stack: p.chips + p.bet };
    });
  const sbP = players.find((p) => p.id === blinds.sb);
  const bbP = players.find((p) => p.id === blinds.bb);
  const moves = [sbP, bbP].filter(Boolean).map((p) => ({ phase: 0, id: p.id, kind: "blind", amount: p.bet, to: p.bet, at }));
  return {
    v: 1, hand: game.handNum, startedAt: at,
    blinds: { sb: sbP?.bet ?? 0, bb: game.curBet ?? bbP?.bet ?? 0 }, dealer: dealerId ?? null,
    people, moves, showdown: false, pots: null, returned: null, winners: null, endStacks: null, ended: false,
  };
}

/* Ein Schritt. step = { action, kind?, amount? } wie an den Server geschickt
   (act, timeout, leave, award, …). → neues Protokoll (oder das alte) */
export function recordHand(log, before, after, step = {}, at = 0) {
  if (!after?.players) return log ?? null;
  // neue Hand begonnen (auch die erste nach dem Start)
  if (PLAYING.includes(after.screen) && after.handNum !== log?.hand) {
    if (!before?.players?.length || before.handNum !== after.handNum || !PLAYING.includes(before.screen)) return startLog(after, at);
    return log ?? null; // laufende Hand ohne Protokoll (Stand von vor dem Update): erst ab der nächsten Hand
  }
  if (!log || log.ended || !before?.players || after.handNum !== log.hand) return log ?? null;

  const moves = [...log.moves];
  const phase = before.phase ?? 0;
  // Zug am Tisch (auch nach abgelaufener Uhr)
  if ((step.action === "act" || step.action === "timeout") && before.screen === "play" && after.lastAction && after.lastAction !== before.lastAction) {
    const la = after.lastAction;
    const was = before.players.find((p) => p.id === la.id);
    const amount = Math.max(0, la.to - (was?.bet ?? 0));
    const kind = la.allIn && amount > 0 ? "allIn" : la.kind;
    moves.push({ phase, id: la.id, kind, amount, to: la.to, at, ...(step.action === "timeout" ? { timeout: true } : {}) });
  }
  // Verlassen bzw. vom Tisch genommen mitten in der Hand
  for (const p of after.players) {
    const was = before.players.find((q) => q.id === p.id);
    if (p.gone && was && !was.gone && log.people.some((q) => q.id === p.id)) moves.push({ phase, id: p.id, kind: "leave", amount: 0, to: was.bet, at });
  }
  let { showdown, pots, returned, winners, endStacks, ended } = log;
  if (after.screen === "showdown" && !showdown) {
    showdown = true;
    pots = (after.pots ?? []).map((pt) => ({ amt: pt.amt, elig: [...pt.elig] }));
  }
  if (after.returned && !returned) returned = { ...after.returned };
  if (after.screen === "handEnd" && before.screen !== "handEnd") {
    ended = true;
    winners = after.players.filter((p) => (p.won ?? 0) > 0).map((p) => ({ id: p.id, won: p.won }));
    if (!pots) pots = [{ amt: winners.reduce((s, w) => s + w.won, 0), elig: winners.map((w) => w.id) }];
    endStacks = Object.fromEntries(log.people.map((q) => [q.id, after.players.find((p) => p.id === q.id)?.chips ?? 0]));
  }
  return { ...log, moves, showdown, pots, returned, winners, endStacks, ended };
}

// Neuer Spielstand mit fortgeschriebenem Protokoll (für die Edge Function game).
// Undo bringt einen alten Stand samt seinem Protokoll zurück: nichts dazuschreiben.
export function withHandLog(before, after, step = {}, at = 0) {
  if (!after?.players || step.action === "undo") return after;
  return { ...after, handLog: recordHand(before?.handLog ?? null, before, after, step, at) };
}

// Ist die Hand mit diesem Schritt fertig geworden? Dann wird sie gespeichert (S2).
export const handJustEnded = (before, after) => !!after?.handLog?.ended && !(before?.handLog?.ended && before.handLog.hand === after.handLog.hand);

// Undo: gespeicherte Hände bis zu dieser Nummer bleiben, spätere werden gelöscht
// (auch die laufende, wenn der Stand vor ihrem Ende liegt)
export const handsToKeep = (game) => (game?.handLog?.ended ? game.handNum : (game?.handNum ?? 0) - 1);

// Prüfung: Chips am Ende = Stacks am Anfang (niemand gewinnt aus dem Nichts)
export function chipsBalance(log) {
  if (!log?.ended) return null;
  const start = log.people.reduce((s, p) => s + p.stack, 0);
  const end = Object.values(log.endStacks).reduce((s, c) => s + c, 0);
  return { start, end, ok: start === end };
}

