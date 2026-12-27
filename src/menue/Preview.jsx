import { useState } from "react";
import { FirstStart, PlayTab, EmptyTab, MeTab } from "./MenuApp.jsx";
import { menue as TM } from "../text/de.js";
import OnlineLobby from "./OnlineLobby.jsx";
import JoinCode from "./JoinCode.jsx";
import LocalLobby from "./LocalLobby.jsx";
import GameMenu from "./GameMenu.jsx";
import EveningEnd from "./EveningEnd.jsx";
import EveningsTab, { StoredEvening, GroupTab } from "./EveningsTab.jsx";
import { eveningRecord } from "./evenings.js";
import { DEFAULT_SETTINGS } from "./previewData.js";
import {
  Screen, Felt, Box, Mark, Head, Btn, Square, Row, Disc, Palette, ChipRoll, ChipStepper, Segments, Sheet, Case, Tabs,
} from "./ui.jsx";

/* Nur zum Entwickeln (npm run dev, /?preview=menue): das neue Menü ohne Server.
   Ohne weiteren Schalter zeigt es alle Bausteine; spätere Schritte hängen hier
   ihre Bildschirme an (&scene=…). */

function Frame({ title, children, height }) {
  return (
    <>
      <h2>{title}</h2>
      <div className="frame" style={height ? { height } : undefined}>{children}</div>
    </>
  );
}

function Parts() {
  const [color, setColor] = useState("seat-blue");
  const [chips, setChips] = useState(10);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState("play");
  const [seg, setSeg] = useState("stand");
  const [on, setOn] = useState(true);
  const [sheet, setSheet] = useState(false);
  return (
    <div className="mnpreview">
      <Frame title="Filz dunkel, Kasten, Knöpfe">
        <Screen seat={color}>
          <Felt><Mark /><div className="grow"><div className="mnhero">Filz dunkel</div></div></Felt>
          <Box>
            <Btn primary wide>Hauptknopf</Btn>
            <div className="mnbtns"><Btn small>Nebenknopf</Btn><Btn small>Nebenknopf</Btn></div>
          </Box>
        </Screen>
      </Frame>
      <Frame title="Filz hell (am Zug), Koffer">
        <Screen seat={color} lit>
          <Felt>
            <Mark lit />
            <div className="grow">
              <Case open={open} width={200} onClick={() => setOpen(!open)} />
              <div className="mnhero">Tipp auf den Koffer</div>
            </div>
          </Felt>
          <Box><Btn primary wide>Tisch aufmachen</Btn></Box>
        </Screen>
      </Frame>
      <Frame title="Farben, Zeilen, Schalter" height={520}>
        <Screen seat={color}>
          <Head title="Kopf mit Pfeil" onBack={() => {}} />
          <Box className="scroll">
            <Palette value={color} onPick={setColor} taken={{ "seat-red": "Mia" }} />
            <div style={{ height: 12 }} />
            <Row toggle={on} onClick={() => setOn(!on)}>Schalter</Row>
            <Row chevron onClick={() => {}} hint="mit Erklärung">Zeile mit Pfeil</Row>
            <Row value="10 €, Blinds 10/20">Zeile mit Wert</Row>
            <Row danger onClick={() => {}}>Meine Daten löschen</Row>
          </Box>
        </Screen>
      </Frame>
      <Frame title="Chiprolle mit − und +, Scheiben">
        <Screen seat={color}>
          <Felt>
            <div className="grow" style={{ flexDirection: "row" }}>
              <Disc color="seat-red" /><Disc color="seat-green" /><Disc color={color} dark size={76} />
            </div>
            <ChipRoll total={28} color={color} height={66} track={false} />
          </Felt>
          <Box>
            <ChipStepper label="Dein Buy-in" valueText={<><span className="mnnum">{(chips * 100).toLocaleString("de-DE")}</span> Chips</>}
              total={20} shown={chips} color={color} lessLabel="Weniger" moreLabel="Mehr"
              onLess={() => setChips(Math.max(1, chips - 1))} onMore={() => setChips(Math.min(20, chips + 1))} />
            <div className="mnbtns" style={{ marginTop: 12 }}><Square label="minus" /><Square plus label="plus" /></div>
          </Box>
        </Screen>
      </Frame>
      <Frame title="Tabs und Blatt" height={520}>
        <Screen seat={color}>
          <Felt><div className="grow"><Btn primary wide onClick={() => setSheet(true)}>Blatt öffnen</Btn></div></Felt>
          <Tabs tab={tab} onTab={setTab} color={color} />
          {sheet && (
            <Sheet title="Menü" onClose={() => setSheet(false)}>
              <Segments value={seg} onChange={setSeg}
                items={[{ key: "stand", label: "Stand" }, { key: "hands", label: "Hände" }, { key: "table", label: "Tisch" }]} />
              <Row onClick={() => {}}>Jemanden dazuholen</Row>
              <Row danger lock onClick={() => {}}>Abend beenden</Row>
            </Sheet>
          )}
        </Screen>
      </Frame>
    </div>
  );
}

