import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "../supabaseClient";
import Lobby, { loadSeat, storeSeat, loadDisplay, storeDisplay, callLobby, LINK_CODE } from "../Lobby.jsx";
import JoinCode from "./JoinCode.jsx";
import EveningsTab, { StoredEvening, GroupTab } from "./EveningsTab.jsx";
import { loadEvenings, tableRules } from "./evenings.js";
import { menue as T, fun as FT } from "../text/de.js";
import { useSoundSetting } from "../fun/sound.js";
import { TwoTapRow } from "./TableLobby.jsx";
import { Screen, Felt, Box, Mark, Btn, Disc, Palette, Case, Tabs, Row } from "./ui.jsx";
import { loadProfile, saveProfile, homeMode, once, cleanName, NAME_MAX, wipeMyData, canVibrate } from "./profile.js";
import { SEAT_COLORS } from "../../supabase/functions/_shared/seats.js";
import { CASE_OPEN_MS, reducedMotion } from "./caseMotion.js";

// So lange steht der Tischcode im offenen Deckel, bevor der Tisch erscheint
const CODE_SHOW_MS = 700;

/* Neues Menü (menue/konzept.md), Standard (alt nur mit ?ui=1). Vier Tabs: Spielen, Abende,
   Runde, Ich. Der Tisch selbst läuft über src/Lobby.jsx (Server-Aktionen,
   Wiedereinstieg, Spiel). Mit ?ui=1 zeigt App.jsx die alte Startseite. */

// Erster Start (Bild 01): Name und Farbe, einmal
export function FirstStart({ initial, onDone }) {
  const [name, setName] = useState(initial?.name ?? "");
  const [color, setColor] = useState(initial?.color ?? SEAT_COLORS[0]);
  const [help, setHelp] = useState(!!initial?.help); // UX P5.1: Neulinge fragen
  const ok = !!cleanName(name);
  const short = typeof window !== "undefined" && window.innerHeight < 700; // 360 × 640: kleinere Scheibe
  const submit = (e) => { e.preventDefault(); if (ok) onDone({ name: cleanName(name), color, help }); };
  return (
    <Screen seat={color} lit>
      <form onSubmit={submit} style={{ display: "contents" }}>
        <Felt>
          <Mark lit />
          <div className="grow" style={short ? { gap: 10 } : undefined}>
            <Disc color={color} dark size={short ? 72 : 116} style={{ boxShadow: "0 8px 22px rgba(23,19,15,.35)" }} />
            <label htmlFor="mnName" className="mnd" style={{ fontSize: short ? 28 : 32, lineHeight: 1.05, letterSpacing: -1 }}>{T.askName}</label>
            <input id="mnName" className="mnnameinput" type="text" maxLength={NAME_MAX} autoComplete="off" enterKeyHint="done"
              value={name} onChange={(e) => setName(e.target.value)} />
          </div>
        </Felt>
        <Box>
          <div className="lead">{T.yourColorAlways}</div>
          <Palette value={color} onPick={setColor} />
          {/* UX P5.1: online fragt sonst niemand; schaltet am Tisch den Anfängermodus ein (änderbar unter Ich) */}
          <Row toggle={help} onClick={() => setHelp(!help)} hint={T.firstTimeHint} style={{ marginTop: 12 }}>{T.firstTimeMe}</Row>
          <Btn primary wide type="submit" disabled={!ok} style={{ marginTop: 14 }}>{T.letsGo}</Btn>
          <div className="foot">{T.noAccount}</div>
        </Box>
      </form>
    </Screen>
  );
}

