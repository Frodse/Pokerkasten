import { v2 as T } from "../text/de.js";
import { rolesOf, RoleMarks } from "./Chips.jsx";

/* Spieler rechts am Rand (Kap. 16): rund wie Profilbilder, Sitzfarbe mit den
   ersten zwei Buchstaben. Wer dran ist, hat einen hellen Ring; wer gefoldet
   hat, ist blass. Die Sprechblase zeigt den letzten Zug dieser Runde ohne
   Zahl (die steht groß in der Mitte). `last` kommt aus dem Rechenkern. */

const moveOf = (p) => (p.folded ? "fold" : p.last ? (p.last.allIn || p.allIn ? "allIn" : p.last.kind) : null);

export default function SeatRail({ players, cur, dealerId, blinds, meId, hidden }) {
  const seats = players.filter((p) => !p.gone && !p.out);
  return (
    <ol className={`v2rail ${hidden ? "hidden" : ""}`} style={{ "--rows": Math.max(5, seats.length) }}>
      {seats.map((p) => {
        const move = moveOf(p);
        const turn = players[cur]?.id === p.id;
        return (
          <li key={p.id} className={`${turn ? "turn" : ""} ${p.folded || p.away ? "off" : ""} ${p.uid === meId ? "me" : ""}`}
            aria-label={T.seatLabel(p.name, move && T.move[move], turn)}>
            {move && <span className={`bubble ${move}`} aria-hidden="true">{T.move[move]}</span>}
            <span className="avatar" style={{ "--seat": p.color ? `var(--${p.color})` : "var(--c-chalk-2)" }} aria-hidden="true">
              {T.initials(p.name)}
            </span>
            <RoleMarks roles={rolesOf(p, dealerId, blinds)} className="onAvatar" />
          </li>
        );
      })}
    </ol>
  );
}
