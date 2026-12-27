// Weniger Tippen am Online-Tisch (docs/ux-schwaechen.md P3.5, P3.9).
// Reine Rechnungen ohne Datenbank, damit App-Vorschau und Server dasselbe tun
// und es Tests gibt. Die Spielregeln (engine.js) bleiben unverändert: Rebuy
// passiert weiterhin am Hand-Ende, „Bereit“ ist weiterhin eine Abstimmung.
import { active, rebuy } from "./engine.js";

/* P3.9: „Stimmt“ zählt auch als „Bereit“.
   Endet die Hand mit einer Gewinner-Abstimmung (kind "award"), gelten alle,
   die zugestimmt haben, schon als bereit. Wer den Vorschlag gemacht hat, muss
   „Bereit“ selbst tippen. Wären damit schon alle bereit, gilt keiner als
   bereit: sonst stünde niemand mehr vor einem Knopf, der die Hand startet,
   und das Hand-Ende würde übersprungen. */
export function carryReady(awardVote, game) {
  if (!awardVote || awardVote.kind !== "award" || game.screen !== "handEnd") return null;
  const actives = active(game.players).map((p) => p.uid);
  const yes = awardVote.yes.filter((uid) => uid !== awardVote.by && actives.includes(uid));
  if (!yes.length || yes.length >= actives.length) return null;
  return { kind: "ready", handNum: game.handNum, yes };
}

/* P3.5: Rebuy vormerken. Wer raus ist, kann während der laufenden Hand einen
   Rebuy anmelden; er wird gebucht, sobald die Hand zu Ende ist.
   queue = [{ uid, chips }] */
export const mayQueueRebuy = (game, p) => !!p && p.out && !p.gone && ["play", "deal", "showdown"].includes(game.screen);

export function queueRebuy(queue, uid, chips) {
  return [...(queue ?? []).filter((q) => q.uid !== uid), { uid, chips }];
}
export const unqueueRebuy = (queue, uid) => (queue ?? []).filter((q) => q.uid !== uid);

// Am Hand-Ende: vorgemerkte Rebuys buchen. Wer inzwischen nicht mehr raus
// ist oder gegangen ist, fällt weg. Gibt { game, queue } zurück.
export function applyQueuedRebuys(game, queue, settings) {
  if (!queue?.length || game.screen !== "handEnd") return { game, queue: queue ?? [] };
  let next = game;
  for (const q of queue) {
    const p = next.players.find((x) => x.uid === q.uid);
    if (p && p.out && !p.gone && q.chips > 0) next = rebuy(next, p.id, settings, q.chips);
  }
  return { game: next, queue: [] };
}
