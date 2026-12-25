import { v2 as T } from "../text/de.js";
import { LADDER } from "./chipMath.js";

/* Comic-Chips aus Nano Banana (public/chips/, aufbereitet mit
   tools/prepare-chips.py). Bild chip-i/edge-i gehört zur Stufe i in LADDER.
   Die Zahl auf dem Chip setzt der Code, damit sie zum Blind passt. */

const SHOW_MAX = 8; // so viele Chips hoch wird ein Stapel höchstens gezeichnet

// Stufe eines Chipwerts; der Rest-Chip (kleiner als der Small Blind) nimmt Stufe 0
export const levelOf = (value, sb) => Math.max(0, LADDER.indexOf(value / Math.max(1, sb)));

// Ein Chip von oben, mit Zahl
export function ChipFace({ value, level, rest, className = "" }) {
  const label = T.chipValue(value);
  return (
    <span className={`v2chip ${rest ? "rest" : ""} ${className}`}>
      <img src={`/chips/chip-${level}.webp`} alt="" draggable="false" />
      <span className={`v ${label.length >= 4 ? "long" : ""}`}>{label}</span>
    </span>
  );
}

// Ein Stapel: Kanten übereinander, oben der Chip von oben
export function ChipColumn({ value, level, count, rest }) {
  const shown = Math.min(count, SHOW_MAX);
  return (
    <span className={`v2stack ${rest ? "rest" : ""}`} style={{ "--n": shown }}>
      {Array.from({ length: shown - 1 }, (_, i) => (
        <img key={i} className="edge" src={`/chips/edge-${level}.webp`} alt="" draggable="false" style={{ "--i": i }} />
      ))}
      <ChipFace value={value} level={level} rest={rest} className="top" />
      {count > SHOW_MAX && <span className="more">{T.chipsMore(count)}</span>}
    </span>
  );
}

/* Marken Dealer, Small Blind, Big Blind (Bilder button-*.webp). Ganz klein,
   man erkennt sie an der Farbe wie den Dealer-Button am Tisch.
   Heads-up ist der Dealer zugleich Small Blind, dann liegen beide. */
export function rolesOf(p, dealerId, blinds) {
  if (!p) return [];
  return [p.id === dealerId && "dealer", p.id === blinds?.sb && "sb", p.id === blinds?.bb && "bb"].filter(Boolean);
}

export function RoleMarks({ roles, className = "" }) {
  if (!roles.length) return null;
  return (
    <span className={`v2roles ${className}`} role="img" aria-label={roles.map((r) => T.role[r]).join(", ")}>
      {roles.map((r) => <img key={r} src={`/chips/button-${r}.webp`} alt="" draggable="false" />)}
    </span>
  );
}
