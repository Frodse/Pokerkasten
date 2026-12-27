import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useAudioUnlock } from "../device.js";
import { createTracker, checkKey } from "./track.js";
import { createFx } from "./canvas.js";
import { sound, useSoundSetting, vibrate } from "./sound.js";

/* Spielspaß am V3-Tisch (spielspass/konzept.md Kap. 2 und 3, Schritt 1):
   Einsätze, Blinds, Check, neue Karten, kleiner Sieg und Ton. Hält das Spiel
   nie auf: nichts wartet auf eine Animation, alles läuft über dem Tisch.
   Start- und Zielpunkte werden am echten Layout gemessen (die V3-Fläche ist
   skaliert). Mit „weniger Bewegung“ fliegt nichts und nichts zählt hoch.

   → { canvasRef, pot, stack, flip, localCheck }
     pot/stack: Zahl, die gerade statt der echten gezeigt wird (oder null)
     flip: { from, to, key } Kartenfelder, die sich gerade umdrehen
     localCheck(x, y): eigener Doppeltipp-Check, Ringe sofort an der Stelle */

const FLY_D = 0.42;          // Flugzeit je Chip in s (mit Abstand 0,5–0,8 s)
const WIN_CHIPS = 8;         // kleiner Sieg: so viele Chips fliegen insgesamt
const RING_MS = 420;

const chipCount = (amount, sb) => Math.min(16, Math.max(2, Math.round(2.4 * Math.log2(1 + amount / Math.max(1, sb)))));

export function useFun({ game, mine, rootRef, reduced, sb }) {
  useAudioUnlock();
  const [mode] = useSoundSetting();
  const canvasRef = useRef(null);
  const fx = useRef(null);
  const tracker = useRef(null);
  const [pot, setPot] = useState(null);
  const [stack, setStack] = useState(null);
  const [flip, setFlip] = useState(null);
  const live = useRef({});
  live.current = { mode, reduced, sb, mine, game };

  if (!tracker.current) tracker.current = createTracker(mine.id);

  useLayoutEffect(() => {
    if (!canvasRef.current) return;
    fx.current = createFx(canvasRef.current);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => fx.current?.size()) : null;
    ro?.observe(canvasRef.current);
    const reset = () => { fx.current?.stop(); setPot(null); setStack(null); };
    // im Hintergrund nichts aufstauen; beim Zurückkommen nichts nachspielen
    const onVis = () => {
      reset();
      if (document.visibilityState === "visible") tracker.current.wake(performance.now());
    };
    document.addEventListener("visibilitychange", onVis);
    return () => { ro?.disconnect(); document.removeEventListener("visibilitychange", onVis); fx.current?.stop(); fx.current = null; };
  }, []);

  /* ── Punkte im Layout, relativ zur Fläche ── */
  const point = (el) => {
    const root = rootRef.current;
    if (!el || !root) return null;
    const b = el.getBoundingClientRect(), r = root.getBoundingClientRect();
    return { x: b.left - r.left + b.width / 2, y: b.top - r.top + b.height / 2 };
  };
  const q = (sel) => rootRef.current?.querySelector(sel) ?? null;
  const seatEl = (id) => (id === live.current.mine.id ? q(".v3roll") : q(`[data-seat="${id}"] .disc`));
  const anchor = (id) => point(seatEl(id));
  const potEl = () => q(".v3center .pot");
  const colorOfId = (id) => live.current.game.players.find((p) => p.id === id)?.color;

  const bump = (el, k = 1.1) => {
    if (!el || live.current.reduced || !el.animate) return;
    el.animate([{ transform: "scale(1)" }, { transform: `scale(${k})` }, { transform: "scale(1)" }], { duration: 160, easing: "ease-out" });
  };
  const play = (name, own, args) => sound(name, { mode: live.current.mode, own, args });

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
  function toPot(list, own, { d = FLY_D } = {}) {
    const { game: g, reduced: red, sb: s } = live.current;
    const target = point(potEl());
    const total = list.reduce((sum, x) => sum + x.amount, 0);
    const potNow = g.players.reduce((sum, p) => sum + p.contrib, 0);
    const counts = g.screen === "play" || g.screen === "deal";
    play("whoosh", own);
    if (own) vibrate(25);
    if (red || !target || !fx.current) return;
    const got = list.map(() => 0); // Anteil, der je Spieler schon gelandet ist
    const show = () => setPot(potNow - total + Math.round(list.reduce((sum, x, i) => sum + x.amount * got[i], 0)));
    let open = list.length;
    const done = () => { if (--open === 0) setPot(null); };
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

  function win(f) {
    const { game: g, reduced: red, mine: me } = live.current;
    const iWon = f.wins.some((w) => w.id === me.id);
    const cheer = f.net !== null && f.net > 0;
    const finish = () => {
      if (cheer) {
        play("win", true);
        vibrate(60);
        const tray = q(".v3tray"), root = rootRef.current;
        if (!red && tray && root && fx.current) {
          const at = point(tray);
          fx.current.burst(22, at.x, at.y - tray.getBoundingClientRect().height / 2, 0.8, g.players.map((p) => p.color));
        }
      } else if (!iWon) play("ding", false);
    };
    const from = point(potEl());
    if (red || !from || !fx.current) { finish(); return; }
    const meP = g.players.find((p) => p.id === me.id);
    const gain = meP?.won ?? 0;
    const end = meP?.chips ?? 0;
    if (iWon && gain > 0) setStack(end - gain);
    const colors = f.colors.length ? f.colors : f.wins.map((w) => colorOfId(w.id));
    let open = f.wins.length;
    f.wins.forEach((w) => {
      const to = anchor(w.id);
      const own = w.id === me.id;
      const n = Math.ceil(WIN_CHIPS / f.wins.length);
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

  function run(f) {
    const me = live.current.mine;
    switch (f.kind) {
      case "chips": toPot([{ id: f.id, amount: f.amount }], f.id === me.id); break;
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
        for (let i = 0; i < f.to - f.from; i++) play("card", false, [i * 0.12]);
        break;
      case "win": win(f); break;
      default:
    }
  }

  useEffect(() => {
    const list = tracker.current.next(game, {
      now: performance.now(),
      visible: typeof document === "undefined" || document.visibilityState !== "hidden",
    });
    list.forEach(run);
  }, [game]);

  // Doppeltipp-Check: sofort klopfen, am Finger; der Stand vom Server zeigt es nicht noch einmal
  function localCheck(x, y) {
    tracker.current.mark(checkKey(game, mine));
    play("knock", true);
    vibrate([25, 90, 25]);
    rings({ x, y });
  }

  return { canvasRef, pot, stack, flip, localCheck };
}
