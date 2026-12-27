import { useState } from "react";
import { menue as T, fun as FT, num, HANDS } from "../text/de.js";
import { SUIT_OF, SUIT_SHAPE } from "../ui/components.jsx";
import { buyInLabel } from "../buyIn.jsx";
import { Segments, Row, ChipRoll, Sheet, Square, colorVar } from "./ui.jsx";
import { stepSb } from "./rules.js";
import { blindsFor } from "../../supabase/functions/_shared/engine.js";
import { InviteSheet, TwoTapRow } from "./TableLobby.jsx";

/* Menü im Spiel (menue/konzept.md Kap. 3, Bilder 09 bis 11): ein Blatt mit
   drei Reitern Stand, Hände, Tisch. Ersetzt in V3 die alten Menü-Seiten.
   Rechte wie docs/design.md Kap. 6: Knöpfe ohne Recht fehlen ganz.
   Personen verwaltet man per Tipp auf ihre Zeile im Reiter Stand (nicht auf
   den Sitz, damit der Doppeltipp auf den Filz = Check bleibt). */

const MANAGE_SCREENS = ["play", "deal", "handEnd"]; // Pause, Umsetzen, Verlassen (Server)

// Wer darf was mit Person p? Reine Rechte-Rechnung nach design.md Kap. 6
export function rightsFor(p, { meId, isAdmin, seated, screen }) {
  const self = p.uid === meId;
  const manage = seated && (self || isAdmin);
  const inHand = MANAGE_SCREENS.includes(screen);
  return {
    pause: manage && inHand && !p.out && !p.gone,
    rebuy: manage && screen === "handEnd" && p.out && !p.gone,
    admin: isAdmin && seated && !p.gone,
    move: isAdmin && seated && inHand && !p.gone,
    remove: isAdmin && seated && inHand && !self && !p.gone,
    noob: self && seated,
  };
}

// Stand: Rollen nach Größe, längste Rolle = meiste Chips
export function standRows(players) {
  const rows = players.filter((p) => !p.gone).slice().sort((a, b) => b.chips - a.chips);
  const max = Math.max(1, ...rows.map((p) => p.chips));
  return rows.map((p) => ({ p, width: p.chips > 0 ? Math.max(4, Math.round((100 * p.chips) / max)) : 0 }));
}

