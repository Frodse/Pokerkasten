import { useEffect, useMemo, useState } from "react";
import { menue as T } from "../text/de.js";
import { euro } from "../Results.jsx";
import { Screen, Felt, Box, Head, Btn, Disc, ChipRoll, Icon, Sheet, Row } from "./ui.jsx";
import { eveningSummary, myLine, transferKey, eveningTitles, nextEveningText } from "./evening.js";
import { winnerImage, shareImage } from "./shareImage.js";
import { eveningRecord, saveEvening, setPaid, loadEvenings } from "./evenings.js";
import { loadProfile } from "./profile.js";

/* Abend-Ende (menue/konzept.md Kap. 3, Bilder 12, 13), online und lokal:
   1. Siegerbild in der Farbe der Person, ohne Euro. „Teilen“ erzeugt genau dieses Bild.
   2. Abrechnung: zuerst deine eigene Zahl, dann wer wem zahlt (zum Abhaken),
      dann der Endstand. „Koffer zu“ beendet. Die App überweist nichts.
   titles: { [Spieler-id]: Text } – Platz für einen Titel pro Person (kommt in S4). */
export default function EveningEnd({
  players, settings, isMe, color, onClose, titles = {}, eveningId, kind, initialStep = "winner",
}) {
  const summary = useMemo(() => eveningSummary(players, settings, isMe), [players, settings]);
  const [step, setStep] = useState(initialStep); // winner | settle
  const [shareMsg, setShareMsg] = useState("");
  const [next, setNext] = useState(false); // UX P5.2: Blatt „Nächster Abend“
  const [paidLocal, setPaidLocal] = useState(() => loadEvenings().find((e) => e.id === eveningId)?.paid ?? {});
  const paid = paidLocal;
  // Abend auf dem Handy speichern, genau einmal (gleicher Schlüssel nach Neuladen)
  useEffect(() => {
    if (eveningId) saveEvening(eveningRecord({ id: eveningId, kind, players, settings, isMe }));
  }, [eveningId]);
  const togglePaid = (key, done) => {
    const next = { ...paid, [key]: done };
    setPaidLocal(next);
    if (eveningId) setPaid(eveningId, key, done);
  };
  const { winner } = summary;
  const honors = useMemo(() => eveningTitles(summary.rows, settings), [summary]);
  if (!winner) return null;

  if (step === "winner") {
    const title = T.winsEvening(winner.name);
    const sub = T.fromTo(winner.buyIn, winner.final);
    const share = async () => {
      const done = await shareImage(await winnerImage({ color: winner.color, title, sub }), T.shareFile);
      if (done) setShareMsg(done === "shared" ? T.shared : T.saved);
    };
    return (
      <Screen seat={winner.color} lit>
        <Felt className="center" style={{ gap: 20 }}>
          <Disc color={winner.color} dark size={116} className="mnin" />
          <div className="mnd" style={{ fontSize: 52, lineHeight: 0.98, letterSpacing: -2, textWrap: "balance" }}>{title}</div>
          {/* UX P4.6: der Stapel wächst in 1,2 s, darunter die Titel des Abends */}
          <ChipRoll total={28} color={winner.color} height={56} track={false} className="mnwinroll growIn" />
          <div style={{ fontSize: 19, lineHeight: "26px", fontWeight: 700 }}>{sub}</div>
          {honors.length > 0 && (
            <div className="mntitles">
              {honors.map((t, i) => {
                const [label, value] = T.eveningTitle[t.key](t.value);
                return (
                  <div key={t.key} className="item" style={{ animationDelay: `${1200 + i * 160}ms` }}>
                    <Disc color={t.color} size={26} />
                    <span className="l">{label}</span>
                    <span className="n">{t.name}</span>
                    <span className="mnnum v">{value}</span>
                  </div>
                );
              })}
            </div>
          )}
        </Felt>
        <Box>
          <div className="mnbtns">
            <Btn onClick={share}><Icon d="M13 16V4M8.5 8L13 3.5 17.5 8M6 12v9h14v-9" />{shareMsg || T.share}</Btn>
            <Btn primary grow lock onClick={() => setStep("settle")}>{T.toSettle}</Btn>
          </div>
        </Box>
      </Screen>
    );
  }

  return (
    <>
      <Settlement summary={summary} color={color} paid={paid} onToggle={togglePaid} titles={titles}
        onBack={() => setStep("winner")} onClose={onClose} onNext={() => setNext(true)} />
      {next && <NextEvening summary={summary} honors={honors} settings={settings} onClose={() => setNext(false)} />}
    </>
  );
}

/* UX P5.2: Grund zum Wiederkommen. Höhepunkte des Abends und ein fertiger Text
   für die WhatsApp-Gruppe mit der Frage nach dem nächsten Abend. */
