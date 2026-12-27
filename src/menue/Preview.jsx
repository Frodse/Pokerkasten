import { useState } from "react";
import { FirstStart, PlayTab, EmptyTab, MeTab } from "./MenuApp.jsx";
import { menue as TM } from "../text/de.js";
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
const SCENES = ["parts", "first", "home", "running", "evenings", "group", "me"];

function Scenes({ scene }) {
  const [profile, setProfile] = useState({ name: "Lea", color: "seat-red" });
  const [tab, setTab] = useState(scene === "evenings" || scene === "group" || scene === "me" ? scene : "play");
  const [opening, setOpening] = useState(false);
  if (scene === "first") return <FirstStart initial={{ name: "Lea", color: "seat-red" }} onDone={() => {}} />;
  const mode = scene === "running" ? "running" : "open";
  return (
    <Screen seat={profile.color} lit={tab === "play" || tab === "me"}>
      {tab === "play" && <PlayTab mode={mode} running={TM.runningSub(14, 1430)} opening={opening} onOpen={() => setOpening(true)} onBack={() => {}} onJoin={() => {}} onLocal={() => {}} />}
      {tab === "evenings" && <EmptyTab title={TM.evenings} text={TM.noEveningSub} canOpen />}
      {tab === "group" && <EmptyTab title={TM.group} text={TM.noGroupSub} canOpen />}
      {tab === "me" && <MeTab profile={profile} onChange={setProfile} />}
      <Tabs tab={tab} onTab={setTab} color={profile.color} />
    </Screen>
  );
}

export default function Preview() {
  const scene = new URLSearchParams(window.location.search).get("scene") ?? "parts";
  if (!SCENES.includes(scene) || scene === "parts") return <Parts />;
  return <Scenes scene={scene} />;
}
