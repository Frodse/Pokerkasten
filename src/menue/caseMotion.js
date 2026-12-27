/* Koffer: Bilder, Ablauf und Deckelfläche. Alle Bilder in public/case/ liegen auf
   derselben Leinwand (STAGE), das Unterteil der liegenden Bilder ist deckungsgleich.
   Erzeugt aus koffer-quellen/ (Magenta freigestellt, auf die Leinwand gelegt). */

export const STAGE = { w: 612, h: 549 };

// steht: Ruhebild, liegt: Bild 2, riegel: Bild 3, halb: Bild 4, offen: Endbild, zu: Bild 6
export const CASE_FRAMES = ["steht", "liegt", "riegel", "halb", "offen", "zu"];
export const caseSrc = (frame) => `/case/${frame}.webp`;

/* Abläufe: [ms ab Start, Bild, Bewegung]. Bewegung ist eine CSS-Klasse (menue.css). */
export const OPEN_SEQ = [
  [0, "steht", "hop"],      // hüpft kurz hoch
  [200, "liegt", "land"],   // landet liegend, staucht, Staub
  [380, "riegel", "pop"],   // Verschlüsse springen auf, Funken
  [520, "halb", ""],        // Deckel hoch
  [640, "offen", "settle"], // offen, federt nach
];
// liegt schon (nach dem Schließen): ohne Hüpfer
export const OPEN_FROM_LYING_SEQ = [
  [0, "riegel", "pop"],
  [150, "halb", ""],
  [270, "offen", "settle"],
];
export const CLOSE_SEQ = [
  [0, "offen", ""],
  [120, "halb", ""],
  [240, "riegel", ""],
  [360, "zu", "thump"],
];
// Länge eines Ablaufs: Start des letzten Bildes plus seine Bewegung
const MOTION_MS = { hop: 200, land: 180, pop: 140, settle: 260, thump: 160, "": 0 };
export const seqMs = (seq) => {
  const [at, , motion] = seq[seq.length - 1];
  return at + MOTION_MS[motion];
};
export const CASE_OPEN_MS = seqMs(OPEN_SEQ); // höchstens 900

export const reducedMotion = () =>
  typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/* Leere Deckelfläche im offenen Bild, in Leinwand-Pixeln (oben links, oben rechts,
   unten rechts, unten links), umgerechnet aus koffer-auf.jpeg (2048 × 2048):
   345/550, 1340/395, 1335/945, 355/1140 */
export const LID_QUAD = [[38.9, 87.2], [429.4, 26.4], [427.4, 242.2], [42.9, 318.7]];
export const LID_BOX = { w: 400, h: 200 };

/* CSS matrix3d, die das Rechteck 0/0 … w/h auf das Viereck q legt
   (Projektion, transform-origin 0 0). */
export function quadMatrix(w, h, q) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
  const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2;
  const sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
  const det = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / det;
  const hh = (dx1 * sy - sx * dy1) / det;
  const a = x1 - x0 + g * x1, b = x3 - x0 + hh * x3, c = x0;
  const d = y1 - y0 + g * y1, e = y3 - y0 + hh * y3, f = y0;
  // Einheitsquadrat -> Viereck, vorher Rechteck -> Einheitsquadrat
  const m = [a / w, d / w, 0, g / w, b / h, e / h, 0, hh / h, 0, 0, 1, 0, c, f, 0, 1];
  return `matrix3d(${m.map((v) => +v.toFixed(6)).join(",")})`;
}

// Bilder vorladen, damit beim ersten Tippen nichts flackert
let preloaded = false;
export function preloadCase() {
  if (preloaded || typeof Image === "undefined") return;
  preloaded = true;
  for (const f of CASE_FRAMES) {
    const img = new Image();
    img.src = caseSrc(f);
    img.decode?.().catch(() => {});
  }
}
