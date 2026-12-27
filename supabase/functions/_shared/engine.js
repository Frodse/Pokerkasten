/* ── Pokerkasten Rechenkern ──────────────────────
   Die komplette Spiellogik ohne Oberfläche. Wird von der App und später
   von den Edge Functions benutzt, damit es die Regeln nur einmal gibt.
   Regeln und Sonderbehandlungen: docs/spielregeln.md (Kürzel in Kommentaren).
   Z1–Z5 sind seit 16.10.2026 nach docs/architektur.md umgesetzt,
   Z6–Z8 seit 20.10.2026 (docs/spielregeln.md Kap. 13).

   Jede Aktion bekommt den Spielzustand und gibt einen neuen zurück,
   der alte wird nicht verändert.

   Spielzustand:
     screen, players, dealer, phase, cur, curBet, minRaise, handNum,
     notice, runout, pots, potIdx, winnersSel, handResult,
     announce (Vollbild-Ansage {title, hint} oder null),
     lastAction (letzte Aktion dieser Hand {id, kind, to, allIn} oder null),
     blinds (wer in dieser Hand die Blinds gesetzt hat {sb, bb} als Spieler-id,
       nur Anzeige für die Marken in Version 2),
     returned (nicht gecallter Rest, der vor dem Showdown zurückging {id, amt}
       oder null, nur Anzeige; P6 seit 27.12.2026)
   Einstellungen (settings): { sb, blindUp, startChips, buyInEuro, dealStep }
     dealStep (nur online, seit 27.12.2026): nach jeder Setzrunde wartet das
       Spiel im Bildschirm "deal", bis der Dealer „Liegt“ tippt (DL1–DL7);
       bei All-in vor dem River jede fehlende Straße einzeln (runout, DL8)

   Spieler haben zusätzlich buyIn (insgesamt eingekaufte Chips). Wer den Tisch
   verlässt (gone), behält seinen Stack als Endstand für die Bilanz.
   Nur für die Anzeige (wie `moment`, ändern keine Regel): `last` = eigene
   Aktion in dieser Setzrunde {kind, to}, `won` = Gewinn in dieser Hand.
──────────────────────────────────────────────── */

import { isSeatColor, firstFreeColor } from "./seats.js";

export const PHASES = ["Pre-Flop", "Flop", "Turn", "River"];
export const DEAL_HINT = [null, "Dealer: 3 Karten aufdecken", "Dealer: 4. Karte aufdecken", "Dealer: 5. Karte aufdecken"];
export const DEAL_WAIT_MS = 10000; // DL6: so lange darf nur der Dealer „Liegt“ tippen

export const fresh = (p) => ({ ...p, folded: false, allIn: false, bet: 0, contrib: 0, acted: false, last: null, won: 0 });
export const alive = (ps) => ps.filter((p) => !p.out && !p.gone);
export const active = (ps) => ps.filter((p) => !p.out && !p.away && !p.gone);
export const potTotal = (ps) => ps.reduce((s, p) => s + p.contrib, 0);

// B1: Blinds aus der Handnummer
// B1b (UX P5.3): hat ein Admin die Blinds im Spiel geändert, steht in
// settings.blindAnchor = { hand, sb, before }: ab Hand `hand` gilt SB `sb`,
// verdoppelt alle blindUp Hände ab dort; frühere Hände rechnen mit den Regeln
// davor (`before`, z. B. Anzeige am Hand-Ende, Undo). Ohne Anker wie B1.
export function blindsFor(h, { sb, blindUp, blindAnchor }) {
  if (blindAnchor && h < blindAnchor.hand && blindAnchor.before) return blindsFor(h, blindAnchor.before);
  if (blindAnchor && h >= blindAnchor.hand) {
    const lvl = blindUp > 0 ? Math.floor((h - blindAnchor.hand) / blindUp) : 0;
    const s = blindAnchor.sb * 2 ** lvl;
    return { s, b: s * 2 };
  }
  const lvl = blindUp > 0 ? Math.floor(Math.max(0, h - 1) / blindUp) : 0;
  const s = sb * 2 ** lvl;
  return { s, b: s * 2 };
}

