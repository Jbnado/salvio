"""Salvio mark: an offset-print shield with a check. Renders icon, adaptive icon, splash and favicon."""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(sys.argv[1])
BG = (0xEE, 0xF3, 0xEF, 255)
INK = (0x0F, 0x3B, 0x2E, 255)
GREEN = (0x14, 0xF1, 0x95, 255)
SS = 4  # supersampling


def quad(p0, c, p1, n=40):
    return [((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * c[0] + t * t * p1[0],
             (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * c[1] + t * t * p1[1]) for t in (i / n for i in range(n + 1))]


def shield():
    pts = [(0.5, 0.10), (0.84, 0.21), (0.84, 0.50)]
    pts += quad((0.84, 0.50), (0.83, 0.79), (0.5, 0.93))[1:]
    pts += quad((0.5, 0.93), (0.17, 0.79), (0.16, 0.50))[1:]
    pts += [(0.16, 0.21)]
    return pts


CHECK = [(0.34, 0.51), (0.46, 0.63), (0.67, 0.39)]


def draw_mark(img, box):
    """box = (x, y, size) in final pixels; draws the mark scaled into it."""
    x0, y0, s = box
    d = ImageDraw.Draw(img)
    S = lambda pts, dx=0, dy=0: [((x0 + (px + dx) * s) * SS, (y0 + (py + dy) * s) * SS) for px, py in pts]
    w = round(0.05 * s * SS)
    d.polygon(S(shield(), 0.035, 0.03), fill=GREEN)  # color pass, shifted like a misregistered print
    sh = S(shield())
    d.line(sh + [sh[0], sh[1]], fill=INK, width=w, joint='curve')  # ink pass
    d.line(S(CHECK), fill=INK, width=round(w * 1.15), joint='curve')
    for px, py in S(CHECK)[::2]:
        r = w * 1.15 / 2
        d.ellipse((px - r, py - r, px + r, py + r), fill=INK)


def render(name, size, mark_frac, bg):
    big = Image.new('RGBA', (size * SS, size * SS), bg)
    m = size * mark_frac
    draw_mark(big, ((size - m) / 2, (size - m) / 2, m))
    big.resize((size, size), Image.LANCZOS).save(OUT / name)


T = (0, 0, 0, 0)
render('icon.png', 1024, 0.70, BG)
render('adaptive-icon.png', 1024, 0.48, T)  # inside the 66% safe zone
render('splash-icon.png', 1024, 0.80, T)
render('favicon.png', 48, 0.86, BG)
