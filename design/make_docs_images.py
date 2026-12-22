#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""健宠日记 3.0：从真实页面预览截图生成首屏裁切与总览展示图。"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
SHOTS = ROOT / "docs" / "screenshots"
PET_DIR = ROOT / "miniprogram" / "assets" / "pets"
DOCS = ROOT / "docs"
W, H = 1920, 1280


def font(size, bold=False):
    return ImageFont.truetype(r"C:\Windows\Fonts\msyhbd.ttc" if bold else r"C:\Windows\Fonts\msyh.ttc", size)


def rounded_image(im, radius):
    mask = Image.new("L", im.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, im.width - 1, im.height - 1), radius=radius, fill=255)
    out = im.convert("RGBA")
    out.putalpha(mask)
    return out


def centered_text(draw, x, y, text, fnt, fill):
    box = draw.textbbox((0, 0), text, font=fnt)
    draw.text((x - (box[2] - box[0]) / 2, y), text, font=fnt, fill=fill)


SHOT_NAMES = [
    "01-login-account", "02-login-pet", "03-home", "04-community", "05-post-create", "06-post-detail",
    "07-me", "08-user", "09-profile-edit", "10-my-content", "11-pet-room", "12-plan", "13-shop",
    "14-journal", "15-achievement", "16-checkin", "17-stats"
]


