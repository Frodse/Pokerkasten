import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { v3 as T, num } from "../text/de.js";
import { SUIT_OF, SUIT_SHAPE } from "../ui/components.jsx";
import { useReducedMotion } from "../ui/slides.jsx";
import { Panel } from "../v2/Menu.jsx";
import { Button } from "../ui/components.jsx";
import { IconClock } from "../ui/icons.jsx";
import { BuyInField, buyInLabel, parseAmount } from "../buyIn.jsx";
import { playTurnSound } from "../device.js";
import { PHASES, active, alive, applyAction, blindsFor, blockedReason, canRaise, opponentCanBet, validateAction } from "../../supabase/functions/_shared/engine.js";
import {
  seatsFrom, stageHeight, STAGE_W, SEAT_W, cardsShown, nextUp, raiseRange, quickStops, snapRaise, stepRaise,
  seatTag, lastEvent, potShares, stripeOf,
} from "./betMath.js";
import { contested, contribsOf, handOutcome, leaveSplit, nextDealer, pickWinner, uncalled } from "./handMath.js";
// Knöpfe im unteren Kasten und Rebuy am Sitz: Sperre gegen Doppeltipp (src/ui/tapLock.js)
import LockButton from "../ui/LockButton.jsx";
import { useFun } from "../fun/useFun.js";
import { ownBetFx } from "../fun/track.js";
import FunMoment, { FunWave } from "../fun/FunMoment.jsx";
import { useSoundSetting, vibrate } from "../fun/sound.js";
import { fun as FT } from "../text/de.js";

/* Version 3 „Ein Licht am Tisch“ (v3/konzept.md), Schritt 1 und 2:
   Setzrunden, Showdown und Hand-Ende.
   Das Handy ist dunkel in der eigenen Sitzfarbe und leuchtet nur, wenn man
   selbst handeln muss: am Zug, im Showdown solange man noch zustimmen muss,
   am Hand-Ende bis man bereit ist. Die anderen sitzen dort, wo sie am Tisch
   sitzen (der Nächste im Uhrzeigersinn links unten). Gesetzt wird mit der
   Chip-Rolle (schieben), der Schnellwahl oder −/+; die Regeln prüft der
   Rechenkern. Props wie Felt.jsx, dazu `settings` für die Pot-Größen und für
   Showdown und Hand-Ende `vote`, `note`, `isAdmin`, `pending` und `onSend`
   (schickt eine vorhandene Server-Aktion, z. B. { action: "propose", … }). */

const CHIPS = 28;            // Chips in der eigenen Rolle
const DRAG_MIN = 0.02;       // bloßes Berühren ändert nichts (Anteil der Breite)
const DOUBLE_MS = 350;       // Doppeltipp = Check
const DOUBLE_PX = 60;
const FOLD_UNDO_MS = 2200;   // so lange lässt sich ein Fold zurücknehmen
const HINT_MS = 2200;
const FLY_MS = 300;          // Chips fliegen, dann geht die Aktion raus
const REPEAT_MS = 20000;     // Vibration und Ton einmal wiederholen
const BANNER_MS = 1500;      // Runden-Banner, eine Zeile (UX P4.1)
const DENSE_K = 0.75;        // UX P3.8: darunter enger gestapelte Sitze, damit die Mindestschrift passt
const COMPACT_H = 740;       // darunter: kleinerer Kasten unten
const TRAY_H = { full: 296, compact: 232 }; // Kasten am eigenen Zug, ohne Rand unten
const BIG_H = { full: 96, compact: 76 };    // Platz für den großen Text
const ARM_MS = 3000;         // zweiter Tipp (Rebuy für andere, Abend beenden, All-in, Fold bei Check)
const CALL_UNDO_MS = 1500;   // UX P3.6: so lange lässt sich ein großer Call zurücknehmen
const CALL_UNDO_SHARE = 0.25; // ab diesem Anteil des eigenen Stacks
const SENDING_MS = 400;      // UX P3.4: danach steht „Wird gesendet …“

const colorVar = (color) => `var(--${color || "seat-chalk"})`;

// Größe der Fläche und der sicheren Ränder (Notch, Home-Leiste)
function useBox(ref, probe) {
  const [box, setBox] = useState({ w: window.innerWidth, h: window.innerHeight, top: 0, bottom: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const cs = probe.current ? getComputedStyle(probe.current) : null;
      setBox({
        w: el.clientWidth, h: el.clientHeight,
        top: cs ? parseFloat(cs.paddingTop) || 0 : 0, bottom: cs ? parseFloat(cs.paddingBottom) || 0 : 0,
      });
    };
    measure();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    window.addEventListener("resize", measure);
    return () => { ro?.disconnect(); window.removeEventListener("resize", measure); };
  }, []);
  return box;
}

// Kante eines Chips von der Seite, in Farbe c mit Streifen st
const Edge = ({ c, st, o, className = "", style }) => (
  <span className={`v3edge ${className}`} style={{ "--c": c, "--st": st, "--o": `${o}px`, ...style }} />
);


