import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { v2 as T, num } from "../text/de.js";
import { Button, HintLine, SeatChip } from "../ui/components.jsx";
import { rolesOf, RoleMarks } from "./Chips.jsx";
import { switchUi, UI_V2 } from "./flag.js";
import { IconPeople, IconRanking, IconGear, IconCards, IconChevronDown } from "../ui/icons.jsx";

/* Klappmenü oben rechts (docs/design.md Kap. 16): eine Blase mit Pfeil,
   darunter klappen vier kleine Kästchen auf, je nur ein Icon. Jedes öffnet
   eine Seite, die von unten hochfährt. Schließen mit dem großen
   „Zurück“-Streifen unten oder durch Wischen nach unten – kein kleines Kreuz. */

export const MENU = [
  { key: "players", Icon: IconPeople },
  { key: "ranking", Icon: IconRanking },
  { key: "settings", Icon: IconGear },
  { key: "hands", Icon: IconCards },
];

export function CornerMenu({ onPick, onOpenChange }) {
  const [open, setOpenState] = useState(false);
  const setOpen = (v) => { setOpenState(v); onOpenChange?.(v); };
  const ref = useRef(null);
  // Tipp irgendwo anders schließt das Menü
  useEffect(() => {
    if (!open) return;
    const close = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    document.addEventListener("pointerdown", close, true);
    return () => document.removeEventListener("pointerdown", close, true);
  }, [open]);
  return (
    <div ref={ref} className={`v2menu ${open ? "open" : ""}`}>
      <button type="button" className="bubble" aria-expanded={open} aria-label={open ? T.menuClose : T.menuOpen}
        onClick={() => setOpen(!open)}>
        <IconChevronDown />
      </button>
      <div className="items" aria-hidden={!open}>
        {MENU.map(({ key, Icon }, i) => (
          <button type="button" key={key} className="item" style={{ "--k": i }} tabIndex={open ? 0 : -1}
            aria-label={T.menu[key]} onClick={() => { setOpen(false); onPick(key); }}>
            <Icon />
          </button>
        ))}
      </div>
    </div>
  );
}

const CLOSE_PX = 90; // so weit oben nach unten ziehen schließt die Seite

export function Panel({ onClose, children }) {
  const sheet = useRef(null);
  const drag = useRef(null);
  const down = (e) => { drag.current = { id: e.pointerId, y: e.clientY }; e.currentTarget.setPointerCapture?.(e.pointerId); };
  const move = (e) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId || !sheet.current) return;
    sheet.current.style.transform = `translate3d(0, ${Math.max(0, e.clientY - d.y)}px, 0)`;
  };
  const up = (e) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (e.clientY - d.y > CLOSE_PX) onClose();
    else if (sheet.current) sheet.current.style.transform = "";
  };
  // außerhalb des Felds, sonst erbt die Seite dessen Wisch-Sperre und scrollt am Handy nicht
  return createPortal(
    <div className="v2panel" ref={sheet} role="dialog" aria-modal="true">
      <div className="grab" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <span />
      </div>
      <div className="body"><div className="wrap">{children}</div></div>
      <button type="button" className="backBar" onClick={onClose}>{T.back}</button>
    </div>,
    document.body,
  );
}

// Spieler am Tisch in Sitzreihenfolge, mit Marken und Stack (Vorschau und als Kopf online)
export function PlayerList({ players, dealerId, blinds, meId }) {
  return (
    <ul className="v2plist">
      {players.filter((p) => !p.gone).map((p) => (
        <li key={p.id} className={p.out || p.away || p.folded ? "off" : ""}>
          <SeatChip color={p.color} size={28} off={p.out || p.away} />
          <span className="n">{p.name}{p.uid === meId ? ` (${T.you})` : ""}</span>
          <RoleMarks roles={rolesOf(p, dealerId, blinds)} className="small" />
          <span className="c">{num(p.chips)}</span>
        </li>
      ))}
    </ul>
  );
}

// Einstellungen: was online geht (children) und der Weg zurück zum alten Design
export function SettingsPanel({ children }) {
  return (
    <>
      <div className="title">{T.settingsTitle}</div>
      <div className="stack">{children}</div>
      <Button onClick={() => switchUi(1)}>{T.oldDesign}</Button>
      <HintLine>{T.oldDesignHint}</HintLine>
    </>
  );
}

// Schalter für die Beta: auf der Startseite und im alten Spielbildschirm
export function TryV2Button() {
  return (
    <>
      <Button className={UI_V2 ? "on" : ""} aria-pressed={UI_V2} onClick={() => switchUi(UI_V2 ? 1 : 2)}>
        {UI_V2 ? T.tryNewOn : T.tryNew}
      </Button>
      <HintLine>{T.tryNewHint}</HintLine>
    </>
  );
}
