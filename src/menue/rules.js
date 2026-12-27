/* Tisch vor dem Start (menue/konzept.md Kap. 3, Bilder 03, 04, 21): Plätze,
   Buy-in als Chiprolle, Regeln mit − und +. Reine Funktionen, die Oberfläche
   steht in TableLobby.jsx. Die verbindliche Prüfung macht der Server
   (supabase/functions/_shared/settings.js). */

// Plätze auf dem Filz in Prozent (x, y), je nach Anzahl (Prototyp POS)
const POS = {
  1: [[50, 6]],
  2: [[14, 32], [86, 32]],
  3: [[14, 46], [50, 2], [86, 46]],
  4: [[14, 58], [14, 14], [86, 14], [86, 58]],
  5: [[14, 60], [14, 24], [50, 0], [86, 24], [86, 60]],
  6: [[14, 66], [14, 36], [14, 6], [86, 6], [86, 36], [86, 66]],
  7: [[14, 72], [14, 42], [14, 12], [50, 0], [86, 12], [86, 42], [86, 72]],
  8: [[14, 77], [14, 52], [14, 27], [14, 2], [86, 2], [86, 27], [86, 52], [86, 77]],
};
export const seatSpots = (n) => POS[Math.min(8, Math.max(1, n))];

// Höhe der Mitte (Code) in Prozent, wie im Prototyp
export const middleY = (n, small) => (n === 1 ? 44 : [3, 5, 7].includes(n) ? (small ? 40 : 34) : 26);

/* Plätze am Tisch: die anderen (ohne dich, du sitzt unten im Kasten), dazu ein
   gestrichelter freier Platz, solange es Platz gibt und `withFree`. Höchstens
   neun Personen, also acht andere. */
export function layoutSeats(others, { withFree = true, small = false } = {}) {
  const free = withFree && others.length < 8;
  const n = Math.max(1, others.length + (free ? 1 : 0));
  const tight = small && n > 4; // 360 × 640 mit vielen: ohne Chipzahl, kleinere Scheiben
  const spots = seatSpots(n);
  const seats = others.map((p, i) => ({ ...p, x: spots[i][0], y: spots[i][1] }));
  const freeSeat = free ? { x: spots[n - 1][0], y: spots[n - 1][1] } : null;
  return { seats, freeSeat, tight, n, midY: middleY(n, small) };
}

/* ── Buy-in: Chiprolle mit − und + in Schritten von 100 Chips ── */
export const BUY_STEP = 100;
export const BUY_MIN = 100;
export const BUY_MAX = 5000;
export const ROLL_CHIPS = 26; // Chips in der Rolle, voll bei 2.000

// buy_in des Servers (in € oder Chips, je nach Tisch) → Chips
export function buyInChips(settings, buyIn) {
  if (buyIn === null || buyIn === undefined) return settings.startChips;
  return settings.money ? Math.round((buyIn * settings.startChips) / settings.buyInEuro) : buyIn;
}

// Chips → Wert für den Server (in € auf Cent gerundet bzw. ganze Chips)
export function buyInFor(settings, chips) {
  return settings.money ? Math.round((chips * settings.buyInEuro * 100) / settings.startChips) / 100 : chips;
}

export const stepBuyIn = (chips, dir) =>
  Math.min(BUY_MAX, Math.max(BUY_MIN, Math.round(chips / BUY_STEP) * BUY_STEP + dir * BUY_STEP));

export const rollShown = (chips) => Math.round(ROLL_CHIPS * Math.min(1, chips / 2000));

// Euro zu einem Chip-Betrag, nur wenn der Tisch mit Geld spielt
export const euroFor = (settings, chips) => (settings.money ? (chips * settings.buyInEuro) / settings.startChips : null);

/* ── Regeln (Bild 04) ── */
export const TEMPI = [
  { key: "easy", blindUp: 12 },
  { key: "normal", blindUp: 8 },
  { key: "fast", blindUp: 5 },
];
export const tempoOf = (settings) => TEMPI.find((t) => t.blindUp === settings.blindUp)?.key ?? null;

const EURO_STEPS = [0, 1, 2, 2.5, 5, 10, 15, 20, 25, 30, 40, 50, 75, 100];
const SB_STEPS = [1, 2, 5, 10, 15, 20, 25, 30, 40, 50, 75, 100, 150, 200, 250, 500];

// Nächster Wert in einer Liste, auch wenn der heutige Wert nicht darin steht
export function stepIn(list, value, dir) {
  if (dir > 0) return list.find((v) => v > value) ?? list[list.length - 1];
  return [...list].reverse().find((v) => v < value) ?? list[0];
}
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
// UX P5.3: Small Blind der nächsten Hand im Spiel in denselben Stufen
export const stepSb = (sb, dir) => stepIn(SB_STEPS, sb, dir);

/* Ein Schritt an einer Regel. „1.000 Chips kosten“ 0 € heißt ohne Geld.
   Startchips bleiben, wie sie sind (im neuen Menü 1.000). */
export function stepRule(settings, key, dir) {
  switch (key) {
    case "euro": {
      const now = settings.money ? settings.buyInEuro : 0;
      const next = stepIn(EURO_STEPS, now, dir);
      return next > 0 ? { ...settings, money: true, buyInEuro: next } : { ...settings, money: false };
    }
    case "sb": return { ...settings, sb: stepIn(SB_STEPS, settings.sb, dir) };
    case "blindUp": return { ...settings, blindUp: clamp(settings.blindUp + dir, 0, 30) };
    case "beerEvery": return { ...settings, beerEvery: clamp(settings.beerEvery + dir, 0, 20) };
    case "volume": return { ...settings, volume: dir > 0 ? "loud" : "quiet" };
    default: return settings;
  }
}

// Server braucht beim Wechsel zu „mit Geld“ einen Kurs größer 0
export function withMoneyDefaults(settings) {
  return settings.money && !(settings.buyInEuro > 0) ? { ...settings, buyInEuro: 10 } : settings;
}