function NextEvening({ summary, honors, settings, onClose }) {
  const [copied, setCopied] = useState(false);
  const url = typeof window !== "undefined" ? window.location.origin : "";
  const text = nextEveningText(summary.rows, settings, url);
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setCopied(true); } catch (e) { /* Text steht unten zum Abschreiben */ }
  };
  const { winner } = summary;
  return (
    <div className="mn overlay">
      <Sheet title={T.nextEvening} onClose={onClose} actionLabel={T.back}>
        <div className="label" style={{ paddingTop: 4 }}>{T.highlights}</div>
        <div className="mntitles" style={{ maxWidth: "none", margin: "8px 0 14px" }}>
          <div className="item"><Disc color={winner.color} size={26} /><span className="l">{T.winnerLabel}</span>
            <span className="n">{winner.name}</span><span className="mnnum v">{winner.result > 0 ? `+${winner.result.toLocaleString("de-DE")}` : ""}</span></div>
          {honors.map((t) => {
            const [label, value] = T.eveningTitle[t.key](t.value);
            return (
              <div key={t.key} className="item"><Disc color={t.color} size={26} /><span className="l">{label}</span>
                <span className="n">{t.name}</span><span className="mnnum v">{value}</span></div>
            );
          })}
        </div>
        <div className="mnsheettext">{T.nextHint}</div>
        <div className="mnnexttext">{text}</div>
        <a className="mnrow" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer">
          <Icon d="M4 22l1.5-4.5A9 9 0 1 1 9 21zM10 10c0 3 3 6 6 6" /><span className="main">{T.whatsApp}</span>
        </a>
        <Row onClick={copy}>{copied ? T.textCopied : T.copyText}</Row>
      </Sheet>
    </div>
  );
}

/* Abrechnung (Bild 13), auch für gespeicherte Abende (Tab Abende) */
export function Settlement({ summary: full, color, paid = {}, onToggle, titles = {}, onBack, onClose, onNext, closeLabel = T.closeCase, title = T.settleTitle }) {
  // „Euro anzeigen“ aus (Ich): überall Chips statt Euro, ohne Zahlungsliste
  const summary = loadProfile()?.euro === false ? { ...full, money: false, transfers: [] } : full;
  const { winner, money, rows, transfers } = summary;
  const amount = (r) => (money ? euro(r.cents, true) : T.chipsSigned(r.result));
  const mine = myLine(summary);
  const lead = mine ? (mine.kind === "get" ? T.youGet : mine.kind === "pay" ? T.youPay : T.youEven) : T.topResult(winner.name);
  const big = mine ? (money ? euro(mine.amount) : T.chipsSigned(mine.amount)) : amount(winner);
  return (
    <Screen seat={color ?? winner.color}>
      <Head title={title} onBack={onBack} backLabel={T.back} />
      <div className="mnsettlehead">
        <div className="lead">{lead}</div>
        <div className="mnnum big">{big}</div>
        <div className="sub">{mine && T.partners(mine.partners)}</div>
      </div>
      <Box className="scroll" >
        {money && (
          <>
            <div className="label">{T.whoPays}</div>
            {transfers.length === 0 && <div className="mnsheettext">{T.allSquare}</div>}
            <div style={{ paddingBottom: 14 }}>
              {transfers.map((t) => {
                const key = t.key ?? transferKey(t);
                const done = !!paid[key];
                return (
                  <button type="button" key={key} className={`mnrow mnpay ${done ? "done" : ""}`} aria-pressed={done}
                    aria-label={T.paidAria(t.from, t.to, done)} onClick={() => onToggle?.(key, !done)}>
                    <Disc color={t.fromColor} size={30} />
                    <span className="main"><b>{t.from}</b> an <b>{t.to}</b></span>
                    <span className="mnnum amt">{euro(t.cents)}</span>
                    <span className="box">{done && <Icon d="M5 14l5 5L21 7" />}</span>
                  </button>
                );
              })}
            </div>
          </>
        )}
        <div className="label">{T.finalStand}</div>
        {rows.map((r) => (
          <div key={r.id} className="mnrow">
            <Disc color={r.color} size={30} />
            <span className="main">
              {r.name}{r.left && <span className="hint">{T.leftMark}</span>}
              {titles[r.id] && <span className="hint">{titles[r.id]}</span>}
            </span>
            <span className="val">{T.chipsN(r.final)}</span>
            <span className="mnnum" style={{ width: 92, textAlign: "right", fontSize: 18 }}>{amount(r)}</span>
          </div>
        ))}
      </Box>
      <div className="mnbox" style={{ paddingTop: 10, borderRadius: 0 }}>
        {onNext ? (
          <div className="mnbtns">
            <Btn onClick={onNext}>{T.nextEvening}</Btn>
            <Btn primary grow lock onClick={onClose}>{closeLabel}</Btn>
          </div>
        ) : <Btn primary wide lock onClick={onClose}>{closeLabel}</Btn>}
      </div>
    </Screen>
  );
}
