/* Ein Canvas über dem Tisch für alle Teilchen (spielspass/konzept.md Kap. 2),
   Zeichnung und Bewegung aus dem Prototyp (fly, burst). Die Schleife läuft
   nur, solange es Teilchen gibt. Chips je Farbe einmal vorgezeichnet,
   höchstens MAX Teilchen, Pixeldichte höchstens 2. */

export const MAX = 250;
const DARK_STRIPE = ["seat-yellow", "seat-chalk"]; // wie stripeOf in v3/betMath.js
const rnd = (a, b) => a + Math.random() * (b - a);
const any = (a) => a[Math.floor(Math.random() * a.length)];

// Sitzfarbe (Token-Name wie "seat-red") → Farbwert aus tokens.css
const hexCache = {};
export function colorOf(name) {
  const key = name || "seat-chalk";
  if (!hexCache[key]) {
    const v = getComputedStyle(document.documentElement).getPropertyValue(`--${key}`).trim();
    hexCache[key] = v || "#F3EBDD";
  }
  return hexCache[key];
}

const sprites = {};
function sprite(name) {
  if (sprites[name]) return sprites[name];
  const k = document.createElement("canvas"), z = 96;
  k.width = k.height = z;
  const x = k.getContext("2d"), c = colorOf(name), s = DARK_STRIPE.includes(name) ? "#4A3A1E" : "#F3EBDD";
  x.translate(48, 48);
  x.fillStyle = c; x.beginPath(); x.arc(0, 0, 46, 0, 7); x.fill();
  x.strokeStyle = s; x.lineWidth = 13;
  for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(0, 0, 39, i * Math.PI / 3, i * Math.PI / 3 + 0.42); x.stroke(); }
  x.lineWidth = 3; x.setLineDash([5, 5]); x.beginPath(); x.arc(0, 0, 27, 0, 7); x.stroke(); x.setLineDash([]);
  x.strokeStyle = "rgba(23,19,15,.5)"; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, 46, 0, 7); x.stroke();
  return (sprites[name] = k);
}

// UX P4.5: unscharfe Fassung für Chips ganz vorn (klein zeichnen, groß aufziehen = weich)
const blurred = {};
function blurSprite(name) {
  if (blurred[name]) return blurred[name];
  const small = document.createElement("canvas"), k = document.createElement("canvas");
  small.width = small.height = 18; k.width = k.height = 96;
  small.getContext("2d").drawImage(sprite(name), 0, 0, 18, 18);
  const x = k.getContext("2d");
  x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high";
  x.drawImage(small, 0, 0, 96, 96);
  return (blurred[name] = k);
}

// Stern für das All-in (Pfad aus dem Prototyp, 24×24)
const STAR_D = "M12 2l2.6 6.6 6.9.6-5.3 4.5 1.7 6.9L12 16.8l-5.9 3.8 1.7-6.9-5.3-4.5 6.9-.6z";
let STAR = null;

// Chips der Sitzfarben vorab zeichnen, damit der erste große Moment nicht hakt
export function prepare(names) {
  names.forEach((n) => { colorOf(n); sprite(n || "seat-chalk"); });
}