// 0.3 Suchlauf 1: nächster aktiver Spieler nach Platz X, -1 wenn es keinen gibt (Z5)
export function nextAliveIdx(ps, from) {
  for (let k = 1; k <= ps.length; k++) {
    const i = (from + k) % ps.length;
    if (!ps[i].out && !ps[i].away && !ps[i].gone) return i;
  }
  return -1;
}

// 0.3 Suchlauf 2: nächster Spieler am Zug ab Platz X (inklusive X)
export function firstActable(ps, from, cBet) {
  for (let k = 0; k < ps.length; k++) {
    const i = (from + k) % ps.length;
    const p = ps[i];
    if (!p.out && !p.gone && !p.folded && !p.allIn && (!p.acted || p.bet < cBet)) return i;
  }
  return -1;
}

// Z1: Wer schon gehandelt hat und nur durch ein kurzes All-In wieder
// dran ist, darf nur callen oder folden.
// M8 (27.12.2026): Kann kein Gegner mehr setzen (alle anderen in der Hand
// sind all-in), gibt es nichts mehr zu erhöhen.
export function canRaise(state) {
  const p = state.players[state.cur];
  if (!p) return false;
  return p.chips + p.bet > state.curBet && !(p.acted && p.bet < state.curBet) && opponentCanBet(state);
}

export const opponentCanBet = (state) =>
  state.players.some((q, i) => i !== state.cur && !q.out && !q.gone && !q.folded && !q.allIn);

// AK5: Prüft eine Spieleraktion, bevor sie ausgeführt wird. Der Rechenkern
// selbst rechnet ohne Prüfung; Server und Oberfläche fragen hier vorher.
// Gibt null zurück, wenn die Aktion erlaubt ist, sonst den Grund.
export function validateAction(state, kind, amount) {
  if (state.screen !== "play") return "Gerade wird nicht gesetzt.";
  const p = state.players[state.cur];
  if (!p || p.folded || p.allIn || p.out || p.gone) return "Niemand ist am Zug.";
  const toCall = state.curBet - p.bet;
  const maxTo = p.bet + p.chips;
  if (kind === "fold") return null;
  if (kind === "check") return toCall === 0 ? null : `Check geht nicht, es sind ${toCall} zu bringen.`;
  if (kind === "call") return toCall > 0 ? null : "Es gibt nichts zu callen.";
  if (kind === "raise") {
    if (!Number.isInteger(amount) || amount <= p.bet) return "Ungültiger Betrag.";
    if (amount > maxTo) return `So viele Chips hast du nicht (höchstens ${maxTo}).`;
    const blocked = !opponentCanBet(state) ? "Niemand kann mehr mitgehen – nur Call oder Fold." : null; // M8
    if (amount === maxTo) { // All-In
      if (maxTo <= state.curBet || canRaise(state)) return null;
      return blocked ?? "Nach kurzem All-In nur Call oder Fold.";
    }
    if (!canRaise(state)) return blocked ?? "Erhöhen ist gerade nicht erlaubt.";
    const minTo = state.curBet + state.minRaise;
    if (amount < minTo) return `Mindestens auf ${minTo} erhöhen.`;
    return null;
  }
  return "Unbekannte Aktion.";
}

