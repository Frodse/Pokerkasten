import { describe, it, expect } from "vitest";
import { parseProfile, loadProfile, saveProfile, homeMode, once, cleanName, PROFILE_KEY } from "../src/menue/profile.js";

const memory = () => {
  const data = {};
  return { getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = String(v); }, removeItem: (k) => { delete data[k]; } };
};

describe("Profil: Name und Farbe einmal", () => {
  it("speichert und lädt Name und Farbe", () => {
    const s = memory();
    expect(loadProfile(s)).toBe(null);
    expect(saveProfile({ name: "  Lea  ", color: "seat-red" }, s)).toEqual({ name: "Lea", color: "seat-red" });
    expect(loadProfile(s)).toEqual({ name: "Lea", color: "seat-red" });
  });
  it("lehnt leere Namen und unbekannte Farben ab", () => {
    expect(parseProfile({ name: "   ", color: "seat-red" })).toBe(null);
    expect(parseProfile({ name: "Lea", color: "lila" })).toBe(null);
    expect(parseProfile("kein json")).toBe(null);
    const s = memory();
    s.setItem(PROFILE_KEY, "{kaputt");
    expect(loadProfile(s)).toBe(null);
  });
  it("kürzt Namen auf 14 Zeichen", () => {
    expect(cleanName("Maximilian-Alexander")).toHaveLength(14);
  });
});

describe("Spielen: richtiger Hauptknopf", () => {
  const profile = { name: "Lea", color: "seat-red" };
  it("neuer Nutzer sieht den ersten Start", () => {
    expect(homeMode({ profile: null, seat: null, online: true })).toBe("first");
    expect(homeMode({ profile: null, seat: { playerId: 1 }, online: true })).toBe("first");
  });
  it("bekannter Nutzer sieht „Tisch aufmachen“", () => {
    expect(homeMode({ profile, seat: null, online: true })).toBe("open");
  });
  it("laufender Tisch zeigt „Zurück an den Tisch“", () => {
    expect(homeMode({ profile, seat: { playerId: 1, token: "x" }, online: true })).toBe("running");
  });
  it("ohne Server nur „Ein Handy für alle“", () => {
    expect(homeMode({ profile, seat: null, online: false })).toBe("local");
  });
});

describe("Tisch aufmachen: zweimal tippen erstellt nur einen Tisch", () => {
  it("gleichzeitige Tipps teilen sich einen Aufruf", async () => {
    let calls = 0;
    let release;
    const create = once(() => { calls += 1; return new Promise((r) => { release = r; }); });
    const a = create();
    const b = create();
    await Promise.resolve(); await Promise.resolve();
    expect(calls).toBe(1);
    release("tisch");
    expect(await a).toBe("tisch");
    expect(await b).toBe("tisch");
    const c = create();
    await Promise.resolve(); await Promise.resolve();
    release("zweiter");
    expect(await c).toBe("zweiter");
    expect(calls).toBe(2); // danach geht es wieder (z. B. nach einem Fehler)
  });
  it("nach einem Fehler ist der Knopf wieder frei", async () => {
    let calls = 0;
    const create = once(async () => { calls += 1; throw new Error("weg"); });
    await expect(create()).rejects.toThrow("weg");
    await expect(create()).rejects.toThrow("weg");
    expect(calls).toBe(2);
  });
});
