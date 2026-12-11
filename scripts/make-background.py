"""Génère le fond d'ambiance de l'appli (assets/bg.jpg) : vallée de montagnes et de sapins
dans la brume, la nuit, en bleu ardoise. Fait maison (aucune photo externe).

    python scripts/make-background.py
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

W, H = 900, 1950
OUT = Path(__file__).resolve().parent.parent / "assets" / "bg.jpg"
rng = np.random.default_rng(7)


def fractal_line(n, octaves=6, seed=0):
    """Bruit 1D fractal, valeurs dans [-1, 1]."""
    r = np.random.default_rng(seed)
    out = np.zeros(n)
    amp, total = 1.0, 0.0
    for o in range(octaves):
        pts = 2 ** (o + 2) + 1
        ctrl = r.uniform(-1, 1, pts)
        out += amp * np.interp(np.linspace(0, pts - 1, n), np.arange(pts), ctrl)
        total += amp
        amp *= 0.5
    return out / total


def vertical_gradient(top, bottom):
    t = np.linspace(0, 1, H)[:, None, None]
    top, bottom = np.array(top, float), np.array(bottom, float)
    return np.broadcast_to(top + (bottom - top) * t, (H, W, 3)).copy()


# Ciel : ardoise bleutée, un peu plus clair vers l'horizon (brume)
img = vertical_gradient((24, 34, 46), (14, 20, 28))
horizon = 0.38 * H
glow = np.exp(-((np.arange(H) - horizon) / (0.16 * H)) ** 2)[:, None, None]
img += glow * np.array([38, 50, 62])

canvas = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))

# Couches de crêtes, du fond (clair, flou) au premier plan (sombre, net)
layers = [
    # base_y, amplitude, couleur, flou, densité de sapins, seed
    (0.36, 0.07, (58, 74, 90), 6, 0, 1),
    (0.43, 0.06, (44, 58, 73), 4, 70, 2),
    (0.52, 0.06, (31, 42, 55), 2.5, 110, 3),
    (0.63, 0.07, (21, 29, 39), 1.5, 150, 4),
    (0.78, 0.06, (13, 18, 25), 1, 190, 5),
]
for base, amp, color, blur, trees, seed in layers:
    ridge = base * H + amp * H * fractal_line(W, seed=seed)
    layer = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(layer)
    d.polygon([(0, H)] + [(x, ridge[x]) for x in range(W)] + [(W - 1, H)], fill=255)
    # Silhouettes de sapins le long de la crête
    r = np.random.default_rng(seed + 100)
    for _ in range(trees):
        x = r.uniform(0, W)
        y = ridge[int(x) % W] + r.uniform(-4, 10)
        h = r.uniform(18, 46) * (1 + base)
        w = h * r.uniform(0.28, 0.38)
        d.polygon([(x, y - h), (x - w / 2, y + 2), (x + w / 2, y + 2)], fill=255)
    layer = layer.filter(ImageFilter.GaussianBlur(blur))
    solid = Image.new("RGB", (W, H), color)
    canvas = Image.composite(solid, canvas, layer)

    # Nappe de brume juste au-dessus de la couche suivante
    fog = np.zeros((H, W))
    fy = (base + 0.03) * H
    fog += np.exp(-((np.arange(H)[:, None] - fy) / (0.025 * H)) ** 2) * (0.6 + 0.4 * fractal_line(W, seed=seed + 50))[None, :]
    fog_img = Image.fromarray(np.clip(fog * 70, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(18))
    canvas = Image.composite(Image.new("RGB", (W, H), (150, 172, 192)), canvas, fog_img)

# Grain fin + légers flocons
arr = np.asarray(canvas).astype(float)
arr += rng.normal(0, 3.2, (H, W, 1))
flakes = rng.random((H, W)) > 0.9993
arr[flakes] = arr[flakes] * 0.4 + 200 * 0.6

# Vignette
yy, xx = np.mgrid[0:H, 0:W]
dist = np.sqrt(((xx - W / 2) / (W * 0.75)) ** 2 + ((yy - H * 0.45) / (H * 0.7)) ** 2)
arr *= np.clip(1.15 - 0.55 * dist, 0.45, 1)[..., None]

Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).save(OUT, quality=80, optimize=True, progressive=True)
print(f"Fond écrit : {OUT} ({OUT.stat().st_size // 1024} Ko)")
