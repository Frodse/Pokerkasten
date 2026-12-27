import { describe, it, expect } from "vitest";
import { rightsFor, standRows } from "../src/menue/GameMenu.jsx";

const me = { id: 1, uid: "me", chips: 500 };
const other = { id: 2, uid: "o", chips: 900 };
const out = { id: 3, uid: "x", chips: 0, out: true };

describe("Menü im Spiel: Rechte wie design.md Kap. 6", () => {
  const guest = { meId: "me", isAdmin: false, seated: true, screen: "play" };
  const admin = { ...guest, isAdmin: true };
  it("Gast: Pause und Anfänger nur für sich, nichts für andere", () => {
    expect(rightsFor(me, guest)).toMatchObject({ pause: true, noob: true, admin: false, move: false, remove: false });
    expect(Object.values(rightsFor(other, guest)).some(Boolean)).toBe(false);
  });
  it("Admin: Pause, Rechte, Umsetzen, Entfernen für andere", () => {
    expect(rightsFor(other, admin)).toMatchObject({ pause: true, admin: true, move: true, remove: true, noob: false });
    expect(rightsFor(me, admin).remove).toBe(false); // sich selbst: Tisch verlassen im Reiter Tisch
  });
  it("Rebuy nur am Hand-Ende für Ausgeschiedene", () => {
    expect(rightsFor(out, admin).rebuy).toBe(false);
    expect(rightsFor(out, { ...admin, screen: "handEnd" }).rebuy).toBe(true);
    expect(rightsFor({ ...me, out: true }, { ...guest, screen: "handEnd" }).rebuy).toBe(true);
    expect(rightsFor(out, { ...guest, screen: "handEnd" }).rebuy).toBe(false);
  });
  it("im Showdown kein Umsetzen und Entfernen (Server lehnt ab)", () => {
    expect(rightsFor(other, { ...admin, screen: "showdown" })).toMatchObject({ move: false, remove: false, pause: false });
  });
  it("Zuschauer (nicht am Tisch) darf nichts", () => {
    expect(Object.values(rightsFor(me, { ...admin, seated: false })).some(Boolean)).toBe(false);
  });
});

describe("Stand: Rollen nach Größe", () => {
  it("sortiert, längste Rolle = meiste Chips, Gegangene fehlen, 0 Chips ohne Rolle", () => {
    const rows = standRows([me, other, out, { id: 4, chips: 2000, gone: true }]);
    expect(rows.map((r) => r.p.id)).toEqual([2, 1, 3]);
    expect(rows.map((r) => r.width)).toEqual([100, 56, 0]);
  });
});