// Bildschirme des Menüs mit gespielten Daten
const SCENES = ["parts", "first", "home", "closed", "running", "evenings", "group", "me", "lobby", "alone", "guest", "nine", "rules", "invite", "code", "found", "clash", "other", "late", "offline", "local", "localAlone", "localSaved", "localAdd", "localPerson", "menuStand", "menuHands", "menuTable", "menuGuest", "winner", "settle", "settleNoMoney", "eveningsFull", "eveningOpen", "group1", "group5", "groupFull"];

// Tisch vor dem Start ohne Server: Host (lobby, alone, nine, rules, invite) oder Gast
const NAMES = [["Lea", "seat-red"], ["Mia", "seat-green"], ["Tom", "seat-yellow"], ["Jonas", "seat-blue"], ["Ben", "seat-chalk"],
  ["Nele", "seat-purple"], ["Paul", "seat-orange"], ["Ida", "seat-teal"], ["Emil", "seat-pink"]];
function LobbyScene({ scene }) {
  const guest = scene === "guest";
  const n = scene === "alone" ? 1 : scene === "nine" ? 9 : 4;
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [buy, setBuy] = useState(null);
  const players = NAMES.slice(0, n).map(([name, color], i) => ({
    id: i + 1, name, color, buy_in: null, is_host: guest ? name === "Mia" : i === 0,
  }));
  if (guest) players[0].color = "seat-purple";
  return (
    <OnlineLobby code="4827" players={players} meId={1} amAdmin={!guest} settings={settings} onSettings={setSettings}
      myBuyIn={buy} onBuyIn={setBuy} onStart={() => {}} busy={false} error="" offline={false}
      onHome={() => {}} onLeave={() => {}} initialSheet={scene === "rules" || scene === "invite" ? scene : null} />
  );
}

function Scenes({ scene }) {
  const color = new URLSearchParams(window.location.search).get("color") ?? "seat-red"; // &color=seat-yellow
  const [profile, setProfile] = useState({ name: "Lea", color });
  const [tab, setTab] = useState(scene === "evenings" || scene === "group" || scene === "me" ? scene : "play");
  const [opening, setOpening] = useState(false);
  const [code, setCode] = useState(null);
  // wie der Server: Code kommt nach einer knappen halben Sekunde
  const open = () => { setOpening(true); setTimeout(() => setCode("4827"), 450); };
  if (scene === "first") return <FirstStart initial={{ name: "Lea", color: "seat-red" }} onDone={() => {}} />;
  const mode = scene === "running" ? "running" : "open";
  return (
    <Screen seat={profile.color} lit={tab === "play" || tab === "me"}>
      {tab === "play" && <PlayTab mode={mode} running={TM.runningSub(14, 1430)} opening={opening} code={code} closing={scene === "closed"} onOpen={open} onBack={() => {}} onJoin={() => {}} onLocal={() => {}} />}
      {tab === "evenings" && <EmptyTab title={TM.evenings} text={TM.noEveningSub} canOpen />}
      {tab === "group" && <EmptyTab title={TM.group} text={TM.noGroupSub} canOpen />}
      {tab === "me" && <MeTab profile={profile} onChange={setProfile} soundMode="me" onSound={() => {}} seat={null} onWipe={() => {}} />}
      <Tabs tab={tab} onTab={setTab} color={profile.color} />
    </Screen>
  );
}

