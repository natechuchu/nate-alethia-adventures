"""Draws Level 4: the dusk sky, the white sedan, and everything beside the road.
Each roadside thing is drawn at many sizes, so that it stays crisp as it comes closer.
A size is given by t: 0 at the horizon, 1 at the bottom of the screen."""
import json, math, os
from PIL import Image, ImageDraw
import night_campus as nc
from make_concepts import HEADS, Scene, front, mix, rgb
from night_campus import LETTERS, Wide

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
with open(os.path.join(ROOT, "src", "level4_road.json"), encoding="utf-8") as f: ROAD = json.load(f)
HZ, NEAR = ROAD["horizon"], ROAD["near"]
DUSK, LIT = "#2c1c4a", "#ffdf91"
INK = "#1c1628"
LETTERS.update({"P": "##.#.###.#..#..", "Z": "###..#.#.#..###", "O": "####.##.##.####", "K": "#.##.###.#.##.#", "S": "####..###..####", "C": "####..#..#..###",
                "D": "##.#.##.##.###.", "N": "#..###.##.###..##..#", "M": "#...###.###.#.##...##...#", "T": "###.#..#..#..#."})

size_of = lambda t: .25 + 2.1 * t                  # how big things are drawn
half_road = lambda t: 9 + 150 * t                  # half the width of the road
curb = lambda t: half_road(t) + 6 + 22 * t         # where buildings start
ahead = lambda t: NEAR / t - NEAR                  # how far ahead that is
t_at = lambda z: NEAR / (z + NEAR)


def sizes():
    s = ROAD["sizes"]; a, b = size_of(s["smallest"]), size_of(s["largest"])
    return [(a * (b / a) ** (i / (s["count"] - 1)) - .25) / 2.1 for i in range(s["count"])]


# ------------------------------------------------------------------ sky
def sky():
    s = Scene("A", 5)
    s.grad(0, HZ, ["#2a2350", "#56386f", "#a4527a", "#ec8a68"]); s.stars(30, 34, ["#ffe9c8", "#c9a4c4"])
    s.rect(0, HZ, 320, 120, "#43394a")
    return s.im


def hills():
    """Wider than the screen, because it slides sideways on bends."""
    im = Image.new("RGBA", (480, 34)); d = ImageDraw.Draw(im)
    for base, amp, col, ph in ((20, 14, "#5b3a68", .8), (27, 9, "#40294f", 2.9)):
        d.polygon([(0, 34)] + [(x, base - amp * (.5 * math.sin(x / 47 + ph) + .3 * math.sin(x / 21 + ph * 2) + .14 * math.sin(x / 7))) for x in range(0, 482, 2)] + [(480, 34)], fill=col)
    return im


# ------------------------------------------------------------------ the car
def sedan(lean=0):
    """A white four-door sedan from behind, with Nate driving and Alethia beside him."""
    s = Wide(92, 66, 1, True); cx, cy = 46, 62
    white, shade, low, hi = "#ece9f0", "#c3bccf", "#8f86a3", "#ffffff"
    L = lambda y: round(lean * (cy - y) / 40)  # the body leans into a lane change
    P = lambda pts, col: s.poly([(cx + x + L(cy + y), cy + y) for x, y in pts], col)
    for a in (-35, 21): s.rect(cx + a, cy - 9, 14, 11, "#14121e")
    P([(-30, -36), (30, -36), (22, -59), (-22, -59)], INK); P([(-28, -36), (28, -36), (21, -58), (-21, -58)], white)
    P([(-20, -58), (20, -58), (19, -56), (-19, -56)], hi)
    P([(-24, -38), (24, -38), (18, -54), (-18, -54)], INK); P([(-23, -39), (23, -39), (17, -53), (-17, -53)], "#6f7ba6")
    P([(-17, -53), (-4, -53), (-12, -39), (-23, -39)], "#8995bb")
    for who, dx in (("na", -11), ("al", 11)):  # the backs of their heads through the rear window
        im = front("A", who, True); n = len(HEADS["A"][who].strip("\n").split("\n")) + 1
        im = im.crop((0, 0, im.width, n)).resize((13, 14), Image.NEAREST); s.im.paste(im, (cx + dx - 6 + L(cy - 46), cy - 52), im)
    P([(-23, -40), (23, -40), (24, -38), (-24, -38)], INK)
    R = lambda x, y, w, h, col: s.rect(cx + x + L(cy + y + h), cy + y, w, h, col)
    R(-40, -34, 80, 27, INK); R(-38, -37, 76, 4, INK)
    R(-39, -33, 78, 24, white); R(-37, -36, 74, 4, hi); R(-39, -20, 78, 2, shade); R(-39, -14, 78, 5, shade); R(-30, -32, 60, 1, shade)
    R(-46, -36, 5, 4, INK); R(41, -36, 5, 4, INK); R(-45, -35, 4, 2, white); R(41, -35, 4, 2, white)  # mirrors
    for a in (-38, 23): R(a, -29, 15, 7, "#8f1f2c"); R(a + 1, -28, 13, 5, "#ff4a4a")
    R(-36, -27, 5, 2, "#ffc0b0"); R(31, -27, 5, 2, "#ffc0b0")
    R(-11, -29, 22, 9, low); R(-10, -28, 20, 7, "#f8f4e8")
    x0 = cx - 7 + L(cy - 22)
    s.sign("N", x0, cy - 27, "#33406e"); s.sign("A", x0 + 11, cy - 27, "#33406e")
    for a, b, w in ((5, 0, 1), (8, 0, 1), (5, 1, 4), (5, 2, 4), (6, 3, 2)): s.rect(x0 + a, cy - 27 + b, w, 1, "#e8455a")
    R(-41, -10, 82, 6, INK); R(-40, -9, 80, 4, low); R(26, -5, 5, 2, "#5a5468")
    return s.im


