import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useAudioUnlock } from "../device.js";
import { num } from "../text/de.js";
import { createTracker, checkKey, winLevel, contestedPot, tableChips, winChips, confettiFor } from "./track.js";
import { createFx, prepare } from "./canvas.js";
import { sound, useSoundSetting, vibrate } from "./sound.js";

/* Spielspaß am V3-Tisch (spielspass/konzept.md Kap. 2 und 3).
   Schritt 1: Einsätze, Blinds, Check, neue Karten, kleiner Sieg und Ton.
   Schritt 2 (nur bei „Laut“): starker Pot, Riesenpot, großer Pot für andere,
   All-in, Serie.
   Hält das Spiel nie auf: nichts wartet auf eine Animation. Alles
   Bildschirmfüllende verschwindet mit einem Tipp, sofort wenn ich am Zug bin
   und wenn die nächste Hand beginnt. Start- und Zielpunkte werden am echten
   Layout gemessen (die V3-Fläche ist skaliert). Mit „weniger Bewegung“:
   keine Teilchen, kein Wackeln, kein Hochzählen.

   → { canvasRef, numRef, pot, stack, flip, moment, wave, alert, allInSeat, hold, runs, skip, localCheck }
     pot/stack: Zahl, die gerade statt der echten gezeigt wird (oder null)
     flip: { from, to, key } Kartenfelder, die sich gerade umdrehen
     moment: Vollfläche (siehe FunMoment.jsx) oder null; numRef: ihre Zahl
     wave: { color, x, y, ms, key, text } Welle in der Farbe eines anderen Gewinners, mit „Lea +1.600“
     alert: { color, text, key } All-in, auf das ich antworten muss: kurz im Pot-Bereich
     allInSeat: id des Sitzes, der danach pulsiert, bis ich gehandelt habe
     hold: Siegesanimation läuft, das Handy bleibt so lange dunkel
     runs: { [id]: Siege in Folge } (nur bei „Laut“ gefüllt)
     skip(): Vollfläche überspringen
     localCheck(x, y): eigener Doppeltipp-Check, Ringe sofort an der Stelle
     localBet(fx): eigener Call/Raise, Ton, Vibration und Flug sofort (track.ownBetFx)
     betTick(from, to): leiser Klick je Chip beim Ziehen und Stufen (Anteil 0…1)
   test: { kind, key } nur aus der Vorschau, löst einen Effekt von Hand aus. */

const FLY_D = 0.42;          // Flugzeit je Chip in s (mit Abstand 0,5–0,8 s)
const WIN_CHIPS = [0, 0, 22, 34]; // Chips Pot → Gewinner bei großem Pot (stark, Riesenpot); klein: winChips
const RING_MS = 420;
const ALLIN_DELAY_MS = 260;
const ALLIN_MS = 1350;
const ALERT_MS = 800;         // All-in für den, der antworten muss: 450 ms Farbe, dann ausblenden (fun.css)
const DARK_MS = 480;          // Riesenpot: erst dunkel …
const PULSES = 6;             // … dann sechs Lichtpulse
const PULSE_MS = 95;
const COUNT_MS = { 2: 950, 3: 1700 };
const AFTER_MS = { 2: 600, 3: 1100 };
const WAVE_MS = 1250;         // fremder großer Sieg (UX P2.5): 350 ms füllen, 500 ms halten, 400 ms ausblenden
const HEART_MS = 700;         // Herzschlag beim All-in-Aufdecken (UX P2.8)
const AHEAD_MS = 3000;        // eigener Einsatz vorgezogen: so lange wartet die Pot-Zahl auf den Server
const TICK_MS = 35;           // Klick je Chip beim Ziehen: höchstens so oft
const TICK_MAX = 8;           // … und höchstens so viele auf einmal
const TICK_BACKLOG_MS = 280;

const chipCount = (amount, sb) => Math.min(16, Math.max(2, Math.round(2.4 * Math.log2(1 + amount / Math.max(1, sb)))));

