import { isSeatColor, firstFreeColor } from "../../supabase/functions/_shared/seats.js";

/* Name und Farbe auf dem Handy (menue/konzept.md Kap. 5, Stufe A): einmal beim
   ersten Start gewählt, gelten an jedem Tisch, änderbar unter Ich. */

export const PROFILE_KEY = "pokerkasten-profile";
export const NAME_MAX = 14;

export const cleanName = (name) => String(name ?? "").replace(/\s+/g, " ").trim().slice(0, NAME_MAX);

// Gültiges Profil oder null (dann erster Start)
export function parseProfile(raw) {
  try {
    const p = typeof raw === "string" ? JSON.parse(raw) : raw;
    const name = cleanName(p?.name);
    if (!name || !isSeatColor(p?.color)) return null;
    return { ...p, name, color: p.color };
  } catch (e) {
    return null;
  }
}

export function loadProfile(storage = globalThis.localStorage) {
  try { return parseProfile(storage?.getItem(PROFILE_KEY)); } catch (e) { return null; }
}

export function saveProfile(profile, storage = globalThis.localStorage) {
  const clean = parseProfile(profile);
  if (!clean) return null;
  try { storage?.setItem(PROFILE_KEY, JSON.stringify(clean)); } catch (e) { /* Speicher aus: gilt bis zum Neuladen */ }
  return clean;
}

/* Was die Startseite „Spielen“ zeigt (Bilder 01, 02, 18):
   first = erster Start, running = Tisch läuft (Hauptknopf „Zurück an den Tisch“),
   open = „Tisch aufmachen“, local = kein Server eingerichtet (nur „Ein Handy für alle“). */
export function homeMode({ profile, seat, online }) {
  if (!profile) return "first";
  if (!online) return "local";
  return seat ? "running" : "open";
}

/* Sperre gegen doppeltes Erstellen: solange ein Aufruf läuft, liefern weitere
   Tipps dasselbe Versprechen statt eines zweiten Tisches. */
export function once(fn) {
  let running = null;
  return (...args) => {
    if (!running) running = Promise.resolve().then(() => fn(...args)).finally(() => { running = null; });
    return running;
  };
}

/* Ein Handy für alle: du sitzt in Zeile 0 (Name, Farbe, Anfänger aus dem
   Profil), die anderen vom letzten Mal bleiben sitzen. Wer deine Farbe hatte,
   bekommt die nächste freie. → { names, noobs, colors } */
export function ownerRows(profile, names, noobs, colors) {
  const rest = names
    .map((n, i) => ({ n: String(n ?? "").trim(), noob: !!noobs[i], c: colors[i] }))
    .filter((r, i) => i > 0 && r.n && r.n.toLowerCase() !== profile.name.toLowerCase());
  const taken = [profile.color];
  const restColors = rest.map((r) => {
    const c = r.c && !taken.includes(r.c) ? r.c : firstFreeColor(taken);
    taken.push(c);
    return c;
  });
  return {
    names: [profile.name, ...rest.map((r) => r.n)],
    noobs: [!!profile.help, ...rest.map((r) => r.noob)],
    colors: [profile.color, ...restColors],
  };
}

/* Meine Daten löschen (Ich): Name, Einstellungen, Abende, Platz am Tisch und
   der lokale Spielstand. Die Wahl der Oberfläche (?ui=) bleibt, sonst stünde
   man plötzlich im alten Design. */
export const MY_DATA_KEYS = [
  PROFILE_KEY, "pokerkasten-evenings", "pokerkasten-sound", "pokerkasten-sound-display",
  "pokerkasten-online-seat", "pokerkasten-display", "pokerkasten:session",
];
export function wipeMyData(storage = globalThis.localStorage) {
  for (const key of MY_DATA_KEYS) {
    try { storage?.removeItem(key); } catch (e) { /* nichts */ }
  }
}

// Kann dieses Gerät vibrieren? Im iPhone-Browser nicht, dort fehlt die Zeile.
export const canVibrate = () => typeof navigator !== "undefined" && typeof navigator.vibrate === "function";