/* ── Setup ── */
// S3, S6, S7: rand (0 bis <1) kommt von außen, damit der Kern berechenbar bleibt.
// Online wählt jeder seinen Buy-in selbst (row.chips), sonst gelten die Start-Chips.
export function startGame(state, rows, settings, rand) {
  const named = rows
    .map((r) => ({ n: r.name.trim(), noob: !!r.noob, chips: r.chips ?? settings.startChips, color: r.color }))
    .filter((x) => x.n);
  const colors = assignColors(named.map((x) => x.color));
  const ps = named
    .map((x, i) => ({ id: i, name: x.n, noob: x.noob, chips: x.chips, buyIn: x.chips, color: colors[i], out: false, away: false, gone: false, ...fresh({}) }));
  if (ps.length < 2) return state;
  return beginHand({ ...state, players: ps, handNum: 0 }, ps, Math.floor(rand * ps.length), 1, settings);
}

// Sitzfarbe (docs/design.md 4.2, reine Anzeige): gewählte Farben bleiben,
// doppelte und fehlende bekommen die nächste freie.
function assignColors(wanted) {
  const taken = [];
  const kept = wanted.map((c) => {
    if (!isSeatColor(c) || taken.includes(c)) return null;
    taken.push(c);
    return c;
  });
  return kept.map((c) => {
    if (c) return c;
    const free = firstFreeColor(taken);
    taken.push(free);
    return free;
  });
}

/* ── Handstart (H1–H11) ── */
export function beginHand(state, psIn, dealerIdx, hNum, settings) {
  let ps = psIn.map((p) =>
    p.out || p.away || p.gone
      ? { ...p, folded: true, bet: 0, contrib: 0, allIn: false, acted: true, last: null, won: 0 }
      : fresh(p)
  );
  if (ps.filter((p) => !p.out && !p.gone).length < 2) return { ...state, players: ps, screen: "over", announce: null }; // H3
  const liveIdx = ps.map((p, i) => (!p.out && !p.away && !p.gone ? i : -1)).filter((i) => i >= 0);
  if (liveIdx.length < 2) return state; // Z5: ohne 2 aktive keine Hand (V3)
  if (ps[dealerIdx].out || ps[dealerIdx].away || ps[dealerIdx].gone) dealerIdx = nextAliveIdx(ps, dealerIdx); // H4 🔧

  const { s: sbH, b: bbH } = blindsFor(hNum, settings);
  const headsUp = liveIdx.length === 2; // HU1 🔧
  const sbIdx = headsUp ? dealerIdx : nextAliveIdx(ps, dealerIdx); // HU2 🔧
  const bbIdx = nextAliveIdx(ps, sbIdx);

  const post = (i, amt) => { // H7 🔧
    const pay = Math.min(amt, ps[i].chips);
    ps[i] = { ...ps[i], chips: ps[i].chips - pay, bet: pay, contrib: pay, allIn: ps[i].chips - pay === 0 };
  };
  post(sbIdx, sbH);
  post(bbIdx, bbH);

  const first = headsUp ? dealerIdx : nextAliveIdx(ps, bbIdx); // T1, HU3 🔧
  const next = {
    ...state,
    players: ps,
    dealer: dealerIdx,
    phase: 0,
    curBet: bbH, // H8 🔧 volle BB
    minRaise: bbH,
    handNum: hNum,
    runout: false,
    returned: null,
    lastAction: null,
    blinds: { sb: ps[sbIdx].id, bb: ps[bbIdx].id }, // nur Anzeige (V2-Marken)
    notice: `Blinds gesetzt · SB ${ps[sbIdx].name} (${sbH}) · BB ${ps[bbIdx].name} (${bbH})`,
    announce: { title: `Hand #${hNum}`, hint: `${ps[dealerIdx].name} mischt und gibt jedem 2 Karten · Blinds ${sbH}/${bbH}` },
    screen: "play",
    cur: firstActable(ps, first, bbH),
  };
  // Z3: alle durch die Blinds all-in → Runout (DL8: online Straße für Straße aufdecken)
  if (next.cur === -1) return settings.dealStep ? startRunout(next, ps, settings) : startShowdown({ ...next, runout: true }, ps);
  return next;
}

