import { useState } from "react";
import { menue as T, num } from "../text/de.js";
import { parseAmount } from "../buyIn.jsx";
import { Screen, Head, Felt, Box, Btn } from "./ui.jsx";
import { TableLobby, RulesSheet, InviteSheet, TwoTapRow } from "./TableLobby.jsx";
import { buyInChips, buyInFor, stepBuyIn, euroFor, withMoneyDefaults } from "./rules.js";
import { loadProfile } from "./profile.js";

/* Online-Tisch vor dem Start im neuen Menü (Bilder 03, 04, 05, 08, 21).
   Alle Server-Aufrufe kommen aus Lobby.jsx (settings, setBuyIn, leave, start).
   Rechte geben und vom Tisch nehmen hat der Server vor dem Start nicht, diese
   Knöpfe fehlen (docs/menue-abgleich.md, Server-Lücken). */
export default function OnlineLobby({
  code, players, meId, amAdmin, settings, onSettings, myBuyIn, onBuyIn, onStart, busy, error, offline, onHome, onLeave, initialSheet = null,
}) {
  const [sheet, setSheet] = useState(initialSheet); // rules | invite
  const me = players.find((p) => p.id === meId);
  const others = players.filter((p) => p.id !== meId);
  const admin = players.find((p) => p.is_host && p.id !== meId);
  const color = me?.color ?? "seat-chalk";
  const myChips = myBuyIn !== null ? buyInChips(settings, parseAmount(myBuyIn) ?? null) : buyInChips(settings, me?.buy_in);
  const chips = Number.isFinite(myChips) && myChips > 0 ? myChips : settings.startChips;
  const step = (dir) => onBuyIn(String(buyInFor(settings, stepBuyIn(chips, dir))));
  const ruleLine = T.ruleLine(settings.sb, settings.blindUp);
  const seats = others.map((p) => ({
    id: p.id, name: p.name, color: p.color,
    sub: !amAdmin && p.is_host ? T.opensIt : num(buyInChips(settings, p.buy_in)),
  }));
  const invite = () => setSheet("invite");

  return (
    <TableLobby
      color={color} lit={amAdmin} offline={offline} error={error}
      title={amAdmin || !admin ? T.yourTable : T.tableOf(admin.name)} onBack={onHome}
      others={seats}
      free={amAdmin ? { label: T.invite, aria: T.inviteLong, onClick: invite } : null}
      middle={{
        top: T.tableCode, big: code,
        sub: !amAdmin && admin ? T.startsSoon(admin.name) : others.length ? T.atTable(players.length) : T.alone,
      }}
      buy={{ chips, euro: loadProfile()?.euro === false ? null : euroFor(settings, chips), onLess: () => step(-1), onMore: () => step(1) }}
      ruleLine={ruleLine} onRules={amAdmin ? () => setSheet("rules") : undefined}
      primary={amAdmin && (others.length
        ? { label: T.startGame, onClick: onStart, disabled: busy }
        : { label: T.inviteLong, onClick: invite })}
      secondary={amAdmin && others.length ? { label: T.invite, onClick: invite } : null}
      bottom={!amAdmin && <TwoTapRow hint={T.leaveHint} disabled={busy} onConfirm={onLeave}>{T.leaveTable}</TwoTapRow>}
    >
      {sheet === "rules" && (
        <RulesSheet settings={settings} onChange={(s) => onSettings(withMoneyDefaults(s))} onClose={() => setSheet(null)}
          extra={<div style={{ marginTop: 8 }}><TwoTapRow hint={T.leaveHint} disabled={busy} onConfirm={onLeave}>{T.leaveTable}</TwoTapRow></div>} />
      )}
      {sheet === "invite" && <InviteSheet code={code} onClose={() => setSheet(null)} />}
    </TableLobby>
  );
}

// Verbinden nach dem Neuladen (Wiedereinstieg) im Stil des neuen Menüs
export function MenuLoading({ color, error, onRetry, onHome }) {
  return (
    <Screen seat={color}>
      <Head title={T.yourTable} onBack={onHome} backLabel={T.toHome} />
      <Felt className="center"><div className="mnhero" role="status">{error ? T.connectFailed : T.connecting}</div>
        {error && <div className="mnsub">{error}</div>}</Felt>
      <Box>
        {error && <Btn primary wide onClick={onRetry}>{T.retry}</Btn>}
        <div className="mnbtns"><Btn small onClick={onHome}>{T.toHome}</Btn></div>
      </Box>
    </Screen>
  );
}
