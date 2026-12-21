"""Make the Android launcher icons and splash screens from the PWA icons.

Run from the project root with the toolchain Python:
  toolchain/py/bin/python scripts/android-icons.py
It reads public/icons/maskable-512.png and writes the mipmap densities plus
the splash colour drawable that the Android project uses.
"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "public/icons/maskable-512.png"
RES = ROOT / "android/app/src/main/res"

# Android launcher sizes in pixels for each density.
LEGACY = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
FOREGROUND = {"mdpi": 108, "hdpi": 162, "xhdpi": 216, "xxhdpi": 324, "xxxhdpi": 432}


def resized(img, size):
    return img.resize((size, size), Image.LANCZOS)


def round_icon(img, size):
    big = img.resize((size * 4, size * 4), Image.LANCZOS).convert("RGBA")
    mask = Image.new("L", (size * 4, size * 4), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, size * 4 - 1, size * 4 - 1), fill=255)
    big.putalpha(mask)
    return big.resize((size, size), Image.LANCZOS)


def main():
    src = Image.open(SRC).convert("RGBA")
    bg = src.getpixel((4, 4))[:3]
    bg_hex = "#%02X%02X%02X" % bg

    for density, size in LEGACY.items():
        d = RES / ("mipmap-" + density)
        d.mkdir(parents=True, exist_ok=True)
        resized(src, size).save(d / "ic_launcher.png")
        round_icon(src, size).save(d / "ic_launcher_round.png")

    for density, size in FOREGROUND.items():
        d = RES / ("mipmap-" + density)
        d.mkdir(parents=True, exist_ok=True)
        resized(src, size).save(d / "ic_launcher_foreground.png")

    (RES / "values").mkdir(parents=True, exist_ok=True)
    (RES / "values/ic_launcher_background.xml").write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n'
        "<resources>\n"
        '    <color name="ic_launcher_background">%s</color>\n'
        "</resources>\n" % bg_hex
    )
    print("icons written, background", bg_hex)


if __name__ == "__main__":
    main()
