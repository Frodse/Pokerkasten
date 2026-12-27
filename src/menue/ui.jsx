import { SUIT_OF, SUIT_SHAPE } from "../ui/components.jsx";
import { SEAT_COLORS } from "../../supabase/functions/_shared/seats.js";
import { stripeOf } from "../v3/betMath.js";
import LockButton from "../ui/LockButton.jsx";
import { Cap } from "../ui/brand.jsx";
import { menue as T, common } from "../text/de.js";
import { useEffect, useRef, useState } from "react";
import {
  STAGE, CASE_FRAMES, caseSrc, OPEN_SEQ, OPEN_FROM_LYING_SEQ, CLOSE_SEQ, LID_QUAD, LID_BOX, quadMatrix, reducedMotion, preloadCase,
} from "./caseMotion.js";

/* Bausteine des neuen Menüs (menue/konzept.md Kap. 1 bis 3). Jeder Bildschirm:
   oben der Filz (was ist), unten der dunkle Kasten (was du tun kannst).
   Styles in src/styles/menue.css. */

export const colorVar = (color) => `var(--${color || "seat-chalk"})`;

/* Bildschirm mit Filz. `lit`: hell in der Sitzfarbe, wenn die App auf dich wartet. */
export function Screen({ seat, lit, offline, className = "", children }) {
  return (
    <div className={`mn ${lit ? "lit" : ""} ${className}`} style={{ "--seat": colorVar(seat), "--stripe": stripeOf(seat) }}>
      <div className="mnbg" />
      <div className="mnlight" />
      <div className="mngrain" />
      {offline && <div className="mnoffline" role="status">{T.offline}</div>}
      {children}
    </div>
  );
}

// Oberer Teil auf dem Filz
export const Felt = ({ className = "", style, children }) => <div className={`mnfelt ${className}`} style={style}>{children}</div>;

// Unterer dunkler Kasten
export const Box = ({ className = "", style, children }) => <div className={`mnbox ${className}`} style={style}>{children}</div>;

export const Mark = ({ lit }) => (
  <div className="mnmark"><Cap mono={lit} /><span>{common.appName}</span></div>
);

// Kopfzeile mit Pfeil zurück
export function Head({ title, onBack, backLabel = T.back, right }) {
  return (
    <div className="mnhead">
      {onBack && (
        <button type="button" className="back" aria-label={backLabel} onClick={onBack}><Icon d="M16 5l-8 8 8 8" /></button>
      )}
      <span className="t">{title}</span>
      {right && <span className="right">{right}</span>}
    </div>
  );
}

/* Knopf. primary: der eine helle Hauptknopf pro Bildschirm. lock: Sperre gegen
   Doppeltipp (400 ms nach dem Erscheinen und nach jedem Wechsel von lockKey). */
export function Btn({ primary, small, wide, danger, grow, lock, lockKey, className = "", ...rest }) {
  const cls = `mnb ${primary ? "p" : ""} ${small ? "small" : ""} ${wide ? "wide" : ""} ${danger ? "danger" : ""} ${grow ? "grow" : ""} ${className}`;
  return lock ? <LockButton className={cls} lockKey={lockKey} {...rest} /> : <button type="button" className={cls} {...rest} />;
}

// Quadratknopf − oder +
export const Square = ({ plus, label, ...rest }) => (
  <button type="button" className="mnsq" aria-label={label} {...rest}>
    <Icon d={plus ? "M6 13h14M13 6v14" : "M6 13h14"} />
  </button>
);

/* Zeile, mindestens 56 px. Mit onClick ein Knopf, mit `chevron` ein Pfeil rechts,
   mit `toggle` (true/false) ein Schalter. */
export function Row({ children, hint, value, after, onClick, danger, chevron, toggle, lock, lockKey, className = "", style, ...rest }) {
  const isSwitch = toggle !== undefined;
  const inner = (
    <>
      <span className="main">{children}{hint && <span className="hint">{hint}</span>}</span>
      {value !== undefined && <span className="val">{value}</span>}
      {isSwitch && <span className={`mnswitch ${toggle ? "on" : ""}`} aria-hidden="true"><span /></span>}
      {chevron && <Icon d="M10 7l6 6-6 6" size={22} />}
      {after}
    </>
  );
  const cls = `mnrow ${danger ? "danger" : ""} ${className}`;
  if (!onClick) return <div className={cls} style={style} {...rest}>{inner}</div>;
  const props = { className: cls, style, onClick, ...(isSwitch ? { role: "switch", "aria-checked": !!toggle } : {}), ...rest };
  return lock ? <LockButton lockKey={lockKey} {...props}>{inner}</LockButton> : <button type="button" {...props}>{inner}</button>;
}