// Spielen (Bilder 02, 18): Koffer, ein Hauptknopf, zwei Nebenknöpfe
export function PlayTab({ mode, running, opening, closing, code, error, onOpen, onBack, onJoin, onLocal }) {
  const big = mode === "running" ? T.running : T.caseOpen;
  const sub = mode === "running" ? running ?? T.checking : mode === "local" ? T.notConfigured : T.caseOpenSub;
  return (
    <>
      <Felt>
        <Mark lit />
        <div className="grow" style={{ gap: 22 }}>
          <Case open={opening} closing={closing} code={code} width={250} onClick={mode === "open" ? onOpen : mode === "running" ? onBack : undefined}
            label={mode === "running" ? T.backToTable : T.openTable} />
          <div>
            <div className="mnhero">{big}</div>
            <div className="mnsub" role="status">{error || sub}</div>
          </div>
        </div>
      </Felt>
      <Box className="tabbed">
        {mode === "running" && <Btn primary wide onClick={onBack}>{T.backToTable}</Btn>}
        {mode === "open" && <Btn primary wide lock disabled={opening} onClick={onOpen}>{T.openTable}</Btn>}
        {mode === "local" ? (
          <Btn primary wide onClick={onLocal}>{T.onePhone}</Btn>
        ) : (
          <div className="mnbtns">
            <Btn small onClick={onJoin}>{T.joinCode}</Btn>
            <Btn small onClick={onLocal}>{T.onePhone}</Btn>
          </div>
        )}
      </Box>
    </>
  );
}

// Abende und Runde ohne gespeicherten Abend (Bild 19)
export function EmptyTab({ title, text, onOpen, canOpen }) {
  return (
    <>
      <Felt>
        <h1 className="mnh1">{title}</h1>
        <div className="grow" style={{ gap: 22 }}>
          <Case width={190} />
          <div className="mnd" style={{ fontSize: 32, lineHeight: 1.05, letterSpacing: -1 }}>{T.noEvening}</div>
          <div style={{ maxWidth: 290, fontSize: 17, lineHeight: "24px", fontWeight: 600 }}>{text}</div>
        </div>
      </Felt>
      {canOpen && <Box className="tabbed"><Btn primary wide onClick={onOpen}>{T.openTable}</Btn></Box>}
    </>
  );
}

