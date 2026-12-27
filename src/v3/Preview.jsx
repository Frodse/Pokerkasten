import { useEffect, useState } from "react";
import * as engine from "../../supabase/functions/_shared/engine.js";
import Table from "./Table.jsx";
import { PlayerList, SettingsPanel } from "../v2/Menu.jsx";
import { RankingSlide, HandsSlide } from "../ui/slides.jsx";
import { HintLine } from "../ui/components.jsx";
import { v2 as T2 } from "../text/de.js";
import { dealView } from "../dealView.js";
import GameMenu from "../menue/GameMenu.jsx";
import { carryReady, queueRebuy, unqueueRebuy, applyQueuedRebuys, mayQueueRebuy, changeRules } from "../../supabase/functions/_shared/flow.js";

/* Nur zum Entwickeln (npm run dev, /?preview=v3): Version 3 ohne Server.
   Spielstand rechnet der echte Rechenkern, die anderen spielen automatisch
   (meist Call/Check, manchmal Raise, selten Fold). Showdown und Hand-Ende
   laufen wie am Online-Tisch: einer schlägt die Gewinner vor, die anderen
   mit Karten stimmen von selbst zu, „Bereit“ tippen sie auch von selbst.
   Die Abstimmung ist hier nachgebaut (wie supabase/functions/game).
   Parameter: me=0…8 (welcher Platz bin ich), players=2…9, stack=Chips für
   alle, sb=Small Blind, bots=0 (andere spielen nicht von selbst),
   admin=0 (ich bin kein Admin), blindUp=n, beer=n, noob=1 (ich bin Anfänger),
   botMs=n (so lange überlegen die anderen, Standard 1300; zum Ansehen der Uhr
   z. B. 20000). Die Uhr startet der Admin-Knopf unter dem Menü; abgelaufen
   gibt es wie auf dem Server Check bzw. Fold.
   Spielspaß: volume=quiet (Standard hier „Laut“). Der Knopf „FX“ links oben
   öffnet Testknöpfe für jeden Effekt (spielspass/konzept.md Kap. 3).
   Aufdecken (DL) wie an neuen Online-Tischen: ist ein anderer Dealer, tippt
   er nach kurzer Zeit „Liegt“; nach 10 s darf ich auch. */

const q = new URLSearchParams(window.location.search);
// let: „Regeln“ im Spielmenü ändert sie in der Vorschau (UX P5.3, wie der Server)
let SETTINGS = {
  sb: +(q.get("sb") ?? 10), blindUp: +(q.get("blindUp") ?? 0), startChips: +(q.get("stack") ?? 1000),
  buyInEuro: 10, beerEvery: +(q.get("beer") ?? 0), money: true, dealStep: true,
  volume: q.get("volume") === "quiet" ? "quiet" : "loud",
};
// Testknöpfe für die Effekte (nur hier, die Vorschau gibt es nur beim Entwickeln)
const FX_TESTS = [
  ["chips", "Chips"], ["check", "Check"], ["cards", "Karten"], ["small", "Kleiner Sieg"],
  ["strong", "Starker Pot"], ["huge", "Riesenpot"], ["other", "Anderer gewinnt"], ["allIn", "All-in"], ["streak", "Serie"],
];
const fxBtn = {
  minHeight: 40, padding: "6px 10px", border: 0, borderRadius: 12, background: "#2E2620", color: "#F3EBDD",
  font: "600 14px/1.1 var(--f-text)", textAlign: "left",
};
const EMPTY = {
  screen: "start", players: [], dealer: 0, phase: 0, cur: 0, curBet: 0, minRaise: 0, handNum: 0,
  notice: "", runout: false, pots: [], potIdx: 0, winnersSel: [], handResult: "", announce: null,
};
const NAMES = ["Lea", "Jonas", "Mia", "Tom", "Ben", "Nora", "Paul", "Ida", "Max"];
const BOT_MS = +(q.get("botMs") ?? 1300);
const CLOCK_MS = 30000;
const BOTS = q.get("bots") !== "0";
const ADMIN = q.get("admin") !== "0";
const ME = `u${q.get("me") ?? 0}`;
const NOOB = q.get("noob") === "1";