/* ── Aktionen (3.1) ── */
export function applyAction(state, kind, amount, settings) {
  const ps = state.players.map((p) => ({ ...p }));
  let cBet = state.curBet, mRaise = state.minRaise;
  const cur = state.cur;
  const p = ps[cur];

  if (kind === "fold") { p.folded = true; p.acted = true; }
  if (kind === "check") { p.acted = true; }
  if (kind === "call") {
    const pay = Math.min(cBet - p.bet, p.chips);
    p.chips -= pay; p.bet += pay; p.contrib += pay; p.acted = true;
    if (p.chips === 0) p.allIn = true;
  }
  if (kind === "raise") {
    const to = Math.min(amount, p.bet + p.chips); // AK1 🔧
    const pay = to - p.bet;
    p.chips -= pay; p.bet = to; p.contrib += pay; p.acted = true;
    if (p.chips === 0) p.allIn = true;
    // AK3; AK4 🔧: Ziel ≤ offener Einsatz wirkt wie Call
    // Z1: nur ein voller Raise öffnet die Runde für alle neu. Ein kurzes All-In hebt
    // den offenen Einsatz, wer schon gehandelt hat, muss nachziehen (canRaise).
    if (to > cBet) {
      const fullRaise = to - cBet >= mRaise;
      mRaise = Math.max(mRaise, to - cBet);
      cBet = to;
      if (fullRaise) ps.forEach((q, i) => { if (i !== cur && !q.folded && !q.allIn && !q.out) q.acted = false; });
    }
  }
  // Nur Anzeige: was hat er gemacht? Ein Raise ohne Erhöhung (AK4) ist ein Call.
  const shown = kind === "raise" && p.bet <= state.curBet ? "call" : kind;
  p.last = { kind: shown, to: p.bet };
  const lastAction = { id: p.id, kind: shown, to: p.bet, allIn: p.allIn };

  const allIn = p.allIn && !state.players[cur].allIn
    ? { kind: "allIn", id: p.id, amount: p.bet, key: `${state.handNum}:${state.phase}:allIn:${p.id}` }
    : null;
  return withMoment(state, finish({ ...state, notice: "", announce: null, lastAction }, ps, cBet, mRaise, (cur + 1) % ps.length, settings), allIn);
}

/* Momente (docs/design.md Kap. 9, nur Anzeige im Modus „Laut“): All-In,
   Ausscheiden, Sieg. Sie stehen im Spielstand, damit online alle Geräte
   denselben zeigen; `key` sagt, ob ein Moment schon gezeigt wurde.
   Höchstens einer gleichzeitig: Sieg vor Ausscheiden vor All-In. */
function withMoment(prev, next, fallback = null) {
  if (next.screen === "over") return { ...next, moment: winMoment(next.players) };
  const busted = next.screen === "handEnd" && next.players.find((q) => q.out && !prev.players.find((x) => x.id === q.id)?.out);
  if (busted) return { ...next, moment: { kind: "out", id: busted.id, key: `${next.handNum}:out:${busted.id}` } };
  return { ...next, moment: fallback };
}

function winMoment(players) {
  const result = (p) => p.chips - (p.buyIn ?? 0);
  const top = players.reduce((best, p) => (!best || result(p) > result(best) ? p : best), null);
  return top ? { kind: "win", id: top.id, key: "win" } : null;
}

// 2.3: gemeinsamer Abschluss nach Aktion oder Spieler-Entfernung
function finish(state, ps, cBet, mRaise, searchFrom, settings) {
  const inHand = ps.filter((q) => !q.out && !q.gone && !q.folded);
  if (inHand.length === 1) return finishFoldWin(state, ps, inHand[0]); // E1 🔧

  const next = firstActable(ps, searchFrom, cBet);
  if (next !== -1) return { ...state, players: ps, curBet: cBet, minRaise: mRaise, cur: next }; // E2

  const canAct = inHand.filter((q) => !q.allIn);
  if (state.phase === 3 || canAct.length <= 1) { // E3 🔧
    if (settings.dealStep && state.phase < 3) return startRunout(state, ps, settings); // DL8
    const runout = state.phase < 3 && canAct.length <= 1 ? true : state.runout;
    return startShowdown({ ...state, runout }, ps);
  }
  return nextStreet(state, ps, settings); // E4 🔧
}

