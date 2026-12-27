import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

// Werte aus menue/konzept.md Kap. 2 in src/styles/menue.css
const css = readFileSync(new URL("../src/styles/menue.css", import.meta.url), "utf8");
const rule = (sel) => {
  const i = css.indexOf(`\n${sel} {`);
  if (i < 0) throw new Error(`Regel fehlt: ${sel}`);
  return css.slice(i, css.indexOf("}", i));
};

describe("Menü-Bausteine: Werte aus Konzept Kap. 2", () => {
  it("Filz dunkel und hell", () => {
    expect(rule(".mnbg")).toContain("color-mix(in srgb, var(--seat) 15%, #110E0C)");
    expect(rule(".mnlight")).toContain("color-mix(in srgb, var(--seat) 80%, #fff), var(--seat) 72%");
    expect(rule(".mn.lit")).toContain("#17130F");
    expect(rule(".mngrain")).toContain("256px 256px");
  });
  it("Kasten", () => {
    const box = rule(".mnbox");
    expect(box).toContain("var(--mn-night)");
    expect(box).toContain("border-radius: 26px 26px 0 0");
    expect(box).toContain("padding: 16px");
    expect(rule(".mn")).toContain("--mn-night: #17130F");
  });
  it("Hauptknopf, Nebenknopf, Quadratknopf", () => {
    expect(rule(".mn .mnb")).toMatch(/min-height: 68px; border-radius: 20px; border: 2px solid var\(--mn-line\)/);
    expect(rule(".mn .mnb.p")).toContain("var(--mn-chalk)");
    expect(rule(".mn .mnb.p")).toContain("font-size: 20px");
    expect(rule(".mn .mnb.small")).toContain("min-height: 60px");
    expect(rule(".mn .mnsq")).toMatch(/width: 52px; height: 52px; border-radius: 16px; background: var\(--mn-key\)/);
  });
  it("Zeile und Farben", () => {
    expect(rule(".mn .mnrow")).toContain("min-height: 56px");
    expect(rule(".mn .mnrow")).toContain("var(--mn-rule)");
    const root = rule(".mn");
    for (const v of ["--mn-chalk: #F3EBDD", "--mn-line: #6E6255", "--mn-rule: #3A322B", "--mn-key: #2E2620",
      "--mn-second: #CFC3B2", "--mn-tab: #A89A88", "--mn-danger: #FF8A8E"]) expect(root).toContain(v);
  });
  it("keine Schrift unter 13 px", () => {
    const sizes = [...css.matchAll(/font-size: (\d+)px/g)].map((m) => +m[1]);
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(13);
  });
});
