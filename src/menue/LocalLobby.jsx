import { useState } from "react";
import { menue as T, num } from "../text/de.js";
import { Row, Palette, Sheet } from "./ui.jsx";
import { TableLobby, RulesSheet, TwoTapRow } from "./TableLobby.jsx";
import { stepBuyIn, euroFor } from "./rules.js";
import { cleanName, NAME_MAX } from "./profile.js";
import { firstFreeColor } from "../../supabase/functions/_shared/seats.js";

/* Ein Handy für alle (menue/konzept.md Kap. 3, Bild 17): derselbe Tisch vor
   dem Start ohne Code. Du sitzt unten (Zeile 0, aus dem Profil), die anderen
   setzen sich dazu. Danach geht es in den bisherigen lokalen Spielbildschirm
   (App.jsx). Alle Daten liegen in App.jsx, hier nur die Oberfläche.

   rows: [{ name, color, noob }], Zeile 0 = du
   rules: { money, buyInEuro, startChips, sb, blindUp, beerEvery, volume } */
export default function LocalLobby({
  rows, rules, ownerChips, saved, onRows, onRules, onOwnerChips, onStart, onResume, onHome, initialSheet = null,
}) {
  const [sheet, setSheet] = useState(initialSheet); // rules | add | Zeilennummer
  const [fresh, setFresh] = useState(false); // gespeichertes Spiel beiseite, neu anfangen
  const [addName, setAddName] = useState("");
  const [addNoob, setAddNoob] = useState(false);
  const me = rows[0];
  const others = rows.slice(1);
  const chips = ownerChips ?? rules.startChips;
  const full = rows.length >= 9;
  const add = () => { setAddName(""); setAddNoob(false); setSheet("add"); };
  const ruleLine = T.ruleLine(rules.sb, rules.blindUp);

  // Gespeichertes Spiel: zuerst weiterspielen anbieten (wie bisher „Alte Session fortsetzen“)
  if (saved && !fresh) {
    const people = saved.snap.players.filter((p) => !p.gone);
    const mine = people.find((p) => p.name === me.name);
    return (
      <TableLobby color={mine?.color ?? me.color} lit title={T.onePhone} onBack={onHome}
        others={people.filter((p) => p !== mine).map((p) => ({ id: p.id, name: p.name, color: p.color, sub: num(p.chips) }))}
        middle={{ top: T.savedHand, big: String(saved.snap.handNum), sub: T.savedGame(people.filter((p) => !p.out).length) }}
        primary={{ label: T.resume, onClick: onResume }} secondary={{ label: T.startNew, onClick: () => setFresh(true) }} />
    );
  }

  const taken = (i) => Object.fromEntries(rows.filter((_, j) => j !== i).map((r) => [r.color, r.name]));
  const nameClash = (name) => rows.some((r) => r.name.toLowerCase() === cleanName(name).toLowerCase());
  const sit = () => {
    const name = cleanName(addName);
    if (!name || nameClash(name) || full) return;
    const color = firstFreeColor(rows.map((r) => r.color));
    onRows([...rows, { name, color, noob: addNoob }]);
    setSheet(null);
  };
  const editRow = (i, patch) => onRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const person = typeof sheet === "number" ? rows[sheet] : null;

  return (
    <TableLobby color={me.color} lit title={T.onePhone} onBack={onHome}
      others={others.map((r, i) => ({ id: `${i + 1}:${r.name}`, name: r.name, color: r.color, sub: num(rules.startChips), row: i + 1 }))}
      onSeat={(p) => setSheet(p.row)}
      free={full ? null : { label: T.addSeat, aria: T.addAria, onClick: add }}
      middle={{ top: T.atTableLocal, big: String(rows.length), sub: rows.length > 1 ? T.phoneMiddle : T.seatPeople }}
      buy={{ chips, euro: euroFor(rules, chips), onLess: () => onOwnerChips(stepBuyIn(chips, -1)), onMore: () => onOwnerChips(stepBuyIn(chips, 1)) }}
      ruleLine={ruleLine} onRules={() => setSheet("rules")}
      primary={rows.length >= 2 ? { label: T.startGame, onClick: onStart } : { label: T.addSeat, onClick: add }}
      secondary={rows.length >= 2 && !full ? { label: T.addSeat, onClick: add } : null}
    >
      {sheet === "rules" && <RulesSheet settings={rules} onChange={onRules} onClose={() => setSheet(null)} />}
      {sheet === "add" && (
        <Sheet title={T.whoSits} onClose={() => setSheet(null)}
          action={cleanName(addName) && !nameClash(addName) ? sit : () => setSheet(null)}
          actionLabel={cleanName(addName) && !nameClash(addName) ? T.sitDown : T.backToTableShort}>
          <form onSubmit={(e) => { e.preventDefault(); sit(); }}>
            <label htmlFor="mnAdd" style={{ fontSize: 16, fontWeight: 600 }}>{T.name}</label>
            <input id="mnAdd" className="mnfield" type="text" maxLength={NAME_MAX} autoComplete="off" enterKeyHint="done"
              value={addName} onChange={(e) => setAddName(e.target.value)} />
            {nameClash(addName) && <div className="mnsheettext">{T.nameTwice}</div>}
            <Row toggle={addNoob} onClick={() => setAddNoob(!addNoob)} hint={T.firstTimeHint} style={{ marginTop: 8 }}>{T.firstTime}</Row>
          </form>
        </Sheet>
      )}
      {person && (
        <Sheet title={person.name} onClose={() => setSheet(null)} actionLabel={T.backToTableShort}>
          <Palette value={person.color} taken={taken(sheet)} onPick={(color) => editRow(sheet, { color })} />
          <div style={{ height: 12 }} />
          <Row toggle={!!person.noob} onClick={() => editRow(sheet, { noob: !person.noob })} hint={T.firstTimeHint}>{T.firstTime}</Row>
          <TwoTapRow onConfirm={() => { onRows(rows.filter((_, j) => j !== sheet)); setSheet(null); }}>{T.removeSeat}</TwoTapRow>
        </Sheet>
      )}
    </TableLobby>
  );
}
