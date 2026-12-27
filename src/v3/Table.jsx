import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { v3 as T, num } from "../text/de.js";
import { SUIT_OF, SUIT_SHAPE } from "../ui/components.jsx";
import { useReducedMotion } from "../ui/slides.jsx";
import { Panel } from "../v2/Menu.jsx";
import { playTurnSound } from "../device.js";
import { PHASES, blindsFor, canRaise, validateAction } from "../../supabase/functions/_shared/engine.js";
import {
  seatsFrom, stageHeight, STAGE_W, SEAT_W, cardsShown, nextUp, raiseRange, quickStops, snapRaise, stepRaise,
  seatTag, lastEvent, potShares, stripeOf,
} from "./betMath.js";

/* Version 3 „Ein Licht am Tisch“ (v3/konzept.md), Schritt 1: Setzrunden.
   Das Handy ist dunkel in der eigenen Sitzfarbe und leuchtet nur, wenn man
   selbst handeln muss. Die anderen sitzen dort, wo sie am Tisch sitzen
   (der Nächste im Uhrzeigersinn links unten). Gesetzt wird mit der
   Chip-Rolle (schieben), der Schnellwahl oder −/+; die Regeln prüft der
   Rechenkern. Props wie Felt.jsx, dazu `settings` für die Pot-Größen. */

const CHIPS = 28;            // Chips in der eigenen Rolle
const DRAG_MIN = 0.02;       // bloßes Berühren ändert nichts (Anteil der Breite)
const DOUBLE_MS = 350;       // Doppeltipp = Check
const DOUBLE_PX = 60;
const FOLD_UNDO_MS = 2200;   // so lange lässt sich ein Fold zurücknehmen
const HINT_MS = 2200;
const FLY_MS = 300;          // Chips fliegen, dann geht die Aktion raus
const REPEAT_MS = 20000;     // Vibration und Ton einmal wiederholen
const BANNER_MS = 3000;      // Runden-Banner (wie V2)
const COMPACT_H = 740;       // darunter: kleinerer Kasten unten
const TRAY_H = { full: 296, compact: 232 }; // Kasten am eigenen Zug, ohne Rand unten
const BIG_H = { full: 96, compact: 76 };    // Platz für den großen Text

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

