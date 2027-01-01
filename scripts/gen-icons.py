#!/usr/bin/env python3
"""生成 PWA PNG 图标（180/192/512 + maskable 512）。

为什么在 CI 里生成：仓库的推送通道只接受文本文件，PNG 二进制推不上去；
GitHub Actions 用本脚本生成并提交回仓库，Vercel 随之部署真 PNG，
iOS apple-touch-icon 与安卓 maskable 才能正常显示。
本地也可跑：pip install pillow 后 python3 scripts/gen-icons.py

v132：旧图标只有「衡」字，用户要求换成「食」「衡」两个字（上食下衡，印章内框）。
"""
import glob
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
OUT = os.path.join(ROOT, "assets", "icons")
BG = (181, 80, 42)       # 赭 #b5502a
FG = (251, 248, 240)     # 纸 #fbf8f0


def find_fonts():
    """按优先级返回候选字体路径（Linux CI / macOS / Windows 本地）。"""
    pats = ("/usr/share/fonts/**/NotoSerifCJK-Bold.ttc",
            "/usr/share/fonts/**/NotoSansCJK-Bold.ttc",
            "/usr/share/fonts/**/NotoSerifCJK*.ttc",
            "/usr/share/fonts/**/NotoSerifCJK*.otf",
            "C:/Windows/Fonts/NotoSerifSC-VF.ttf",
            "C:/Windows/Fonts/simsunb.ttf",
            "C:/Windows/Fonts/STSONG.TTF",
            "C:/Windows/Fonts/simsun.ttc")
    hits = []
    for pat in pats:
        hits.extend(sorted(glob.glob(pat, recursive=True)))
    if not hits:
        raise SystemExit("找不到 CJK 字体（CI 里 apt install fonts-noto-cjk）")
    return hits


def load_font(size):
    last = None
    for path in find_fonts():
        try:
            f = ImageFont.truetype(path, size)
            for name in ("Bold", "SemiBold"):
                try:
                    f.set_variation_by_name(name)
                except Exception:
                    pass
                break
            return f
        except Exception as e:  # noqa: BLE001
            last = e
    raise SystemExit(f"加载 CJK 字体失败：{last}")


def draw(size, safe):
    """safe=True 时内容收进中央 80% 安全区（maskable 裁切不切字）。"""
    img = Image.new("RGB", (size, size), BG)
    d = ImageDraw.Draw(img)
    box = size * (0.8 if safe else 0.92)
    off = (size - box) / 2
    # 内框细线（印章感）
    lw = max(2, round(size * 0.018))
    inset = box * 0.07
    d.rounded_rectangle([off + inset, off + inset, off + box - inset, off + box - inset],
                        radius=box * 0.08, outline=(251, 248, 240, 115), width=lw)
    font = load_font(round(box * 0.40))
    cx = size / 2
    d.text((cx, size * 0.5 - box * 0.20), "食", font=font, fill=FG, anchor="mm")
    d.text((cx, size * 0.5 + box * 0.20), "衡", font=font, fill=FG, anchor="mm")
    return img


def main():
    os.makedirs(OUT, exist_ok=True)
    jobs = [("icon-180.png", 180, False), ("icon-192.png", 192, False),
            ("icon-512.png", 512, False), ("maskable-512.png", 512, True)]
    for name, size, safe in jobs:
        p = os.path.join(OUT, name)
        draw(size, safe).save(p, optimize=True)
        print(name, size, os.path.getsize(p), "bytes")


if __name__ == "__main__":
    main()
