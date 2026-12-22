#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
健宠日记 2.0 · 原创 2D 视觉资产生成器
======================================
Run with the bundled Python that has Pillow:
    python design/generate_assets.py

Everything is drawn from scratch with flat fills and rounded ink outlines.
No third-party artwork, fonts, network calls or binary source assets are used.
Outputs:
  miniprogram/assets/pets/*.png   stage x mood sprites (600x600, transparent)
  miniprogram/assets/gear/*.png   outfit overlays (600x600, transparent)
  miniprogram/assets/tabbar/*.png navigation icons (96x96, transparent)
  docs/assets/pets-preview.png    QA contact sheet (not uploaded by the mini program)
  docs/assets/gear-preview.png    QA contact sheet
"""
from __future__ import annotations

import math
import os
import sys
from pathlib import Path
from typing import Iterable, Sequence

from PIL import Image, ImageChops, ImageColor, ImageDraw, ImageFilter


ROOT = Path(__file__).resolve().parents[1]
MP = ROOT / "miniprogram"
PET_DIR = MP / "assets" / "pets"
GEAR_DIR = MP / "assets" / "gear"
TAB_DIR = MP / "assets" / "tabbar"
COMMUNITY_DIR = MP / "assets" / "community"
DOC_DIR = ROOT / "docs" / "assets"

W = H = 600
SS = 2  # draw at 2x, then downsample for clean anti-aliased edges
INK = "#4A372B"
OUTLINE = 7


# ---------------------------------------------------------------------------
# Color / geometry helpers
# ---------------------------------------------------------------------------
def rgb(color: str | tuple) -> tuple[int, int, int]:
    if isinstance(color, tuple):
        return color[:3]  # type: ignore[return-value]
    return ImageColor.getrgb(color)


def rgba(color: str | tuple, alpha: int = 255) -> tuple[int, int, int, int]:
    r, g, b = rgb(color)
    return r, g, b, alpha


def mix(c1, c2, t: float) -> tuple[int, int, int]:
    a, b = rgb(c1), rgb(c2)
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))  # type: ignore[return-value]


def darken(c, t: float = 0.16):
    return mix(c, "#3A2418", t)


def lighten(c, t: float = 0.16):
    return mix(c, "#FFFFFF", t)


def muted(c, amount: float = 0.52):
    """Lower saturation for the hungry / low-mood version, keeping warm paper tones."""
    r, g, b = rgb(c)
    gray = round(0.299 * r + 0.587 * g + 0.114 * b)
    out = [round(gray + (v - gray) * (1 - amount)) for v in (r, g, b)]
    return mix(tuple(out), "#CAB9A7", 0.16)  # type: ignore[arg-type]


def quad(p0, p1, p2, n: int = 24):
    pts = []
    for i in range(n + 1):
        t = i / n
        u = 1 - t
        pts.append((u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
                    u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]))
    return pts


def cubic(p0, p1, p2, p3, n: int = 32):
    pts = []
    for i in range(n + 1):
        t = i / n
        u = 1 - t
        pts.append((u ** 3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t ** 3 * p3[0],
                    u ** 3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t ** 3 * p3[1]))
    return pts


def catmull(points: Sequence[tuple[float, float]], closed: bool = True, n: int = 14):
    """Smooth curve passing through the supplied anchors (Catmull-Rom)."""
    pts = list(points)
    count = len(pts)
    out: list[tuple[float, float]] = []
    segments = count if closed else count - 1
    for i in range(segments):
        p0 = pts[(i - 1) % count] if closed else pts[max(i - 1, 0)]
        p1 = pts[i % count]
        p2 = pts[(i + 1) % count]
        p3 = pts[(i + 2) % count] if closed else pts[min(i + 2, count - 1)]
        for j in range(n):
            t = j / n
            t2, t3 = t * t, t * t * t
            x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t
                       + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2
                       + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3)
            y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t
                       + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2
                       + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
            out.append((x, y))
    if not closed:
        out.append(pts[-1])
    return out


def mirror(points: Iterable[tuple[float, float]], axis: float = 300.0):
    return [(2 * axis - x, y) for x, y in points]


def rotate(points: Iterable[tuple[float, float]], center, deg: float):
    rad = math.radians(deg)
    c, s = math.cos(rad), math.sin(rad)
    ox, oy = center
    out = []
    for x, y in points:
        dx, dy = x - ox, y - oy
        out.append((ox + dx * c - dy * s, oy + dx * s + dy * c))
    return out


def ellipse_pts(cx, cy, rx, ry, deg=0.0, n=42):
    raw = []
    for i in range(n):
        a = 2 * math.pi * i / n
        raw.append((cx + rx * math.cos(a), cy + ry * math.sin(a)))
    return rotate(raw, (cx, cy), deg) if deg else raw


def rounded_rect_pts(x0, y0, x1, y1, radius, n=9):
    """Closed rounded-rectangle outline (clockwise), used for rotated rectangles."""
    r = min(radius, (x1 - x0) / 2, (y1 - y0) / 2)
    pts = []
    corners = [
        (x1 - r, y0 + r, -90, 0), (x1 - r, y1 - r, 0, 90),
        (x0 + r, y1 - r, 90, 180), (x0 + r, y0 + r, 180, 270),
    ]
    for cx, cy, a0, a1 in corners:
        for i in range(n + 1):
            a = math.radians(a0 + (a1 - a0) * i / n)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def star4(cx, cy, r, fill, outline=None, width=3.5, inner=0.30, deg=0.0):
    pts = []
    for i in range(8):
        a = math.radians(deg - 90 + i * 45)
        rr = r if i % 2 == 0 else r * inner
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    return pts, fill, outline, width


def heart_pts(cx, cy, size, deg=0.0):
    pts = []
    for i in range(48):
        t = 2 * math.pi * i / 48
        x = 16 * math.sin(t) ** 3
        y = -(13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))
        pts.append((cx + x * size / 16, cy + y * size / 16))
    return rotate(pts, (cx, cy), deg)


# ---------------------------------------------------------------------------
# Small vector canvas on Pillow
# ---------------------------------------------------------------------------
class Canvas:
    def __init__(self, width: int = W, height: int = H, scale: int = SS, blank: bool = True):
        self.w, self.h, self.s = width, height, scale
        if blank:
            self.im = Image.new("RGBA", (width * scale, height * scale), (0, 0, 0, 0))

    def _scaled(self, pts):
        s = self.s
        return [(round(x * s), round(y * s)) for x, y in pts]

    def blend(self, layer: "Canvas", opacity: float = 1.0):
        im = layer.im
        if opacity < 1:
            im = im.copy()
            a = im.getchannel("A").point(lambda v: int(v * opacity))
            im.putalpha(a)
        self.im = Image.alpha_composite(self.im, im)

    def polygon(self, pts, fill=None, outline=None, width: float = OUTLINE):
        pts = list(pts)
        if len(pts) < 3:
            return
        draw = ImageDraw.Draw(self.im)
        sp = self._scaled(pts)
        if fill is not None:
            draw.polygon(sp, fill=fill if len(fill) == 4 else rgba(fill))
        if outline is not None and width > 0:
            wpx = max(1, round(width * self.s))
            draw.line(sp + [sp[0]], fill=outline if len(outline) == 4 else rgba(outline),
                      width=wpx, joint="curve")
            # Pillow's joint is not perfectly round at very acute corners.
            r = wpx / 2
            for x, y in sp:
                draw.ellipse((x - r, y - r, x + r, y + r), fill=outline if len(outline) == 4 else rgba(outline))

    def ellipse(self, cx, cy, rx, ry, fill=None, outline=None, width: float = OUTLINE, deg: float = 0.0):
        if deg:
            pts = ellipse_pts(cx, cy, rx, ry, deg)
            self.polygon(pts, fill=fill, outline=outline, width=width)
            return
        draw = ImageDraw.Draw(self.im)
        box = [(cx - rx) * self.s, (cy - ry) * self.s, (cx + rx) * self.s, (cy + ry) * self.s]
        if fill is not None:
            draw.ellipse(box, fill=fill if len(fill) == 4 else rgba(fill))
        if outline is not None and width > 0:
            draw.ellipse(box, outline=outline if len(outline) == 4 else rgba(outline),
                         width=max(1, round(width * self.s)))

    def rounded_rect(self, x0, y0, x1, y1, radius, fill=None, outline=None, width: float = OUTLINE, deg: float = 0.0):
        if deg:
            pts = rounded_rect_pts(x0, y0, x1, y1, radius)
            pts = rotate(pts, ((x0 + x1) / 2, (y0 + y1) / 2), deg)
            self.polygon(pts, fill=fill, outline=outline, width=width)
            return
        draw = ImageDraw.Draw(self.im)
        box = [x0 * self.s, y0 * self.s, x1 * self.s, y1 * self.s]
        rad = radius * self.s
        if fill is not None:
            draw.rounded_rectangle(box, radius=rad, fill=fill if len(fill) == 4 else rgba(fill))
        if outline is not None and width > 0:
            draw.rounded_rectangle(box, radius=rad, outline=outline if len(outline) == 4 else rgba(outline),
                                   width=max(1, round(width * self.s)))

    def line(self, pts, color, width: float = 6, rounded: bool = True, closed: bool = False):
        pts = list(pts)
        if len(pts) < 2:
            return
        draw = ImageDraw.Draw(self.im)
        sp = self._scaled(pts)
        wpx = max(1, round(width * self.s))
        col = color if len(color) == 4 else rgba(color)
        if closed:
            sp = sp + [sp[0]]
        draw.line(sp, fill=col, width=wpx, joint="curve")
        if rounded and not closed:
            r = wpx / 2
            for x, y in (sp[0], sp[-1]):
                draw.ellipse((x - r, y - r, x + r, y + r), fill=col)

    def arc(self, cx, cy, rx, ry, start_deg, end_deg, color, width: float = 5):
        draw = ImageDraw.Draw(self.im)
        box = [(cx - rx) * self.s, (cy - ry) * self.s, (cx + rx) * self.s, (cy + ry) * self.s]
        draw.arc(box, start=start_deg, end=end_deg,
                 fill=color if len(color) == 4 else rgba(color), width=max(1, round(width * self.s)))

    def clip(self, mask_canvas: "Canvas"):
        """Multiply this layer's alpha by another layer's alpha (non-destructive clip)."""
        mask = mask_canvas.im.getchannel("A")
        self.im.putalpha(ImageChops.multiply(self.im.getchannel("A"), mask))
        return self

    def blur(self, radius: float):
        self.im = self.im.filter(ImageFilter.GaussianBlur(radius * self.s))
        return self

    def rotated(self, center, deg: float):
        layer = Canvas(self.w, self.h, self.s, blank=False)
        layer.im = self.im.rotate(deg, resample=Image.Resampling.BICUBIC,
                                  center=(center[0] * self.s, center[1] * self.s))
        return layer

    def downsampled(self):
        return self.im.resize((self.w, self.h), Image.Resampling.LANCZOS)

    def save(self, path: Path):
        path.parent.mkdir(parents=True, exist_ok=True)
        # These are flat-colour sprites. An adaptive 128-colour palette keeps all
        # alpha levels, cuts file size by ~80%, and stays visually identical at
        # the sizes used by the mini program (main-package budget matters).
        rgba_im = self.downsampled()
        quantized = rgba_im.quantize(colors=128, method=Image.Quantize.FASTOCTREE,
                                     dither=Image.Dither.NONE)
        quantized.save(path, "PNG", optimize=True, compress_level=9)


def masked_layer(mask_source: Canvas, draw_fn):
    layer = Canvas()
    draw_fn(layer)
    layer.clip(mask_source)
    return layer


# ---------------------------------------------------------------------------
# Palette & stage specifications
# ---------------------------------------------------------------------------
STAGE_SPECS = {
    "egg": dict(),
    "baby": dict(head_rx=158, head_ry=137, head_cy=300, body_rx=93, body_ry=71, wing_span=60,
                  tail=78, tail_w=24, horn=38, ear=19, arm=25, eye_w=18, eye_h=23, foot_rx=35, foot_ry=20),
    "adult": dict(head_rx=156, head_ry=133, head_cy=300, body_rx=107, body_ry=74, wing_span=133,
                   tail=126, tail_w=30, horn=66, ear=27, arm=29, eye_w=17, eye_h=22, foot_rx=40, foot_ry=22),
    "advance": dict(head_rx=157, head_ry=131, head_cy=300, body_rx=110, body_ry=75, wing_span=181,
                     tail=150, tail_w=32, horn=84, ear=31, arm=30, eye_w=17, eye_h=21, foot_rx=41, foot_ry=22),
    "ultimate": dict(head_rx=157, head_ry=130, head_cy=299, body_rx=111, body_ry=76, wing_span=207,
                      tail=162, tail_w=34, horn=95, ear=33, arm=31, eye_w=17, eye_h=21, foot_rx=42, foot_ry=23),
    "legend": dict(head_rx=155, head_ry=129, head_cy=299, body_rx=112, body_ry=77, wing_span=228,
                    tail=170, tail_w=36, horn=106, ear=36, arm=32, eye_w=17, eye_h=21, foot_rx=43, foot_ry=23),
}

STAGE_PALETTES = {
    "baby": dict(body="#FFE18A", shade="#F4BF58", horn="#FFCA68", horn_shade="#EAA444",
                  wing="#FFD1AA", wing_inner="#FFE9D0", belly="#FFF8E3", accent="#FF9B99"),
    "adult": dict(body="#FFD96E", shade="#EFB74C", horn="#FFBC4E", horn_shade="#E69B37",
                   wing="#FFBB88", wing_inner="#FFDFC0", belly="#FFF5D7", accent="#FF9693"),
    "advance": dict(body="#FFD45E", shade="#EAAB3E", horn="#FFB23E", horn_shade="#DF922D",
                     wing="#FFA977", wing_inner="#FFD0A5", belly="#FFF3D1", accent="#FF8D89"),
    "ultimate": dict(body="#FFD153", shade="#EBA733", horn="#FFC64B", horn_shade="#E29A29",
                      wing="#FFAA68", wing_inner="#FFD494", belly="#FFF4CE", accent="#FF868C"),
    "legend": dict(body="#FFC946", shade="#E6A22B", horn="#FFE17A", horn_shade="#E2A12C",
                    wing="#FF9E66", wing_inner="#FFD784", belly="#FFF2C4", accent="#FF7F8D"),
}

EGG_PALETTES = {
    "classic": dict(base="#FFE8A6", shade="#F3C661", light="#FFF8DA", spot="#F0B54E", spot2="#FFD37A", accent="#FF9C9D"),
    "milk": dict(base="#FFF7E8", shade="#EADBC5", light="#FFFFFF", spot="#F2B5A2", spot2="#F8D3C1", accent="#FF9C9D"),
    "gold": dict(base="#FFD36A", shade="#EFAC3C", light="#FFF1B4", spot="#FFF3C1", spot2="#FFE291", accent="#FF908D"),
}


# ---------------------------------------------------------------------------
# Dragon face & body parts
# ---------------------------------------------------------------------------
def draw_shadow(c: Canvas, rx=132, ry=18, cy=554):
    sh = Canvas()
    sh.ellipse(300, cy, rx, ry, fill=rgba("#5B4130", 48))
    sh.blur(8)
    c.blend(sh)


def draw_heart(c: Canvas, x, y, size, color="#FF8A9A", outline=None, deg=0.0, alpha=255):
    pts = heart_pts(x, y, size, deg)
    c.polygon(pts, fill=rgba(color, alpha), outline=(rgba(outline, alpha) if outline else None), width=4.2)
    c.ellipse(x - size * 0.32, y - size * 0.38, size * 0.12, size * 0.18, fill=rgba("#FFFFFF", int(alpha * 0.45)))


def draw_sparkle(c: Canvas, x, y, r, color="#FFD557", outline="#E3A72F", deg=0.0, inner=0.26):
    pts = star4(x, y, r, color, outline, 3.6, inner=inner, deg=deg)[0]
    c.polygon(pts, fill=color, outline=outline, width=3.6)


def draw_tear(c: Canvas, x, y, r=9, color="#83D7F2", outline="#418EAD"):
    pts = catmull([(x, y - r * 1.25), (x + r * 0.76, y + r * 0.22), (x + r * 0.48, y + r * 0.90),
                   (x, y + r * 1.08), (x - r * 0.48, y + r * 0.90), (x - r * 0.76, y + r * 0.22)], True, 10)
    c.polygon(pts, fill=color, outline=outline, width=4)
    c.ellipse(x - r * 0.28, y + r * 0.16, r * 0.18, r * 0.28, fill=rgba("#FFFFFF", 190), deg=-24)


def draw_open_eye(c: Canvas, cx, cy, w, h, hungry=False, dim="#9C5A2E"):
    if hungry:
        c.ellipse(cx, cy + 4, w, h * 0.66, fill=INK)
        c.ellipse(cx, cy + 8, w * 0.60, h * 0.35, fill=rgba(dim, 150))
        c.ellipse(cx - w * 0.26, cy, w * 0.24, h * 0.18, fill=rgba("#FFFFFF", 200))
        return
    c.ellipse(cx, cy, w, h, fill=INK)
    c.ellipse(cx, cy + h * 0.30, w * 0.66, h * 0.43, fill=dim)
    c.ellipse(cx, cy + h * 0.15, w * 0.44, h * 0.44, fill="#4F362A")
    c.ellipse(cx - w * 0.31, cy - h * 0.34, w * 0.32, h * 0.24, fill="#FFFFFF")
    c.ellipse(cx + w * 0.35, cy + h * 0.34, w * 0.14, h * 0.11, fill=rgba("#FFFFFF", 220))


def draw_happy_eye(c: Canvas, cx, cy, w):
    pts = quad((cx - w * 1.25, cy + 7), (cx, cy - 22), (cx + w * 1.25, cy + 7), 26)
    c.line(pts, INK, 7.5)
    # one tiny lash at each outer corner adds expression without going full anime
    c.line([(cx - w * 1.23, cy + 7), (cx - w * 1.48, cy + 3)], INK, 5.2)
    c.line([(cx + w * 1.23, cy + 7), (cx + w * 1.48, cy + 3)], INK, 5.2)


def draw_hungry_brows(c: Canvas, left_x, right_x, cy):
    # Sad / worried brows: inner ends lift up, outer ends melt down.
    c.line(quad((left_x - 30, cy - 13), (left_x - 5, cy - 21), (left_x + 20, cy - 29)), rgba("#6A4F3A", 200), 5.2)
    c.line(quad((right_x + 30, cy - 13), (right_x + 5, cy - 21), (right_x - 20, cy - 29)), rgba("#6A4F3A", 200), 5.2)


def draw_mouth(c: Canvas, mood: str, cy=360, width=17):
    if mood == "happy":
        mouth = Canvas()
        mouth.ellipse(300, cy + 5, 24, 17, fill="#733D39")
        mouth.im.putalpha(ImageChops.multiply(mouth.im.getchannel("A"), _white_mask()))
        # tongue, clipped inside the open mouth
        mouth_mask = Canvas()
        mouth_mask.ellipse(300, cy + 5, 24, 17, fill="#FFFFFF")
        tongue = Canvas()
        tongue.ellipse(300, cy + 15, 15, 10, fill="#FF9B9B")
        tongue.clip(mouth_mask)
        mouth.blend(tongue)
        c.blend(mouth)
        c.ellipse(300, cy + 5, 24, 17, outline=INK, width=5.4)
    elif mood == "hungry":
        c.line(quad((300 - width, cy + 5), (300, cy - 4), (300 + width, cy + 5), 18), INK, 5.6)
    else:
        c.line(quad((300 - width, cy - 3), (300, cy + 7), (300 + width, cy - 3), 18), INK, 5.6)


_WHITE_CACHE = None


def _white_mask():
    global _WHITE_CACHE
    if _WHITE_CACHE is None:
        _WHITE_CACHE = Image.new("L", (W * SS, H * SS), 255)
    return _WHITE_CACHE


def head_anchors(cx, cy, rx, ry):
    norm = [(0, -1), (0.55, -0.84), (0.92, -0.42), (1.02, 0.02), (0.95, 0.47),
            (0.64, 0.83), (0, 1), (-0.64, 0.83), (-0.95, 0.47), (-1.02, 0.02), (-0.92, -0.42), (-0.55, -0.84)]
    return [(cx + x * rx, cy + y * ry) for x, y in norm]


def body_anchors(cx, cy, rx, ry):
    norm = [(0, -0.96), (0.40, -0.80), (0.75, -0.30), (0.92, 0.18), (1.02, 0.58),
            (0.66, 0.94), (0, 1), (-0.66, 0.94), (-1.02, 0.58), (-0.92, 0.18), (-0.75, -0.30), (-0.40, -0.80)]
    return [(cx + x * rx, cy + y * ry) for x, y in norm]


def horn_points(height):
    # Right horn. Two cubic segments form a soft, tapered candy-coloured horn.
    tip = (380, 208 - height)
    a = cubic((326, 208), (343, 190 - height * 0.08), (365, 207 - height * 0.55), tip, 24)
    b = cubic(tip, (382, 207 - height * 0.48), (387, 193), (388, 211), 20)
    return a + b[1:]


def ear_points(reach):
    # Right side ear-fin, tucked behind the head.
    return catmull([(430, 300), (442, 286), (432 + reach * 0.62, 278), (432 + reach, 292),
                    (432 + reach * 0.88, 308), (444, 332), (427, 328)], True, 12)


def draw_halo(c: Canvas, stage: str, hungry: bool):
    if stage not in ("ultimate", "legend"):
        return
    # Back ring: drawn before the body so it reads as a halo behind the horns.
    if hungry:
        col1 = rgba("#D8C9A8", 105)
        col2 = rgba("#F2E8D0", 90)
    elif stage == "ultimate":
        col1 = rgba("#FFE28C", 235)
        col2 = rgba("#FFFBE5", 190)
    else:
        col1 = rgba("#FFE071", 240)
        col2 = rgba("#FFF7D1", 220)
    layer = Canvas()
    if stage == "ultimate":
        layer.ellipse(300, 192, 186, 37, outline=col1, width=12)
        layer.ellipse(300, 192, 170, 29, outline=col2, width=4)
    else:
        layer.ellipse(300, 190, 215, 47, outline=col1, width=13)
        layer.ellipse(300, 190, 199, 37, outline=col2, width=5)
        layer.ellipse(300, 187, 228, 55, outline=rgba(col1, 105), width=3)
    c.blend(layer)


def draw_wings(c: Canvas, spec, pal, stage: str, mood: str):
    span = spec["wing_span"]
    root_r = (360, 424)
    root_l = (240, 424)
    rel = [(-8, 6), (0.27 * span, -0.34 * span), (0.67 * span, -0.82 * span), (span, -0.62 * span),
           (0.93 * span, -0.05 * span), (0.72 * span, -0.13 * span), (0.65 * span, 0.34 * span),
           (0.46 * span, 0.12 * span), (0.36 * span, 0.44 * span), (0.16 * span, 0.15 * span), (-5, 0.29 * span)]
    right = [(root_r[0] + dx, root_r[1] + dy) for dx, dy in rel]
    left = mirror(right)
    if mood == "happy":
        angle_r, angle_l = 6.5, -6.5
    elif mood == "hungry":
        angle_r, angle_l = -15, 15
    else:
        angle_r, angle_l = 0, 0

    for pts, root, ang in ((left, root_l, angle_l), (right, root_r, angle_r)):
        wing = Canvas()
        smooth = catmull(pts, True, 12)
        wing.polygon(smooth, fill=pal["wing"], outline=None)
        # inner two-tone shimmer for the evolved stages
        if stage in ("ultimate", "legend"):
            inner = [(300 + (x - 300) * 0.73, 420 + (y - 420) * 0.70) for x, y in smooth]
            layer = Canvas()
            layer.polygon(inner, fill=rgba(pal["wing_inner"], 157))
            layer.clip(wing)
            wing.blend(layer)
        # ribs
        ribs_r = [(root_r[0] + (300 - root_r[0]) * 0.1, root_r[1] - 4),
                  (root_r[0] + 0.66 * span, root_r[1] - 0.79 * span),
                  (root_r[0] + 0.92 * span, root_r[1] - 0.20 * span)]
        rib2_r = [ribs_r[0], (root_r[0] + 0.60 * span, root_r[1] + 0.26 * span),
                  (root_r[0] + 0.42 * span, root_r[1] + 0.38 * span)]
        rib3_r = [ribs_r[0], (root_r[0] + 0.28 * span, root_r[1] + 0.32 * span)]
        if root[0] < 300:
            ribs, rib2, rib3 = mirror(ribs_r), mirror(rib2_r), mirror(rib3_r)
        else:
            ribs, rib2, rib3 = ribs_r, rib2_r, rib3_r
        rib_col = rgba(darken(pal["wing"], 0.16), 158)
        wing.line(ribs, rib_col, 4.5)
        wing.line(rib2, rib_col, 4.5)
        wing.line(rib3, rib_col, 4.5)
        wing.polygon(smooth, fill=None, outline=INK, width=OUTLINE)
        if ang:
            wing = wing.rotated(root, ang)
        c.blend(wing)


def draw_tail(c: Canvas, spec, pal, stage: str, mood: str):
    t = spec["tail"]
    w = spec["tail_w"]
    sway = 18 if mood == "happy" else (-10 if mood == "hungry" else 0)
    p0 = (362, 493)
    p1 = (300 + t * 0.62, 536)
    p2 = (300 + t * 1.25, 520 + sway * 0.4)
    p3 = (300 + t * 1.10, 445 + sway)
    center = cubic(p1=p1, p0=p0, p2=p2, p3=p3, n=34)
    layer = Canvas()
    layer.line(center, INK, w + 2 * OUTLINE - 2)
    layer.line(center, pal["body"], w)
    # a few tiny scale spots along the outside
    if stage != "baby":
        for frac in (0.47, 0.65, 0.82):
            x, y = center[int(len(center) * frac)]
            layer.ellipse(x + w * 0.05, y - w * 0.12, w * 0.12, w * 0.09, fill=rgba(pal["shade"], 190), deg=-25)
    # spade/flame tip aligned with the final tangent
    dx, dy = p3[0] - center[-5][0], p3[1] - center[-5][1]
    ln = math.hypot(dx, dy) or 1
    ang = math.degrees(math.atan2(dy, dx)) + 90
    size = 30 if stage in ("baby", "adult") else 35
    local = [(0, size * 0.62), (-size * 0.42, -size * 1.02), (-size * 0.12, -size * 0.83),
             (0, -size * 0.55), (size * 0.12, -size * 0.83), (size * 0.42, -size * 1.02)]
    tip_pts = [(p3[0] + x, p3[1] + y) for x, y in rotate(local, (0, 0), ang)]
    layer.polygon(catmull(tip_pts, True, 10), fill=pal["horn"], outline=INK, width=OUTLINE - 2)
    layer.ellipse(p3[0] - 3, p3[1] + 3, 3.5, 5, fill=rgba(lighten(pal["horn"], 0.45), 205), deg=-20)
    c.blend(layer)


def draw_feet(c: Canvas, spec, pal, mood: str):
    for sign in (-1, 1):
        cx = 300 + sign * 65
        shy = 4 if mood == "hungry" else 0
        c.ellipse(cx, 529 + shy, spec["foot_rx"], spec["foot_ry"], fill=pal["shade"], outline=INK, width=OUTLINE)
        # two toe impressions, warm and understated
        col = rgba(darken(pal["shade"], 0.20), 190)
        c.line(quad((cx - 15, 536 + shy), (cx - 11, 528 + shy), (cx - 8, 518 + shy)), col, 4.6)
        c.line(quad((cx + 15, 536 + shy), (cx + 11, 528 + shy), (cx + 8, 518 + shy)), col, 4.6)
        c.ellipse(cx - 10, 529 + shy, 9, 8, fill=rgba(lighten(pal["belly"], 0.04), 185))
        c.ellipse(cx + 10, 529 + shy, 9, 8, fill=rgba(lighten(pal["belly"], 0.04), 185))


def draw_arms(c: Canvas, spec, pal):
    w = spec["arm"]
    left = catmull([(243, 447), (226, 456), (212, 470), (203, 484)], False, 10)
    for sign in (1,):  # left
        layer = Canvas()
        layer.line(left, INK, w + 2 * OUTLINE - 2)
        layer.line(left, pal["body"], w)
        c.blend(layer)
    right = mirror(left)
    layer = Canvas()
    layer.line(right, INK, w + 2 * OUTLINE - 2)
    layer.line(right, pal["body"], w)
    # a tiny mitten claw line at each hand
    layer.line([(197, 482), (190, 486)], INK, 4.5)
    layer.line([(403, 482), (410, 486)], INK, 4.5)
    c.blend(layer)


def draw_dragon(c: Canvas, stage: str, mood: str):
    spec = STAGE_SPECS[stage]
    base = STAGE_PALETTES[stage]
    hungry = mood == "hungry"
    pal = {k: (muted(v) if hungry else v) for k, v in base.items()}
    if hungry:
        pal["wing_inner"] = mix(pal["wing_inner"], "#D9CCBF", 0.2)
    cy = spec["head_cy"]

    draw_shadow(c, rx=132 if stage != "baby" else 112)
    draw_halo(c, stage, hungry)

    # wings and tail live behind the torso
    draw_wings(c, spec, pal, stage, mood)
    draw_tail(c, spec, pal, stage, mood)

    # arms first, body hides their shoulder attachment
    draw_arms(c, spec, pal)

    # body
    bcy = 466
    brx, bry = spec["body_rx"], spec["body_ry"]
    body_pts = catmull(body_anchors(300, bcy, brx, bry), True, 14)
    body_mask = Canvas()
    body_mask.polygon(body_pts, fill="#FFFFFF")
    c.polygon(body_pts, fill=pal["body"])
    shade_layer = Canvas()
    shade_layer.ellipse(300 + brx * 0.56, bcy + bry * 0.34, brx * 0.86, bry * 0.88,
                        fill=rgba(pal["shade"], 120))
    shade_layer.clip(body_mask)
    c.blend(shade_layer)
    # belly patch
    belly_layer = Canvas()
    belly_layer.ellipse(300, 482, brx * 0.57, bry * 0.80, fill=pal["belly"])
    belly_layer.clip(body_mask)
    c.blend(belly_layer)
    # belly scale arcs
    if stage != "baby":
        sc_col = rgba(darken(pal["belly"], 0.14), 150)
        for row_y, span_x, cnt in ((480, 19, 3), (499, 15, 3), (516, 9, 2)):
            for i in range(cnt):
                px = 300 + (i - (cnt - 1) / 2) * (span_x * 2.05)
                if abs(px - 300) + span_x > brx * 0.55:
                    continue
                c.line(quad((px - span_x * 0.72, row_y), (px, row_y + 8), (px + span_x * 0.72, row_y), 10),
                       sc_col, 3.8)
    c.polygon(body_pts, fill=None, outline=INK, width=OUTLINE)

    draw_feet(c, spec, pal, mood)

    # horns, ear fins, then the head on top so their bases tuck neatly behind it
    hp = horn_points(spec["horn"])
    c.polygon(catmull(hp, True, 10), fill=pal["horn"], outline=INK, width=OUTLINE)
    c.polygon(catmull(mirror(hp), True, 10), fill=pal["horn"], outline=INK, width=OUTLINE)
    # little highlight strokes on the horns
    hl = rgba(lighten(pal["horn"], 0.55), 165)
    for hpts in (hp, mirror(hp)):
        c.line(catmull([(hpts[4][0] + (5 if hpts[4][0] > 300 else -5), hpts[4][1] - 4),
                        (hpts[9][0] + (2 if hpts[9][0] > 300 else -2), hpts[9][1] - 2)], False, 8), hl, 3.5)

    ear_dy = 10 if hungry else 0
    ep = [(x, y + (ear_dy if x > 430 else ear_dy)) for x, y in ear_points(spec["ear"])]
    c.polygon(catmull(ep, True, 12), fill=pal["horn"], outline=INK, width=OUTLINE - 1)
    c.polygon(catmull(mirror(ep), True, 12), fill=pal["horn"], outline=INK, width=OUTLINE - 1)
    # inner ear crease
    c.line(quad((444, 296), (453, 290), (442 + spec["ear"] * 0.7, 294)), rgba(darken(pal["horn"], 0.22), 150), 4)
    c.line(quad((156, 296), (147, 290), (158 - spec["ear"] * 0.7, 294)), rgba(darken(pal["horn"], 0.22), 150), 4)

    hrx, hry = spec["head_rx"], spec["head_ry"]
    head_pts = catmull(head_anchors(300, cy, hrx, hry), True, 15)
    head_mask = Canvas()
    head_mask.polygon(head_pts, fill="#FFFFFF")
    c.polygon(head_pts, fill=pal["body"])
    head_shade = Canvas()
    head_shade.ellipse(300 + hrx * 0.52, cy + hry * 0.58, hrx * 0.84, hry * 0.66,
                       fill=rgba(pal["shade"], 100))
    head_shade.clip(head_mask)
    c.blend(head_shade)
    # a soft cream muzzle patch
    muzzle = Canvas()
    muzzle.ellipse(300, 350, 69 if stage != "baby" else 64, 42 if stage != "baby" else 39,
                   fill=rgba(lighten(pal["belly"], 0.12), 232))
    muzzle.clip(head_mask)
    c.blend(muzzle)
    c.polygon(head_pts, fill=None, outline=INK, width=OUTLINE)

    # forehead star marking on the evolved forms
    if stage in ("ultimate", "legend"):
        draw_sparkle(c, 300, 248, 14 if stage == "ultimate" else 17,
                     "#FFE88D" if not hungry else "#E1D1B2", "#B6812D", deg=0)
    # three little dragon freckles on one temple add warmth to the big round face
    freckle_col = rgba(darken(pal["body"], 0.18), 128 if not hungry else 75)
    for fx, fy, fr in ((393, 252, 4.5), (405, 262, 3.6), (384, 264, 3.0)):
        c.ellipse(fx, fy, fr, fr, fill=freckle_col)

    # face: eyes
    eye_l, eye_r, eye_y = 250, 350, 306
    if mood == "happy":
        draw_happy_eye(c, eye_l, eye_y, spec["eye_w"] * 0.76)
        draw_happy_eye(c, eye_r, eye_y, spec["eye_w"] * 0.76)
    else:
        draw_open_eye(c, eye_l, eye_y, spec["eye_w"], spec["eye_h"], hungry=hungry,
                      dim="#8E725B" if hungry else "#B66C32")
        draw_open_eye(c, eye_r, eye_y, spec["eye_w"], spec["eye_h"], hungry=hungry,
                      dim="#8E725B" if hungry else "#B66C32")
        if hungry:
            draw_hungry_brows(c, eye_l, eye_r, eye_y)
            draw_tear(c, eye_l + 22, eye_y + 25, 8 if stage == "baby" else 9)

    # cheeks
    cheek_col = "#FF8C9B" if not hungry else "#D4A29A"
    cheek_alpha = 196 if mood == "happy" else (70 if hungry else 152)
    cheek_rx = 24 if mood == "happy" else 21
    c.ellipse(211, 354, cheek_rx, 11, fill=rgba(cheek_col, cheek_alpha))
    c.ellipse(389, 354, cheek_rx, 11, fill=rgba(cheek_col, cheek_alpha))

    # nostrils + mouth
    ncol = rgba("#8C6B4C" if not hungry else "#9B8A78", 210)
    c.ellipse(287, 340, 3.8, 2.8, fill=ncol)
    c.ellipse(313, 340, 3.8, 2.8, fill=ncol)
    draw_mouth(c, mood, cy=359, width=17 if stage != "baby" else 15)
    if mood == "happy":
        # tiny sparkle of a fang peeking into the smile
        c.polygon([(280, 353), (288, 353), (283, 364)], fill="#FFFDF4", outline=INK, width=3.2)

    # mood decorations around the pet
    if mood == "happy":
        draw_heart(c, 114, 190, 11, "#FF8E9B", INK, deg=-14)
        draw_heart(c, 500, 230, 8, "#FF9DA8", None, deg=18)
        draw_sparkle(c, 504, 128, 10, "#FFD557", "#DDA330")
        if stage in ("baby", "adult"):
            draw_sparkle(c, 102, 116, 7, "#FFD557", "#DDA330")
    elif hungry:
        # one little cloud puff above the right horn makes the low mood readable at a glance
        pass
    elif stage in ("ultimate", "legend"):
        pass

    if stage in ("ultimate", "legend") and not hungry:
        star_positions = [(76, 128, 12), (516, 150, 10), (540, 304, 8), (61, 306, 8)]
        if stage == "legend":
            star_positions += [(150, 82, 7), (449, 86, 8), (554, 410, 7), (48, 429, 6)]
        for i, (x, y, r) in enumerate(star_positions):
            draw_sparkle(c, x, y, r, "#FFE05A" if stage == "legend" else "#FFE889",
                         "#DDA330" if stage != "legend" else "#CB9227", deg=0)
    elif stage == "legend" and hungry:
        for x, y, r in ((77, 130, 7), (526, 158, 6)):
            draw_sparkle(c, x, y, r, "#D9C9A4", "#B59C73", deg=0)


# ---------------------------------------------------------------------------
# Egg sprites
# ---------------------------------------------------------------------------
EGG_PTS = catmull([(300, 145), (355, 158), (404, 230), (431, 330), (418, 421),
                   (365, 480), (300, 493), (235, 480), (182, 421), (169, 330),
                   (196, 230), (245, 158)], True, 18)


def draw_egg(c: Canvas, variant: str, mood: str):
    base = EGG_PALETTES[variant]
    hungry = mood == "hungry"
    if hungry:
        base = {k: muted(v, 0.45) for k, v in base.items()}
    draw_shadow(c, rx=125, ry=18, cy=514)
    layer = Canvas()
    layer.polygon(EGG_PTS, fill=base["base"])
    mask = Canvas()
    mask.polygon(EGG_PTS, fill="#FFFFFF")
    # soft crescent shade on the lower right
    shade = Canvas()
    shade.ellipse(372, 392, 140, 160, fill=rgba(base["shade"], 205))
    shade.clip(mask)
    layer.blend(shade)
    light = Canvas()
    light.ellipse(233, 235, 41, 62, fill=rgba(base["light"], 185), deg=-24)
    light.clip(mask)
    layer.blend(light)

    # shell markings: irregular golden spots + a few tiny four-point stamps
    for cx, cy, rx, ry, deg, col in ((241, 282, 31, 25, -20, base["spot"]),
                                     (369, 282, 24, 20, 22, base["spot"]),
                                     (362, 409, 26, 20, -18, base["spot"]),
                                     (215, 390, 16, 14, 15, base["spot2"]),
                                     (277, 449, 11, 9, 0, base["spot2"]),
                                     (402, 346, 9, 8, 0, base["spot2"])):
        layer.ellipse(cx, cy, rx, ry, fill=rgba(col, 190), deg=deg)
    for i, (x, y, r) in enumerate(((349, 203, 8), (214, 342, 6), (397, 236, 6), (285, 246, 5))):
        pts = star4(x, y, r, base["light"], None, 0, 0.28, 0)[0]
        layer.polygon(pts, fill=rgba(base["light"], 205))

    # hairline crack, same motif across all eggs
    crack = [(330, 196), (317, 220), (335, 235), (317, 253), (329, 268)]
    layer.line(crack, rgba("#9A6937", 195), 5.2)
    layer.line([(334, 234), (346, 228)], rgba("#9A6937", 150), 4)
    layer.polygon(EGG_PTS, fill=None, outline=INK, width=OUTLINE)

    # egg face (slightly smaller than the dragon face)
    eye_y = 335
    if mood == "happy":
        draw_happy_eye(layer, 252, eye_y, 13.5)
        draw_happy_eye(layer, 348, eye_y, 13.5)
    else:
        draw_open_eye(layer, 252, eye_y, 11.5, 15.5, hungry=hungry,
                      dim="#8E725B" if hungry else "#B66C32")
        draw_open_eye(layer, 348, eye_y, 11.5, 15.5, hungry=hungry,
                      dim="#8E725B" if hungry else "#B66C32")
        if hungry:
            draw_hungry_brows(layer, 252, 348, eye_y)
            draw_tear(layer, 366, eye_y + 19, 7)

    layer.ellipse(218, 367, 18, 9, fill=rgba("#FF929D" if not hungry else "#D2A59D",
                                            190 if mood == "happy" else (68 if hungry else 140)))
    layer.ellipse(382, 367, 18, 9, fill=rgba("#FF929D" if not hungry else "#D2A59D",
                                            190 if mood == "happy" else (68 if hungry else 140)))
    if mood == "happy":
        layer.ellipse(300, 376, 12, 9, fill="#7A403A", outline=INK, width=4.2)
        layer.ellipse(300, 381, 7, 4, fill="#FF9B9B")
    elif hungry:
        layer.line(quad((286, 379), (300, 370), (314, 379), 16), INK, 5)
    else:
        layer.line(quad((288, 370), (300, 378), (312, 370), 16), INK, 5)

    if mood == "happy":
        draw_sparkle(layer, 108, 186, 13, "#FFD557", "#DDA330")
        draw_heart(layer, 497, 235, 13, "#FF8E9B", INK, deg=14)
        draw_sparkle(layer, 498, 356, 8, "#FFD557", "#DDA330")
        draw_heart(layer, 115, 380, 8, "#FF9DA8", None, deg=-14)
    c.blend(layer)


# ---------------------------------------------------------------------------
# 2D wardrobe overlays (same 600x600 registration canvas as the pet sprites)
# ---------------------------------------------------------------------------
def _sleeves(c: Canvas, fill, short=False, cuff=None, stripe=None):
    if short:
        left = catmull([(238, 439), (211, 441), (190, 456), (188, 475), (211, 481), (236, 457)], True, 10)
    else:
        left = catmull([(238, 438), (210, 440), (190, 456), (188, 480), (201, 492), (224, 482),
                        (239, 462)], True, 10)
    c.polygon(left, fill=fill, outline=INK, width=OUTLINE)
    c.polygon(mirror(left), fill=fill, outline=INK, width=OUTLINE)
    if cuff:
        cuff_pts = mirror(left)
        c.line([(190, 478), (202, 487)], cuff, 8 if short else 10)
        c.line([(410, 478), (398, 487)], cuff, 8 if short else 10)
    if stripe:
        c.line(quad((214, 447), (199, 457), (192, 470)), stripe, 6)
        c.line(quad((386, 447), (401, 457), (408, 470)), stripe, 6)


def _torso(hem=518, widen=0, top=434):
    pts = [(222, top), (260, top + 9), (300, top + 13), (340, top + 9), (378, top),
           (400 + widen, top + 22), (404 + widen, 480), (401 + widen, hem - 6),
           (362, hem + 2), (300, hem + 3), (238, hem + 2), (199 - widen, hem - 6),
           (196 - widen, 480), (200 - widen, top + 22)]
    return catmull(pts, True, 12)


def _coat_panel(c: Canvas, pts, fill, pattern_fn=None, outline_width=OUTLINE):
    panel = Canvas()
    panel.polygon(pts, fill=fill)
    if pattern_fn:
        mask = Canvas()
        mask.polygon(pts, fill="#FFFFFF")
        pat = Canvas()
        pattern_fn(pat)
        pat.clip(mask)
        panel.blend(pat)
    panel.polygon(pts, fill=None, outline=INK, width=outline_width)
    c.blend(panel)


def _ribbon_line(c: Canvas, pts, outer, inner, outer_w, inner_w):
    c.line(pts, INK, outer_w + 14)
    c.line(pts, outer, outer_w)
    if inner:
        c.line(pts, inner, inner_w)


# ------------------------------- hats --------------------------------------
def draw_c_band(c: Canvas):
    band = quad((183, 249), (300, 201), (417, 249), 34)
    _ribbon_line(c, band, "#FF775F", None, 26, 0)
    c.line(band, "#FFF4E2", 6)
    draw_sparkle(c, 300, 231, 10, "#FFF4D2", "#E7A14A", deg=0)


def draw_c_cap(c: Canvas):
    dome = catmull([(191, 222), (198, 173), (229, 140), (273, 126), (327, 126),
                    (371, 140), (402, 173), (409, 222), (300, 231)], True, 14)
    c.polygon(dome, fill="#31BFB1", outline=None)
    c.line(quad((260, 134), (244, 165), (228, 215)), rgba("#198D83", 180), 4.2)
    c.line(quad((340, 134), (356, 165), (372, 215)), rgba("#198D83", 180), 4.2)
    c.line(quad((300, 129), (300, 160), (300, 217)), rgba("#198D83", 160), 4)
    c.polygon(dome, fill=None, outline=INK, width=OUTLINE)
    c.ellipse(300, 127, 10, 9, fill="#FFD35C", outline=INK, width=5)
    visor = catmull([(178, 232), (228, 221), (280, 219), (300, 220), (320, 219), (372, 221),
                     (422, 232), (427, 245), (365, 253), (300, 256), (235, 253), (173, 245)], True, 12)
    c.polygon(visor, fill="#1FA99D", outline=INK, width=OUTLINE)
    c.line(quad((207, 238), (300, 229), (393, 238)), rgba("#70E1D4", 200), 5)
    draw_sparkle(c, 300, 182, 20, "#FFF4C9", "#D6A13D", deg=0)


def draw_c_beanie(c: Canvas):
    c.ellipse(300, 110, 29, 28, fill="#FFF1C6", outline=INK, width=OUTLINE)
    for px, py, rr in ((284, 92, 4.5), (315, 105, 4), (296, 124, 3)):
        c.ellipse(px, py, rr, rr, fill=rgba("#EBC67D", 180))
    dome = catmull([(190, 224), (196, 172), (228, 137), (270, 124), (300, 121), (331, 124),
                    (371, 137), (404, 172), (410, 224)], True, 14)
    c.polygon(dome, fill="#FFF9EE", outline=None)
    for px in (225, 250, 275, 300, 325, 350, 375):
        c.line(quad((px, 142 if abs(px - 300) < 35 else 162), (px + (px - 300) * 0.08, 180),
                    (px, 218)), rgba("#D9C8B4", 135), 4)
    c.polygon(dome, fill=None, outline=INK, width=OUTLINE)
    c.rounded_rect(187, 201, 413, 237, 18, fill="#9DE5D9", outline=INK, width=OUTLINE)
    for px in range(214, 395, 28):
        c.line([(px, 207), (px, 231)], rgba("#3AB4A5", 150), 4.2)
    draw_sparkle(c, 300, 220, 9, "#FFF5D2", "#3AB4A5", deg=0)


def draw_c_beret(c: Canvas):
    # stem + leaf
    c.line(quad((339, 128), (349, 112), (355, 95)), INK, 6)
    c.ellipse(345, 119, 13, 7, fill="#7BCF9A", outline=INK, width=4.5, deg=-38)
    hat_layer = Canvas()
    hat_layer.ellipse(301, 169, 131, 58, fill="#FFE3BA", outline=INK, width=OUTLINE, deg=-7)
    hat_layer.line(quad((219, 183), (292, 201), (380, 167)), rgba("#DBAA73", 155), 4.6)
    hat_layer.ellipse(248, 144, 53, 19, fill=rgba("#FFF5E2", 190), deg=-12)
    c.blend(hat_layer)
    # soft corduroy band, hugs the bottom of the beret
    c.line(quad((190, 204), (300, 228), (412, 195)), INK, 26)
    c.line(quad((190, 204), (300, 228), (412, 195)), "#F17B69", 15)
    # small berry pin
    c.ellipse(382, 196, 11, 11, fill="#FF6B7D", outline=INK, width=5)
    c.ellipse(379, 192, 3.2, 3.2, fill=rgba("#FFFFFF", 200))


def draw_l_summer(c: Canvas):
    brim = ellipse_pts(300, 229, 209, 43)
    c.polygon(brim, fill="#F8D67D", outline=INK, width=OUTLINE)
    c.ellipse(300, 228, 172, 29, outline=rgba("#C59339", 160), width=4)
    # straw weave ticks
    for i in range(20):
        ang = 2 * math.pi * i / 20
        x, y = 300 + 190 * math.cos(ang), 229 + 35 * math.sin(ang)
        c.line([(x - 8, y + 3), (x + 8, y - 3)], rgba("#B78B37", 115), 3.5)
    crown = catmull([(214, 228), (223, 181), (255, 146), (300, 132), (345, 146), (377, 181), (386, 228)], True, 14)
    c.polygon(crown, fill="#FFE3A0", outline=INK, width=OUTLINE)
    c.line(quad((262, 150), (282, 139), (300, 136)), rgba("#FFF7DA", 210), 5)
    # coral ribbon band
    c.line(quad((216, 218), (300, 233), (384, 218)), INK, 27)
    c.line(quad((216, 218), (300, 233), (384, 218)), "#F87561", 17)
    # little mint flower
    for i in range(5):
        a = math.radians(i * 72 - 90)
        c.ellipse(360 + 11 * math.cos(a), 217 + 10 * math.sin(a), 8, 8, fill="#7ADFD1", outline=INK, width=4)
    c.ellipse(360, 217, 7, 7, fill="#FFE071", outline=INK, width=4)


def draw_l_crown(c: Canvas):
    body = [(208, 161), (215, 101), (251, 127), (300, 75), (349, 127), (385, 101), (392, 161)]
    c.polygon(body, fill="#FFD75B", outline=INK, width=OUTLINE)
    for px, py in ((214, 99), (300, 72), (386, 99)):
        c.ellipse(px, py, 11, 11, fill="#FFF0A2", outline=INK, width=5.5)
    c.rounded_rect(202, 146, 398, 184, 11, fill="#FFC343", outline=INK, width=OUTLINE)
    for px, rr, col in ((248, 9, "#FF7F73"), (300, 12, "#65D8C8"), (352, 9, "#A391F3")):
        c.ellipse(px, 165, rr, rr, fill=col, outline=INK, width=4.2)
        c.ellipse(px - rr * 0.3, 165 - rr * 0.3, rr * 0.22, rr * 0.22, fill=rgba("#FFFFFF", 210))
    c.line(quad((231, 148), (300, 140), (369, 148)), rgba("#FFF2AB", 170), 4.5)


# ------------------------------- coats -------------------------------------
def draw_c_tee(c: Canvas):
    _sleeves(c, "#FFFEF8", short=True)
    pts = _torso(hem=516)
    _coat_panel(c, pts, "#FFFEF8")
    # coral collar, little chest star, mint hem stitches
    c.line(quad((254, 437), (300, 463), (346, 437)), "#FF775F", 8)
    draw_sparkle(c, 300, 478, 15, "#FF846B", "#D95840", deg=0)
    c.line([(240, 506), (278, 508)], rgba("#42C8B9", 190), 5)
    c.line([(322, 508), (360, 506)], rgba("#42C8B9", 190), 5)
    c.line([(214, 465), (220, 476)], rgba("#E7DCCB", 210), 4)
    c.line([(386, 465), (380, 476)], rgba("#E7DCCB", 210), 4)


def draw_c_shorts(c: Canvas):
    pts = catmull([(209, 467), (391, 467), (399, 505), (334, 526), (311, 512), (300, 507),
                   (289, 512), (266, 526), (201, 505)], True, 12)
    c.polygon(pts, fill="#2CC2B4", outline=INK, width=OUTLINE)
    c.line(quad((220, 482), (213, 495), (213, 509)), rgba("#B9F4EA", 200), 6)
    c.line(quad((380, 482), (387, 495), (387, 509)), rgba("#B9F4EA", 200), 6)
    c.line(quad((276, 500), (288, 504), (300, 507)), rgba("#137D75", 150), 4.5)
    c.line(quad((324, 500), (312, 504), (300, 507)), rgba("#137D75", 150), 4.5)
    c.rounded_rect(203, 458, 397, 482, 12, fill="#7CDFD3", outline=INK, width=OUTLINE)
    # drawstring bow
    c.line(quad((300, 478), (293, 489), (286, 500)), "#FFF5D9", 5.5)
    c.line(quad((300, 478), (307, 489), (314, 500)), "#FFF5D9", 5.5)
    c.ellipse(288, 502, 5, 5, fill="#FFF5D9", outline=INK, width=3)
    c.ellipse(312, 502, 5, 5, fill="#FFF5D9", outline=INK, width=3)


def draw_c_jacket(c: Canvas):
    _sleeves(c, "#5A9AE2", stripe="#FFF0C6")
    pts = _torso(hem=518)
    _coat_panel(c, pts, "#5A9AE2")
    # chest stripe + tiny embroidered runner star
    c.line(quad((224, 482), (262, 487), (292, 485)), "#FFF0C6", 7)
    c.line(quad((308, 485), (338, 487), (376, 482)), "#FFF0C6", 7)
    draw_sparkle(c, 346, 462, 10, "#FFF0C6", "#D9BC80", deg=0)
    # stand collar
    left_col = [(259, 435), (294, 444), (287, 470), (249, 454)]
    c.polygon(left_col, fill="#7BB8F3", outline=INK, width=6)
    c.polygon(mirror(left_col), fill="#7BB8F3", outline=INK, width=6)
    # zipper
    c.line([(300, 460), (300, 515)], rgba("#2A5C98", 220), 5)
    c.rounded_rect(294, 451, 306, 468, 4, fill="#FFD35D", outline=INK, width=4)
    c.line([(253, 491), (266, 502)], rgba("#2A5C98", 190), 4.5)
    c.line([(347, 491), (334, 502)], rgba("#2A5C98", 190), 4.5)
    c.line([(208, 497), (392, 497)], rgba("#2E68AD", 160), 5)


def draw_c_hoodie(c: Canvas):
    _sleeves(c, "#FF896C", cuff="#FFD4BB")
    pts = _torso(hem=517)
    _coat_panel(c, pts, "#FF896C")
    # hood lining peeks around the neck
    c.ellipse(300, 442, 66, 22, fill="#FFD7BE", outline=INK, width=6.5)
    c.ellipse(300, 442, 47, 13, fill="#FF896C")
    # kangaroo pocket
    pocket = catmull([(251, 483), (349, 483), (360, 507), (240, 507)], True, 8)
    c.polygon(pocket, fill="#FFA389", outline=INK, width=5.5)
    c.line([(260, 501), (340, 501)], rgba("#D45740", 120), 3.5)
    # drawstrings
    c.line(quad((282, 450), (278, 464), (278, 477)), "#FFF3D8", 6)
    c.line(quad((318, 450), (322, 464), (322, 477)), "#FFF3D8", 6)
    c.ellipse(278, 479, 4.5, 4.5, fill="#FFF3D8", outline=INK, width=3)
    c.ellipse(322, 479, 4.5, 4.5, fill="#FFF3D8", outline=INK, width=3)
    # ribbed hem
    c.line(quad((206, 514), (300, 523), (394, 514)), rgba("#C9523D", 160), 5)


def draw_c_raincoat(c: Canvas):
    _sleeves(c, "#5AD0BF", cuff="#C8F4EC")
    pts = _torso(hem=522, widen=3)
    def pattern(p):
        # little cloud + raindrops, all clipped to the coat
        p.ellipse(337, 463, 14, 11, fill="#FFF4D4")
        p.ellipse(353, 465, 11, 9, fill="#FFF4D4")
        p.ellipse(323, 466, 9, 7, fill="#FFF4D4")
        for dx, dy in ((331, 483), (348, 484), (339, 493)):
            tear = catmull([(dx, dy - 6), (dx + 4, dy + 1), (dx, dy + 6), (dx - 4, dy + 1)], True, 8)
            p.polygon(tear, fill="#D8F8F2")
        p.line(quad((236, 463), (240, 480), (235, 497)), rgba("#D8F8F2", 190), 5)
    _coat_panel(c, pts, "#5AD0BF", pattern_fn=pattern)
    # hood roll at the neck
    c.ellipse(300, 442, 81, 24, fill="#9AE8DD", outline=INK, width=6.5)
    c.ellipse(300, 447, 52, 12, fill="#4BC1B1")
    # press studs + pockets
    c.line([(300, 462), (300, 519)], rgba("#278D80", 185), 4.5)
    for py in (473, 492, 510):
        c.ellipse(300, py, 6, 6, fill="#FFF4D4", outline=INK, width=3.2)
    c.line(quad((240, 487), (255, 497), (270, 500)), rgba("#257E75", 205), 4.5)
    c.line(quad((360, 487), (345, 497), (330, 500)), rgba("#257E75", 205), 4.5)


def draw_l_newyear(c: Canvas):
    # red cape, gold piping, frog buttons
    cape = catmull([(220, 435), (300, 442), (380, 435), (403, 456), (428, 504), (386, 522),
                    (300, 527), (214, 522), (172, 504), (197, 456)], True, 13)
    c.polygon(cape, fill="#E95550", outline=INK, width=OUTLINE)
    c.line(quad((241, 445), (207, 489), (203, 519)), "#FFD86B", 7)
    c.line(quad((359, 445), (393, 489), (397, 519)), "#FFD86B", 7)
    c.line(quad((300, 446), (300, 492), (300, 522)), "#FFD86B", 6)
    # cloud collar
    for cx, cy, rx, ry in ((252, 447, 37, 18), (348, 447, 37, 18), (300, 443, 45, 22)):
        c.ellipse(cx, cy, rx, ry, fill="#FFE49A", outline=INK, width=5.5)
    c.ellipse(300, 443, 31, 12, fill="#FFE49A")
    # frog closures
    for py in (473, 494):
        c.line([(282, py), (318, py)], INK, 12)
        c.line([(282, py), (318, py)], "#FFD76A", 6.5)
        c.ellipse(300, py, 7.5, 7.5, fill="#FFE995", outline=INK, width=3.2)
    # little tassels at the two lower corners
    for px, sign in ((191, -1), (409, 1)):
        c.line([(px, 508), (px + sign * 4, 531)], INK, 7)
        c.ellipse(px + sign * 5, 532, 7, 8, fill="#FFD35C", outline=INK, width=4)


def draw_l_autumn(c: Canvas):
    cape = catmull([(221, 435), (300, 444), (379, 435), (405, 451), (431, 482), (398, 486),
                    (374, 475), (346, 492), (315, 481), (300, 493), (285, 481), (254, 492),
                    (226, 475), (202, 486), (169, 482), (195, 451)], True, 12)
    c.polygon(cape, fill="#F28C4B", outline=INK, width=OUTLINE)
    # shoulder shading and a cream-gold hem highlight
    c.line(quad((210, 456), (300, 476), (390, 456)), rgba("#FFD17B", 160), 5)
    # small maple leaves
    def maple(cx, cy, size, fill, deg=0):
        anchors = [(0, -1), (0.28, -0.35), (0.92, -0.48), (0.58, 0.04), (1, 0.30), (0.30, 0.36),
                   (0.34, 0.93), (0, 0.62), (-0.34, 0.93), (-0.30, 0.36), (-1, 0.30), (-0.58, 0.04),
                   (-0.92, -0.48), (-0.28, -0.35)]
        pts = [(cx + x * size, cy + y * size) for x, y in rotate(anchors, (0, 0), deg)]
        c.polygon(pts, fill=fill, outline=INK, width=4.6)
        c.line([(cx, cy + size * 0.58), (cx, cy + size * 0.95)], INK, 4)
        c.line([(cx, cy + size * 0.15), (cx, cy - size * 0.45)], rgba("#FFE2A2", 160), 3)
    maple(300, 449, 18, "#FFD567", 0)
    maple(228, 478, 14, "#D94E3F", -24)
    maple(372, 478, 14, "#FFD567", 24)
    maple(300, 482, 12, "#D94E3F", 0)


def draw_l_cloud(c: Canvas):
    _sleeves(c, "#B7A9EF", cuff="#FFF8E9")
    pts = _torso(hem=518, widen=1)
    def pattern(p):
        # sleepy-time stars, moons and a couple of puff clouds
        for sx, sy, sr in ((240, 483, 10), (277, 500, 6), (340, 474, 7), (367, 494, 11), (265, 469, 5), (328, 505, 5)):
            p.polygon(star4(sx, sy, sr, "#FFF4CF", None)[0], fill="#FFF4CF")
        for cx, cy, rr in ((301, 489, 17), (283, 492, 11), (318, 493, 10)):
            p.ellipse(cx, cy, rr, rr * 0.72, fill=rgba("#FFF5D9", 220))
        p.ellipse(350, 507, 8, 8, fill="#FFF5D9")
        p.ellipse(356, 503, 7, 7, fill="#B7A9EF")
    _coat_panel(c, pts, "#B7A9EF", pattern_fn=pattern)
    # fluffy cloud collar
    for cx, cy, rx, ry in ((258, 451, 35, 19), (342, 451, 35, 19), (300, 448, 40, 23)):
        c.ellipse(cx, cy, rx, ry, fill="#FFF8E9", outline=INK, width=5.5)
    c.ellipse(300, 451, 43, 16, fill="#FFF8E9")
    # button placket
    c.line([(300, 463), (300, 515)], rgba("#7566B9", 170), 4.5)
    for py in (483, 503):
        c.ellipse(300, py, 6.5, 6.5, fill="#FFF0A9", outline=INK, width=3.3)
    c.line(quad((204, 511), (300, 520), (396, 511)), "#E7D9FF", 6)


# ------------------------------- shoes -------------------------------------
def draw_c_socks(c: Canvas):
    for cx in (235, 365):
        pts = catmull([(cx - 28, 506), (cx + 28, 506), (cx + 36, 520), (cx + 41, 537),
                       (cx + 31, 551), (cx - 32, 551), (cx - 41, 537), (cx - 35, 520)], True, 10)
        c.polygon(pts, fill="#FFF9EB", outline=INK, width=OUTLINE)
        c.rounded_rect(cx - 30, 499, cx + 30, 515, 8, fill="#FFF9EB", outline=INK, width=6)
        # coral stripes clipped to the sock silhouette
        mask = Canvas()
        mask.polygon(pts, fill="#FFFFFF")
        stripes = Canvas()
        stripes.rounded_rect(cx - 43, 520, cx + 43, 528, 3, fill="#FF8A74")
        stripes.rounded_rect(cx - 43, 533, cx + 43, 541, 3, fill="#FF8A74")
        stripes.clip(mask)
        c.blend(stripes)
        c.line(quad((cx - 16, 519), (cx, 523), (cx + 16, 519)), rgba("#E2B89D", 135), 3)


def draw_c_sneaker(c: Canvas):
    for cx in (235, 365):
        upper = catmull([(cx - 43, 532), (cx - 34, 519), (cx - 15, 513), (cx + 5, 518),
                         (cx + 28, 518), (cx + 42, 531), (cx + 40, 545), (cx - 40, 545)], True, 10)
        c.polygon(upper, fill="#FFFDF5", outline=INK, width=OUTLINE)
        # mint side swoosh
        c.line(quad((cx - 31, 537), (cx - 9, 526), (cx + 23, 531)), "#44CDBD", 8)
        # laces
        for py in (524, 530, 536):
            c.line([(cx - 7, py), (cx + 11, py + 2)], "#FF8A70", 4.8)
        # chunky sole
        c.rounded_rect(cx - 44, 543, cx + 44, 558, 8, fill="#6BDCCB", outline=INK, width=6.5)
        c.line([(cx - 30, 551), (cx - 9, 552)], rgba("#FFF1D6", 190), 4)
        c.line([(cx + 8, 552), (cx + 29, 551)], rgba("#FFF1D6", 190), 4)


def draw_c_boots(c: Canvas):
    for cx in (235, 365):
        boot = catmull([(cx - 29, 500), (cx + 28, 500), (cx + 31, 527), (cx + 43, 538),
                        (cx + 41, 551), (cx - 37, 551), (cx - 44, 539), (cx - 33, 523)], True, 10)
        c.polygon(boot, fill="#FFD35C", outline=INK, width=OUTLINE)
        c.line(quad((cx + 15, 528), (cx + 24, 534), (cx + 24, 544)), rgba("#FFF0AF", 210), 5)
        c.rounded_rect(cx - 32, 495, cx + 32, 511, 9, fill="#FFEAA1", outline=INK, width=6)
        c.rounded_rect(cx - 45, 546, cx + 43, 558, 7, fill="#49C7B6", outline=INK, width=6)
        c.line([(cx - 24, 541), (cx - 24, 546)], rgba("#D8A43E", 170), 4)
        c.line([(cx + 21, 541), (cx + 21, 546)], rgba("#D8A43E", 170), 4)


# ---------------------------- accessories ----------------------------------
def draw_c_headphone(c: Canvas):
    arch = quad((165, 305), (300, -12), (435, 305), 48)
    _ribbon_line(c, arch, "#F36B5B", None, 18, 0)
    # highlight along the top of the arch
    c.line(quad((206, 204), (300, 119), (394, 204), 24), rgba("#FFD4C2", 180), 4.5)
    for cx in (163, 437):
        c.ellipse(cx, 311, 29, 42, fill="#4A5F78", outline=INK, width=OUTLINE)
        c.ellipse(cx, 311, 18, 29, fill="#FF947E", outline=INK, width=5)
        c.ellipse(cx - 6, 302, 4.5, 10, fill=rgba("#FFE7D8", 180), deg=-14)
        c.ellipse(cx, 314, 7, 10, fill=rgba("#D85748", 190))
    c.line([(194, 281), (224, 276)], "#F36B5B", 8)
    c.line([(406, 281), (376, 276)], "#F36B5B", 8)


def draw_c_sunglass(c: Canvas):
    # temples + bridge
    c.line([(184, 299), (205, 302)], "#FF7659", 11)
    c.line([(395, 302), (416, 299)], "#FF7659", 11)
    c.line([(290, 302), (310, 302)], "#FF7659", 12)
    c.line([(200, 289), (290, 292)], "#FF7659", 12)
    c.line([(310, 292), (400, 289)], "#FF7659", 12)
    for x0, x1 in ((195, 293), (307, 405)):
        c.rounded_rect(x0, 286, x1, 329, 18, fill="#35435B", outline="#FF7659", width=8.5)
        # one reflective slash, kept inside the lens
        lens_mask = Canvas()
        lens_mask.rounded_rect(x0 + 3, 289, x1 - 3, 326, 15, fill="#FFFFFF")
        glint = Canvas()
        glint.polygon([(x0 + 30, 286), (x0 + 51, 280), (x0 + 22, 339), (x0 + 4, 339)], fill=rgba("#B5F2EA", 140))
        glint.line([(x0 + 63, 289), (x0 + 50, 315)], rgba("#FFFFFF", 125), 4.5)
        glint.clip(lens_mask)
        c.blend(glint)


def draw_c_glasses(c: Canvas):
    for cx in (250, 350):
        c.ellipse(cx, 307, 39, 37, fill=rgba("#E9FAFA", 38), outline="#D29A3C", width=8)
        c.arc(cx, 307, 33, 31, 195, 252, rgba("#FFF8DD", 190), 4.5)
    c.line(quad((289, 301), (300, 294), (311, 301)), "#D29A3C", 7.5)
    c.line([(211, 301), (183, 296)], "#D29A3C", 7.5)
    c.line([(389, 301), (417, 296)], "#D29A3C", 7.5)
    c.line([(219, 291), (233, 286)], rgba("#FFF8DD", 190), 5)
    c.line([(319, 291), (333, 286)], rgba("#FFF8DD", 190), 5)


def draw_c_watch(c: Canvas):
    band = Canvas()
    band.rounded_rect(365, 468, 411, 486, 8, fill="#FF795D", outline=INK, width=6)
    band = band.rotated((388, 477), -48)
    c.blend(band)
    c.rounded_rect(382, 467, 410, 494, 11, fill="#35435B", outline=INK, width=6, )
    c.rounded_rect(387, 472, 405, 489, 6, fill="#9DE9DC")
    c.line([(392, 477), (398, 477)], "#236A63", 3.2)
    c.line([(395, 474), (395, 482)], "#236A63", 3.2)
    c.ellipse(407, 497, 4, 4, fill="#FFE08E", outline=INK, width=2.8)


def draw_c_scarf(c: Canvas):
    # hanging end first
    tail = catmull([(245, 449), (274, 455), (270, 505), (237, 500)], True, 9)
    c.polygon(tail, fill="#EF626D", outline=INK, width=OUTLINE)
    c.line(quad((244, 485), (257, 491), (270, 489)), "#FFE3B3", 7)
    c.line(quad((241, 494), (254, 499), (267, 498)), "#FFE3B3", 7)
    for px in (239, 250, 261):
        c.line([(px, 505), (px + 1, 518)], "#EF626D", 5)
    wrap = catmull([(216, 438), (252, 448), (300, 452), (348, 448), (384, 438), (389, 452),
                    (350, 467), (300, 471), (250, 467), (211, 452)], True, 12)
    c.polygon(wrap, fill="#F36E79", outline=INK, width=OUTLINE)
    c.line(quad((225, 452), (300, 467), (375, 452)), rgba("#FFD8B6", 185), 5)
    draw_sparkle(c, 341, 450, 8, "#FFE3B3", "#D98A6C", deg=0)


def draw_c_backpack(c: Canvas):
    # diagonal strap across the chest
    strap = quad((235, 441), (300, 468), (390, 469), 24)
    c.line(strap, INK, 27)
    c.line(strap, "#2FBFAF", 17)
    c.line(quad((265, 450), (310, 463), (355, 464), 16), rgba("#B6F2E8", 175), 4.5)
    # compact hydration pack resting at the right hip
    pack = catmull([(388, 458), (430, 448), (470, 465), (478, 506), (460, 526), (418, 520),
                    (389, 503)], True, 12)
    c.polygon(pack, fill="#32BFB0", outline=INK, width=OUTLINE)
    c.rounded_rect(408, 480, 462, 512, 12, fill="#7AE0D3", outline=INK, width=5.5)
    c.line([(421, 492), (449, 492)], rgba("#236D67", 190), 4.5)
    c.ellipse(446, 483, 6, 6, fill="#FFD865", outline=INK, width=3)
    # straw / hydration mouthpiece
    c.line(quad((451, 457), (471, 439), (487, 438)), INK, 11)
    c.line(quad((451, 457), (471, 439), (487, 438)), "#FF8A70", 5.5)
    c.ellipse(489, 438, 7, 7, fill="#FFE49A", outline=INK, width=4)
    # little buckle on the chest strap
    c.rounded_rect(265, 449, 282, 463, 4, fill="#FFE18A", outline=INK, width=4)


def draw_c_belt(c: Canvas):
    band = quad((221, 492), (300, 505), (379, 492), 22)
    _ribbon_line(c, band, "#FFC743", None, 27, 0)
    # side plaques
    for cx in (242, 358):
        c.rounded_rect(cx - 16, 486, cx + 16, 510, 7, fill="#FFE17D", outline=INK, width=5.5)
        c.ellipse(cx, 498, 5, 5, fill="#F36D59", outline=INK, width=2.8)
    # championship medallion
    c.ellipse(300, 498, 47, 35, fill="#FFD154", outline=INK, width=OUTLINE)
    c.ellipse(300, 498, 34, 24, fill="#FFEA98", outline="#D89A29", width=4.2)
    draw_sparkle(c, 300, 498, 20, "#FFF9DE", "#D89A29", deg=0, inner=0.34)
    c.ellipse(286, 487, 7, 5, fill=rgba("#FFFFFF", 150), deg=-22)


GEAR_DRAWERS = {
    "c_band": draw_c_band,
    "c_cap": draw_c_cap,
    "c_tee": draw_c_tee,
    "c_shorts": draw_c_shorts,
    "c_socks": draw_c_socks,
    "c_sneaker": draw_c_sneaker,
    "c_jacket": draw_c_jacket,
    "c_headphone": draw_c_headphone,
    "c_sunglass": draw_c_sunglass,
    "c_watch": draw_c_watch,
    "c_belt": draw_c_belt,
    "c_space": None,
    "l_newyear": draw_l_newyear,
    "l_summer": draw_l_summer,
    "l_crown": draw_l_crown,
    "c_beret": draw_c_beret,
    "c_beanie": draw_c_beanie,
    "c_hoodie": draw_c_hoodie,
    "c_scarf": draw_c_scarf,
    "c_backpack": draw_c_backpack,
    "c_boots": draw_c_boots,
    "c_glasses": draw_c_glasses,
    "c_raincoat": draw_c_raincoat,
    "l_autumn": draw_l_autumn,
    "l_cloud": draw_l_cloud,
}


def draw_c_space(c: Canvas):
    _sleeves(c, "#F8F8F3", cuff="#F3B751", stripe="#F7B54D")
    pts = _torso(hem=518)
    _coat_panel(c, pts, "#F8F8F3")
    # neck ring
    c.ellipse(300, 443, 55, 15, fill="#C6D9FF", outline=INK, width=6.5)
    c.ellipse(300, 445, 37, 8, fill="#9FB9EB")
    # chest control panel
    c.rounded_rect(237, 466, 363, 507, 12, fill="#79E0D4", outline=INK, width=5.5)
    draw_sparkle(c, 300, 485, 14, "#FFF1A6", "#D09A2C", deg=0)
    for cx, col in ((252, "#FF866C"), (348, "#FF866C")):
        c.ellipse(cx, 486, 5, 5, fill=col, outline=INK, width=3)
    c.line([(279, 501), (321, 501)], rgba("#216D65", 160), 4)
    # tiny planet patch
    c.ellipse(353, 453, 11, 11, fill="#FFD35D", outline=INK, width=4)
    c.ellipse(353, 453, 18, 5, outline="#6B84B6", width=3.5, deg=-18)
    # grey belt and clipped orange side piping
    c.line(quad((207, 512), (300, 522), (393, 512)), "#B9C4D9", 7)
    c.line([(213, 470), (219, 491)], "#F6B34B", 5.5)
    c.line([(387, 470), (381, 491)], "#F6B34B", 5.5)


GEAR_DRAWERS["c_space"] = draw_c_space


# ---------------------------------------------------------------------------
# Navigation icons
# ---------------------------------------------------------------------------
def make_tab_icons():
    def home(c, col):
        c.line([(15, 47), (48, 18), (81, 47)], col, 6.8)
        c.rounded_rect(26, 43, 70, 80, 10, outline=col, width=6.6)
        c.rounded_rect(41, 59, 55, 80, 5, outline=col, width=5.8)

    def plan(c, col):
        c.rounded_rect(19, 25, 77, 82, 12, outline=col, width=6.6)
        c.line([(19, 41), (77, 41)], col, 6)
        c.line([(33, 17), (33, 31)], col, 6.8)
        c.line([(63, 17), (63, 31)], col, 6.8)
        c.line([(34, 60), (44, 69), (64, 51)], col, 6.6)

    def pet(c, col):
        c.ellipse(48, 62, 19, 16, fill=col)
        for cx, cy, rx, ry in ((24, 45, 8.5, 10), (39, 28, 8.5, 10), (59, 28, 8.5, 10), (73, 45, 8.5, 10)):
            c.ellipse(cx, cy, rx, ry, fill=col)

    def community(c, col):
        # two friendly silhouettes: a little fitness club
        c.ellipse(35, 33, 13, 13, fill=col)
        c.rounded_rect(16, 49, 55, 86, 17, fill=col)
        c.ellipse(67, 41, 11, 11, fill=col)
        c.rounded_rect(51, 55, 84, 86, 14, fill=col)

    def me(c, col):
        c.ellipse(48, 48, 36, 36, outline=col, width=6.4)
        c.ellipse(48, 37, 12, 12, fill=col)
        c.rounded_rect(29, 53, 67, 75, 15, fill=col)

    for old in TAB_DIR.glob("*.png"):
        old.unlink()
    for key, fn in (("home", home), ("plan", plan), ("community", community), ("pet", pet), ("me", me)):
        for suffix, col in (("", "#9DB2A7"), ("-on", "#DDF26F")):
            canvas = Canvas(96, 96, scale=4)
            fn(canvas, col)
            canvas.save(TAB_DIR / f"{key}{suffix}.png")


# ---------------------------------------------------------------------------
# 社区风景 / 训练 / 轻食配图（体验社区示范动态用）
# ---------------------------------------------------------------------------
def make_community_images():
    COMMUNITY_DIR.mkdir(parents=True, exist_ok=True)
    W_, H_ = 960, 560

    # 1) 晨跑河岸 ---------------------------------------------------------------
    c = Canvas(W_, H_, scale=1)
    for y0, col in ((0, "#FFD5A2"), (110, "#FFD9AA"), (210, "#FFE6BD"), (300, "#FFF0D4")):
        c.polygon([(0, y0), (W_, y0), (W_, H_), (0, H_)], fill=col)
    c.ellipse(750, 172, 78, 78, fill=rgba("#FFF6C2", 180))
    c.ellipse(750, 172, 48, 48, fill="#FFE06A")
    c.ellipse(120, 110, 100, 26, fill=rgba("#FFFFFF", 130))
    c.ellipse(200, 95, 72, 28, fill=rgba("#FFFFFF", 150))
    c.ellipse(800, 80, 82, 24, fill=rgba("#FFFFFF", 115))
    c.polygon(catmull([(0, 350), (130, 285), (270, 318), (420, 270), (610, 318), (790, 280), (960, 310), (960, 560), (0, 560)], True, 16),
              fill="#7EB598")
    c.polygon(catmull([(0, 392), (150, 345), (310, 382), (490, 330), (680, 368), (830, 338), (960, 364), (960, 560), (0, 560)], True, 16),
              fill="#46856E")
    # 河面
    c.polygon(catmull([(470, 354), (650, 340), (960, 360), (960, 434), (705, 408), (520, 400), (410, 382)], True, 14), fill="#6AC9CC")
    for y, x0, ln in ((368, 590, 130), (384, 650, 180), (400, 520, 115)):
        c.line([(x0, y), (x0 + ln, y - 3)], rgba("#D6F5F0", 185), 5)
    # 跑道
    road = catmull([(60, 580), (150, 450), (270, 390), (430, 386), (590, 430), (660, 580)], True, 14)
    c.polygon(road, fill="#F7E4C0")
    c.line(catmull([(120, 580), (205, 460), (320, 414), (445, 410), (590, 466), (635, 580)], False, 14), "#FF6543", 7)
    # 远处树
    for tx, ty, r in ((80, 330, 42), (165, 318, 32), (880, 332, 46), (805, 340, 28)):
        c.rounded_rect(tx - 6, ty, tx + 6, ty + 70, 5, fill="#315345")
        c.ellipse(tx, ty, r, r * 1.12, fill="#235C4A")
        c.ellipse(tx - r * 0.2, ty - r * 0.22, r * 0.52, r * 0.42, fill=rgba("#4EA180", 170))
    # 跑步的人（简化扁平运动插画）
    c.ellipse(725, 496, 200, 23, fill=rgba("#153E35", 45))
    # 后腿
    c.line([(470, 360), (535, 420), (520, 496)], INK, 33)
    c.line([(470, 360), (535, 420), (520, 496)], "#284D61", 23)
    c.rounded_rect(502, 482, 561, 506, 11, fill="#DDF26F", outline=INK, width=6)
    # 前腿
    c.line([(470, 360), (410, 408), (355, 390)], INK, 33)
    c.line([(470, 360), (410, 408), (355, 390)], "#284D61", 23)
    c.rounded_rect(313, 375, 370, 402, 13, fill="#DDF26F", outline=INK, width=6, deg=8)
    # 躯干
    c.line([(478, 302), (470, 364)], INK, 53)
    c.line([(478, 302), (470, 364)], "#FF6543", 39)
    # 手臂
    c.line([(473, 310), (535, 294), (565, 258)], INK, 27)
    c.line([(473, 310), (535, 294), (565, 258)], "#F6C58F", 17)
    c.ellipse(568, 253, 12, 12, fill="#F6C58F", outline=INK, width=5)
    c.line([(462, 314), (414, 324), (388, 352)], INK, 27)
    c.line([(462, 314), (414, 324), (388, 352)], "#F6C58F", 17)
    c.ellipse(384, 354, 12, 12, fill="#F6C58F", outline=INK, width=5)
    # 头 + 帽子
    c.ellipse(486, 261, 29, 31, fill="#F6C58F", outline=INK, width=6)
    c.ellipse(498, 263, 4, 4, fill=INK)
    c.rounded_rect(460, 231, 515, 253, 11, fill="#DDF26F", outline=INK, width=5)
    c.line([(480, 230), (480, 216), (504, 222)], INK, 6)
    # 运动轨迹与飞鸟
    c.line([(630, 302), (675, 292)], rgba("#FFFFFF", 190), 5)
    c.line([(615, 318), (660, 307)], rgba("#FFFFFF", 160), 4)
    c.line([(585, 222), (596, 214), (606, 220)], "#315345", 4)
    c.line([(615, 202), (625, 194), (636, 200)], "#315345", 4)
    c.save(COMMUNITY_DIR / "post_run.png")

    # 2) 撸铁日常 ---------------------------------------------------------------
    c = Canvas(W_, H_, scale=1)
    c.polygon([(0, 0), (W_, 0), (W_, H_), (0, H_)], fill="#173E36")
    c.ellipse(485, 286, 320, 300, fill=rgba("#DDF26F", 35))
    c.ellipse(485, 290, 234, 222, outline=rgba("#DDF26F", 80), width=4)
    for x in range(44, W_, 70):
        for y in range(36, H_, 70):
            c.ellipse(x, y, 3, 3, fill=rgba("#DDF26F", 45))
    c.ellipse(486, 478, 280, 30, fill=rgba("#08251E", 120))
    # 杠杆
    c.line([(286, 292), (674, 292)], INK, 40, rounded=True)
    c.line([(286, 292), (674, 292)], "#D4DDD8", 26, rounded=True)
    # 杠铃片
    for x0, x1, col, inner in ((196, 266, "#FF6543", "#B53E25"), (266, 304, "#F6B84D", "#BC7C16"),
                              (656, 694, "#F6B84D", "#BC7C16"), (694, 764, "#FF6543", "#B53E25")):
        c.rounded_rect(x0, 184, x1, 400, 24, fill=col, outline=INK, width=8)
        c.rounded_rect(x0 + 17, 214, x1 - 17, 370, 13, fill=inner, outline=None)
    c.line([(220, 198), (245, 198)], rgba("#FFE8DB", 180), 7)
    c.line([(721, 198), (744, 198)], rgba("#FFE8DB", 180), 7)
    # 闪光符号
    for x, y, r, col in ((168, 126, 16, "#DDF26F"), (802, 150, 12, "#F6B84D"), (814, 396, 20, "#DDF26F"), (150, 420, 10, "#FF8D6E")):
        c.polygon(star4(x, y, r, col, None, 0, 0.27)[0], fill=col)
    c.save(COMMUNITY_DIR / "post_gym.png")

    # 3) 公园带宠散步 -----------------------------------------------------------
    c = Canvas(W_, H_, scale=1)
    for y0, col in ((0, "#BFE8F5"), (170, "#D1EEF7"), (300, "#F1F6DE"), (390, "#D9EDCB")):
        c.polygon([(0, y0), (W_, y0), (W_, H_), (0, H_)], fill=col)
    c.ellipse(790, 132, 74, 74, fill="#FFE37D")
    c.ellipse(130, 126, 95, 28, fill=rgba("#FFFFFF", 175))
    c.ellipse(230, 105, 76, 32, fill=rgba("#FFFFFF", 165))
    c.ellipse(746, 226, 92, 28, fill=rgba("#FFFFFF", 105))
    c.polygon(catmull([(0, 350), (220, 290), (430, 328), (620, 306), (820, 330), (960, 302), (960, 560), (0, 560)], True, 14), fill="#8FCBAA")
    for tx, ty, r, trunkx in ((100, 285, 96, 100), (258, 320, 67, 258), (806, 280, 92, 806), (900, 342, 59, 900)):
        c.rounded_rect(trunkx - 12, ty + 30, trunkx + 12, ty + 220, 10, fill="#7B5A3A")
        c.ellipse(tx, ty, r, r * 0.95, fill="#3C8A67")
        c.ellipse(tx - r * 0.2, ty - r * 0.15, r * 0.55, r * 0.48, fill="#71B995")
        c.ellipse(tx - r * 0.5, ty + r * 0.15, r * 0.35, r * 0.32, fill="#286C54")
    # 弯曲步道
    path = catmull([(180, 590), (270, 470), (420, 404), (490, 375), (560, 410), (700, 470), (790, 590)], True, 14)
    c.polygon(path, fill="#F6E4BD")
    # 草地纹理
    for x, y in ((350, 490), (610, 505), (745, 410), (310, 392), (884, 480)):
        c.line([(x - 8, y), (x - 4, y - 14)], "#457C62", 4)
        c.line([(x, y), (x + 3, y - 17)], "#457C62", 4)
    # 奶酥龙（带宠散步的主角）
    pet = Image.open(PET_DIR / "pet_advance_happy.png").convert("RGBA").resize((250, 250), Image.Resampling.LANCZOS)
    c.im.alpha_composite(pet, (460, 252))
    # 牵绳和主人剪影
    c.line(catmull([(530, 350), (600, 408), (690, 390), (730, 330)], False, 16), "#C05B3D", 6)
    # 主人
    c.ellipse(740, 280, 26, 28, fill="#F5C794", outline=INK, width=6)
    c.ellipse(750, 281, 3, 3, fill=INK)
    c.line([(728, 316), (716, 398)], INK, 71)
    c.line([(728, 316), (716, 398)], "#6E5AE8", 55)
    c.line([(716, 398), (700, 464), (674, 486)], INK, 29)
    c.line([(716, 398), (700, 464), (674, 486)], "#314B61", 19)
    c.line([(716, 398), (746, 450), (782, 470)], INK, 29)
    c.line([(716, 398), (746, 450), (782, 470)], "#314B61", 19)
    c.line([(738, 324), (704, 340), (732, 374)], INK, 23)
    c.line([(738, 324), (704, 340), (732, 374)], "#F5C794", 14)
    c.line([(715, 384), (740, 420)], "#DDF26F", 8)
    # 路边爪印
    for px, py, rot in ((350, 500, -15), (398, 470, -10), (440, 452, -4), (403, 430, 10)):
        dots = [(px, py + 6)]
        for dx, dy in ((-15, -8), (-5, -16), (7, -16), (16, -7)):
            dots.append((px + dx, py + dy))
        for dx, dy in dots:
            c.ellipse(dx, dy, 5, 6.5, fill=rgba("#A35B39", 150))
    c.save(COMMUNITY_DIR / "post_walk.png")

    # 4) 训练日便当 -------------------------------------------------------------
    c = Canvas(W_, H_, scale=1)
    c.polygon([(0, 0), (W_, 0), (W_, H_), (0, H_)], fill="#F5B099")
    c.ellipse(480, 315, 382, 224, fill="#F9D8B8", outline="#DFA579", width=8)
    c.ellipse(480, 290, 302, 184, fill="#FFFDF7", outline=INK, width=8)
    c.ellipse(480, 300, 272, 158, fill="#F8F1E4")
    # 糙米饭
    c.ellipse(355, 304, 114, 82, fill="#D9B883", outline=INK, width=6, deg=-10)
    for rx, ry in ((320, 280), (360, 266), (295, 316), (345, 306), (386, 322), (407, 292), (330, 342), (365, 340)):
        c.ellipse(rx, ry, 14, 7, fill="#F0D6A8", deg=-24)
    # 鸡胸切片
    for i in range(4):
        x = 492 + i * 38
        y = 272 + i * 11
        c.rounded_rect(x, y, x + 76, y + 32, 15, fill="#E8A464", outline=INK, width=5, deg=14)
        c.line([(x + 14, y + 16), (x + 55, y + 1)], rgba("#FFE3BE", 175), 4)
    # 西兰花
    for bx, by, col, dark in ((609, 345, "#4BA266", "#286B49"), (666, 316, "#56AE6A", "#2A7250"), (706, 355, "#44935D", "#245F43")):
        c.rounded_rect(bx - 7, by + 6, bx + 7, by + 47, 7, fill="#88BB70")
        c.ellipse(bx, by, 35, 28, fill=col, outline=INK, width=5)
        c.ellipse(bx - 10, by - 7, 8, 7, fill=rgba("#A9E1A1", 170))
        c.ellipse(bx + 13, by + 5, 6, 5, fill=dark)
    # 溏心蛋
    c.ellipse(520, 360, 60, 43, fill="#FFFAEF", outline=INK, width=5, deg=-9)
    c.ellipse(527, 357, 28, 26, fill="#FFC84D", outline="#D38F20", width=4)
    c.ellipse(520, 350, 7, 5, fill=rgba("#FFF4C5", 200))
    # 小番茄
    for sx, sy, rr in ((605, 394, 16), (645, 405, 13)):
        c.ellipse(sx, sy, rr, rr, fill="#F0644E", outline=INK, width=4)
        c.ellipse(sx - 4, sy - 5, 4, 3, fill=rgba("#FFFFFF", 150))
    # 水杯 & 餐叉
    c.rounded_rect(72, 114, 182, 256, 26, fill="#CDEFF0", outline=INK, width=8)
    c.rounded_rect(82, 126, 172, 153, 12, fill="#E8FBF8")
    c.ellipse(127, 194, 26, 26, fill="#F8DE6F", outline="#D4A332", width=4)
    for i in range(3):
        c.line([(120 + i * 7, 188), (125 + i * 5, 200)], "#F8DE6F", 3)
    c.line([(848, 150), (848, 420)], INK, 16)
    c.rounded_rect(835, 420, 861, 500, 11, fill="#E3DDD2", outline=INK, width=5)
    for dx in (-24, -8, 8, 24):
        c.line([(848 + dx, 136), (848 + dx, 206)], INK, 7)
        c.line([(848 + dx, 136), (848 + dx, 206)], "#E3DDD2", 3)
    # 餐巾 + 小叶子
    c.line([(756, 438), (822, 488)], rgba("#FFF1D9", 200), 6)
    c.line([(788, 452), (824, 436)], "#3A8A61", 6)
    c.ellipse(824, 435, 13, 7, fill="#60B780", deg=25)
    c.save(COMMUNITY_DIR / "post_bento.png")


# ---------------------------------------------------------------------------
# Contact sheets for visual QA
# ---------------------------------------------------------------------------
def checker(size, cell=18):
    im = Image.new("RGB", (size[0], size[1]), "#FFF9F1")
    d = ImageDraw.Draw(im)
    for yy in range(0, size[1], cell):
        for xx in range(0, size[0], cell):
            if (xx // cell + yy // cell) % 2 == 0:
                d.rectangle((xx, yy, xx + cell - 1, yy + cell - 1), fill="#F7F0E6")
    return im.convert("RGBA")


def paste_centered(bg, im, box):
    x0, y0, x1, y1 = box
    w, h = x1 - x0, y1 - y0
    scale = min(w / im.width, h / im.height)
    resized = im.resize((max(1, round(im.width * scale)), max(1, round(im.height * scale))), Image.Resampling.LANCZOS)
    bg.alpha_composite(resized, (x0 + (w - resized.width) // 2, y0 + (h - resized.height) // 2))


def make_pets_preview(out_dir: Path):
    cols, cw, ch = 6, 320, 355
    moods = ["normal", "happy", "hungry"]
    backgrounds = [(300, 0, 300, 355)]
    sheet = Image.new("RGBA", (cols * cw, len(moods) * ch + 62), "#FFF9F1")
    d = ImageDraw.Draw(sheet)
    d.text((18, 16), "N A I S U   D R A G O N   /   2 D   S P R I T E   S H E E T", fill="#5B4636")
    for r, mood in enumerate(moods):
        for cidx, stage in enumerate(["egg", "baby", "adult", "advance", "ultimate", "legend"]):
            x0, y0 = cidx * cw, 62 + r * ch
            sheet.alpha_composite(checker((cw - 12, ch - 12)), (x0 + 6, y0 + 6))
            if stage == "egg":
                path = PET_DIR / f"egg_classic_{mood}.png"
            else:
                path = PET_DIR / f"pet_{stage}_{mood}.png"
            im = Image.open(path).convert("RGBA")
            paste_centered(sheet, im, (x0 + 6, y0 + 6, x0 + cw - 6, y0 + ch - 52))
            d.text((x0 + 16, y0 + ch - 42), f"{stage.upper()} / {mood}", fill="#655548")
    out_dir.mkdir(parents=True, exist_ok=True)
    sheet.convert("RGB").save(out_dir / "pets-preview.png", optimize=True)


def make_gear_preview(out_dir: Path, gear_ids: Sequence[str]):
    cols, cw, ch = 5, 300, 336
    base = Image.open(PET_DIR / "pet_adult_normal.png").convert("RGBA")
    rows = math.ceil(len(gear_ids) / cols)
    sheet = Image.new("RGBA", (cols * cw, rows * ch + 62), "#FFF9F1")
    d = ImageDraw.Draw(sheet)
    d.text((18, 16), "N A I S U   D R A G O N   /   O U T F I T   O V E R L A Y S", fill="#5B4636")
    for i, gid in enumerate(gear_ids):
        col, row = i % cols, i // cols
        x0, y0 = col * cw, 62 + row * ch
        sheet.alpha_composite(checker((cw - 12, ch - 12)), (x0 + 6, y0 + 6))
        comp = base.copy()
        overlay = Image.open(GEAR_DIR / f"{gid}.png").convert("RGBA")
        comp.alpha_composite(overlay)
        paste_centered(sheet, comp, (x0 + 6, y0 + 6, x0 + cw - 6, y0 + ch - 42))
        d.text((x0 + 16, y0 + ch - 34), gid, fill="#655548")
    sheet.convert("RGB").save(out_dir / "gear-preview.png", optimize=True)


# ---------------------------------------------------------------------------
# Entry point
# ---------------------------------------------------------------------------
def main():
    for p in (PET_DIR, GEAR_DIR, TAB_DIR, COMMUNITY_DIR, DOC_DIR):
        p.mkdir(parents=True, exist_ok=True)

    # Pet sprites: 6 classic eggs + 5 dragon stages x 3 moods, plus two egg variants.
    for variant in ("classic", "milk", "gold"):
        for mood in ("normal", "happy", "hungry"):
            c = Canvas()
            draw_egg(c, variant, mood)
            c.save(PET_DIR / f"egg_{variant}_{mood}.png")
    for stage in ("baby", "adult", "advance", "ultimate", "legend"):
        for mood in ("normal", "happy", "hungry"):
            c = Canvas()
            draw_dragon(c, stage, mood)
            c.save(PET_DIR / f"pet_{stage}_{mood}.png")

    for gid, fn in GEAR_DRAWERS.items():
        if fn is None:
            continue
        c = Canvas()
        fn(c)
        c.save(GEAR_DIR / f"{gid}.png")

    make_tab_icons()
    make_community_images()
    make_pets_preview(DOC_DIR)
    make_gear_preview(DOC_DIR, list(GEAR_DRAWERS))
    pet_bytes = sum(f.stat().st_size for f in PET_DIR.glob("*.png"))
    gear_bytes = sum(f.stat().st_size for f in GEAR_DIR.glob("*.png"))
    tab_bytes = sum(f.stat().st_size for f in TAB_DIR.glob("*.png"))
    community_bytes = sum(f.stat().st_size for f in COMMUNITY_DIR.glob("*.png"))
    print(f"pets: {len(list(PET_DIR.glob('*.png')))} files / {pet_bytes / 1024:.1f} KB")
    print(f"gear: {len(list(GEAR_DIR.glob('*.png')))} files / {gear_bytes / 1024:.1f} KB")
    print(f"tab:  {len(list(TAB_DIR.glob('*.png')))} files / {tab_bytes / 1024:.1f} KB")
    print(f"community art: {len(list(COMMUNITY_DIR.glob('*.png')))} files / {community_bytes / 1024:.1f} KB")


if __name__ == "__main__":
    main()