function initial() {
  const n = Math.min(9, Math.max(2, +(q.get("players") ?? 5)));
  const st = engine.startGame(EMPTY, NAMES.slice(0, n).map((name) => ({ name })), SETTINGS, 0.4);
  const players = st.players.map((p) => ({ ...p, uid: `u${p.id}`, noob: NOOB && `u${p.id}` === ME }));
  return { game: { ...st, players }, vote: null, note: null };
}

// Zug eines Mitspielers
function botMove(st) {
  const p = st.players[st.cur];
  const toCall = st.curBet - p.bet;
  const r = Math.random();
  if (toCall > 0 && r < 0.12) return ["fold"];
  if (engine.canRaise(st) && r > 0.85) {
    const to = Math.min(p.bet + p.chips, st.curBet + st.minRaise);
    if (!engine.validateAction(st, "raise", to)) return ["raise", to];
  }
  return toCall > 0 ? ["call"] : ["check"];
}

/* ── Nachbau der Abstimmung aus supabase/functions/game ── */
const voters = (game) => game.pots[game.potIdx].elig.map((id) => game.players.find((p) => p.id === id)).filter((p) => !p.gone).map((p) => p.uid);
function awardWith(game, winners) {
  let next = engine.awardPot({ ...game, winnersSel: winners });
  if (next.screen === "showdown" && next.pots.slice(next.potIdx).every((pt) => pt.elig.length === 1)) {
    while (next.screen === "showdown") next = engine.awardPot({ ...next, winnersSel: next.pots[next.potIdx].elig });
  }
  return next;
}
// Vorgemerkte Rebuys am Hand-Ende buchen (UX P3.5, wie der Server)
function queued(st) {
  const { game, queue } = applyQueuedRebuys(st.game, st.rebuyNext, SETTINGS);
  return { ...st, game, rebuyNext: queue };
}
// Ist die Abstimmung komplett, wird sie ausgeführt
function settle(st) {
  const { game, vote } = st;
  if (vote?.kind === "award" && voters(game).every((u) => vote.yes.includes(u))) {
    const next = awardWith(game, vote.winners);
    // UX P3.9: „Stimmt“ zählt als „Bereit“
    return queued({ ...st, game: next, vote: next.screen === "handEnd" ? carryReady(vote, next) : null });
  }
  if (vote?.kind === "ready" && engine.active(game.players).length >= 2 && engine.active(game.players).every((p) => vote.yes.includes(p.uid))) {
    return { ...st, game: engine.nextHand(game, SETTINGS), vote: null };
  }
  return st;
}
function server(st, body, uid) {
  const { game } = st;
  const me = game.players.find((p) => p.uid === uid);
  const target = body.targetId ? game.players.find((p) => p.uid === body.targetId) : me;
  switch (body.action) {
    case "propose":
      return settle({ ...st, note: null, vote: { kind: "award", id: String(Math.random()), handNum: game.handNum, potIdx: game.potIdx, winners: body.winners, by: uid, yes: [uid] } });
    case "vote":
      if (!body.agree) return { ...st, vote: null, note: `${me.name} hat den Vorschlag abgelehnt.` };
      return settle({ ...st, vote: { ...st.vote, yes: [...new Set([...st.vote.yes, uid])] } });
    case "award":
      return queued({ ...st, game: awardWith(game, body.winners), vote: null, note: null });
    case "ready": {
      const cur = st.vote?.kind === "ready" ? st.vote : { kind: "ready", handNum: game.handNum, yes: [] };
      const yes = cur.yes.includes(uid) ? cur.yes.filter((u) => u !== uid) : [...cur.yes, uid];
      return settle({ ...st, vote: { ...cur, yes } });
    }
    case "nextHand":
      return { ...st, game: engine.nextHand(game, SETTINGS), vote: null };
    case "rules": {
      if (game.screen !== "handEnd") return { ...st, note: "Regeln ändern geht am Ende einer Hand." };
      const next = changeRules(SETTINGS, game.handNum, body);
      if (typeof next === "string") return { ...st, note: next };
      SETTINGS = next;
      return { ...st };
    }
    case "rebuyNext":
      if (body.cancel) return { ...st, rebuyNext: unqueueRebuy(st.rebuyNext, uid) };
      if (!mayQueueRebuy(game, me)) return st;
      return { ...st, rebuyNext: queueRebuy(st.rebuyNext, uid, body.amount ?? SETTINGS.startChips) };
    case "rebuy":
      return settle({ ...st, game: engine.rebuy(game, target.id, SETTINGS, body.amount ?? SETTINGS.startChips) });
    case "pause":
      return settle({ ...st, game: engine.togglePause(game, target.id) });
    case "dealt": {
      const why = engine.mayConfirmDeal(game, me.id, Date.now() - (st.dealSince ?? 0));
      if (why) return { ...st, note: why };
      return { ...st, game: engine.dealt(game, SETTINGS) };
    }
    case "endEvening":
      return { ...st, game: engine.endEvening(game), vote: null };
    // Menü im Spiel (src/menue/GameMenu.jsx)
    case "move":
      return { ...st, game: engine.movePlayer(game, target.id, body.dir) };
    case "leave":
      return settle({ ...st, game: engine.removePlayer(game, target.id, SETTINGS) });
    case "toggleNoob":
      return { ...st, game: engine.toggleNoob(game, me.id) };
    default:
      return st;
  }
}