// Ich (Bild 16): Name, Farbe, Ton, Vibration, Euro, Knöpfe erklären, Daten löschen.
// Datenschutz, Impressum und Feedback erst, wenn die Texte da sind.
export function MeTab({ profile, onChange, soundMode, onSound, seat, onWipe }) {
  const [name, setName] = useState(profile.name);
  const commit = () => { const clean = cleanName(name); if (clean) onChange({ ...profile, name: clean }); else setName(profile.name); };
  const flip = (key) => onChange({ ...profile, [key]: profile[key] === false });
  return (
    <>
      <Felt className="fit" style={{ paddingBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <Disc color={profile.color} dark size={76} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <label htmlFor="mnName2" style={{ fontSize: 16, fontWeight: 600 }}>{T.yourName}</label>
            <input id="mnName2" className="mnnameinput left" type="text" maxLength={NAME_MAX} autoComplete="off" enterKeyHint="done"
              value={name} onChange={(e) => setName(e.target.value)} onBlur={commit}
              onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} />
          </div>
        </div>
      </Felt>
      <Box className="scroll tabbed">
        <div style={{ paddingBottom: 16 }}><Palette value={profile.color} onPick={(color) => onChange({ ...profile, color })} /></div>
        <Row onClick={onSound} value={FT.sound[soundMode]} aria-label={FT.soundLabel(FT.sound[soundMode])} style={{ borderTop: "1px solid var(--mn-rule)" }}>{T.sound}</Row>
        {canVibrate() && <Row toggle={profile.vib !== false} onClick={() => flip("vib")}>{T.vibration}</Row>}
        <Row toggle={profile.euro !== false} onClick={() => flip("euro")} hint={T.euroShowHint}>{T.euroShow}</Row>
        <Row toggle={!!profile.help} onClick={() => onChange({ ...profile, help: !profile.help })} hint={T.explainHint}>{T.explainButtons}</Row>
        <div style={{ height: 14 }} />
        <TwoTapRow hint={seat ? T.wipeSeatHint : T.wipeHint} onConfirm={onWipe}>{T.wipe}</TwoTapRow>
      </Box>
    </>
  );
}

/* Tisch zum Code suchen (wie bisher in Lobby.jsx): laufend oder in der Lobby,
   mit den Leuten, die dort sitzen, und ihren Farben */
const DEFAULT_SETTINGS = { money: true, buyInEuro: 10, startChips: 1000, sb: 10, beerEvery: 3, blindUp: 8, volume: "loud" };
async function findTable(code) {
  const { data, error } = await supabase.from("sessions").select("id, code, status, settings:state->settings").eq("code", code).neq("status", "over").maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const { data: seated } = await supabase.from("players").select("name, color, is_host").eq("session_id", data.id).order("seat");
  const people = seated ?? [];
  const taken = Object.fromEntries(people.filter((p) => p.color).map((p) => [p.color, p.name]));
  return { id: data.id, code: data.code, status: data.status, settings: data.settings ?? DEFAULT_SETTINGS, taken, people };
}

export default function MenuApp({ onLocal }) {
  const [profile, setProfile] = useState(loadProfile);
  // lobby: am Tisch (auch Tisch-Anzeige), join: Mit Code dazu, menu: Tabs
  const [mode, setMode] = useState(() => (loadDisplay()?.sessionId || (loadSeat() && !LINK_CODE) ? "lobby" : LINK_CODE ? "join" : "menu"));
  const [seatCode, setSeatCode] = useState(null); // Code des Tisches, an dem dieses Handy sitzt
  const [joining, setJoining] = useState(false);
  const [evenings, setEvenings] = useState(loadEvenings);
  const [openEvening, setOpenEvening] = useState(null); // gespeicherter Abend, dessen Abrechnung offen ist
  const [soundMode, cycleSound] = useSoundSetting();
  const [tab, setTab] = useState("play");
  const [seat, setSeat] = useState(loadSeat);
  const [running, setRunning] = useState(null);
  const [opening, setOpening] = useState(false);
  const [newCode, setNewCode] = useState(null); // Code des gerade erstellten Tisches, steht im Deckel
  const [closing, setClosing] = useState(false); // nach „Koffer zu“: Koffer klappt zu
  const [error, setError] = useState("");
  const alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);

  const online = !!supabase;
  const home = homeMode({ profile, seat, online });

  // Laufender Tisch: Hand und eigene Chips für den Untertitel (Bild 18)
  useEffect(() => {
    if (mode === "lobby" || !seat || !online) return;
    let active = true;
    callLobby({ action: "rejoin", ...seat }).then((res) => {
      if (!active) return;
      const game = res.session.state?.game;
      const mine = game?.players?.find((p) => p.uid === res.player.id);
      setSeatCode(res.session.code);
      setRunning(game && mine ? T.runningSub(game.handNum, mine.chips) : T.waitingSub(res.session.code));
    }).catch((e) => {
      if (!active) return;
      if (e.rejected) { storeSeat(null); setSeat(null); } else setRunning(e.message);
    });
    return () => { active = false; };
  }, [mode, seat]);

  // „Tisch aufmachen“: erstellt sofort einen Tisch, zweimal tippen nur einen
  // rules: „Mit der Runde spielen“ setzt danach die üblichen Regeln (Aktion settings)
  // Der Koffer geht dabei auf (höchstens 900 ms), die Anfrage wartet nicht darauf.
  // Ist der Code da, steht er kurz im Deckel, dann kommt der Tisch.
  const create = useMemo(() => once(async (p, rules) => {
    const start = Date.now();
    setOpening(true); setClosing(false); setNewCode(null); setError("");
    try {
      const res = await callLobby({ action: "create", name: p.name, color: p.color });
      storeSeat({ playerId: res.player.id, token: res.token });
      if (alive.current) setNewCode(res.session?.code ?? null);
      const shown = Date.now();
      if (rules) await callLobby({ action: "settings", settings: tableRules(rules), playerId: res.player.id, token: res.token }).catch(() => {});
      const lidOpen = start + (reducedMotion() ? 0 : CASE_OPEN_MS);
      const wait = Math.max(lidOpen, shown) + CODE_SHOW_MS - Date.now();
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      if (alive.current) { setSeat(loadSeat()); setMode("lobby"); }
    } catch (e) {
      if (alive.current) setError(e.message);
    }
    if (alive.current) { setOpening(false); setNewCode(null); }
  }), []);

  // Mit Code dazu: Platz nehmen (auch als Nachzügler ins laufende Spiel, Buy-in wie vom Admin vorgeschlagen)
  const join = async (code, color) => {
    if (joining) return;
    setJoining(true); setError("");
    try {
      const res = await callLobby({ action: "join", code, name: profile.name, color });
      storeSeat({ playerId: res.player.id, token: res.token });
      if (alive.current) { setSeat(loadSeat()); setMode("lobby"); }
    } catch (e) {
      if (alive.current) setError(e.message);
    }
    if (alive.current) setJoining(false);
  };
  const toDisplay = (table) => { storeDisplay({ sessionId: table.id, code: table.code }); setMode("lobby"); };

  const backToMenu = (how) => { setSeat(loadSeat()); setRunning(null); setTab("play"); setClosing(!!how?.finished); setMode("menu"); };
  const toTab = (t) => { setClosing(false); setTab(t); };

  if (!profile) {
    return <FirstStart onDone={(p) => { setProfile(saveProfile(p)); if (LINK_CODE) setMode("join"); }} />;
  }
  if (mode === "lobby") return <Lobby onLocal={onLocal} onHome={backToMenu} profile={profile} />;
  if (mode === "join") {
    return (
      <JoinCode profile={profile} initialCode={LINK_CODE ?? ""} seat={seat} seatCode={seatCode} lookup={findTable}
        onJoin={join} onDisplay={toDisplay} onBackToSeat={() => setMode("lobby")} onBack={() => { setError(""); backToMenu(); }}
        busy={joining} error={error} />
    );
  }

  const stored = openEvening && evenings.find((e) => e.id === openEvening);
  if (stored) return <StoredEvening evening={stored} color={profile.color} onChange={setEvenings} onBack={() => setOpenEvening(null)} />;

  const lit = tab === "play" || tab === "me";
  return (
    <Screen seat={profile.color} lit={lit}>
      {tab === "play" && (
        <PlayTab mode={home} running={running} opening={opening} closing={closing} code={newCode} error={error}
          onOpen={() => create(profile)} onBack={() => setMode("lobby")} onJoin={() => setMode("join")} onLocal={onLocal} />
      )}
      {tab === "evenings" && (
        <EveningsTab evenings={evenings} onChange={setEvenings} euroOn={profile.euro !== false} color={profile.color}
          canOpen={home === "open"} onOpen={() => { setTab("play"); create(profile); }} onOpenEvening={setOpenEvening} />
      )}
      {tab === "group" && (
        <GroupTab evenings={evenings} canOpen={home === "open"} onOpen={() => { setTab("play"); create(profile); }}
          onPlay={(rules) => { setTab("play"); create(profile, rules); }} />
      )}
      {tab === "me" && (
        <MeTab profile={profile} onChange={(p) => setProfile(saveProfile(p) ?? profile)} soundMode={soundMode} onSound={cycleSound}
          seat={seat} onWipe={() => { wipeMyData(); setProfile(null); setEvenings([]); setSeat(null); setSeatCode(null); setRunning(null); setTab("play"); }} />
      )}
      <Tabs tab={tab} onTab={toTab} color={profile.color} />
    </Screen>
  );
}
