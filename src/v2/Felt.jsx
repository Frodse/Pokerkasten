import { useEffect, useRef, useState } from "react";
import { v2 as T, num } from "../text/de.js";
import { SeatChip, seatStyle } from "../ui/components.jsx";
import { useReducedMotion } from "../ui/slides.jsx";
import { breakDown, denominations, classifyBet } from "./chipMath.js";
import { ChipColumn, ChipFace, levelOf, rolesOf, RoleMarks } from "./Chips.jsx";
import { CornerMenu, Panel } from "./Menu.jsx";
import SeatRail from "./SeatRail.jsx";
import { PHASES } from "../../supabase/functions/_shared/engine.js";

/* Version 2 (docs/design.md Kap. 16): grünes Feld, sonst fast nichts.
   Oben, wer dran ist; Mitte der Pot und was zu zahlen ist; unten die
   eigenen Chips nach Wert. Wer dran ist, leuchtet am Rand in seiner Farbe.

   Setzen: Stapel antippen oder vom Stapel nach oben wischen legt einen Chip
   in die „Hand“ (beides gleich); die gesammelte Hand nach oben
   wischen (sie folgt dem Finger und zieht immer stärker, wie ein Magnet)
   hebt sie an und fragt nach: erst „Setzen“ schickt ab, „Zurück“ lässt
   die Chips in der Hand. Knopf „Mitgehen“/„Check“, Doppel-Tipp aufs Feld = Check, Feld
   lang nach unten ziehen = Fold. Was erlaubt ist, entscheidet classifyBet
   bzw. der Rechenkern; der Server prüft sowieso noch einmal. */

const SEND_PX = 80;       // so weit hochziehen, dann fliegen die Chips
const STACK_PX = 30;      // vom Stapel in die Hand reicht ein kurzer Wisch
const FLICK = -0.6;       // oder so schnell (px/ms) nach oben
const FOLD_PX = 120;      // so weit nach unten ziehen = Fold
const TAP_PX = 8;         // darunter ist es ein Tipp, kein Wisch
const DOUBLE_MS = 320;    // Doppel-Tipp
const HINT_MS = 2200;
const FLY_MS = 260;
const SHOW_PICKED = 10;   // so viele Chips in der Hand zeichnen
const BANNER_MS = 3000;   // Runden-Banner oben (wie V1, 15.3)

// Magnet: je weiter gezogen, desto stärker folgt die Hand
const magnet = (dy) => (dy < 0 ? dy * (1 + -dy / 220) : dy * 0.25);

// Betrag → einzelne Chipwerte (für den Mitgehen-Knopf, damit Chips fliegen)
const asChips = (amount, sb) => breakDown(amount, denominations(sb)).flatMap((c) => Array(c.count).fill(c.value)).reverse();

function betLabel(r, toCall) {
  if (r.error === "toCall") return T.betNeedCall(r.need);
  if (r.error === "minRaise") return T.betNeedMin(r.need);
  if (r.error) return r.reason ?? "";
  if (r.kind === "call") return T.betCall;
  if (r.allIn) return T.betAllIn;
  return toCall > 0 ? T.betRaise(r.amount) : T.betOpen(r.amount);
}

