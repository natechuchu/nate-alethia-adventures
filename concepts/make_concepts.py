"""Draws the pixel-art concepts. Run: python concepts/make_concepts.py
A = storybook, B = arcade, C = moonlit. Output goes to concepts/img."""
import math, os, random
from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "img")
os.makedirs(OUT, exist_ok=True)


def rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def mix(a, b, t):
    a, b = (rgb(x) if isinstance(x, str) else x for x in (a, b))
    return tuple(round(p + (q - p) * t) for p, q in zip(a[:3], b[:3]))


# ---------------------------------------------------------------- characters
SKIN = {"s": "#f0bd95", "S": "#d3946f", "b": "#e8937c", "m": "#a9503f", "w": "#fff8ee"}
AL = dict(SKIN, h="#6b3f26", H="#94603a", n="#4a2919", e="#7b451f", E="#2f180d",
          t="#2b2932", T="#1d1b23", j="#2c3d6b", J="#1f2c50", k="#e9e4da", K="#a49d92", g="#ffcf3f")
NA = dict(SKIN, s="#edc094", S="#cf9669", h="#24212b", H="#454254", n="#15131b", e="#15131b", E="#15131b",
          t="#f7f5ef", T="#cfd0d8", j="#86b4dc", J="#6391bd", k="#e9e4da", K="#8d8a90")

HEADS = {
    "A": {"al": """
.........
.........
.........
.........
....hhhhh
...hhHhhh
..hhHhhhn
..hhHhhhs
..hhhhhss
..hhhhsss
..hhhssss
..shwEEss
..shweess
..shbbsss
..ghsssss
..ghssssm
...hsssss
...hnhhSS""", "na": """
.........
.........
.........
.........
....hhhhh
...hhhHhh
..hhhHhhh
..hhhHhhs
..hhhhhss
..hhhhsss
..hhnnsss
..hswEEss
..hsweess
..ssbbsss
...ssssss
...sssssm
....sssss
.......SS"""},
    "B": {"al": """
.....hh
....hhH
....hhh
...hhhh
..hhhHH
.hhhhhh
.hhhhss
.hhssss
.hswEss
.hseess
.ssbsss
..ssssm
...ssss""", "na": """
.......
.......
.......
...hhhh
..hhHhh
.hhHhhs
.hhhhss
.hhhsss
.hswEss
.hseess
.ssbsss
..ssssm
...ssss"""},
    "C": {"al": """
.....hhh
....hhhH
....hhhh
.....nnn
....hhhh
...hhhHH
...hhhhs
...hhsss
...hssss
...hsEss
...hsess
...ssbss
....sssm
....ssss
......SS
......SS""", "na": """
........
........
........
....hhhh
...hhHhh
...hhHhh
...hhhhs
...hhhss
...hhsss
...hhEss
...hsess
...ssbss
....sssm
....ssss
......SS
......SS"""},
}
SIDE = {
    "A": {"al": """
..................
..................
..................
......hhhhhh......
....hhhHHhhhh.....
...hhhHhhhhhhh....
...hhHhhhHhhhhh...
...hhHhhHhhhhss...
...hhhhHhhhhsss...
...hhhHhhhhssss...
...nhhhhhhhssss...
.hhhnhhSsshsEss...
hHHhnhsSsshEsEss..
hHhnhnsggshbbssS..
nhhHHhsggshbssm...
hHHhhn.ssshsmmS...
.hhhn...ssHsss....
........SSHS......""", "na": """
..................
..................
..................
......hhhhhh......
....hhhhHHhhh.....
...hhhHHhhhhhh....
...hhHhhhhhhhhh...
...hhhhhhhhhhhh...
...hhhhhhhhhshh...
...hhhhhhhhsssh...
...hhhhhhsssnns...
...hhhhSsssswEs...
...nhhSsssssweS...
....nhssssbbsss...
.....sssssssss....
......ssssssmm....
.......sssssss....
........SSS......."""},
    "B": {"al": """
..hhh.........
.hhHhh........
.hhhhh........
..hhhhhhh.....
..hhHHHhhh....
.hhhhhhhhhh...
.hhhhhhhsss...
.hhhhhsssss...
.hhhhssswEs...
.hhSsssseeS...
..hsssbbsss...
...ssssssm....
....sssss.....""", "na": """
..............
..............
..............
...hhhhhh.....
..hhHHhhhh....
.hhHhhhhhhh...
.hhhhhhhhsh...
.hhhhhhhssh...
.hhhhssswEs...
.nhSsssseeS...
..hsssbbsss...
...ssssssm....
....sssss....."""},
    "C": {"al": """
.hhhh...........
hhHhhh..........
hhhhhn..........
.hhhnhhhh.......
...hhHHhhh......
...hHhhhhhh.....
...hhhhhhss.....
...hhhhhsss.....
...hhhssssss....
...hhSsssEs.....
....hssssess....
....hsssbss.....
.....sssssm.....
......ssss......
.......SS.......
.......SS.......""", "na": """
................
................
................
.....hhhhh......
...hhHHhhhh.....
...hHhhhhhh.....
...hhhhhhhh.....
...hhhhhhsh.....
...hhhhssss.....
...hhSsssEs.....
...nhssssess....
....hsssbss.....
.....sssssm.....
......ssss......
.......SS.......
.......SS......."""},
}
BODY = {
    "A": [("....ttttt", 1), ("...tttttt", 1), ("..ttttttt", 2), ("..ttTtttt", 2), ("..ssTtttt", 4),
          ("..ss.jjjj", 1), ("....jjjjj", 2), ("....jjjj.", 6), ("....JJJJ.", 1), ("...kkkkk.", 1), ("...KKKKK.", 1)],
    "B": [("..ttttt", 1), (".tttttt", 1), (".tTtttt", 1), (".s.tttt", 2), ("...jjjj", 2), ("...jjj.", 2), ("..kkkk.", 1)],
    "C": [("....tttt", 1), ("...ttttt", 1), ("..tttttt", 2), ("..tTtttt", 2), ("..sTtttt", 6), ("..s.jjjj", 2),
          ("....jjjj", 2), ("....jjj.", 13), ("....kkk.", 1), ("...kkkk.", 1)],
}
# torso width, torso height, leg height, leg width, stride
SPEC = {"A": (8, 11, 11, 4, 4), "B": (6, 5, 5, 3, 2), "C": (6, 13, 18, 3, 6)}
OUTLINE = {"A": "#2d1a26", "B": "#0f0c16", "C": "#7d76c4"}


