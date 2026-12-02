#!/usr/bin/env python3
"""Claude Code가 문제 스크린샷에서 그림·표를 잘라낼 때 쓰는 도구.

  python3 scripts/img.py info <이미지>                     크기 출력
  python3 scripts/img.py grid <이미지> <출력> [간격=100]    좌표 격자를 겹친 사본 (자를 위치를 눈으로 정할 때)
  python3 scripts/img.py crop <이미지> <출력> x y w h [여백=8]   잘라내기 (픽셀 좌표, 여백만큼 바깥으로 넉넉히)
  python3 scripts/img.py fit <이미지> <출력> [최대폭=1400]   너무 큰 원본을 줄여 저장 (원본 보관용)
"""
import sys
from PIL import Image, ImageDraw


def info(src):
    im = Image.open(src)
    print(f"{im.width}x{im.height} {im.mode}")


def grid(src, dst, step=100):
    im = Image.open(src).convert("RGB")
    d = ImageDraw.Draw(im)
    for x in range(0, im.width, step):
        d.line([(x, 0), (x, im.height)], fill=(255, 0, 0), width=1)
        d.text((x + 2, 2), str(x), fill=(255, 0, 0))
    for y in range(0, im.height, step):
        d.line([(0, y), (im.width, y)], fill=(0, 0, 255), width=1)
        d.text((2, y + 2), str(y), fill=(0, 0, 255))
    im.save(dst)
    print(f"grid saved {dst} ({im.width}x{im.height}, step {step})")


def crop(src, dst, x, y, w, h, pad=8):
    im = Image.open(src)
    box = (max(0, x - pad), max(0, y - pad), min(im.width, x + w + pad), min(im.height, y + h + pad))
    im.crop(box).save(dst)
    print(f"cropped {box} -> {dst}")


def fit(src, dst, max_w=1400):
    im = Image.open(src)
    if im.width > max_w:
        im = im.resize((max_w, round(im.height * max_w / im.width)), Image.LANCZOS)
    im.save(dst)
    print(f"saved {dst} ({im.width}x{im.height})")


if __name__ == "__main__":
    a = sys.argv[1:]
    if not a:
        print(__doc__)
    elif a[0] == "info":
        info(a[1])
    elif a[0] == "grid":
        grid(a[1], a[2], int(a[3]) if len(a) > 3 else 100)
    elif a[0] == "crop":
        crop(a[1], a[2], *map(int, a[3:7]), *(map(int, a[7:8]) if len(a) > 7 else []))
    elif a[0] == "fit":
        fit(a[1], a[2], int(a[3]) if len(a) > 3 else 1400)
    else:
        print(__doc__)
