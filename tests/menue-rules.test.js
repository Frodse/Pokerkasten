import { describe, it, expect, vi } from "vitest";

// settings.js holt UserError aus dem Deno-Server-Teil; hier reicht ein einfacher Fehler
vi.mock("../supabase/functions/_shared/server.js", () => ({ UserError: class UserError extends Error {} }));
import { cleanSettings, cleanBuyIn, chipsFor, DEFAULT_SETTINGS } from "../supabase/functions/_shared/settings.js";
import {
  layoutSeats, buyInChips, buyInFor, stepBuyIn, rollShown, euroFor, stepRule, tempoOf, stepIn, withMoneyDefaults,
} from "../src/menue/rules.js";

const money = { ...DEFAULT_SETTINGS }; // 10 € für 1.000 Chips
const noMoney = { ...DEFAULT_SETTINGS, money: false, buyInEuro: 0 };

describe("Plätze am Tisch", () => {
  const people = (n) => Array.from({ length: n }, (_, i) => ({ id: i, name: `P${i}` }));
  it("allein: nur der freie Platz", () => {
    const { seats, freeSeat } = layoutSeats([]);
    expect(seats).toHaveLength(0);
    expect(freeSeat).toEqual({ x: 50, y: 6 });
  });
  it("drei andere plus freier Platz wie Bild 03", () => {
    const { seats, freeSeat } = layoutSeats(people(3));
    expect(seats.map((s) => [s.x, s.y])).toEqual([[14, 58], [14, 14], [86, 14]]);
    expect(freeSeat).toEqual({ x: 86, y: 58 });
  });
  it("neun Personen: acht andere, kein freier Platz, eng bei 360 × 640", () => {
    const { seats, freeSeat, tight } = layoutSeats(people(8), { small: true });
    expect(seats).toHaveLength(8);
    expect(freeSeat).toBe(null);
    expect(tight).toBe(true);
    expect(layoutSeats(people(8)).tight).toBe(false);
  });
  it("Gast sieht keinen freien Platz", () => {
    expect(layoutSeats(people(2), { withFree: false }).freeSeat).toBe(null);
  });
});

describe("Buy-in als Chiprolle", () => {
  it("rechnet € und Chips hin und zurück", () => {
    expect(buyInChips(money, null)).toBe(1000);
    expect(buyInChips(money, 12)).toBe(1200);
    expect(buyInFor(money, 1200)).toBe(12);
    expect(buyInChips(noMoney, 800)).toBe(800);
    expect(buyInFor(noMoney, 800)).toBe(800);
    expect(euroFor(money, 1500)).toBe(15);
    expect(euroFor(noMoney, 1500)).toBe(null);
  });
  it("Schritte von 100 zwischen 100 und 5.000", () => {
    expect(stepBuyIn(1000, 1)).toBe(1100);
    expect(stepBuyIn(1000, -1)).toBe(900);
    expect(stepBuyIn(100, -1)).toBe(100);
    expect(stepBuyIn(5000, 1)).toBe(5000);
    expect(stepBuyIn(1234, 1)).toBe(1300);
  });
  it("der Server nimmt jeden Schritt an", () => {
    for (let chips = 100; chips <= 5000; chips += 100) {
      for (const s of [money, { ...money, buyInEuro: 2.5 }, noMoney]) {
        const amount = cleanBuyIn(s, buyInFor(s, chips));
        expect(chipsFor(s, amount)).toBe(chips);
      }
    }
  });
  it("Rolle voll bei 2.000", () => {
    expect(rollShown(1000)).toBe(13);
    expect(rollShown(2000)).toBe(26);
    expect(rollShown(5000)).toBe(26);
  });
});

describe("Regeln mit − und +", () => {
  it("Tempo setzt Blinds verdoppeln", () => {
    expect(tempoOf({ blindUp: 8 })).toBe("normal");
    expect(tempoOf({ blindUp: 12 })).toBe("easy");
    expect(tempoOf({ blindUp: 7 })).toBe(null);
  });
  it("„1.000 Chips kosten“ 0 heißt ohne Geld, zurück mit Kurs", () => {
    let s = { ...money, buyInEuro: 1 };
    s = stepRule(s, "euro", -1);
    expect(s.money).toBe(false);
    s = stepRule(s, "euro", 1);
    expect(s).toMatchObject({ money: true, buyInEuro: 1 });
    expect(stepRule(money, "euro", 1).buyInEuro).toBe(15);
  });
  it("Startchips bleiben, Geld-Voreinstellung bleibt 10 €", () => {
    for (const key of ["euro", "sb", "blindUp", "beerEvery", "volume"]) {
      expect(stepRule(money, key, 1).startChips).toBe(1000);
    }
    expect(withMoneyDefaults({ ...noMoney, money: true }).buyInEuro).toBe(10);
  });
  it("Grenzen", () => {
    expect(stepRule({ ...money, blindUp: 0 }, "blindUp", -1).blindUp).toBe(0);
    expect(stepRule({ ...money, beerEvery: 20 }, "beerEvery", 1).beerEvery).toBe(20);
    expect(stepRule(money, "volume", 1).volume).toBe("loud");
    expect(stepIn([1, 5, 10], 7, -1)).toBe(5);
    expect(stepIn([1, 5, 10], 7, 1)).toBe(10);
  });
  it("jede Regel-Änderung besteht die Prüfung des Servers", () => {
    let s = { ...money };
    const keys = ["euro", "sb", "blindUp", "beerEvery", "volume"];
    for (let i = 0; i < 200; i++) {
      s = withMoneyDefaults(stepRule(s, keys[i % 5], i % 3 === 0 ? -1 : 1));
      expect(() => cleanSettings(s)).not.toThrow();
    }
  });
});

describe("Lautstärke Standard laut (UX P1.3)", () => {
  it("neue Tische sind laut, auch wenn das Feld fehlt", () => {
    expect(DEFAULT_SETTINGS.volume).toBe("loud");
    const { volume, ...rest } = DEFAULT_SETTINGS;
    expect(cleanSettings(rest).volume).toBe("loud");
  });
  it("„Ruhig“ bleibt wählbar", () => {
    expect(cleanSettings({ ...DEFAULT_SETTINGS, volume: "quiet" }).volume).toBe("quiet");
  });
});

describe("Große Momente im laufenden Spiel (UX P1.4)", () => {
  it("schaltet nur die Lautstärke um", async () => {
    const { withVolume } = await import("../supabase/functions/_shared/settings.js");
    const off = withVolume(DEFAULT_SETTINGS, "quiet");
    expect(off).toEqual({ ...DEFAULT_SETTINGS, volume: "quiet" });
    expect(withVolume(off, "loud").volume).toBe("loud");
  });
  it("lehnt Unbekanntes ab", async () => {
    const { withVolume } = await import("../supabase/functions/_shared/settings.js");
    expect(() => withVolume(DEFAULT_SETTINGS, "laut")).toThrow();
    expect(() => withVolume(DEFAULT_SETTINGS, undefined)).toThrow();
  });
});