def beams():
    im = Image.new("RGBA", (130, 60)); px = im.load()
    for y in range(60):
        k = (60 - y) / 60
        for x in range(130):
            if any(abs(x - 65 - c - d * k * 6) < 7 + 12 * k for c, d in ((-26, -1), (26, 1))): px[x, y] = (255, 240, 189, 26 + 13 * int(3 * (1 - k)))
    return im


# ------------------------------------------------------------------ things on the ground, drawn at size t
def canvas(w, h): s = Wide(int(w) + 2, int(h) + 2, 4, True); return s, int(w) // 2 + 1, int(h)


def tree(t):
    k = size_of(t); s, x, y = canvas(46 * k, 46 * k); s.tree(x, y, k, ["#4a2c44", "#8c4440", "#cf7440"], "#2a1c2e"); return s.im, x, y


def pine(t):
    k = size_of(t); s, x, y = canvas(36 * k, 46 * k); s.pine(x, y, k, "#33304c", "#8a5560"); return s.im, x, y


def lamp(t):
    k = size_of(t); s, x, y = canvas(34 * k, 46 * k); cy = y - 36 * k
    for r, a in ((13, 26), (9, 40), (5, 60)):
        g = Image.new("RGBA", s.im.size); ImageDraw.Draw(g).ellipse((x - r * k, cy - r * k, x + r * k, cy + r * k), fill=(255, 197, 110, a)); s.im = Image.alpha_composite(s.im, g)
    s.d = ImageDraw.Draw(s.im)
    s.rect(x - .7 * k, cy, max(1, 1.4 * k), 36 * k, INK); s.rect(x - 2.5 * k, cy - 3 * k, 5 * k, 5 * k, "#fff0bd"); s.rect(x - 3 * k, cy - 4 * k, 6 * k, max(1, k), INK)
    return s.im, x, y


def cone(t):
    q = .3 + 1.7 * t; s, x, y = canvas(16 * q, 18 * q)
    s.rect(x - 7 * q, y - 2 * q, 14 * q, 3 * q, "#b8431c"); s.poly([(x - 5 * q, y - 2 * q), (x + 5 * q, y - 2 * q), (x, y - 17 * q)], "#ff7a2e"); s.rect(x - 3 * q, y - 9 * q, 6 * q, 3 * q, WHITE)
    return s.im, x, y


def spikes(t):
    q = half_road(t) * 2 / 3 * .42; s, x, y = canvas(2 * q + 4, 12 + 16 * t)
    base = y - 3 - 3 * t; s.rect(x - q, base, 2 * q, 3 + 3 * t, "#23202e")
    for i in range(6): a = x - q + q * i / 3; s.poly([(a, base), (a + q / 3, base), (a + q / 6, base - 4 - 10 * t)], "#d8dce8")
    return s.im, x, y


def barrier(t):
    q = .3 + 1.7 * t; s, x, y = canvas(32 * q, 20 * q)
    for a in (-11, 9): s.rect(x + a * q, y - 14 * q, 2 * q, 14 * q, "#2a2636")
    for i in range(6): s.rect(x + (-15 + i * 5) * q, y - 17 * q, 5 * q + .5, 7 * q, WHITE if i % 2 else "#e8402e")
    return s.im, x, y