export default function Table({ game, turn, myTurn, mine, pot, toCall, sb, dealerId, banner, onAct, busy, panels, settings }) {
  const reduced = useReducedMotion();
  const root = useRef(null);
  const probe = useRef(null);
  const box = useBox(root, probe);

  const [sel, setSel] = useState(null);         // gewähltes Raise-Ziel, null = Call bzw. Check
  const [armed, setArmed] = useState("");       // "fold" | "call" | "raise": wartet auf zweiten Tipp
  const [folding, setFolding] = useState(false); // Fold läuft, kann noch zurückgenommen werden
  const [sent, setSent] = useState(false);       // abgeschickt, warten auf den neuen Stand
  const [flying, setFlying] = useState(false);
  const [hint, setHint] = useState(null);
  const [menu, setMenu] = useState(false);
  const [panel, setPanel] = useState(null);
  const [banner2, setBanner2] = useState(null);
  const foldTimer = useRef(null);
  const flyTimer = useRef(null);
  const drag = useRef(null);
  const lastTap = useRef(null);

  const { players } = game;
  const meIdx = players.indexOf(mine);
  const seats = seatsFrom(players, meIdx);
  const H = stageHeight(seats.length);
  const { b: bb } = blindsFor(game.handNum, settings);

  // Neuer Zug, neue Straße oder neuer Stack: Auswahl zurücksetzen
  const turnKey = `${game.handNum}:${game.phase}:${game.cur}:${game.curBet}:${mine.chips}:${myTurn}`;
  const stopTimers = () => { clearTimeout(foldTimer.current); clearTimeout(flyTimer.current); };
  useEffect(() => {
    stopTimers();
    setSel(null); setArmed(""); setFolding(false); setSent(false); setFlying(false); setHint(null);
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
      try { navigator.vibrate?.(80); } catch (e) { /* nicht unterstützt */ }
      playTurnSound();
    }, REPEAT_MS);
    return () => clearTimeout(timer);
  }, [turnKey]);

  // Neue Runde oder neue Hand: Banner oben (Dealer-Hinweis, bis Schritt 3)
  const announceKey = game.announce ? `${game.handNum}:${game.phase}:${game.announce.title}` : null;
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
  const ready = myTurn && !busy && !sent && !folding;
  const B = T.buttons(mine.noob);

  const choose = (target) => { if (!ready || !can) return; setSel(target); setArmed(""); setHint(null); };

  function send(kind, amount) {
    if (!ready) return;
    const why = validateAction(game, kind, amount);
    if (why) { say(why); return; }
    setSent(true); setArmed("");
    const go = () => onAct(kind, amount);
    if (reduced || kind === "check") { go(); return; }
    setFlying(true);
    clearTimeout(flyTimer.current);
    flyTimer.current = setTimeout(go, FLY_MS);
  }

  function callGo() {
    if (!ready) return;
    if (callAll && armed !== "call") { setSel(null); setArmed("call"); return; }
    send(toCall > 0 ? "call" : "check");
  }
  function raiseGo() {
    if (!ready || !can) return;
    if (to === null) { choose(range.min); return; }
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
    if (e.target.closest?.("button, input, .v3tray, .v3sheet, .v2panel")) { lastTap.current = null; return; }
    const a = lastTap.current;
    const tap = { t: e.timeStamp, x: e.clientX, y: e.clientY };
    lastTap.current = tap;
    if (!a || tap.t - a.t > DOUBLE_MS || Math.hypot(tap.x - a.x, tap.y - a.y) > DOUBLE_PX) return;
    lastTap.current = null;
    if (!ready) return;
    if (toCall > 0) { say(T.noCheck(toCall)); return; }
    if (to !== null) { say(T.raiseFirst); return; }
    send("check");
  }

  /* ── Was gezeigt wird ── */
  const lit = myTurn;
  const turnIdx = game.screen === "play" ? game.cur : -1;
  const lampSeat = !lit ? seats.find((s) => s.idx === turnIdx) : null;
  const nextIdx = nextUp(game);
  const small = players.filter((p) => !p.gone && !p.out).length > 7;
  const shown = cardsShown(game.phase);
  const ev = lastEvent(game);
  const evText = ev && T.event(ev.kind, ev.id === mine.id ? null : players.find((p) => p.id === ev.id)?.name, ev.amount);
  const myTag = seatTag(game, mine);

  let big = "", sub = "";
  if (myTurn) {
    big = T.yourTurn;
    const shortAllIn = !can && turn.acted && turn.bet < game.curBet && turn.chips + turn.bet > game.curBet;
    sub = hint?.text ?? (folding ? "" : toCall === 0 && to === null ? T.doubleTap : shortAllIn ? T.shortAllIn : "");
  } else if (turn) {
    big = T.isTurn(turn.name);
    sub = hint?.text ?? (mine.folded ? T.outThisHand : nextIdx >= 0 && players[nextIdx] === mine ? T.nextUp : "");
  }

  // Maße: Fläche mit Sitzen und Pot so groß, dass alles ohne Scrollen passt
  const compact = box.h < COMPACT_H;
  const usable = box.h - box.top - box.bottom - TRAY_H[compact ? "compact" : "full"] - BIG_H[compact ? "compact" : "full"];
  const k = Math.max(0.5, Math.min(box.w / STAGE_W, usable / H, 1.25));
  const stage = { left: (box.w - STAGE_W * k) / 2, top: box.top, width: STAGE_W, height: H, transform: `scale(${k})` };

  const stripe = stripeOf(mine.color);
  const shares = potShares(players);
  const gripLeft = `clamp(0px, calc(${(frac * 100).toFixed(2)}% - 20px), calc(100% - 40px))`;

  return (
    <div ref={root} className={`v3 ${lit ? "lit" : ""} ${compact ? "compact" : ""}`}
      style={{ "--seat": colorVar(mine.color), "--stripe": stripe }} onPointerUp={feltUp}>
      <span ref={probe} className="v3probe" aria-hidden="true" />
      <div className="v3bg" aria-hidden="true" />
      <div className="v3stage v3lampLayer" style={stage} aria-hidden="true">
        <div className={`v3lamp ${lampSeat ? "on" : ""}`}
          style={lampSeat ? { left: lampSeat.x + SEAT_W / 2, top: lampSeat.y + 24, "--lamp": colorVar(lampSeat.p.color) } : undefined} />
      </div>
      <div className="v3light" aria-hidden="true" />
      <div className="v3grain" aria-hidden="true" />

      <div className="v3head">
        <div className="info">{T.hand(game.handNum)}<br />{T.blinds(sb, bb)}</div>
        <button type="button" className="v3menuBtn" aria-label={T.menuOpen} onClick={() => setMenu(true)}>
          <svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
            <path d="M4 9h18M4 17h18" />
          </svg>
        </button>
      </div>

      <div className="v3stage" style={stage}>
        {seats.map(({ p, idx, x, y }) => {
          const tag = seatTag(game, p);
          const tagText = tag && T.tag(tag.kind, tag.amount);
          const isTurn = idx === turnIdx;
          const isDealer = p.id === dealerId;
          return (
            <div key={p.id} className={`v3seat ${p.folded || p.away ? "off" : ""} ${isTurn ? "turn" : ""} ${small ? "small" : ""}`}
              style={{ left: x, top: y, "--c": colorVar(p.color) }}
              role="img" aria-label={T.seatLabel(p.name, p.chips, tagText, isDealer, isTurn)}>
              <span className="disc">
                <span className="fill" />
                <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">{SUIT_SHAPE[SUIT_OF[p.color]]}</svg>
                {isDealer && <span className="d v3num">D</span>}
              </span>
              <span className="name">{p.name}</span>
              <span className="chips v3num">{num(p.chips)}</span>
              {tagText && <span className={`tag ${tag.kind === "fold" ? "plain" : ""}`}>{tagText}</span>}
            </div>
          );
        })}

        <div className="v3center">
          <div className="cards" role="img" aria-label={T.cards(PHASES[game.phase], shown)}>
            {[0, 1, 2, 3, 4].map((i) => <span key={i} className={i < shown ? "on" : ""} />)}
          </div>
          <div className="potLbl">{T.pot}</div>
          <div className={`pot v3num ${pot > 9999 ? "long" : ""}`}>{num(pot)}</div>
          <div className="roll" aria-hidden="true">
            {shares.flatMap((s) => Array.from({ length: s.count }, (_, i) => (
              <Edge key={`${s.id}:${i}`} c={colorVar(s.color)} st={stripeOf(s.color)} o={(i * 7 + s.id * 5) % 26} />
            )))}
          </div>
          <div className="event">{evText}</div>
        </div>
      </div>

      <div className="v3fg">
        <div style={{ height: box.top + H * k, flex: "none" }} />
        <div className="v3big" role="status" aria-live="polite">
          <div className={`t ${myTurn ? "mine" : big.length > 16 ? "long" : ""}`}>{big}</div>
          <div className="s" key={hint?.key}>{sub}</div>
        </div>

        <div className={`v3tray ${myTurn ? "acting" : ""}`}>
          <div className="top">
            <div className="mineStack">
              <span>{cost ? T.leftOver : T.yourChips}</span>
              <span className="v3num n">{num(mine.chips - cost)}</span>
              {mine.id === dealerId && <span className="d v3num" aria-label={T.dealer}>D</span>}
            </div>
            <div className="right">
              {myTurn ? (cost ? T.youBet(cost) : "") : myTag ? T.tag(myTag.kind, myTag.amount) : ""}
            </div>
          </div>

          <div className={`v3roll ${mine.folded ? "off" : ""}`}>
            {myTurn && (
              <input type="range" min={game.curBet} max={range.max} step={sb} value={to ?? game.curBet}
                onChange={onRange} disabled={!ready || !can} aria-label={T.slider}
                aria-valuetext={to !== null ? T.sliderRaise(to) : toCall > 0 ? T.sliderCall(callCost) : T.sliderCheck} />
            )}
            <div className={`chips ${can && ready ? "grab" : ""}`}
              onPointerDown={rollDown} onPointerMove={rollMove} onPointerUp={rollUp} onPointerCancel={rollUp}>
              {Array.from({ length: CHIPS }, (_, i) => (
                <Edge key={i} c="var(--seat)" st="var(--stripe)" o={(i * 23) % 66}
                  className={i < lifted ? (flying ? "up fly" : "up") : ""} />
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
                    <button type="button" className="pm" disabled={!ready || to === null} aria-label={T.less(sb)}
                      onClick={() => choose(stepRaise(game, sb, to, -1))}>−</button>
                    {stops.map((s) => (
                      <button type="button" key={s.key} className={`stop ${to === s.to ? "on" : ""}`} aria-pressed={to === s.to}
                        disabled={!ready} onClick={() => choose(to === s.to ? null : s.to)}>
                        {T.stop[s.key]}<b className="v3num">{num(s.key === "allIn" ? mine.chips : s.to)}</b>
                      </button>
                    ))}
                    <button type="button" className="pm" disabled={!ready || raiseAll} aria-label={T.more(sb)}
                      onClick={() => choose(stepRaise(game, sb, to, 1))}>+</button>
                  </>
                )}
              </div>

              {folding ? (
                <div className="v3acts folding">
                  <div className="gone">{T.folded}</div>
                  <button type="button" className="act primary" onClick={unfold}>{T.undoFold}</button>
                </div>
              ) : (
                <div className="v3acts">
                  <button type="button" className="act" disabled={!ready} onClick={fold}>
                    {armed === "fold" ? T.foldSure : B.fold}
                  </button>
                  <button type="button" className={`act ${to === null ? "primary" : ""}`} disabled={!ready} onClick={callGo}>
                    {armed === "call" ? T.sure : toCall > 0 ? (callAll ? B.allIn : B.call) : B.check}
                    {toCall > 0 && <span className="v3num n">{num(callCost)}</span>}
                  </button>
                  <button type="button" className={`act ${to !== null ? "primary" : ""}`} disabled={!ready || !can} onClick={raiseGo}>
                    {armed === "raise" ? T.sure : raiseAll ? B.allIn : game.curBet ? (to !== null ? B.raiseTo : B.raise) : B.bet}
                    {to !== null && <span className="v3num n">{num(raiseAll ? mine.chips : to)}</span>}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {banner}
      {banner2 && (
        <div className="v3banner" key={banner2.key} role="status" aria-live="polite">
          <div className="t">{banner2.title}</div>
          {banner2.hint && <div className="h">{banner2.hint}</div>}
          {mine.id === dealerId && <div className="me">{T.youDealer}</div>}
        </div>
      )}

      {menu && (
        <div className="v3sheet" role="dialog" aria-modal="true" aria-label={T.menuTitle}>
          <div className="title">{T.menuTitle}</div>
          <div className="items">
            {["ranking", "players", "settings", "hands"].filter((key) => panels?.[key]).map((key) => (
              <button type="button" key={key} className="item" onClick={() => { setMenu(false); setPanel(key); }}>{T.menu[key]}</button>
            ))}
          </div>
          <button type="button" className="back" onClick={() => setMenu(false)}>{T.backToTable}</button>
        </div>
      )}
      {panel && panels?.[panel] && <Panel onClose={() => setPanel(null)}>{panels[panel]}</Panel>}
    </div>
  );
}