// Mit Code dazu ohne Server: 4827 ist Mias Tisch, alles andere gibt es nicht
function JoinScene({ scene }) {
  const lookup = (code) => new Promise((ok) => setTimeout(() => ok(code === "4827" ? {
    id: 1, code, status: scene === "late" ? "playing" : "lobby", settings: DEFAULT_SETTINGS,
    taken: { "seat-green": "Mia", "seat-yellow": "Tom", "seat-blue": "Jonas", ...(scene === "clash" ? { "seat-red": "Mia" } : {}) },
    people: [{ name: "Mia", color: "seat-green", is_host: true }, { name: "Tom", color: "seat-yellow" }, { name: "Jonas", color: "seat-blue" }],
  } : null), 400));
  const initial = scene === "code" || scene === "offline" ? "48" : "4827";
  return (
    <JoinCode profile={{ name: "Lea", color: "seat-red" }} initialCode={initial} lookup={lookup}
      seat={scene === "other" ? { playerId: 9 } : null} seatCode={scene === "other" ? "1111" : null}
      offline={scene === "offline"} onJoin={() => {}} onDisplay={() => {}} onBackToSeat={() => {}} onBack={() => {}} />
  );
}

// Ein Handy für alle ohne Server
function LocalScene({ scene }) {
  const [rows, setRows] = useState(scene === "localAlone" ? [{ name: "Lea", color: "seat-red", noob: false }]
    : [{ name: "Lea", color: "seat-red", noob: false }, { name: "Mia", color: "seat-green", noob: false }, { name: "Jonas", color: "seat-blue", noob: true }]);
  const [rules, setRules] = useState(DEFAULT_SETTINGS);
  const [chips, setChips] = useState(null);
  const saved = scene === "localSaved" ? { snap: { handNum: 14, players: [
    { id: 0, name: "Lea", color: "seat-red", chips: 1430 }, { id: 1, name: "Mia", color: "seat-green", chips: 860 },
    { id: 2, name: "Tom", color: "seat-yellow", chips: 1930 }, { id: 3, name: "Ben", color: "seat-chalk", chips: 0, out: true }] } } : null;
  return (
    <LocalLobby rows={rows} onRows={setRows} rules={rules} onRules={setRules} ownerChips={chips} onOwnerChips={setChips}
      saved={saved} onResume={() => {}} onStart={() => {}} onHome={() => {}}
      initialSheet={scene === "localAdd" ? "add" : scene === "localPerson" ? 2 : null} />
  );
}

// Menü im Spiel über einem dunklen Filz (echte Bedienung: /?preview=v3, Knopf oben rechts)
function MenuScene({ scene }) {
  const chips = [1930, 1430, 860, 480, 300, 0];
  const people = [["Mia", "seat-green"], ["Lea", "seat-red"], ["Jonas", "seat-blue"], ["Tom", "seat-yellow"], ["Ben", "seat-chalk"], ["Nele", "seat-purple"]];
  const [game] = useState({
    handNum: 14, screen: scene === "menuTable" ? "handEnd" : "play",
    players: people.map(([name, color], i) => ({ id: i, uid: i + 1, name, color, chips: chips[i], out: chips[i] === 0, away: false, gone: false })),
  });
  const admin = scene !== "menuGuest";
  const [sound, setSound] = useState("me");
  return (
    <Screen seat="seat-red">
      <div className="mnfelt" />
      <div className="mn overlay">
        <GameMenu game={game} meId={2} isAdmin={admin} isAdminSeat={(p) => p.uid === 1 || (admin && p.uid === 2)} seated code="4827"
          settings={DEFAULT_SETTINGS} busy={false} turn={game.players[0]} clockRuns={false} soundMode={sound}
          onSound={() => setSound(sound === "me" ? "table" : sound === "table" ? "off" : "me")} onSend={() => {}} onHome={() => {}} onClose={() => {}}
          initialTab={scene === "menuHands" ? "hands" : scene === "menuStand" ? "stand" : "table"} />
      </div>
    </Screen>
  );
}

