"""Draws Level 3 at night: the ground from the library to the dorm, and the things standing on it.
Positions come from src/level3_map.json, which the game's rules read too."""
import json, math, os, random
from PIL import Image, ImageDraw
import make_concepts as mc
from make_concepts import Scene, front, mix, rgb, side

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
with open(os.path.join(ROOT, "src", "level3_map.json"), encoding="utf-8") as f: MAP = json.load(f)
BRICK, BRICK_D, BRICK_L = "#a5503a", "#86402f", "#bd6a4e"
CREAM, CREAM_D, ROOF, ROOF_L = "#e6cfa6", "#c2a67c", "#474450", "#5d5966"
LIT, UNLIT = "#ffdf91", "#3f5a60"
NIGHT, DARKNESS = "#1a1838", .37
LETTERS = {"J": "..#..#..##.#.#.", "E": "####..##.#..###", "R": "##.#.###.#.##.#", "Y": "#.##.#.#..#..#.", "F": "####..##.#..#..",
           "A": ".#.#.#####.##.#", "L": "#..#..#..#..###", "I": "###.#..#..#.###", "B": "##.#.###.#.###.", "W": "#...##...##.#.##.#.#.#.#."}


def night(im):
    """Darkens every drawn pixel and leaves see-through ones alone."""
    dark = Image.new("RGB", im.size, NIGHT)
    out = Image.blend(im.convert("RGB"), dark, DARKNESS)
    if im.mode == "RGBA": out = out.convert("RGBA"); out.putalpha(im.getchannel("A"))
    return out


def glow(im, cx, cy, rx, ry, col, k):
    px, col = im.load(), rgb(col)
    for y in range(max(0, int(cy - ry)), min(im.height, int(cy + ry) + 1)):
        for x in range(max(0, int(cx - rx)), min(im.width, int(cx + rx) + 1)):
            v = 1 - math.hypot((x - cx) / rx, (y - cy) / ry)
            if v > 0: px[x, y] = mix(px[x, y], col, math.ceil(v * 4) / 4 * k)