// Sitzfarbe als Scheibe mit Kartenzeichen (dark: dunkle Scheibe, Zeichen in Farbe)
export function Disc({ color, size = 48, dark, className = "", style }) {
  const suit = SUIT_SHAPE[SUIT_OF[color]];
  const icon = Math.round(size * (dark ? 0.7 : 0.5));
  return (
    <span className={`mndisc ${className}`} aria-hidden="true"
      style={{ width: size, height: size, background: dark ? "var(--mn-night)" : colorVar(color), ...style }}>
      <svg width={icon} height={icon} viewBox="0 0 24 24" fill={dark ? colorVar(color) : "#17130F"}>{suit}</svg>
    </span>
  );
}

// Farbauswahl: neun Scheiben, vergebene ausgegraut (taken: { color: name })
export function Palette({ value, onPick, taken = {} }) {
  return (
    <div className="mnpalette">
      {SEAT_COLORS.map((c) => (
        <button type="button" key={c} aria-pressed={c === value} disabled={!!taken[c] && c !== value}
          aria-label={taken[c] && c !== value ? T.colorTaken(common.seatColor[c], taken[c]) : common.seatColor[c]}
          style={{ background: colorVar(c) }} onClick={() => onPick(c)}>
          <svg width="26" height="26" viewBox="0 0 24 24" fill="#17130F" aria-hidden="true">{SUIT_SHAPE[SUIT_OF[c]]}</svg>
        </button>
      ))}
    </div>
  );
}

// Versatz der Streifen, damit die Chips nicht gleich aussehen
const offset = (i) => (i * 23 + i * i * 7) % 52;

/* Chiprolle: `total` Chips von der Seite, davon `shown` sichtbar (Rest blass).
   Stapel statt Balken (Konzept Kap. 1, Regel 3). */
export function ChipRoll({ total = 20, shown = total, color, height = 52, className = "", track = true }) {
  return (
    <div className={`mnroll ${className}`} aria-hidden="true" style={{ height, background: track ? undefined : "transparent" }}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className="v3edge" style={{ "--c": colorVar(color), "--st": stripeOf(color), "--o": `${offset(i)}px`, opacity: i < shown ? 1 : 0.12 }} />
      ))}
    </div>
  );
}

// Chiprolle mit − und + (Buy-in)
export function ChipStepper({ label, valueText, total, shown, color, onLess, onMore, lessLabel, moreLabel, lessDisabled, moreDisabled }) {
  return (
    <>
      <div className="mnrollhead"><span>{label}</span><span>{valueText}</span></div>
      <div className="mnrollrow">
        <Square label={lessLabel} onClick={onLess} disabled={lessDisabled} />
        <ChipRoll total={total} shown={shown} color={color} />
        <Square plus label={moreLabel} onClick={onMore} disabled={moreDisabled} />
      </div>
    </>
  );
}

// Reiter im Blatt (Stand, Hände, Tisch)
export function Segments({ items, value, onChange }) {
  return (
    <div className="mnseg">
      {items.map(({ key, label }) => (
        <button type="button" key={key} aria-pressed={key === value} onClick={() => onChange(key)}>{label}</button>
      ))}
    </div>
  );
}

/* Blatt, fährt von unten hoch. Geschlossen wird mit dem großen Knopf unten
   (oder Tipp daneben), kein kleines Kreuz. */
export function Sheet({ title, onClose, action, actionLabel = T.done, children }) {
  return (
    <>
      <button type="button" className="mnshade" aria-label={T.close} tabIndex={-1} onClick={onClose} />
      <div className="mnsheet" role="dialog" aria-modal="true" aria-label={title}>
        <div className="t">{title}</div>
        <div className="body">{children}</div>
        <Btn primary wide lock onClick={action ?? onClose}>{actionLabel}</Btn>
      </div>
    </>
  );
}