// E4: Einsätze der Runde einsammeln, nächste Straße
function nextStreet(state, ps, settings) {
  ps = ps.map((q) => ({ ...q, bet: 0, acted: q.out || q.gone || q.folded || q.allIn, last: q.folded ? q.last : null }));
  const nPhase = state.phase + 1;
  const street = {
    ...state,
    players: ps,
    curBet: 0,
    minRaise: blindsFor(state.handNum, settings).b,
    phase: nPhase,
    notice: "",
    announce: { title: PHASES[nPhase], hint: DEAL_HINT[nPhase] },
  };
  // DL1: online erst aufdecken, niemand ist am Zug
  if (settings.dealStep) return { ...street, screen: "deal", cur: -1 };
  return startStreet(street);
}

// T5; Z5: wer mitten in der Hand pausiert, spielt die Hand normal zu Ende
// DL8: All-in vor dem River (online). Der nicht gecallte Rest geht sofort
// zurück (P6), dann wird jede fehlende Straße einzeln aufgedeckt.
function startRunout(state, ps, settings) {
  const { players, returned } = returnUncalled(ps);
  return nextStreet({ ...state, runout: true, returned }, players, settings);
}

const startStreet = (state) => ({ ...state, cur: firstActable(state.players, (state.dealer + 1) % state.players.length, 0) });

/* ── Dealer deckt auf (DL, nur online) ── */
// DL2: „Liegt“ – die Setzrunde der neuen Straße beginnt
export function dealt(state, settings) {
  if (state.screen !== "deal") return state;
  // DL8: im Runout nächste Straße, nach dem River Showdown (Karten liegen, kein Runout-Hinweis)
  if (state.runout && state.phase < 3) return nextStreet(state, state.players, settings);
  if (state.runout) return startShowdown({ ...state, runout: false, announce: null }, state.players);
  return startStreet({ ...state, screen: "play", announce: null });
}

// DL6: Wer „Liegt“ tippen darf. waitedMs = Zeit seit Beginn des Aufdeckens
// (misst der Server). Gibt null zurück, wenn erlaubt, sonst den Grund.
export function mayConfirmDeal(state, playerId, waitedMs) {
  if (state.screen !== "deal") return "Gerade wird nicht aufgedeckt.";
  const me = state.players.find((p) => p.id === playerId);
  if (!me || me.gone) return "Du hast den Tisch verlassen.";
  const dealer = state.players[state.dealer];
  if (!dealer || dealer.gone || dealer.id === playerId || waitedMs >= DEAL_WAIT_MS) return null;
  return `${dealer.name} deckt auf. Nach ${DEAL_WAIT_MS / 1000} Sekunden kannst du auch bestätigen.`;
}

function finishFoldWin(state, ps, winner) {
  const total = potTotal(ps);
  ps = ps.map((q) => (q.id === winner.id ? { ...q, chips: q.chips + total, won: (q.won ?? 0) + total } : q));
  return endHand(state, ps, `${winner.name} gewinnt ${total} – alle anderen haben gefoldet.`);
}

