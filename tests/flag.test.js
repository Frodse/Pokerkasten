import { describe, it, expect } from "vitest";
import { pickUi } from "../src/v2/flag.js";

describe("Versionswahl (P1.1)", () => {
  it("ohne Zusatz und ohne gemerkte Wahl gilt Version 3", () => {
    expect(pickUi(null, null)).toEqual({ ui: "3", store: null });
  });
  it("?ui=1 ist der Notausgang und wird gemerkt", () => {
    expect(pickUi("1", null)).toEqual({ ui: "1", store: "1" });
    expect(pickUi(null, "1")).toEqual({ ui: "1", store: null });
  });
  it("?ui=3 schaltet vom alten Design zurück", () => {
    expect(pickUi("3", "1")).toEqual({ ui: "3", store: "3" });
  });
  it("eine alte Beta-Wahl 2 landet in Version 3, ?ui=2 nur für den Aufruf", () => {
    expect(pickUi(null, "2")).toEqual({ ui: "3", store: null });
    expect(pickUi("2", null)).toEqual({ ui: "2", store: null });
  });
  it("Unbekanntes führt in Version 3", () => {
    expect(pickUi("9", "x")).toEqual({ ui: "3", store: null });
  });
});