export default function Table({
  game, turn, myTurn, mine, pot, toCall, sb, dealerId, banner, onAct, busy, panels, settings,
  vote, note, isAdmin, pending, onSend, clockMs = null, clockTotal = 30000, onClock = null,
  deal = null, onDealt = null, funTest = null, gameMenu = null, rebuyQueued = false,
  shared = false, // UX P5.4: ein Handy für alle; mine = wer gerade das Handy hält
}) {
  const reduced = useReducedMotion();
  const root = useRef(null);
  const probe = useRef(null);
  const box = useBox(root, probe);

  const [sel, setSel] = useState(null);         // gewähltes Raise-Ziel, null = Call bzw. Check
  const [armed, setArmed] = useState("");       // "fold" | "call" | "raise": wartet auf zweiten Tipp
  const [folding, setFolding] = useState(false); // Fold läuft, kann noch zurückgenommen werden
  const [calling, setCalling] = useState(null);  // UX P3.6: großer Call läuft (Betrag), kann noch zurückgenommen werden
  const [raiseArm, setRaiseArm] = useState(0);   // UX P3.1: zählt „Raise“ → „Raise auf …“, sperrt den zweiten Tipp
  const [slow, setSlow] = useState(false);       // UX P3.4: Server braucht länger als SENDING_MS
  const [sent, setSent] = useState(false);       // abgeschickt, warten auf den neuen Stand
  const [flying, setFlying] = useState(false);
  const [hint, setHint] = useState(null);
  const [menu, setMenu] = useState(false);
  const [panel, setPanel] = useState(null);
  const [banner2, setBanner2] = useState(null);
  const foldTimer = useRef(null);
  const callTimer = useRef(null);
  const flyTimer = useRef(null);
  const drag = useRef(null);
  const lastTap = useRef(null);
  // Schritt 2: Gewinner-Auswahl gehört fest zu Hand und Pot, Rückfragen per zweitem Tipp
  const [selection, setSelection] = useState({ key: "", ids: [], split: false });
  const [armedSeat, setArmedSeat] = useState(null); // Rebuy für einen anderen (Admin)
  const [armEnd, setArmEnd] = useState(false);
  const [rebuyText, setRebuyText] = useState(null); // eigener Rebuy, null = zu

  const { players, screen } = game;
  const play = screen === "play";
  const show = screen === "showdown";
  const end = screen === "handEnd";
  const dealing = screen === "deal" && !!deal; // DL: Dealer deckt auf (deal = dealView)
  const meIdx = players.indexOf(mine);
  const seats = seatsFrom(players, meIdx, end);
  const byId = (id) => players.find((p) => p.id === id);

  // Einsätze der Hand merken: am Hand-Ende stehen sie nicht mehr im Spielstand
  // (für „… gehen zurück an …“ und die Pot-Rolle). Nach Neuladen am Hand-Ende fehlen sie.
  const memo = useRef({ hand: -1, contribs: null, shares: [] });
  if (!end && players.some((p) => p.contrib > 0)) {
    memo.current = { hand: game.handNum, contribs: contribsOf(players), shares: potShares(players) };
  }
  const known = memo.current.hand === game.handNum ? memo.current : null;
  const H = stageHeight(seats.length);
  const { b: bb } = blindsFor(game.handNum, settings);
  // Spielspaß (spielspass/konzept.md): fliegende Chips, Klopfen, Karten, kleiner Sieg, Ton
  // funTest: nur aus der Vorschau (Testknöpfe)
  const fun = useFun({ game, mine, rootRef: root, reduced, sb, bb, loud: settings.volume === "loud", myTurn, text: FT, test: funTest });
  const [soundMode, cycleSound] = useSoundSetting();

  // Neuer Zug, neue Straße oder neuer Stack: Auswahl zurücksetzen
  const turnKey = `${game.handNum}:${game.phase}:${game.cur}:${game.curBet}:${mine.chips}:${myTurn}`;
  const stopTimers = () => { clearTimeout(foldTimer.current); clearTimeout(flyTimer.current); clearTimeout(callTimer.current); };
  useEffect(() => {
    stopTimers();
    setSel(null); setArmed(""); setFolding(false); setCalling(null); setRaiseArm(0); setSent(false); setFlying(false); setHint(null);
    return stopTimers;
  }, [turnKey]);
  // Server hat abgelehnt (busy vorbei, Stand gleich): wieder bedienbar
  const wasBusy = useRef(false);
  useEffect(() => {
    if (wasBusy.current && !busy) { setSent(false); setFlying(false); }
    wasBusy.current = busy;
  }, [busy]);

  // Vibration und Ton beim Zugwechsel macht OnlineGame; hier nach 20 s einmal nochmal
  useEffect(() => {
    if (!myTurn) return;
    const timer = setTimeout(() => {
      vibrate(80);
      playTurnSound();
    }, REPEAT_MS);
    return () => clearTimeout(timer);
  }, [turnKey]);

  // Neue Runde oder neue Hand: Banner oben. Wo der Dealer mit „Liegt“ aufdeckt
  // (settings.dealStep), gibt es den Banner nur noch zum Handstart.
  const bannerOn = game.announce && !(settings.dealStep && game.phase > 0);
  const announceKey = bannerOn ? `${game.handNum}:${game.phase}:${game.announce.title}` : null;
  useEffect(() => {
    if (!announceKey) return;
    setBanner2({ ...game.announce, key: announceKey });
    const timer = setTimeout(() => setBanner2(null), BANNER_MS);
    return () => clearTimeout(timer);
  }, [announceKey]);

  useEffect(() => {
    if (!hint) return;
    const timer = setTimeout(() => setHint(null), HINT_MS);
    return () => clearTimeout(timer);
  }, [hint]);
  const say = (text) => setHint({ text, key: Date.now() });

  // UX P3.2: „All-in …?“ und „Trotzdem?“ bleiben nicht ewig scharf
  useEffect(() => {
    if (!armed) return;
    const timer = setTimeout(() => setArmed(""), ARM_MS);
    return () => clearTimeout(timer);
  }, [armed]);
  useEffect(() => {
    if (armedSeat === null) return;
    const timer = setTimeout(() => setArmedSeat(null), ARM_MS);
    return () => clearTimeout(timer);
  }, [armedSeat]);
  useEffect(() => {
    if (!armEnd) return;
    const timer = setTimeout(() => setArmEnd(false), ARM_MS);
    return () => clearTimeout(timer);
  }, [armEnd]);
  // Neue Hand oder neuer Pot: Rückfragen und Rebuy-Eingabe schließen
  useEffect(() => { setArmedSeat(null); setArmEnd(false); setRebuyText(null); }, [game.handNum, screen, game.potIdx]);

  /* ── Setzen ── */
  const can = myTurn && canRaise(game);
  const stops = myTurn ? quickStops(game, settings) : [];
  const range = myTurn ? raiseRange(game) : { min: 0, max: 0 };
  const to = can ? sel : null;
  const callCost = myTurn ? Math.min(Math.max(0, toCall), mine.chips) : 0;
  const callAll = myTurn && toCall > 0 && toCall >= mine.chips;
  const cost = myTurn && !folding ? (to !== null ? to - mine.bet : callCost) : 0; // beim Fold wird nichts gezahlt
  const frac = mine.chips ? cost / mine.chips : 0;
  const lifted = cost ? Math.max(1, Math.round(frac * CHIPS)) : 0;
  const raiseAll = to !== null && to === range.max;
  const ready = myTurn && !busy && !sent && !folding && calling === null;
  // UX P3.4: abgeschickt, aber noch kein neuer Stand: nach SENDING_MS „Wird gesendet …“
  const waiting = myTurn && (sent || busy) && !folding;
  useEffect(() => {
    if (!waiting) { setSlow(false); return; }
    const timer = setTimeout(() => setSlow(true), SENDING_MS);
    return () => clearTimeout(timer);
  }, [waiting]);
  const B = T.buttons(mine.noob);

  // UX P2.3: Ziehen und Stufen klicken leise je Chip, der sich hebt oder senkt
  const liftedFor = (target) => {
    const c = target !== null ? target - mine.bet : callCost;
    return c ? Math.max(1, Math.round((mine.chips ? c / mine.chips : 0) * CHIPS)) : 0;
  };
  const choose = (target) => {
    if (!ready || !can) return;
    const next = liftedFor(target);
    if (next !== lifted) fun.betTick(lifted / CHIPS, next / CHIPS, Math.abs(next - lifted));
    setSel(target); setArmed(""); setHint(null);
  };

  function send(kind, amount, force = false) {
    if (!ready && !force) return;
    const why = validateAction(game, kind, amount);
    if (why) { say(why); return; }
    setSent(true); setArmed("");
    // UX P2.3: Ton, Vibration und Chipflug sofort, nicht erst mit der Server-Antwort
    if (kind !== "check") fun.localBet(ownBetFx(game, mine.id, applyAction, kind, amount, settings));
    const go = () => onAct(kind, amount);
    if (reduced || kind === "check") { go(); return; }
    setFlying(true);
    clearTimeout(flyTimer.current);
    flyTimer.current = setTimeout(go, FLY_MS);
  }

  function callGo() {
    if (!ready) return;
    if (callAll && armed !== "call") { setSel(null); setArmed("call"); return; }
    // UX P3.6: großer Call (ab 25 % des Stacks, nicht All-in) geht erst nach 1,5 s raus
    if (toCall > 0 && !callAll && !reduced && callCost >= CALL_UNDO_SHARE * mine.chips) {
      if (validateAction(game, "call")) { send("call"); return; }
      setSel(null); setArmed(""); setHint(null); setCalling(callCost);
      clearTimeout(callTimer.current);
      callTimer.current = setTimeout(() => { setCalling(null); send("call", undefined, true); }, CALL_UNDO_MS);
      return;
    }
    send(toCall > 0 ? "call" : "check");
  }
  function uncall() { clearTimeout(callTimer.current); setCalling(null); }
  function raiseGo() {
    if (!ready || !can) return;
    if (to === null) { choose(range.min); setRaiseArm((n) => n + 1); return; } // UX P3.1: zweiter Tipp erst nach 400 ms
    if (raiseAll && armed !== "raise") { setArmed("raise"); return; }
    send("raise", to);
  }
  function fold() {
    if (!ready) return;
    if (toCall === 0 && armed !== "fold") { setSel(null); setArmed("fold"); say(T.checkFree); return; }
    setSel(null); setArmed(""); setHint(null); setFolding(true);
    clearTimeout(foldTimer.current);
    foldTimer.current = setTimeout(() => { setFolding(false); setSent(true); onAct("fold"); }, FOLD_UNDO_MS);
  }
  function unfold() { clearTimeout(foldTimer.current); setFolding(false); }

  // Chip-Rolle schieben: der Griff folgt dem Finger relativ
  function rollDown(e) {
    if (!ready || !can) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const r = e.currentTarget.getBoundingClientRect();
    drag.current = { id: e.pointerId, x: e.clientX, w: r.width, f: frac, on: false };
  }
  function rollMove(e) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = (e.clientX - d.x) / d.w;
    if (!d.on && Math.abs(dx) < DRAG_MIN) return;
    d.on = true;
    const c = Math.min(1, Math.max(0, d.f + dx)) * mine.chips;
    choose(snapRaise(game, sb, mine.bet + c));
  }
  function rollUp(e) { if (drag.current?.id === e.pointerId) drag.current = null; }
  // dasselbe per Tastatur
  function onRange(e) {
    const v = +e.target.value;
    choose(snapRaise(game, sb, to !== null && v < to && v < range.min ? null : v > game.curBet && v < range.min ? range.min : v));
  }

  // Doppeltipp auf die farbige Fläche = Check (nicht im Kasten, auf Knöpfen, im Menü)
  function feltUp(e) {
    if (e.target.closest?.("button, input, .v3tray, .v3sheet, .v2panel, .mn")) { lastTap.current = null; return; }
    const a = lastTap.current;
    const tap = { t: e.timeStamp, x: e.clientX, y: e.clientY };
    lastTap.current = tap;
    if (!a || tap.t - a.t > DOUBLE_MS || Math.hypot(tap.x - a.x, tap.y - a.y) > DOUBLE_PX) return;
    lastTap.current = null;
    if (!ready) return;
    if (toCall > 0) { say(T.noCheck(toCall)); return; }
    if (to !== null) { say(T.raiseFirst); return; }
    const r = root.current?.getBoundingClientRect();
    if (r && !validateAction(game, "check")) fun.localCheck(tap.x - r.left, tap.y - r.top);
    send("check");
  }

  /* ── Showdown (Schritt 2): einer schlägt vor, alle mit Karten bestätigen (ON1a, ON1b) ── */
  // Ein Handy für alle: immer mit Namen, „du“ wäre am geteilten Handy mehrdeutig
  const nameOf = (id) => (id === mine.id && !shared ? null : byId(id)?.name ?? "");
  const joinNames = (names) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} und ${names[names.length - 1]}` : names[0] ?? "");
  const potKey = `${game.handNum}:${game.potIdx}`;
  const curPot = show ? game.pots[game.potIdx] : null;
  const potLabel = show ? contested(game.pots).find((c) => c.idx === game.potIdx)?.label ?? null : null;
  const voterIds = curPot ? curPot.elig.filter((id) => !byId(id)?.gone) : [];
  const proposal = show && vote?.kind === "award" && vote.handNum === game.handNum && vote.potIdx === game.potIdx ? vote : null;
  const agreed = (id) => !!proposal && proposal.yes.includes(byId(id)?.uid);
  const missing = proposal ? voterIds.filter((id) => !agreed(id)) : [];
  const iVote = voterIds.includes(mine.id);
  const iAgreed = agreed(mine.id);
  const iProposed = !!proposal && proposal.by === mine.uid;
  const picked = proposal ? proposal.winners : selection.key === potKey ? selection.ids : [];
  const canPick = show && !proposal && !busy;
  const split = selection.key === potKey && selection.split; // erst mit „Split“ sind mehrere wählbar
  function toggleWinner(id) {
    if (!canPick || !voterIds.includes(id)) return;
    setSelection({ key: potKey, ids: pickWinner(picked, id, split), split });
  }
  function toggleSplit() {
    if (!canPick) return;
    setSelection({ key: potKey, ids: split ? leaveSplit(picked) : picked, split: !split });
  }
  const giveLabel = (ids) => (ids.length ? T.giveTo(curPot?.amt ?? 0, ids.length > 1 ? T.nPlayers(ids.length) : nameOf(ids[0]) ?? T.you) : T.pickFirst);
  // Rest, den keiner gecallt hat: der Server gibt ihn nach dem letzten Pot von selbst zurück
  // P6: der Rechenkern merkt sich den Rest (returned); alte Spielstände ohne das Feld rechnen wie bisher
  const showBack = !show ? null : game.returned !== undefined ? game.returned : uncalled(contribsOf(players));

  /* ── Hand-Ende (Schritt 2) ── */
  const outcome = end ? handOutcome(game, known?.contribs ?? null) : null;
  const readyYes = end && vote?.kind === "ready" && vote.handNum === game.handNum ? vote.yes : [];
  const isReady = (p) => readyYes.includes(p.uid);
  const iActive = !mine.out && !mine.away && !mine.gone;
  const iReady = isReady(mine);
  const blocked = end ? blockedReason(players) : null; // Z6/Z7
  const notReady = end ? active(players).filter((p) => !isReady(p)) : [];
  const { s: sbNext, b: bbNext } = blindsFor(game.handNum + 1, settings);
  const beerNow = game.handNum > 0 && settings.beerEvery > 0 && game.handNum % settings.beerEvery === 0;
  const beerPayer = alive(players).slice().sort((a, b) => b.chips - a.chips)[0];
  const winIds = (ids) => [...ids].sort((a, b) => (a === mine.id ? -1 : b === mine.id ? 1 : 0)); // „Du“ zuerst
  const wonLine = (r) => T.won(winIds(r.ids).map(nameOf), r.amt);
  function rebuyFor(p) {
    if (busy) return;
    if (armedSeat !== p.id) { setArmedSeat(p.id); return; }
    setArmedSeat(null);
    onSend({ action: "rebuy", targetId: p.uid });
  }

  /* ── Was gezeigt wird ── */
  // Während der Siegesanimation bleibt das Handy dunkel (Bildserien 2 und 5), die Knöpfe bleiben bedienbar
  const lit = play ? myTurn : dealing ? deal.iDeal : show ? iVote && !iAgreed : end ? iActive && !iReady && !blocked && !fun.hold : false;
  const turnIdx = play ? game.cur : dealing && !deal.dealerGone ? game.dealer : -1; // Lichtkreis beim Dealer
  const lampSeat = !lit ? seats.find((s) => s.idx === turnIdx) : null;
  // UX P4.3: das Licht wandert von Sitz zu Sitz; beim Ausgehen bleibt es, wo es war
  const lampAt = useRef(null);
  if (lampSeat) lampAt.current = { left: lampSeat.x + SEAT_W / 2, top: lampSeat.y + 24, "--lamp": colorVar(lampSeat.p.color) };
  const nextIdx = nextUp(game);
  const small = seats.length + 1 > 7;
  // Beim Aufdecken liegen die neuen Karten erst nach „Liegt“
  const shown = end && !outcome.foldWin ? 5 : cardsShown(dealing ? game.phase - 1 : game.phase);
  const ev = play ? lastEvent(game) : null;
  const myTag = play ? seatTag(game, mine) : null;

  let evText = "";
  // Hinweistext des Rechenkerns (z. B. „Lea spielt ab der nächsten Hand mit“);
  // „Blinds gesetzt …“ steht schon als Betrag an den Sitzen
  const notice = game.notice && !game.notice.startsWith("Blinds gesetzt") ? game.notice : "";
  if (dealing) evText = notice;
  if (play) evText = [notice, ev && T.event(ev.kind, ev.id === mine.id && !shared ? null : byId(ev.id)?.name, ev.amount)].filter(Boolean).join(" ");
  if (show) {
    evText = [game.runout && T.runout, showBack && T.back(showBack.amt, nameOf(showBack.id))].filter(Boolean).join(" ") || T.showCards;
  }
  if (end) {
    evText = [
      blocked === "chips" && T.needChips, blocked && blocked !== "chips" && T.needActive,
      beerNow && beerPayer && T.drinks(nameOf(beerPayer.id)),
      settings.blindUp > 0 && bbNext > blindsFor(game.handNum, settings).b && T.blindsUp(sbNext, bbNext),
      iReady && notReady.length > 0 && T.waitingFor(notReady.length), notice,
    ].filter(Boolean).join(" ");
  }

  // UX P3.5: wer raus ist, erfährt, wann Rebuy geht
  const outNow = mine.out && !end;
  let big = "", sub = "", due = "";
  if (myTurn) {
    big = shared ? T.sharedTurn(mine.name) : T.yourTurn;
    // UX P3.7: was der Zug kostet, steht in der Hauptzeile
    due = folding ? "" : toCall > 0 ? T.due(callCost) : mine.noob ? T.explainFree.replace(/\.$/, "") : T.dueFree;
    const noOpponent = !can && toCall > 0 && turn.chips > toCall && !opponentCanBet(game); // M8
    const shortAllIn = !can && !noOpponent && turn.acted && turn.bet < game.curBet && turn.chips + turn.bet > game.curBet;
    sub = hint?.text ?? (folding || calling !== null ? ""
      : slow ? T.sending
      : clockMs !== null ? T.clockMine(toCall > 0)
      : noOpponent ? T.noOpponent
      : shortAllIn ? T.shortAllIn
      : toCall === 0 && to === null ? T.doubleTap
      : "");
  } else if (play && turn) {
    big = T.isTurn(turn.name);
    sub = hint?.text ?? (outNow ? (rebuyQueued ? T.rebuyQueuedSub : T.outWaitRebuy) : mine.folded ? T.outThisHand : nextIdx >= 0 && players[nextIdx] === mine ? T.nextUp : "");
  } else if (dealing) {
    big = deal.iDeal ? T.dealYou(game.phase) : T.dealOther(deal.dealerName);
    sub = hint?.text ?? (deal.iDeal ? T.dealThen : deal.may ? T.dealMayToo : outNow ? (rebuyQueued ? T.rebuyQueuedSub : T.outWaitRebuy) : "");
  } else if (show) {
    big = potLabel ? T.whoWinsPot(potLabel) : T.whoWins;
    if (!proposal) sub = note ?? (split ? T.pickSplit : T.pickHow);
    else if (iVote && !iAgreed) {
      const who = joinNames(winIds(proposal.winners).map((id) => nameOf(id) ?? T.you));
      sub = `${T.proposal(nameOf(players.find((p) => p.uid === proposal.by)?.id), T.giveTo(curPot.amt, who))} ${T.askAgree}`;
    }
    else sub = missing.length ? T.confirming(joinNames(missing.map((id) => nameOf(id) ?? "du")), missing.length) : "";
    if (!sub && outNow) sub = rebuyQueued ? T.rebuyQueuedSub : T.outWaitRebuy;
  } else if (end) {
    const [first, ...rest] = outcome.results;
    const back = outcome.back && T.back(outcome.back.amt, nameOf(outcome.back.id));
    big = first ? wonLine(first) : back ?? "";
    const nd = nextDealer(game);
    const parts = [
      outcome.foldWin && T.allFolded,
      ...rest.map((r) => (r.label !== null ? T.potLine(r.label, wonLine(r)) : `${wonLine(r)}.`)),
      first && back,
    ].filter(Boolean);
    sub = parts.length ? parts.join(" ") : nd >= 0 ? T.nextDeal(nameOf(players[nd].id)) : "";
  }

  // Uhr startet, während ich dran bin: einmal kurz vibrieren
  const myClock = myTurn && clockMs !== null;
  useEffect(() => {
    if (!myClock) return;
    vibrate(80);
  }, [myClock]);

  // Licht an außerhalb des eigenen Zugs (den macht OnlineGame): Vibration und Ton, nach 20 s nochmal
  const litKey = !play && lit ? `${screen}:${game.handNum}:${game.phase}:${game.potIdx}:${proposal?.id ?? ""}` : null;
  useEffect(() => {
    if (!litKey) return;
    const buzz = () => { vibrate(80); playTurnSound(); };
    buzz();
    const timer = setTimeout(buzz, REPEAT_MS);
    return () => clearTimeout(timer);
  }, [litKey]);

  // Maße: Fläche mit Sitzen und Pot so groß, dass alles ohne Scrollen passt
  const compact = box.h < COMPACT_H;
  const usable = box.h - box.top - box.bottom - TRAY_H[compact ? "compact" : "full"] - BIG_H[compact ? "compact" : "full"];
  const k = Math.max(0.5, Math.min(box.w / STAGE_W, usable / H, 1.25));
  const stage = { left: (box.w - STAGE_W * k) / 2, top: box.top, width: STAGE_W, height: H, transform: `scale(${k})`, "--k": k };

  const stripe = stripeOf(mine.color);
  // UX P3.3: offenes Menü am eigenen Zug: der Knopf unten sagt, dass ich dran bin
  const backLabel = myTurn ? (shared ? T.sharedBack(mine.name, callCost) : T.backYourTurn(callCost)) : null;
  const shares = end ? known?.shares ?? [] : potShares(players);
  const potShown = fun.pot ?? (show ? curPot?.amt ?? 0 : end ? outcome.total : pot);
  const gripLeft = `clamp(0px, calc(${(frac * 100).toFixed(2)}% - 20px), calc(100% - 40px))`;
  // UX P4.2: außerhalb des eigenen Zugs ist die Rolle so lang wie mein Stack im Vergleich
  // zum größten Stack am Tisch; was ich gerade gewonnen habe, steht hinten hell dran
  const rollStack = !myTurn;
  const maxStack = Math.max(1, ...players.filter((p) => !p.gone).map((p) => p.chips));
  const myStack = fun.stack ?? mine.chips;
  const rollCount = !rollStack ? CHIPS : myStack > 0 ? Math.max(1, Math.round((CHIPS * myStack) / maxStack)) : 0;
  const wonNow = end ? outcome.won[mine.id] ?? 0 : 0;
  const rollWon = wonNow > 0 ? Math.min(rollCount, Math.max(1, Math.round((CHIPS * wonNow) / maxStack))) : 0;

  return (
    <div ref={root} className={`v3 ${lit ? "lit" : ""} ${compact ? "compact" : ""}`}
      style={{ "--seat": colorVar(mine.color), "--stripe": stripe }} onPointerUp={feltUp}>
      <span ref={probe} className="v3probe" aria-hidden="true" />
      <div className="v3bg" aria-hidden="true" />
      <div className="v3stage v3lampLayer" style={stage} aria-hidden="true">
        <div className={`v3lamp ${lampSeat ? "on" : ""}`} style={lampAt.current ?? undefined} />
      </div>
      <div className="v3light" aria-hidden="true" />
      <FunWave wave={fun.wave} />
      <div className="v3grain" aria-hidden="true" />

      <div className="v3head">
        <div className="info">
          {T.hand(game.handNum)}<br />{T.blinds(sb, bb)}
          {settings.blindUp > 0 && <> · {T.riseIn(settings.blindUp - ((game.handNum - 1) % settings.blindUp))}</>}
        </div>
        <button type="button" className="v3menuBtn" aria-label={T.menuOpen} onClick={() => setMenu(true)}>
          <svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
            <path d="M4 9h18M4 17h18" />
          </svg>
        </button>
        {onClock && play && turn && (
          <button type="button" className={`v3clockBtn ${clockMs !== null ? "on" : ""}`} aria-pressed={clockMs !== null}
            aria-label={clockMs !== null ? T.clockStop : T.clockStart(turn.name)} disabled={busy} onClick={onClock}>
            <IconClock />
          </button>
        )}
      </div>

      <div className={`v3stage ${k < DENSE_K ? "dense" : ""}`} style={stage}>
        {seats.map(({ p, idx, x, y }) => {
          const isTurn = play && idx === turnIdx; // beim Aufdecken nur der Lichtkreis am Dealer
          const isDealer = p.id === dealerId;
          // Marke und was ein Tipp auf den Sitz tut, je Zustand
          let tagText = "", plain = false, off = p.folded || p.away, ring = false, onTap = null, pressed, lockKey;
          if (play || dealing) {
            const tag = seatTag(game, p);
            tagText = tag ? T.tag(tag.kind, tag.amount) : "";
            plain = tag?.kind === "fold";
          } else if (show) {
            const can = voterIds.includes(p.id);
            off = !can;
            ring = picked.includes(p.id);
            tagText = ring ? T.wins : "";
            if (can && canPick) { onTap = () => toggleWinner(p.id); pressed = ring; }
          } else if (end) {
            const won = outcome.won[p.id] ?? 0;
            off = p.out || p.away;
            ring = won > 0;
            if (p.out && isAdmin) {
              tagText = armedSeat === p.id ? T.sure : T.rebuyFor(buyInLabel(settings, null));
              onTap = () => rebuyFor(p);
              lockKey = armedSeat === p.id ? "sure" : ""; // zweiter Tipp erst nach 400 ms
            } else {
              tagText = won > 0 ? T.plus(won) : p.out ? T.tagOut : p.away ? T.tagPause : isReady(p) ? T.tagReady : "";
              plain = !won && !p.out && !p.away;
            }
          }
          const Tag = !onTap ? "div" : lockKey !== undefined ? LockButton : "button";
          return (
            <Tag key={p.id} data-seat={p.id} type={onTap ? "button" : undefined} {...(lockKey !== undefined ? { lockKey } : {})} onClick={onTap ?? undefined} aria-pressed={pressed}
              disabled={onTap ? busy : undefined}
              className={`v3seat ${off ? "off" : ""} ${isTurn ? "turn" : ""} ${fun.allInSeat === p.id ? "funAllIn" : ""} ${ring ? "picked" : ""} ${small ? "small" : ""} ${onTap ? "pick" : ""}`}
              style={{ left: x, top: y, "--c": colorVar(p.color) }}
              role={onTap ? undefined : "img"} aria-label={T.seatLabel(p.name, p.chips, tagText, isDealer, isTurn)}>
              <span className="disc">
                <span className="fill" />
                <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">{SUIT_SHAPE[SUIT_OF[p.color]]}</svg>
                {isDealer && <span className="d v3num">D</span>}
                {fun.runs[p.id] > 1 && <span className="funRun v3num" aria-label={FT.streak(fun.runs[p.id])}>{fun.runs[p.id]}</span>}
                {isTurn && clockMs !== null && (
                  <svg className="clockRing" viewBox="0 0 66 66" aria-hidden="true">
                    <circle cx="33" cy="33" r="30" pathLength="100" strokeDasharray="100"
                      strokeDashoffset={100 * (1 - Math.min(1, clockMs / clockTotal))} />
                  </svg>
                )}
              </span>
              <span className="name">{p.name}</span>
              <span className="chips v3num">{num(p.chips)}</span>
              {tagText && <span className={`tag ${plain ? "plain" : ""}`}>{tagText}</span>}
            </Tag>
          );
        })}

        <div className="v3center">
          {fun.alert && (
            <div className="funAlert" key={fun.alert.key} style={{ "--c": colorVar(fun.alert.color) }} role="status">
              <span className="v3num">{fun.alert.text}</span>
            </div>
          )}
          <div className="cards" role="img" aria-label={T.cards(PHASES[game.phase], shown)}>
            {[0, 1, 2, 3, 4].map((i) => {
              const turning = fun.flip && i < shown && i >= fun.flip.from && i < fun.flip.to;
              return <span key={i} className={`${i < shown ? "on" : ""} ${turning ? "flip" : ""}`}
                style={turning ? { animationDelay: `${(i - fun.flip.from) * 120}ms` } : undefined} />;
            })}
          </div>
          <div className="potLbl">{show ? T.potName(potLabel) : end ? T.inPot : T.pot}</div>
          <div className={`pot v3num ${potShown > 9999 ? "long" : ""}`}>{num(potShown)}</div>
          {/* UX P4.7: je Person ein Abschnitt mit Lücke und Kartenzeichen, nicht nur Farbe */}
          <div className="roll" aria-hidden="true">
            {shares.map((s) => (
              <span key={s.id} className="seg">
                <span className="edges">
                  {Array.from({ length: s.count }, (_, i) => (
                    <Edge key={i} c={colorVar(s.color)} st={stripeOf(s.color)} o={(i * 7 + s.id * 5) % 26} />
                  ))}
                </span>
                <svg width="12" height="12" viewBox="0 0 24 24">{SUIT_SHAPE[SUIT_OF[s.color]]}</svg>
              </span>
            ))}
          </div>
          {myTurn && clockMs !== null ? (
            <div className="event secs v3num" aria-hidden="true">{T.clockSecs(Math.ceil(clockMs / 1000))}</div>
          ) : (
            <div className="event">{evText}</div>
          )}
        </div>
      </div>

      <div className="v3fg">
        <div style={{ height: box.top + H * k, flex: "none" }} />
        <div className="v3big" role="status" aria-live="polite">
          {/* UX P2.5: solange die Welle eines anderen Siegers läuft, steht hier groß „Lea +1.600“ */}
          {fun.wave?.text && !myTurn ? (
            <div className="t funWaveName v3num" key={fun.wave.key} style={{ animationDuration: `${fun.wave.ms}ms` }}>{fun.wave.text}</div>
          ) : (
            <>
              <div className={`t ${myTurn ? "mine" : big.length > 16 ? "long" : ""}`}>{big}{due && <span className="due">{due}</span>}</div>
              <div className="s" key={hint?.key}>{sub}</div>
            </>
          )}
        </div>

        <div className={`v3tray ${myTurn ? "acting" : ""} ${play ? "" : "result"}`}>
          <div className="top">
            <div className="mineStack">
              <span>{shared ? (cost ? T.sharedBets(mine.name) : T.sharedChips(mine.name)) : cost ? T.youBetLbl : T.yourChips}</span>
              <span className="v3num n">{num(cost || (fun.stack ?? mine.chips))}</span>
              {mine.id === dealerId && <span className="d v3num" aria-label={T.dealer}>D</span>}
            </div>
            <div className="right">
              {myTurn ? (cost ? T.leftOverAmt(mine.chips - cost) : "") : myTag ? T.tag(myTag.kind, myTag.amount)
                : end && outcome.won[mine.id] ? T.plus(outcome.won[mine.id]) : show && picked.includes(mine.id) ? T.wins
                : fun.runs[mine.id] > 1 ? FT.streakShort(fun.runs[mine.id]) : ""}
            </div>
          </div>

          <div className={`v3roll ${(mine.folded && !end) || mine.out ? "off" : ""} ${rollStack ? "stack" : ""}`}>
            {myTurn && (
              <input type="range" min={game.curBet} max={range.max} step={sb} value={to ?? game.curBet}
                onChange={onRange} disabled={!ready || !can} aria-label={T.slider}
                aria-valuetext={to !== null ? T.sliderRaise(to) : toCall > 0 ? T.sliderCall(callCost) : T.sliderCheck} />
            )}
            <div className={`chips ${can && ready ? "grab" : ""}`}
              onPointerDown={rollDown} onPointerMove={rollMove} onPointerUp={rollUp} onPointerCancel={rollUp}>
              {Array.from({ length: rollCount }, (_, i) => (
                <Edge key={i} c="var(--seat)" st="var(--stripe)" o={(i * 23) % 66}
                  className={`${i < lifted ? (flying ? "up fly" : "up") : ""} ${i >= rollCount - rollWon ? "won" : ""}`}
                  style={rollWon && i >= rollCount - rollWon ? { animationDelay: `${(i - (rollCount - rollWon)) * 40}ms` } : undefined} />
              ))}
              {can && ready && (
                <span className="grip" style={{ left: gripLeft }} aria-hidden="true">
                  <svg width="26" height="20" viewBox="0 0 26 20" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 4L3 10l6 6M17 4l6 6-6 6" />
                  </svg>
                </span>
              )}
            </div>
          </div>

          {myTurn && (
            <>
              <div className="v3stops">
                {!can ? (
                  <div className="none">{T.noRaise}</div>
                ) : (
                  <>
                    <LockButton className="pm" disabled={!ready || to === null} aria-label={T.less(sb)}
                      onClick={() => choose(stepRaise(game, sb, to, -1))}>−</LockButton>
                    {stops.map((s) => (
                      <LockButton key={s.key} className={`stop ${to === s.to ? "on" : ""}`} aria-pressed={to === s.to}
                        disabled={!ready} onClick={() => choose(to === s.to ? null : s.to)}>
                        {T.stop[s.key]}<b className="v3num">{num(s.key === "allIn" ? mine.chips : s.to)}</b>
                      </LockButton>
                    ))}
                    <LockButton className="pm" disabled={!ready || raiseAll} aria-label={T.more(sb)}
                      onClick={() => choose(stepRaise(game, sb, to, 1))}>+</LockButton>
                  </>
                )}
              </div>

              {folding || calling !== null ? (
                <div className="v3acts folding">
                  <div className="gone">{folding ? T.folded : T.calling(calling)}</div>
                  <LockButton className="act primary" onClick={folding ? unfold : uncall}>{T.undoFold}</LockButton>
                </div>
              ) : (
                <div className="v3acts">
                  <LockButton className="act" lockKey={armed === "fold" ? "sure" : ""} disabled={!ready} onClick={fold}>
                    {armed === "fold" ? T.foldSure : B.fold}
                  </LockButton>
                  <LockButton className={`act ${to === null ? "primary" : ""}`} lockKey={armed === "call" ? "sure" : ""} disabled={!ready} onClick={callGo}>
                    {armed === "call" ? T.allInSure(callCost) : toCall > 0 ? (callAll ? B.allIn : B.call) : B.check}
                    {toCall > 0 && armed !== "call" && <span className="v3num n">{num(callCost)}</span>}
                  </LockButton>
                  <LockButton className={`act ${to !== null ? "primary" : ""}`} lockKey={armed === "raise" ? "sure" : raiseArm ? `to${raiseArm}` : ""} disabled={!ready || !can} onClick={raiseGo}>
                    {armed === "raise" ? T.allInSure(mine.chips) : raiseAll ? B.allIn : game.curBet ? (to !== null ? B.raiseTo : B.raise) : B.bet}
                    {to !== null && armed !== "raise" && <span className="v3num n">{num(raiseAll ? mine.chips : to)}</span>}
                  </LockButton>
                </div>
              )}
            </>
          )}

          {dealing && deal.may && (
            <div className="v3one">
              <LockButton className="act primary" disabled={busy} onClick={onDealt}>
                {pending === "dealt" ? "…" : T.dealButton}
              </LockButton>
            </div>
          )}

          {show && !proposal && (
            <div className="v3one three">
              <LockButton className={`act ${picked.includes(mine.id) ? "on" : ""}`} aria-pressed={picked.includes(mine.id)}
                disabled={!iVote || !canPick} onClick={() => toggleWinner(mine.id)}>{shared ? T.sharedWins(mine.name) : T.iWin}</LockButton>
              <LockButton className={`act ${split ? "on" : ""}`} aria-pressed={split}
                disabled={!canPick || voterIds.length < 2} onClick={toggleSplit}>{T.split}</LockButton>
              <LockButton className="act primary" disabled={busy || picked.length === 0}
                onClick={() => onSend({ action: "propose", winners: picked, potIdx: game.potIdx, handNum: game.handNum })}>
                {pending === "propose" ? "…" : giveLabel(picked)}
              </LockButton>
            </div>
          )}
          {show && proposal && iVote && !iAgreed && (
            <div className="v3one half">
              <LockButton className="act" disabled={busy}
                onClick={() => onSend({ action: "vote", voteId: proposal.id, agree: false })}>{T.disagree}</LockButton>
              <LockButton className="act primary" disabled={busy}
                onClick={() => onSend({ action: "vote", voteId: proposal.id, agree: true })}>{pending === "vote" ? "…" : T.agree}</LockButton>
            </div>
          )}
          {show && proposal && (iProposed || iAgreed) && (
            <div className="v3one">
              <LockButton className="act" disabled={busy}
                onClick={() => onSend({ action: "vote", voteId: proposal.id, agree: false })}>{iProposed ? T.withdraw : T.rejectAfter}</LockButton>
            </div>
          )}
          {show && proposal && isAdmin && missing.length > 0 && (
            <div className="v3admin">
              <LockButton className="act" disabled={busy}
                onClick={() => onSend({ action: "award", winners: proposal.winners, potIdx: game.potIdx, handNum: game.handNum })}>
                {T.forceAward(missing.length)}
              </LockButton>
            </div>
          )}

          {/* UX P3.5: raus, während die anderen spielen: Rebuy für die nächste Hand vormerken */}
          {outNow && !mine.gone && (play || dealing || show) && (
            <div className="v3one">
              {rebuyQueued ? (
                <LockButton key="queued" className="act" aria-pressed="true" lockKey="done" disabled={busy}
                  onClick={() => onSend({ action: "rebuyNext", cancel: true })}>
                  {T.rebuyQueued}<span className="small">{T.readyUndo}</span>
                </LockButton>
              ) : (
                <LockButton key="queue" className="act primary" lockKey="open" disabled={busy} onClick={() => setRebuyText("")}>{T.rebuyNext}</LockButton>
              )}
            </div>
          )}

          {end && (
            <div className="v3one">
              {mine.out ? (
                <LockButton key="rebuy" className="act primary" disabled={busy} onClick={() => setRebuyText("")}>{T.rebuyMe}</LockButton>
              ) : mine.away ? (
                <LockButton key="resume" className="act primary" disabled={busy}
                  onClick={() => onSend({ action: "pause", targetId: mine.uid })}>{T.resume}</LockButton>
              ) : !blocked && (
                shared ? (
                  <LockButton key="next" className="act primary" lockKey="open" disabled={busy}
                    onClick={() => onSend({ action: "nextHand", handNum: game.handNum })}>{T.nextHandBtn}</LockButton>
                ) : (
                <LockButton key="ready" className={`act ${iReady ? "" : "primary"}`} aria-pressed={iReady} lockKey={iReady ? "done" : "open"} disabled={busy}
                  onClick={() => onSend({ action: "ready", handNum: game.handNum })}>
                  {iReady ? T.readyDone : T.ready}
                  {iReady && <span className="small">{T.readyUndo}</span>}
                </LockButton>
                )
              )}
            </div>
          )}
          {end && isAdmin && (
            <div className="v3admin">
              <LockButton className={`act ${armEnd ? "warn" : ""}`} lockKey={armEnd ? "sure" : ""} disabled={busy}
                onClick={() => (armEnd ? (setArmEnd(false), onSend({ action: "endEvening" })) : setArmEnd(true))}>
                {armEnd ? T.sure : T.endEvening}
              </LockButton>
              {notReady.length > 0 && !blocked && !shared && (
                <LockButton className="act" disabled={busy}
                  onClick={() => onSend({ action: "nextHand", handNum: game.handNum })}>{T.forceStart}</LockButton>
              )}
            </div>
          )}
        </div>
      </div>

      <FunMoment moment={fun.moment} numRef={fun.numRef} onSkip={fun.skip} />
      <canvas ref={fun.canvasRef} className="funFx" aria-hidden="true" />
      {banner}
      {banner2 && (
        // UX P4.1: eine Zeile, verdeckt keine Gegner und Blinds; Blinds stehen links oben, der Dealer am Sitz
        <div className="v3banner" key={banner2.key} role="status" aria-live="polite" aria-label={[banner2.title, banner2.hint].filter(Boolean).join(". ")}>
          <span className="t">{banner2.title}</span>
          {shared ? <span className="me">{T.sharedDealer(byId(dealerId)?.name ?? "")}</span>
            : mine.id === dealerId && <span className="me">{T.youDealer}</span>}
        </div>
      )}

      {/* Neues Menü (src/menue/GameMenu.jsx): Blatt mit Stand, Hände, Tisch */}
      {menu && gameMenu && (
        <div className="mn overlay">{gameMenu({ onClose: () => setMenu(false), soundMode, onSound: cycleSound, backLabel })}</div>
      )}
      {menu && !gameMenu && (
        <div className="v3sheet" role="dialog" aria-modal="true" aria-label={T.menuTitle}>
          <div className="title">{T.menuTitle}</div>
          <div className="items">
            {["ranking", "players", "settings", "hands"].filter((key) => panels?.[key]).map((key) => (
              <button type="button" key={key} className="item" onClick={() => { setMenu(false); setPanel(key); }}>{T.menu[key]}</button>
            ))}
            <button type="button" className="item" aria-label={FT.soundLabel(FT.sound[soundMode])} onClick={cycleSound}>
              {FT.soundItem(FT.sound[soundMode])}
            </button>
          </div>
          <button type="button" className="back" onClick={() => setMenu(false)}>{backLabel ?? T.backToTable}</button>
        </div>
      )}
      {panel && panels?.[panel] && <Panel onClose={() => setPanel(null)}>{panels[panel]}</Panel>}
      {(end || outNow) && rebuyText !== null && mine.out && (
        <Panel onClose={() => setRebuyText(null)}>
          <div className="title">{end ? T.rebuyTitle : T.rebuyNextTitle}</div>
          <BuyInField settings={settings} value={rebuyText} onChange={setRebuyText} label={T.rebuyTitle} />
          <div className="row" style={{ marginTop: 12 }}>
            <Button onClick={() => setRebuyText(null)}>{T.cancel}</Button>
            <Button primary disabled={busy || (parseAmount(rebuyText) !== null && !(parseAmount(rebuyText) > 0))}
              onClick={() => { onSend({ action: end ? "rebuy" : "rebuyNext", amount: parseAmount(rebuyText) }); setRebuyText(null); }}>{T.buyNow}</Button>
          </div>
        </Panel>
      )}
    </div>
  );
}