/* ── Showdown & Side Pots (Kap. 5, 6) ── */
export function computePots(ps) {
  const levels = [...new Set(ps.filter((q) => q.contrib > 0).map((q) => q.contrib))].sort((a, b) => a - b);
  let prev = 0; const out = [];
  for (const lv of levels) {
    const amt = ps.reduce((s, q) => s + Math.max(0, Math.min(q.contrib, lv) - prev), 0);
    const elig = ps.filter((q) => !q.out && !q.folded && q.contrib >= lv).map((q) => q.id);
    prev = lv;
    if (amt === 0) continue;
    const last = out[out.length - 1];
    if (last && last.elig.length === elig.length && last.elig.every((e, i) => e === elig[i])) last.amt += amt; // P4 🔧
    else out.push({ amt, elig });
  }
  // Z4: Pot ohne Berechtigte (Spieler mit höchstem Einsatz entfernt) geht in
  // den letzten Pot mit Berechtigten. Keine Rückerstattung.
  const withElig = out.filter((pt) => pt.elig.length > 0);
  if (withElig.length && withElig.length < out.length) {
    withElig[withElig.length - 1].amt += out.filter((pt) => pt.elig.length === 0).reduce((s, pt) => s + pt.amt, 0);
    return withElig;
  }
  return out;
}

function startShowdown(state, ps) {
  const back = returnUncalled(ps);
  const players = back.players;
  const returned = back.returned ?? state.returned ?? null; // DL8: schon beim Runout zurückgegeben
  return { ...state, players, returned, pots: computePots(players), potIdx: 0, winnersSel: [], screen: "showdown" };
}

// P6 (seit 27.12.2026): Hat einer mehr gesetzt als jeder andere (auch
// Gefoldete zählen), geht der Teil über dem zweithöchsten Einsatz an ihn
// zurück, bevor die Pots gebildet werden. Das ist kein Gewinn.
// Bis 27.12.2026 lag der Rest als eigener Pot im Showdown.
function returnUncalled(ps) {
  const sorted = [...ps].sort((a, b) => b.contrib - a.contrib);
  const top = sorted[0];
  const more = top ? top.contrib - (sorted[1]?.contrib ?? 0) : 0;
  if (more <= 0 || top.folded || top.out || top.gone) return { players: ps, returned: null };
  const players = ps.map((q) => (q.id !== top.id ? q : {
    ...q, chips: q.chips + more, contrib: q.contrib - more, bet: Math.max(0, q.bet - more), allIn: false,
  }));
  return { players, returned: { id: top.id, amt: more } };
}

// SD3, Z2: Restchips einzeln an die Gewinner, beginnend links vom Dealer
export function awardPot(state) {
  const { winnersSel, pots, potIdx } = state;
  if (winnersSel.length === 0) return state;
  const ps = state.players.map((p) => ({ ...p }));
  const potObj = pots[potIdx];
  const share = Math.floor(potObj.amt / winnersSel.length);
  let rem = potObj.amt - share * winnersSel.length;
  const n = ps.length;
  const fromDealer = (id) => (ps.findIndex((x) => x.id === id) - state.dealer - 1 + n) % n;
  [...winnersSel].sort((a, b) => fromDealer(a) - fromDealer(b)).forEach((id) => {
    const q = ps.find((x) => x.id === id);
    const got = share + (rem > 0 ? 1 : 0);
    q.chips += got;
    q.won = (q.won ?? 0) + got;
    if (rem > 0) rem--;
  });
  if (potIdx + 1 < pots.length) return { ...state, players: ps, potIdx: potIdx + 1, winnersSel: [], moment: null }; // SD4
  const wNames = winnersSel.map((id) => ps.find((x) => x.id === id).name).join(" & ");
  return withMoment(state, endHand(state, ps, `Pot verteilt – letzter Pot an ${wNames}.`));
}

// SD6 🔧; Z7: auch wenn nur einer übrig bleibt, geht es ins Hand-Ende –
// dort ist Rebuy möglich, den Abend beendet man selbst
function endHand(state, ps, resultText) {
  ps = ps.map((q) => ({ ...q, contrib: 0, bet: 0, out: q.out || q.chips === 0 }));
  return { ...state, players: ps, handResult: resultText, screen: "handEnd" };
}

