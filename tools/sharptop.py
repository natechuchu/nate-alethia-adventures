"""Draws Levels 5 and 6: Sharptop, its floating rocks, Jerry the gummy bear, his candy and Nate's weapons."""
import json, math, os, random
from PIL import Image, ImageDraw
from make_concepts import OUTLINE, Scene, mix, paint, rgb, side
from night_campus import Wide

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
with open(os.path.join(ROOT, "src", "level5_climb.json"), encoding="utf-8") as f: CLIMB = json.load(f)
INK = OUTLINE["A"]
ROCK, LIGHT, DARK, MOSS = "#8b8078", "#b9aa98", "#5f5659", "#7c8f4e"
HAZE = "#a9b4cc"


# ------------------------------------------------------------------ the view
def sky():
    s = Scene("A", 21)
    s.grad(0, 180, ["#6f8fbf", "#a9b4cc", "#f3c5a8", "#ffe2ac"]); s.ell(240, 86, 15, 15, "#fff4cc"); s.glow(240, 86, 66, "#fff0c0", .45)
    s.cloud(62, 44, 1.2, "#fff0dc", "#e3bfb4"); s.cloud(176, 62, .8, "#fff0dc", "#e3bfb4")
    return s.im


def ridges():
    s = Wide(320, 180, 21, True)
    for b, a, c, sd in ((98, 12, "#a9b3cc", 3), (112, 13, "#8297ba", 5), (128, 12, "#617ca3", 8), (146, 10, "#486382", 9)): s.ridge(b, a, c, sd)
    return s.im.crop((0, 80, 320, 180))


def cloud_sea():
    """What you see from the very top: nothing but clouds."""
    s = Wide(320, 60, 4, True)
    for y, k, col, shade in ((20, 1.0, "#f7d9c8", "#e3bfb4"), (30, 1.3, "#ffeadb", "#e9c8bb"), (44, 1.7, "#fff5ea", "#f0d5c8")):
        for x in range(-10, 350, int(34 * k)): s.cloud(x + s.r.randrange(-8, 8), y + s.r.randrange(-3, 4), k, col, shade)
        s.rect(0, y + 6, 320, 60, col)
    return s.im


def facets(s, x, y, w, h, n, cols, inside=lambda x, y: True, big=24):
    """Scatters chipped-stone shapes over an area."""
    for _ in range(n):
        a, b = s.r.uniform(x, x + w), s.r.uniform(y, y + h); q = s.r.uniform(8, big)
        if inside(a - 4, b) and inside(a + q + 4, b + 8): s.poly([(a, b), (a + q, b - 3), (a + q - 3, b + q * .3), (a + 3, b + q * .42)], s.r.choice(cols))


def face():
    """The mountainside behind the ledges. It is hazy, so that the ledges stand out."""
    H, top = CLIMB["height"], 156
    s = Wide(320, H, 11, True)
    base, li, da = mix(ROCK, HAZE, .5), mix(LIGHT, HAZE, .5), mix(DARK, HAZE, .55)

    def edge(y, sd):
        t = (y - top) / (H - top)  # 0 at the summit, 1 at the foot
        pinch = 74 * math.sin(math.pi * min(1, t * 1.02)) ** .7
        return pinch * (.8 + .12 * math.sin(y / 37 + sd) + .1 * math.sin(y / 13 + sd * 3)) - 3
    inside = lambda x, y: top < y < H and edge(y, 1) < x < 320 - edge(y, 4)
    for y in range(top, H):
        a, b = edge(y, 1), 320 - edge(y, 4); a -= a % 2; b -= b % 2
        s.rect(a, y, b - a, 1, base); s.rect(a, y, 7, 1, li); s.rect(b - 10, y, 10, 1, da)
    facets(s, 0, top, 320, H - top, 620, [li, da, mix(base, li, .45), mix(base, da, .4)], inside)
    for _ in range(46):  # cracks and tufts of grass
        x, y = s.r.uniform(60, 250), s.r.uniform(top + 20, H - 40)
        for i in range(4):
            x2, y2 = x + s.r.uniform(-7, 7), y + s.r.uniform(6, 12); s.line(x, y, x2, y2, da); x, y = x2, y2
    for _ in range(60):
        x, y = s.r.uniform(40, 280), s.r.uniform(top + 700, H - 30)
        if inside(x, y): s.rect(x, y, s.r.randrange(6, 16), 2, mix(MOSS, HAZE, .3)); s.rect(x + 2, y + 2, 3, 2, mix(MOSS, HAZE, .3))
    for x, y, k in ((22, 0, 1.5), (300, 0, 1.6), (262, 0, 1.0), (74, 0, .9)): s.pine(x, CLIMB["ground"] + 3 + y, k, "#2f4a4a", "#54705a")
    return s.im


