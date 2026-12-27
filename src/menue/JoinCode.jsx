import { useEffect, useState } from "react";
import { menue as T, common } from "../text/de.js";
import { Screen, Head, Box, Btn, Disc } from "./ui.jsx";
import { pressKey, pasteDigits, colorAt, seatSituation, CODE_LEN } from "./join.js";

/* Mit Code dazu (menue/konzept.md Kap. 3, Bilder 06, 07, 20): vier leere
   Karten, jede Ziffer deckt eine auf. Eigener Ziffernblock, dazu Einfügen und
   echte Tastatur. Nach der vierten Ziffer wird gesucht, erst dann: wer sitzt
   dort, was kostet es, Platz nehmen.
   lookup(code) → { status, settings, taken, people: [{ name, color, is_host }] } | null */
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"];

export default function JoinCode({
  profile, initialCode = "", seat, seatCode, lookup, onJoin, onDisplay, onBackToSeat, onBack, offline, busy, error,
}) {
  const [code, setCode] = useState(initialCode);
  const [found, setFound] = useState(null); // null = noch nichts, "searching", "none" oder der Tisch
  const [display, setDisplay] = useState(false); // „in die Tischmitte legen“ gewählt
  const [armed, setArmed] = useState(false);

  const type = (key) => { if (found && found !== "none" && found !== "searching") return; setCode((c) => pressKey(found === "none" ? "" : c, key)); };

  // echte Tastatur und Einfügen
  useEffect(() => {
    const onKey = (e) => {
      if (e.target?.tagName === "INPUT") return;
      if (/^\d$/.test(e.key)) type(e.key);
      else if (e.key === "Backspace") type("back");
    };
    const onPaste = (e) => {
      const digits = pasteDigits(e.clipboardData?.getData("text"));
      if (digits) { e.preventDefault(); setFound(null); setCode(digits); }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("paste", onPaste);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("paste", onPaste); };
  });

  // nach der vierten Ziffer suchen
  useEffect(() => {
    if (code.length !== CODE_LEN) { setFound(null); return; }
    let active = true;
    setFound("searching"); setArmed(false);
    Promise.resolve(lookup(code)).then((t) => { if (active) setFound(t ?? "none"); }).catch(() => { if (active) setFound("none"); });
    return () => { active = false; };
  }, [code]);

  const table = found && typeof found === "object" ? found : null;
  // Tisch-Anzeige: sobald der Tisch gefunden ist, verbinden
  useEffect(() => { if (table && display) onDisplay(table); }, [table, display]);

  const situation = table ? seatSituation(seat, seatCode, code) : "none";
  const mine = table ? colorAt(profile.color, table.taken) : null;
  const admin = table?.people.find((p) => p.is_host) ?? table?.people[0];
  const settings = table?.settings;
  const again = () => { setCode(""); setFound(null); setArmed(false); };
  const slots = Array.from({ length: CODE_LEN }, (_, i) => code[i] ?? "");
  const message = found === "searching" ? T.searching : found === "none" ? T.noTable : T.codeHint;

  return (
    <Screen seat={profile.color} lit offline={offline}>
      <Head title={T.joinCode} onBack={onBack} />
      <div className="mnfelt" style={{ paddingTop: 0, justifyContent: "center", alignItems: "center", gap: 20 }}>
        <div className={`mncode ${found === "none" ? "bad" : ""}`} role="img" aria-label={T.codeAria(code)}>
          {slots.map((v, i) => <span key={i} className={`mnnum ${v ? "on" : ""}`}>{v}</span>)}
        </div>
        {!table && <div className="mncodemsg" role="status" aria-live="polite">{message}</div>}
        {table && (
          <div style={{ textAlign: "center" }}>
            <div className="mnd" style={{ fontSize: 34, lineHeight: 1.05, letterSpacing: -1 }}>{admin ? T.tableOf(admin.name) : T.yourTable}</div>
            <div className="mnthere">
              {table.people.map((p) => (
                <span key={p.name}><Disc color={p.color} size={48} style={{ boxShadow: "0 3px 8px rgba(23,19,15,.4)" }} />{p.name}</span>
              ))}
            </div>
          </div>
        )}
      </div>
      <Box>
        {error && <div className="mnerror" role="alert">{error}</div>}
        {!table && (
          <>
            <div className="mnkeys">
              {KEYS.map((k) => (
                <button type="button" key={k} className="mnnum" style={k === "0" ? { gridColumn: 2 } : undefined} onClick={() => type(k)}>{k}</button>
              ))}
              <button type="button" aria-label={T.deleteKey} onClick={() => (found === "none" ? again() : type("back"))}>
                <svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6h13v14H9l-6-7zM13 10.5l5 5M18 10.5l-5 5" /></svg>
              </button>
            </div>
            {onDisplay && (
              <button type="button" className="mnlink" aria-pressed={display} onClick={() => setDisplay(!display)}>
                {display ? T.displayIntent : T.displayHere}
              </button>
            )}
          </>
        )}
        {table && !display && (
          <>
            <div className="mnjoininfo">
              {settings.money ? T.ruleLineMoney(settings.buyInEuro, settings.startChips) : T.ruleLineMoney(0)}<br />
              {T.blindsAt(settings.sb)}
              {table.status === "playing" && <><br /><span className="mnsecond">{T.runningJoin(settings.startChips)}</span></>}
              {mine.clash && situation === "none" && <><br /><span className="mnsecond">{T.colorClash(mine.clash, common.seatColor[mine.color])}</span></>}
              {situation === "other" && <><br /><span className="mnsecond">{T.otherSeat}</span></>}
              {situation === "same" && <><br /><span className="mnsecond">{T.sameTable}</span></>}
            </div>
            {situation === "none" && (
              <div className="mnbtns">
                <Btn onClick={again}>{T.otherCode}</Btn>
                <Btn primary grow lock disabled={busy} onClick={() => onJoin(code, mine.color, table)}>{T.takeSeat}</Btn>
              </div>
            )}
            {situation === "same" && <Btn primary wide onClick={onBackToSeat}>{T.backToTable}</Btn>}
            {situation === "other" && (
              <>
                <Btn primary wide onClick={onBackToSeat}>{T.backToYours}</Btn>
                <div className="mnbtns">
                  <Btn small onClick={again}>{T.otherCode}</Btn>
                  <Btn small danger={armed} lock lockKey={armed ? "armed" : ""} disabled={busy}
                    onClick={() => (armed ? onJoin(code, mine.color, table) : setArmed(true))}>
                    {armed ? T.sure : T.sitHereAnyway}
                  </Btn>
                </div>
              </>
            )}
          </>
        )}
      </Box>
    </Screen>
  );
}