export function nextHand(state, settings) {
  const dealerIdx = nextAliveIdx(state.players, state.dealer);
  if (dealerIdx === -1) return state; // Z5: niemand aktiv
  return beginHand(state, state.players, dealerIdx, state.handNum + 1, settings);
}

/* ── Spielerverwaltung (Kap. 8) ── */
// AD1, AD2 🔧: gibt null zurück, wenn Hinzufügen nicht erlaubt ist
// Sitzfarbe: die gewünschte, wenn frei, sonst die nächste freie. Farben von
// Gegangenen bleiben möglichst reserviert, weil sie in der Bilanz stehen.
export function addPlayer(state, rawName, buyInRaw, wantedColor) {
  const name = rawName.trim();
  if (!name || alive(state.players).length >= 9) return null;
  const buyIn = Math.max(1, buyInRaw);
  const all = state.players.map((q) => q.color);
  const seated = state.players.filter((q) => !q.gone).map((q) => q.color);
  const color = isSeatColor(wantedColor) && !all.includes(wantedColor) ? wantedColor
    : firstFreeColor(all) ?? (isSeatColor(wantedColor) && !seated.includes(wantedColor) ? wantedColor : firstFreeColor(seated));
  const p = {
    id: Math.max(...state.players.map((q) => q.id)) + 1,
    name, noob: false, chips: buyIn, buyIn, color, out: false, away: false, gone: false,
    folded: true, acted: true, bet: 0, contrib: 0, allIn: false,
  };
  return { ...state, players: [...state.players, p], notice: `${name} spielt ab der nächsten Hand mit (${buyIn} Chips).` };
}

// X1–X4, X3 🔧. Verlassen: der Stack bleibt beim Spieler stehen und zählt
// als Endstand in der Bilanz (X2). Gesetzte Chips bleiben im Pot.
export function removePlayer(state, id, settings) {
  const ps = state.players.map((p) => (p.id === id ? { ...p, gone: true, folded: true, acted: true } : { ...p }));
  if (state.screen === "play") return finish({ ...state, announce: null }, ps, state.curBet, state.minRaise, state.cur, settings);
  // DL7: beim Aufdecken – bleibt nur einer in der Hand, gewinnt er (E1)
  if (state.screen === "deal") {
    const inHand = ps.filter((q) => !q.out && !q.gone && !q.folded);
    if (inHand.length === 1) return withMoment(state, finishFoldWin({ ...state, announce: null }, ps, inHand[0]));
  }
  return { ...state, players: ps };
}

// O1, O2 🔧
export function movePlayer(state, id, dir) {
  const arr = [...state.players];
  const i = arr.findIndex((p) => p.id === id);
  let j = i + dir;
  while (j >= 0 && j < arr.length && arr[j].gone) j += dir;
  if (j < 0 || j >= arr.length) return state;
  [arr[i], arr[j]] = [arr[j], arr[i]];
  const dealerId = state.players[state.dealer]?.id;
  const curId = state.players[state.cur]?.id;
  return {
    ...state,
    players: arr,
    dealer: Math.max(0, arr.findIndex((p) => p.id === dealerId)),
    cur: state.screen === "play" ? Math.max(0, arr.findIndex((p) => p.id === curId)) : state.cur,
  };
}

export function toggleNoob(state, id) {
  return { ...state, players: state.players.map((p) => (p.id === id ? { ...p, noob: !p.noob } : p)) };
}

// V1, V2
export function togglePause(state, id) {
  return { ...state, players: state.players.map((p) => (p.id === id ? { ...p, away: !p.away } : p)) };
}

// RB1, RB2: Rebuy zählt als weiterer Einkauf. Online wählt man den Betrag selbst.
export function rebuy(state, id, settings, amount = settings.startChips) {
  return {
    ...state,
    players: state.players.map((p) => (p.id === id ? { ...p, out: false, chips: amount, buyIn: buyInOf(p, settings) + amount } : p)),
  };
}

