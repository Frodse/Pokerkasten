// Sitzfarben (docs/design.md 4.2). V3 Schritt 3, Punkt 5 (27.12.2026):
// Kreide wird Hellgrün. Der Token-Name `seat-chalk` bleibt, damit laufende
// Tische weiter funktionieren; nur Farbwert, Anzeigename und Rand ändern sich.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SeatChip } from "../src/ui/components.jsx";
import { isSeatColor } from "../supabase/functions/_shared/seats.js";
import * as text from "../src/text/de.js";

const tokens = readFileSync(new URL("../src/styles/tokens.css", import.meta.url), "utf8");
const ring = (color) => renderToStaticMarkup(createElement(SeatChip, { color, size: 48 })).match(/stroke="([^"]+)"/)[1];

describe("Sitzfarbe Hellgrün (früher Kreide)", () => {
  it("--seat-chalk ist Hellgrün #A9D13F", () => {
    expect(tokens).toMatch(/--seat-chalk:\s*#A9D13F;/i);
  });
  it("der Name seat-chalk gilt weiter (laufende Tische)", () => {
    expect(isSeatColor("seat-chalk")).toBe(true);
  });
  it("heißt in der App „Hellgrün“", () => {
    const names = Object.values(text).find((t) => t && t.seatColor)?.seatColor;
    expect(names["seat-chalk"]).toBe("Hellgrün");
  });
  it("SeatChip: Hellgrün hat den normalen Kreide-Rand wie alle anderen", () => {
    expect(ring("seat-chalk")).toBe(ring("seat-yellow"));
    expect(ring("seat-chalk")).toBe("var(--c-chalk)");
  });
});