class Wide(Scene):
    """The same drawing helpers on a canvas of any size."""
    def __init__(s, w, h, seed=7, clear=False):
        super().__init__("A", seed)
        s.W, s.H = w, h
        s.im = Image.new("RGBA", (w, h)) if clear else Image.new("RGB", (w, h))
        s.d = ImageDraw.Draw(s.im)

    def bricks(s, x, y, w, h):
        s.rect(x, y, w, h, BRICK)
        for b in range(int(y) + 1, int(y + h), 3):
            for a in range(int(x) + (b % 2) * 3, int(x + w) - 3, 7): s.rect(a, b, 3, 1, s.r.choice([BRICK_D, BRICK_D, BRICK_L]))

    def sign(s, words, x, y, col):
        for ch in words:
            if ch == " ": x += 4; continue
            g = LETTERS[ch]; w = len(g) // 5
            for i, c in enumerate(g):
                if c == "#": s.rect(x + i % w, y + i // w, 1, 1, col)
            x += w + 1


def stone_walk(s, x, y, w, h):
    """Gray flagstones: rows of slabs with uneven lengths and shades."""
    s.rect(x, y, w, h, "#7f868c")
    b = y
    while b < y + h:
        rh = min(8, y + h - b); a = x - s.r.randrange(14)
        while a < x + w:
            sw = s.r.choice([10, 14, 18, 22]); left = max(a, x); right = min(a + sw, x + w)
            if right - left > 1: s.rect(left, b, right - left - 1, rh - 1, s.r.choice(["#a3a9ad", "#979ea4", "#adb1b1", "#9ba6ad", "#a9a69e"]))
            a += sw
        b += 8


def brick_walk(s, pts):
    """A red brick path inside a four-sided shape."""
    mask = Image.new("1", s.im.size); ImageDraw.Draw(mask).polygon([tuple(p) for p in pts], fill=1)
    x0, x1 = min(p[0] for p in pts), max(p[0] for p in pts); y0, y1 = min(p[1] for p in pts), max(p[1] for p in pts)
    m, px = mask.load(), s.im.load()
    tones = {}
    for y in range(max(0, y0), min(s.H, y1 + 1)):
        for x in range(max(0, x0), min(s.W, x1 + 1)):
            if not m[x, y]: continue
            row = y // 3; brick = (x + row % 2 * 4) // 8
            if (row, brick) not in tones: tones[row, brick] = rgb(s.r.choice(["#b0583f", "#a65039", "#bb6448", "#9c4a36"]))
            edge = not (0 < x < s.W - 1 and m[x - 1, y] and m[x + 1, y])
            joint = y % 3 == 2 or (x + row % 2 * 4) % 8 == 7
            px[x, y] = rgb("#7c3a2c") if edge else rgb("#93483a") if joint else tones[row, brick]


def window(s, x, y, w, h, lit, frame="#f3ead8"):
    s.rect(x - 1, y - 1, w + 2, h + 2, frame); s.rect(x, y, w, h, "#7a8f8c" if not lit else "#fff0c0")
    lights.append((x, y, w, h, lit))


lights = []  # windows are redrawn after dark so that they shine


def library(s):
    x, _, w, base = MAP["library"]; R = s.rect
    X = lambda v: x + v
    # center: glass bridge, canopy, name and doors
    R(X(106), 30, 94, 60, BRICK); R(X(106), 32, 94, 4, "#eef0ec")
    for a in range(0, 90, 9): window(s, X(109 + a), 38, 7, 11, s.r.random() < .55, "#dfe8e2")
    R(X(106), 51, 94, 9, "#2f5a50")
    for a in range(0, 92, 8): R(X(108 + a), 52, 6, 6, "#487a6c")
    R(X(102), 60, 102, 4, "#37343f"); R(X(102), 60, 102, 1, ROOF_L)
    R(X(106), 64, 94, 9, CREAM); R(X(106), 72, 94, 1, CREAM_D)
    s.sign("JERRY FALWELL LIBRARY", X(112), 66, "#4a3a34")
    for a in (106, 134, 164, 193): s.bricks(X(a), 73, 7, 17)
    for a in (113, 141, 171):
        R(X(a), 73, 22, 17, "#54605f")
        window(s, X(a + 5), 75, 5, 15, True, "#ffffff"); window(s, X(a + 12), 75, 5, 15, True, "#ffffff")
    # left block: portico, brick and the white window wall
    s.bricks(X(2), 34, 104, 56)
    s.poly([(X(-4), 36), (X(110), 36), (X(84), 12), (X(26), 12)], ROOF)
    for a in range(-1, 108, 5): s.line(X(a), 35, X(55 + (a - 55) * .52), 13, "#3c3945")
    s.line(X(26), 12, X(84), 12, ROOF_L); R(X(-4), 35, 114, 2, "#2f2c37")
    R(X(46), 4, 18, 9, "#f2f2ec"); R(X(43), 2, 24, 2, "#37343f")
    for a in (48, 54, 60): window(s, X(a), 6, 3, 5, True, "#f2f2ec")
    R(X(4), 40, 30, 34, CREAM); R(X(3), 38, 32, 4, CREAM); R(X(3), 41, 32, 1, CREAM_D)
    for a in (8, 16, 24): R(X(a), 44, 6, 29, "#4b4344"); window(s, X(a + 1), 56, 4, 9, a == 16, "#6b5f58")
    for a in (9, 22): s.ell(X(a + 4), 84, 5, 6, "#3a2c30"); R(X(a - 1), 84, 11, 6, "#3a2c30")
    R(X(46), 38, 50, 52, "#edeee9")
    for b in (41, 57):
        for a in range(4): window(s, X(49 + a * 12), b, 8, 12, s.r.random() < .6, "#5a5a5e")
    for a in range(5): window(s, X(48 + a * 9), 74, 8, 16, a in (1, 2, 4), "#8d979b")
    # right block: tall columns over brick arches
    s.bricks(X(200), 34, 108, 56)
    s.poly([(X(196), 34), (X(313), 34), (X(288), 10), (X(222), 10)], ROOF)
    for a in range(199, 312, 5): s.line(X(a), 33, X(255 + (a - 255) * .57), 11, "#3c3945")
    s.line(X(222), 10, X(288), 10, ROOF_L)
    R(X(202), 33, 104, 6, "#bcd3d4")
    for a in range(204, 306, 9): R(X(a), 33, 1, 6, "#f2f2ec")
    R(X(198), 39, 112, 6, CREAM); R(X(198), 44, 112, 1, CREAM_D)
    R(X(202), 45, 104, 28, "#54393a")
    for b in (47, 60):
        for a in range(5): window(s, X(211 + a * 20), b, 8, 9, s.r.random() < .55, "#8d979b")
        R(X(202), b + 10, 104, 2, "#9db8b4")
    for a in range(6): R(X(200 + a * 20.4), 45, 5, 29, CREAM); R(X(204 + a * 20.4), 45, 1, 29, CREAM_D)
    R(X(198), 73, 112, 2, CREAM)
    for a in range(5):
        cx = X(213 + a * 20.4)
        s.ell(cx, 84, 8, 7, BRICK_L); R(cx - 8, 84, 17, 6, BRICK_L); s.ell(cx, 84, 6, 5, "#33262c"); R(cx - 6, 84, 13, 6, "#33262c")


def dorm(s):
    x, _, _, base = MAP["dorm"]; R = s.rect
    X = lambda v: x + v

    def wing(a, w, frames):
        s.bricks(X(a), 22, w, 68)
        R(X(a - 5), 15, w + 10, 3, "#d8bd90"); R(X(a - 5), 18, w + 10, 1, "#8f7654")
        s.poly([(X(a - 5), 15), (X(a + w + 5), 15), (X(a + w - 12), 7), (X(a + 12), 7)], ROOF)
        R(X(a + w - 34), 1, 12, 8, "#8d5a52"); R(X(a + w - 36), 1, 16, 2, "#d8bd90")
        R(X(a), 19, w, 8, "#efe6d4")
        for b in range(a + 3, a + w - 5, 9):
            if not any(f - 7 < b < f + 31 for f in frames): window(s, X(b), 21, 6, 4, s.r.random() < .4, "#efe6d4")
        R(X(a), 62, w, 2, CREAM); R(X(a), 63, w, 1, CREAM_D)
        for b in range(a + 6, a + w - 6, 13):
            if any(f - 6 < b < f + 32 for f in frames): continue
            for y in (31, 41, 51, 68, 78): window(s, X(b), y, 5, 6, s.r.random() < .5)
        for f in frames:  # the tall window in its stone frame
            R(X(f), 11, 30, 79, CREAM); R(X(f - 2), 9, 34, 3, "#d8bd90"); R(X(f + 29), 14, 1, 76, CREAM_D)
            for y in range(64, 90, 5): R(X(f), y, 30, 1, CREAM_D)
            R(X(f + 6), 17, 18, 66, "#dfe9e6")
            for y in range(18, 82, 8):
                for b in range(3): window(s, X(f + 7 + b * 6), y, 5, 7, s.r.random() < .3, "#cfdedb")

    wing(2, 92, [32]); wing(196, 102, [204, 264])
    # the low hall between the wings, with its white pergola and stone wall
    s.bricks(X(94), 48, 102, 42); s.poly([(X(98), 48), (X(192), 48), (X(182), 40), (X(108), 40)], ROOF); R(X(94), 47, 102, 2, "#d8bd90")
    for a in range(100, 190, 13): window(s, X(a), 58, 8, 12, a not in (126, 165), "#efe6d4")
    R(X(95), 53, 100, 2, "#f6f3ea")
    for a in range(95, 194, 5): R(X(a), 51, 2, 3, "#f6f3ea")
    for a in range(95, 194, 13): s.bricks(X(a), 55, 3, 20)
    R(X(95), 74, 100, 16, "#a08763")
    for _ in range(170): R(X(95 + s.r.randrange(95)), 74 + s.r.randrange(15), s.r.choice([3, 4, 5]), 2, s.r.choice(["#b99c72", "#876f52", "#c4ab83", "#94795a"]))
    R(X(94), 73, 102, 2, "#cbb58f")
    # the entrance pavilion, at the foot of the left tower
    d = MAP["door"][0] - x
    hides = ((d - 9, 42, d + 10, 92), (d - 25, 60, d + 25, 92))  # windows behind it must not shine through
    lights[:] = [(a, b, w, h, lit) for a, b, w, h, lit in lights
                 if not any(X(l) < a + w and a < X(r) and t < b + h and b < u for l, t, r, u in hides)]
    s.bricks(X(d - 28), 66, 9, 22)
    R(X(d - 18), 66, 36, 24, "#5a3a35"); window(s, X(d - 8), 70, 7, 20, True, "#ffffff"); window(s, X(d + 1), 70, 7, 20, True, "#ffffff")
    for a in (-22, 15): s.bricks(X(d + a), 66, 7, 26); R(X(d + a), 91, 7, 1, "#5d2f26")
    R(X(d - 25), 62, 50, 5, CREAM); R(X(d - 25), 66, 50, 1, CREAM_D)
    s.poly([(X(d - 28), 62), (X(d + 28), 62), (X(d + 8), 50), (X(d - 8), 50)], ROOF)
    for a in range(-24, 28, 6): s.line(X(d + a), 61, X(d + a * .3), 51, ROOF_L)
    R(X(d - 5), 44, 10, 6, "#f2efe4"); R(X(d - 7), 42, 14, 2, ROOF); R(X(d - 3), 45, 6, 4, LIT)


def ground():
    lights.clear()
    s = Wide(MAP["width"], 180); w = MAP["width"]; top, bottom = MAP["walk"]
    s.rect(0, 0, w, 180, "#58754a")
    for _ in range(5200): s.rect(s.r.randrange(w), s.r.randrange(60, 180), 2, 1, s.r.choice(["#4b6641", "#67865a", "#4b6641"]))
    # woods and brick halls behind the lawn
    s.rect(0, 0, w, 58, "#34483b")
    for hx in (2480, 1960, 1300, 560):
        s.bricks(hx, 24, 120, 34); s.poly([(hx - 5, 25), (hx + 125, 25), (hx + 104, 9), (hx + 16, 9)], ROOF); s.rect(hx - 5, 24, 130, 2, CREAM)
        for a in range(hx + 7, hx + 112, 13):
            for y in (30, 43): window(s, a, y, 6, 8, s.r.random() < .3)
    for x in range(330, w - 330, 21):
        if any(hx - 12 < x < hx + 132 for hx in (2480, 1960, 1300, 560)): continue
        s.tree(x + s.r.randrange(-5, 6), 58 + s.r.randrange(-3, 4), s.r.uniform(.95, 1.3), ["#33503a", "#416446", "#527850"], "#3a2c30")
    for x, y, ww, _ in MAP["walls"]:  # a tree over the far end of each wall, so that no gap shows
        if y < top: s.tree(x + ww // 2, 58, 1.15, ["#33503a", "#416446", "#527850"], "#3a2c30")
    s.rect(0, 58, w, 1, "#3f5a3d"); s.rect(0, 59, w, 1, "#4b6641")
    # paths: brick first, so that the gray stone runs unbroken over it
    for b in MAP["branches"]:
        x, k = b["x"], b["slant"]
        if b["side"] in ("up", "both"): brick_walk(s, [(x - 13, top), (x + 13, top), (x + 13 + k, 60), (x - 13 + k, 60)])
        if b["side"] in ("down", "both"): brick_walk(s, [(x - 13, bottom), (x + 13, bottom), (x + 13 + k, 180), (x - 13 + k, 180)])
    d = MAP["door"][0]; brick_walk(s, [(d - 16, 90), (d + 16, 90), (d + 16, top), (d - 16, top)])
    lx = MAP["library"][0]; stone_walk(s, lx + 100, 90, 106, top - 90)
    brick_walk(s, [(lx + 206, 90), (lx + 316, 90), (lx + 316, top), (lx + 206, top)]); brick_walk(s, [(lx, 90), (lx + 99, 90), (lx + 99, top), (lx, top)])
    s.rect(0, top - 2, w, bottom - top + 4, "#6a7076"); stone_walk(s, 0, top, w, bottom - top)
    library(s); dorm(s)
    im = night(s.im); d2 = ImageDraw.Draw(im)
    shine(d2)
    for x, y in MAP["lamps"]: glow(im, x, y + 6, 46, 30, "#ffc56e", .42)
    glow(im, lx + 153, 92, 62, 20, LIT, .4); glow(im, MAP["door"][0], 92, 40, 20, LIT, .5)
    return im


def shine(d2):
    """Draws every window at full brightness."""
    for x, y, ww, h, lit in lights:
        x, y = int(x), int(y)
        d2.rectangle((x, y, x + ww - 1, y + h - 1), fill=LIT if lit else UNLIT)
        if ww >= 6: d2.line((x + ww // 2, y, x + ww // 2, y + h - 1), fill="#8a7a58" if lit else "#33474d")
        if h >= 9: d2.line((x, y + h // 2, x + ww - 1, y + h // 2), fill="#8a7a58" if lit else "#33474d")


def things():
    """Things that characters can walk in front of or behind, each drawn from its feet up."""
    out = {}
    b = Wide(60, 36, 4, True)
    for cx, cy, r in ((13, 23, 11), (30, 18, 15), (47, 23, 11), (22, 27, 11), (39, 27, 11)): b.ell(cx, cy + 1, r, r * .78, "#33573a")
    for cx, cy, r in ((13, 21, 10), (30, 15, 13), (47, 21, 10), (22, 25, 10), (39, 25, 10)): b.ell(cx, cy, r, r * .7, "#5c9a57")
    for _ in range(26):
        x, y = b.r.randrange(6, 54), b.r.randrange(6, 31)
        if b.im.getpixel((x, y))[:3] == rgb("#5c9a57"): b.rect(x, y, 3, 1, b.r.choice(["#86bd68", "#74ad60", "#4a8049"]))
    im = b.im; box = im.getbbox(); out["bush"] = night(im.crop(box))
    t = Wide(44, 60, 6, True); t.tree(22, 58, 1.35, ["#34523a", "#4b7048", "#658a55"], "#4a3636"); out["tree"] = night(t.im.crop(t.im.getbbox()))
    c = Wide(26, 13, 2, True)  # the long wooden benches from the photo
    c.rect(0, 0, 26, 6, "#8d8278"); c.rect(0, 2, 26, 1, "#6f665f"); c.rect(0, 4, 26, 1, "#6f665f"); c.rect(0, 6, 26, 6, "#b5b3ac"); c.rect(0, 11, 26, 1, "#85837d"); out["bench"] = night(c.im)
    for i, (w, h) in enumerate(sorted({(w, h) for _, _, w, h in MAP["walls"]})):  # field-stone walls
        s = Wide(w, h + 7, 5 + i, True); s.rect(0, 0, w, h + 7, "#8f7a5c")
        for _ in range(60): s.rect(s.r.randrange(w - 1), s.r.randrange(h + 7), 3, 2, s.r.choice(["#b99c72", "#7b674c", "#c4ab83", "#94795a"]))
        s.rect(0, 0, w, h, "#cbb58f"); s.rect(0, 0, 1, h, "#e0cda8"); s.rect(w - 1, 0, 1, h, "#a18a66")
        for y in range(6, h, 7): s.rect(0, y, w, 1, "#a99270")
        out[f"wall{h}"] = night(s.im)
    for name, flag in (("lamp", None), ("flag", "#2b4fa8"), ("flag_on", "#ffcf3f")):  # flags mark the checkpoints
        s = Wide(15, 44, 1, True); s.rect(6, 10, 2, 33, "#1a1524"); s.rect(4, 42, 6, 2, "#1a1524"); s.rect(4, 2, 6, 7, "#fff0bd"); s.rect(3, 1, 8, 1, "#1a1524"); s.rect(4, 9, 6, 1, "#1a1524")
        if flag: s.rect(8, 13, 7, 14, flag); s.rect(9, 18, 5, 1, "#ffffff" if name == "flag" else "#7a4a10")
        out[name] = s.im
    return out


def hidden_edges():
    """Shadow around the edges of the screen, shown while Alethia is hiding."""
    im = Image.new("RGBA", (320, 180)); px = im.load()
    for y in range(180):
        for x in range(320):
            v = math.hypot((x - 159.5) / 226, (y - 89.5) / 127)  # 1 in the corners
            step = math.floor(max(0, v - .42) / .58 * 8 + (.25 if (x + y) % 2 else .75))  # checkered between steps
            px[x, y] = rgb("#05040f") + (min(8, step) * 25,)
    return im


COP = dict(mc.NA, t="#3f66c4", T="#2f4f9e", j="#27386f", J="#1d2a55", k="#1b1826", K="#0f0d16", h="#5a3d2c", H="#6f4d38", n="#432c20")


def cop(kind, stride=0):
    """A campus cop: Nate's build in a blue uniform and cap."""
    was, mc.NA = mc.NA, COP
    try: im = side("A", "na", arm="hold", stride=stride) if kind == "side" else front("A", "na", back=kind == "back")
    finally: mc.NA = was
    d = ImageDraw.Draw(im); left, top, right, _ = im.crop((0, 0, im.width, 16)).getbbox()
    ink, blue, light = "#2d1a26", "#2a4aa0", "#3f66c4"
    d.rectangle((left, top - 1 if top else 0, right - 1, top + 6), fill=ink); d.rectangle((left + 1, top + 1, right - 2, top + 5), fill=blue); d.rectangle((left + 2, top + 1, right - 4, top + 1), fill=light)
    if kind == "side":
        d.rectangle((right - 5, top + 6, right + 1, top + 7), fill=ink); d.rectangle((right - 5, top + 3, right - 3, top + 4), fill="#ffd54a")
        y = 23
        box = im.getbbox(); d.rectangle((box[2] - 6, y, box[2] - 1, y + 3), fill=ink); d.rectangle((box[2] - 2, y, box[2] - 1, y + 3), fill="#ffe7a0")
    else:
        d.rectangle((left, top + 6, right - 1, top + 7), fill=ink)
        if kind == "front": d.rectangle((im.width // 2 - 1, top + 2, im.width // 2, top + 4), fill="#ffd54a"); d.point((im.width // 2 + 3, 25), fill="#ffd54a")
    return im


def stepping(im, left):
    """A front or back view with one foot lifted."""
    out = im.copy(); half = im.width // 2; y = im.height - 9
    box = (0, y, half, im.height) if left else (half, y, im.width, im.height)
    leg = im.crop(box); out.paste((0, 0, 0, 0), box); out.paste(leg.crop((0, 2, leg.width, leg.height)), (box[0], y))
    return out


def draw(save):
    save(ground(), "night_campus"); save(hidden_edges(), "hidden_edges")
    for name, im in things().items(): save(im, name)
    for who in ("al", "na"):
        for name, back in (("down", False), ("up", True)):
            im = front("A", who, back=back)
            for i in (0, 1): save(stepping(im, i), f"{who}_{name}{i}")
        save(front("A", who, back=True), who + "_back")
    for i, stride in enumerate((4, 1, -4, 1)): save(cop("side", stride), f"cop_walk{i}"); save(side("A", "na", stride=stride), f"na_walk{i}")
    save(cop("side", 1), "cop_idle")
    for name, kind in (("down", "front"), ("up", "back")):
        save(cop(kind), "cop_" + kind)
        for i in (0, 1): save(stepping(cop(kind), i), f"cop_{name}{i}")
