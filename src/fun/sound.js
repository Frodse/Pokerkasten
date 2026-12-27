import { useEffect, useState } from "react";
import { audioIfUnlocked } from "../device.js";

/* Töne für den Spielspaß (spielspass/konzept.md Kap. 3 „Ton“), alles mit
   Web Audio erzeugt, Rezepte aus dem Prototyp (snd). Tiefe Töne haben immer
   einen mittleren Anteil, kleine Handy-Lautsprecher geben Bass kaum wieder.

   Einstellung pro Gerät: "me" (nur ich, Standard), "table" (ganzer Tisch),
   "off". „Nur ich“ spielt nur eigene Aktionen, eigene Siege und den eigenen
   Zug, sonst klingeln fünf Handys gleichzeitig. Die Tisch-Anzeige hat kein
   „ich“ und kennt nur "table" (Standard) und "off". */

export const SOUND_KEY = "pokerkasten-sound";
export const DISPLAY_SOUND_KEY = "pokerkasten-sound-display";
export const SOUND_MODES = ["me", "table", "off"];
export const DISPLAY_MODES = ["table", "off"];

export function loadSound(key = SOUND_KEY) {
  const modes = key === DISPLAY_SOUND_KEY ? DISPLAY_MODES : SOUND_MODES;
  try {
    const v = window.localStorage.getItem(key);
    return modes.includes(v) ? v : modes[0];
  } catch (e) { return modes[0]; }
}
const listeners = new Set();
export function storeSound(mode, key = SOUND_KEY) {
  try { window.localStorage.setItem(key, mode); } catch (e) { /* nur für diese Sitzung */ }
  listeners.forEach((fn) => fn());
}
// Darf ein Ton laufen? own = eigene Aktion, eigener Sieg, eigener Zug
export const soundAllowed = (mode, own) => mode === "table" || (mode === "me" && own);

/* Wie laut? (UX P2.6) 1 = normal, SHARED_LEVEL = leise, 0 = gar nicht.
   shared: Momente, die der ganze Tisch hören soll (fremdes All-in, fremder
   Riesenpot). Bei „nur ich“ laufen sie leise mit, bei „aus“ nie. */
export const SHARED_LEVEL = 0.35;
export function soundLevel(mode, own, shared = false) {
  if (soundAllowed(mode, own)) return 1;
  return mode === "me" && shared ? SHARED_LEVEL : 0;
}

// Einstellung als React-Zustand, mit Umschalten auf die nächste Stufe
export function useSoundSetting(key = SOUND_KEY) {
  const [mode, setMode] = useState(() => loadSound(key));
  useEffect(() => {
    const on = () => setMode(loadSound(key));
    listeners.add(on);
    return () => listeners.delete(on);
  }, [key]);
  const modes = key === DISPLAY_SOUND_KEY ? DISPLAY_MODES : SOUND_MODES;
  const cycle = () => storeSound(modes[(modes.indexOf(mode) + 1) % modes.length], key);
  return [mode, cycle];
}

/* ── Erzeugen ── */
let out = null, loud = null, soft = null, noise = null, ctxOf = null;
function bus() {
  const ctx = audioIfUnlocked();
  if (!ctx) return null;
  if (ctx.state !== "running") { ctx.resume?.().catch(() => {}); if (ctx.state !== "running") return null; }
  if (ctxOf !== ctx) {
    ctxOf = ctx;
    loud = ctx.createDynamicsCompressor();
    const g = ctx.createGain();
    g.gain.value = 0.55;
    loud.connect(g); g.connect(ctx.destination);
    // leiser Weg für gemeinsame Momente bei „nur ich“
    soft = ctx.createGain();
    soft.gain.value = SHARED_LEVEL;
    soft.connect(loud);
    out = loud;
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return ctx;
}

function tone(ctx, f, d = 0.1, v = 0.2, type = "sine", f2 = f, at = 0) {
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g); g.connect(out);
  o.start(t); o.stop(t + d + 0.02);
}
function hiss(ctx, f, d = 0.1, v = 0.2, f2 = f, q = 1, at = 0) {
  const t = ctx.currentTime + at, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noise; s.loop = true;
  b.type = "bandpass"; b.Q.value = q;
  b.frequency.setValueAtTime(f, t);
  b.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(b); b.connect(g); g.connect(out);
  s.start(t, Math.random() * 0.5); s.stop(t + d);
}

