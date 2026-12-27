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

import { pressKey, pasteDigits, colorAt, seatSituation } from "../src/menue/join.js";

describe("Mit Code dazu", () => {
  it("Ziffernblock: vier Ziffern, Löschen", () => {
    let c = "";
    for (const k of ["4", "8", "2", "7", "9"]) c = pressKey(c, k);
    expect(c).toBe("4827");
    expect(pressKey(c, "back")).toBe("482");
    expect(pressKey("", "back")).toBe("");
    expect(pressKey("4", "x")).toBe("4");
  });
  it("Einfügen nimmt Code oder Einladungslink", () => {
    expect(pasteDigits("4827")).toBe("4827");
    expect(pasteDigits(" 48 27 ")).toBe("4827");
    expect(pasteDigits("Komm an den Tisch: https://pokerkasten.app/?code=1234 (Code 1234)")).toBe("1234");
    expect(pasteDigits("12")).toBe(null);
    expect(pasteDigits(undefined)).toBe(null);
  });
  it("vergebene Farbe: nächste freie und wer sie hat", () => {
    expect(colorAt("seat-red", {})).toEqual({ color: "seat-red", clash: null });
    expect(colorAt("seat-red", { "seat-red": "Mia", "seat-blue": "Tom" })).toEqual({ color: "seat-green", clash: "Mia" });
  });
  it("Link zu einem anderen Tisch fragt erst, alter Platz bleibt", () => {
    expect(seatSituation(null, null, "4827")).toBe("none");
    expect(seatSituation({ playerId: 1 }, "4827", "4827")).toBe("same");
    expect(seatSituation({ playerId: 1 }, "1111", "4827")).toBe("other");
    expect(seatSituation({ playerId: 1 }, null, "4827")).toBe("other"); // Code noch unbekannt: lieber fragen
  });
});

import { ownerRows } from "../src/menue/profile.js";

describe("Ein Handy für alle: wer sitzt am Tisch", () => {
  const lea = { name: "Lea", color: "seat-red" };
  it("neuer Tisch: nur du", () => {
    expect(ownerRows(lea, ["", ""], [false, false], ["seat-red", "seat-blue"])).toEqual({ names: ["Lea"], noobs: [false], colors: ["seat-red"] });
  });
  it("die anderen vom letzten Mal bleiben, Farbe von dir wird frei gemacht", () => {
    const r = ownerRows({ ...lea, help: true }, ["Tom", "Mia", "lea", "Ben"], [false, true, false, false], ["seat-red", "seat-red", "seat-blue", "seat-green"]);
    expect(r.names).toEqual(["Lea", "Mia", "Ben"]);
    expect(r.noobs).toEqual([true, true, false]);
    expect(r.colors).toEqual(["seat-red", "seat-blue", "seat-green"]);
  });
});

import { wipeMyData, MY_DATA_KEYS } from "../src/menue/profile.js";
import { saveEvening, eveningRecord, loadEvenings } from "../src/menue/evenings.js";

describe("Ich: Einstellungen und Meine Daten löschen", () => {
  it("jede Einstellung übersteht Neuladen", () => {
    const s = memory();
    saveProfile({ name: "Lea", color: "seat-red", vib: false, euro: false, help: true }, s);
    expect(loadProfile(s)).toEqual({ name: "Lea", color: "seat-red", vib: false, euro: false, help: true });
    saveProfile({ ...loadProfile(s), color: "seat-blue", name: "Lea M." }, s);
    expect(loadProfile(s)).toMatchObject({ name: "Lea M.", color: "seat-blue", vib: false, euro: false, help: true });
  });
  it("Löschen entfernt Name, Einstellungen, Abende und Platz, die Oberfläche bleibt", () => {
    const s = memory();
    saveProfile({ name: "Lea", color: "seat-red", euro: false }, s);
    saveEvening(eveningRecord({ id: "x", isMe: (p) => p?.name === "Lea", settings: { buyInEuro: 10, startChips: 1000 },
      players: [{ id: 0, name: "Lea", chips: 1100, buyIn: 1000 }, { id: 1, name: "Mia", chips: 900, buyIn: 1000 }] }), s);
    s.setItem("pokerkasten-sound", "off");
    s.setItem("pokerkasten-online-seat", JSON.stringify({ playerId: 1, token: "t" }));
    s.setItem("pokerkasten:session", "{}");
    s.setItem("pokerkasten-ui", "3");
    expect(loadEvenings(s)).toHaveLength(1);
    wipeMyData(s);
    expect(loadProfile(s)).toBe(null);
    expect(loadEvenings(s)).toEqual([]);
    for (const k of MY_DATA_KEYS) expect(s.getItem(k)).toBe(null);
    expect(s.getItem("pokerkasten-ui")).toBe("3");
  });
});
