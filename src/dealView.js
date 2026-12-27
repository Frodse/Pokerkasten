/* Dealer deckt auf (Bildschirm "deal", spielregeln.md DL1–DL7): was ein
   Handy zeigt. Wer „Liegt“ tippen darf, entscheidet der Rechenkern
   (mayConfirmDeal), der Server prüft es noch einmal mit seiner eigenen Uhr.
   Gemeinsam für Version 1 (auch wenn V2 eingeschaltet ist) und Version 3.

   mine  = eigener Spieler oder null (Zuschauer)
   since = seit wann aufgedeckt wird (session.state.deal.since, Server-Zeit),
           null = unbekannt → jeder darf
   → null außerhalb des Aufdeckens, sonst
     { phase, dealerName, dealerGone, iDeal, may, waitLeft } */
import { DEAL_WAIT_MS, mayConfirmDeal } from "../supabase/functions/_shared/engine.js";

export function dealView(game, mine, since, now) {
  if (game.screen !== "deal") return null;
  const dealer = game.players[game.dealer];
  const dealerGone = !dealer || !!dealer.gone;
  const iDeal = !!mine && !dealerGone && dealer.id === mine.id;
  const waited = since ? now - since : Infinity;
  const may = !!mine && mayConfirmDeal(game, mine.id, waited) === null;
  return {
    phase: game.phase,
    dealerName: dealer?.name ?? "",
    dealerGone,
    iDeal,
    may,
    waitLeft: may ? 0 : Math.max(0, DEAL_WAIT_MS - waited),
  };
}
