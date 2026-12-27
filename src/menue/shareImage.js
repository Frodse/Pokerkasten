import { SUIT_OF } from "../ui/components.jsx";

/* „Teilen“ beim Siegerbild (Bild 12): erzeugt genau dieses Bild als PNG, ohne
   Euro. Über das Teilen-Menü des Handys, sonst als Download. */

// Kartenzeichen als einfache Pfade (wie im Prototyp, Kreuz als ein Pfad)
const SUIT_PATH = {
  heart: "M12 21s-9-6-9-12.2C3 5.6 5.4 3.5 8.1 3.5c1.7 0 3.1.9 3.9 2.3.8-1.4 2.2-2.3 3.9-2.3 2.7 0 5.1 2.1 5.1 5.3C21 15 12 21 12 21z",
  spade: "M12 2C9 6 3 9 3 14c0 3 2.5 5 5 5 1.6 0 2.8-.8 3.3-2-.3 2-1 3.6-2.3 5h6c-1.3-1.4-2-3-2.3-5 .5 1.2 1.7 2 3.3 2 2.5 0 5-2 5-5 0-5-6-8-9-12z",
  diamond: "M12 2l8 10-8 10-8-10z",
  club: "M12 2.4a4.6 4.6 0 0 1 4.2 6.5 4.6 4.6 0 1 1-3.4 7.3l1.3 5.8H9.9l1.3-5.8a4.6 4.6 0 1 1-3.4-7.3A4.6 4.6 0 0 1 12 2.4z",
  star: "M12 2l2.6 6.6 6.9.6-5.3 4.5 1.7 6.9L12 16.8l-5.9 3.8 1.7-6.9-5.3-4.5 6.9-.6z",
};
const LIGHT = ["seat-yellow", "seat-chalk"];

const cssColor = (name) => getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim() || "#A9D13F";

// Wörter auf Zeilen verteilen, die in `max` Pixel passen
function wrap(ctx, text, max) {
  const lines = [];
  let line = "";
  for (const w of text.split(" ")) {
    const next = line ? `${line} ${w}` : w;
    if (ctx.measureText(next).width > max && line) { lines.push(line); line = w; } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

export async function winnerImage({ color, title, sub, width = 1080, height = 1350 }) {
  await document.fonts?.ready;
  const c = document.createElement("canvas");
  c.width = width; c.height = height;
  const ctx = c.getContext("2d");
  const seat = cssColor(color);
  ctx.fillStyle = seat; ctx.fillRect(0, 0, width, height);
  ctx.globalAlpha = 0.25; ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(width / 2, height * 0.34, height * 0.4, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  // dunkle Scheibe mit Kartenzeichen
  const cx = width / 2, cy = height * 0.26, r = 160;
  ctx.fillStyle = "#17130F"; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.translate(cx - 120, cy - 120); ctx.scale(10, 10); ctx.fillStyle = seat;
  ctx.fill(new Path2D(SUIT_PATH[SUIT_OF[color]] ?? SUIT_PATH.star)); ctx.restore();
  // Titel
  ctx.fillStyle = "#17130F"; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
  ctx.font = "800 128px 'Bricolage Grotesque', sans-serif";
  const lines = wrap(ctx, title, width - 140);
  let y = height * 0.48;
  for (const l of lines) { ctx.fillText(l, cx, y); y += 128; }
  // Chiprolle
  const n = 28, rollW = width * 0.78, w = rollW / n, top = y - 40, h = 150;
  const stripe = LIGHT.includes(color) ? "#4A3A1E" : "#F3EBDD";
  for (let i = 0; i < n; i++) {
    const x = (width - rollW) / 2 + i * w;
    ctx.fillStyle = seat; ctx.fillRect(x + 2, top, w - 4, h);
    ctx.fillStyle = stripe;
    const o = ((i * 23 + i * i * 7) % 52) / 52;
    for (const f of [0.16, 0.66]) ctx.fillRect(x + 2, top + ((f + o * 0.2) % 1) * h, w - 4, h * 0.16);
    ctx.fillStyle = "rgba(23,19,15,.25)"; ctx.fillRect(x + w - 5, top, 3, h);
  }
  ctx.fillStyle = "#17130F"; ctx.font = "700 52px 'Instrument Sans Menue', 'Instrument Sans', sans-serif";
  ctx.fillText(sub, cx, top + h + 90);
  ctx.font = "800 44px 'Bricolage Grotesque', sans-serif"; ctx.globalAlpha = 0.7;
  ctx.fillText("pokerkasten", cx, height - 70); ctx.globalAlpha = 1;
  return new Promise((ok) => c.toBlob(ok, "image/png"));
}

// Teilen-Menü des Handys, sonst Download. → "shared" | "saved" | null
export async function shareImage(blob, fileName) {
  if (!blob) return null;
  const file = typeof File !== "undefined" ? new File([blob], fileName, { type: "image/png" }) : null;
  try {
    if (file && navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }); return "shared"; }
  } catch (e) {
    if (e?.name === "AbortError") return null; // abgebrochen
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = fileName; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return "saved";
}
