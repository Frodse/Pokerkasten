import { useEffect, useRef } from "react";
import { useAudioUnlock } from "../device.js";
import { createTracker } from "./track.js";
import { DISPLAY_SOUND_KEY, sound, useSoundSetting } from "./sound.js";

/* Töne für die Tisch-Anzeige (spielspass/konzept.md Kap. 3 „Ton“): dieselben
   Anlässe wie am Handy, ohne Animationen. Die Anzeige hat kein „ich“, ihre
   Einstellung ist „ganzer Tisch“ (Standard) oder „aus“. Gleicher Merker wie
   am Handy: nichts nachspielen, jeder Ton nur einmal. */

const CLINK_GAP_MS = 45;

export function useFunSound(game) {
  useAudioUnlock();
  const [mode, cycle] = useSoundSetting(DISPLAY_SOUND_KEY);
  const tracker = useRef(null);
  const live = useRef(mode);
  live.current = mode;
  if (!tracker.current) tracker.current = createTracker(null);

  useEffect(() => {
    const onVis = () => { if (document.visibilityState === "visible") tracker.current.wake(performance.now()); };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  useEffect(() => {
    if (!game) return;
    const list = tracker.current.next(game, { now: performance.now(), visible: document.visibilityState !== "hidden" });
    const play = (name, args) => sound(name, { mode: live.current, own: true, args });
    const clinks = (n) => {
      for (let k = 1; k <= n; k++) setTimeout(() => play("clink", [0.85 + 0.5 * (k / n), 0.8]), 250 + k * CLINK_GAP_MS);
    };
    for (const f of list) {
      if (f.kind === "chips") { play("whoosh"); clinks(5); }
      if (f.kind === "blinds") { play("whoosh"); clinks(3); }
      if (f.kind === "check") play("knock");
      if (f.kind === "cards") for (let i = 0; i < f.to - f.from; i++) play("card", [i * 0.12]);
      if (f.kind === "win") { clinks(6); if (f.wins.some((w) => w.net !== null && w.net > 0)) setTimeout(() => play("win"), 700); }
    }
  }, [game]);

  return [mode, cycle];
}