export function createFx(canvas) {
  const cx = canvas.getContext("2d");
  let W = 0, H = 0, dpr = 1, P = [], raf = 0, last = 0, pile = [];
  if (!STAR && typeof Path2D !== "undefined") STAR = new Path2D(STAR_D);

  function size() {
    const b = canvas.getBoundingClientRect();
    W = b.width; H = b.height;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    pile = new Array(Math.ceil(W / 12) + 2).fill(0);
  }
  size();

  // Chip, von der Seite gekippt (flip) mit sichtbarem Rand
  function chip(x, y, r, rot, flip, name, soft = false) {
    const k = Math.cos(flip), a = Math.max(0.12, Math.abs(k)), th = r * 0.26 * Math.sqrt(1 - Math.min(1, k * k));
    cx.save(); cx.translate(x, y); cx.rotate(rot);
    if (th > 0.6) {
      cx.fillStyle = colorOf(name); cx.beginPath(); cx.ellipse(0, th, r, r * a, 0, 0, 7); cx.fill();
      cx.fillStyle = "rgba(23,19,15,.42)"; cx.fill(); cx.fillRect(-r, 0, 2 * r, th * 0.5);
    }
    cx.scale(1, a); cx.drawImage(soft ? blurSprite(name) : sprite(name), -r, -r, 2 * r, 2 * r);
    cx.restore();
  }

  function step(now) {
    const dt = Math.min(0.034, (now - last) / 1000);
    last = now;
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.clearRect(0, 0, W, H);
    P = P.filter((p) => {
      p.t += dt;
      if (p.t < 0) return true;
      if (p.k === "fly") {
        const u = Math.min(1, p.t / p.d), e = u < 0.5 ? 2 * u * u : 1 - ((-2 * u + 2) ** 2) / 2, q = 1 - e;
        const x = q * q * p.x + 2 * q * e * p.mx + e * e * p.x2, y = q * q * p.y + 2 * q * e * p.my + e * e * p.y2;
        chip(x, y, p.s, p.r + u * 2, p.f + u * p.vf, p.c);
        if (u >= 1) { p.end?.(); return false; }
        return true;
      }
      if (p.k === "near") {
        // UX P4.5: großer, unscharfer Chip ganz vorn, fällt durch und verschwindet unten
        p.vy += 1100 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.f += p.vf * dt; p.r += p.vr * dt;
        chip(p.x, p.y, p.s, p.r, p.f, p.c, true);
        return p.y < H + p.s * 2;
      }
      if (p.k === "rain") {
        // Chipregen: fällt, prallt ab, bleibt am Boden liegen und stapelt sich
        if (!p.rest) {
          p.vy += 1500 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.f += p.vf * dt; p.r += p.vr * dt;
          if (p.x < 8 || p.x > W - 8) { p.vx *= -0.6; p.x = Math.max(8, Math.min(W - 8, p.x)); }
          const i = Math.round(p.x / 12), floor = p.floor - (pile[i] || 0);
          if (p.vy > 0 && p.y >= floor) {
            p.y = floor;
            if (p.vy > 190) { p.vy *= -0.36; p.vx *= 0.6; p.vf *= 0.6; if (Math.random() < 0.3) p.bounce?.(); }
            else {
              p.rest = 1; p.f = 1.25; p.r = rnd(-0.12, 0.12);
              if (p.stack) for (let j = -1; j < 2; j++) pile[i + j] = Math.max(pile[i + j] || 0, (pile[i] || 0) + (j ? 3 : 6));
            }
          }
        }
        chip(p.x, p.y, p.s, p.r, p.f, p.c);
        return p.t < 9;
      }
      // Konfetti und Sterne
      p.vy += p.g * dt; p.vx *= 1 - p.dr * dt; p.vy *= 1 - p.dr * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
      const l = 1 - p.t / p.d;
      if (l <= 0 || p.y > H + 40) return false;
      cx.save(); cx.globalAlpha = Math.min(1, l * 2.5); cx.translate(p.x, p.y); cx.rotate(p.r);
      cx.fillStyle = p.c;
      if (p.k === "star" && STAR) { cx.scale(p.s * 0.09, p.s * 0.09); cx.translate(-12, -12); cx.fill(STAR); }
      else { cx.scale(1, Math.cos(p.t * 9 + p.r)); cx.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.66); }
      cx.restore();
      return true;
    });
    if (P.length) raf = requestAnimationFrame(step);
    else { raf = 0; cx.clearRect(0, 0, W, H); pile.fill(0); }
  }
  const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } };
  const room = () => MAX - P.length;

  /* Chips fliegen einzeln im Bogen von a nach b, jeder Treffer ruft hit(k/n).
     Ist kein Platz mehr, landen sie sofort. */
  function fly(a, b, colors, n, { d = 0.42, gap = 0.035, s = 13, hit, done } = {}) {
    n = Math.max(0, Math.min(n, room()));
    if (!n) { hit?.(1); done?.(); return; }
    let k = 0;
    for (let i = 0; i < n; i++) {
      const x = a.x + rnd(-22, 22), y = a.y + rnd(-10, 10);
      P.push({
        k: "fly", t: -i * gap, d: d * rnd(0.9, 1.12), x, y,
        mx: (x + b.x) / 2 + rnd(-60, 60), my: Math.min(y, b.y) - rnd(20, 90),
        x2: b.x + rnd(-9, 9), y2: b.y + rnd(-5, 5),
        s, r: rnd(0, 6), f: rnd(0, 6), vf: rnd(6, 12), c: colors[i % colors.length],
        end() { k++; hit?.(k / n, k); if (k === n) done?.(); },
      });
    }
    kick();
  }

  // Konfetti (oder Sterne, kind "star") aus einem Punkt nach oben
  function burst(n, x, y, pow, colors, kind = "konfetti") {
    n = Math.min(n, room());
    for (let i = 0; i < n; i++) {
      const a = rnd(-3.14, 0) + rnd(-0.35, 0.35), v = rnd(180, 760) * pow;
      const c = any(colors);
      P.push({
        k: kind, t: -rnd(0, 0.08), d: rnd(1.2, 2.6), x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        g: 760, dr: 1.3, r: rnd(0, 6), vr: rnd(-7, 7), s: kind === "star" ? rnd(8, 18) : rnd(8, 14),
        c: c.startsWith("#") ? c : colorOf(c),
      });
    }
    if (n) kick();
  }

  // Chipregen von oben; stack: am Boden stapeln (Riesenpot). bounce: Ton beim Aufprall
  function rain(n, colors, { stack = false, bounce } = {}) {
    n = Math.min(n, room());
    const floor = H - 8;
    // UX P4.5: ein Drittel fällt groß und unscharf ganz vorn vorbei (wird zuletzt gezeichnet)
    const near = Math.floor(n / 3);
    n -= near;
    for (let i = 0; i < n; i++) {
      P.push({
        k: "rain", t: -i * 0.018 - rnd(0, 0.12), x: rnd(20, W - 20), y: -30, vx: rnd(-60, 60), vy: rnd(100, 420),
        f: rnd(0, 6), vf: rnd(5, 13), r: rnd(0, 6), vr: rnd(-3, 3), s: rnd(13, 17), c: any(colors), floor, stack, bounce,
      });
    }
    for (let i = 0; i < near; i++) {
      P.push({
        k: "near", t: -i * 0.05 - rnd(0, 0.2), x: rnd(0, W), y: -80, vx: rnd(-40, 40), vy: rnd(250, 520),
        f: rnd(0, 6), vf: rnd(3, 7), r: rnd(0, 6), vr: rnd(-2, 2), s: rnd(34, 50), c: any(colors),
      });
    }
    if (n + near) kick();
  }

  // Liegender Regen fließt zu b (eigene Rolle); hit(Anteil) je Treffer
  function sweep(b, { hit, done } = {}) {
    const list = P.filter((p) => p.k === "rain");
    P = P.filter((p) => p.k !== "rain");
    pile.fill(0);
    if (!list.length) { hit?.(1); done?.(); return; }
    let k = 0;
    list.forEach((p, i) => P.push({
      k: "fly", t: -i * 0.011, d: rnd(0.3, 0.45), x: p.x, y: Math.max(-20, p.y),
      mx: (p.x + b.x) / 2, my: p.y - rnd(30, 110), x2: b.x + rnd(-60, 60), y2: b.y,
      s: p.s, r: p.r, f: p.f, vf: 8, c: p.c,
      end() { k++; hit?.(k / list.length, k); if (k === list.length) done?.(); },
    }));
    kick();
  }

  function stop() { cancelAnimationFrame(raf); raf = 0; P = []; cx.clearRect(0, 0, W, H); }

  return { size, fly, burst, rain, sweep, stop, count: () => P.length };
}
