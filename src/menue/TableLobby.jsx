import { useEffect, useState } from "react";
import { menue as T, common } from "../text/de.js";
import { QrCode, inviteUrl } from "../ui/components.jsx";
import { Screen, Head, Box, Btn, Row, Disc, ChipStepper, Sheet, Square, Icon, colorVar } from "./ui.jsx";
import { layoutSeats, rollShown, ROLL_CHIPS, BUY_MIN, BUY_MAX, TEMPI, tempoOf, stepRule } from "./rules.js";
import { num } from "../text/de.js";

/* Tisch vor dem Start (menue/konzept.md Kap. 3, Bilder 03, 08, 17, 21).
   Dieselbe Tischansicht wie im Spiel: die anderen auf ihren Plätzen, in der
   Mitte der Code. Du sitzt unten im Kasten (Buy-in). Reine Anzeige, die
   Server-Aufrufe macht der Aufrufer (Lobby.jsx bzw. das lokale Spiel). */

const PLUS = "M10.5 4h3v6.5H20v3h-6.5V20h-3v-6.5H4v-3h6.5z";
const isSmall = () => typeof window !== "undefined" && window.innerHeight < 700;

export function TableLobby({
  color, lit, offline, error, title, onBack, backLabel = T.toHome,
  others, free, middle, buy, ruleLine, onRules, primary, secondary, onSeat, bottom, children,
}) {
  const small = isSmall();
  const { seats, freeSeat, tight, midY } = layoutSeats(others, { withFree: !!free, small });
  const d = tight ? 34 : 48;
  return (
    <Screen seat={color} lit={lit} offline={offline}>
      <Head title={title} onBack={onBack} backLabel={backLabel} />
      <div className="mntable">
        {seats.map((p) => {
          const Tag = onSeat ? "button" : "div";
          return (
            <Tag key={p.id} className="mnseat mnin" style={{ left: `${p.x}%`, top: `${p.y}%` }}
              {...(onSeat ? { type: "button", onClick: () => onSeat(p), "aria-label": p.name } : {})}>
              <Disc color={p.color} size={d} style={{ boxShadow: "0 3px 8px rgba(23,19,15,.4)" }} />
              <span className="n">{p.name}</span>
              {!tight && p.sub && <span className="s">{p.sub}</span>}
            </Tag>
          );
        })}
        {freeSeat && (
          <button type="button" className="mnseat free" style={{ left: `${freeSeat.x}%`, top: `${freeSeat.y}%` }}
            aria-label={free.aria ?? free.label} onClick={free.onClick}>
            <span className="mndisc dashed" style={{ width: d, height: d }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={PLUS} /></svg>
            </span>
            <span className="n">{free.label}</span>
          </button>
        )}
        <div className="mnmiddle" style={{ top: `${midY}%` }}>
          <div className="top">{middle.top}</div>
          <div className="mnnum big" style={{ fontSize: small ? 54 : 74 }}>{middle.big}</div>
          <div className="sub" role="status" aria-live="polite">{middle.sub}</div>
        </div>
      </div>
      <Box>
        {error && <div className="mnerror" role="alert">{error}</div>}
        {buy && (
          <ChipStepper label={T.yourBuyIn} color={color}
            valueText={<><span className="mnnum">{num(buy.chips)}</span>{T.chips}{buy.euro !== null ? T.euroPart(buy.euro) : ""}</>}
            total={ROLL_CHIPS} shown={rollShown(buy.chips)}
            onLess={buy.onLess} onMore={buy.onMore} lessLabel={T.lessBuyIn} moreLabel={T.moreBuyIn}
            lessDisabled={buy.chips <= BUY_MIN} moreDisabled={buy.chips >= BUY_MAX} />
        )}
        {ruleLine && (onRules
          ? <Row chevron onClick={onRules} style={{ marginTop: 8, borderTop: 0, minHeight: 52 }}>{ruleLine}</Row>
          : <div className="mnruleline">{ruleLine}</div>)}
        {(primary || secondary) && (
          <div className="mnbtns" style={{ marginTop: 4 }}>
            {secondary && <Btn onClick={secondary.onClick}>{secondary.label}</Btn>}
            {primary && <Btn primary grow={!!secondary} lock disabled={primary.disabled} onClick={primary.onClick}>{primary.label}</Btn>}
          </div>
        )}
        {bottom}
      </Box>
      {children}
    </Screen>
  );
}

/* Zwei Tipps mit Sperre: erst „Wirklich?“, dann ausführen (400 ms nach dem
   Umspringen, siehe LockButton). Ein Tipp woanders hebt es nicht auf, nach 4 s schon. */
export function TwoTapRow({ children, hint, onConfirm, disabled }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const timer = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(timer);
  }, [armed]);
  return (
    <Row danger lock lockKey={armed ? "armed" : ""} disabled={disabled} hint={armed ? undefined : hint}
      onClick={() => (armed ? (setArmed(false), onConfirm()) : setArmed(true))}>
      {armed ? T.sure : children}
    </Row>
  );
}

