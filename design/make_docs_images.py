#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Generate documentation crops and the final 2D showcase image from rendered screenshots."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
SHOTS = ROOT / "docs" / "screenshots"
PET_DIR = ROOT / "miniprogram" / "assets" / "pets"
DOCS = ROOT / "docs"
W, H = 1920, 1280


def font(size, bold=False, serif=False):
    path = r"C:\Windows\Fonts\msyhbd.ttc" if bold else (r"C:\Windows\Fonts\msyh.ttc" if not serif else r"C:\Windows\Fonts\NotoSerifSC-VF.ttf")
    return ImageFont.truetype(path, size)


def rounded_image(im, radius):
    mask = Image.new("L", im.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, im.width - 1, im.height - 1), radius=radius, fill=255)
    out = im.convert("RGBA")
    out.putalpha(mask)
    return out


def centered_text(draw, x, y, text, fnt, fill):
    box = draw.textbbox((0, 0), text, font=fnt)
    draw.text((x - (box[2] - box[0]) / 2, y), text, font=fnt, fill=fill)


def wrap_lines(draw, text, fnt, max_width):
    lines, cur = [], ""
    for ch in text:
        if ch == "\n":
            lines.append(cur)
            cur = ""
            continue
        if draw.textlength(cur + ch, font=fnt) > max_width and cur:
            lines.append(cur)
            cur = ch
        else:
            cur += ch
    if cur:
        lines.append(cur)
    return lines