export default function Preview() {
  const [st, setSt] = useState(initial);
  const [log, setLog] = useState("");
  const [fxOpen, setFxOpen] = useState(false);
  const [funTest, setFunTest] = useState(null);
  const { game, vote, note } = st;
  const { players, cur, curBet, handNum, screen } = game;
  const turn = screen === "play" ? players[cur] : null;
  const mine = players.find((p) => p.uid === ME) ?? players[0];
  const myTurn = screen === "play" && turn?.uid === mine.uid;
  const { s: sb } = engine.blindsFor(handNum, SETTINGS);

  // Aufdecken: Beginn merken wie der Server (session.state.deal.since)
  const dealKey = screen === "deal" ? `${handNum}:${game.phase}` : null;
  useEffect(() => { if (dealKey) setSt((s) => ({ ...s, dealSince: Date.now() })); }, [dealKey]);
  const [dealNow, setDealNow] = useState(Date.now());
  const deal = dealView(game, mine, st.dealSince ?? null, dealNow);
  useEffect(() => {
    if (!deal || deal.may) return;
    const timer = setTimeout(() => setDealNow(Date.now()), deal.waitLeft + 100);
    return () => clearTimeout(timer);
  }, [dealKey, dealNow, st.dealSince]);
  useEffect(() => { if (dealKey) setDealNow(Date.now()); }, [dealKey, st.dealSince]);

  // Uhr wie auf dem Server: gilt für den, der gerade dran ist
  const turnKey = screen === "play" ? `${handNum}:${game.phase}:${cur}:${curBet}` : null;
  const [clock, setClock] = useState(null); // { key, until }
  const [now, setNow] = useState(Date.now());
  const clockOn = clock && clock.key === turnKey;
  useEffect(() => {
    if (!clockOn) return;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [clockOn]);
  useEffect(() => {
    if (clockOn && now >= clock.until) { setClock(null); apply(curBet > turn.bet ? "fold" : "check"); }
  }, [now]);

  function apply(kind, amount) {
    setSt((s) => {
      const g = s.game;
      const why = engine.validateAction(g, kind, amount);
      if (why) { setLog(why); return s; }
      setLog(`${g.players[g.cur].name}: ${kind}${amount ? ` ${amount}` : ""}`);
      return queued({ ...s, game: engine.applyAction(g, kind, amount, SETTINGS) });
    });
  }
  const send = (uid) => (body) => setSt((s) => { setLog(`${body.action}`); return server(s, body, uid); });

  // Mitspieler ziehen, stimmen zu und tippen „Bereit“
  useEffect(() => {
    if (!BOTS) return;
    let move = null;
    if (screen === "play" && !myTurn) move = () => apply(...botMove(game));
    const dealerP = players[game.dealer];
    if (screen === "deal" && dealerP.uid !== mine.uid) move = () => send(dealerP.uid)({ action: "dealt" });
    if (screen === "showdown") {
      const elig = game.pots[game.potIdx].elig;
      const bot = elig.map((id) => players.find((p) => p.id === id)).find((p) => p.uid !== mine.uid && !vote?.yes.includes(p.uid));
      if (!vote && !elig.includes(mine.id)) {
        // ich habe keine Karten mehr: ein anderer schlägt vor
        const by = players.find((p) => p.id === elig[0]);
        move = () => send(by.uid)({ action: "propose", winners: [elig[Math.floor(Math.random() * elig.length)]] });
      } else if (vote && bot) move = () => send(bot.uid)({ action: "vote", voteId: vote.id, agree: true });
    }
    if (screen === "handEnd") {
      // wer pleite ist, kauft in der Vorschau nach (außer mir)
      const broke = players.find((p) => p.out && !p.gone && p.uid !== mine.uid);
      const bot = engine.active(players).find((p) => p.uid !== mine.uid && !(vote?.yes ?? []).includes(p.uid));
      if (broke) move = () => send(broke.uid)({ action: "rebuy" });
      else if (bot) move = () => send(bot.uid)({ action: "ready" });
    }
    if (!move) return;
    const timer = setTimeout(move, BOT_MS);
    return () => clearTimeout(timer);
  }, [st, myTurn]);

  if (screen === "over") {
    return <div style={{ padding: 40, textAlign: "center" }}>Abend beendet (in der Vorschau ohne Bilanz). Neu laden für ein neues Spiel.</div>;
  }

  return (
    <>
      <Table game={game} turn={turn} myTurn={myTurn} mine={mine} pot={engine.potTotal(players)}
        toCall={turn ? curBet - turn.bet : 0} sb={sb} busy={false} settings={SETTINGS}
        dealerId={players[game.dealer]?.id} blinds={game.blinds} onAct={apply}
        vote={vote} note={note} isAdmin={ADMIN} pending={null} onSend={send(mine.uid)}
        deal={deal} onDealt={() => send(mine.uid)({ action: "dealt" })} funTest={funTest}
        rebuyQueued={!!st.rebuyNext?.some((q) => q.uid === mine.uid)}
        clockMs={clockOn ? Math.max(0, clock.until - now) : null} clockTotal={CLOCK_MS}
        onClock={ADMIN ? () => { setNow(Date.now()); setClock(clockOn ? null : { key: turnKey, until: Date.now() + CLOCK_MS }); } : null}
        gameMenu={({ onClose, soundMode, onSound, backLabel }) => (
          <GameMenu game={game} meId={mine.uid} isAdmin={ADMIN} isAdminSeat={(p) => ADMIN && p.uid === mine.uid} seated code="4827"
            settings={SETTINGS} busy={false} turn={turn} clockRuns={!!clockOn} soundMode={soundMode} onSound={onSound} backLabel={backLabel}
            onSend={send(mine.uid)} onHome={() => setLog("Startseite")} onClose={onClose} />
        )}
        panels={{
          players: (
            <>
              <div className="title">{T2.playersTitle}</div>
              <PlayerList players={players} dealerId={players[game.dealer]?.id} blinds={game.blinds} meId={mine.uid} />
              <HintLine>{T2.previewNote}</HintLine>
            </>
          ),
          ranking: <RankingSlide players={players} handNum={handNum} screen={screen} beerEvery={SETTINGS.beerEvery} settings={SETTINGS} />,
          settings: <SettingsPanel />,
          hands: <HandsSlide />,
        }} />
      <div style={{ position: "fixed", left: 6, top: 64, zIndex: 50, display: "grid", gap: 6 }}>
        <button type="button" style={{ ...fxBtn, opacity: 0.8 }} onClick={() => setFxOpen(!fxOpen)}>{fxOpen ? "FX ×" : "FX"}</button>
        {fxOpen && FX_TESTS.map(([kind, label]) => (
          <button type="button" key={kind} style={fxBtn}
            onClick={() => { setFxOpen(false); setFunTest({ kind, key: Date.now() }); }}>{label}</button>
        ))}
      </div>
      <div style={{ position: "fixed", left: 0, right: 0, top: 0, zIndex: 40, textAlign: "center", font: "10px/1.3 monospace", color: "#fff8", pointerEvents: "none" }}>
        Vorschau · Hand {handNum} · {engine.PHASES[game.phase]} · {screen} · {log}
      </div>
    </>
  );
}