/* ── Abend beenden, Bilanz, Abrechnung (Kap. 9) ── */
// Alte Speicherstände ohne buyIn: nur die Start-Chips als Einkauf
const buyInOf = (p, settings) => p.buyIn ?? settings.startChips;

// G4: nur aus dem Hand-Ende, wenn keine Chips mehr im Pot liegen
export function endEvening(state) {
  if (state.screen !== "handEnd") return state;
  return { ...state, screen: "over", moment: winMoment(state.players) };
}

// Ergebnis jedes Spielers der Session, auch wer gegangen ist. Euro in Cent,
// so gerundet, dass die Summe der Cents der gerundeten Gesamtsumme entspricht
// (nach Handende exakt 0). Die größten Reste bekommen den fehlenden Cent.
export function balance(players, settings) {
  const euroCents = Math.round((settings.buyInEuro ?? 0) * 100);
  const rows = players.map((p) => {
    const buyIn = buyInOf(p, settings);
    return { id: p.id, name: p.name, left: !!p.gone, buyIn, final: p.chips, result: p.chips - buyIn };
  });
  const exact = rows.map((r) => (r.result * euroCents) / settings.startChips);
  const cents = exact.map(Math.floor);
  let missing = Math.round(exact.reduce((s, x) => s + x, 0)) - cents.reduce((s, c) => s + c, 0);
  exact
    .map((x, i) => ({ i, frac: x - Math.floor(x) }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i)
    .forEach(({ i }) => { if (missing > 0) { cents[i]++; missing--; } });
  return rows
    .map((r, i) => ({ ...r, cents: cents[i] }))
    .sort((a, b) => b.result - a.result || players.findIndex((p) => p.id === a.id) - players.findIndex((p) => p.id === b.id));
}

// Netting: der größte Schuldner zahlt an den größten Gläubiger, bis alle quitt
// sind. Ergibt höchstens (Anzahl Beteiligte − 1) Überweisungen.
export function settle(rows) {
  const debtors = rows.filter((r) => r.cents < 0).map((r) => ({ ...r, open: -r.cents }));
  const creditors = rows.filter((r) => r.cents > 0).map((r) => ({ ...r, open: r.cents }));
  const transfers = [];
  for (;;) {
    debtors.sort((a, b) => b.open - a.open);
    creditors.sort((a, b) => b.open - a.open);
    const d = debtors[0], c = creditors[0];
    if (!d || !c || d.open === 0 || c.open === 0) break;
    const cents = Math.min(d.open, c.open);
    transfers.push({ fromId: d.id, from: d.name, toId: c.id, to: c.name, cents });
    d.open -= cents; c.open -= cents;
  }
  return transfers;
}

/* ── Abgeleitete Werte ── */
// U0, Z8: Pot-Schnellwahl wie üblich als „Pot plus Call“: erst den offenen
// Einsatz mitgehen, dann um den Anteil vom Pot nach dem Call erhöhen.
// Ergebnis ist das Gesamtziel, gerundet auf den Small Blind.
export function potBet(state, f, settings) {
  const me = state.players[state.cur];
  if (!me) return 0;
  const sbNow = blindsFor(state.handNum, settings).s;
  const maxTo = me.bet + me.chips;
  const minTo = Math.min(state.curBet + state.minRaise, maxTo);
  const toCall = state.curBet - me.bet;
  const target = state.curBet + (potTotal(state.players) + toCall) * f;
  const raw = Math.round(target / sbNow) * sbNow;
  return Math.min(maxTo, Math.max(minTo, raw));
}

// Z6/Z7: Warum die nächste Hand nicht starten kann (für den Hinweis im
// Hand-Ende): "chips" = weniger als 2 haben noch Chips, "paused" = zu viele
// pausiert, null = es geht weiter
export function blockedReason(players) {
  if (alive(players).length < 2) return "chips";
  if (active(players).length < 2) return "paused";
  return null;
}
