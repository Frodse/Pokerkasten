import { useState } from "react";
import { menue as T } from "../text/de.js";
import { euro } from "../Results.jsx";
import { Felt, Box, Disc, colorVar } from "./ui.jsx";
import { EmptyTab } from "./MenuApp.jsx";
import { Settlement } from "./EveningEnd.jsx";
import { eveningsOverview, myValue, winnerOf, summaryFromRecord, setPaid } from "./evenings.js";
import { stripeOf } from "../v3/betMath.js";

/* Tab Abende (menue/konzept.md Kap. 3 und 5, Bilder 14, 19). Jeder Stapel ist
   dein Endstand an einem Abend, die Linie dein Buy-in (mit Rebuys: im
   Verhältnis zum gesamten Buy-in). Darunter offene Zahlungen, dann alle Abende.
   „Euro anzeigen“ aus (Ich): überall Chips statt Euro. */

const CHART_H = 150;
const CHIP_PX = 9;
const dateShort = (iso) => new Date(iso).toLocaleDateString("de-DE", { day: "numeric", month: "numeric" }).replace(/\.?$/, ".");
const dateLong = (iso) => new Date(iso).toLocaleDateString("de-DE", { day: "numeric", month: "short" });
const signed = (v) => ("cents" in v ? euro(v.cents, true) : T.chipsSigned(v.chips));

export default function EveningsTab({ evenings, onChange, euroOn = true, color, canOpen, onOpen, onOpenEvening, extra }) {
  const [sel, setSel] = useState(null);
  if (!evenings.length) return <EmptyTab title={T.evenings} text={T.noEveningSub} canOpen={canOpen} onOpen={onOpen} />;
  const o = eveningsOverview(evenings, { euro: euroOn });
  const maxRatio = Math.max(1.25, ...o.stacks.map((s) => s.ratio));
  const buyY = CHART_H / maxRatio;
  const picked = sel && evenings.find((e) => e.id === sel);
  const head = picked
    ? { t: dateLong(picked.date), v: signed(myValue(picked, euroOn)) }
    : { t: T.allTogether, v: o.useEuro ? euro(o.total, true) : T.chipsSigned(o.total) };
  const money = (cents) => euro(cents);
  return (
    <>
      <Felt className="fit" style={{ paddingBottom: 18 }}>
        <h1 className="mnh1">{T.evenings}</h1>
        <div className="mnevhead">
          <div><div className="t">{head.t}</div><div className="mnnum v">{head.v}</div></div>
          <div className="r">{T.eveningsCount(o.count)}<br />{T.wonCount(o.won)}</div>
        </div>
        <div className="mnchart" style={{ height: CHART_H }}>
          <div className="buy" style={{ bottom: buyY }} aria-hidden="true" />
          {o.stacks.map((s) => {
            const n = Math.round((s.ratio * buyY) / CHIP_PX);
            const e = evenings.find((x) => x.id === s.id);
            return (
              <button type="button" key={s.id} aria-pressed={sel === s.id} className={sel && sel !== s.id ? "dim" : ""}
                aria-label={T.stackAria(dateLong(s.date), signed(myValue(e, euroOn)))} onClick={() => setSel(sel === s.id ? null : s.id)}>
                {n === 0 ? <span className="mnnum zero">0</span> : Array.from({ length: n }, (_, i) => (
                  <span key={i} className="flat" style={{ "--c": colorVar(color), "--st": stripeOf(color), "--o": `${(i * 23 + i * i * 7) % 52}px`, height: CHIP_PX }} />
                ))}
              </button>
            );
          })}
        </div>
        <div className="mndates" aria-hidden="true">{o.stacks.map((s) => <span key={s.id}>{dateShort(s.date)}</span>)}</div>
        <div className="mnlegend">{T.stackLegend}</div>
        {extra}
      </Felt>
      <Box className="scroll tabbed">
        {euroOn && o.open.map((d) => (
          <div key={`${d.evening}:${d.key}`} className="mndebt">
            <span>{d.pay ? T.youPayTo(d.other, money(d.cents)) : T.paysYou(d.other, money(d.cents))}</span>
            <button type="button" className="mnb" onClick={() => onChange(setPaid(d.evening, d.key, true))}>{T.paidButton}</button>
          </div>
        ))}
        {o.list.map((e) => {
          const w = winnerOf(e);
          const meWon = !!w.me;
          return (
            <button type="button" key={e.id} className="mnrow" style={{ minHeight: 60 }} onClick={() => onOpenEvening(e.id)}>
              <span style={{ width: 62, fontSize: 16, color: "var(--mn-second)" }}>{dateLong(e.date)}</span>
              <Disc color={w.color} size={30} />
              <span className="main">{meWon ? T.youWin : T.wins(w.name)}</span>
              <span className="mnnum" style={{ fontSize: 18 }}>{signed(myValue(e, euroOn))}</span>
            </button>
          );
        })}
      </Box>
    </>
  );
}

// Ein gespeicherter Abend: dieselbe Abrechnung, Zahlungen abhaken
export function StoredEvening({ evening, color, onChange, onBack }) {
  const summary = summaryFromRecord(evening);
  return (
    <Settlement summary={summary} color={color} paid={evening.paid ?? {}} title={dateLong(evening.date)}
      onToggle={(key, done) => onChange(setPaid(evening.id, key, done))} onBack={onBack} onClose={onBack} closeLabel={T.backToList} />
  );
}
