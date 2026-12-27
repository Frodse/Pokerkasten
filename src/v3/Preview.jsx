import { useEffect, useState } from "react";
import * as engine from "../../supabase/functions/_shared/engine.js";
import Table from "./Table.jsx";
import { PlayerList, SettingsPanel } from "../v2/Menu.jsx";
import { RankingSlide, HandsSlide } from "../ui/slides.jsx";
import { HintLine } from "../ui/components.jsx";
import { v2 as T2 } from "../text/de.js";

/* Nur zum Entwickeln (npm run dev, /?preview=v3): Version 3 ohne Server.
   Spielstand rechnet der echte Rechenkern, die anderen spielen automatisch
   (meist Call/Check, manchmal Raise, selten Fold). Showdown und Hand-Ende
   gehören noch nicht zu Version 3 (Schritt 2) und laufen hier von selbst
   weiter: ein zufälliger Gewinner, danach die nächste Hand. Parameter:
   me=0…8 (welcher Platz bin ich), players=2…9, stack=Chips für alle,
   sb=Small Blind, bots=0 (andere spielen nicht von selbst). */

const q = new URLSearchParams(window.location.search);
const SETTINGS = { sb: +(q.get("sb") ?? 10), blindUp: 0, startChips: +(q.get("stack") ?? 1000), buyInEuro: 10 };
const EMPTY = {
  screen: "start", players: [], dealer: 0, phase: 0, cur: 0, curBet: 0, minRaise: 0, handNum: 0,
  notice: "", runout: false, pots: [], potIdx: 0, winnersSel: [], handResult: "", announce: null,
};
const NAMES = ["Lea", "Jonas", "Mia", "Tom", "Ben", "Nora", "Paul", "Ida", "Max"];
const BOT_MS = 1300;
const BOTS = q.get("bots") !== "0";

function initial() {
  const n = Math.min(9, Math.max(2, +(q.get("players") ?? 5)));
  const st = engine.startGame(EMPTY, NAMES.slice(0, n).map((name) => ({ name })), SETTINGS, 0.4);
  return { ...st, players: st.players.map((p) => ({ ...p, uid: `u${p.id}` })) };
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

export default function Preview() {
  const [game, setGame] = useState(initial);
  const [log, setLog] = useState("");
  const meId = `u${q.get("me") ?? 0}`;
  const { players, cur, curBet, handNum, screen } = game;
  const turn = screen === "play" ? players[cur] : null;
  const mine = players.find((p) => p.uid === meId) ?? players[0];
  const myTurn = screen === "play" && turn?.uid === mine.uid;
  const { s: sb } = engine.blindsFor(handNum, SETTINGS);

  function apply(kind, amount) {
    setGame((st) => {
      const why = engine.validateAction(st, kind, amount);
      if (why) { setLog(why); return st; }
      const p = st.players[st.cur];
      setLog(`${p.name}: ${kind}${amount ? ` ${amount}` : ""}`);
      return engine.applyAction(st, kind, amount, SETTINGS);
    });
  }

  // Mitspieler ziehen, Showdown und Hand-Ende laufen von selbst weiter
  useEffect(() => {
    if (screen === "play" && !myTurn && BOTS) {
      const timer = setTimeout(() => apply(...botMove(game)), BOT_MS);
      return () => clearTimeout(timer);
    }
    if (screen === "showdown") {
      const timer = setTimeout(() => setGame((st) => {
        const elig = st.pots[st.potIdx].elig;
        const id = elig[Math.floor(Math.random() * elig.length)];
        setLog(`Showdown: ${st.players.find((p) => p.id === id).name} gewinnt`);
        return engine.awardPot({ ...st, winnersSel: [id] });
      }), 1500);
      return () => clearTimeout(timer);
    }
    if (screen === "handEnd") {
      const timer = setTimeout(() => setGame((st) => {
        setLog(st.handResult);
        // wer pleite ist, kauft in der Vorschau einfach nach
        const ps = st.players.map((p) => (p.out ? { ...p, out: false, chips: SETTINGS.startChips } : p));
        return engine.nextHand({ ...st, players: ps }, SETTINGS);
      }), 1500);
      return () => clearTimeout(timer);
    }
  }, [game, myTurn]);

  return (
    <>
      {screen === "play" && (
        <Table game={game} turn={turn} myTurn={myTurn} mine={mine} pot={engine.potTotal(players)}
          toCall={turn ? curBet - turn.bet : 0} sb={sb} busy={false} settings={SETTINGS}
          dealerId={players[game.dealer]?.id} blinds={game.blinds} onAct={apply}
          panels={{
            players: (
              <>
                <div className="title">{T2.playersTitle}</div>
                <PlayerList players={players} dealerId={players[game.dealer]?.id} blinds={game.blinds} meId={mine.uid} />
                <HintLine>{T2.previewNote}</HintLine>
              </>
            ),
            ranking: <RankingSlide players={players} handNum={handNum} screen={screen} beerEvery={0} settings={SETTINGS} />,
            settings: <SettingsPanel />,
            hands: <HandsSlide />,
          }} />
      )}
      <div style={{ position: "fixed", left: 0, right: 0, top: 0, zIndex: 40, textAlign: "center", font: "10px/1.3 monospace", color: "#fff8", pointerEvents: "none" }}>
        Vorschau · Hand {handNum} · {engine.PHASES[game.phase]} · {screen} · {log}
      </div>
    </>
  );
}