export function useFun({ game, mine, rootRef, reduced, sb, bb, loud, myTurn, text, test = null }) {
  useAudioUnlock();
  const [mode] = useSoundSetting();
  const canvasRef = useRef(null);
  const numRef = useRef(null);
  const fx = useRef(null);
  const tracker = useRef(null);
  const [pot, setPot] = useState(null);
  const [stack, setStack] = useState(null);
  const [flip, setFlip] = useState(null);
  const [moment, setMoment] = useState(null);
  const [wave, setWave] = useState(null);
  const [alert, setAlert] = useState(null);
  const [allInSeat, setAllInSeat] = useState(null);
  const [hold, setHold] = useState(false);
  const [runs, setRuns] = useState({});
  const live = useRef({});
  live.current = { mode, reduced, sb, bb, loud, myTurn, mine, game, text };

  if (!tracker.current) tracker.current = createTracker(mine.id);

  /* ── Abläufe mit Abbruch: jeder große Moment bekommt eine Nummer ── */
  const seq = useRef(0);
  const wakers = useRef(new Set());
  const wait = (ms, token) => new Promise((resolve) => {
    const done = () => { clearTimeout(timer); wakers.current.delete(done); resolve(seq.current === token); };
    const timer = setTimeout(done, ms);
    wakers.current.add(done);
  });
  function cancel() {
    seq.current++;
    [...wakers.current].forEach((w) => w());
    setMoment(null); setWave(null); setHold(false); setAlert(null); setAllInSeat(null);
  }
  // Überspringen: Vollfläche weg, liegender Regen und hochzählende Zahlen sofort am Ende
  function skip() {
    cancel();
    fx.current?.stop();
    setPot(null); setStack(null);
  }

  useLayoutEffect(() => {
    if (!canvasRef.current) return;
    fx.current = createFx(canvasRef.current);
    prepare(game.players.map((p) => p.color));
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => fx.current?.size()) : null;
    ro?.observe(canvasRef.current);
    // im Hintergrund nichts aufstauen; beim Zurückkommen nichts nachspielen
    const onVis = () => {
      skip();
      if (document.visibilityState === "visible") tracker.current.wake(performance.now());
    };
    document.addEventListener("visibilitychange", onVis);
    return () => { ro?.disconnect(); document.removeEventListener("visibilitychange", onVis); cancel(); fx.current?.stop(); fx.current = null; };
  }, []);

  /* UX P2.8: beim All-in-Aufdecken schlägt ein Herz alle 700 ms, solange
     der Dealer die nächste Karte noch nicht hingelegt hat (nur „Laut“).
     Wer noch Karten hat, hört es bei „nur ich“ normal, alle anderen leise. */
  const beating = loud && !!game.runout && game.screen === "deal";
  useEffect(() => {
    if (!beating) return;
    const timer = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      play("thump", inHand(), [0.22], true);
    }, HEART_MS);
    return () => clearInterval(timer);
  }, [beating, game.handNum]);

  // Ich bin dran oder die nächste Hand beginnt: Vollflächen sofort weg
  useEffect(() => {
    if (myTurn) cancel();
    else { setAlert(null); setAllInSeat(null); } // All-in-Hinweis gilt nur, solange ich antworten muss
  }, [myTurn]);
  const handRef = useRef(game.handNum);
  useEffect(() => {
    if (handRef.current !== game.handNum) { handRef.current = game.handNum; cancel(); }
  }, [game.handNum]);

  /* ── Punkte im Layout, relativ zur Fläche ── */
  const point = (el) => {
    const root = rootRef.current;
    if (!el || !root) return null;
    const b = el.getBoundingClientRect(), r = root.getBoundingClientRect();
    return { x: b.left - r.left + b.width / 2, y: b.top - r.top + b.height / 2 };
  };
  const size = () => {
    const r = rootRef.current?.getBoundingClientRect();
    return { w: r?.width ?? 0, h: r?.height ?? 0 };
  };
  const q = (sel) => rootRef.current?.querySelector(sel) ?? null;
  const seatEl = (id) => (id === live.current.mine.id ? q(".v3roll") : q(`[data-seat="${id}"] .disc`));
  const anchor = (id) => point(seatEl(id));
  const potEl = () => q(".v3center .pot");
  const player = (id) => live.current.game.players.find((p) => p.id === id);
  const colorOfId = (id) => player(id)?.color;
  const inHand = () => { const p = player(live.current.mine.id); return !!p && !p.folded && !p.out && !p.gone; };
  const isDealer = () => live.current.game.players[live.current.game.dealer]?.id === live.current.mine.id;

  const bump = (el, k = 1.1) => {
    if (!el || live.current.reduced || !el.animate) return;
    el.animate([{ transform: "scale(1)" }, { transform: `scale(${k})` }, { transform: "scale(1)" }], { duration: 160, easing: "ease-out" });
  };
  // shared: auch bei „nur ich“ leise (UX P2.6: fremdes All-in, fremder Riesenpot)
  const play = (name, own, args, shared = false) => sound(name, { mode: live.current.mode, own, args, shared });
  // Wackeln der ganzen Fläche
  function quake(px, ms) {
    const root = rootRef.current;
    if (!root?.animate || live.current.reduced) return;
    const frames = [];
    for (let i = 0; i < 9; i++) {
      const k = 1 - i / 9;
      frames.push({ transform: `translate(${(Math.random() * 2 - 1) * px * k}px, ${(Math.random() * 2 - 1) * px * k}px)` });
    }
    frames.push({ transform: "none" });
    root.animate(frames, { duration: ms });
  }
  // Zahl der Vollfläche hochzählen, mit leisem Ticken
  function countUp(to, ms, own, token) {
    return new Promise((resolve) => {
      // die Vollfläche ist eben erst gesetzt: auf ihre Zahl warten (höchstens ein paar Bilder)
      let tries = 0;
      const ready = () => {
        if (seq.current !== token) { resolve(); return; }
        if (!numRef.current && tries++ < 10) { requestAnimationFrame(ready); return; }
        start();
      };
      requestAnimationFrame(ready);
      function start() {
      const el = numRef.current;
      if (!el || live.current.reduced) { if (el) el.textContent = num(to); resolve(); return; }
      const t0 = performance.now();
      let lastTick = 0;
      const frame = (t) => {
        if (seq.current !== token) { resolve(); return; }
        const u = Math.min(1, (t - t0) / ms), e = 1 - (1 - u) ** 3;
        if (numRef.current) numRef.current.textContent = num(Math.round(to * e));
        if (t - lastTick > 45 + 60 * u && u < 1) { lastTick = t; play("tick", own, [0.8 + u * 0.9]); }
        if (u < 1) requestAnimationFrame(frame); else resolve();
      };
      requestAnimationFrame(frame);
      }
    });
  }

  function rings(at) {
    const root = rootRef.current;
    if (!at || !root || live.current.reduced) return;
    [0, 130].forEach((delay) => {
      const e = document.createElement("i");
      e.className = "funRing";
      e.style.left = `${at.x - 34}px`; e.style.top = `${at.y - 34}px`;
      root.append(e);
      const a = e.animate?.([{ transform: "scale(.3)", opacity: 0.9 }, { transform: "scale(1.6)", opacity: 0 }],
        { duration: RING_MS, delay, fill: "both", easing: "ease-out" });
      if (a) a.onfinish = () => e.remove(); else e.remove();
    });
  }

  // Chips zum Pot; die Pot-Zahl zählt mit jedem Treffer bis zum neuen Stand hoch
  // ahead: eigener Einsatz vor der Server-Antwort; die Pot-Zahl zählt vom alten Pot hoch
  // und bleibt auf dem neuen Wert, bis der neue Stand da ist
  function toPot(list, own, { d = FLY_D, ahead = false } = {}) {
    const { game: g, reduced: red, sb: s } = live.current;
    const target = point(potEl());
    const total = list.reduce((sum, x) => sum + x.amount, 0);
    const potNow = g.players.reduce((sum, p) => sum + p.contrib, 0) + (ahead ? total : 0);
    const counts = (g.screen === "play" || g.screen === "deal") && potNow >= total;
    if (ahead) aheadPot.current = true;
    play("whoosh", own);
    if (own) vibrate(25);
    if (red || !target || !fx.current) return;
    const got = list.map(() => 0); // Anteil, der je Spieler schon gelandet ist
    const show = () => setPot(potNow - total + Math.round(list.reduce((sum, x, i) => sum + x.amount * got[i], 0)));
    let open = list.length;
    const done = () => { if (--open === 0 && !ahead) setPot(null); };
    if (counts) show();
    list.forEach(({ id, amount, n }, i) => {
      const from = anchor(id);
      if (!from) { got[i] = 1; done(); return; }
      fx.current.fly(from, target, [colorOfId(id)], n ?? chipCount(amount, s), {
        d,
        hit: (u) => {
          got[i] = u;
          play("clink", own, [0.85 + 0.5 * u, 0.8]);
          if (counts) show();
          bump(potEl());
        },
        done,
      });
    });
  }

  /* ── All-in: „ALL-IN“ groß in der Farbe des Spielers (nur Laut) ── */
  async function allIn(id, amount) {
    if (live.current.myTurn && id !== live.current.mine.id) { answerAllIn(id, amount); return; }
    const token = ++seq.current;
    // eigenes All-in läuft schon beim Tippen (localBet), da bin ich noch kurz am Zug
    if (!(await wait(ALLIN_DELAY_MS, token)) || (live.current.myTurn && id !== live.current.mine.id)) return;
    const own = id === live.current.mine.id;
    const p = player(id);
    setMoment({ kind: "allIn", color: p?.color, sub: live.current.text.allInBy(own ? null : p?.name, amount), key: token });
    play("slam", own, [], true);
    vibrate([60, 40, 120]);
    quake(12, 420);
    const { w, h } = size();
    if (!live.current.reduced) fx.current?.burst(26, w / 2, h * 0.45, 1.1, ["#17130F", "#F3EBDD"], "star");
    if (await wait(ALLIN_MS, token)) setMoment(null);
  }

  /* Wer nach dem All-in dran ist (UX P2.2): keine Vollfläche, die Knöpfe
     bleiben frei. Pot-Bereich kurz in der Farbe des Gegners mit Stempel,
     tiefer Schlag, danach pulsiert sein Sitz, bis ich gehandelt habe
     (cancel räumt beides ab, sobald ich nicht mehr dran bin). */
  function answerAllIn(id, amount) {
    const token = seq.current;
    const p = player(id);
    setAlert({ color: p?.color, text: live.current.text.allInStamp(amount), key: `${id}:${amount}:${token}` });
    play("thump", true, [0.7]);
    vibrate([40, 30, 90]);
    setAllInSeat(id);
    wait(ALERT_MS, token).then(() => setAlert((a) => (a && a.key === `${id}:${amount}:${token}` ? null : a)));
  }

  /* ── Sieg: klein, starker Pot, Riesenpot, großer Pot für andere ── */
  function win(f) {
    const { reduced: red, mine: me, loud: isLoud, bb: big } = live.current;
    const g = live.current.game;
    const meP = g.players.find((p) => p.id === me.id);
    const myWon = f.wins.find((w) => w.id === me.id)?.amt ?? 0;
    const iWon = myWon > 0;
    const cheer = f.net !== null && f.net > 0;
    const chipsAll = tableChips(g.players);
    const lvl = isLoud ? winLevel(contestedPot(f), big, chipsAll) : 0;
    // eigener Sieg nach dem eigenen Gewinn eingestuft, auch mit Side-Pots und mehreren Gewinnern (UX P2.7)
    const myLvl = isLoud ? winLevel(myWon, big, chipsAll) : 0;
    const gain = f.gain ?? meP?.won ?? 0;      // was zur eigenen Rolle fließt (mit Rest bei Fold-Win)
    const end = f.end ?? meP?.chips ?? 0;
    const colors = f.colors.length ? f.colors : f.wins.map((w) => colorOfId(w.id));
    if (myLvl >= 2 && cheer) { bigWin(myLvl, myWon, gain, end, colors); return; }

    const token = ++seq.current;
    const finish = () => {
      if (seq.current === token) setHold(false);
      if (cheer) {
        play("win", true, [1]);
        vibrate(60);
        const tray = q(".v3tray");
        if (!red && tray && fx.current && confettiFor(f.net, big)) {
          const at = point(tray);
          fx.current.burst(22, at.x, at.y - tray.getBoundingClientRect().height / 2, 0.8, g.players.map((p) => p.color));
        }
      } else if (!iWon) play("ding", false);
    };
    // jemand anderes gewinnt einen großen Pot: Welle in seiner Farbe
    if (lvl >= 2 && !iWon) {
      const top = f.wins.slice().sort((a, b) => b.amt - a.amt)[0];
      const at = anchor(top.id);
      if (at && !red) {
        setWave({ color: colorOfId(top.id), x: at.x, y: at.y, ms: WAVE_MS, key: token, text: live.current.text.waveWin(player(top.id)?.name ?? "", top.amt) });
        wait(WAVE_MS, token).then((still) => { if (still) setWave(null); });
      }
      play("thump", false, [lvl > 2 ? 0.7 : 0.4], lvl > 2);
    }
    const from = point(potEl());
    if (red || !from || !fx.current) { finish(); return; }
    setHold(true);
    if (iWon && gain > 0) setStack(end - gain);
    let open = f.wins.length;
    f.wins.forEach((w) => {
      const to = anchor(w.id);
      const own = w.id === me.id;
      const n = lvl >= 2 ? Math.ceil(WIN_CHIPS[lvl] / f.wins.length) : winChips(w.amt, big);
      const done = () => { if (own) setStack(null); if (--open === 0) finish(); };
      if (!to) { done(); return; }
      fx.current.fly(from, to, colors, n, {
        d: 0.5,
        hit: (u) => {
          play("clink", own, [0.85 + 0.5 * u, 0.8]);
          if (own) { setStack(end - gain + Math.round(gain * u)); bump(q(".v3tray .mineStack .n"), 1.18); }
          else bump(q(`[data-seat="${w.id}"] .disc`), 1.18);
        },
        done,
      });
    });
  }

  // Starker Pot (2) und Riesenpot (3), ich gewinne allein mit echtem Plus
  async function bigWin(lvl, myWon, gain, end, colors) {
    const token = ++seq.current;
    const { reduced: red, mine: me, text: t } = live.current;
    const huge = lvl > 2;
    const { w, h } = size();
    setHold(true);
    setStack(end - gain);
    if (huge) {
      setMoment({ kind: "dark", key: token });
      if (!(await wait(DARK_MS, token))) return;
      vibrate([30, 60, 30, 60, 30, 60, 200]);
      for (let i = 0; i < PULSES; i++) {
        setMoment({ kind: "dark", pulse: i + 1, color: me.color, key: token });
        play("thump", true, [0.25 + i * 0.08]);
        if (!(await wait(PULSE_MS, token))) return;
      }
    }
    const runN = tracker.current.runs()[me.id] ?? 0;
    const g = live.current.game;
    const foldWin = g.players.filter((p) => !p.folded && !p.out && !p.gone).length <= 1;
    setMoment({
      kind: "win", color: me.color, word: huge ? t.huge : null, skip: huge, key: token,
      sub: runN > 1 ? t.streak(runN) : foldWin ? t.allOut : t.yours,
    });
    if (huge) { play("slam", true); quake(14, 480); } else play("whoosh", true);
    if (!red && fx.current) {
      fx.current.rain(huge ? 110 : 46, colors, { stack: huge, bounce: () => play("clink", true, [0.8 + Math.random() * 0.5, 0.5]) });
      fx.current.burst(huge ? 80 : 50, w / 2, h * 0.62, huge ? 1.5 : 1.15, g.players.map((p) => p.color));
    }
    await countUp(myWon, COUNT_MS[lvl], true, token);
    if (seq.current !== token) return;
    play("win", true, [lvl]);
    if (!red) fx.current?.burst(huge ? 60 : 30, w / 2, h * 0.5, 1.3, g.players.map((p) => p.color));
    vibrate(120);
    if (!(await wait(AFTER_MS[lvl], token))) return;
    setMoment(null);
    // liegende Chips fließen in die eigene Rolle, der Stack zählt mit
    const roll = anchor(me.id);
    if (red || !roll || !fx.current) { setStack(null); setHold(false); return; }
    fx.current.sweep(roll, {
      hit: (u, k) => {
        if (k % 4 === 0) play("clink", true, [0.8 + 0.7 * u, 0.7]);
        setStack(end - gain + Math.round(gain * u));
        if (k % 5 === 0) bump(q(".v3tray .mineStack .n"), 1.18);
      },
      done: () => { setStack(null); if (seq.current === token) setHold(false); },
    });
  }

  function run(f, { ahead = false } = {}) {
    const { mine: me, loud: isLoud } = live.current;
    switch (f.kind) {
      case "chips":
        toPot([{ id: f.id, amount: f.amount }], f.id === me.id, { ahead });
        if (f.allIn && isLoud) allIn(f.id, f.amount);
        break;
      case "blinds":
        toPot(f.list.map((b, i) => ({ ...b, n: i === f.list.length - 1 ? 3 : 2 })), f.list.some((b) => b.id === me.id), { d: 0.4 });
        break;
      case "check": {
        const own = f.id === me.id;
        play("knock", own);
        if (own) vibrate([25, 90, 25]);
        rings(own ? point(potEl()) : anchor(f.id)); // eigener Check: mitten auf dem Filz wie im Prototyp
        break;
      }
      case "cards":
        setFlip({ from: f.from, to: f.to, key: f.key });
        // Kartenton beim Dealer, der sie gerade hingelegt hat (UX P2.6)
        for (let i = 0; i < f.to - f.from; i++) play("card", isDealer(), [i * 0.12]);
        // UX P2.8: letzte Karte beim All-in-Aufdecken mit Schlag und leichtem Wackeln (Prototyp: lay)
        if (isLoud && f.runout && f.to === 5) {
          play("thump", inHand(), [0.7], true);
          vibrate(50);
          quake(4, 200);
        }
        break;
      case "win": win(f); break;
      default:
    }
  }

  // neuer Stand vom Server: vorgezogene Pot-Zahl loslassen
  const aheadPot = useRef(false);
  useEffect(() => {
    if (aheadPot.current) { aheadPot.current = false; setPot(null); }
    const list = tracker.current.next(game, {
      now: performance.now(),
      visible: typeof document === "undefined" || document.visibilityState !== "hidden",
    });
    setRuns(tracker.current.runs());
    list.forEach(run);
  }, [game]);

  // Testknöpfe der Vorschau: Effekt von Hand, mit Werten aus dem aktuellen Tisch
  useEffect(() => {
    if (!test) return;
    const { bb: big, mine: me } = live.current;
    const g = live.current.game;
    const other = g.players.find((p) => p.id !== me.id && !p.gone) ?? me;
    const winFx = (id, total) => ({
      kind: "win", wins: [{ id, amt: total, net: total - big }], net: id === me.id ? total - big : -big, total,
      colors: g.players.slice(0, 3).map((p) => p.color), gain: id === me.id ? total : 0, end: me.chips + (id === me.id ? total : 0),
    });
    const fake = {
      chips: { kind: "chips", id: other.id, amount: 5 * big },
      check: { kind: "check", id: other.id },
      cards: { kind: "cards", from: 0, to: 3, key: `test:${test.key}` },
      small: winFx(me.id, 4 * big),
      strong: winFx(me.id, 24 * big),
      huge: winFx(me.id, 120 * big),
      other: winFx(other.id, 30 * big),
      allIn: { kind: "chips", id: other.id, amount: other.chips || 50 * big, allIn: true },
    }[test.kind];
    if (test.kind === "streak") { setRuns({ [me.id]: 3, [other.id]: 2 }); return; }
    if (!fake) return;
    if (fake.kind === "chips") { toPot([{ id: fake.id, amount: fake.amount }], false); if (fake.allIn) allIn(fake.id, fake.amount); }
    else run(fake);
  }, [test?.key]);

  /* Eigener Call oder Raise (UX P2.3): Ton, Vibration und Flug beim Tippen,
     nicht erst mit der Server-Antwort. Lehnt der Server ab, bleibt der Stand
     gleich; die vorgezogene Pot-Zahl fällt dann nach AHEAD_MS zurück. */
  function localBet(f) {
    if (!f || tracker.current.seen(f.key)) return;
    tracker.current.mark(f.key);
    run(f, { ahead: true });
    clearTimeout(aheadTimer.current);
    aheadTimer.current = setTimeout(() => { if (aheadPot.current) { aheadPot.current = false; setPot(null); } }, AHEAD_MS);
  }
  const aheadTimer = useRef(null);
  useEffect(() => () => clearTimeout(aheadTimer.current), []);

  // Ziehen und Stufen: ein leiser Klick je Chip, höchstens alle 35 ms, Tonhöhe steigt mit dem Einsatz
  const tickAt = useRef(0);
  function betTick(from, to, n) {
    if (n <= 0) return;
    const now = performance.now();
    let t = Math.max(now, tickAt.current);
    for (let i = 1; i <= Math.min(n, TICK_MAX); i++) {
      if (t - now > TICK_BACKLOG_MS) break;
      const u = from + ((to - from) * i) / Math.min(n, TICK_MAX);
      play("tickSoft", true, [0.75 + 0.9 * u, (t - now) / 1000]);
      t += TICK_MS;
    }
    tickAt.current = t;
  }

  // Doppeltipp-Check: sofort klopfen, am Finger; der Stand vom Server zeigt es nicht noch einmal
  function localCheck(x, y) {
    tracker.current.mark(checkKey(game, mine));
    play("knock", true);
    vibrate([25, 90, 25]);
    rings({ x, y });
  }

  return { canvasRef, numRef, pot, stack, flip, moment, wave, alert, allInSeat, hold, runs: loud ? runs : {}, skip, localCheck, localBet, betTick };
}