export default function Felt({ game, turn, myTurn, mine, pot, toCall, sb, dealerId, blinds, banner, onAct, busy, panels }) {
  const reduced = useReducedMotion();
  const [picked, setPicked] = useState([]);   // gewählte Chipwerte, in Tipp-Reihenfolge
  const [sent, setSent] = useState(false);    // abgeschickt, warten auf den neuen Stand
  const [hint, setHint] = useState(null);
  const [foldPull, setFoldPull] = useState(0);
  const handRef = useRef(null);
  const drag = useRef(null);
  const lastTap = useRef(0);
  const flight = useRef(null); // laufende Flug-Animation (bleibt oben stehen, bis der Stand kommt)
  const swallow = useRef(false); // nach einem Wisch auf dem Stapel zählt der Klick nicht
  const [panel, setPanel] = useState(null); // offene Seite aus dem Klappmenü
  const [banner2, setBanner2] = useState(null); // Runden-Banner mit Anweisung für den Dealer
  const [menuOpen, setMenuOpen] = useState(false); // offen: Spielerleiste weicht aus
  const [staged, setStaged] = useState(null); // hochgewischt, wartet auf „Setzen“ (Aktion aus classifyBet)

  const live = !!mine && !mine.gone;
  const canPlay = myTurn && live && !busy && !sent;
  const pickedSum = picked.reduce((s, v) => s + v, 0);
  const left = live ? mine.chips - pickedSum : 0;
  const chips = live ? breakDown(left, denominations(sb)) : [];
  const result = myTurn && pickedSum > 0 ? classifyBet(game, pickedSum) : null;

  // Neuer Zug, neue Straße oder neuer Stack: Hand leeren
  const turnKey = `${game.handNum}:${game.phase}:${game.cur}:${game.curBet}:${mine?.chips}:${myTurn}`;
  const land = () => { flight.current?.cancel(); flight.current = null; };
  useEffect(() => { land(); setPicked([]); setSent(false); setFoldPull(0); setStaged(null); }, [turnKey]);
  // Server hat abgelehnt (busy vorbei, Stand gleich): Chips zurück in die Hand
  const wasBusy = useRef(false);
  useEffect(() => {
    if (wasBusy.current && !busy) { land(); setSent(false); }
    wasBusy.current = busy;
  }, [busy]);

  // Neue Runde oder neue Hand: Banner oben, kommt aus dem Spielstand (announce)
  const announceKey = game.announce ? `${game.handNum}:${game.phase}:${game.announce.title}` : null;
  useEffect(() => {
    if (!announceKey) return;
    setBanner2({ ...game.announce, key: announceKey });
    const timer = setTimeout(() => setBanner2(null), BANNER_MS);
    return () => clearTimeout(timer);
  }, [announceKey]);
  const iAmDealer = !!mine && mine.id === dealerId;

  useEffect(() => {
    if (!hint) return;
    const timer = setTimeout(() => setHint(null), HINT_MS);
    return () => clearTimeout(timer);
  }, [hint]);

  const say = (text) => setHint({ text, key: Date.now() });

  function pick(value) {
    if (!canPlay || staged || value > left) return;
    setPicked([...picked, value]);
  }
  function unpick() {
    if (!canPlay || staged || !picked.length) return;
    setPicked(picked.slice(0, -1));
  }

  // Hand fliegt oben raus, danach geht die Aktion an den Server
  function fly(from, action) {
    setSent(true);
    const el = handRef.current;
    if (!el || reduced) { action(); return; }
    const anim = el.animate(
      [{ transform: `translate3d(0, ${from}px, 0)`, opacity: 1 }, { transform: `translate3d(0, ${-window.innerHeight}px, 0) scale(.7)`, opacity: .9 }],
      { duration: FLY_MS, easing: "cubic-bezier(.55, 0, 1, .45)", fill: "forwards" },
    );
    flight.current = anim;
    anim.onfinish = () => action();
  }
  function springBack(from) {
    const el = handRef.current;
    if (!el) return;
    el.style.transform = "";
    if (reduced || !from) return;
    el.animate(
      [{ transform: `translate3d(0, ${from}px, 0)` }, { transform: "translate3d(0, 12px, 0)", offset: .6 }, { transform: "none" }],
      { duration: 320, easing: "cubic-bezier(.25, 1, .5, 1)" },
    );
  }

  /* ── Nachfragen vor dem Setzen ── */
  const stageY = () => -Math.round(window.innerHeight * 0.2); // so weit schwebt die Hand hoch
  function stage(r, from) {
    const el = handRef.current;
    setStaged(r);
    if (!el) return;
    el.style.transform = `translate3d(0, ${stageY()}px, 0)`;
    if (!reduced) el.animate(
      [{ transform: `translate3d(0, ${from}px, 0)` }, { transform: `translate3d(0, ${stageY()}px, 0)` }],
      { duration: 240, easing: "cubic-bezier(.25, 1, .5, 1)" },
    );
  }
  function confirm() {
    if (!staged || busy || sent) return;
    const r = staged;
    fly(stageY(), r.kind === "call" ? () => onAct("call") : () => onAct("raise", r.amount));
  }
  function unstage() {
    const from = stageY();
    setStaged(null);
    springBack(from);
  }

  /* ── Gesten: Hand hochwischen ── */
  function handDown(e) {
    if (!canPlay || staged || !picked.length) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    drag.current = { kind: "hand", id: e.pointerId, y: e.clientY, t: performance.now(), v: 0, dy: 0 };
  }
  function handMove(e) {
    const d = drag.current;
    if (!d || d.kind !== "hand" || d.id !== e.pointerId) return;
    e.stopPropagation();
    const now = performance.now();
    const dy = e.clientY - d.y;
    d.v = (dy - d.dy) / Math.max(1, now - d.t);
    d.t = now; d.dy = dy;
    if (handRef.current) handRef.current.style.transform = `translate3d(0, ${magnet(dy)}px, 0)`;
  }
  function handUp(e) {
    const d = drag.current;
    if (!d || d.kind !== "hand" || d.id !== e.pointerId) return;
    e.stopPropagation();
    drag.current = null;
    const from = magnet(d.dy);
    if (Math.abs(d.dy) < TAP_PX) { springBack(0); unpick(); return; }
    const thrown = d.dy < -SEND_PX || (d.dy < -TAP_PX * 2 && d.v < FLICK);
    if (!thrown) { springBack(from); return; }
    const r = classifyBet(game, pickedSum);
    if (r.error) { springBack(from); say(betLabel(r, toCall)); return; }
    stage(r, from);
  }

  /* ── Gesten: einzelnen Chip vom Stapel hochwischen ── */
  function stackDown(e, value) {
    if (!canPlay || staged) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    drag.current = { kind: "stack", id: e.pointerId, y: e.clientY, t: performance.now(), v: 0, dy: 0, value, top: e.currentTarget.querySelector(".top") };
  }
  function stackMove(e) {
    const d = drag.current;
    if (!d || d.kind !== "stack" || d.id !== e.pointerId) return;
    e.stopPropagation();
    const now = performance.now();
    const dy = Math.min(0, e.clientY - d.y);
    d.v = (dy - d.dy) / Math.max(1, now - d.t);
    d.t = now; d.dy = dy;
    if (d.top) d.top.style.transform = `translate3d(0, ${magnet(dy)}px, 0)`;
  }
  function stackUp(e) {
    const d = drag.current;
    if (!d || d.kind !== "stack" || d.id !== e.pointerId) return;
    e.stopPropagation();
    drag.current = null;
    if (d.top) d.top.style.transform = "";
    if (-d.dy < TAP_PX) return; // Tipp: das erledigt onClick
    swallow.current = true;
    // wie ein Tipp: der Chip kommt nach vorn in die Hand, abgeschickt wird gesammelt
    const thrown = d.dy < -STACK_PX || (d.dy < -TAP_PX * 2 && d.v < FLICK);
    if (thrown) pick(d.value);
  }
  function stackClick(value) {
    if (swallow.current) { swallow.current = false; return; }
    pick(value);
  }

  /* ── Gesten auf dem Feld: Doppel-Tipp = Check, lang runterziehen = Fold ── */
  function feltDown(e) {
    if (!canPlay || e.target.closest("button, .v2hand, .v2turn, .v2menu, .v2panel")) return;
    drag.current = { kind: "felt", id: e.pointerId, x: e.clientX, y: e.clientY, dy: 0 };
  }
  function feltMove(e) {
    const d = drag.current;
    if (!d || d.kind !== "felt" || d.id !== e.pointerId) return;
    d.dy = Math.max(0, e.clientY - d.y);
    if (d.dy > TAP_PX) setFoldPull(d.dy);
  }
  function feltUp(e) {
    const d = drag.current;
    if (!d || d.kind !== "felt" || d.id !== e.pointerId) return;
    drag.current = null;
    const moved = Math.abs(e.clientY - d.y) + Math.abs(e.clientX - d.x);
    setFoldPull(0);
    if (d.dy >= FOLD_PX) { setSent(true); onAct("fold"); return; }
    if (moved >= TAP_PX) return;
    const now = performance.now();
    if (now - lastTap.current < DOUBLE_MS) {
      lastTap.current = 0;
      if (toCall === 0) { setSent(true); onAct("check"); } else say(T.noCheck(toCall));
    } else lastTap.current = now;
  }
  const feltCancel = () => { drag.current = null; setFoldPull(0); };

  // Knopf: genau den Mitgehbetrag hochwerfen bzw. checken
  function quick() {
    if (!canPlay) return;
    if (toCall === 0) { setSent(true); onAct("check"); return; }
    setPicked(asChips(Math.min(toCall, mine.chips), sb));
    requestAnimationFrame(() => requestAnimationFrame(() => fly(0, () => onAct("call"))));
  }

  const trayShift = foldPull > 0 ? Math.min(foldPull, FOLD_PX) * 0.4 : 0;

  return (
    <div className={`v2felt ${myTurn ? "mine" : ""}`} style={seatStyle(turn?.color)}
      onPointerDown={feltDown} onPointerMove={feltMove} onPointerUp={feltUp} onPointerCancel={feltCancel}>
      {turn && <div className="v2glow" aria-hidden="true" />}
      {banner}
      {panels && <CornerMenu onPick={setPanel} onOpenChange={setMenuOpen} />}
      <SeatRail hidden={menuOpen} players={game.players} cur={game.screen === "play" ? game.cur : -1} dealerId={dealerId} blinds={blinds} meId={mine?.uid} />
      {banner2 && (
        <div className="v2banner" key={banner2.key} role="status" aria-live="polite">
          <div className="t">{banner2.title}</div>
          {banner2.hint && <div className="h">{banner2.hint}</div>}
          {iAmDealer && <div className="me"><RoleMarks roles={["dealer"]} className="small" />{T.youDealer}</div>}
        </div>
      )}

      <div className="v2turn" role="status" aria-live="polite">
        {turn && <SeatChip color={turn.color} size={22} decorative />}
        <span>{turn ? T.turnWithPhase(PHASES[game.phase], myTurn ? T.yourTurn : T.isTurn(turn.name)) : ""}</span>
        {turn && !myTurn && <RoleMarks roles={rolesOf(turn, dealerId, blinds)} className="small" />}
      </div>

      <div className="v2center">
        <div className="lbl">{T.pot}</div>
        <div className="pot">{num(pot)}</div>
        <div className="call">{toCall > 0 ? T.toCall(toCall) : T.noBet}</div>
        <div className="v2say" aria-live="polite">
          {foldPull > 0
            ? <span className={foldPull >= FOLD_PX ? "fold on" : "fold"}>{foldPull >= FOLD_PX ? T.foldRelease : T.foldPull}</span>
            : hint && <span key={hint.key} className="hint">{hint.text}</span>}
        </div>
      </div>

      {live && myTurn && picked.length > 0 && (
        <div ref={handRef} className={`v2hand ${result?.error ? "bad" : ""} ${staged ? "staged" : ""}`}
          onPointerDown={handDown} onPointerMove={handMove} onPointerUp={handUp} onPointerCancel={handUp}>
          <div className="sum">{num(pickedSum)}</div>
          <div className="what">{result && betLabel(result, toCall)}{staged && !sent ? "?" : ""}</div>
          <div className="pile">
            {picked.slice(-SHOW_PICKED).map((v, i) => (
              <ChipFace key={picked.length - Math.min(picked.length, SHOW_PICKED) + i} value={v} level={levelOf(v, sb)} rest={v < sb} className="inHand" />
            ))}
          </div>
          {!sent && !staged && <div className="how">{result?.error ? T.tapBack : T.swipeUp}</div>}
          {staged && !sent && (
            <div className="confirm">
              <button type="button" className="no" onClick={unstage}>{T.back}</button>
              <button type="button" className="yes" disabled={busy} onClick={confirm}>{T.confirmBet}</button>
            </div>
          )}
        </div>
      )}

      {live ? (
        <div className={`v2tray ${myTurn ? "" : "idle"}`}
          style={trayShift ? { transform: `translate3d(0, ${trayShift}px, 0)` } : undefined}>
          {myTurn && !picked.length && (
            <button type="button" className="v2quick" disabled={!canPlay} onClick={quick}>
              {sent || busy ? T.wait : toCall > 0 ? T.callButton(Math.min(toCall, mine.chips), toCall >= mine.chips) : T.checkButton}
            </button>
          )}
          <div className="stacks" style={{ "--cols": Math.max(3, chips.length) }}>
            {chips.map((c) => (
              <button type="button" key={c.rest ? "rest" : c.value} className="v2pick" disabled={!canPlay}
                aria-label={num(c.value)} onClick={() => stackClick(c.value)}
                onPointerDown={(e) => stackDown(e, c.value)} onPointerMove={stackMove} onPointerUp={stackUp} onPointerCancel={stackUp}>
                <ChipColumn value={c.value} count={c.count} rest={c.rest} level={c.rest ? 0 : levelOf(c.value, sb)} />
              </button>
            ))}
          </div>
          <div className="mineAmt">
            {/* wie der Button vor dir am Tisch */}
            <RoleMarks roles={rolesOf(mine, dealerId, blinds)} className="mine" />
            {T.yourChips(mine.chips)}
          </div>
        </div>
      ) : (
        <div className="v2tray"><div className="mineAmt">{T.spectator}</div></div>
      )}

      {panel && panels?.[panel] && <Panel onClose={() => setPanel(null)}>{panels[panel]}</Panel>}
    </div>
  );
}