const Suit = ({ color, size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={colorVar(color)} aria-hidden="true">{SUIT_SHAPE[SUIT_OF[color]]}</svg>
);

function Card({ c }) {
  const [rank, suit, red, dim] = c;
  return (
    <span className={`mncard ${dim ? "dim" : ""} ${red ? "red" : ""}`}>
      <span className="mnnum r">{rank}</span><span className="s">{suit}</span>
    </span>
  );
}

export default function GameMenu({
  game, meId, isAdmin, isAdminSeat, seated, code, settings, busy, turn, clockRuns,
  soundMode, onSound, onSend, onHome, onClose, initialTab = "stand", backLabel = null,
}) {
  const [tab, setTab] = useState(initialTab);
  const [sub, setSub] = useState(null); // invite | Spieler-id
  const { players, screen, handNum } = game;
  const ctx = { meId, isAdmin, seated, screen };
  const mine = players.find((p) => p.uid === meId);
  const loud = settings?.volume === "loud";
  const adminNames = players.filter((p) => !p.gone && isAdminSeat(p)).map((p) => p.name).join(", ");

  if (sub === "invite") return <InviteSheet code={code} onClose={() => setSub(null)} />;
  if (sub === "rules") {
    return <LiveRules settings={settings} handNum={handNum} screen={screen} canEdit={isAdmin && seated} busy={busy}
      onSend={onSend} onClose={() => setSub(null)} />;
  }
  const person = sub !== null ? players.find((p) => p.id === sub) : null;
  if (person) {
    const r = rightsFor(person, ctx);
    const visible = players.filter((p) => !p.gone);
    const vi = visible.indexOf(person);
    const target = person.uid === meId ? {} : { targetId: person.uid };
    return (
      <Sheet title={person.name} onClose={() => setSub(null)} actionLabel={backLabel ?? T.backToTableShort}>
        {r.pause && <Row toggle={!!person.away} disabled={busy} onClick={() => onSend({ action: "pause", targetId: person.uid })}>{T.personPause}</Row>}
        {r.rebuy && <Row lock disabled={busy} onClick={() => onSend({ action: "rebuy", ...target })}>{T.rebuy(buyInLabel(settings, null))}</Row>}
        {person.out && !r.rebuy && (person.uid === meId || isAdmin) && <Row hint={T.rebuyHint}>{T.rebuy(buyInLabel(settings, null))}</Row>}
        {r.noob && <Row toggle={!!person.noob} disabled={busy} onClick={() => onSend({ action: "toggleNoob" })}>{T.explainButtons}</Row>}
        {r.admin && <Row toggle={isAdminSeat(person)} hint={T.makeAdminHint} disabled={busy} onClick={() => onSend({ action: "toggleAdmin", targetId: person.uid })}>{T.makeAdmin}</Row>}
        {r.move && vi > 0 && <Row disabled={busy} onClick={() => onSend({ action: "move", targetId: person.uid, dir: -1 })}>{T.moveUp}</Row>}
        {r.move && vi < visible.length - 1 && <Row disabled={busy} onClick={() => onSend({ action: "move", targetId: person.uid, dir: 1 })}>{T.moveDown}</Row>}
        {r.remove && <TwoTapRow disabled={busy} onConfirm={() => { onSend({ action: "leave", targetId: person.uid }); setSub(null); }}>{T.removeSeat}</TwoTapRow>}
      </Sheet>
    );
  }

  return (
    <Sheet title={T.handTitle(handNum)} onClose={onClose} actionLabel={backLabel ?? T.backToTableShort}>
      <Segments value={tab} onChange={setTab} items={["stand", "hands", "table"].map((key) => ({ key, label: T.seg[key] }))} />

      {tab === "stand" && (
        <div className="mnstand">
          {standRows(players).map(({ p, width }) => {
            const tap = seated && Object.values(rightsFor(p, ctx)).some(Boolean);
            const Tag = tap ? "button" : "div";
            return (
              <Tag key={p.id} className={`item ${p.out || p.away ? "off" : ""}`} {...(tap ? { type: "button", onClick: () => setSub(p.id) } : {})}>
                <span className="line">
                  <Suit color={p.color} />
                  <span className="n">{p.name}{p.uid === meId ? T.youMark : ""}</span>
                  {(p.out || p.away) && <span className="tag">{p.out ? T.outMark : T.pauseMark}</span>}
                  <span className="mnnum c">{num(p.chips)}</span>
                </span>
                {width > 0 && (
                  <span className="roll" style={{ width: `${width}%` }}>
                    <ChipRoll total={Math.max(1, Math.round(width / 3))} color={p.color} height={30} track={false} />
                  </span>
                )}
              </Tag>
            );
          })}
          {adminNames && <div className="mnsheettext">{T.admins(adminNames)}. {seated ? T.standHint : ""}</div>}
        </div>
      )}

      {tab === "hands" && (
        <div style={{ paddingTop: 10 }}>
          {HANDS.map((h) => (
            <Row key={h.n} style={{ minHeight: 48 }} after={<span className="mncards">{h.c.map((c, j) => <Card key={j} c={c} />)}</span>}>{h.n}</Row>
          ))}
        </div>
      )}

      {tab === "table" && (
        <div style={{ paddingTop: 10 }}>
          {seated && <Row onClick={() => setSub("invite")} after={<span className="mnnum" style={{ fontSize: 20 }}>{code}</span>}>{T.inviteRow}</Row>}
          {settings && <Row chevron onClick={() => setSub("rules")} hint={T.rulesNow(blindsFor(handNum, settings).s, blindsFor(handNum, settings).b)}>{T.rulesRow}</Row>}
          {isAdmin && seated && <Row lock disabled={busy} onClick={() => onSend({ action: "undo" })}>{T.undo}</Row>}
          {isAdmin && seated && screen === "play" && turn && (
            <Row disabled={busy} onClick={() => onSend({ action: "clock", ...(clockRuns ? { stop: true } : {}) })}>
              {clockRuns ? T.clockStop : T.clockStart(turn.uid === meId ? "dich" : turn.name)}
            </Row>
          )}
          {isAdmin && seated
            ? <Row toggle={loud} hint={T.momentsHint} disabled={busy} onClick={() => onSend({ action: "volume", volume: loud ? "quiet" : "loud" })}>{T.moments}</Row>
            : <Row toggle={loud} hint={T.momentsAdminHint}>{T.moments}</Row>}
          <Row onClick={onSound} value={FT.sound[soundMode]} aria-label={FT.soundLabel(FT.sound[soundMode])}>{T.sound}</Row>
          {mine && rightsFor(mine, ctx).pause && (
            <Row toggle={!!mine.away} disabled={busy} onClick={() => onSend({ action: "pause" })}>{T.pauseMe}</Row>
          )}
          <Row onClick={onHome} hint={T.homeSeatHint}>{T.homeSeat}</Row>
          {isAdmin && seated && (screen === "handEnd"
            ? <TwoTapRow disabled={busy} onConfirm={() => onSend({ action: "endEvening" })}>{T.endEvening}</TwoTapRow>
            : <Row hint={T.endAfterHand} className="muted">{T.endEvening}</Row>)}
          {seated && MANAGE_SCREENS.includes(screen) && (
            <TwoTapRow hint={T.leaveGameHint} disabled={busy} onConfirm={() => { onSend({ action: "leave" }); onClose(); }}>{T.leaveGame}</TwoTapRow>
          )}
        </div>
      )}
    </Sheet>
  );
}

/* UX P5.3: Regeln im Spiel nachlesen; ein Admin ändert sie am Hand-Ende
   (Server-Aktion rules, gilt ab der nächsten Hand, B1b). Jeder Tipp geht
   sofort an den Server, wie der Schalter „Große Momente“. */
function LiveRules({ settings, handNum, screen, canEdit, busy, onSend, onClose }) {
  const now = blindsFor(handNum, settings);
  const nextS = blindsFor(handNum + 1, settings).s;
  const edit = canEdit && screen === "handEnd";
  const step = (patch) => onSend({ action: "rules", ...patch });
  const rows = [
    { key: "nextSb", value: `${num(nextS)}/${num(nextS * 2)}`, less: () => step({ nextSb: stepSb(nextS, -1) }), more: () => step({ nextSb: stepSb(nextS, 1) }), min: nextS <= 1 },
    { key: "blindUp", value: settings.blindUp ? `alle ${settings.blindUp} Hände` : "nie", less: () => step({ blindUp: settings.blindUp - 1 }), more: () => step({ blindUp: settings.blindUp + 1 }), min: settings.blindUp <= 0 },
    { key: "beerEvery", value: settings.beerEvery ? `alle ${settings.beerEvery} Hände` : "aus", less: () => step({ beerEvery: settings.beerEvery - 1 }), more: () => step({ beerEvery: settings.beerEvery + 1 }), min: settings.beerEvery <= 0 },
  ];
  return (
    <Sheet title={T.rulesRow} onClose={onClose} actionLabel={T.back}>
      <div className="mnsheettext">{T.rulesNow(now.s, now.b)}</div>
      {rows.map((r) => (
        <Row key={r.key} style={{ minHeight: 64 }} after={edit && (
          <>
            <Square label={T.ruleLess(T.liveRule[r.key])} disabled={busy || r.min} onClick={r.less} />
            <Square plus label={T.ruleMore(T.liveRule[r.key])} disabled={busy} onClick={r.more} />
          </>
        )}>
          {T.liveRule[r.key]}<br /><span className="mnnum" style={{ fontSize: 20 }}>{r.value}</span>
        </Row>
      ))}
      <Row>{T.liveRule.money}<br /><span className="mnnum" style={{ fontSize: 20 }}>{T.liveMoney(settings.money ? settings.buyInEuro : 0, settings.startChips)}</span></Row>
      <div className="mnsheettext">{edit ? T.liveRulesAdmin : canEdit ? T.liveRulesWait : T.liveRulesGuest}</div>
    </Sheet>
  );
}
