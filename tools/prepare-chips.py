# Aufbereitung der Nano-Banana-Chips: Magenta freistellen, Zahl entfernen, WebP.
# Aufruf (einmalig: python3 -m venv .venv && .venv/bin/pip install pillow numpy):
#   .venv/bin/python tools/prepare-chips.py chip_design public/chips
# Zuordnung Bild → Chip steht in TOP/SIDE (Index = Stufe in src/v2/chipMath.js LADDER).
import sys, os, numpy as np
from PIL import Image, ImageDraw, ImageFilter

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
P = "Gemini_Generated_Image_"
TOP  = {0: "0d001bd91527909a", 1: "0409b0e03c1dd142", 2: "66d0550365db7ff8", 3: "8c43012d1ebccb1a", 4: "a33397bb224800a7", 5: "9410ad2a8b7f9558"}
SIDE = {0: "2f9d8f1da38c8c9f", 1: "40dd60265209799b", 2: "40a5966d5990665d", 3: "5a7f2d881f44294e", 4: "c479b1e917535e0b", 5: "ba7a9b2d457ac232"}
FELT = "143209c691117a09"
# Marken für Dealer und Blinds (Schrift bleibt drauf)
BUTTONS = {"dealer": "ac340f18b304b089", "sb": "4d485e472f32800b", "bb": "69508092f0918e8a"}
M = np.array([255, 0, 255], float)

def load(h):
    return np.asarray(Image.open(os.path.join(src, P + h + ".jpeg")).convert("RGB")).astype(float)

def erase_number(a):
    # weiße Innenscheibe: Ellipse um (1020, 981), Halbachsen 419 × 386 – etwas kleiner nehmen
    h, w, _ = a.shape
    yy, xx = np.mgrid[0:h, 0:w]
    inside = ((xx - 1020) / 395.0) ** 2 + ((yy - 981) / 362.0) ** 2 <= 1
    lum = a.mean(axis=2)
    white = np.median(a[inside & (lum > 235)], axis=0)
    a[inside & (lum <= 238)] = white
    return a

def key(a):
    m = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]       # wie magenta ist der Punkt
    bgish = Image.fromarray(((m > 150) * 255).astype(np.uint8)).copy()
    ImageDraw.floodfill(bgish, (0, 0), 128)                 # nur was mit außen zusammenhängt
    flooded = np.asarray(bgish) == 128
    band = np.asarray(Image.fromarray((flooded * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9))) > 0
    alpha = np.ones(m.shape)
    alpha[band] = np.clip(1 - (m[band] - 20) / (235 - 20), 0, 1)
    alpha[flooded & (m > 200)] = 0
    rgb = a.copy()
    k = band & (alpha > 0.02)
    rgb[k] = np.clip((a[k] - (1 - alpha[k, None]) * M) / alpha[k, None], 0, 255)
    return np.dstack([rgb, alpha * 255]).astype(np.uint8)

def save(rgba, box, size, name):
    im = Image.fromarray(rgba).crop(box)
    im.thumbnail((size, size), Image.LANCZOS)
    im.save(os.path.join(out, name), "WEBP", quality=88, method=6)
    print(name, im.size, os.path.getsize(os.path.join(out, name)) // 1024, "KB")

for i, h in TOP.items():
    save(key(erase_number(load(h))), (276, 284, 1772, 1764), 320, f"chip-{i}.webp")
for i, h in SIDE.items():
    save(key(load(h)), (276, 768, 1772, 1284), 320, f"edge-{i}.webp")
for name, h in BUTTONS.items():
    save(key(load(h)), (210, 227, 1836, 1826), 160, f"button-{name}.webp")
felt = Image.open(os.path.join(src, P + FELT + ".jpeg")).convert("RGB").resize((768, 768), Image.LANCZOS)
felt.save(os.path.join(out, "felt.webp"), "WEBP", quality=80, method=6)
print("felt.webp", os.path.getsize(os.path.join(out, "felt.webp")) // 1024, "KB")
