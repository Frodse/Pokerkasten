import { useLayoutEffect } from "react";
import { fun as T } from "../text/de.js";

/* Vollfläche für die großen Momente (spielspass/konzept.md Kap. 3, nur „Laut“).
   Ein Tipp überspringt. Kinds:
     dark   Riesenpot-Auftakt: dunkel, mit pulse = 1…6 blitzt die eigene Farbe
     win    starker Pot / Riesenpot: eigene Farbe, Zahl zählt hoch (numRef)
     allIn  „ALL-IN“ in der Farbe des Spielers */

const colorVar = (c) => `var(--${c || "seat-chalk"})`;

export default function FunMoment({ moment, numRef, onSkip }) {
  // Zahl beginnt bei 0, useFun zählt sie direkt im DOM hoch (ohne neu zu zeichnen)
  useLayoutEffect(() => {
    if (moment?.kind === "win" && numRef.current) numRef.current.textContent = "0";
  }, [moment?.kind, moment?.key]);
  if (!moment) return null;
  const style = { "--c": colorVar(moment.color) };
  return (
    <div className={`funMoment ${moment.kind}`} style={style} onPointerDown={onSkip} role="status" aria-live="polite">
      {moment.kind === "dark" && moment.pulse && <div className="pulse" key={moment.pulse} />}
      {moment.kind === "win" && (
        <div className="inner">
          {moment.word && <div className="word v3num slam">{moment.word}</div>}
          <div className="n v3num" ref={numRef} />
          <div className="t">{moment.sub}</div>
        </div>
      )}
      {moment.kind === "allIn" && (
        <div className="inner">
          <div className="w v3num slam">{T.allInA}<br />{T.allInB}</div>
          <div className="t">{moment.sub}</div>
        </div>
      )}
      {moment.skip && <div className="skip">{T.skip}</div>}
    </div>
  );
}

// Welle in der Farbe eines anderen Gewinners, über das dunkle Handy (hinter Sitzen und Pot)
export function FunWave({ wave }) {
  if (!wave) return null;
  return (
    <div className="funWave" key={wave.key} aria-hidden="true"
      style={{ left: wave.x, top: wave.y, "--c": colorVar(wave.color), animationDuration: `${wave.ms}ms` }} />
  );
}