WHITE = "#ffffff"

# ------------------------------------------------------------------ town
TALL = 2.4  # facade pixels for each unit of height


class Facade(Wide):
    """The street side of a building, drawn flat. Lit parts are added after the dusk tint so that they glow."""
    def __init__(s, height, wall, seed):
        super().__init__(104, round(height * TALL), seed); s.height, s.wall, s.lit = height, wall, []
        s.rect(0, 0, s.W, s.H, wall)

    def light(s, x, y, w, h, col=LIT): s.lit.append((x, y, w, h, col))

    def brickwork(s, y0, y1):
        for y in range(y0, y1, 4):
            for x in range(y % 8, s.W, 11): s.rect(x, y, 5, 1, mix(s.wall, "#000000", .16))

    def finish(s):
        s.im = Image.blend(s.im, Image.new("RGB", s.im.size, DUSK), .34); s.d = ImageDraw.Draw(s.im)
        for x, y, w, h, col in s.lit: s.rect(x, y, w, h, col)
        return s


def words(s, text, y, col, big=2):
    """A centered sign, in letters `big` times their own size."""
    w = sum(len(LETTERS[c]) // 5 + 1 for c in text) - 1; x = (s.W - w * big) // 2
    for ch in text:
        g = LETTERS[ch]; n = len(g) // 5
        for i, c in enumerate(g):
            if c == "#": s.light(x + i % n * big, y + i // n * big, big, big, col)
        x += (n + 1) * big


def shop(name, wall, trim, awning, glow=LIT, height=27, upstairs=True, seed=1):
    s = Facade(height, wall, seed); H = s.H; s.brickwork(4, H)
    s.rect(0, 0, 104, 4, trim); s.rect(0, 4, 104, 1, mix(trim, "#000000", .3))
    if upstairs:
        for i, x in enumerate((8, 30, 64, 86)):
            s.rect(x - 1, 8, 12, 12, trim); s.rect(x, 9, 10, 10, "#4c5470")
            if (i + seed) % 3: s.light(x, 9, 10, 10, "#ffd27a"); s.light(x + 4, 9, 1, 10, "#a5794c")
    top = H - 41
    s.rect(3, top, 98, 14, mix(awning, "#000000", .45)); words(s, name, top + 2, "#fff4d6")
    for i in range(14): s.rect(3 + i * 7, H - 27, 7, 7, awning if i % 2 else "#efe6d8")
    s.rect(3, H - 20, 98, 1, mix(awning, "#000000", .5))
    for x, w in ((6, 34), (64, 34)):
        s.rect(x - 1, H - 19, w + 2, 16, trim); s.light(x, H - 18, w, 13, glow); s.light(x + w // 2, H - 18, 1, 13, mix(glow, "#5a3a30", .6))
        for i in range(4): s.light(x + 3 + i * 8, H - 9, 4, 4, s.r.choice(["#c4694a", "#7a5a8c", "#5d8a72", "#b98a3c"]))
    s.rect(46, H - 20, 12, 20, trim); s.light(48, H - 18, 8, 16, mix(glow, WHITE, .3)); s.light(55, H - 10, 1, 3, "#5a3a30")
    return s.finish()


def diner():
    s = Facade(21, "#b9c3d6", 6); H = s.H
    s.rect(0, 0, 104, 3, "#e8eef6"); s.light(0, 5, 104, 2, "#ff5c8a"); s.light(0, 19, 104, 1, "#5ce0e8")
    s.rect(0, 7, 104, 12, "#3a2f5a"); words(s, "DINER", 8, "#ffe27a")
    for i in range(7):
        x = 4 + i * 14
        if i != 3: s.rect(x - 1, 22, 13, 15, "#e8eef6"); s.light(x, 23, 11, 13, "#ffe7ae"); s.light(x + 2, 31, 7, 5, "#d8484a")
    s.rect(45, 22, 14, H - 22, "#e8eef6"); s.light(47, 24, 10, H - 25, "#fff0c8"); s.rect(0, H - 9, 104, 2, "#d8484a"); s.rect(0, H - 5, 104, 2, "#8791a8")
    s.rect(45, H - 9, 14, 9, "#e8eef6"); s.light(47, H - 9, 10, 8, "#fff0c8")
    return s.finish()


def apartments(wall, trim, height, balconies, seed):
    s = Facade(height, wall, seed); H = s.H; s.brickwork(5, H)
    s.rect(0, 0, 104, 5, trim); s.rect(0, 5, 104, 1, mix(trim, "#000000", .3))
    y = 11
    while y < H - 34:
        for i in range(6):
            x = 6 + i * 16; s.rect(x - 1, y - 1, 12, 15, trim); s.rect(x, y, 10, 13, "#46506e")
            if s.r.random() < .55: s.light(x, y, 10, 13, s.r.choice([LIT, "#ffd27a", "#ffe9b8"])); s.light(x + 5, y, 1, 13, "#a5794c")
            if balconies and i in (1, 4): s.rect(x - 3, y + 14, 16, 1, INK); [s.light(x - 3 + j * 3, y + 9, 1, 6, "#2a2438") for j in range(6)]
        y += 22
    s.rect(0, H - 27, 104, 2, trim); s.rect(36, H - 23, 32, 3, "#4a5a86")
    s.rect(42, H - 20, 20, 20, trim); s.light(44, H - 18, 7, 17, "#fff0c8"); s.light(53, H - 18, 7, 17, "#fff0c8")
    for x in (8, 22, 72, 86): s.light(x, H - 19, 9, 10, LIT if x in (8, 86) else "#46506e")
    return s.finish()


def building(face, side, t, part, blade=None):
    """Puts one slice of a flat facade beside the road in perspective. The anchor is the slice's near corner at
    ground level. Slices let a long building slide off the screen bit by bit as the car passes it."""
    slices = ROAD["building"]["slices"]; long = ROAD["building"]["length"] / slices
    z = ahead(t); far = t_at(z + long); k = size_of(t); tall = face.height
    wide, height = curb(t) - curb(far), tall * k; end = max(0, min(30 * k, 170 - curb(t))) if part == 0 else 0  # the end wall that faces the driver, up to the screen's edge
    im = Image.new("RGBA", (int(wide + end + 9 * k) + 6, int(height + 3 * k) + 5)); px = im.load(); ax = int(wide) + 3 + int(6 * k) if side > 0 else im.width - 4 - int(wide) - int(6 * k); ay = im.height - 2
    tex = face.im.resize((max(3, min(face.W, round(wide * 1.6))), max(3, min(face.H, round(height)))), Image.BOX); tp = tex.load()
    for i in range(int(wide) + 3):  # one screen column at a time, reaching a little behind the next slice
        tt = (curb(t) - i - 15) / 172; zz = ahead(tt); u = min(.999, max(0, (part + min(.999, max(0, (zz - z) / long))) / slices))
        base, h = 104 * (tt - t), tall * size_of(tt); col = min(tex.width - 1, int((1 - u if side > 0 else u) * tex.width))
        for j in range(int(h)):
            y = int(ay + base - j)
            if 0 <= y < im.height: px[ax - side * i, y] = tp[col, tex.height - 1 - int(j / h * tex.height)] + (255,)
    if end < 1 and not (part == 0 and blade): return im, ax, ay
    d = ImageDraw.Draw(im); wall = mix(mix(face.wall, "#000000", .32), DUSK, .36)
    x0, x1 = (ax + 1, ax + int(end)) if side > 0 else (ax - int(end), ax - 1)
    if end >= 1:
        d.rectangle((x0, ay - int(height) + 1, x1, ay), fill=wall); d.rectangle((x0, ay - int(height) + 1, x1, ay - int(height) + max(1, int(k))), fill=mix(wall, WHITE, .18))
    for row in range(int(tall // 11) if end >= 1 else 0):
        for c in (6, 17):
            wx, wy = ax + side * int(c * k), ay - int((tall - 5 - row * 11) * k); w, h = max(1, int(4.5 * k)), max(1, int(5.5 * k))
            d.rectangle((min(wx, wx + side * w), wy, max(wx, wx + side * w), wy + h), fill="#e9b56c" if (row * 2 + c + tall) % 5 < 2 else mix(wall, "#000000", .3))
    if blade and k > .4:  # a sign hanging out over the sidewalk at roof height, facing the driver
        name, col = blade; w, h, by = max(3, int(11 * k)), max(3, int(5.5 * k)), ay - int((tall + 1) * k); bx = ax - side * w if side > 0 else ax + 1
        d.rectangle((bx - 1, by - 1, bx + w, by + h), fill=INK); d.rectangle((bx, by, bx + w - 1, by + h - 1), fill=col)
        long = sum(len(LETTERS[c]) // 5 + 1 for c in name) - 1
        if w >= long + 2 and h >= 7:
            s = Wide(1, 1); s.im, s.d = im, d; s.sign(name, bx + (w - long) // 2, by + (h - 5) // 2, "#fff4d6")
        else: d.rectangle((bx + w // 5, by + h // 2, bx + w - 1 - w // 5, by + h // 2 + int(k)), fill="#fff4d6")
    return im, ax, ay


def town():
    return {
        "pizza": (shop("PIZZA", "#a5503a", "#e6cfa6", "#c8352f", seed=1), ("PIZZA", "#c8352f")),
        "books": (shop("BOOKS", "#5d7185", "#e8e0cc", "#2f5a8c", seed=2), ("BOOKS", "#2f5a8c")),
        "cafe": (shop("CAFE", "#c9a27a", "#6b4a38", "#5a7a4a", "#ffd58a", 24, seed=3), ("CAFE", "#5a7a4a")),
        "market": (shop("MARKET", "#d8c7a4", "#7a5a48", "#3f8a5a", "#fff0c0", 22, False, seed=5), ("MARKET", "#3f8a5a")),
        "tacos": (shop("TACOS", "#d88a4a", "#f3e2bd", "#b8452f", "#ffe08a", 23, seed=7), ("TACOS", "#e0a030")),
        "toys": (shop("TOYS", "#8a6a9c", "#f0e0d0", "#d8648a", seed=8), ("TOYS", "#d8648a")),
        "diner": (diner(), ("DINER", "#c8447a")),
        "homes_a": (apartments("#96493a", "#e6cfa6", 56, True, 11), None),
        "homes_b": (apartments("#b7a58c", "#f0e8d8", 47, False, 12), None),
        "homes_c": (apartments("#6a5a68", "#cfc0b0", 64, True, 13), None),
    }


# ------------------------------------------------------------------ the dorm from Level 3
def dorm():
    s = Wide(330, 92, 7, True); nc.lights.clear(); nc.dorm(s)
    im = Image.blend(s.im.convert("RGB"), Image.new("RGB", s.im.size, "#241a46"), .33).convert("RGBA"); im.putalpha(s.im.getchannel("A")); d = ImageDraw.Draw(im)
    nc.shine(d); nc.lights.clear()
    return im


def draw(save, out):
    save(sky(), "dusk_sky"); save(hills(), "dusk_hills"); save(beams(), "headlights")
    for name, lean in (("car", 0), ("car_left", -4), ("car_right", 4)): save(sedan(lean), name)
    made = {}
    for i, t in enumerate(sizes()):
        for name, fn in (("tree", tree), ("pine", pine), ("lamp", lamp), ("cone", cone), ("spikes", spikes), ("barrier", barrier)): made[f"{name}_{i}"] = fn(t)
    for name, (face, blade) in town().items():
        for i, t in enumerate(sizes()):
            for side, tag in ((-1, "left"), (1, "right")):
                for part in range(ROAD["building"]["slices"]): made[f"{name}_{tag}{part}_{i}"] = building(face, side, t, part, blade)
    full = dorm()
    for i in range(ROAD["sizes"]["count"]):  # the last size is exactly as large as in Level 3
        k = .1 * 10 ** (i / (ROAD["sizes"]["count"] - 1)); im = full if k > .999 else full.resize((round(full.width * k), round(full.height * k)), Image.BOX)
        if k < .999: im.putalpha(im.getchannel("A").point(lambda a: 255 if a > 110 else 0))
        made[f"dorm_{i}"] = (im, round(im.width * 155 / full.width), round(im.height * 90 / full.height))
    # trim the empty edges, so that the game can scale by the exact height of what is drawn
    for name, (im, ax, ay) in made.items():
        l, top, r, b = im.getbbox(); made[name] = (im.crop((l, top, r, b)), ax - l, ay - top)
    # pack everything into one sheet, tallest first
    W = 4096; x = y = row = 0; spots = {}
    for name, (im, ax, ay) in sorted(made.items(), key=lambda m: -m[1][0].height):
        if x + im.width > W: x, y, row = 0, y + row + 1, 0
        spots[name] = (x, y); x += im.width + 1; row = max(row, im.height)
    sheet = Image.new("RGBA", (W, y + row)); frames = {}
    for name, (im, ax, ay) in made.items():
        sheet.paste(im, spots[name]); box = {"x": spots[name][0], "y": spots[name][1], "w": im.width, "h": im.height}
        frames[name] = {"frame": box, "pivot": {"x": round(ax / im.width, 4), "y": round(ay / im.height, 4)}}
    save(sheet, "road")
    with open(os.path.join(out, "road.json"), "w", encoding="utf-8") as f: json.dump({"frames": frames, "meta": {"image": "road.png"}}, f, separators=(",", ":"))
