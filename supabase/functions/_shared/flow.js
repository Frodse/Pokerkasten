// Weniger Tippen am Online-Tisch (docs/ux-schwaechen.md P3.5, P3.9).
// Reine Rechnungen ohne Datenbank, damit App-Vorschau und Server dasselbe tun
// und es Tests gibt. Die Spielregeln (engine.js) bleiben unverändert: Rebuy
// passiert weiterhin am Hand-Ende, „Bereit“ ist weiterhin eine Abstimmung.
import { active, rebuy, blindsFor } from "./engine.js";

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

/* P5.3: Regeln im Spiel ändern (nur Admin, nur am Hand-Ende, gilt ab der
   nächsten Hand). patch = { nextSb?, blindUp?, beerEvery? }.
   Gibt neue settings zurück oder einen Fehlertext (string). Blinds über den
   Anker (engine.blindsFor, B1b), damit sie nicht springen. */
export const LIVE_SB_MAX = 100000;
export function changeRules(settings, handNum, patch = {}) {
  const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
  if (patch.beerEvery !== undefined && !int(patch.beerEvery, 0, 1000)) return "Getränkerunde: ganze Zahl von 0 bis 1000.";
  if (patch.blindUp !== undefined && !int(patch.blindUp, 0, 1000)) return "Blind-Steigerung: ganze Zahl von 0 bis 1000.";
  if (patch.nextSb !== undefined && !int(patch.nextSb, 1, LIVE_SB_MAX)) return `Small Blind: ganze Zahl von 1 bis ${LIVE_SB_MAX}.`;
  const next = handNum + 1;
  let out = { ...settings };
  if (patch.beerEvery !== undefined) out.beerEvery = patch.beerEvery;
  if (patch.blindUp !== undefined || patch.nextSb !== undefined) {
    const nowNext = blindsFor(next, settings).s; // so groß wäre die nächste Hand ohne Änderung
    out.blindUp = patch.blindUp ?? settings.blindUp;
    // zweimal am selben Hand-Ende geändert: die Regeln davor bleiben die von vorher
    const prev = settings.blindAnchor?.hand === next ? settings.blindAnchor.before
      : { sb: settings.sb, blindUp: settings.blindUp, blindAnchor: settings.blindAnchor ?? null };
    out.blindAnchor = { hand: next, sb: patch.nextSb ?? nowNext, before: prev };
  }
  return out;
}