def paint(rows, pal, outline):
    w, h = max(map(len, rows)), len(rows)
    im = Image.new("RGBA", (w + 2, h + 2))
    for y, r in enumerate(rows):
        for x, c in enumerate(r):
            if c != ".":
                im.putpixel((x + 1, y + 1), rgb(pal[c]) + (255,))
    if outline:
        src = im.copy()
        for y in range(h + 2):
            for x in range(w + 2):
                if not src.getpixel((x, y))[3] and any(
                        0 <= x + a < w + 2 and 0 <= y + b < h + 2 and src.getpixel((x + a, y + b))[3]
                        for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                    im.putpixel((x, y), rgb(outline) + (255,))
    return im


SHADE = {"t": "T", "j": "J", "s": "S", "h": "n"}


def front(style, who, back=False):
    half = HEADS[style][who].strip("\n").split("\n")
    n = len(half)
    if back:
        half = ["".join("h" if c in "sbmweESn" and i < n - 1 else c for c in r) for i, r in enumerate(half)]
    top = len(half)
    for r, k in BODY[style]:
        half += [r] * k
    alethia = style == "A" and who == "al"
    if alethia and not back:  # V-neck
        half[top:top + 4] = ["...httsss", "...ttttss", "..tttttss", "..tttttts"]
    rows = []
    for r in half:
        full = list(r + r[::-1])
        i = max((i for i, c in enumerate(full) if c != "."), default=None)
        if i is not None:
            full[i] = SHADE.get(full[i], full[i])
        rows.append("".join(full))
    if alethia and back:  # round, coiled low bun at the nape
        coil = ("..nnnnnn..", ".nhHHhhhn.", "nhHhhnHHhn", "nHhhnHhhhn", "nhhnHhhHhn", ".nhhhhHhn.", "..nnnnnn..")
        for y, c in enumerate(coil, 12):
            q = list(rows[y])
            for x, v in enumerate(c, 4):
                if v != ".":
                    q[x] = v
            rows[y] = "".join(q)
    return paint(rows, AL if who == "al" else NA, OUTLINE[style])


def soften(im, rows):
    """Lightens the outline where it only touches skin, so that a small nose doesn't look like a spike."""
    ink = rgb(OUTLINE["A"]) + (255,); skin = {rgb(AL[c]) + (255,) for c in "sSbm"}; src = im.copy()
    for y in range(rows):
        for x in range(im.width):
            if src.getpixel((x, y)) != ink:
                continue
            near = [src.getpixel((x + a, y + b)) for a in (-1, 0, 1) for b in (-1, 0, 1) if 0 <= x + a < im.width and 0 <= y + b < im.height]
            near = {c for c in near if c[3] and c != ink}
            if near and near <= skin:
                im.putpixel((x, y), rgb("#9a5a4a") + (255,))


def side(style, who, flip=False, arm="swing", stride=None):
    head = SIDE[style][who].strip("\n").split("\n")
    head = ["...." + q + "...." for q in head]  # room for a raised arm
    tw, th, lh, lw, st = SPEC[style]
    st = st if stride is None else stride
    W = len(head[0]); y0 = len(head); H = y0 + th + lh + 2
    g = [list(r) for r in head] + [["."] * W for _ in range(H - y0)]
    x0 = W // 2 - tw // 2

    def put(x, y, c):
        if 0 <= x < W and 0 <= y < H:
            g[y][x] = c
    for d, c in ((-1, "J"), (1, "j")):  # legs mid-stride
        for i in range(lh):
            off = round(d * st * i / lh)
            for k in range(lw):
                put(x0 + tw // 2 - lw // 2 + off + k, y0 + th + i, c)
        bx = x0 + tw // 2 - lw // 2 + d * st
        for k in range(lw + 1):
            put(bx + k, H - 2, "k"); put(bx + k, H - 1, "K" if style != "B" else "k")
    for y in range(th):
        for x in range(tw):
            if y or 0 < x < tw - 1:
                put(x0 + x, y0 + y, "T" if x < 2 else "t")
    aw = 2 if style != "C" else 2
    for i in range(th if arm == "swing" else 0):  # near arm
        c = "T" if i < th * .4 else "s"
        for k in range(aw):
            put(x0 + tw // 2 - 1 + k + round(i * .25), y0 + 1 + i, c)
    if arm == "hold":  # forearms out in front, ready for a ball
        for i in range(8):
            for k in range(aw + 1):
                put(x0 + tw // 2 - 1 + i, y0 + 3 + k + round(i * .25), "T" if i < 3 else "s")
    if arm == "up":
        n = round(th * .8)
        for i in range(n):
            c = "T" if i < n * .4 else "s"
            for k in range(aw + 1):
                put(x0 + tw - 2 + i, y0 + 1 + k - round(i * .75), c)
    if style == "A" and who == "al":  # V-neck, and the end of the loose strand
        for dx, dy in ((2, 0), (3, 0), (1, 1), (2, 1), (1, 2)):
            put(x0 + tw - dx, y0 + dy, "s")
        put(14, y0, "h")
    im = paint(["".join(r) for r in g], AL if who == "al" else NA, OUTLINE[style])
    if style == "A" and who == "al":
        soften(im, y0 + 5)
    return im.transpose(Image.FLIP_LEFT_RIGHT) if flip else im


# ------------------------------------------------------------------ canvas
BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]


class Scene:
    """Coordinates are always 320x180; style B draws them at half size."""

    def __init__(s, style, seed=3):
        s.style, s.u = style, .5 if style == "B" else 1
        s.W, s.H = int(320 * s.u), int(180 * s.u)
        s.im = Image.new("RGB", (s.W, s.H)); s.d = ImageDraw.Draw(s.im)
        s.r = random.Random(seed)

    def c(s, *v): return [int(math.floor(x * s.u)) for x in v]

    def rect(s, x, y, w, h, col):
        a, b, e, f = s.c(x, y, x + w, y + h)
        s.d.rectangle((a, b, max(a, e - 1), max(b, f - 1)), fill=col)

    def ell(s, cx, cy, rx, ry, col): s.d.ellipse(s.c(cx - rx, cy - ry, cx + rx, cy + ry), fill=col)

    def poly(s, pts, col): s.d.polygon([tuple(s.c(*p)) for p in pts], fill=col)

    def line(s, x1, y1, x2, y2, col, w=1): s.d.line(s.c(x1, y1, x2, y2), fill=col, width=max(1, int(w * s.u)))

    def grad(s, y0, y1, cols):
        """Vertical bands; dithered except in the flat arcade style."""
        a, b = s.c(y0, y1); n = len(cols) - 1
        for y in range(max(a, 0), min(b, s.H)):
            t = (y - a) / max(1, b - a) * n
            for x in range(s.W):
                th = .5 if s.style == "B" else (BAYER[y % 4][x % 4] + .5) / 16
                s.im.putpixel((x, y), rgb(cols[min(n, int(t) + (t % 1 > th))]))

    def tint(s, inside, col, k):
        """Blend a colour where inside(x, y) returns a strength 0..1."""
        px = s.im.load(); col = rgb(col)
        for y in range(s.H):
            for x in range(s.W):
                v = inside(x / s.u, y / s.u)
                if v > 0:
                    v = math.ceil(v * 4) / 4 * k
                    px[x, y] = mix(px[x, y], col, min(1, v))

    def glow(s, cx, cy, r, col, k=.5, ry=None):
        ry = ry or r
        s.tint(lambda x, y: 1 - math.hypot((x - cx) / r, (y - cy) / ry), col, k)

    def cone(s, x, y, ang, spread, length, col, k=.6):
        def f(px, py):
            d = math.hypot(px - x, py - y)
            a = abs((math.atan2(py - y, px - x) - ang + math.pi) % (2 * math.pi) - math.pi)
            return (1 - d / length * .7) if d < length and a < spread else 0
        s.tint(f, col, k)

    def ridge(s, base, amp, col, seed, peak=None, rough=1.0):
        r = random.Random(seed); ph = [r.uniform(0, 6.3) for _ in range(5)]
        pts = [(-2, 182)]
        for x in range(-2, 324, 2):
            y = base - amp * (.5 * math.sin(x / 47 + ph[0]) + .3 * math.sin(x / 21 + ph[1]) + .14 * rough * math.sin(x / 7 + ph[2]))
            if peak:
                y -= max(0, peak[1] * (1 - abs(x - peak[0]) / peak[2]))
            pts.append((x, y))
        s.poly(pts + [(324, 182)], col)

    def stars(s, n, ymax, cols):
        for _ in range(n):
            x, y = s.r.randrange(320), s.r.randrange(int(ymax))
            s.rect(x, y, 1, 1, s.r.choice(cols))

    def cloud(s, x, y, k, col, shade):
        for dx, dy, r in ((-14, 3, 8), (-3, -3, 11), (11, 1, 9), (20, 4, 6)):
            s.ell(x + dx * k, y + dy * k + 2 * k, r * k, r * k * .8, shade)
        for dx, dy, r in ((-14, 3, 8), (-3, -3, 11), (11, 1, 9), (20, 4, 6)):
            s.ell(x + dx * k, y + dy * k, r * k, r * k * .72, col)
        s.rect(x - 20 * k, y + 4 * k, 44 * k, 5 * k, col)

    def tree(s, x, y, k, cols, trunk):
        s.rect(x - 2 * k, y - 16 * k, 4 * k, 16 * k, trunk)
        for i, col in enumerate(cols):
            q = 1 - i * .24
            for dx, dy, r in ((-8, -20, 9), (8, -21, 9), (0, -29, 11), (0, -18, 9)):
                s.ell(x + (dx * q - i * 2) * k, y + (dy - i * 2.5) * k, r * q * k, r * q * k * .9, col)
        if s.style != "B":
            for _ in range(int(26 * k)):
                a, q = s.r.uniform(0, 6.3), s.r.uniform(.3, 1)
                s.rect(x + math.cos(a) * 15 * q * k, y + (-23 + math.sin(a) * 13 * q) * k, 2, 1, s.r.choice(cols))

    def pine(s, x, y, k, col, hi):
        for i in range(4):
            w, t = (5 + i * 3.2) * k, y - (34 - i * 7) * k
            s.poly([(x, t - 6 * k), (x - w, t + 8 * k), (x + w, t + 8 * k)], col)
            s.line(x, t - 5 * k, x - w * .7, t + 5 * k, hi)
        s.rect(x - 1.5 * k, y - 5 * k, 3 * k, 6 * k, mix(col, "#000000", .3))

    def put(s, sp, x, y):
        """Feet-centre anchor."""
        a, b = s.c(x, y)
        s.im.paste(sp, (a - sp.width // 2, b - sp.height + 1), sp)

    def shadow(s, x, y, w, k=.35):
        s.tint(lambda a, b: 1 if ((a - x) / w) ** 2 + ((b - y) / (w * .28)) ** 2 < 1 else 0, "#0a0716", k)

    def windows(s, x, y, w, h, dx, dy, ww, wh, lit, off, p):
        yy = y
        while yy + wh <= y + h:
            xx = x
            while xx + ww <= x + w:
                s.rect(xx, yy, ww, wh, lit if s.r.random() < p else off); xx += dx
            yy += dy

    def save(s, name):
        k = 4 if s.u == 1 else 8
        s.im.resize((s.W * k, s.H * k), Image.NEAREST).save(f"{OUT}/{name}.png", optimize=True)


def pal(style, a, b, c): return {"A": a, "B": b, "C": c}[style]


# ------------------------------------------------------------------ level 1
def ball(s, x, y, r=5):
    s.ell(x, y, r, r, "#7a2f12"); s.ell(x, y, r - 1, r - 1, "#e8772e")
    s.line(x - r + 1, y, x + r - 1, y, "#7a2f12"); s.line(x, y - r + 1, x, y + r - 1, "#7a2f12")
    s.rect(x - 2, y - 3, 1, 1, "#ffc07a")


def hoop(s, x, y, board, trim, pole, ground):
    s.rect(x + 17, y - 6, 4, ground - y + 6, pole)
    s.rect(x + 10, y - 2, 9, 3, pole)
    s.rect(x + 7, y - 27, 5, 34, trim); s.rect(x + 8, y - 26, 3, 32, board)
    s.rect(x - 11, y + 2, 19, 3, "#e8502e")
    for i in range(5):
        s.line(x - 10 + i * 4, y + 5, x - 7 + i * 2.6, y + 17, "#ffffff")
    for i in range(3):
        s.line(x - 9 + i, y + 8 + i * 4, x + 6 - i, y + 8 + i * 4, "#e6e6ee")
    # rail with arrows, to show that the hoop moves
    for i in range(6):
        s.rect(x + 24, y - 34 + i * 12, 2, 5, trim)
    s.poly([(x + 21, y - 36), (x + 29, y - 36), (x + 25, y - 43)], trim)
    s.poly([(x + 21, y + 36), (x + 29, y + 36), (x + 25, y + 43)], trim)


def level1(st):
    s = Scene(st)
    if st == "A":
        s.grad(0, 122, ["#4b3b72", "#8a4f83", "#d56f73", "#f59d62", "#ffd08a"])
        s.ell(96, 92, 19, 19, "#ffe9b0"); s.glow(96, 92, 70, "#ffd890", .45)
        for x, y, k in ((60, 34, 1), (228, 26, 1.3), (150, 55, .7)):
            s.cloud(x, y, k, "#f3a07c", "#b8637d")
        s.ridge(112, 10, "#8d5277", 4); s.ridge(122, 9, "#693f66", 8)
        for x in range(-4, 330, 27):
            s.tree(x, 137, 1.05 + s.r.random() * .3, ["#4b3150", "#7a4250", "#b05f4b"], "#33213a")
        for x in range(0, 320, 40): s.rect(x, 98, 2, 40, "#3a2a45")
        for x in range(-40, 330, 7):
            s.line(x, 138, x + 38, 100, "#59405c"); s.line(x, 100, x + 38, 138, "#59405c")
        s.rect(0, 98, 320, 2, "#3a2a45")
        s.grad(138, 180, ["#b7644b", "#96503f", "#7a4038"])
        line, g = "#ffdcae", 138
    elif st == "B":
        s.grad(0, 140, ["#3fa9f5", "#6cc4fb", "#a5e2ff"])
        s.ell(40, 30, 15, 15, "#ffe14d")
        for x, y, k in ((110, 32, 1.3), (210, 22, 1), (292, 66, .8)): s.cloud(x, y, k, "#ffffff", "#c8ecff")
        for x, w, h, col in ((0, 52, 62, "#ff8a5c"), (50, 40, 84, "#ffc94d"), (88, 60, 52, "#f26d85"), (146, 44, 74, "#5cc8b0"),
                             (188, 54, 58, "#ff9f5c"), (240, 40, 88, "#8a7be0"), (278, 44, 60, "#ffc94d")):
            s.rect(x, 138 - h, w, h, col); s.rect(x, 138 - h, w, 4, mix(col, "#ffffff", .4))
            s.windows(x + 8, 148 - h, w - 12, h - 18, 14, 16, 6, 8, "#fff6c2", mix(col, "#20203a", .5), .4)
        s.rect(0, 126, 320, 12, "#3aa655"); s.rect(0, 126, 320, 3, "#6fd66f")
        s.rect(0, 138, 320, 42, "#2f7fd1"); s.rect(0, 160, 320, 20, "#e2593b")
        line, g = "#ffffff", 138
    else:
        s.grad(0, 140, ["#0d0b2b", "#1b1550", "#3a2378", "#6d3493"])
        s.stars(90, 90, ["#ffffff", "#b8b4ff", "#7f78c9"])
        s.ell(60, 34, 15, 15, "#fff3d6"); s.ell(66, 30, 13, 13, "#17124a"); s.glow(58, 36, 46, "#b9a4ff", .3)
        x = -4
        for layer, col, lo, hi in ((0, "#2b1f63", 50, 86), (1, "#191343", 24, 62)):
            x = -6
            while x < 320:
                w, h = s.r.randrange(18, 36), s.r.randrange(lo, hi)
                s.rect(x, 140 - h, w, h, col)
                s.windows(x + 3, 144 - h, w - 4, h - 6, 5, 7, 2, 3, s.r.choice(["#ffd27a", "#ff8fc6", "#7fe3ff"]), mix(col, "#000000", .15), .33)
                x += w + s.r.randrange(0, 4)
        s.rect(0, 128, 320, 12, "#0e0b2a"); s.rect(0, 127, 320, 2, "#8c6bd8")
        s.grad(140, 180, ["#37296e", "#261c54", "#1a143f"])
        pts = [(x, 60 + 20 * math.sin((x % 107) / 107 * math.pi)) for x in range(0, 330, 5)]
        for a, b in zip(pts, pts[1:]): s.line(*a, *b, "#120e33")
        for p in pts[1::3]:
            s.glow(p[0], p[1] + 3, 11, "#ffd27a", .6); s.rect(p[0] - 1, p[1] + 1, 3, 4, "#fff1c4")
        line, g = "#7fe3ff", 140
    s.rect(0, g + 4, 320, 2, line)
    s.line(214, g + 5, 176, 180, line, 2); s.line(302, g + 5, 320, 160, line, 2)
    if st == "C": s.glow(254, 88, 62, "#ff8fc6", .3)
    hoop(s, 250, 80, pal(st, "#fff1dc", "#ffffff", "#e9e4ff"), pal(st, "#8a3a3a", "#e2593b", "#ff8fc6"), pal(st, "#3a2a45", "#3b3b58", "#0e0b2a"), g + 6)
    for i in range(1, 9):  # dotted shot arc
        t = i / 9; s.rect(134 + 100 * t, 118 - 172 * t * (1 - t) - 46 * t, 2, 2, line)
    for x, w, sp in ((116, 13, side(st, "al", arm="up")), (66, 13, side(st, "na"))):
        s.shadow(x, 168, w); s.put(sp, x, 169)
    ball(s, 180, 54, 6 if st == "B" else 5)
    s.save(f"1{st}")


# ------------------------------------------------------------------ level 2
def bubble(s, x, y, w, h, col, ink, kind):
    e = pal(s.style, "#4a2b48", "#1b1830", mix(col, "#ffffff", .45))
    s.rect(x + 2, y, w - 4, h, e); s.rect(x, y + 2, w, h - 4, e)
    s.poly([(x + 5, y + h - 2), (x + 15, y + h - 2), (x + 5, y + h + 6)], e)
    q = 2 if s.style == "B" else 1
    s.rect(x + 1 + q, y + q, w - 2 - 2 * q, h - 2 * q, col); s.rect(x + q, y + 1 + q, w - 2 * q, h - 2 - 2 * q, col)
    s.poly([(x + 7, y + h - 3), (x + 12, y + h - 3), (x + 7, y + h + 2)], col)
    cy = y + h / 2
    if kind == "dots":
        for i in range(3): s.rect(x + w / 2 - 8 + i * 6, cy - 2, 4, 4, ink)
    elif kind == "heart":
        s.ell(x + w / 2 - 3, cy - 2, 3, 3, "#ff5c7a"); s.ell(x + w / 2 + 3, cy - 2, 3, 3, "#ff5c7a")
        s.poly([(x + w / 2 - 6, cy), (x + w / 2 + 6, cy), (x + w / 2, cy + 6)], "#ff5c7a")
    else:
        s.rect(x + 6, cy - 4, w - 12, 2, ink); s.rect(x + 6, cy + 1, w - 20, 2, ink)


def level2(st):
    s = Scene(st, 7)
    if st == "A":
        s.grad(0, 150, ["#5f86b8", "#93aec4", "#e3c7a6", "#ffd9a0"])
        for x, y, k in ((250, 26, 1.4), (150, 62, .9), (20, 74, .8)): s.cloud(x, y, k, "#ffeed2", "#e0b79c")
        s.ridge(126, 8, "#9d9a9c", 5); s.ridge(136, 6, "#7c8276", 9)
        # brick hall with clock tower
        s.rect(88, 92, 148, 56, "#a9553f"); s.rect(88, 92, 148, 3, "#f1dfc0")
        for y in range(97, 146, 4):
            for x in range(90 + (y % 8), 234, 9): s.rect(x, y, 4, 1, "#96483a")
        s.poly([(82, 93), (242, 93), (228, 78), (96, 78)], "#5b4a57")
        s.windows(97, 102, 132, 38, 15, 21, 7, 13, "#ffe9a8", "#5c4a62", .5)
        s.rect(146, 52, 32, 96, "#b9614a"); s.poly([(142, 53), (182, 53), (162, 26)], "#5b4a57")
        s.ell(162, 68, 8, 8, "#f1dfc0"); s.line(162, 68, 162, 63, "#4a2b48"); s.line(162, 68, 166, 69, "#4a2b48")
        s.rect(153, 122, 18, 26, "#f1dfc0"); s.rect(156, 126, 12, 22, "#5a3340")
        for x in (24, 60, 262, 302): s.tree(x, 152, 1.35, ["#8a4a34", "#c9713a", "#eda24c"], "#4a3038")
        s.grad(148, 180, ["#93a457", "#768d4c", "#5c7443"])
        s.poly([(150, 148), (174, 148), (214, 180), (110, 180)], "#dcb98f")
        for _ in range(60): s.rect(s.r.randrange(320), s.r.randrange(150, 180), 2, 1, s.r.choice(["#e08a3e", "#b8c46c", "#5c7443"]))
    elif st == "B":
        s.grad(0, 146, ["#ff9ecb", "#ffb9d6", "#ffd6e3", "#fff0e0"])
        for x, y, k in ((274, 44, 1.5), (160, 84, 1)): s.cloud(x, y, k, "#ffffff", "#ffc4dd")
        for x, w, h, col in ((0, 56, 48, "#7d6be0"), (60, 60, 64, "#38b6a5"), (124, 70, 44, "#ff7f66"), (198, 54, 66, "#4a90e8"), (256, 64, 50, "#ffc23d")):
            s.rect(x, 148 - h, w, h, col)
            s.poly([(x - 4, 150 - h), (x + w + 4, 150 - h), (x + w / 2, 128 - h)], mix(col, "#2a1b4a", .4))
            s.windows(x + 10, 158 - h, w - 16, 20, 18, 20, 10, 12, "#fff3a8", "#fff3a8", 1)
            s.rect(x + w / 2 - 6, 130, 12, 18, mix(col, "#2a1b4a", .5))
        s.rect(0, 146, 320, 34, "#54c45e"); s.rect(0, 146, 320, 4, "#93ea7a"); s.rect(0, 162, 320, 18, "#ffdf9a")
        for x in range(0, 320, 32): s.rect(x, 162, 2, 18, "#eabf73")
    else:
        s.grad(0, 150, ["#10103a", "#1f2160", "#3f3a8c", "#7a5aa8"])
        s.stars(110, 120, ["#ffffff", "#c3c8ff", "#8088d8"])
        s.ell(270, 38, 20, 20, "#fdf1d8"); s.ell(264, 34, 4, 4, "#e4d3bd"); s.ell(277, 44, 5, 5, "#e4d3bd"); s.glow(270, 38, 66, "#d9c8ff", .35)
        s.ridge(126, 10, "#3a347c", 5); s.ridge(140, 8, "#282560", 6)
        for x, w, h in ((14, 74, 60), (214, 92, 52)):
            s.rect(x, 148 - h, w, h, "#1b1a4a"); s.rect(x, 148 - h, w, 2, "#6a60b8")
            s.windows(x + 7, 156 - h, w - 10, h - 16, 12, 14, 6, 8, "#ffd88a", "#2d2b6a", .45)
        for x in (110, 192): s.pine(x, 152, 1.3, "#15153f", "#4b4a96")
        s.grad(148, 180, ["#2c3670", "#1f2757", "#151a42"])
        for x in (100, 206):
            s.rect(x, 116, 2, 40, "#0b0c2a"); s.rect(x - 3, 111, 8, 7, "#fff0bd"); s.glow(x + 1, 115, 30, "#ffd88a", .55); s.glow(x + 1, 158, 34, "#ffd88a", .35, 9)
    # Nate drifting overhead on his own cloud
    ny = 48
    s.put(front(st, "na"), 66, ny + (6 if st != "C" else 14))
    s.cloud(64, ny + (4 if st != "C" else 12), 1.15, pal(st, "#fff6e4", "#ffffff", "#c9c4ff"), pal(st, "#e0b79c", "#ff9ecb", "#7d78cc"))
    cols = pal(st, ["#fff4df", "#8fbf8a", "#7fa9d6"], ["#ffffff", "#5cdb6a", "#46a6ff"], ["#8f7bff", "#ff7fc0", "#58c8f0"])
    ink = pal(st, "#4a2b48", "#1b1830", "#ffffff")
    for i, (x, y, w, k) in enumerate(((112, 48, 36, "text"), (208, 30, 28, "dots"), (170, 92, 26, "heart"), (258, 86, 38, "text"), (32, 100, 28, "dots"), (228, 124, 26, "heart"))):
        for j in (1, 2, 3): s.rect(x + 6 + (j * 7) % 13, y - 4 - j * 5, 1, 4, mix(cols[i % 3], "#ffffff", .4))
        if st == "C": s.glow(x + w / 2, y + 9, 27, cols[i % 3], .5)
        bubble(s, x, y, w, 18, cols[i % 3], ink, k)
    s.shadow(148, 172, 13); s.put(side(st, "al"), 148, 173)
    s.save(f"2{st}")


# ------------------------------------------------------------------ level 3
def level3(st):
    s = Scene(st, 11)
    grass, dark, light = pal(st, ("#4c6350", "#405544", "#5d7659"), ("#2f8f6b", "#277d5e", "#3aa67a"), ("#1c2b52", "#17234a", "#26396a"))
    path, pd, pl = pal(st, ("#a5806a", "#8a6759", "#b99278"), ("#c9a2e8", "#a67fcc", "#dcbcf5"), ("#4a4a84", "#3c3b72", "#5a5b98"))
    s.rect(0, 0, 320, 180, grass)
    if st == "B":
        for x in range(0, 320, 16):
            for y in range(0, 180, 16):
                if (x + y) // 16 % 2: s.rect(x, y, 16, 16, dark)
    else:
        for _ in range(420): s.rect(s.r.randrange(320), s.r.randrange(180), 2, 1, s.r.choice([dark, light]))
    routes = pal(st, [(0, 78, 320, 26), (92, 78, 24, 102), (214, 0, 24, 104)], [(0, 64, 176, 32), (144, 64, 32, 96), (144, 128, 176, 32)],
                 [(0, 84, 320, 24), (130, 40, 62, 112)])
    for x, y, w, h in routes: s.rect(x - 2, y - 2, w + 4, h + 4, pd)
    for x, y, w, h in routes:
        s.rect(x, y, w, h, path)
        if st == "B":
            for a in range(x, x + w, 16):
                for b in range(y, y + h, 16): s.rect(a, b, 14, 2, pl)
        else:
            for b in range(y, y + h, 5):
                for a in range(x + (b % 2) * 5, x + w - 5, 10): s.rect(a, b, 5, 1, s.r.choice([pd, pl]))
    # library (top left) and dorm (bottom right)
    wall, roof, trim = pal(st, ("#a5553f", "#59434f", "#efdcbc"), ("#ff8a5c", "#c94f4f", "#fff2c9"), ("#342f6e", "#1c1a47", "#a99cff"))
    lx, ly = 8, 6
    s.rect(lx, ly, 104, 30, roof); s.rect(lx, ly + 26, 104, 36, wall); s.rect(lx, ly + 26, 104, 3, trim)
    for i in range(6): s.rect(lx + 14 + i * 15, ly + 32, 4, 30, trim)
    s.poly([(lx + 8, ly + 28), (lx + 96, ly + 28), (lx + 52, ly + 10)], trim); s.poly([(lx + 20, ly + 25), (lx + 84, ly + 25), (lx + 52, ly + 13)], wall)
    s.rect(lx + 46, ly + 40, 12, 22, "#ffdf91")
    dx, dy = 236, pal(st, 112, 66, 110)
    s.rect(dx, dy, 78, 24, roof); s.rect(dx, dy + 20, 78, 40, wall); s.rect(dx, dy + 20, 78, 2, trim)
    s.windows(dx + 6, dy + 26, 70, 26, 14, 15, 8, 9, "#ffdf91", "#2a2748", .6)
    s.rect(dx + 32, dy + 42, 14, 18, "#ffdf91"); s.rect(dx + 38, dy + 42, 1, 18, roof)

    def bush(x, y, k=1):
        c1, c2, c3 = pal(st, ("#2c4433", "#3f6141", "#64864f"), ("#12543f", "#1f9d55", "#7be05f"), ("#0f1a3c", "#1f3a62", "#3f6a92"))
        for a, b, r in ((-9, 0, 8), (0, -4, 10), (10, 0, 8)): s.ell(x + a * k, y + b * k + 2, r * k, r * k * .8, c1)
        for a, b, r in ((-9, -1, 7), (0, -5, 9), (10, -1, 7)): s.ell(x + a * k, y + b * k, r * k, r * k * .7, c2)
        for a, b in ((-10, -4), (-2, -9), (9, -4), (3, -4)): s.rect(x + a * k, y + b * k, 3, 2, c3)
    for x, y in pal(st, ((60, 128), (150, 66), (142, 122), (190, 54), (188, 126), (268, 62), (300, 66), (38, 166), (150, 164)),
                    ((36, 116), (68, 116), (100, 116), (196, 104), (196, 76), (200, 172), (232, 172), (116, 172), (190, 30), (222, 30)),
                    ((44, 126), (84, 74), (112, 128), (212, 74), (214, 128), (246, 70), (290, 72), (30, 160), (90, 164))): bush(x, y, 1.05)
    if st == "C":  # fountain plaza
        s.ell(161, 96, 25, 17, "#2b2a60"); s.ell(161, 94, 23, 15, "#8a86d8"); s.ell(161, 95, 19, 11, "#3f7fc0"); s.ell(161, 90, 5, 4, "#c9e8ff")
        for a in (-9, 9): s.line(161, 84, 161 + a, 94, "#dff4ff")
    elif st == "A":
        for x, y in ((140, 104), (196, 74)):
            s.rect(x, y, 22, 4, "#6b4636"); s.rect(x, y + 5, 22, 3, "#4f3229"); s.rect(x + 1, y + 8, 2, 4, "#33222a"); s.rect(x + 19, y + 8, 2, 4, "#33222a")
        s.tree(290, 58, 1.3, ["#2c3d36", "#45603f", "#6d7f48"], "#33222a")
    else:
        for x in (208, 240, 272): s.rect(x, 44, 24, 14, "#4a90e8"); s.rect(x, 44, 24, 4, "#8cc4ff")
    # darkness, then lights
    s.tint(lambda x, y: 1, pal(st, "#1a1838", "#16104a", "#070720"), pal(st, .46, .42, .42))
    lamps = pal(st, ((128, 76), (246, 78), (84, 112)), ((136, 60), (184, 124)), ((122, 80), (200, 80)))
    for x, y in lamps:
        s.glow(x, y + 4, 38, "#ffc56e", .45, 26); s.rect(x, y - 18, 2, 24, "#1a1524"); s.rect(x - 3, y - 23, 8, 6, "#fff0bd")
    s.glow(lx + 52, ly + 62, 32, "#ffdf91", .4, 15); s.glow(dx + 39, dy + 60, 32, "#ffdf91", .4, 15)
    beam = pal(st, "#ffe7a0", "#fff36b", "#e6f4ff")
    cops = pal(st, ((232, 100, math.pi * .97), (104, 168, -1.2)), ((166, 150, -1.45), (292, 152, math.pi * .98)), ((248, 102, math.pi * .98), (176, 142, -2.6)))
    for x, y, a in cops: s.cone(x, y - 14, a, .27, 92, beam, .66)

    def cop(x, y, flip):
        q = [r for r in (".HHHHHH.", "HHHYYHHH", "HHHHHHHH", ".ssssss.", ".sEssEs.", ".ssssss.", "..ssss..", ".uuuuuu.", "uuuYuuuu",
                         "uuuuuuuu", "s.uuuu.s", "..bbbb..", "..pppp..", "..pppp..", "..p..p..", "..p..p..", ".kk..kk.")]
        im = paint(q, {"H": "#2a4aa0", "Y": "#ffd54a", "s": "#e0a981", "E": "#1a1524", "u": "#3f66c4", "b": "#1a1524", "p": "#27386f", "k": "#14121e"}, OUTLINE[st] or "#0a0a24")
        if st != "B": im = im.resize((int(im.width * 1.5), int(im.height * (2.2 if st == "C" else 1.7))), Image.NEAREST)
        s.put(im, x, y)
    for x, y, a in cops: cop(x, y, False)
    ax, ay = pal(st, (62, 126), (100, 118), (52, 128))
    s.put(front(st, "na"), ax - 24, ay - 4); s.put(front(st, "al"), ax, ay)
    b = pal(st, 9, 5, 13); bush(ax - 24, ay - 1 - b, 1.35); bush(ax + 3, ay + 3 - b, 1.35); bush(ax - 11, ay + 4 - b, 1.35)
    s.save(f"3{st}")


# ------------------------------------------------------------------ level 4
def level4(st):
    s = Scene(st, 5)
    hz = 72
    if st == "A":
        s.grad(0, hz + 4, ["#2a2350", "#56386f", "#a4527a", "#ec8a68"]); s.stars(30, 34, ["#ffe9c8", "#c9a4c4"])
        s.ridge(72, 14, "#5b3a68", 3); s.ridge(78, 9, "#40294f", 6); s.rect(0, hz + 6, 320, 120, "#3d3a40")
        ground, road, edge, dash = ("#4d4540", "#43394a"), "#574a5c", "#d9a066", "#ffd98a"
    elif st == "B":
        s.grad(0, hz + 4, ["#2a2f9e", "#4a52d6", "#7f7ff0"]); s.stars(26, 50, ["#ffffff"])
        s.ell(256, 24, 13, 13, "#fff3b0")
        ground, road, edge, dash = ("#2fae72", "#27a067"), "#4d4a78", "#ffffff", "#ffe14d"
    else:
        s.grad(0, hz + 4, ["#0b0a26", "#1c1450", "#4a2080", "#b03a94"]); s.stars(60, 50, ["#ffffff", "#9d8cff"])
        x = -6
        while x < 320:
            w, h = s.r.randrange(12, 26), s.r.randrange(12, 34) + max(0, 34 - abs(x - 160) * .4)
            s.rect(x, hz + 4 - h, w, h, "#1a1246")
            s.windows(x + 2, hz + 8 - h, w - 3, h - 5, 4, 5, 2, 2, s.r.choice(["#ff7fc0", "#58e0f0", "#ffd27a"]), "#2a1c60", .4); x += w + 1
        ground, road, edge, dash = ("#171038", "#1d1546"), "#28204f", "#ff5cb0", "#58e0f0"
    y0 = hz + 4
    z = lambda y: (y - y0) / (180 - y0)  # 0 at horizon, 1 at the bottom
    for y in range(y0, 180):
        t = z(y); band = int(6 / (t + .09)) % 2
        s.rect(0, y, 320, 1, ground[band])
        hw = 9 + 150 * t; s.rect(160 - hw - 5 * t - 1, y, 2 * hw + 10 * t + 2, 1, edge); s.rect(160 - hw, y, 2 * hw, 1, mix(road, "#000000", .07 * band))
        if int(9 / (t + .12)) % 2:
            for k in (-1, 1): s.rect(160 + k * hw / 3 - 1.5 * t, y, 1 + 3 * t, 1, dash)
    lane = lambda k, t: 160 + k * (9 + 150 * t) * 2 / 3
    Y = lambda t: y0 + t * (180 - y0)
    # roadside, far to near
    for t in (.05, .1, .18, .3, .5, .8):
        for d in (-1, 1):
            x, k = 160 + d * (9 + 150 * t + 16 + 60 * t), .25 + 2.1 * t
            if st == "A": s.tree(x, Y(t), k, ["#4a2c44", "#8c4440", "#cf7440"], "#2a1c2e")
            elif st == "B":
                col = ["#ff8a5c", "#ffc94d", "#f26d85", "#5cc8b0"][int(t * 20 + d) % 4]; w = 26 * k
                s.rect(x - w / 2 + d * 9 * k, Y(t) - 20 * k, w, 20 * k, col)
                s.poly([(x - w * .6 + d * 9 * k, Y(t) - 19 * k), (x + w * .6 + d * 9 * k, Y(t) - 19 * k), (x + d * 9 * k, Y(t) - 34 * k)], mix(col, "#2a1b4a", .5))
                s.rect(x - 3 * k + d * 9 * k, Y(t) - 14 * k, 7 * k, 7 * k, "#fff3a8")
            else:
                s.rect(x, Y(t) - 40 * k, 1.5 * k, 40 * k, "#0b0a26"); s.rect(x - (8 * k if d > 0 else 0), Y(t) - 41 * k, 9 * k, 2 * k, "#0b0a26")
                lx = x - d * 6 * k; s.glow(lx, Y(t) - 38 * k, 13 * k, "#ff7fc0", .7); s.rect(lx - 2 * k, Y(t) - 39 * k, 4 * k, 2 * k, "#fff0f8")
    # obstacles
    def cone(k, t):
        x, y, q = lane(k, t), Y(t), .3 + 1.7 * t
        s.rect(x - 7 * q, y - 2 * q, 14 * q, 3 * q, "#b8431c"); s.poly([(x - 5 * q, y - 2 * q), (x + 5 * q, y - 2 * q), (x, y - 17 * q)], "#ff7a2e")
        s.rect(x - 3 * q, y - 9 * q, 6 * q, 3 * q, "#ffffff")
    def spikes(k, t):
        x, y, q = lane(k, t), Y(t), 2 * (9 + 150 * t) / 3 * .42
        s.rect(x - q, y, 2 * q, 3 + 3 * t, "#23202e"); n = 6
        for i in range(n):
            a = x - q + 2 * q * i / n; s.poly([(a, y), (a + 2 * q / n, y), (a + q / n, y - 5 - 13 * t)], "#d8dce8")
    def barrier(k, t):
        x, y, q = lane(k, t), Y(t), .3 + 1.7 * t
        for a in (-11, 9): s.rect(x + a * q, y - 14 * q, 2 * q, 14 * q, "#2a2636")
        for i in range(6): s.rect(x + (-14 + i * 5) * q, y - 17 * q, 5 * q, 7 * q, "#ffffff" if i % 2 else "#e8402e")
    barrier(1, .16); cone(-1, .13); spikes(0, .3); cone(1, .52)
    # open-top car, seen from behind, with both of them in it
    cx, cy = 160, 174; body, hi, dk = pal(st, ("#b8473f", "#e07a5a", "#7a2c34"), ("#ffc23d", "#ffe28a", "#d98a1e"), ("#3a86c8", "#8fe0ff", "#1f4a80"))
    s.cone(cx - 22, cy - 30, -1.62, .16, 62, "#fff0bd", .3); s.cone(cx + 22, cy - 30, -1.52, .16, 62, "#fff0bd", .3)
    s.shadow(cx, cy, 48, .5)
    s.poly([(cx - 30, cy - 36), (cx + 30, cy - 36), (cx + 25, cy - 55), (cx - 25, cy - 55)], "#1c1a2c")
    s.poly([(cx - 27, cy - 37), (cx + 27, cy - 37), (cx + 23, cy - 53), (cx - 23, cy - 53)], mix("#8fb4d8", body, .2))
    for who, dx in (("na", -14), ("al", 14)):
        im = front(st, who, True); n = len(HEADS[st][who].strip("\n").split("\n")) + 6
        im = im.crop((0, 0, im.width, n)); s.put(im, cx + dx, cy - 27)
    s.rect(cx - 40, cy - 28, 80, 22, dk); s.rect(cx - 38, cy - 31, 76, 20, body); s.rect(cx - 34, cy - 31, 68, 3, hi)
    s.rect(cx - 36, cy - 23, 13, 6, "#ff4a4a"); s.rect(cx + 23, cy - 23, 13, 6, "#ff4a4a"); s.rect(cx - 34, cy - 22, 5, 2, "#ffc0b0"); s.rect(cx + 25, cy - 22, 5, 2, "#ffc0b0")
    s.rect(cx - 11, cy - 22, 22, 9, "#f4f1e6"); s.rect(cx - 8, cy - 19, 16, 3, "#4a4660")
    s.rect(cx - 41, cy - 10, 82, 5, mix(dk, "#000000", .25)); s.rect(cx - 36, cy - 5, 14, 8, "#14121e"); s.rect(cx + 22, cy - 5, 14, 8, "#14121e")
    if st == "C": s.glow(cx - 30, cy - 20, 20, "#ff4a4a", .4); s.glow(cx + 30, cy - 20, 20, "#ff4a4a", .4)
    s.save(f"4{st}")


# ------------------------------------------------------------------ level 5
def bear(s, x, y, k, d, m, l, w):
    """Gummy bear, feet at (x, y)."""
    parts = ((-14, -62, 7, 7), (14, -62, 7, 7), (0, -50, 19, 16), (0, -24, 20, 22), (-21, -30, 7, 10), (21, -30, 7, 10), (-12, -5, 10, 8), (12, -5, 10, 8))
    for a, b, p, q in parts: s.ell(x + a * k, y + b * k, p * k + 1.5, q * k + 1.5, d)
    for a, b, p, q in parts: s.ell(x + a * k, y + b * k, p * k - .5, q * k - .5, m)
    for a, b, p, q in ((-14, -62, 3, 3), (14, -62, 3, 3), (0, -22, 13, 15), (0, -45, 9, 6), (-12, -4, 5, 4), (12, -4, 5, 4)): s.ell(x + a * k, y + b * k, p * k, q * k, l)
    for a, b, p, q in ((-12, -57, 5, 3), (-14, -34, 3, 7), (-23, -34, 2, 4), (7, -60, 2, 2)): s.ell(x + a * k, y + b * k, p * k, q * k, w)
    e = "#23101f"
    for a in (-8, 8):
        s.ell(x + a * k, y - 51 * k, 2.6 * k, 3 * k, e); s.rect(x + a * k - 1, y - 53 * k, 1.5, 1.5, "#ffffff")
        s.line(x + a * 1.55 * k, y - (60 if s.u < 1 else 58) * k, x + a * .45 * k, y - (57 if s.u < 1 else 55) * k, e, 2)
    s.ell(x, y - 47 * k, 3 * k, 2 * k, e); s.line(x - 5 * k, y - 40 * k, x, y - 42 * k, e, 1.5); s.line(x, y - 42 * k, x + 5 * k, y - 40 * k, e, 1.5)


def level5(st):
    s = Scene(st, 21)
    if st == "A":
        s.grad(0, 150, ["#6f8fbf", "#a9b4cc", "#f3c5a8", "#ffe2ac"]); s.ell(120, 76, 15, 15, "#fff4cc"); s.glow(120, 76, 66, "#fff0c0", .45)
        s.cloud(50, 26, 1.2, "#fff0dc", "#e3bfb4"); s.cloud(196, 20, .8, "#fff0dc", "#e3bfb4")
        for b, a, c, sd in ((98, 12, "#a9b3cc", 3), (112, 13, "#8297ba", 5), (128, 12, "#617ca3", 8), (146, 10, "#486382", 9)): s.ridge(b, a, c, sd)
        rock, rl, rd, top = "#8b8078", "#b9aa98", "#5f5659", "#7c8f4e"
        for x in (18, 52, 88, 120): s.pine(x, 178, 1.2, "#2f4a4a", "#54705a")
        cols = ("#8f1f38", "#e0455a", "#ff8a8a", "#ffe0dc")
    elif st == "B":
        s.grad(0, 180, ["#35b0f0", "#6fd0fa", "#b4ecff"]); s.ell(34, 30, 14, 14, "#ffe14d")
        for x, y, k in ((110, 28, 1.3), (206, 44, .9), (60, 92, 1)): s.cloud(x, y, k, "#ffffff", "#c4ecff")
        for px, h, w, c in ((60, 96, 90, "#7f9bf0"), (180, 122, 120, "#6480e0")):
            s.poly([(px - w, 180), (px + w, 180), (px, 180 - h)], c); s.poly([(px - w * .22, 180 - h * .78), (px - w * .07, 180 - h * .7), (px + w * .05, 180 - h * .79), (px + w * .22, 180 - h * .78), (px, 180 - h)], "#ffffff")
        s.ridge(160, 9, "#2fa866", 4)
        rock, rl, rd, top = "#c98a55", "#eab57c", "#8f5638", "#5cd65a"; cols = ("#137a3e", "#2fd060", "#94f58a", "#efffe0")
    else:
        s.grad(0, 180, ["#0a0b2c", "#151a52", "#2c2f7c", "#5a4c9c"]); s.stars(120, 130, ["#ffffff", "#b8c4ff", "#7880cc"])
        for i, c in enumerate(("#3fe0b0", "#58a8ff", "#b070ff")):  # aurora
            s.tint(lambda x, y, i=i: max(0, 1 - abs(y - (34 + i * 13 + 12 * math.sin(x / 42 + i))) / 13), c, .42)
        for b, a, c, sd in ((112, 14, "#34367e", 3), (132, 13, "#252765", 5)): s.ridge(b, a, c, sd)
        for x, y, k in ((30, 160, 1.7), (100, 168, 1.9), (170, 164, 1.6)): s.cloud(x, y, k, "#8f8cd8", "#5f5cae")
        rock, rl, rd, top = "#3b3a72", "#7d7cc0", "#232250", "#5cc8c0"; cols = ("#8a1f7a", "#ff5cb8", "#ffa8dc", "#fff0fa")

    def slab(x, y, w, h):
        j = lambda a: s.r.uniform(-a, a)
        if st == "B":
            s.rect(x, y, w, h, rd); s.rect(x + 2, y, w - 4, h - 4, rock); s.rect(x, y, w, 6, top); s.rect(x, y, w, 2, "#a8f58a")
            for i in range(int(w // 14)): s.rect(x + 6 + i * 14, y + 11, 6, 4, rl)
            return
        s.poly([(x, y), (x + w, y), (x + w - 5 + j(2), y + h * .6), (x + w * .7, y + h), (x + w * .25, y + h - 2), (x + 3, y + h * .55)], rd)
        s.poly([(x + 1, y), (x + w - 5, y), (x + w - 10, y + h * .5), (x + w * .55, y + h * .8), (x + 6, y + h * .45)], rock)
        s.poly([(x + 1, y), (x + w * .6, y), (x + w * .45, y + h * .3), (x + 6, y + h * .34)], rl)
        for i in range(int(w // 13)): s.line(x + 9 + i * 13, y + 5, x + 6 + i * 13 + j(3), y + h * .55, rd)
        s.rect(x - 1, y - 1, w + 2, 3, top)
        for i in range(int(w // 3)): s.rect(x + i * 3 + 1, y + 2, 1, s.r.randrange(1, 4), top)
    # summit with the bear, then climbing ledges
    s.poly([(206, 82), (320, 82), (320, 180), (176, 180), (188, 140)], rd); s.poly([(212, 84), (320, 84), (320, 180), (196, 180), (204, 136)], rock)
    if st != "B":
        for _ in range(26):
            x, y = s.r.randrange(208, 312), s.r.randrange(94, 172); w = s.r.randrange(8, 24)
            s.poly([(x, y), (x + w, y - 3), (x + w - 3, y + 6), (x + 3, y + 8)], s.r.choice([rl, rd, mix(rock, rl, .4)]))
    else:
        for y in range(98, 176, 18):
            for x in range(212 + (y % 4) * 4, 316, 26): s.rect(x, y, 12, 6, s.r.choice([rl, rd]))
    s.rect(203, 81, 120, 5, top)
    if st == "C": s.glow(272, 46, 66, "#ff5cb8", .5)
    slab(-6, 158, 84, 30); slab(92, 136, 46, 22); slab(152, 108, 40, 21)
    bear(s, 270, 82, 1.03, *cols)
    sp = side(st, "al", arm="up"); s.put(sp, 122, 137); s.put(side(st, "na"), 42, 159)
    s.save(f"5{st}")


# -------------------------------------------------------- character line-ups
def lineup(st):
    """Front, walking and back views of both, on a plain ground."""
    bg, fl = pal(st, ("#f0c69a", "#c98f6c"), ("#8fdcff", "#4fae62"), ("#6f66b4", "#3f3880"))
    im = Image.new("RGB", (1280, 640), bg); d = ImageDraw.Draw(im); d.rectangle((0, 520, 1280, 640), fill=fl)
    x = 40
    for who in ("al", "na"):
        for i, sp in enumerate((front(st, who), side(st, who), front(st, who, True))):
            q = {"A": 11, "B": 16, "C": 9}[st] if i == 0 else {"A": 6, "B": 9, "C": 6}[st]
            b = sp.resize((sp.width * q, sp.height * q), Image.NEAREST)
            cx = x + (130, 335, 500)[i]
            d.rectangle((cx - b.width // 3, 572, cx + b.width // 3, 582), fill=mix(fl, "#000000", .25))
            im.paste(b, (cx - b.width // 2, 580 - b.height), b)
        x += 620
    im.save(f"{OUT}/characters_{st}.png", optimize=True)


if __name__ == "__main__":
    for st in "ABC":
        lineup(st)
        for f in (level1, level2, level3, level4, level5): f(st)
    print("drew", len(os.listdir(OUT)), "images")
