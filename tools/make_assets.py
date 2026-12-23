"""Draws every game image into public/assets. Run: npm run assets"""
import os, random, sys
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "concepts"))
from make_concepts import front, mix, paint, side  # noqa: E402

OUT = os.path.join(ROOT, "public", "assets")
os.makedirs(OUT, exist_ok=True)
NAVY, RED, WHITE = "#14264f", "#c8202f", "#ffffff"


def save(im, name): im.save(os.path.join(OUT, name + ".png"), optimize=True)


def lu_logo(w, h):
    """The LU logo, traced from tools/reference/lu_logo.png into w x h flat-colored pixels."""
    src = Image.open(os.path.join(ROOT, "tools", "reference", "lu_logo.png")).convert("RGBA")
    flat = Image.new("RGBA", (src.width + 2, src.height + 2), WHITE); flat.paste(src, (1, 1), src)
    flat = flat.convert("RGB")
    clear = (0, 255, 0)
    ImageDraw.floodfill(flat, (0, 0), clear, thresh=90)
    inks = {clear: None, (255, 255, 255): WHITE, (153, 0, 0): "#a30d14", (0, 20, 100): "#0a1c62"}
    near = lambda p: min(inks, key=lambda c: sum((i - j) ** 2 for i, j in zip(p, c)))
    names = list(inks)
    px = [names.index(near(p)) for p in flat.get_flattened_data()]
    box = [i for i, v in enumerate(px) if v]
    xs, ys = [i % flat.width for i in box], [i // flat.width for i in box]
    x0, x1, y0, y1 = min(xs), max(xs) + 1, min(ys), max(ys) + 1
    out = Image.new("RGBA", (w, h))
    for y in range(h):
        for x in range(w):
            n = [0] * 4
            for sy in range(y0 + (y1 - y0) * y // h, max(y0 + (y1 - y0) * (y + 1) // h, 1)):
                for sx in range(x0 + (x1 - x0) * x // w, x0 + (x1 - x0) * (x + 1) // w):
                    n[px[sy * flat.width + sx]] += 1
            # thin white lines would vanish in a plain majority vote
            v = max(range(4), key=lambda i: n[i] * (1.5 if i == 1 else 1))
            if v:
                out.putpixel((x, y), tuple(int(inks[names[v]][i:i + 2], 16) for i in (1, 3, 5)) + (255,))
    return out


def gym():
    im = Image.new("RGB", (320, 180), "#e9e6df"); d = ImageDraw.Draw(im)
    R = lambda x, y, w, h, c: d.rectangle((x, y, x + w - 1, y + h - 1), fill=c)
    rnd = random.Random(4)
    # ceiling: white steel trusses and hanging lights
    R(0, 0, 320, 24, "#c9c7c6")
    for y in (4, 12, 20): R(0, y, 320, 1, "#a9a8ad")
    for x in range(-10, 330, 10):
        d.line((x, 4, x + 5, 12), fill="#b6b4b7"); d.line((x + 5, 12, x + 10, 4), fill="#b6b4b7")
    for x in range(-160, 480, 40): d.line((160 + (x - 160) * .7, 23, x, 0), fill="#dedcd9")
    for x in (28, 88, 216, 280):
        R(x, 13, 18, 3, "#fffdf2"); R(x - 1, 12, 20, 1, "#8f8e96"); R(x + 2, 16, 14, 1, "#f4efda")
    # upper wall with windows
    R(0, 24, 320, 34, "#dcd8d0"); R(0, 24, 320, 1, "#a9a6a6")
    for x in (12, 40, 68, 228, 256, 284):
        R(x, 30, 22, 15, "#8e98a8"); R(x + 1, 31, 20, 13, "#bcd8e8"); R(x + 11, 31, 1, 13, "#8e98a8")
        d.line((x + 4, 42, x + 9, 32), fill="#dff0f6")
    # second-floor running track; the railing is a separate picture, in front of the runner
    R(0, 55, 320, 11, "#a9493f"); R(0, 55, 320, 1, "#7f332f")
    for y in (58, 62): R(0, y, 320, 1, "#e3b5a4")
    # the track turning toward us at both ends, so it reads as a loop
    for s in (0, 1):
        X = lambda x: 319 - x if s else x
        d.polygon([(X(0), 55), (X(14), 55), (X(0), 78)], fill="#a9493f")
        d.line((X(9), 55, X(0), 69), fill="#e3b5a4"); d.line((X(5), 55, X(0), 62), fill="#e3b5a4")
    # balcony edge, and the shadow under it
    R(0, 66, 320, 7, NAVY); R(0, 66, 320, 1, "#3a5590"); R(0, 72, 320, 1, "#0c1836")
    for s in (0, 1):
        X = lambda x: 319 - x if s else x
        d.polygon([(X(14), 66), (X(14), 72), (X(0), 91), (X(0), 82)], fill="#1c3266"); d.line((X(14), 66, X(0), 82), fill="#3a5590")
    # lower wall, door and wall pads
    R(0, 73, 320, 55, "#efece5"); R(0, 73, 320, 4, "#bdb9b8"); R(0, 77, 320, 3, "#d6d2cc")
    for s in (0, 1):
        X = lambda x: 319 - x if s else x
        d.polygon([(X(14), 72), (X(0), 91), (X(0), 82), (X(14), 66)], fill="#1c3266"); d.line((X(14), 66, X(0), 82), fill="#3a5590")
    R(0, 104, 320, 24, NAVY); R(0, 104, 320, 1, "#3a5590")
    for x in range(0, 320, 20): R(x, 105, 1, 23, "#0e1c3e")
    R(0, 126, 320, 2, "#0c1836")
    R(20, 88, 28, 40, "#7d8697"); R(22, 90, 11, 38, "#59657c"); R(35, 90, 11, 38, "#59657c")
    for x in (24, 37): R(x, 94, 7, 10, "#bcd8e8")
    R(25, 82, 18, 5, "#b3262f")
    # padded columns holding the track up
    for x in (72, 206, 300):
        R(x, 73, 8, 56, "#f8f6f1"); R(x + 6, 73, 2, 56, "#cbc7c3"); R(x - 3, 98, 14, 32, "#1c3266"); R(x + 8, 98, 3, 32, "#0e1c3e"); R(x - 3, 98, 14, 1, "#3a5590")
    # maple floor
    for y in range(128, 180):
        R(0, y, 320, 1, mix("#d9ad74", "#ecc994", (y - 128) / 52))
    for y in (129, 131, 134, 138, 143, 149, 156, 164, 173): R(0, y, 320, 1, "#cfa069")
    for _ in range(90):
        y = rnd.randrange(130, 180); R(rnd.randrange(320), y, rnd.randrange(5, 22), 1, rnd.choice(["#e2b981", "#f3d6a6", "#d3a56c"]))
    for x in (37, 97, 225, 289):  # light reflections
        for i, w in enumerate((8, 14, 18, 14, 8)): R(x - w // 2, 145 + i * 2, w, 2, "#f8e6c4")
    # court lines, with the logo painted at center court
    R(0, 135, 320, 2, "#ffffff"); d.line((196, 137, 164, 180), fill="#c8202f", width=2)
    d.ellipse((108, 142, 252, 176), outline="#c8202f")
    logo = lu_logo(76, 29)  # flattened, because the floor tilts away from us
    im.paste(logo, (142, 145), logo); d = ImageDraw.Draw(im)
    return im


def railing():
    im = Image.new("RGBA", (320, 30)); d = ImageDraw.Draw(im)
    for x in range(14, 310, 12): d.line((x, 1, x, 15), fill="#e6e8ee")
    for y in (0, 5, 10): d.line((14, y, 305, y), fill="#f7f7fa" if y == 0 else "#c3c9d6")
    for s in (0, 1):
        X = lambda x: 319 - x if s else x
        for y in (0, 5, 10): d.line((X(14), y, X(0), y + 11), fill="#f7f7fa" if y == 0 else "#c3c9d6")
        d.line((X(5), 7, X(5), 24), fill="#e6e8ee")
    return im


def hoop():
    """Two layers, so the ball drops between them. The rim's center is at (14, 104)."""
    back = Image.new("RGBA", (44, 130)); d = ImageDraw.Draw(back)
    d.rectangle((34, 0, 36, 96), fill="#59657c"); d.line((34, 0, 34, 96), fill="#8f9bb0")
    d.rectangle((28, 86, 36, 89), fill="#59657c"); d.rectangle((28, 98, 36, 100), fill="#59657c")
    d.rectangle((25, 76, 29, 109), fill=NAVY); d.rectangle((26, 77, 28, 108), fill="#f4f8fb"); d.rectangle((26, 88, 26, 100), fill=RED)
    d.rectangle((4, 103, 25, 103), fill="#a8321f")
    fr = Image.new("RGBA", (44, 130)); d = ImageDraw.Draw(fr)
    d.rectangle((4, 104, 25, 105), fill="#f0562f"); d.point((4, 104), fill="#ff9a6a")
    for i in range(5): d.line((5 + i * 4, 106, 8 + i * 3, 118), fill="#ffffff")
    for i in range(3): d.line((6 + i, 109 + i * 4, 22 - i, 109 + i * 4), fill="#dfe3ea")
    return back, fr


def ball():
    im = Image.new("RGBA", (11, 11)); d = ImageDraw.Draw(im)
    d.ellipse((0, 0, 10, 10), fill="#6e2a12"); d.ellipse((1, 1, 9, 9), fill="#e8772e")
    d.line((1, 5, 9, 5), fill="#6e2a12"); d.line((5, 1, 5, 9), fill="#6e2a12"); d.rectangle((3, 2, 3, 3), fill="#ffc07a")
    return im


def heart(full):
    rows = [".rr.rr.", "rwrrrrr", "rrrrrrr", ".rrrrr.", "..rrr..", "...r..."]
    return paint(rows, {"r": "#e8455a", "w": "#ffd0d4"} if full else {"r": "#5d4a5c", "w": "#5d4a5c"}, "#2d1a26")


def runner():
    """A tiny jogger for the upstairs track: two frames side by side."""
    top = ["..hhh..", "..hss..", "..ss...", ".rrrr..", "srrrrs.", "..rrr..", "..bbb.."]
    a, b = top + ["..b.bb.", ".b...b.", "k....k."], top + ["..bb...", "..bb...", "..kk..."]
    pal = {"h": "#3a2620", "s": "#e0a981", "r": "#e9b43c", "b": "#2c3550", "k": "#f2f2f2"}
    im = Image.new("RGBA", (18, 12))
    for i, f in enumerate((a, b)): im.paste(paint(f, pal, None), (i * 9, 0))
    return im


def font():
    """Pillow's built-in bitmap font as a fixed grid: 95 characters, 6x11 each, 19 to a row."""
    f = ImageFont.load_default_imagefont(); im = Image.new("RGBA", (19 * 6, 5 * 11))
    for i in range(95):
        m = Image.new("L", (6, 11)); ImageDraw.Draw(m).text((0, 0), chr(32 + i), fill=255, font=f)
        im.paste(Image.new("RGBA", (6, 11), WHITE), (i % 19 * 6, i // 19 * 11), m.point(lambda v: 255 if v > 127 else 0))
    return im


if __name__ == "__main__":
    for who in ("al", "na"):
        save(front("A", who), who + "_front")
        for pose, arm in (("idle", "swing"), ("hold", "hold"), ("up", "up")):
            save(side("A", who, arm=arm, stride=1), f"{who}_{pose}")
    save(gym(), "gym")
    save(railing(), "railing"); bk, fr = hoop(); save(bk, "hoop_back"); save(fr, "hoop_front")
    save(ball(), "ball"); save(heart(True), "heart"); save(heart(False), "heart_empty"); save(runner(), "runner"); save(font(), "font_sheet")
    print("drew", len(os.listdir(OUT)), "images")
