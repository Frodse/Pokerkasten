// Version 3 (v3/konzept.md 4 und 5): Sperre neuer Knöpfe im unteren Kasten
// und Gewinner-Auswahl im Showdown. Nur die Rechnung, ohne Browser.
import { describe, it, expect } from "vitest";
import { LOCK_MS, tapOpen, lockSince } from "../src/ui/tapLock.js";
import { pickWinner, leaveSplit } from "../src/v3/handMath.js";

// spielt die Effekte von TrayButton nach: Wechsel von lockKey, dann Tipps
function button(key, at) {
  const b = { since: lockSince(0, undefined, key, at), key };
  b.set = (next, now) => { b.since = lockSince(b.since, b.key, next, now); b.key = next; };
  b.tap = (now) => tapOpen(b.since, now);
  return b;
}

describe("Sperre für neue Knöpfe", () => {
  it("dauert 400 ms", () => expect(LOCK_MS).toBe(400));

  it("ignoriert Tipps in den ersten 400 ms nach dem Erscheinen", () => {
    const b = button("", 1000);
    expect(b.tap(1000)).toBe(false);
    expect(b.tap(1399)).toBe(false);
    expect(b.tap(1400)).toBe(true);
  });

  it("Doppeltipp auf „Bereit“ callt nicht: der zweite Tipp trifft den neuen Call-Knopf zu früh", () => {
    const ready = button("open", 0);
    expect(ready.tap(5000)).toBe(true);     // erster Tipp: bereit, neue Hand beginnt
    const call = button("", 5100);          // Call erscheint an derselben Stelle
    expect(call.tap(5250)).toBe(false);     // zweiter Tipp des Doppeltipps
    expect(call.tap(5600)).toBe(true);      // später bewusst getippt
  });

  it("sperrt den zweiten Tipp bei „Wirklich?“ ebenfalls 400 ms", () => {
    const b = button("", 0);
    expect(b.tap(2000)).toBe(true);         // erster Tipp: Rückfrage
    b.set("sure", 2000);
    expect(b.tap(2200)).toBe(false);
    expect(b.tap(2400)).toBe(true);
  });

  it("sperrt nicht, wenn die Rückfrage aufgehoben wird oder gleich bleibt", () => {
    const b = button("", 0);
    b.set("sure", 1000);
    b.set("", 1500);                        // z. B. anderer Betrag gewählt
    expect(b.tap(1500)).toBe(true);
    b.set("", 1600);
    expect(b.tap(1600)).toBe(true);
  });

  it("sperrt „Bereit“ auch beim Umspringen auf „Du bist bereit“", () => {
    const b = button("open", 0);
    b.set("done", 3000);
    expect(b.tap(3200)).toBe(false);
    b.set("open", 4000);
    expect(b.tap(4100)).toBe(false);
    expect(b.tap(4400)).toBe(true);
  });
});

describe("Gewinner wählen im Showdown", () => {
  it("ohne Split wechselt ein Tipp auf eine andere Person die Auswahl", () => {
    expect(pickWinner([], 2, false)).toEqual([2]);
    expect(pickWinner([2], 4, false)).toEqual([4]);
  });

  it("ein Tipp auf die Gewählte nimmt sie heraus", () => {
    expect(pickWinner([2], 2, false)).toEqual([]);
    expect(pickWinner([2, 4], 2, true)).toEqual([4]);
  });

  it("mit Split sind mehrere wählbar", () => {
    let ids = pickWinner([], 1, true);
    ids = pickWinner(ids, 3, true);
    ids = pickWinner(ids, 0, true);
    expect(ids).toEqual([1, 3, 0]);
  });

  it("Split aus: übrig bleibt die zuletzt Gewählte", () => {
    expect(leaveSplit([1, 3])).toEqual([3]);
    expect(leaveSplit([1])).toEqual([1]);
    expect(leaveSplit([])).toEqual([]);
  });
});