def main():
    for name in SHOT_NAMES:
        src = Image.open(SHOTS / (name + ".png")).convert("RGB")
        crop_h = min(src.height, 1688)
        src.crop((0, 0, src.width, crop_h)).save(SHOTS / (name + "-top.png"), optimize=True)

    canvas = Image.new("RGBA", (W, H), "#F4F0E6")
    # soft background shapes
    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    od.ellipse((1180, -240, 2140, 560), fill=(221, 242, 111, 105))
    od.ellipse((520, 980, 1100, 1480), fill=(59, 198, 176, 55))
    od.ellipse((1500, 850, 2070, 1430), fill=(255, 101, 67, 42))
    overlay = overlay.filter(ImageFilter.GaussianBlur(14))
    canvas = Image.alpha_composite(canvas, overlay)
    d = ImageDraw.Draw(canvas)

    # dark editorial left panel
    panel = Image.new("RGBA", (590, 1160), (0, 0, 0, 0))
    pd = ImageDraw.Draw(panel)
    pd.rounded_rectangle((0, 0, 589, 1159), radius=52, fill=(23, 62, 54, 255))
    # rings + lime dot
    pd.ellipse((355, -160, 760, 245), outline=(221, 242, 111, 42), width=3)
    pd.ellipse((445, -80, 640, 115), fill=(221, 242, 111, 24))
    pd.ellipse((460, 812, 680, 1032), outline=(221, 242, 111, 38), width=3)
    canvas.alpha_composite(panel, (58, 60))
    d = ImageDraw.Draw(canvas)

    x0, y0 = 104, 104
    d.rounded_rectangle((x0, y0, x0 + 392, y0 + 50), radius=25, fill="#DDF26F")
    d.text((x0 + 20, y0 + 10), "WECHAT MINI PROGRAM · 3.0", font=font(20, True), fill="#173E36")

    d.text((x0 - 4, y0 + 88), "健宠日记", font=font(102, True), fill="#FFFDF6")
    d.text((x0 + 2, y0 + 216), "有账号，有同好，", font=font(46, True), fill="#DDF26F")
    d.text((x0 + 2, y0 + 278), "有一起变好的我们。", font=font(46, True), fill="#DDF26F")
    d.text((x0 + 4, y0 + 356), "健身打卡 · 2D 奶酥龙养成 · 同好社区", font=font(25), fill=(244, 247, 232, 178))

    # 2D pets row
    for i, fn in enumerate(["pet_baby_happy.png", "pet_adult_normal.png", "pet_legend_happy.png"]):
        im = Image.open(PET_DIR / fn).convert("RGBA").resize((148, 148), Image.Resampling.LANCZOS)
        canvas.alpha_composite(im, (x0 - 16 + i * 148, 524))
        d = ImageDraw.Draw(canvas)
    d.text((x0 + 2, 680), "6 段成长 × 3 种心情 × 25 套 2D 服饰", font=font(23, True), fill="#DDF26F")

    features = [
        ("01", "运动账号", "昵称、头像、目标、主页与个人资料"),
        ("02", "同好社区", "话题发帖 · 晒奶酥龙 · 评论关注"),
        ("03", "完整养成", "打卡计划 · 成长手记 · 陪伴礼 · 补给商店"),
    ]
    fy = 748
    for no, title, desc in features:
        d.ellipse((x0, fy, x0 + 54, fy + 54), fill="#DDF26F")
        centered_text(d, x0 + 27, fy + 11, no, font(21, True), "#173E36")
        d.text((x0 + 74, fy - 4), title, font=font(31, True), fill="#FFFDF6")
        d.text((x0 + 74, fy + 42), desc, font=font(21), fill=(244, 247, 232, 168))
        fy += 112

    d.text((x0 + 2, 1116), "支持微信云开发多人社区 · 默认提供本机体验模式", font=font(21), fill=(244, 247, 232, 145))
    d.text((x0 + 2, 1161), "旧版存档自动迁移 · 原创 2D 资产", font=font(21), fill=(244, 247, 232, 145))

    # three phone previews
    phones = [
        ("03-home-top.png", "01", "首页", "2D 主卡 · 今日训练 · 社区热聊", 710, 178),
        ("04-community-top.png", "02", "同好社区", "话题广场 · 发帖 · 晒出我的奶酥龙", 1100, 208),
        ("07-me-top.png", "03", "我的主页", "账号资料 · 训练档案 · 动态与收藏", 1490, 178),
    ]
    phone_w = 370
    for filename, no, title, sub, px, py in phones:
        im = Image.open(SHOTS / filename).convert("RGB")
        im = im.crop((0, 0, im.width, min(im.height, 1688)))
        ph = round(im.height * phone_w / im.width)
        im = im.resize((phone_w, ph), Image.Resampling.LANCZOS).convert("RGBA")
        shadow = Image.new("RGBA", (phone_w + 80, ph + 100), (0, 0, 0, 0))
        sd = ImageDraw.Draw(shadow)
        sd.rounded_rectangle((36, 34, phone_w + 40, ph + 42), radius=40, fill=(76, 64, 48, 100))
        shadow = shadow.filter(ImageFilter.GaussianBlur(24))
        canvas.alpha_composite(shadow, (px - 40, py - 20))
        frame = Image.new("RGBA", (phone_w + 18, ph + 18), "#FFFFFF")
        fm = Image.new("L", frame.size, 0)
        ImageDraw.Draw(fm).rounded_rectangle((0, 0, frame.width - 1, frame.height - 1), radius=38, fill=255)
        frame.putalpha(fm)
        canvas.alpha_composite(frame, (px - 9, py - 9))
        canvas.alpha_composite(rounded_image(im, 31), (px, py))
        d = ImageDraw.Draw(canvas)
        cy = py + ph + 26
        d.ellipse((px, cy + 3, px + 44, cy + 47), fill="#FF6543")
        centered_text(d, px + 22, cy + 8, no, font(21, True), "#FFFFFF")
        d.text((px + 58, cy), title, font=font(29, True), fill="#263C31")
        d.text((px + 58, cy + 42), sub, font=font(19), fill="#7F8C82")

    d.text((1460, 1228), "版式预览 · 最终以微信开发者工具为准", font=font(18), fill="#A69789")
    canvas.convert("RGB").save(DOCS / "preview-showcase.png", optimize=True)
    print("showcase saved:", DOCS / "preview-showcase.png")


if __name__ == "__main__":
    main()