// Abend-Ende ohne Server: Lea sieht Sieger und Abrechnung
function EndScene({ scene }) {
  const ps = [["Lea", "seat-red", 1430], ["Mia", "seat-green", 1930], ["Jonas", "seat-blue", 860], ["Tom", "seat-yellow", 480], ["Ben", "seat-chalk", 300]]
    .map(([name, color, chips], i) => ({ id: i, uid: i + 1, name, color, chips, buyIn: 1000 }));
  const settings = scene === "settleNoMoney" ? { ...DEFAULT_SETTINGS, money: false, buyInEuro: 0 } : DEFAULT_SETTINGS;
  return <EveningEnd players={ps} settings={settings} isMe={(p) => p?.uid === 1} color="seat-red" onClose={() => {}}
    initialStep={scene === "winner" ? "winner" : "settle"} />;
}

// Abende wie im Prototyp: ich, Jonas, Mia, Tom, Ben, je 1.000 Chips = 10 €
const EVE = [["2026-10-22", [890, 410, 2600, 1100, 0]], ["2026-10-29", [350, 1190, 960, 0, 2500]], ["2026-11-05", [2480, 0, 1370, 650, 500]],
  ["2026-11-19", [1240, 1780, 330, 1650, 0]], ["2026-11-26", [0, 1500, 650, 2050, 800]], ["2026-12-10", [2160, 840, 700, 1300, 0]],
  ["2026-12-17", [680, 1100, 2210, 520, 490]]];
const WHO = [["Lea", "seat-red"], ["Jonas", "seat-blue"], ["Mia", "seat-green"], ["Tom", "seat-yellow"], ["Ben", "seat-chalk"]];
const previewEvenings = () => EVE.map(([date, fin], k) => {
  const e = eveningRecord({ id: `p${k}`, kind: "online", date: `${date}T20:00:00.000Z`, settings: DEFAULT_SETTINGS, isMe: (p) => p?.name === "Lea",
    players: fin.map((chips, i) => ({ id: i, name: WHO[i][0], color: WHO[i][1], chips, buyIn: 1000 })) });
  if (k < 6) e.paid = Object.fromEntries(e.transfers.map((t) => [t.key, true]));
  return e;
});
function EveningsScene({ scene }) {
  const [list, setList] = useState(previewEvenings);
  const [open, setOpen] = useState(scene === "eveningOpen" ? "p6" : null);
  const e = open && list.find((x) => x.id === open);
  if (e) return <StoredEvening evening={e} color="seat-red" onChange={() => {}} onBack={() => setOpen(null)} />;
  return (
    <Screen seat="seat-red">
      <EveningsTab evenings={list} onChange={setList} color="seat-red" onOpenEvening={setOpen} />
      <Tabs tab="evenings" onTab={() => {}} color="seat-red" />
    </Screen>
  );
}

export default function Preview() {
  const scene = new URLSearchParams(window.location.search).get("scene") ?? "parts";
  if (!SCENES.includes(scene) || scene === "parts") return <Parts />;
  if (["lobby", "alone", "guest", "nine", "rules", "invite"].includes(scene)) return <LobbyScene scene={scene} />;
  if (["code", "found", "clash", "other", "late", "offline"].includes(scene)) return <JoinScene scene={scene} />;
  if (scene.startsWith("local")) return <LocalScene scene={scene} />;
  if (scene.startsWith("menu")) return <MenuScene scene={scene} />;
  if (["winner", "settle", "settleNoMoney"].includes(scene)) return <EndScene scene={scene} />;
  if (scene === "eveningsFull" || scene === "eveningOpen") return <EveningsScene scene={scene} />;
  if (scene.startsWith("group") && scene !== "group") {
    const list = previewEvenings().slice(0, scene === "group1" ? 1 : scene === "group5" ? 5 : 7);
    return (
      <Screen seat="seat-red">
        <GroupTab evenings={list} canOpen onPlay={() => {}} onOpen={() => {}} />
        <Tabs tab="group" onTab={() => {}} color="seat-red" />
      </Screen>
    );
  }
  return <Scenes scene={scene} />;
}