// Regeln (Bild 04): oben der Schalter „Große Momente“ (UX P1.4), dann das
// Tempo, dann die Einzelwerte mit − und +
export function RulesSheet({ settings, onChange, onClose, extra }) {
  const tempo = tempoOf(settings);
  const rows = ["euro", "sb", "blindUp", "beerEvery"];
  const loud = settings.volume === "loud";
  const value = (key) => (key === "euro" ? (settings.money ? settings.buyInEuro : 0) : settings[key]);
  return (
    <Sheet title={T.rules} onClose={onClose} actionLabel={T.backToTableShort}>
      <Row toggle={loud} hint={T.momentsHint} onClick={() => onChange({ ...settings, volume: loud ? "quiet" : "loud" })}>{T.moments}</Row>
      <div className="mntempo" style={{ marginTop: 12 }}>
        {TEMPI.map((t) => (
          <button type="button" key={t.key} aria-pressed={tempo === t.key} onClick={() => onChange({ ...settings, blindUp: t.blindUp })}>
            <span className="n">{T.tempo[t.key]}</span><span className="s">{T.tempoSub(t.blindUp)}</span>
          </button>
        ))}
      </div>
      <div style={{ marginTop: 12 }}>
        {rows.map((key) => {
          const label = key === "euro" ? T.rule.euro(settings.startChips) : T.rule[key];
          return (
            <Row key={key} style={{ minHeight: 64 }} after={(
              <>
                <Square label={T.ruleLess(label)} onClick={() => onChange(stepRule(settings, key, -1))} />
                <Square plus label={T.ruleMore(label)} onClick={() => onChange(stepRule(settings, key, 1))} />
              </>
            )}>
              {label}<br /><span className="mnnum" style={{ fontSize: 20 }}>{T.ruleValue[key](value(key))}</span>
            </Row>
          );
        })}
      </div>
      {extra}
    </Sheet>
  );
}

// Einladen (Bild 05): QR-Code, großer Code, WhatsApp, Link kopieren
export function InviteSheet({ code, onClose }) {
  const url = inviteUrl(code);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true); } catch (e) { /* Link steht im WhatsApp-Text */ }
  };
  return (
    <Sheet title={T.inviteLong} onClose={onClose} actionLabel={T.backToTableShort}>
      <div className="mninvite">
        <div className="qr"><QrCode text={url} label={common.inviteQr(code)} /></div>
        <div><div style={{ fontSize: 16, fontWeight: 600 }}>{T.tableCode}</div><div className="mnnum code">{code}</div></div>
      </div>
      <div className="mnsheettext">{T.inviteHint}</div>
      <a className="mnrow" href={`https://wa.me/?text=${encodeURIComponent(common.inviteText(url, code))}`} target="_blank" rel="noopener noreferrer">
        <Icon d="M4 22l1.5-4.5A9 9 0 1 1 9 21zM10 10c0 3 3 6 6 6" /><span className="main">{T.whatsApp}</span>
      </a>
      <Row onClick={copy}><span style={{ display: "inline-flex", alignItems: "center", gap: 12 }}>
        <Icon d="M11 15l4-4M9 11l-3 3a4 4 0 0 0 6 6l3-3M17 15l3-3a4 4 0 0 0-6-6l-3 3" />{copied ? T.linkCopied : T.copyLink}</span></Row>
    </Sheet>
  );
}

export { colorVar };
