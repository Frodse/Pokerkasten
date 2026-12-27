import { describe, it, expect } from "vitest";
import { statSync } from "node:fs";
import {
  OPEN_SEQ, OPEN_FROM_LYING_SEQ, CLOSE_SEQ, CASE_OPEN_MS, CASE_FRAMES, LID_QUAD, LID_BOX, quadMatrix, seqMs,
} from "../src/menue/caseMotion.js";

// Punkt (x, y) mit einer CSS-matrix3d (Spaltenweise) abbilden
function apply(matrix, x, y) {
  const m = matrix.slice(9, -1).split(",").map(Number);
  const X = m[0] * x + m[4] * y + m[12];
  const Y = m[1] * x + m[5] * y + m[13];
  const W = m[3] * x + m[7] * y + m[15];
  return [X / W, Y / W];
}

describe("Koffer", () => {
  it("Öffnen dauert höchstens 900 ms, Reihenfolge steht, 2, 3, 4, offen", () => {
    expect(CASE_OPEN_MS).toBeLessThanOrEqual(900);
    expect(seqMs(OPEN_FROM_LYING_SEQ)).toBeLessThanOrEqual(900);
    expect(OPEN_SEQ.map(([, f]) => f)).toEqual(["steht", "liegt", "riegel", "halb", "offen"]);
  });
  it("Schließen: offen, 4, 3, 6", () => {
    expect(CLOSE_SEQ.map(([, f]) => f)).toEqual(["offen", "halb", "riegel", "zu"]);
  });
  it("Zeiten steigen an", () => {
    for (const seq of [OPEN_SEQ, OPEN_FROM_LYING_SEQ, CLOSE_SEQ]) {
      seq.slice(1).forEach(([at], i) => expect(at).toBeGreaterThan(seq[i][0]));
    }
  });
  it("Code liegt genau auf der Deckelfläche", () => {
    const m = quadMatrix(LID_BOX.w, LID_BOX.h, LID_QUAD);
    const corners = [[0, 0], [LID_BOX.w, 0], [LID_BOX.w, LID_BOX.h], [0, LID_BOX.h]];
    corners.forEach(([x, y], i) => {
      const [X, Y] = apply(m, x, y);
      expect(X).toBeCloseTo(LID_QUAD[i][0], 1);
      expect(Y).toBeCloseTo(LID_QUAD[i][1], 1);
    });
  });
  it("Bilder da, zusammen unter 400 KB", () => {
    const size = CASE_FRAMES.reduce((sum, f) => sum + statSync(new URL(`../public/case/${f}.webp`, import.meta.url)).size, 0);
    expect(size).toBeLessThan(400 * 1024);
  });
});