def main():
    # 1. Top viewport crops: useful as smaller documentation previews as well
    for name in ("01-login", "02-home", "03-pet-room", "04-shop", "05-journal", "06-achievement", "07-plan", "08-checkin", "09-stats"):
        src = Image.open(SHOTS / (name + ".png")).convert("RGB")
        crop_h = min(src.height, 1688)
        src.crop((0, 0, src.width, crop_h)).save(SHOTS / (name + "-top.png"), optimize=True)

    # 2. Final showcase
    canvas = Image.new("RGBA", (W, H), "#FFF7ED")
    d = ImageDraw.Draw(canvas)
    # soft paper blobs
    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    od.ellipse((1370, -220, 2030, 440), fill=(255, 193, 119, 60))
    od.ellipse((-210, 830, 430, 1460), fill=(74, 203, 185, 46))
    od.ellipse((460, 980, 950, 1470), fill=(169, 151, 239, 38))
    overlay = overlay.filter(ImageFilter.GaussianBlur(10))
    canvas = Image.alpha_composite(canvas, overlay)
    d = ImageDraw.Draw(canvas)

    # faint dotted grid top-right
    for yy in range(64, 260, 28):
        for xx in range(1360, 1860, 28):
            d.ellipse((xx, yy, xx + 4, yy + 4), fill=(201, 154, 99, 70))

    # brand pill
    d.rounded_rectangle((78, 76, 490, 128), radius=26, fill="#FFE6D6")
    d.text((103, 86), "WECHAT MINI PROGRAM  ·  2.0", font=font(23, True), fill="#BD5B3D")

    # headline
    title_font = font(100, True)
    d.text((78, 154), "健宠日记", font=title_font, fill="#3B2D25")
    title_end = 78 + d.textlength("健宠日记", font=title_font)
    d.text((title_end + 16, 196), "2.0", font=font(56, True), fill="#FF6B4A")
    d.text((83, 294), "把每一天的小小坚持，", font=font(37, True), fill="#5D4B3E")
    d.text((83, 348), "养成一只会陪你的 2D 奶酥龙。", font=font(37, True), fill="#5D4B3E")

    # stage lineup
    d.text((83, 434), "N A I S U   D R A G O N   /   六 段 成 长", font=font(21, True), fill="#B28D68")
    stages = [("egg_classic_normal.png", "蛋"), ("pet_baby_normal.png", "幼体"), ("pet_adult_normal.png", "成体"),
              ("pet_advance_normal.png", "进阶体"), ("pet_ultimate_normal.png", "终极体"), ("pet_legend_normal.png", "传说体")]
    for i, (fn, label) in enumerate(stages):
        im = Image.open(PET_DIR / fn).convert("RGBA").resize((104, 104), Image.Resampling.LANCZOS)
        x = 74 + i * 94
        canvas.alpha_composite(im, (x, 475))
        centered_text(d, x + 52, 580, label, font(21, i == 5), "#796653" if i < 5 else "#BA7E22")

    # feature lines
    features = [
        ("#FF6B4A", "24 张原创 2D 精灵", "6 段成长形态 × 3 种心情表情，还有 3 款初始蛋壳。"),
        ("#2FC4B2", "25 套可叠穿的 2D 服饰", "帽子、上装、鞋子、配饰四个槽位，穿上看得到变化。"),
        ("#7C65E8", "更丰富的陪伴内容", "成长手记 · 今日陪伴礼 · 每日贴士 · 7 套计划模板。"),
    ]
    y = 640
    for color, title, desc in features:
        d.rounded_rectangle((84, y + 3, 105, y + 24), radius=11, fill=color)
        d.text((123, y - 3), title, font=font(27, True), fill="#46372E")
        d.text((123, y + 37), desc, font=font(21), fill="#8B796A")
        y += 88

    # numeric strip
    d.rounded_rectangle((78, 938, 590, 1098), radius=28, fill=(255, 255, 255, 190), outline="#F2E4D4", width=2)
    nums = [("24", "张宠物精灵", "#E86546"), ("25", "套 2D 服饰", "#1D9D90"), ("16", "条每日贴士", "#6D58CD")]
    for i, (num, label, color) in enumerate(nums):
        x = 84 + i * 166
        d.text((x + 20, 958), num, font=font(51, True), fill=color)
        d.text((x + 20, 1031), label, font=font(21), fill="#837163")
        if i < 2:
            d.line((x + 153, 970, x + 153, 1066), fill="#EADCCF", width=2)
    d.text((83, 1133), "本地存档 · 无需后端即可跑通完整流程", font=font(22), fill="#A49180")
    d.text((83, 1170), "原创 2D 画风 · 旧版存档自动迁移 · 主包约 745 KB", font=font(22), fill="#A49180")

    # three phone previews
    phones = [
        ("02-home-top.png", "01", "首页", "2D 宠物主卡 + 今日陪伴清单", 646, 154),
        ("03-pet-room-top.png", "02", "宠物屋", "宠物房 + 实时叠穿的 2D 衣柜", 1036, 190),
        ("05-journal-top.png", "03", "成长手记", "自动记录 + 亲手写下的时光轴", 1426, 154),
    ]
    phone_w = 394
    for filename, no, title, sub, px, py in phones:
        im = Image.open(SHOTS / filename).convert("RGB")
        im = im.crop((0, 0, im.width, min(im.height, 1688)))
        ph = round(im.height * phone_w / im.width)
        im = im.resize((phone_w, ph), Image.Resampling.LANCZOS).convert("RGBA")
        # shadow
        shadow = Image.new("RGBA", (phone_w + 80, ph + 90), (0, 0, 0, 0))
        sd = ImageDraw.Draw(shadow)
        sd.rounded_rectangle((36, 32, phone_w + 40, ph + 38), radius=38, fill=(87, 55, 31, 100))
        shadow = shadow.filter(ImageFilter.GaussianBlur(22))
        canvas.alpha_composite(shadow, (px - 40, py - 20))
        # white frame
        frame = Image.new("RGBA", (phone_w + 18, ph + 18), "#FFFFFF")
        fm = Image.new("L", frame.size, 0)
        ImageDraw.Draw(fm).rounded_rectangle((0, 0, frame.width - 1, frame.height - 1), radius=38, fill=255)
        frame.putalpha(fm)
        canvas.alpha_composite(frame, (px - 9, py - 9))
        rounded = rounded_image(im, 31)
        canvas.alpha_composite(rounded, (px, py))
        # caption
        cy = py + ph + 28
        d.ellipse((px, cy + 3, px + 45, cy + 48), fill="#FF6B4A")
        centered_text(d, px + 22.5, cy + 8, no, font(22, True), "#FFFFFF")
        d.text((px + 60, cy), title, font=font(29, True), fill="#3F3027")
        d.text((px + 60, cy + 42), sub, font=font(20), fill="#8A796A")

    # tiny footer note
    d.text((1434, 1225), "版式预览 · 最终以微信开发者工具为准", font=font(18), fill="#AC9D8F")

    canvas.convert("RGB").save(DOCS / "preview-showcase.png", optimize=True)
    print("showcase saved:", DOCS / "preview-showcase.png")


if __name__ == "__main__":
    main()