const RECIPES = {
  clink(ctx, p = 1, v = 1) { tone(ctx, 2350 * p, 0.06, 0.07 * v, "triangle"); tone(ctx, 3900 * p, 0.04, 0.04 * v); hiss(ctx, 5200, 0.03, 0.12 * v, 5200, 2); },
  knock(ctx) { [0, 0.13].forEach((a) => { tone(ctx, 165, 0.09, 0.5, "sine", 85, a); hiss(ctx, 900, 0.04, 0.25, 600, 1, a); }); },
  whoosh(ctx) { hiss(ctx, 500, 0.3, 0.22, 2600, 0.8); },
  card(ctx, at = 0) { hiss(ctx, 2600, 0.06, 0.2, 1500, 1, at); },
  ding(ctx) { tone(ctx, 1320, 0.5, 0.12); tone(ctx, 1980, 0.4, 0.06); },
  // Sieg, l = 1 klein, 2 starker Pot, 3 Riesenpot (mit Schlussakkord)
  win(ctx, l = 1) {
    [523, 659, 784, 1047, 1319, 1568].slice(0, l + 3).forEach((f, i) => {
      tone(ctx, f, 0.5, 0.13, "triangle", f, i * 0.075); tone(ctx, f / 2, 0.4, 0.07, "sine", f / 2, i * 0.075);
    });
    if (l > 2) [523, 659, 784, 1047].forEach((f) => tone(ctx, f, 1.5, 0.09, "triangle", f, 0.55));
  },
  // tiefer Schlag, immer mit mittlerem Anteil (kleine Lautsprecher)
  thump(ctx, v = 0.6) { tone(ctx, 95, 0.32, v, "sine", 38); tone(ctx, 230, 0.13, v * 0.4, "triangle", 120); hiss(ctx, 700, 0.05, v * 0.25, 400); },
  slam(ctx) { tone(ctx, 130, 0.5, 0.9, "sine", 32); tone(ctx, 330, 0.22, 0.35, "triangle", 110); hiss(ctx, 1800, 0.28, 0.5, 200, 0.6); },
  tick(ctx, p = 1) { tone(ctx, 950 * p, 0.03, 0.09, "square"); },
  // leiser Klick je Chip beim Ziehen und Stufen (UX P2.3), at = Verzögerung in s
  tickSoft(ctx, p = 1, at = 0) { tone(ctx, 1100 * p, 0.022, 0.045, "square", 1100 * p, at); },
};

/* Ton abspielen, wenn die Einstellung es erlaubt. Ohne freigeschalteten
   Ton (noch nie getippt) oder ohne Web Audio passiert nichts. */
export function sound(name, { mode, own, shared = false, args = [] }) {
  const level = soundLevel(mode, own, shared);
  if (!level) return;
  try {
    const ctx = bus();
    if (!ctx) return;
    out = level < 1 ? soft : loud; // die Rezepte hängen sich an `out`
    RECIPES[name](ctx, ...args);
  } catch (e) { /* kein Ton möglich */ } finally { out = loud; }
}

// Vibration aus (Ich, neues Menü): steht im Profil, Standard an
const vibrationOff = () => {
  try { return JSON.parse(window.localStorage.getItem("pokerkasten-profile"))?.vib === false; } catch (e) { return false; }
};
export const vibrate = (pattern) => {
  if (vibrationOff()) return;
  try { navigator.vibrate?.(pattern); } catch (e) { /* nicht unterstützt */ }
};