# ------------------------------------------------------------------ things to stand on
def slab(w, h, seed, kind):
    """A rock whose flat top is the first row. Mossy ledges hold still, bare blue-gray rocks move, cracked ones crumble."""
    rock, li, da = {"ledge": (ROCK, LIGHT, DARK), "slide": ("#8f8fb0", "#c9c8e2", "#5c5a80"), "crumble": ("#c08e62", "#e6bd8c", "#85583f")}[kind]
    s = Wide(w, h + 8, seed, True); j = lambda a: s.r.uniform(-a, a)
    if kind == "slide":  # tapers to a point, with pebbles floating below
        s.poly([(0, 0), (w - 1, 0), (w - 4, h * .4), (w * .66 + j(3), h * .8), (w * .5 + j(4), h), (w * .3 + j(3), h * .75), (3, h * .4)], da)
        s.poly([(1, 0), (w - 6, 0), (w - 11, h * .36), (w * .52, h * .74), (7, h * .36)], rock)
        s.poly([(1, 0), (w * .62, 0), (w * .46, h * .3), (7, h * .3)], li); s.rect(0, 0, w, 2, "#e8e7f6"); s.rect(0, 2, w, 1, li)
        for x, y in ((w * .3, h + 1), (w * .56, h + 4), (w * .72, h - 2)): s.rect(x, y, 3, 2, da); s.rect(x, y, 2, 1, rock)
    else:
        s.poly([(0, 0), (w - 1, 0), (w - 5 + j(2), h * .6), (w * .7, h), (w * .25, h - 2), (3, h * .55)], da)
        s.poly([(1, 0), (w - 5, 0), (w - 10, h * .5), (w * .55, h * .8), (6, h * .45)], rock)
        s.poly([(1, 0), (w * .6, 0), (w * .45, h * .3), (6, h * .34)], li)
        for i in range(w // 13): s.line(9 + i * 13, 4, 6 + i * 13 + j(3), h * .55, da)
        if kind == "ledge":
            s.rect(0, 0, w, 3, MOSS); s.rect(0, 0, w, 1, "#a3b568")
            for i in range(w // 3): s.rect(i * 3 + 1, 3, 1, s.r.randrange(1, 4), MOSS)
        else:
            s.rect(0, 0, w, 2, "#f3d3a4")
            for x in (w * .28, w * .55, w * .8):  # deep cracks
                a, b = x, 0
                for _ in range(3): a2, b2 = a + j(5), b + h * .22; s.line(a, b, a2, b2, "#4e3028"); a, b = a2, b2
    return s.im


def floor(moss):
    """Solid ground across the whole screen: bare rock at the summit, mossy at the foot."""
    s = Wide(320, 40, 8, True)
    s.rect(0, 0, 320, 40, ROCK)
    facets(s, -10, 8, 330, 34, 60, [LIGHT, DARK, mix(ROCK, LIGHT, .4), mix(ROCK, DARK, .4)])
    if moss:
        s.rect(0, 0, 320, 4, MOSS); s.rect(0, 0, 320, 1, "#a3b568")
        for i in range(107): s.rect(i * 3, 4, 1, s.r.randrange(1, 4), MOSS)
    else:
        s.rect(0, 0, 320, 5, LIGHT); s.rect(0, 0, 320, 1, "#ddd0bd"); s.rect(0, 5, 320, 1, DARK)
        for x in range(6, 320, 23): s.line(x + s.r.randrange(8), 1, x + s.r.randrange(8), 6, DARK)
    return s.im


def boulder():
    s = Wide(26, 26, 3, True); s.ell(12.5, 12.5, 12, 12, INK); s.ell(12.5, 12.5, 11, 11, DARK); s.ell(11.5, 11, 9.5, 9, ROCK); s.ell(9.5, 8.5, 5.5, 4.5, LIGHT)
    for a in ((14, 6, 18, 11), (18, 11, 15, 16), (6, 15, 10, 19)): s.line(*a, DARK)
    return s.im


# ------------------------------------------------------------------ Jerry
def jerry(arms="down", eyes="mad", mouth="frown"):
    """A red gummy bear, 76 x 82 with his feet at the bottom. He throws with the arm nearer to Nate, on the left."""
    s = Wide(76, 82, 1, True); x, y = 40, 80; k = 1.05
    d, m, l, w = "#8f1f38", "#e0455a", "#ff8a8a", "#ffe0dc"
    left = {"down": (-21, -30, 7, 10), "up": (-23, -46, 7, 11), "out": (-26, -36, 10, 6), "limp": (-21, -24, 7, 10)}[arms]
    right = {"limp": (21, -24, 7, 10), "up": (23, -46, 7, 11)}.get(arms, (21, -30, 7, 10))
    parts = ((-14, -62, 7, 7), (14, -62, 7, 7), (0, -50, 19, 16), (0, -24, 20, 22), left, right, (-12, -5, 10, 8), (12, -5, 10, 8))
    E = lambda a, b, p, q, c, g=0: s.ell(x + a * k, y + b * k, p * k + g, q * k + g, c)
    for q in parts: E(*q, d, 1.5)
    for q in parts: E(*q, m, -.5)
    for q in ((-14, -62, 3, 3), (14, -62, 3, 3), (0, -22, 13, 15), (0, -45, 9, 6), (-12, -4, 5, 4), (12, -4, 5, 4)): E(*q, l)
    for q in ((-12, -57, 5, 3), (-14, -34, 3, 7), (7, -60, 2, 2)): E(*q, w)
    e = "#23101f"; L = lambda a, b, c, f, t=2: s.line(x + a * k, y + b * k, x + c * k, y + f * k, e, t)
    for a in (-8, 8):
        if eyes == "dizzy": L(a - 3, -54, a + 3, -48, 1); L(a - 3, -48, a + 3, -54, 1)
        else:
            E(a, -51, 2.6, 3, e); s.rect(x + a * k - 1, y - 53 * k, 1.5, 1.5, "#ffffff"); L(a * 1.55, -60, a * .45, -57)
    E(0, -47, 3, 2, e)
    if mouth == "open": E(0, -40, 5, 3.5, e); E(0, -38.6, 3, 1.6, "#ff5c7a")
    elif mouth == "tired": E(0, -40, 2.4, 2.4, e)
    else: L(-5, -40, 0, -42, 1); L(0, -42, 5, -40, 1)
    return s.im


def gum_bubble():
    """The bubble that holds Alethia."""
    n = 60; im = Image.new("RGBA", (n, n)); px = im.load(); c = (n - 1) / 2
    for y in range(n):
        for x in range(n):
            r = math.hypot(x - c, y - c)
            if r <= c: px[x, y] = rgb("#c2407e") + (255,) if r > c - 1.6 else rgb("#ff8fc0") + (150 if r > c - 5 else 84,)
    d = ImageDraw.Draw(im)
    d.arc((8, 8, n - 9, n - 9), 195, 255, fill="#ffffff", width=3); d.ellipse((40, 42, 44, 46), fill="#ffffff")
    return im


# ------------------------------------------------------------------ candy
def candy(save):
    def ball(r, col, hi, extra=lambda s, c: None):
        n = 2 * r + 3; s = Wide(n, n, 1, True); c = n / 2 - .5
        s.ell(c, c, r + 1, r + 1, INK); s.ell(c, c, r, r, col); extra(s, c); s.ell(c - r * .35, c - r * .4, max(1, r * .25), max(1, r * .2), hi); return s.im
    colors = (("#58b84c", "#d2f5c0"), ("#f2a53a", "#ffe9b8"), ("#8f6ad8", "#ded0ff"))
    for i, (col, hi) in enumerate(colors):
        s = Wide(15, 14, 1, True)  # a sugared gumdrop
        s.ell(7, 6, 6, 6, INK); s.rect(1, 6, 13, 7, INK); s.ell(7, 6, 5, 5, col); s.rect(2, 6, 11, 6, col); s.rect(4, 3, 2, 3, hi)
        for x, y in ((3, 9), (6, 10), (9, 8), (11, 10), (8, 5), (5, 7)): s.rect(x, y, 1, 1, hi)
        save(s.im, f"candy_drop{i}")
        save(ball(6, col, hi), f"candy_ball{i}")
        for n in (1, 2):  # after one shot, and after two
            def cracks(s, c, n=n):
                for a in ([(c, c - 6), (c - 1, c - 2), (c + 2, c), (c + 1, c + 3)], [(c - 6, c + 1), (c - 3, c), (c - 1, c + 3), (c + 1, c + 6)], [(c + 6, c - 2), (c + 3, c - 1), (c + 2, c)])[:1 if n == 1 else 3]:
                    for p, q in zip(a, a[1:]): s.line(*p, *q, INK)
            save(ball(6, col, hi, cracks), f"candy_ball{i}_{n}")
        s = Wide(9, 12, 1, True); s.ell(4, 5.5, 4, 5.5, INK); s.ell(4, 5.5, 3, 4.5, ("#ff5c7a", "#5cb8e8", "#ffd24a")[i]); s.rect(3, 3, 1, 3, "#ffffff"); save(s.im, f"candy_bean{i}")

    def swirl(s, c):
        for i in range(6):
            a = i * math.pi / 3
            s.poly([(c, c)] + [(c + 8 * math.cos(a + t), c + 8 * math.sin(a + t)) for t in (0, .26, .52)], "#e8344a")
        s.ell(c, c, 2, 2, "#ffffff")
    save(ball(8, "#fff6f2", "#ffffff", swirl), "candy_mint")

    def layers(s, c):
        for r, col in ((10, "#fff1dc"), (8, "#58a8e0"), (5, "#ffd24a"), (2, "#e8455a")): s.ell(c, c, r, r, col)
    save(ball(13, "#e8455a", "#ffffff", layers), "candy_jaw")


# ------------------------------------------------------------------ Nate
def blaster():
    return paint(["......yy....", ".oooooooooo.", "owwoooooocCC", "oooooooooo..", ".kk.oo......", ".kk.........", ".kk........."],
                 {"o": "#f28a2e", "w": "#ffd9a0", "y": "#ffcf3f", "k": "#4a4658", "c": "#5ad0e8", "C": "#c8f6ff"}, INK)


def aiming(stride):
    """Nate holding the blaster. The picture is widened evenly, so that his feet stay in the middle."""
    nate = side("A", "na", arm="hold", stride=stride); im = Image.new("RGBA", (nate.width + 18, nate.height)); im.paste(nate, (9, 0))
    gun = blaster(); im.paste(gun, (28, 17), gun)
    return im


def launcher(loaded):
    """A rocket launcher that rests on his shoulder. The rocket's red nose shows while it is loaded."""
    tip = ["rr..", "rRr.", "rRRr", "rRr.", "rr.."] if loaded else ["...."] * 5
    tube = ["gg.................ggg", "gGGGGGGyyGGGGGGGGGGGGg", "gggggggyygggggggggggdg", "dgggggdyydgggggggdddd.", "dd.................ddd"]
    grip = [".......kk.......kk....", "................kk...."]
    return paint([t + n for t, n in zip(tube, tip)] + [g + "...." for g in grip],
                 {"g": "#5f7d4a", "G": "#8fb06a", "d": "#3f5638", "y": "#ffcf3f", "k": "#4a4658", "r": "#c8202f", "R": "#ff6a5a"}, INK)


def shouldering(stride, loaded):
    """Nate holding the rocket launcher, widened evenly like `aiming`."""
    nate = side("A", "na", arm="hold", stride=stride); im = Image.new("RGBA", (nate.width + 24, nate.height)); im.paste(nate, (12, 0))
    gun = launcher(loaded); im.paste(gun, (14, 18), gun)
    return im


def rocket():
    return paint(["......rr.......", "oy..wwwwwwwrr..", "yYYywWWWWWWrRr.", "oy..wwwwwwwrr..", "......rr......."],
                 {"o": "#f28a2e", "y": "#ffcf3f", "Y": "#fff6c8", "w": "#c9ced8", "W": "#ffffff", "r": "#c8202f", "R": "#ff6a5a"}, INK)


def draw(save):
    save(sky(), "peak_sky"); save(ridges(), "peak_ridges"); save(cloud_sea(), "cloud_sea"); save(face(), "sharptop")
    save(floor(True), "floor_moss"); save(floor(False), "floor_rock"); save(boulder(), "boulder")
    kinds = {"ledge": "ledge", "slide": "slide", "lift": "slide", "crumble": "crumble"}
    for kind, w in sorted({(kinds[l["kind"]], l["w"]) for l in CLIMB["ledges"] if l["kind"] in kinds}): save(slab(w, 20, w, kind), f"{kind}_{w}")
    for name, pose in (("idle", {}), ("talk", {"mouth": "open"}), ("windup", {"arms": "up", "mouth": "open"}), ("throw", {"arms": "out", "mouth": "open"}),
                       ("tired", {"arms": "limp", "eyes": "dizzy", "mouth": "tired"})): save(jerry(**pose), "jerry_" + name)
    save(gum_bubble(), "gum_bubble"); candy(save)
    for i, stride in enumerate((4, 1, -4, 1)): save(aiming(stride), f"na_aim{i}")
    save(aiming(3), "na_aim_jump"); save(side("A", "na", stride=3, arm="up"), "na_jump")
    for name, loaded in (("launch", True), ("reload", False)):
        for i, stride in enumerate((4, 1, -4, 1)): save(shouldering(stride, loaded), f"na_{name}{i}")
        save(shouldering(3, loaded), f"na_{name}_jump")
    save(rocket(), "rocket")
    save(paint(["cCCCCCc", "CwwwwwC", "cCCCCCc"], {"c": "#2f9fd0", "C": "#7fe6ff", "w": "#ffffff"}, None), "bolt")
