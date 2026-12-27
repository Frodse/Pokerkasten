import { firstFreeColor } from "../../supabase/functions/_shared/seats.js";

/* Mit Code dazu (menue/konzept.md Kap. 3, Bilder 06, 07): reine Funktionen
   für Ziffernblock, Einfügen und Farbwahl. */

export const CODE_LEN = 4;

// Eine Taste: Ziffer anhängen (höchstens vier) oder "back" löscht die letzte
export function pressKey(code, key) {
  if (key === "back") return code.slice(0, -1);
  if (/^\d$/.test(key) && code.length < CODE_LEN) return code + key;
  return code;
}

// Eingefügter Text: die ersten vier Ziffern, auch aus einem Einladungslink
export function pasteDigits(text) {
  const s = String(text ?? "");
  const link = /[?&]code=(\d{4})\b/.exec(s);
  if (link) return link[1];
  const digits = s.replace(/\D/g, "");
  return digits.length >= CODE_LEN ? digits.slice(0, CODE_LEN) : null;
}

// Eigene Farbe, wenn frei, sonst die nächste freie (taken: { color: name })
export function colorAt(mine, taken = {}) {
  if (!taken[mine]) return { color: mine, clash: null };
  return { color: firstFreeColor(Object.keys(taken)) ?? mine, clash: taken[mine] };
}

/* Sitzt dieses Handy schon an einem Tisch? same: derselbe Tisch (zurück dorthin),
   other: ein anderer (erst fragen, alter Platz bleibt), none: frei. */
export function seatSituation(seat, seatCode, code) {
  if (!seat) return "none";
  return seatCode && seatCode === code ? "same" : "other";
}