// Strichzeichnung 26 × 26 wie im Prototyp
export const Icon = ({ d, size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 26 26" fill="none" stroke="currentColor" strokeWidth="2.3"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);

/* ── Koffer (Startbild). Bilder aus public/case/, Ablauf in caseMotion.js.
   open: Deckel auf (Ablauf beim Wechsel), closing: beim Erscheinen zuklappen
   (Abend-Ende), code: Tischcode im leeren Deckel. „Weniger Bewegung“: nur zu oder offen. ── */
const LID_MATRIX = quadMatrix(LID_BOX.w, LID_BOX.h, LID_QUAD);

function CaseArt({ open, closing, code }) {
  const reduced = reducedMotion();
  const [shot, setShot] = useState(() => ({ frame: open || (closing && !reduced) ? "offen" : closing ? "zu" : "steht", motion: "", n: 0 }));
  useEffect(() => { preloadCase(); }, []);
  /* Ziel aus `open` und dem Bild, das gerade steht: offen, sonst liegt er zu
     (nach dem Zuklappen) oder steht. Läuft gleich, egal wie oft React den Effekt startet. */
  useEffect(() => {
    const now = shot.frame;
    const seq = open ? (now === "offen" ? null : now === "steht" ? OPEN_SEQ : OPEN_FROM_LYING_SEQ)
      : (now === "steht" || now === "zu" ? null : CLOSE_SEQ);
    if (!seq) return;
    if (reduced) { const [, frame] = seq[seq.length - 1]; setShot((s) => ({ frame, motion: "", n: s.n })); return; }
    const timers = seq.map(([at, frame, motion]) => setTimeout(() => setShot((s) => ({ frame, motion, n: s.n + 1 })), at));
    return () => timers.forEach(clearTimeout);
  }, [open]);
  const { frame, motion, n } = shot;
  return (
    <span className="stage" style={{ width: STAGE.w, height: STAGE.h }}>
      <span key={`s${n}`} className={`shadow ${frame === "steht" ? "up" : ""} ${motion}`} />
      <span key={`b${n}`} className={`body ${motion}`}>
        {CASE_FRAMES.map((f) => (
          <img key={f} src={caseSrc(f)} alt="" draggable="false" className={f === frame ? "on" : ""} />
        ))}
        <span className={`lid ${frame === "offen" && code ? "on" : ""}`}
          style={{ width: LID_BOX.w, height: LID_BOX.h, transform: LID_MATRIX }}>{code}</span>
      </span>
      {motion === "land" && <span key={`d${n}`} className="dust"><i /><i /><i /><i /></span>}
      {motion === "pop" && <span key={`p${n}`} className="sparks"><i /><i /></span>}
    </span>
  );
}

export function Case({ open, closing, code, onClick, width = 280, label = T.openCase }) {
  const k = width / STAGE.w;
  const style = { width, height: Math.round(STAGE.h * k), "--k": k };
  const art = <CaseArt open={!!open} closing={!!closing} code={code} />;
  if (!onClick) return <div className="mncase" style={style}>{art}</div>;
  return <button type="button" className="mncase" style={style} aria-label={label} onClick={onClick}>{art}</button>;
}

/* ── Tabs unten: Spielen, Abende, Runde, Ich ── */
const TAB_ICONS = {
  play: "M3 9h20v12H3zM9 9V5h8v4M3 14h20M9 13v3M17 13v3",
  evenings: "M4 21h5v-5H4zM10.5 21h5V9h-5zM17 21h5V5h-5z",
  group: "M9 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 22c0-4 3-7 7-7s7 3 7 7M18 12a3.3 3.3 0 1 0-1-6.4M19 15.5c3 .5 5 3 5 6.5",
};
export const TABS = ["play", "evenings", "group", "me"];

export function Tabs({ tab, onTab, color }) {
  return (
    <nav className="mntabs" aria-label={T.mainMenu}>
      {TABS.map((k) => (
        <button type="button" key={k} aria-current={tab === k ? "page" : undefined} onClick={() => onTab(k)}>
          {k === "me" ? <Disc color={color} size={26} /> : <Icon d={TAB_ICONS[k]} />}
          {T.tabs[k]}
        </button>
      ))}
    </nav>
  );
}
